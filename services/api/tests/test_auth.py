import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import verify_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import UserRole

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
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_registration_hashes_password_and_assigns_basic_role(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "person@example.com",
            "password": "a-very-strong-test-password",
            "display_name": "Hope User",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "person@example.com"
    assert data["role"] == UserRole.USER.value
    assert data["is_email_verified"] is False
    assert "password" not in data
    assert "password_hash" not in data


    with TestingSessionLocal() as db:
        from app.models.user import User

        user = db.query(User).filter_by(email="person@example.com").one()
        assert user.password_hash != "a-very-strong-test-password"
        assert verify_password("a-very-strong-test-password", user.password_hash)


def test_registration_rejects_duplicate_email(client):
    payload = {
        "email": "duplicate@example.com",
        "password": "a-very-strong-test-password",
        "display_name": "Hope User",
    }
    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 409


def test_registration_rejects_short_password(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "short@example.com",
            "password": "tiny",
            "display_name": "Hope User",
        },
    )
    assert response.status_code == 422


def test_registration_rejects_blank_display_name(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "blank-name@example.com",
            "password": "a-very-strong-test-password",
            "display_name": "  ",
        },
    )
    assert response.status_code == 422
