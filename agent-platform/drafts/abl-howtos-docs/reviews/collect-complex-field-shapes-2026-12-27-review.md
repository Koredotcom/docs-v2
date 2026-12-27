# HowTo Review: collect-complex-field-shapes

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-complex-field-shapes.md`
**Topic:** 6.10 - How to collect lists, ranges, preferences, and attachments
**Verdict:** update-needed. Risk: high. The first two examples give wrong results.

## Proposed changes

- Hotel example: add `strategy: llm`, `inline_gather: true`, and `!= null` conditions. Stop claiming it searches.
- Hotel example: add `strategy: llm` to the optional fields, so they are captured.
- Shipment example: add `ON_FAIL`. Convert the weight in its own step. Add a `check_window` step for one-ended dates.
- Fix `CONTAINS`, `{{#each}}`, `temporal`, unit conversion, and `entity_ref` claims.
- Add: multi-item lists work for text only; upload text-reply and timeout behavior; trace level.
- Replace `{{related}}` with `## Related HowTos`.

## Deleted content

| Deleted | Why |
| ------- | --- |
| "a currency range of \"$100 to $300\" gives `100` and `300`" | False at top level without `strategy: llm`. |
| "`CONTAINS` works on text only. Always false." | It now tests list items. |
| "Reading `range IS SET`" mistake row | Replaced by "Testing a range with `IS SET`". |
| `IS SET` as the both-ends test | True for a missing end in `COMPLETE`. |

## Evidence

| Claim in published article | Current evidence | Impact |
| -------------------------- | ---------------- | ------ |
| "100 and 300" fills `low` and `high` | Run: `budget` stored as `100` | `COMPLETE` never fires |
| `IS SET` tests both ends | Run: fires with `low` only, prints "100 to  USD" | Wrong completion |
| "around 200" does not complete | Run: stored as `200`; later "up to 300" ignored | Stall |
| "5 kg" sends pounds | Run: sends `5` when other fields arrive later | Wrong quote |
| (missing) one-ended date | Run: tool gets the text `{{ship_window.high}}` | Bad tool call |
| `CONTAINS` always false on a list | Run: true for an exact item | Wrong guidance |

## Product bugs (for engineering)

1. Top-level `number`, `integer`, `currency` range: the recognizer stores one number.
2. `COMPLETE`: `x.high IS SET` is true when `high` is missing.
3. `convert_to` is skipped unless that turn completes the step.
4. One end completes a range. An unresolved `{{...}}` reaches the tool.
5. Number, enum, and date lists cannot take several values from one message.
6. `temporal` is not enforced on ranges.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-complex-field-shapes.md`
- `agent-platform/abl/how-to/collect-complex-field-shapes.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-complex-field-shapes-2026-12-27-evidence.md`
