# Opportunity Verification Policy

## Public display rule

Only opportunities with status `verified` are returned by the public catalogue endpoint. Unreviewed, pending-review, expired and rejected records are not exposed by that endpoint.

## Evidence record

Each opportunity should retain:
- a canonical source URL and source identity;
- the date discovered and last checked;
- evidence supporting eligibility, deadlines and application instructions;
- the reviewer and review timestamp;
- status transitions and reasons;
- a recheck schedule or expiry rule.

## Human review

AI may help summarize source material, extract candidate fields and identify changes. It must not independently mark an opportunity verified. Conflicting sources, unclear eligibility, missing dates or high-impact changes must be escalated for human review.

## User-facing clarity

Show the source name, official source link, current status and last checked date where available. Label AI-generated summaries as explanations, not official notices. Do not imply government endorsement or partnership without authorization.
