"""
Iteration 4 retest: Wrong current_password on /auth/change-password
must return 400 (NOT 401) so frontend axios 401 interceptor doesn't redirect.
Also verifies the bearer token survives a wrong-password attempt.
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@test.fr"
KNOWN_PASSWORDS = [
    "FinalUiPwd2026!",        # latest from test_credentials.md
    "NewResetUI2026!",
    "ResetAfter2026!",
    "NewChanged2026!",
    "SetupPwd2026!",
]


@pytest.fixture(scope="module")
def admin_token():
    last_err = None
    for pwd in KNOWN_PASSWORDS:
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": pwd})
        if r.status_code == 200:
            return {"token": r.json()["token"], "password": pwd}
        last_err = r.text
    # Fallback: wipe + setup
    try:
        from pymongo import MongoClient
        c = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
        db_name = os.environ.get("DB_NAME", "test_database")
        c[db_name].admins.delete_many({})
    except Exception as e:
        pytest.skip(f"Cannot reach Mongo to reseed: {e}")
    setup_pwd = "SetupPwd2026!"
    r = requests.post(f"{API}/auth/setup", json={
        "email": ADMIN_EMAIL, "password": setup_pwd, "name": "Aurélie"
    })
    if r.status_code != 200:
        pytest.skip(f"Setup failed: {r.status_code} {r.text} (prior login err={last_err})")
    return {"token": r.json()["token"], "password": setup_pwd}


def _auth_h(token):
    return {"Authorization": f"Bearer {token}"}


# -------- /auth/change-password wrong current password --------
def test_wrong_current_password_returns_400(admin_token):
    r = requests.post(
        f"{API}/auth/change-password",
        json={"current_password": "definitelyWrong!123", "new_password": "BrandNewPwd2026!"},
        headers=_auth_h(admin_token["token"]),
    )
    assert r.status_code == 400, f"Expected 400, got {r.status_code} body={r.text}"
    body = r.json()
    assert body.get("detail") == "Mot de passe actuel incorrect", body


def test_token_still_valid_after_wrong_password_attempt(admin_token):
    # Send a wrong-password attempt first
    requests.post(
        f"{API}/auth/change-password",
        json={"current_password": "wrongAgain!1", "new_password": "AnotherNewPwd2026!"},
        headers=_auth_h(admin_token["token"]),
    )
    # Same token should still authenticate on /auth/me
    me = requests.get(f"{API}/auth/me", headers=_auth_h(admin_token["token"]))
    assert me.status_code == 200, f"Token invalidated! {me.status_code} {me.text}"
    data = me.json()
    assert data.get("email") == ADMIN_EMAIL


# -------- happy path still works --------
def test_correct_current_password_changes_password(admin_token):
    new_pwd = "Iter4NewPwd2026!"
    r = requests.post(
        f"{API}/auth/change-password",
        json={"current_password": admin_token["password"], "new_password": new_pwd},
        headers=_auth_h(admin_token["token"]),
    )
    assert r.status_code == 200, f"Change failed: {r.status_code} {r.text}"
    # Login with new password
    login = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": new_pwd})
    assert login.status_code == 200, login.text
    # Restore back to original for stability
    new_token = login.json()["token"]
    restore = requests.post(
        f"{API}/auth/change-password",
        json={"current_password": new_pwd, "new_password": admin_token["password"]},
        headers=_auth_h(new_token),
    )
    assert restore.status_code == 200, restore.text
