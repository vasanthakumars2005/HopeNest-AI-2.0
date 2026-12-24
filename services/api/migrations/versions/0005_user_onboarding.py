"""Add private per-user onboarding profile data."""

from alembic import op
import sqlalchemy as sa

revision = "0005_user_onboarding"
down_revision = "0004_six_digit_pin"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("profile_data", sa.JSON(), nullable=False, server_default=sa.text("'{}'")))
    op.add_column("users", sa.Column("onboarding_completed", sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column("users", sa.Column("onboarding_skipped", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    op.drop_column("users", "onboarding_skipped")
    op.drop_column("users", "onboarding_completed")
    op.drop_column("users", "profile_data")
