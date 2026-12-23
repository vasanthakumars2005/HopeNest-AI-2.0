from app.core.permissions import role_has_permission
from app.models.user import UserRole


def test_registered_user_cannot_manage_roles():
    assert not role_has_permission(UserRole.USER, "roles:manage")


def test_verification_team_can_review_evidence():
    assert role_has_permission(UserRole.VERIFICATION_TEAM, "opportunities:evidence:review")


def test_only_super_admin_can_configure_security():
    assert not role_has_permission(UserRole.ADMINISTRATOR, "security:configure")
    assert role_has_permission(UserRole.SUPER_ADMINISTRATOR, "security:configure")
