# Evidence: infer-values-from-context (2026-12-27)

**Decision:** review pending. Limit: scripted model only; no deployed project.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/infer-values-from-context-2026-12-27-draft.md`. Runtime executor ran from current source. Harness: `scratchpad/infer-values-from-context/` (session scratch, not kept). The repo test `ablp-4891-prior-turn-gather.test.ts` was read; vitest could not load it (missing package export), so it did not run.

## Source files inspected

- `packages/core/src/parser/agent-based-parser.ts` (`infer`, `infer_confidence`, `infer_confirm`; ~3105, ~7703).
- `packages/core/src/types/agent-based.ts` (GatherField, via parser assignments).
- `packages/compiler/src/platform/ir/compiler.ts` (~3514, ~6790), `compile-conversation-history-window.ts`, `constructs/utils.ts` (~540), `executors/grounding-validator.ts` (~300).
- `apps/runtime/src/services/execution/flow-step-executor.ts` (`inferGatherValuesFromPriorTurns` ~22052, call site ~31170, confirmation ~24645), `field-inference.ts`, `gather-utils.ts`, `interaction-confirmation-resolver.ts`, `interaction-state-rules.ts`, `reasoning-executor.ts`, `prompt-builder.ts` (~6860).
- `apps/runtime/src/services/pipeline/config.ts`, `pipeline/types.ts`; `packages/database/src/models/project-runtime-config.model.ts` (pipeline `enabled: false`).
- `examples/pci-secure-input-demo/secure-payment-agent.abl`.

## Scenario and variant map

"run" = executed. "code" = read only. Diff is against 2026-11-08.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `infer: true` in a later FLOW step, same turn | yes | run | condition narrowed | covered |
| Entry step or later turn | no | run (entry); code | missed before | covered |
| `infer_confidence` default 0.8, no range check | yes | run (0.82, 1.5) | unchanged | covered |
| Runtime floor below the field limit (0.3 dropped at limit 0.1) | yes | run | missed before | out of scope: not authorable; verification covers it |
| `infer_confirm` default true, button accept and decline | yes | run | unchanged | covered |
| Typed reply, pipeline off | no | run | new finding | covered |
| Typed reply, pipeline on | yes | run (scripted classifier, reviewer) | new | covered |
| Customer messages only | yes | code | unchanged | covered |
| History window default 2, counts both roles; 3 and 4 work; 0 off | yes | run | was wrong | covered |
| Max field value 10 | yes | code | unchanged | covered |
| 3 fields per pass | yes | run (4th asked) | unchanged | covered |
| Unscored value needs a source span | yes | run | unchanged | covered |
| Empty optional field not asked | yes | run | was wrong | covered |
| Optional `infer` field filled when stated (FLOW) | yes | run | missed before | covered |
| `infer` on reasoning agent makes optional field eligible | yes | run (free text, `infer` only) | unchanged | covered |
| Reasoning agent ignores `infer_confidence` | yes | run (0.6 accepted at 0.9) | confirmed | covered |
| `options` value must appear in the message | yes | run | new | covered |
| `prompt_mode: extract_only` | yes | run | unchanged | covered |
| `infer: True` / `yes` reads false | yes | run | confirmed | covered |
| Infer fields in supervisor routing context and handoff | yes | code | new | out of scope: handoff topics |
| Project `inference` defaults (confidence, confirm, max fields) | yes | code | unchanged | mentioned |
| Inference from tool results or memory | no | code | unchanged | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model |
| Companion resources identified | Both agents standalone; pipeline setting named | covered | none |
| Variables have sources | "Variable sources"; example 2 gathers both | covered | none |
| Failure behavior verified | Low confidence, window 0, repeat prompt | covered | No real classifier model |
| Customer verification path | 5 steps | covered | Trace not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Trip_Intake (unchanged) | full-document | parse + compile + run | pass: full, partial, vague, window 0 | none | kept |
| Block 2: Support_Router_Intake | full-document | parse + compile + run | pass: both, order only, urgency first, non-option word | none | changed |

## Quality scorecard

Scored by an independent reviewer (2026-12-27). Replaces the author scores.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | none | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 4 | none | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 4 | Model-unavailable cause added | 4 |
| Customer/partner self-service readiness | 4 | Qualified the typed-reply claim | 4 |
| Scenario comprehensiveness | 4 | Field limit is a default | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, examples? | pass | See source list |
| Searched synonyms and neighbors? | pass | `infer`, `inference`, `prior_turn`, `confirm`, `pending_inferences`, `conversation_history_window`, `extract_only` |
| Identified every style, alias, default, fallback? | pass | Variant map |
| Distinguished optional from required? | pass | Optional fields are not asked |
| Explained reasoning-layer use? | pass | Reasoning variation |
| Avoided one pattern sounding like the only one? | pass | Links silent extraction and confirmation |
| Another supported way not mentioned? | pass | `SET` and tool results are named as other sources; handoff forwarding scoped out |
| Evidence if asked about all scenarios? | pass | Variant map with run or code per row |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Window and trigger reproduced | Test with a real model |
| Senior content writer | ready | Short | none |
| Product manager/customer enablement | ready | Dead end stated up front | none |

## Accepted review findings

- Typed-reply claim holds in a default project. "Only the button actions work" ignored the Decision Models opt-in. Qualified.
- 3 fields per pass is a default (`inference.max_fields_per_pass`). Fixed.
- Window 2 misses and 3 finds a value one turn back (run, reviewer harness). 4th field asked (run).
- Typed accept with pipeline on: run with a scripted classifier. No real model.

## Known gaps

- Typed confirmation is unverified with a real classifier model.
- Model judgement (vague values, confidence scores) is scripted.
