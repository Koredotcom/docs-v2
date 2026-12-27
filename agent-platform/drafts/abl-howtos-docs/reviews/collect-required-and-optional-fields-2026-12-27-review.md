# HowTo Review: collect-required-and-optional-fields

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-required-and-optional-fields.md`
**Topic:** 6.3 - How to collect required and optional fields from users
**Verdict:** update-needed
**Risk:** high. Readers who rely on `required: true` can lose mandatory data.

Draft: `reviews/collect-required-and-optional-fields-2026-12-27-draft.md`

## Proposed changes

- State that `required` does not stop a reasoning agent from ending. Use a `REASONING: false` flow step for mandatory values.
- Correct optional extraction in `FLOW`: plain optional fields are skipped.
- Correct how to ask for an optional field in a `FLOW` step.
- Correct the trace steps and troubleshooting: `completion_check` and `dsl_collect`.
- Correct `activation: optional`: the model sees the field as required.
- Misspelled `activation`: no compiler warning; a flow step stalls.
- Replace the literal `{{related}}` with `## Related HowTos`.
- Add: a reasoning agent ignores a correction to a stored value.
- Show optional values in the reply only when set.
- Add: `REQUIRE ... BEFORE calling` blocks a tool call in a reasoning agent.
- Scope the `required` typo warning to ABL syntax. YAML agent format reads `required: "no"` as required.

Deleted:

| Content | Why |
| --- | --- |
| "with a model client wired / without one" bullet | Wrong |
| "make the field required in a step of its own" | Forces an answer, so the field is not optional |
| Verification step 6 (`all_optional_reasoning_gather`) | The example never emits it |
| `gather_slot_ledger` references | Not emitted in the tested runs |
| Mistake row "Remove `required: true` for clarity" | Changes nothing |

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Required blocks completion | Run: model called `__complete__` with `issue` missing; conversation ended. `COMPLETE` naming only `order_number` also ended it | Data loss |
| `FLOW` captures optional fields | Run: not in the extraction request; reply empty | Data loss |
| Step prompt mention is enough | Run: answer lost without `strategy` | Data loss |
| Check `gather_slot_ledger` | Run: no such event | Reader cannot verify |

## Open for human review

- Is ending with required fields missing intended? If not, file a bug.
- Other published how-tos also contain a literal `{{related}}`.
- Is ignoring corrections in a reasoning agent intended? If not, file a bug.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-required-and-optional-fields.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-required-and-optional-fields-2026-12-27-evidence.md`
