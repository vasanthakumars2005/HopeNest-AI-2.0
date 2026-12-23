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
            email="content-admin@example.com",
            password_hash=hash_password("content-admin-password-123"),
            pin_hash=hash_password("123456"),
            display_name="Content Administrator",
            role=UserRole.ADMINISTRATOR,
        ))
        db.commit()

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_admin_submits_unreviewed_opportunity(client):
    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": "content-admin@example.com",
            "password": "content-admin-password-123",
        },
    )
    assert login.status_code == 200

    response = client.post(
        "/api/v1/admin/opportunities",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
        json={
            "title": "Community learning grant",
            "summary": "A grant with a published eligibility guide and application instructions.",
            "category": "education",
            "source_name": "Official Education Portal",
            "source_url": "https://example.org/grants/learning",
            "source_type": "official",
        },
    )
    assert response.status_code == 201
    assert response.json()["status"] == "unreviewed"

    saved = client.post(
        f"/api/v1/saved-opportunities/{response.json()['id']}",
        headers={"X-CSRF-Token": login.cookies["hn_csrf"]},
    )
    assert saved.status_code == 404

    public = client.get("/api/v1/opportunities")
    assert public.status_code == 200
    assert public.json() == []
