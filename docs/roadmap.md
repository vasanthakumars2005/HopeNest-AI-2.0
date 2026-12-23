# Implementation Roadmap

## Phase 1 — Foundation
- [x] Create repository and baseline documentation
- [x] Scaffold Next.js web app
- [x] Scaffold FastAPI service and health endpoint
- [x] Add CI and automated API test workflow
- [x] Add API lint checks
- [ ] Add formatting checks
- [x] Add database configuration and initial Alembic migration

## Phase 2 — Identity and access
- [x] Basic registration with password hashing
- [ ] Email verification and resend flow
- [x] Secure sign-in, sign-out and session revocation foundation
- [x] Authenticated password change with other-session revocation
- [ ] Password reset and account recovery
- [x] Initial role model and permission policy
- [x] Server-side permission checks for verification and role management
- [x] Super-admin role-management endpoint and screen
- [x] Account suspension with active-session revocation
- [x] One-time super-admin bootstrap command
- [x] Audit events for account and review actions
- [x] Basic self-service session listing and revocation
- [ ] MFA and immutable audit-log retention controls
- [x] Permission-protected, paginated audit-event API with action/entity filters and access-control tests

## Phase 3 — Opportunity catalogue
- [x] Opportunity and source data model
- [x] Permission-protected admin opportunity intake
- [x] Initial verified-only public catalogue endpoint
- [x] Expiry dates and automatic exclusion of expired listings
- [x] Authenticated save/unsave opportunities and account saved-list view
- [x] Basic text search and category filters
- [x] Verified opportunity detail pages
- [x] Source attribution and freshness fields
- [x] Expiry handling
- [ ] Duplicate opportunity detection

## Phase 4 — Verification and moderation
- [x] Evidence submission and permission-protected review endpoint
- [x] Human verification decision updates opportunity status
- [x] Audit and review-history persistence models
- [x] Reviewer queue UI
- [x] Read-only administrator audit-event API
- [ ] Audit dashboard UI and immutable database enforcement
- [ ] Reviewer history and appeal/reporting workflow
- [ ] Scheduled source rechecks

## Phase 5 — AI assistance
- [ ] Grounded summaries with source references
- [ ] Clear labels for generated explanations
- [ ] Safe fallback when sources conflict or are unavailable
- [ ] Evaluation for accuracy, accessibility and harmful errors

## Phase 6 — Operations
- [ ] Notifications and user preferences
- [ ] Admin dashboards and operational metrics
- [ ] Accessibility, privacy and security review
- [ ] Load testing, backups and deployment automation


## Current implementation snapshot

The repository now includes the web landing page, registration/sign-in/account screens, FastAPI service, user/session models, role policy, opportunity/source models, initial migration and a CI workflow. Automated CI completion has not yet been confirmed. Email verification, password recovery, MFA, audit dashboard UI and immutable retention controls, reviewer appeals, automated source ingestion and production deployment are not implemented yet.
