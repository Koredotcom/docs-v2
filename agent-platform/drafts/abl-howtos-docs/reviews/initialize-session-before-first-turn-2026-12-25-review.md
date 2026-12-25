# HowTo Review: initialize-session-before-first-turn

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/initialize-session-before-first-turn.md`
**Topic:** 2.6 - How to initialize session variables before the first user turn
**Verdict:** update-needed
**Risk:** Medium: client data can fill identity values
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/initialize-session-before-first-turn-2026-12-25-draft.md`

## Proposed changes

- Warn that caller data is client-controlled and can fill identity values.
- Correct lazy-start, channel delivery, and language-override statements.
- Note `CALL` failure and link handoff and lookup HowTos.
- Rename the constants example to match its code.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/initialize-session-before-first-turn-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/initialize-session-before-first-turn.md`
- `agent-platform/abl/how-to/initialize-session-before-first-turn.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/initialize-session-before-first-turn-2026-12-25-evidence.md`
