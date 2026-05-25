"""Backend tests for Iteration 2 — Admin auth, appointments, testimonials, schedule, newsletter, stats."""
import os
from datetime import date, timedelta
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://nutriplan-142.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "testadmin@cabinet.fr"
ADMIN_PASSWORD = "TestAdmin2026!"
ADMIN_NAME = "Aurélie Admin"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_state():
    """Shared state across tests in module (token + ids)."""
    return {"token": None, "admin": None, "testimonial_id": None, "subscriber_id": None, "appointment_id": None}


# ---------------- Setup-status / Setup ----------------
def test_01_setup_status_before(session):
    r = session.get(f"{API}/admin/setup-status")
    assert r.status_code == 200
    assert r.json().get("setup_done") is False


def test_02_setup_short_password(session):
    r = session.post(f"{API}/admin/setup", json={"email": ADMIN_EMAIL, "password": "short", "name": ADMIN_NAME})
    assert r.status_code == 400


def test_03_setup_creates_admin(session, admin_state):
    r = session.post(
        f"{API}/admin/setup",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD, "name": ADMIN_NAME},
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert "token" in data and isinstance(data["token"], str)
    admin = data["admin"]
    assert admin["email"] == ADMIN_EMAIL
    assert admin["name"] == ADMIN_NAME
    assert admin["role"] == "admin"
    assert "id" in admin
    admin_state["token"] = data["token"]
    admin_state["admin"] = admin


def test_04_setup_status_after(session):
    r = session.get(f"{API}/admin/setup-status")
    assert r.status_code == 200
    assert r.json().get("setup_done") is True


def test_05_setup_forbidden_when_admin_exists(session):
    r = session.post(
        f"{API}/admin/setup",
        json={"email": "other@x.fr", "password": "Anotherpw123!", "name": "X"},
    )
    assert r.status_code == 403


# ---------------- Login / Me ----------------
def test_06_login_wrong_password(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpassword"})
    assert r.status_code == 401


def test_07_login_success(session, admin_state):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200
    data = r.json()
    assert "token" in data
    assert data["admin"]["email"] == ADMIN_EMAIL
    # refresh token
    admin_state["token"] = data["token"]


def test_08_me_without_token(session):
    r = session.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_09_me_with_token(session, admin_state):
    r = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {admin_state['token']}"})
    assert r.status_code == 200
    data = r.json()
    assert data["email"] == ADMIN_EMAIL
    assert data["role"] == "admin"


# ---------------- Admin endpoints require auth ----------------
@pytest.mark.parametrize("path", [
    "/admin/appointments",
    "/admin/testimonials",
    "/admin/schedule",
    "/admin/newsletter",
    "/admin/stats",
])
def test_10_admin_endpoints_require_auth(session, path):
    r = session.get(f"{API}{path}")
    assert r.status_code == 401


# ---------------- Appointments admin ----------------
def test_11_admin_list_appointments(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    r = session.get(f"{API}/admin/appointments", headers=h)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_12_create_then_patch_then_delete_appointment(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    # find a future weekday
    d = date.today() + timedelta(days=14)
    while d.weekday() >= 5:
        d += timedelta(days=1)
    create = session.post(f"{API}/appointments", json={
        "full_name": "TEST AdminFlow",
        "email": "test@example.com",
        "phone": "0600000000",
        "service": "premiere",
        "appointment_date": d.isoformat(),
        "time_slot": "16:00",
    })
    assert create.status_code == 200, create.text
    appt_id = create.json()["id"]
    admin_state["appointment_id"] = appt_id

    # invalid status
    r_bad = session.patch(f"{API}/admin/appointments/{appt_id}", json={"status": "FOO"}, headers=h)
    assert r_bad.status_code == 400

    # valid status: done
    r_ok = session.patch(f"{API}/admin/appointments/{appt_id}", json={"status": "done"}, headers=h)
    assert r_ok.status_code == 200
    assert r_ok.json()["status"] == "done"

    # delete
    r_del = session.delete(f"{API}/admin/appointments/{appt_id}", headers=h)
    assert r_del.status_code == 200

    # verify gone (404 on second delete)
    r_del2 = session.delete(f"{API}/admin/appointments/{appt_id}", headers=h)
    assert r_del2.status_code == 404


# ---------------- Testimonials ----------------
def test_13_public_testimonials_only_published(session):
    r = session.get(f"{API}/testimonials")
    assert r.status_code == 200
    arr = r.json()
    assert isinstance(arr, list)
    assert all(t.get("published", True) is True for t in arr)


def test_14_admin_testimonials_crud(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    # Create
    create = session.post(f"{API}/admin/testimonials", headers=h, json={
        "author": "TEST Author",
        "role": "Patient test",
        "content": "Testimonial content for tests.",
        "rating": 4,
        "published": False,
    })
    assert create.status_code == 200, create.text
    t = create.json()
    assert t["author"] == "TEST Author"
    assert t["rating"] == 4
    assert t["published"] is False
    tid = t["id"]
    admin_state["testimonial_id"] = tid

    # Should NOT appear in public list
    pub = session.get(f"{API}/testimonials").json()
    assert all(x["id"] != tid for x in pub)

    # Patch -> publish
    upd = session.patch(f"{API}/admin/testimonials/{tid}", headers=h, json={
        "author": "TEST Author",
        "role": "Patient test",
        "content": "Updated content.",
        "rating": 5,
        "published": True,
    })
    assert upd.status_code == 200
    assert upd.json()["published"] is True
    assert upd.json()["content"] == "Updated content."

    # Now appears in public
    pub2 = session.get(f"{API}/testimonials").json()
    assert any(x["id"] == tid for x in pub2)

    # Delete
    d = session.delete(f"{API}/admin/testimonials/{tid}", headers=h)
    assert d.status_code == 200


# ---------------- Schedule ----------------
def test_15_schedule_default_and_update(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    r = session.get(f"{API}/admin/schedule", headers=h)
    assert r.status_code == 200
    sched = r.json()
    assert sched["open_days"] == [0, 1, 2, 3, 4]
    assert len(sched["time_slots"]) == 7
    assert sched["holidays"] == []

    # find next Saturday
    d = date.today()
    while d.weekday() != 5:
        d += timedelta(days=1)
    saturday = d.isoformat()

    # Verify currently closed
    av0 = session.get(f"{API}/booking/availability", params={"date_iso": saturday}).json()
    assert av0["closed"] is True

    # Update: add Saturday open, add a holiday two saturdays later
    holiday_dt = d + timedelta(days=7)
    while holiday_dt.weekday() < 5:
        holiday_dt += timedelta(days=1)
    holiday_iso = holiday_dt.isoformat()

    new_sched = {
        "open_days": [0, 1, 2, 3, 4, 5],
        "time_slots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00"],
        "holidays": [holiday_iso],
    }
    upd = session.put(f"{API}/admin/schedule", headers=h, json=new_sched)
    assert upd.status_code == 200, upd.text

    # Saturday should now be open (but holiday Sat should still be closed)
    av1 = session.get(f"{API}/booking/availability", params={"date_iso": saturday}).json()
    if saturday == holiday_iso:
        assert av1["closed"] is True
    else:
        assert av1["closed"] is False
        assert "18:00" in av1["available"]

    av_h = session.get(f"{API}/booking/availability", params={"date_iso": holiday_iso}).json()
    assert av_h["closed"] is True

    # Restore default
    restore = session.put(f"{API}/admin/schedule", headers=h, json={
        "open_days": [0, 1, 2, 3, 4],
        "time_slots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"],
        "holidays": [],
    })
    assert restore.status_code == 200


def test_16_schedule_invalid_payload(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    bad = session.put(f"{API}/admin/schedule", headers=h, json={
        "open_days": [0, 7],  # 7 invalid
        "time_slots": ["09:00"],
        "holidays": [],
    })
    assert bad.status_code == 400

    bad2 = session.put(f"{API}/admin/schedule", headers=h, json={
        "open_days": [0],
        "time_slots": ["nope"],
        "holidays": [],
    })
    assert bad2.status_code == 400

    bad3 = session.put(f"{API}/admin/schedule", headers=h, json={
        "open_days": [0],
        "time_slots": ["09:00"],
        "holidays": ["2026/01/01"],
    })
    assert bad3.status_code == 400


# ---------------- Newsletter ----------------
def test_17_newsletter_subscribe_and_dup(session, admin_state):
    email = "TEST_sub@example.com"
    r = session.post(f"{API}/newsletter/subscribe", json={"email": email})
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    r2 = session.post(f"{API}/newsletter/subscribe", json={"email": email})
    assert r2.status_code == 200
    assert r2.json()["status"] == "already_subscribed"


def test_18_admin_newsletter_list_and_delete(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    r = session.get(f"{API}/admin/newsletter", headers=h)
    assert r.status_code == 200
    subs = r.json()
    assert any(s["email"] == "TEST_sub@example.com" for s in subs)
    target = next(s for s in subs if s["email"] == "TEST_sub@example.com")
    d = session.delete(f"{API}/admin/newsletter/{target['id']}", headers=h)
    assert d.status_code == 200

    # verify removed
    subs2 = session.get(f"{API}/admin/newsletter", headers=h).json()
    assert not any(s["email"] == "TEST_sub@example.com" for s in subs2)


# ---------------- Stats ----------------
def test_19_admin_stats(session, admin_state):
    h = {"Authorization": f"Bearer {admin_state['token']}"}
    r = session.get(f"{API}/admin/stats", headers=h)
    assert r.status_code == 200
    data = r.json()
    for k in ("appointments_total", "appointments_upcoming", "appointments_done",
              "testimonials", "subscribers", "messages"):
        assert k in data, f"missing {k}"
        assert isinstance(data[k], int)
