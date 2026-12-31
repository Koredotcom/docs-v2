# HowTo Review: terminal-agent-handoff

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/terminal-agent-handoff.md`
**Topic:** 4.6 - Terminal agent handoff
**Verdict:** update-needed
**Risk:** High: broken example
**Draft:** `reviews/terminal-agent-handoff-2026-12-26-draft.md`

## Proposed changes

- **Code:** block 1 changed. As published, the dispute route is never offered.
- `ENABLED_WHEN` rule: a missing value turns the route off.
- `ON_FAILURE: ESCALATE` marks the session; no person is reached.
- Hand-back depends on the turn, not on direct parent only.
- External agents are valid targets.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Missing value disables a route | execution/routing-availability.ts:92-96 | Was wrong |
| Model call on a disabled route skips `ON_FAILURE` | execution/routing-availability-dispatch.ts:29-37 | Was wrong |
| Escalate only marks the session | execution/routing-executor.ts:32952 | No human reached |
| Hand-off stack resets after a permanent handoff | execution/routing-executor.ts ~11635 | Was wrong |
| `PRIORITY` orders runtime picks only | execution/routing-executor.ts:30702 | Troubleshooting |

Scores, open items and proof: `evidence/terminal-agent-handoff-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/terminal-agent-handoff.md`
- `agent-platform/abl/how-to/terminal-agent-handoff.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/terminal-agent-handoff-2026-12-26-evidence.md`
