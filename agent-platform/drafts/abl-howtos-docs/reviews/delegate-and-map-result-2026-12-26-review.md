# HowTo Review: delegate-and-map-result

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/delegate-and-map-result.md`
**Topic:** 4.7 - Delegate and map the result
**Verdict:** update-needed
**Risk:** High: broken examples
**Draft:** `reviews/delegate-and-map-result-2026-12-26-draft.md`

## Proposed changes

- **Code:** blocks 1-4 changed. As published, failures give blank replies, internal text or an ended conversation.
- Only some values pass to the sub-agent automatically. Map the rest in `INPUT`.
- A missing `INPUT` value does not stop the sub-agent. Guard with `WHEN`.
- `escalate` reaches no human; timeout can show raw text.
- New limits and rules: partial return, 64 a turn, `ON_FAIL` on `DELEGATE` entries.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Caller values passed to sub-agent | apps/runtime/src/services/execution/routing-executor.ts:3999, ~23375 | Missing data |
| Partial return succeeds | routing-executor.ts ~23890 | Silent gaps |
| 64 delegations a turn | execution/delegate-turn-budget.ts:18 | New limit |
| Only `orchestrator` or no role may delegate | compiler compiler.ts:1775 | Compile error |
| Blocked `WHEN` runs `ON_FAILURE` | routing-executor.ts ~22440 | Failure path |

Scores, open items and proof: `evidence/delegate-and-map-result-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/delegate-and-map-result.md`
- `agent-platform/abl/how-to/delegate-and-map-result.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/delegate-and-map-result-2026-12-26-evidence.md`
