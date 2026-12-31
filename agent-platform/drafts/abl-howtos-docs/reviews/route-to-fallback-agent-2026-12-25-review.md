# HowTo Review: route-to-fallback-agent

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/route-to-fallback-agent.md`
**Topic:** 3.5 - How to route unclear requests to a fallback agent
**Verdict:** update-needed
**Risk:** High: an out-of-scope exit could end the conversation
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/route-to-fallback-agent-2026-12-25-draft.md`

## Proposed changes

- Add a tested route that explains a limit and keeps routing.
- Warn that `RETURN: false` plus completion ends the conversation.
- Correct `WHEN: true` behavior for `AGENT` and the classifier.
- Add `ROLE: router`, `RESUME_WITH` on the `MAP` example, and failure rows.
- Restructure How it works.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/route-to-fallback-agent-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/route-to-fallback-agent.md`
- `agent-platform/abl/how-to/route-to-fallback-agent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/route-to-fallback-agent-2026-12-25-evidence.md`
