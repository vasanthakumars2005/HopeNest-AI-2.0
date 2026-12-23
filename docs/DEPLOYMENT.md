# Production deployment

This repository includes container build definitions and a Compose stack as a deployment starting point. It is **not a one-command public production launch**: configure the host, domain names, TLS reverse proxy, secrets, email delivery, backups, monitoring and security controls first.

## Required environment

Copy the template and replace all placeholders:

```bash
cp .env.production.example .env.production
```

Use a unique, long database password. URL-encode reserved characters in the password inside `DATABASE_URL`. Set `ALLOWED_ORIGINS` to a JSON array containing the exact HTTPS frontend origin. Set `NEXT_PUBLIC_API_BASE_URL` to the externally reachable API URL ending in `/api/v1`.

Never commit `.env.production`. Keep it readable only by the deployment operator.

## Build and start

On a host with Docker Engine and the Compose plugin:

```bash
docker compose --env-file .env.production -f compose.production.yaml config
docker compose --env-file .env.production -f compose.production.yaml build
docker compose --env-file .env.production -f compose.production.yaml up -d
docker compose --env-file .env.production -f compose.production.yaml ps
```

The API container applies Alembic migrations before starting Uvicorn. The database is not published to the host. The API and web ports are published for a TLS reverse proxy; do not expose them directly to the public internet without HTTPS and suitable network controls.

## Before opening traffic

1. Put a maintained TLS reverse proxy/load balancer in front of the web and API services. Route the frontend domain to port 3000 and API domain to port 8000.
2. Configure HTTPS, HSTS at the edge, firewall rules and trusted proxy settings.
3. Configure real SMTP delivery using the SMTP variables in `.env.production.example`. Email verification and password recovery endpoints are available; test delivery end-to-end before enabling public registration.
4. Add rate limits for login, registration, password recovery and other abuse-prone endpoints.
5. Require MFA for administrator and verification roles and review bootstrap administrator setup.
6. Configure encrypted, automated PostgreSQL backups and test restoration.
7. Configure central logs, error reporting, uptime monitoring and alerting. Do not log passwords, session tokens, reset tokens or sensitive personal data.
8. Run dependency and container vulnerability scans, review privacy/legal obligations and complete a security review.
9. Test signup, login/logout, CSRF rejection, role permissions, opportunity verification, expiry, saved items, audit access and database recovery in staging.
10. Confirm all CI jobs are green and perform a controlled staging release before production.

## Health checks

- Web: `/`
- API process: `/health`
- API plus database readiness: `/ready`

The API container health check uses `/ready`. Do not treat a healthy container as proof that email, backups, monitoring or the full user journey works.

## Rollback

Keep the previous application image and a verified database backup. Roll back application images only after checking migration compatibility; do not assume a database migration can be reversed safely. Take a backup before schema changes.
