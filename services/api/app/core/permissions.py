from app.models.user import UserRole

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
        "opportunities:evidence:review", "users:manage", "content:manage"
    }),
    UserRole.SUPER_ADMINISTRATOR: frozenset({
        "profile:read:self", "profile:update:self", "reports:review",
        "opportunities:evidence:review", "users:manage", "content:manage",
        "roles:manage", "security:configure"
    }),
}


def role_has_permission(role: UserRole, permission: str) -> bool:
    """Return whether a role includes a named capability.

    This pure policy helper is not an authentication mechanism. Callers must first
    identify the user from a trusted server-side session.
    """
    return permission in ROLE_PERMISSIONS.get(role, frozenset())
