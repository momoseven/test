"""Backend API tests for Cabinet Aurélie Moreau Nutrition site."""
import os
from datetime import date, timedelta
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://nutriplan-142.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


def _next_weekday(d: date) -> date:
    while d.weekday() >= 5:
        d += timedelta(days=1)
    return d


def _next_saturday(d: date) -> date:
    while d.weekday() != 5:
        d += timedelta(days=1)
    return d


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# Services
def test_services(session):
    r = session.get(f"{API}/services")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    keys = {s["key"] for s in data}
    assert keys == {"premiere", "suivi", "bilan", "sport"}
    for s in data:
        assert "label" in s and "duration" in s and "price" in s


# Articles
def test_articles_list(session):
    r = session.get(f"{API}/articles")
    assert r.status_code == 200
    arr = r.json()
    assert isinstance(arr, list)
    assert len(arr) == 4
    for a in arr:
        for k in ("id", "slug", "title", "excerpt", "content", "cover", "category", "read_time", "published_at"):
            assert k in a, f"missing {k}"


def test_article_by_slug(session):
    # Use real seeded slug
    r = session.get(f"{API}/articles/manger-saison-bienfaits")
    assert r.status_code == 200
    data = r.json()
    assert data["slug"] == "manger-saison-bienfaits"
    assert "title" in data


def test_article_404(session):
    r = session.get(f"{API}/articles/nutriplan-142")
    assert r.status_code == 404


# Booking availability
def test_availability_weekday(session):
    d = _next_weekday(date.today() + timedelta(days=10))
    r = session.get(f"{API}/booking/availability", params={"date_iso": d.isoformat()})
    assert r.status_code == 200
    data = r.json()
    assert data["closed"] is False
    # may be less than 7 if some are booked, but should typically be 7 in fresh DB
    assert len(data["available"]) >= 1
    assert len(data["available"]) <= 7


def test_availability_weekend(session):
    d = _next_saturday(date.today() + timedelta(days=1))
    r = session.get(f"{API}/booking/availability", params={"date_iso": d.isoformat()})
    assert r.status_code == 200
    data = r.json()
    assert data["closed"] is True
    assert data["available"] == []


def test_availability_invalid_date(session):
    r = session.get(f"{API}/booking/availability", params={"date_iso": "not-a-date"})
    assert r.status_code == 400


# Appointment edge cases
def test_appointment_past_date(session):
    payload = {
        "full_name": "TEST Past",
        "email": "test@example.com",
        "phone": "0600000000",
        "service": "premiere",
        "appointment_date": (date.today() - timedelta(days=2)).isoformat(),
        "time_slot": "09:00",
    }
    r = session.post(f"{API}/appointments", json=payload)
    assert r.status_code == 400


def test_appointment_weekend(session):
    d = _next_saturday(date.today() + timedelta(days=1))
    payload = {
        "full_name": "TEST Weekend",
        "email": "test@example.com",
        "phone": "0600000000",
        "service": "premiere",
        "appointment_date": d.isoformat(),
        "time_slot": "09:00",
    }
    r = session.post(f"{API}/appointments", json=payload)
    assert r.status_code == 400


def test_appointment_invalid_service(session):
    d = _next_weekday(date.today() + timedelta(days=11))
    payload = {
        "full_name": "TEST Service",
        "email": "test@example.com",
        "phone": "0600000000",
        "service": "INVALID_SVC",
        "appointment_date": d.isoformat(),
        "time_slot": "09:00",
    }
    r = session.post(f"{API}/appointments", json=payload)
    assert r.status_code == 400


# Create + double-booking + list
def test_appointment_create_and_double_book(session):
    d = _next_weekday(date.today() + timedelta(days=20))
    payload = {
        "full_name": "TEST Booking",
        "email": "test@example.com",
        "phone": "0600000000",
        "service": "premiere",
        "appointment_date": d.isoformat(),
        "time_slot": "11:00",
        "message": "TEST appointment",
    }
    r = session.post(f"{API}/appointments", json=payload)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["full_name"] == "TEST Booking"
    assert data["service"] == "premiere"
    assert data["service_label"] == "Première consultation"
    assert data["appointment_date"] == d.isoformat()
    assert data["time_slot"] == "11:00"
    assert data["status"] == "confirmed"
    assert "email_sent" in data
    assert isinstance(data["email_sent"], bool)
    assert "id" in data

    # availability now should not contain 11:00
    av = session.get(f"{API}/booking/availability", params={"date_iso": d.isoformat()}).json()
    assert "11:00" not in av["available"]
    assert "11:00" in av["booked"]

    # double book same slot returns 409
    r2 = session.post(f"{API}/appointments", json=payload)
    assert r2.status_code == 409


def test_list_appointments(session):
    r = session.get(f"{API}/appointments")
    assert r.status_code == 200
    arr = r.json()
    assert isinstance(arr, list)
    assert any(a.get("full_name") == "TEST Booking" for a in arr)


# Contact
def test_contact(session):
    payload = {"name": "TEST Contact", "email": "test@example.com", "message": "TEST message"}
    r = session.post(f"{API}/contact", json=payload)
    assert r.status_code == 200
    assert r.json().get("status") == "ok"
