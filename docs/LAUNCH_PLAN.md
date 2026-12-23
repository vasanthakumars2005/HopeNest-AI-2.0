# HopeNest AI 2.0 launch plan

## Decision

The selected release path is **private testing followed by a public launch**. The project will not open public registration until the staging gate below is satisfied.

## Phase 1 — Private staging

- Deploy the application to a staging environment using the production container definitions.
- Use separate staging database credentials, secrets, domain names and email configuration. Never reuse production secrets.
- Restrict access to invited testers at the edge or hosting platform while keeping application authorization enabled.
- Configure HTTPS, SMTP, backups, monitoring and error reporting before inviting testers.
- Keep real beneficiary or sensitive personal data out of staging unless there is an approved data-handling process.

## Phase 2 — Verification and hardening

Run and record these checks in staging:

- CI is green for API tests, web build, lint/style checks and container builds.
- Registration, email verification, resend verification, login, logout and password reset work end-to-end with real email delivery.
- CSRF protection, session expiry/revocation and password-change session invalidation work.
- Role permissions are tested for visitors, users, moderators, verification staff and administrators.
- Opportunity submission, review, verification, expiry, public listing, search and saved items work.
- Audit events are restricted to authorized roles and do not expose secrets.
- Database backup and restore have been tested.
- Rate limits, administrator MFA, TLS, security headers, dependency/container scans and operational alerts are configured.
- Privacy notice, terms, support contact and incident-response ownership are ready.

Track failures as issues; do not waive security or data-integrity failures to meet a launch date.

## Phase 3 — Controlled public launch

- Take a verified production database backup and deploy the approved release.
- Keep public registration disabled until the production smoke tests pass.
- Open registration gradually and monitor errors, abuse signals, email delivery, API latency and database health.
- Keep a rollback plan and the previous known-good application image available.
- Pause registration or roll back if a critical security, data-loss or availability issue appears.

## Release gate

Public launch is approved only when the staging checks are complete, CI is green, operational controls are active, and a responsible operator has reviewed the production configuration. A successful container build alone is not production readiness.
