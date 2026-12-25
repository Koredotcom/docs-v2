# HowTo Review: route-by-user-intent

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/route-by-user-intent.md`
**Topic:** 3.1 - How to route conversations based on user intent
**Verdict:** update-needed
**Risk:** Medium: several routing statements were wrong
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/route-by-user-intent-2026-12-25-draft.md`

## Proposed changes

- Say when a condition routes before the model runs.
- Say that an `intent.category` test does not check that the category is right.
- Restrict the fallback pattern to `SUPERVISOR`.
- Correct the inline `history` behavior: it now warns. Add `last_6`.
- Correct how `PASS` values are filled and what `seededFields` lists.
- Say that quoted routes work only with the pipeline off.
- Add Studio steps and page links.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/route-by-user-intent-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/route-by-user-intent.md`
- `agent-platform/abl/how-to/route-by-user-intent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/route-by-user-intent-2026-12-25-evidence.md`
