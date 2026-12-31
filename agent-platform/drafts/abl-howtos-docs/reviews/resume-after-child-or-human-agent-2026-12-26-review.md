# HowTo Review: resume-after-child-or-human-agent

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/resume-after-child-or-human-agent.md`
**Topic:** 4.10 - Resume after a child or human agent
**Verdict:** update-needed
**Risk:** High: chats stay stuck
**Draft:** `reviews/resume-after-child-or-human-agent-2026-12-26-draft.md`

## Proposed changes

- A resolve API call does not return the chat to the agent.
- A still-true trigger escalates again. Guard added.
- Delegate example fixed: `SET` moved under `ON_SUCCESS`.
- Reserved names, hand-back timing and task expiry corrected.
- New HTTP request sample.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Resolve API leaves the session escalated | services/escalation/resolution-handler.ts | Stuck chat |
| Trigger re-fires after desk end | services/agent-transfer/runtime-transfer-end.ts | Duplicate task |
| Inbox answer text and sender | routes/human-tasks.ts ~1300 | Was wrong |
| No team means no expiry | execution/routing-executor.ts:24606; services/sla-checker.ts | Was wrong |

Scores, open items and proof: `evidence/resume-after-child-or-human-agent-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/resume-after-child-or-human-agent.md`
- `agent-platform/abl/how-to/resume-after-child-or-human-agent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/resume-after-child-or-human-agent-2026-12-26-evidence.md`
