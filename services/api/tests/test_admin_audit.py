import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.audit import AuditEvent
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
        db.add_all([
            User(
                email="audit-admin@example.com",
                password_hash=hash_password("correct-horse-battery-staple"),
            pin_hash=hash_password("123456"),
                display_name="Audit Admin",
                role=UserRole.ADMINISTRATOR,
            ),
            User(
                email="audit-user@example.com",
                password_hash=hash_password("correct-horse-battery-staple"),
            pin_hash=hash_password("123456"),
                display_name="Basic User",
                role=UserRole.USER,
            ),
        ])
        db.flush()
        db.add(AuditEvent(
            actor_user_id=None,
            action="opportunity.reviewed",
            entity_type="opportunity",
            entity_id="42",
            event_data={"decision": "verified"},
        ))
        db.commit()

    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_administrator_can_filter_paginated_audit_events(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "audit-admin@example.com", "pin": "123456"},
    )
    assert login.status_code == 200

    response = client.get(
        "/api/v1/admin/audit-events?action=opportunity.reviewed&entity_type=opportunity&limit=10"
    )
    assert response.status_code == 200
    events = response.json()
    assert len(events) == 1
    assert events[0]["entity_id"] == "42"
    assert events[0]["event_data"]["decision"] == "verified"


def test_regular_user_cannot_read_audit_events(client):
    login = client.post(
        "/api/v1/auth/login",
        json={"identifier": "audit-user@example.com", "pin": "123456"},
    )
    assert login.status_code == 200

    response = client.get("/api/v1/admin/audit-events")
    assert response.status_code == 403
