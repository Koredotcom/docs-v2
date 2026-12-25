# HowTo Review: use-on-start-welcome

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-on-start-welcome.md`
**Topic:** 2.2 - How to use ON_START to greet users before the first message
**Verdict:** update-needed
**Risk:** Medium: the published text states startup handoff too broadly
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/use-on-start-welcome-2026-12-25-draft.md`

## Proposed changes

- Top-level `HANDOFF` runs only when no branch matches.
- A startup handoff target waits for the first user message.
- Add handoff precedence, lazy-start, and speech-to-speech limits.
- Language actions in a `DO` list can run before the welcome.
- Add `WELCOME_FIRST`, template and list forms, and the DO-only value warning.
- Add `Before you build`, `CALL` failure behavior, and hidden-welcome conditions.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/use-on-start-welcome-2026-12-25-evidence.md`.

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Top-level `HANDOFF` runs only when no branch matches. | Scenario map and sources in evidence | Published text changes |
| A startup handoff target waits for the first user message. | Scenario map and sources in evidence | Published text changes |
| Add handoff precedence, lazy-start, and speech-to-speech limits. | Scenario map and sources in evidence | Published text changes |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/use-on-start-welcome.md`
- `agent-platform/abl/how-to/use-on-start-welcome.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/use-on-start-welcome-2026-12-25-evidence.md`
