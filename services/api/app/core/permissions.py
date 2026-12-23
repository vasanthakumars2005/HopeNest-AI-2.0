from collections.abc import Callable

from fastapi import Depends, HTTPException, status

from app.core.session_security import get_current_user
from app.models.user import User, UserRole

ROLE_PERMISSIONS: dict[UserRole, frozenset[str]] = {
    UserRole.USER: frozenset({"profile:read:self", "profile:update:self"}),
    UserRole.MODERATOR: frozenset({
        "profile:read:self", "profile:update:self", "reports:review"
    }),
    UserRole.VERIFICATION_TEAM: frozenset({
        "profile:read:self", "profile:update:self", "opportunities:evidence:review"
    }),
    UserRole.ADMINISTRATOR: frozenset({
        "profile:read:self", "profile:update:self", "reports:review",
        "opportunities:evidence:review", "users:manage", "content:manage", "audit:read"
    }),
    UserRole.SUPER_ADMINISTRATOR: frozenset({
        "profile:read:self", "profile:update:self", "reports:review",
        "opportunities:evidence:review", "users:manage", "content:manage",
        "roles:manage", "security:configure", "audit:read"
    }),
}


def role_has_permission(role: UserRole, permission: str) -> bool:
    """Check a named capability after a trusted user identity has been established."""
    return permission in ROLE_PERMISSIONS.get(role, frozenset())


def require_permission(permission: str) -> Callable:
    """Build a FastAPI dependency that enforces a permission on the server."""
    def dependency(current_user: User = Depends(get_current_user)) -> User:
        if not role_has_permission(current_user.role, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return dependency
