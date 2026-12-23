import pytest
from pydantic import ValidationError
from fastapi.testclient import TestClient

from app.main import app
from app.schemas.auth import RoleUpdateRequest


def test_role_update_schema_does_not_allow_super_admin_promotion():
    with pytest.raises(ValidationError):
        RoleUpdateRequest(role="super_administrator")


def test_role_management_requires_authenticated_super_admin():
    with TestClient(app) as client:
        response = client.patch(
            "/api/v1/admin/users/10/role",
            json={"role": "moderator"},
        )

    assert response.status_code == 401
