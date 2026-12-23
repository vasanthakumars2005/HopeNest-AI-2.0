# Security Policy

## Supported versions

Security fixes are currently applied to the active development branch, `main`.

## Reporting a vulnerability

Please do not publish exploit details, credentials, personal data or a working attack against real users in a public issue. Use GitHub's private vulnerability reporting feature if it is enabled for this repository. If it is unavailable, contact the repository owner privately and provide a concise description and reproduction steps.

## Current security posture

This repository is an early development foundation, not a production-ready service.

Implemented foundations include:
- Argon2id password hashing;
- opaque server-side sessions with hashed token storage and revocation;
- password changes that revoke other active sessions;
- account suspension that revokes active sessions;
- HttpOnly, SameSite session cookies;
- double-submit CSRF validation on implemented cookie-authenticated mutations;
- server-side role permission checks on reviewer routes;
- verified-only public opportunity listing;
- source evidence and audit/review persistence models;
- baseline HTTP security headers.

Before production deployment, complete and independently review:
- email verification and account recovery;
- login/register abuse protection and rate limiting;
- MFA and secure privileged-account provisioning;
- audit log immutability and retention controls;
- session cleanup, rotation and incident revocation procedures;
- HTTPS, secure cookie settings, strict CORS and deployment secrets;
- dependency, container and application security scanning;
- privacy notices, data export/deletion and applicable legal review;
- backup restoration, monitoring and incident response exercises.

Never commit real credentials, tokens, private keys, production database URLs or personal data.
