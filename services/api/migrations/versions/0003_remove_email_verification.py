"""Remove email verification storage and legacy tokens."""

from alembic import op
import sqlalchemy as sa

revision = "0003_remove_email_verification"
down_revision = "0002_account_tokens"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Remove obsolete verification tokens before the purpose is no longer supported.
    op.execute(sa.text("DELETE FROM account_tokens WHERE purpose = 'email_verification'"))
    op.drop_column("users", "is_email_verified")


def downgrade() -> None:
    op.add_column(
        "users",
        sa.Column("is_email_verified", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
