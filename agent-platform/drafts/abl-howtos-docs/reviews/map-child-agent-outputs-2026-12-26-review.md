# HowTo Review: map-child-agent-outputs

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/map-child-agent-outputs.md`
**Topic:** 5.7 - How to map child-agent outputs back to parent-agent variables
**Verdict:** update-needed
**Risk:** High: the main example can confirm with a blank value
**Draft:** `reviews/map-child-agent-outputs-2026-12-26-draft.md`

## Proposed changes

- **Code (block 1):** removed `SET` and `delivery_confirmed`. `COMPLETE` now checks `delivery_postcode`. As published, an early hand-back replies "ships to ." and ends the conversation.
- Fixed: without `MAP`, gathered values and tool results do come back.
- Fixed: `continue` checks `WHEN` routes at once.
- Added: early hand-back, type, empty-value, reserved-name, redaction and `execution_tree` rules; `CLEAR`/`CALL` order; troubleshooting rows.
- Restored the handoff failure-path checklist item.
- **Deleted:** the `SET` explanation in "Variable sources" (code removed). The mistake "Returning `""` to clear a delegate variable" (kept as a `RETURNS` rule). The checklist item "a child that never completes" (replaced by early hand-back).

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| `SET` runs on early hand-back | run; routing-executor.ts `applyHandoffOnReturnEffects` | Blank confirmation |
| Values return without `MAP` | run; routing-executor.ts ~17125-17550 | Published concept was wrong |
| `continue` checks routes, except the one just returned | run | Published step was wrong |
| Reserved target skips `SET` only on completion | run | Some values still copy |

Proof and open items: `evidence/map-child-agent-outputs-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/map-child-agent-outputs.md`
- `agent-platform/abl/how-to/map-child-agent-outputs.mdx`
- `agent-platform/drafts/abl-howtos-docs/topics.md` (cursor)
