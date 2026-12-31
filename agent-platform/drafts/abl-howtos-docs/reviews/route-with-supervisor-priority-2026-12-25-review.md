# HowTo Review: route-with-supervisor-priority

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/route-with-supervisor-priority.md`
**Topic:** 3.2 - How to route conversations using supervisor priority rules
**Verdict:** update-needed
**Risk:** High: caller data can pass the consent gate
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/route-with-supervisor-priority-2026-12-25-draft.md`

## Proposed changes

- Warn that caller data can set `consent_recorded`, and give the server-side method.
- Correct `action: continue`: in this example it reaches `Triage_Agent`.
- Add the gate to the `ENABLED_WHEN` snippet.
- Correct the refusal-message and return-path statements.
- State that the example has no decline path.
- Add Studio steps and page links.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/route-with-supervisor-priority-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/route-with-supervisor-priority.md`
- `agent-platform/abl/how-to/route-with-supervisor-priority.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/route-with-supervisor-priority-2026-12-25-evidence.md`
