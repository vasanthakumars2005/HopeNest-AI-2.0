# Audit and Review Records

## Audit events

Administrative and verification actions should produce an audit event containing the actor (when known), action, entity type, entity identifier, event time and minimal structured context. Avoid copying passwords, session tokens, recovery tokens or unnecessary personal data into audit metadata.

Audit records are append-only by application policy. Corrections should be represented by a new event, not by silently rewriting history. Production database permissions should prevent ordinary application workflows from updating or deleting audit rows.

## Opportunity reviews

Review records preserve the reviewer, decision, notes, evidence link and timestamp. Opportunity status is a current summary; review rows are the historical explanation for how it reached that state.

## Implementation status

The initial persistence models are present. Review APIs, authorization checks, immutable database enforcement, retention policy and admin UI are still to be implemented.
