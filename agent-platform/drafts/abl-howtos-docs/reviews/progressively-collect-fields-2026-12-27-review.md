# HowTo Review: progressively-collect-fields

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/progressively-collect-fields.md`
**Topic:** 6.5 - How to progressively collect fields only when needed
**Verdict:** update-needed

**Risk: high.** The minimal example does not gate fields as described.

## Proposed changes

- Move the travel example to a `FLOW` step. State that a top-level `GATHER` does not hold fields back.
- Say early answers are dropped and asked again. Add the `extraction_pattern` exception (only without `CORRECTIONS`).
- Name `CORRECTIONS: true`. A correction clears `depends_on` fields only.
- Transfer example: add `CORRECTIONS`, `depends_on` on `swift_code`, and a conditional SWIFT line.
- Say a `FLOW` step never asks for an optional field.
- Add the second way to gate: a `CHECK` branch to a separate step.
- Add a mistake row: step-level `WHEN` did not skip a step entered by `THEN`.
- Fix verification, two mistake rows, and add troubleshooting rows.
- Replace the literal `{{related}}` with `## Related HowTos`.

Deleted:

- Top-level `GATHER` travel example and its `COMPLETE` block.
- `memo` field in the transfer example. It was never asked and printed `memo .`.
- "Progressive collection works on a top-level `GATHER`... property names are the same."
- Trace step for `gather_slot_ledger` (needs verbose tracing). Claim that `dsl_collect` shows active fields.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Inactive fields are not asked (top-level) | Run: model prompt lists all three fields | Wrong |
| Early values are not stored (top-level) | Run: one message filled all three travel fields | Wrong |
| Transfer example output | Run: `SWIFT , memo .` on domestic | Broken |
| `memo` prompt | Run: never asked | Broken |
| Corrections clear dependents | Run: `swift_code` stayed after change to domestic | Incomplete |
| `dsl_collect` shows active fields | Run: lists all fields | Wrong |
| Multi-line `depends_on` | Run: phantom field; warning only at top level | Imprecise |

## Human review

- `agent-platform/abl/how-to/progressively-collect-fields.mdx` has the same errors. Not edited.
- `abl/reference/gather.mdx` shows `activation: required` with `depends_on`, which does not gate (found 2026-11-08, not rechecked).

## Product bugs

- Top-level `GATHER`: the prompt ignores `activation`, and extraction includes an inactive field that a condition reads.
- A `number` field stored `5` from "5 star, 3 nights" (top-level).
- A correction does not clear `when`-gated fields.
- Inline `activation: { when }`, unknown modes and multi-line `depends_on` compile without errors.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/progressively-collect-fields.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/progressively-collect-fields-2026-12-27-evidence.md`
