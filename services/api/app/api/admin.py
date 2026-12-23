from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import require_permission
from app.core.session_security import require_csrf
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
from app.models.session import UserSession
from app.models.user import User, UserRole
from app.schemas.auth import AccountStatusUpdateRequest, RoleUpdateRequest, UserResponse
from app.schemas.opportunity import OpportunityCreateRequest, OpportunityCreatedResponse

router = APIRouter(prefix="/admin", tags=["administration"])



@router.get("/users", response_model=list[UserResponse])
def list_users(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    actor: User = Depends(require_permission("roles:manage")),
    db: Session = Depends(get_db),
) -> list[User]:
    return list(
        db.scalars(select(User).order_by(User.id.asc()).limit(limit).offset(offset)).all()
    )


@router.post(
    "/opportunities",
    response_model=OpportunityCreatedResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_opportunity(
    payload: OpportunityCreateRequest,
    actor: User = Depends(require_permission("content:manage")),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> dict:
    source_url = str(payload.source_url)
    source = db.scalar(
        select(OpportunitySource).where(OpportunitySource.canonical_url == source_url)
    )
    if source is None:
        source = OpportunitySource(
            name=payload.source_name.strip(),
            canonical_url=source_url,
            source_type=payload.source_type,
        )
        db.add(source)
        db.flush()

    opportunity = Opportunity(
        title=payload.title.strip(),
        summary=payload.summary.strip(),
        category=payload.category.strip(),
        status=OpportunityStatus.UNREVIEWED,
        source_id=source.id,
        expires_at=payload.expires_at,
    )
    db.add(opportunity)
    db.flush()
    db.add(AuditEvent(
        actor_user_id=actor.id,
        action="opportunity.created",
        entity_type="opportunity",
        entity_id=str(opportunity.id),
        event_data={"source_id": source.id},
    ))
    db.commit()
    db.refresh(opportunity)
    return {
        "id": opportunity.id,
        "title": opportunity.title,
        "category": opportunity.category,
        "status": opportunity.status.value,
        "source_name": source.name,
        "source_url": source.canonical_url,
        "expires_at": opportunity.expires_at,
    }



@router.patch("/users/{user_id}/status", response_model=UserResponse)
def update_user_status(
    user_id: int,
    payload: AccountStatusUpdateRequest,
    actor: User = Depends(require_permission("users:manage")),
    _csrf: None = Depends(require_csrf),
    db: Session = Depends(get_db),
) -> User:
    if actor.id == user_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Administrators cannot suspend their own account.",
        )

    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if target.role == UserRole.SUPER_ADMINISTRATOR and actor.role != UserRole.SUPER_ADMINISTRATOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only a super administrator can change this account status.",
        )

    target.is_active = payload.is_active
    if not payload.is_active:
        sessions = db.scalars(
            select(UserSession).where(
                UserSession.user_id == target.id,
                UserSession.revoked_at.is_(None),
            )
        ).all()
        now = datetime.now(timezone.utc)
        for session in sessions:
            session.revoked_at = now

    db.add(AuditEvent(
        actor_user_id=actor.id,
        action="account.status_changed",
        entity_type="user",
        entity_id=str(target.id),
        event_data={"is_active": target.is_active},
    ))
    db.commit()
    db.refresh(target)
    return target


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


@router.get("/audit-events")
def list_audit_events(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    action: str | None = Query(default=None, min_length=3, max_length=100),
    entity_type: str | None = Query(default=None, min_length=2, max_length=80),
    actor: User = Depends(require_permission("audit:read")),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Expose a paginated, read-only audit trail to authorized administrators."""
    statement = select(AuditEvent).order_by(
        AuditEvent.created_at.desc(), AuditEvent.id.desc()
    )
    if action:
        statement = statement.where(AuditEvent.action == action.strip())
    if entity_type:
        statement = statement.where(AuditEvent.entity_type == entity_type.strip())

    events = db.scalars(statement.limit(limit).offset(offset)).all()
    return [
        {
            "id": event.id,
            "actor_user_id": event.actor_user_id,
            "action": event.action,
            "entity_type": event.entity_type,
            "entity_id": event.entity_id,
            "event_data": event.event_data,
            "created_at": event.created_at,
        }
        for event in events
    ]
