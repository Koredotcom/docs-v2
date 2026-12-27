# Evidence: collect-complex-field-shapes (2026-12-27)

Code: hotfix_Artemis_1.11.2 (db320f30555). Old article: hotfix_Artemis_1.9.2. Draft: `reviews/collect-complex-field-shapes-2026-12-27-draft.md`. Parser, compiler, and runtime ran from current source. Scripted model, stubbed tools. Repo tests were located, not run.

## Source files inspected

- `packages/core/src/parser/agent-based-parser.ts` (gather field keys, `strategy`, `preferences`, ATTACHMENTS, AWAIT_ATTACHMENT, `ON_RESULT`).
- `packages/compiler/src/platform/ir/compiler.ts` (`entity_ref` conflict ~3366, attachments ~3646), `schema.ts`.
- `packages/compiler/src/platform/constructs/dual-evaluator.ts` (run directly).
- `apps/runtime/src/services/execution/`: `ner-stages/stage-llm.ts`, `stage-resolution.ts`, `ner-strategy.ts`, `extraction-validation.ts`, `value-write-policy.ts`, `await-attachment-executor.ts`, `flow-step-executor.ts` (`applyPostExtractionConversions`), `reasoning-executor.ts` (inline gather fallback), `routing-executor.ts` (`evaluateCompletionCondition`, `enrichContextForNestedPaths`), `memory-integration.ts`, `preference-detector.ts`, `trace-helpers.ts`, `value-resolution.ts`.
- Tests located: `flow-step-await-attachment`, `parser-await-attachment`, `await-attachment-compilation`, `parser-gather-enhanced`, `ablp-4905-*`, `post-extraction-conversion`.
- `examples/`: no use of `list`, `range`, `preferences`, `ATTACHMENTS`, or `AWAIT_ATTACHMENT` found.

## Scenario and variant map

"run" = executed. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `list: true`, text | yes | run | unchanged | covered |
| Number, date, enum list, one item | yes | run | was gap | covered |
| Number, date, enum list, several items typed | no | run | was gap | covered |
| `range: true`, FLOW | yes | run | unchanged | covered |
| `range: true`, top-level number/integer/currency | only with `strategy: llm` | run | new finding | covered |
| `range: true`, top-level string/date | yes | run | unchanged | covered |
| One-ended range completes field | yes | run | missed before | covered |
| Range update via `inline_gather` replaces value | yes | run (scripted tool call) | new | covered |
| `list` plus `range` | no | run (rejects), compile (no warning) | unchanged | covered |
| `list: yes`, `range: True` | read false | run | unchanged | covered |
| `preferences: true` | no shape; side effect only | run (`preferences.desire` written) | flow path also scans | covered |
| Enum options quoting, `validate: enum` | yes | compile | unchanged | covered |
| `entity_ref` conflict | yes, except `type: string` | compile | corrected | covered |
| `entity_ref` unresolved | yes | compile | unchanged | covered |
| `IS SET` on a missing range end in `COMPLETE` | true | run | was wrong | covered |
| `CONTAINS` on a list | yes, exact item | run (evaluator) | changed | covered |
| `{{#each}}` on strings | prints `{{this}}` | run (interpolator) | changed | covered |
| `temporal` on scalar / range | yes / no | run | corrected | covered |
| `lookup`, `format`, `components`, `locale`, `kore_entity_type` | as before | code, not re-verified in depth | unchanged | covered |
| `convert_to` | FLOW, completing turn only | run | was wrong | covered |
| `validate` on list or range rejects | yes | run | unchanged | covered |
| `ATTACHMENTS` keys, silent wrong keys and category | yes | compile | unchanged | covered |
| `ATTACHMENTS` not enforced at runtime | yes | code (grep: no reader) | unchanged | covered |
| `AWAIT_ATTACHMENT` match, mismatch, optional, timeout | yes | run | optional sends "null" to tool | covered |
| `ON_RESULT` branch without `CALL` | yes | run | new use | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model, no deployed project |
| Companion resources identified | Tools declared; hotel tool marked project-local | covered | Shipment and upload tools need project binding |
| Variables have sources | "Variable sources"; FLOW fields | covered | none |
| Failure behavior verified | One end, repeat, bad enum, wrong category, timeout, tool error | covered | Upload example has no `ON_FAIL` (checklist) |
| Customer verification path | 8 steps | covered | Hotel steps depend on the model |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: HotelSearch (changed) | full-document | parse + compile + run | pass: full, fallback, half then both | none | changed |
| Block 2: ShipmentQuote (changed) | full-document | parse + compile + run | pass: converted, one end x8, bad enum | none | changed |
| Block 3: IdUpload | full-document | parse + compile + run | pass | none. Harness has no file service; real tool check returned "Invalid attachment ID" without the stub | kept |

Published blocks: all three compile clean. Blocks 1 and 2 fail their own verification steps.

## Quality scorecard

Scored by the independent reviewer. Initial = author draft as received.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | `strategy` claim softened to "can" | 4 |
| Depth of conceptual explanation | 4 | Reason for `strategy: llm` on optional fields | 4 |
| Readability and usability | 4 | Kept | 4 |
| Coverage of examples | 3 | Optional capture and tool failure fixed, rerun | 4 |
| Search and discovery quality | 4 | Kept | 4 |
| Completeness of workflow and failure modes | 3 | `ON_FAIL` added | 4 |
| Customer/partner self-service readiness | 4 | Kept | 4 |
| Scenario comprehensiveness | 4 | Kept | 4 |
| Article completeness | 4 | Kept | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Source list above. Tests not run. No examples exist. |
| Searched synonyms and neighbors? | pass | `list`, `range`, `preferences`, `AWAIT_ATTACHMENT`, `ATTACHMENTS`, `strategy`, `inline_gather`, `convert_to`, `IS SET`, `CONTAINS`. |
| Every authoring style, shorthand, alias, default, fallback? | pass | Variant map. |
| Optional helpers separated from required configuration? | pass | Three settings are marked with their reason. |
| Reasoning-layer guidance explained? | pass | Inline gather and model tool choice. |
| Preferred pattern not presented as the only one? | pass | FLOW and reasoning both shown. |
| Another code-supported way not mentioned? | pass | Two scalar fields can replace a range; `SECURE_INPUT` is in 6.9. Both left out: not a field shape. |
| Evidence for "all scenarios considered"? | pass | Variant map with run or code per row. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples rerun; limits stated | Live model and file upload test |
| Senior content writer | ready | Tables, short rules | none |
| Product manager/customer enablement | ready | Symptoms map to fixes | none |

Accepted findings (fixed in draft):

- Optional `amenities` and `rating` had no capture setting, against 6.4. Verification expects amenities. Added `strategy: llm`.
- A failed quote call replied "Your quote is ." Added `ON_FAIL`; rerun passes.
- With `inline_gather: true`, a mocked model filled a number range without `strategy: llm`. The loss reproduces with `inline_gather: false`.

## Known gaps

- No real model. `inline_gather` updates were simulated tool calls.
- Trace events not checked in the Studio UI.
- Multi-item enum or number lists through `inline_gather` were not run.
- Doc bugs from 2026-11-08 (`gather.mdx`, `data-types-and-utilities.mdx`) not rechecked.
- Independent review: wrong-category upload rests on code reading; the reviewer harness had no file metadata.
- Product: a list-form top-level `GATHER` compiles to no fields without a warning.
