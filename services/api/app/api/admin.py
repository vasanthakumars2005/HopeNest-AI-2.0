from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.permissions import require_permission
from app.core.session_security import require_csrf
from app.db.session import get_db
from app.models.audit import AuditEvent
from app.models.opportunity import Opportunity, OpportunitySource, OpportunityStatus
from app.models.user import User
from app.schemas.auth import RoleUpdateRequest, UserResponse
from app.schemas.opportunity import OpportunityCreateRequest, OpportunityCreatedResponse

router = APIRouter(prefix="/admin", tags=["administration"])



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
    }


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
