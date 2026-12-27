# Evidence: collect-with-global-gather (2026-12-27)

**Decision:** update proposed, awaiting approval. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/collect-with-global-gather-2026-12-27-draft.md`. Parser, compiler, and runtime ran from current source. Scripted model. Scripts: session scratchpad `collect-with-global-gather/` (temporary). Repo tests were read, not run.

## Source files inspected

- `packages/core/src/parser/agent-based-parser.ts` (top-level GATHER, lifecycle settings).
- `packages/compiler/src/platform/constructs/utils.ts` (`checkGatherComplete`).
- `packages/compiler/src/platform/ir/validate-ir.ts`, `validate-gather-lifecycle.ts`.
- `apps/runtime/src/services/execution/`: `reasoning-executor.ts`, `flow-step-executor.ts`, `prompt-builder.ts`, `extraction-validation.ts`, `gather-utils.ts`, `gather-lifecycle.ts`, `gather-interaction-resolver.ts`, `interaction-state-rules.ts`.
- `apps/runtime/src/services/config/voice-latency-profile.ts`.
- `apps/runtime/src/__tests__/execution/reasoning-gather-validation-scenario.test.ts`.

## Scenario and variant map

"run" = executed in the harness. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| Named-block form, case-insensitive keys | yes | run | unchanged | covered |
| List form at top level | no, no fields | run | unchanged | mistake |
| Inline `GATHER: a, b` | no, parse error | run | unchanged | mistake |
| Hyphen or dot in a name | no | run | unchanged | covered |
| `required` default and exact `true` | yes | run | unchanged | covered |
| `prompt` optional | yes | run | unchanged | covered |
| Unknown type skips validation | yes | run | unchanged | covered |
| Type normalization | yes | run | `datetime` drops time (missed before) | covered |
| `pattern`, `location` types | yes, no type check | code | unchanged | listed |
| `enum` with `options` | yes | run | unchanged | covered |
| Synonyms through `entity_ref` | yes | run | wording was incomplete | linked |
| `default` completion only | yes | run | confirmed by run | covered |
| Regex traps, `min(1)`, unsafe regex | yes | run | confirmed | covered |
| `GATHER_VALIDATION_RULE_REQUIRED` | yes | run | unchanged | covered |
| `retry_prompt` to model, default path | no | run | was wrong | covered |
| `retry_prompt` to model, `inline_gather` | yes | run | missed before | covered |
| `max_retries` + `ON_ERROR`, reasoning | `SET` only | run | unchanged | covered |
| `max_retries` + `ON_ERROR`, inline | trace only | run | unchanged | covered |
| Optional plain field not extracted | yes | run | confirmed | covered |
| `activation: optional` never missing | yes | code | unchanged | linked |
| `COMPLETE` ends the conversation | yes | run | added | covered |
| Cancel by `gather.cancel` | yes | run | missed before | covered |
| Cancel by typed text | yes, needs pipeline | code (harness has no classifier) | missed before | covered |
| `SEMANTIC_CONTROLS: off` | yes | run | new | covered |
| `CANCEL_ROUTE` other than `COMPLETE` | no, compile error | run | new | covered |
| Pause and resume by action | yes | code | missed before | out of scope: channel action feature, no author setup beyond `SEMANTIC_CONTROLS` |
| Supervisor `GATHER` | yes | compile run | unchanged | covered |
| Voice profile defaults `inline_gather` on | yes | code | unchanged | linked (6.4) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model, no deployed project |
| Companion resources identified | Single agents; pipeline article linked | covered | none |
| Variables have sources | "Variable sources"; examples use GATHER fields only | covered | none |
| Failure behavior verified | Reject, retry limit, cancel | covered | Typed cancel not run |
| Customer verification path | 6 steps | covered | Step 2 wording depends on the model; trace events not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1 `Transfer_Intake` | full-document | parse + compile; 2-turn run; cancel run | pass | none | unchanged |
| 2 `Claim_Intake` | full-document | parse + compile; bad then good value run | pass | none | format in `prompt`, `retry_prompt` removed |
| 3 `SEMANTIC_CONTROLS` | section-snippet | harness agent parse + compile | pass | none | new |

Run results: block 1 replies "Transfer of 200 from checking on 2027-01-15 is ready for review." Block 2 sends the format and `Invalid policy_number` to the model, then completes.

## Quality scorecard

Independent reviewer scores.

| Criterion | Score | Note |
| --- | --- | --- |
| Grounding in the code | 4 | Key claims re-run. Typed cancel is code only. |
| Depth of conceptual explanation | 4 | |
| Readability and usability | 4 | Longer than the original. |
| Coverage of examples | 4 | Both examples re-run. |
| Search and discovery quality | 4 | |
| Completeness of workflow and failure modes | 4 | |
| Customer/partner self-service readiness | 4 | No real model or Studio check. |
| Scenario comprehensiveness | 4 | |
| Article completeness | 4 | |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, compiler, runtime, tests? | pass | Source list. Shipped examples not rechecked. |
| Searched neighboring constructs? | pass | `ON_ERROR`, `inline_gather`, lifecycle settings, gather actions. |
| All authoring styles and defaults? | pass | Variant map. |
| Optional versus required clear? | pass | Property table. |
| Preferred pattern not presented as only one? | pass | `FLOW` and `inline_gather` named. |
| Other supported way omitted? | pass | Pause and resume scoped out. |
| Evidence for completeness? | pass | Variant map. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Validation and limit claims match runs | Typed cancel with a real classifier |
| Senior content writer | ready | Symptom-led tables | none |
| Product manager/customer enablement | ready | Example now captures the memo | none |

## Independent review

Re-run with a separate harness: both examples, `retry_prompt` (default and `inline_gather`), `ON_ERROR` `SET`, cancel by action, `datetime`, completion, optional capture.

Accepted findings, all fixed:

1. Optional `memo` was never captured.
2. The flow article says `CORRECTIONS: true` suppresses `retry_prompt`; this draft omitted it.
3. "Use a `FLOW` step with `ON_ERROR`" hid that the handler must be agent-level.
4. "Left out of the extraction pass" omitted that recognizers still read phone numbers.
5. Duplicate troubleshooting row and paragraph merged.

## Known gaps

- Typed-text cancel and `FLOW` retry behavior are code only.
- `{{related}}` in the article is an existing docs convention; left as is.
- Prettier not run, to keep the existing table format.
