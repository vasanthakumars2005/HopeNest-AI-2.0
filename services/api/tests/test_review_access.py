from fastapi.testclient import TestClient

from app.main import app


def test_review_endpoint_requires_authenticated_verification_role():
    with TestClient(app) as client:
        response = client.post(
            "/api/v1/opportunities/1/reviews",
            json={
                "decision": "verified",
                "notes": "Checked against the official source.",
                "evidence_url": "https://example.org/official-notice",
            },
        )

    assert response.status_code == 401


def test_review_queue_requires_authenticated_verification_role():
    with TestClient(app) as client:
        response = client.get("/api/v1/opportunities/review-queue")

    assert response.status_code == 401
