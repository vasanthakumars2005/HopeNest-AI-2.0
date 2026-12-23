# HopeNest AI 2.0

A trusted, accessible platform for discovering community assistance, public-benefit programmes, education, employment and other opportunities.

## Project status

**Early development — foundation, accounts and opportunity verification.** Core web/API scaffolding and initial user workflows are committed. Features are developed incrementally; verification and production readiness must be earned through testing and review.

## Architecture

- **Web:** Next.js App Router, React, TypeScript
- **API:** Python, FastAPI
- **Database:** PostgreSQL (introduced through the backend configuration)
- **API contract:** JSON over HTTP

## Repository layout

```
apps/web/          Next.js frontend
services/api/      FastAPI backend
docs/              Architecture and product principles
```

## Local development

### Web

Requirements: Node.js 20.9+ and npm.

```bash
cd apps/web
npm install
npm run dev
```

Open http://localhost:3000.

### API

Requirements: Python 3.11+ and Docker Compose for the local PostgreSQL service.

Start the database from the repository root:

```bash
docker compose up -d db
```

```bash
cd services/api
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -e .
uvicorn app.main:app --reload --port 8000
```

API health endpoint: http://localhost:8000/health

## Current application routes

- `/` — public landing page.
- `/opportunities` — verified-only opportunity catalogue with source links.
- `/opportunities/[id]` — verified opportunity detail and original source link.
- `/register` — account registration.
- `/login` — sign-in.
- `/account` — authenticated profile, password, session and saved-opportunity management.
- `/review` — permission-gated internal opportunity verification queue.
- `/submit` — permission-gated opportunity submission form for content administrators.
- `/admin/users` — super-administrator user-role management screen.

API routes are documented in [`services/api/README.md`](services/api/README.md).

## Environment

Copy `services/api/.env.example` to `services/api/.env` and `apps/web/.env.example` to `apps/web/.env.local`. For local PostgreSQL, keep the database password aligned with the value in `compose.yaml`. Never commit real credentials, tokens, private keys, or production secrets.

## Product and safety principles

- Clearly distinguish official source information from AI-generated explanations.
- Do not label an opportunity verified without evidence and a recorded review.
- Show source links and the date information was last checked.
- Route conflicting or incomplete evidence to human review.
- Keep essential opportunity information and official application links accessible.
- Collect only personal data required for a clearly explained purpose.
- Enforce permissions on the server, not only in the interface.
- Do not automatically submit applications or make payments.

## Deployment

Container build files and a production Compose starting point are provided. Read the [production deployment guide](docs/DEPLOYMENT.md) and configure HTTPS, private secrets, SMTP, backups, monitoring and the remaining security controls before opening public traffic.

## Security

The starter is not production-ready. Before deployment, configure HTTPS, secure session management, CSRF protection where applicable, rate limits, privileged-account MFA, audit logging, backups and restore tests, monitoring, and privacy/legal review.

## Contributing

Use small, reviewable changes. Add tests for new behavior and never include secrets or real personal data in fixtures.
