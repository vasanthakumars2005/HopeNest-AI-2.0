from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.permissions import require_permission
from app.core.session_security import require_csrf
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.user import User, UserRole
from app.schemas.auth import RoleUpdateRequest, UserResponse

router = APIRouter(prefix="/admin", tags=["administration"])


@router.patch("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    payload: RoleUpdateRequest,
    actor: User = Depends(require_permission("roles:manage")),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> User:
    if actor.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Administrators cannot change their own role.",
        )

    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    previous_role = target.role.value
    target.role = UserRole(payload.role)
    db.add(AuditEvent(
        actor_user_id=actor.id,
        action="account.role_changed",
        entity_type="user",
        entity_id=str(target.id),
        event_data={"previous_role": previous_role, "new_role": target.role.value},
    ))
    db.commit()
    db.refresh(target)
    return target
