# HowTo Review: switch-active-agent

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/switch-active-agent.md`
**Topic:** 3.8 - How to switch the active agent during a conversation
**Verdict:** update-needed
**Risk:** High: the page missed that control can return before the child finishes
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/switch-active-agent-2026-12-25-draft.md`

## Proposed changes

- List every way control returns, with `HAND_BACK`.
- Add a complete, tested sign-in gate with a code check.
- Add `resume_with` table, topic-change settings, and gate failure cases.
- Remove the unactionable project-default sentence.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/switch-active-agent-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/switch-active-agent.md`
- `agent-platform/abl/how-to/switch-active-agent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/switch-active-agent-2026-12-25-evidence.md`
