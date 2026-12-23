# Roles and Permissions

This is the initial authorization policy. The API must enforce every permission on the server. Hiding a control in the frontend is not authorization.

| Account level | Intended capabilities |
| --- | --- |
| Public visitor | Browse publicly available, verified opportunities and source details |
| Registered user | Manage own profile and preferences; save opportunities and submit reports when those features are released |
| Moderator | Review user reports and moderate community content within assigned scope |
| Verification team | Assess source evidence and recommend opportunity verification decisions |
| Administrator | Manage platform operations, accounts and approved content workflows |
| Super administrator | Manage privileged configuration and administrator access with additional safeguards |

## Required safeguards

- New registrations always receive the basic registered-user role.
- No public endpoint accepts a role field from a registration request.
- Privileged role grants and changes require an authenticated, authorized administrator and an audit event.
- Super-administrator access requires MFA before privileged operations are enabled.
- High-impact actions should use explicit confirmation and append-only audit records.
- Verification reviewers should not silently overwrite source evidence or erase review history.
- Role changes, account suspension and recovery events must be logged.
- Use least privilege and scope moderation/verification assignments where practical.

## Implementation status

The user model currently defines the role enum and registration assigns the basic user role. Full login/session management, permission dependencies, MFA, role administration and audit workflows remain planned work. Do not treat the role enum alone as a complete authorization system.


## Provisioning and administration

The first super administrator is provisioned once using the backend bootstrap command documented in `services/api/README.md`. The role-management API cannot promote an account to super administrator. Super administrators can manage other non-super-admin roles; administrators can suspend accounts within the limits enforced by the API. Suspending an account revokes its active sessions.
