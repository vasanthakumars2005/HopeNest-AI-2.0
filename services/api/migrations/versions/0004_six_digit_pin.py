"""Add email-or-phone accounts and six-digit PIN authentication."""

from alembic import op
import sqlalchemy as sa

revision = "0004_six_digit_pin"
down_revision = "0003_remove_email_verification"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Batch mode keeps the migration compatible with SQLite CI and PostgreSQL production.
    with op.batch_alter_table("users") as batch:
        batch.alter_column("email", existing_type=sa.String(length=320), nullable=True)
        batch.add_column(sa.Column("phone", sa.String(length=20), nullable=True))
        batch.add_column(sa.Column("pin_hash", sa.String(length=255), nullable=True))
        batch.add_column(sa.Column("pin_failed_attempts", sa.Integer(), nullable=False, server_default="0"))
        batch.add_column(sa.Column("pin_locked_until", sa.DateTime(timezone=True), nullable=True))
        batch.create_index("ix_users_phone", ["phone"], unique=True)


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_index("ix_users_phone")
        batch.drop_column("pin_locked_until")
        batch.drop_column("pin_failed_attempts")
        batch.drop_column("pin_hash")
        batch.drop_column("phone")
        batch.alter_column("email", existing_type=sa.String(length=320), nullable=False)
