# API service

FastAPI service for HopeNest AI 2.0.

## Run locally

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install -e ".[dev]"
```

Create a local `.env` from `.env.example`, then apply the database migration:

```bash
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Interactive API documentation is available at http://localhost:8000/docs.

## Current endpoints

- `GET /health` — process health check.
- `GET /ready` — database readiness check.
- `POST /api/v1/auth/register` — create a basic user account and send a verification email when SMTP is configured.
- `POST /api/v1/auth/verify-email` — verify an account using a single-use email token.
- `POST /api/v1/auth/resend-verification` — request another verification email without disclosing account existence.
- `POST /api/v1/auth/password/forgot` — request a single-use password reset link.
- `POST /api/v1/auth/password/reset` — reset a password and revoke active sessions.
- `POST /api/v1/auth/login` — create an opaque server-side session.
- `GET /api/v1/auth/me` — return the signed-in account.
- `PATCH /api/v1/auth/me` — update the display name with CSRF protection.
- `POST /api/v1/auth/password` — change password with CSRF protection and revoke other active sessions.
- `GET /api/v1/auth/sessions` — list the signed-in user’s active sessions.
- `POST /api/v1/auth/sessions/{id}/revoke` — revoke one of the signed-in user’s sessions with CSRF protection.
- `POST /api/v1/auth/logout` — revoke the current session; requires the CSRF header.
- `GET /api/v1/opportunities` — list verified, non-expired public opportunities only.
- `GET /api/v1/opportunities/id/{id}` — fetch one verified, non-expired opportunity.
- `GET /api/v1/saved-opportunities` — list the signed-in user’s saved, currently available opportunities.
- `POST /api/v1/saved-opportunities/{id}` — save a verified opportunity; requires CSRF validation.
- `DELETE /api/v1/saved-opportunities/{id}` — remove a saved opportunity; requires CSRF validation.
- `GET /api/v1/opportunities/review-queue` — list unreviewed opportunities for authorized reviewers.
- `POST /api/v1/opportunities/{id}/reviews` — submit a review decision; requires verification permission and evidence for verified decisions.
- `POST /api/v1/admin/opportunities` — submit an opportunity for review; requires content-management permission and CSRF validation.
- `GET /api/v1/admin/users` — paginated user directory for super administrators.
- `PATCH /api/v1/admin/users/{id}/role` — manage non-super-admin roles; requires super-administrator permission and CSRF validation.
- `PATCH /api/v1/admin/users/{id}/status` — suspend or reactivate an account; suspension revokes active sessions.

## Initial administrator setup

After applying migrations, provision the first super administrator once from a secure environment. Set `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` (12+ characters) and `BOOTSTRAP_ADMIN_NAME`, then run:

```bash
python scripts/bootstrap_super_admin.py
```

The command refuses to run if a super administrator already exists or the email is already registered. It does not print the password. Remove the bootstrap secret from the environment immediately after use. The bootstrap account begins with email verification pending; configure SMTP and complete email verification before production use.

## Checks

```bash
alembic upgrade head
pytest
```

The health endpoint checks the API process only. It does not verify database, queue or third-party service availability.

## Security notes

Session tokens are random opaque values; only SHA-256 token digests are stored in the database. Session cookies are HttpOnly and SameSite=Lax. Cookies are marked Secure outside development/test. Unsafe cookie-authenticated operations must validate the CSRF token. Configure HTTPS, a production origin allowlist, rate limiting, SMTP delivery, MFA for privileged roles and monitoring before production deployment.
