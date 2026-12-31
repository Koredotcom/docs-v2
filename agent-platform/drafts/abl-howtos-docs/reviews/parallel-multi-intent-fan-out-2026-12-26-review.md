# HowTo Review: parallel-multi-intent-fan-out

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/parallel-multi-intent-fan-out.md`
**Topic:** 4.8 - Parallel multi-intent fan-out
**Verdict:** update-needed
**Risk:** High: broken example, wrong-order data
**Draft:** `reviews/parallel-multi-intent-fan-out-2026-12-26-draft.md`

## Proposed changes

- **Design change:** `DELEGATE` targets become returning `HANDOFF` routes with `CONTEXT.pass`.
- Added a guard for a second order number.
- Sequential mode does not apply `RETURNS` or `ON_FAILURE`.
- **Deleted:** delegate-only sequential text and merge-behavior claims (false on this path).

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Branches receive only `HANDOFF` pass values and non-gathered values | execution/routing-executor.ts:3961-3999 | Broken example |
| 10 branches per runtime instance | execution/routing-executor.ts:9442, 11380 | Was wrong |
| Model routing calls are not dependency-checked | multi-intent/routing-call-strategy.ts:49-80 | Was wrong |

Scores, open items and proof: `evidence/parallel-multi-intent-fan-out-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/parallel-multi-intent-fan-out.md`
- `agent-platform/abl/how-to/parallel-multi-intent-fan-out.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/parallel-multi-intent-fan-out-2026-12-26-evidence.md`
