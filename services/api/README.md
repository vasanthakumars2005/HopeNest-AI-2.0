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
- `POST /api/v1/auth/register` — create a basic user account.
- `POST /api/v1/auth/login` — create an opaque server-side session.
- `GET /api/v1/auth/me` — return the signed-in account.
- `PATCH /api/v1/auth/me` — update the display name with CSRF protection.
- `POST /api/v1/auth/logout` — revoke the current session; requires the CSRF header.
- `GET /api/v1/opportunities` — list verified public opportunities only.
- `GET /api/v1/opportunities/review-queue` — list unreviewed opportunities for authorized reviewers.
- `POST /api/v1/opportunities/{id}/reviews` — submit a review decision; requires verification permission and evidence for verified decisions.

## Checks

```bash
alembic upgrade head
pytest
```

The health endpoint checks the API process only. It does not verify database, queue or third-party service availability.

## Security notes

Session tokens are random opaque values; only SHA-256 token digests are stored in the database. Session cookies are HttpOnly and SameSite=Lax. Cookies are marked Secure outside development/test. Unsafe cookie-authenticated operations must validate the CSRF token. Configure HTTPS, a production origin allowlist, rate limiting, email verification, MFA for privileged roles and monitoring before production deployment.
