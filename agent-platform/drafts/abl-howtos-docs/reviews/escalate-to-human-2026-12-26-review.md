# HowTo Review: escalate-to-human

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/escalate-to-human.md`
**Topic:** 4.3 - When to escalate a conversation to a human
**Verdict:** update-needed
**Risk:** High: voice and stuck sessions
**Draft:** `reviews/escalate-to-human-2026-12-26-draft.md`

## Proposed changes

- **Code:** blocks 2, 8 and 9 changed (flow step waits; unquoted constraint reasons).
- Voice needs `voice.call_transfer_type`.
- Marking-only escalation leaves the session escalated; recovery for task-only sessions.
- `ON_ERROR`, guardrail, Amazon Connect, forwarding, condition rules corrected.
- Scope line for agent-transfer tools and `connector_action`.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Triggers skipped once escalated | apps/runtime/src/services/execution/routing-executor.ts:24206 | Was wrong advice |
| Placeholder reply after marking escalation | runtime-executor.ts:4718, 33995 | Customer-visible |
| Voice without transfer type is refused | apps/runtime/src/services/execution/routing-executor.ts:25141 | Voice failure |
| ON_ERROR without block | execution/flow-step-executor.ts:32796; reasoning-executor.ts:27871 | Was wrong |
| Reason over 500 is cut | apps/runtime/src/services/execution/routing-executor.ts:24474 | Was wrong |
| Setup failures still confirm | apps/runtime/src/services/execution/routing-executor.ts:25520-26000 | Silent failure |

Scores, open items and proof: `evidence/escalate-to-human-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/escalate-to-human.md`
- `agent-platform/abl/how-to/escalate-to-human.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/escalate-to-human-2026-12-26-evidence.md`
