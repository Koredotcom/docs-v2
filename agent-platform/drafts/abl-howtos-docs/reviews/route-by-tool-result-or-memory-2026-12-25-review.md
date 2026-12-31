# HowTo Review: route-by-tool-result-or-memory

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/route-by-tool-result-or-memory.md`
**Topic:** 3.4 - How to route conversations based on tool results or memory values
**Verdict:** update-needed
**Risk:** High: a browser can set the values the page routes on
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/route-by-tool-result-or-memory-2026-12-25-draft.md`

## Proposed changes

- Route on data only for verified users; give the server-side method.
- Send unknown fraud risk to review (`!=`), so a failed lookup is not treated as standard.
- Correct missing-value, `RECALL`, and trace statements.
- Say how to bind the tool, save memory, and run each test.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/route-by-tool-result-or-memory-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/route-by-tool-result-or-memory.md`
- `agent-platform/abl/how-to/route-by-tool-result-or-memory.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/route-by-tool-result-or-memory-2026-12-25-evidence.md`
