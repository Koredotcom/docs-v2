# HowTo Review: personalize-returning-user-welcome

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/personalize-returning-user-welcome.md`
**Topic:** 2.3 - How to personalize a welcome message for returning users
**Verdict:** update-needed
**Risk:** Medium: the published example can print an empty plan name
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/personalize-returning-user-welcome-2026-12-25-draft.md`

## Proposed changes

- Require both name and tier before printing the plan; add a name-only branch.
- Guard the tool-text example with `WHEN`, and say what happens without `content`.
- Replace the entitlement claim in the host-data example.
- Say the memory example only reads, and host values never grant access.
- Add `Before you build`.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/personalize-returning-user-welcome-2026-12-25-evidence.md`.

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Require both name and tier before printing the plan; add a name-only branch. | Scenario map and sources in evidence | Published text changes |
| Guard the tool-text example with `WHEN`, and say what happens without `content`. | Scenario map and sources in evidence | Published text changes |
| Replace the entitlement claim in the host-data example. | Scenario map and sources in evidence | Published text changes |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/personalize-returning-user-welcome.md`
- `agent-platform/abl/how-to/personalize-returning-user-welcome.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/personalize-returning-user-welcome-2026-12-25-evidence.md`
