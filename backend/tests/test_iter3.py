"""Iteration 3 — Admin notification (non-blocking) + change/forgot/reset password.

Pre-condition: DB has been wiped (no admin). Tests run sequentially.
"""
import os
import re
import time
import subprocess
from datetime import date, timedelta

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://nutriplan-142.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@test.fr"
ADMIN_PASSWORD = "SetupPwd2026!"
NEW_PASSWORD_VIA_CHANGE = "NewChanged2026!"
NEW_PASSWORD_VIA_RESET = "ResetAfter2026!"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def state():
    return {"token": None, "current_password": ADMIN_PASSWORD, "reset_token": None}


# ---------------- Setup admin ----------------
def test_01_setup_admin(session, state):
    """Seed a fresh admin for this iteration."""
    r = session.post(
        f"{API}/admin/setup",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD, "name": "Aurélie"},
    )
    # If admin already exists from a previous test run -> login instead
    if r.status_code == 403:
        # Already set up; just login (with whatever password is current)
        # try the original setup password first
        r2 = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r2.status_code == 200, "Admin exists but password unknown — please wipe db.admins."
        state["token"] = r2.json()["token"]
        return
    assert r.status_code == 200, r.text
    state["token"] = r.json()["token"]


# ---------------- Admin notification non-blocking ----------------
def test_02_appointment_does_not_block_on_admin_email(session):
    """POST /api/appointments returns quickly; admin notification runs in background."""
    d = date.today() + timedelta(days=21)
    while d.weekday() >= 5:
        d += timedelta(days=1)
    payload = {
        "full_name": "TEST Iter3 NonBlocking",
        "email": "patient.iter3@example.com",
        "phone": "0600000003",
        "service": "premiere",
        "appointment_date": d.isoformat(),
        "time_slot": "15:00",
    }
    t0 = time.time()
    r = session.post(f"{API}/appointments", json=payload, timeout=15)
    elapsed = time.time() - t0
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["full_name"] == payload["full_name"]
    assert body["status"] == "confirmed"
    assert "id" in body
    # The patient confirmation email is awaited; admin one is fire-and-forget.
    # We allow generous 12s for the patient email roundtrip in sandbox.
    assert elapsed < 12, f"Appointment response too slow ({elapsed:.1f}s) — admin email may be blocking"


# ---------------- change-password (auth required) ----------------
def test_03_change_password_requires_bearer(session):
    r = session.post(f"{API}/auth/change-password", json={
        "current_password": "x", "new_password": "Yyyyyyyy1!"
    })
    assert r.status_code == 401


def test_04_change_password_wrong_current(session, state):
    h = {"Authorization": f"Bearer {state['token']}"}
    r = session.post(f"{API}/auth/change-password", headers=h, json={
        "current_password": "WrongCurrent!", "new_password": "Whatever2026!"
    })
    assert r.status_code == 401


def test_05_change_password_too_short(session, state):
    h = {"Authorization": f"Bearer {state['token']}"}
    r = session.post(f"{API}/auth/change-password", headers=h, json={
        "current_password": state["current_password"], "new_password": "short7!"  # 7 chars
    })
    assert r.status_code == 400


def test_06_change_password_success_and_relogin(session, state):
    h = {"Authorization": f"Bearer {state['token']}"}
    r = session.post(f"{API}/auth/change-password", headers=h, json={
        "current_password": state["current_password"],
        "new_password": NEW_PASSWORD_VIA_CHANGE,
    })
    assert r.status_code == 200
    assert r.json().get("status") == "ok"

    # Old password should now fail
    r_old = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": state["current_password"]})
    assert r_old.status_code == 401

    # New password should succeed
    r_new = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": NEW_PASSWORD_VIA_CHANGE})
    assert r_new.status_code == 200
    state["token"] = r_new.json()["token"]
    state["current_password"] = NEW_PASSWORD_VIA_CHANGE


# ---------------- forgot-password ----------------
def _count_unused_tokens_for(email: str) -> int:
    from pymongo import MongoClient
    c = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    db = c[os.environ.get("DB_NAME", "test_database")]
    user = db.admins.find_one({"email": email})
    if not user:
        return 0
    return db.password_reset_tokens.count_documents({"user_id": user["id"]})


def test_07_forgot_password_unknown_email_returns_ok_no_token(session):
    before = _count_unused_tokens_for(ADMIN_EMAIL)  # snapshot using admin only as smoke
    r = session.post(f"{API}/auth/forgot-password", json={"email": "doesnotexist_iter3@nowhere.fr"})
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
    # No token row should be created for a non-existent user (it had no user_id to attach to)
    # We can't query by unknown user_id, but we can ensure admin's count didn't change.
    after = _count_unused_tokens_for(ADMIN_EMAIL)
    assert after == before


def test_08_forgot_password_valid_email_creates_token(session, state):
    before = _count_unused_tokens_for(ADMIN_EMAIL)
    r = session.post(f"{API}/auth/forgot-password", json={"email": ADMIN_EMAIL})
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
    after = _count_unused_tokens_for(ADMIN_EMAIL)
    assert after == before + 1

    # Validate row structure in DB
    from pymongo import MongoClient
    c = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
    db = c[os.environ.get("DB_NAME", "test_database")]
    doc = db.password_reset_tokens.find_one(sort=[("created_at", -1)])
    assert doc is not None
    for k in ("token", "user_id", "expires_at", "used"):
        assert k in doc
    assert doc["used"] is False
    state["reset_token"] = doc["token"]


def test_09_forgot_password_logs_reset_link(session, state):
    """Verify backend logs contain the reset URL for sandbox visibility."""
    # The link is logged at INFO. Supervisor captures stdout/stderr.
    out = subprocess.run(
        ["bash", "-lc", "grep 'Password reset link' /var/log/supervisor/backend.*.log | tail -n 1"],
        capture_output=True, text=True,
    )
    line = (out.stdout or "") + (out.stderr or "")
    m = re.search(r"token=([A-Za-z0-9_\-]+)", line)
    assert m, f"Reset link not found in supervisor logs. Output: {line[:300]}"
    # If we have a state token from DB, it should match the most recent log line
    if state.get("reset_token"):
        assert m.group(1) == state["reset_token"], "Logged token != DB token (most recent)"


# ---------------- reset-password ----------------
def test_10_reset_password_bogus_token(session):
    r = session.post(f"{API}/auth/reset-password", json={
        "token": "definitely-not-a-real-token-xxx",
        "new_password": "Whatever2026!",
    })
    assert r.status_code == 400


def test_11_reset_password_too_short(session, state):
    r = session.post(f"{API}/auth/reset-password", json={
        "token": state["reset_token"], "new_password": "short7!",
    })
    assert r.status_code == 400


def test_12_reset_password_success(session, state):
    r = session.post(f"{API}/auth/reset-password", json={
        "token": state["reset_token"],
        "new_password": NEW_PASSWORD_VIA_RESET,
    })
    assert r.status_code == 200
    assert r.json().get("status") == "ok"

    # Login with new password
    r_login = session.post(f"{API}/auth/login", json={
        "email": ADMIN_EMAIL, "password": NEW_PASSWORD_VIA_RESET,
    })
    assert r_login.status_code == 200
    state["token"] = r_login.json()["token"]
    state["current_password"] = NEW_PASSWORD_VIA_RESET


def test_13_reset_password_reuse_token_fails(session, state):
    r = session.post(f"{API}/auth/reset-password", json={
        "token": state["reset_token"],
        "new_password": "AnotherPwd2026!",
    })
    assert r.status_code == 400
    detail = r.json().get("detail", "")
    assert "invalide" in detail.lower() or "déjà" in detail.lower() or "deja" in detail.lower()


def test_14_old_password_no_longer_works(session):
    # Old change-password value should NOT work anymore
    r = session.post(f"{API}/auth/login", json={
        "email": ADMIN_EMAIL, "password": NEW_PASSWORD_VIA_CHANGE,
    })
    assert r.status_code == 401
