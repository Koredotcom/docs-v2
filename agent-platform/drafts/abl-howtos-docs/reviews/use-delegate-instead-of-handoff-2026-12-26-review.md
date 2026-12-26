# HowTo Review: use-delegate-instead-of-handoff

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-delegate-instead-of-handoff.md`
**Topic:** 4.2 - When to use DELEGATE instead of HANDOFF
**Verdict:** update-needed
**Risk:** High: data exposure
**Draft:** `reviews/use-delegate-instead-of-handoff-2026-12-26-draft.md`

## Proposed changes

- **Code:** all four parent and child blocks changed. As published, neither example works.
- New section: what the child receives. `INPUT` is not a privacy boundary.
- Timeout and `escalate` can show internal error text; `escalate` reaches no human.
- Limits: 10 nested, 64 per turn, 30 s default, partial return, `INPUT` paths only.
- Fan-out, `ENABLED_WHEN`, result-schema and `PASS` rules corrected.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Child receives non-GATHER parent values | apps/runtime/src/services/execution/routing-executor.ts:23361-23503 | Data exposure |
| Delegate timeout is terminal | execution/reasoning-executor.ts:11209; delegate-safety.test.ts:967 | Failure path |
| Escalate only marks the session | apps/runtime/src/services/execution/routing-executor.ts:32724 | No human reached |
| 64 delegations a turn | execution/delegate-turn-budget.ts:18 | New limit |
| RETURNS only applied by executeDelegate | apps/runtime/src/services/execution/routing-executor.ts:23893 | Fan-out |
| ENABLED_WHEN re-evaluated | execution/routing-availability-snapshot.ts:177 | Was wrong |
| Schema rule needs all targets type-like | compiler/src/platform/ir/delegate-result-contract.ts:12-53 | Was overstated |

Scores, open items and proof: `evidence/use-delegate-instead-of-handoff-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/use-delegate-instead-of-handoff.md`
- `agent-platform/abl/how-to/use-delegate-instead-of-handoff.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/use-delegate-instead-of-handoff-2026-12-26-evidence.md`
