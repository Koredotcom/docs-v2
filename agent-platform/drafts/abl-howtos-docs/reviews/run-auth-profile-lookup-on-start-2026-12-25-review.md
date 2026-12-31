# HowTo Review: run-auth-profile-lookup-on-start

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/run-auth-profile-lookup-on-start.md`
**Topic:** 2.4 - How to run an authentication or profile lookup during welcome
**Verdict:** update-needed
**Risk:** High: the published example shows account status without checking verification
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/run-auth-profile-lookup-on-start-2026-12-25-draft.md`

## Proposed changes

- **Security:** run the lookup only when `session.identityTier == 2`.
- **Security:** require an account ownership check for caller-supplied IDs.
- Stop telling users to sign in when a verified lookup fails.
- Fix the contradiction about a `WHEN` beside `CALL`.
- Note the language exception and the DO-only value warning.
- Add `Before you build`, a prefetch timeout, and related links.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/run-auth-profile-lookup-on-start-2026-12-25-evidence.md`.

| Claim | Current evidence | Impact |
| --- | --- | --- |
| **Security:** run the lookup only when `session.identityTier == 2`. | Scenario map and sources in evidence | Published text changes |
| **Security:** require an account ownership check for caller-supplied IDs. | Scenario map and sources in evidence | Published text changes |
| Stop telling users to sign in when a verified lookup fails. | Scenario map and sources in evidence | Published text changes |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/run-auth-profile-lookup-on-start.md`
- `agent-platform/abl/how-to/run-auth-profile-lookup-on-start.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/run-auth-profile-lookup-on-start-2026-12-25-evidence.md`
