"""Provision the first super administrator from environment-provided secrets.

Run only after database migrations. Do not pass credentials as command-line arguments.
"""

import os
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.audit import AuditEvent
from app.models.user import User, UserRole


def main() -> int:
    email = os.environ.get("BOOTSTRAP_ADMIN_EMAIL", "").strip().lower()
    password = os.environ.get("BOOTSTRAP_ADMIN_PASSWORD", "")
    display_name = os.environ.get("BOOTSTRAP_ADMIN_NAME", "").strip()

    if not email or not password or not display_name:
        print("Set BOOTSTRAP_ADMIN_EMAIL, BOOTSTRAP_ADMIN_PASSWORD and BOOTSTRAP_ADMIN_NAME.")
        return 2
    if len(password) < 12:
        print("BOOTSTRAP_ADMIN_PASSWORD must contain at least 12 characters.")
        return 2

    with SessionLocal() as db:
        existing_admin = db.scalar(
            select(User.id).where(User.role == UserRole.SUPER_ADMINISTRATOR).limit(1)
        )
        if existing_admin is not None:
            print("A super administrator already exists. Bootstrap refused.")
            return 1

        existing_user = db.scalar(select(User.id).where(User.email == email))
        if existing_user is not None:
            print("An account with this email already exists. Bootstrap refused.")
            return 1

        user = User(
            email=email,
            password_hash=hash_password(password),
            display_name=display_name,
            role=UserRole.SUPER_ADMINISTRATOR,
            is_active=True,
            is_email_verified=False,
        )
        db.add(user)
        db.flush()
        db.add(AuditEvent(
            actor_user_id=user.id,
            action="account.super_admin_bootstrapped",
            entity_type="user",
            entity_id=str(user.id),
            event_data={},
        ))
        db.commit()
        print("Initial super administrator created. Remove bootstrap secrets from the environment.")
        return 0


if __name__ == "__main__":
    sys.exit(main())
