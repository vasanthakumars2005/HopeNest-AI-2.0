from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User, UserRole

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture()
def client():
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestingSessionLocal() as db:
        db.add(User(
            email="login@example.com",
            password_hash=hash_password("correct-horse-battery-staple"),
            display_name="Login User",
            role=UserRole.USER,
        ))
        db.commit()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_login_sets_http_only_session_and_csrf_cookie(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "correct-horse-battery-staple"},
    )
    assert response.status_code == 200
    assert response.json()["email"] == "login@example.com"
    assert "hn_session" in response.cookies
    assert "hn_csrf" in response.cookies
    assert "httponly" in response.headers["set-cookie"].lower()


def test_login_rejects_incorrect_password(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "incorrect-password"},
    )
    assert response.status_code == 401


def test_authenticated_me_and_csrf_protected_logout(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "correct-horse-battery-staple"},
    )
    assert login.status_code == 200
    assert client.get("/api/v1/auth/me").status_code == 200

    rejected = client.post("/api/v1/auth/logout")
    assert rejected.status_code == 403

    csrf = login.cookies["hn_csrf"]
    logged_out = client.post("/api/v1/auth/logout", headers={"X-CSRF-Token": csrf})
    assert logged_out.status_code == 204
    assert client.get("/api/v1/auth/me").status_code == 401
