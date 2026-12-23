# HopeNest AI 2.0 — Initial Architecture

## Components

1. **Web client** — Next.js application for public discovery and authenticated experiences.
2. **API service** — FastAPI service; owns validation, authorization and business rules.
3. **Relational data store** — PostgreSQL for accounts, opportunities, sources, reviews and audit events.
4. **Future background workers** — scheduled source checks, notifications and moderation queues.

## Trust lifecycle for an opportunity

A future opportunity record should preserve:
- originating source and canonical source URL;
- discovery timestamp and last checked timestamp;
- evidence and reviewer notes;
- status such as unreviewed, pending review, verified, expired or rejected;
- a history of status changes.

AI-generated summaries must not independently change verification status. Conflicts, missing evidence and high-impact changes require human review.

## Access model

Planned roles: public visitor, registered user, moderator, verification team, administrator and super administrator. Every privileged action must be authorized by the API. The UI is never the security boundary.

## Initial non-goals

- No automatic application submission.
- No payment collection.
- No claim of government ownership, partnership or endorsement without formal authorization.
- No production authentication until session, recovery, abuse prevention and audit controls are implemented and tested.

## Deployment readiness

Before production: configure managed secrets, HTTPS, strict CORS, CSRF protections for cookie-authenticated mutations, rate limits, MFA for privileged roles, monitoring, audit retention, backup/restore drills, dependency scanning and applicable privacy/legal review.
