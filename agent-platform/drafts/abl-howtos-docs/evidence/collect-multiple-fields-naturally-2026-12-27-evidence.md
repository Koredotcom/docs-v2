# Evidence: collect-multiple-fields-naturally (2026-12-27)

**Decision:** update proposed, not approved. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/collect-multiple-fields-naturally-2026-12-27-draft.md`. Runtime, compiler, and core ran from current source. Scripted model, stubbed tools. Repo tests were not run.

## Source files inspected

- `apps/runtime/src/services/execution/reasoning-executor.ts` (inline tool, tool gating, completeness gate, fallback).
- `prompt-builder.ts`, `gather-utils.ts`, `gather-prompt-renderer.ts`, `gather-rejection-reasons.ts`, `ner-strategy.ts`, `flow-step-executor.ts` (retry, exhaustion).
- `runtime-executor.ts` (voice default), `packages/core/src/parser/agent-based-parser.ts`, `packages/compiler/src/platform/constructs/utils.ts`.

Added in the red-team pass:

- `packages/core/src/types/agent-based.ts`: `FlowGatherField`, `FlowGatherConfig`, `GatherLifecycleAST`, `GatherField`.
- `agent-based-parser.ts`: `parseGather`, FLOW field header, shorthand and property parsing.
- `yaml-parser.ts`: `parseGather`, `parseFlowGatherConfig` (relevant lines).
- `flow-step-executor.ts`: `recordFailedFlowStepAttempt`, `deterministicFlowTargetReentersStep`, attempt call sites.
- Tests (read, not run): `gather-parity.test.ts` (inline gather titles and first case), `flow-gather-oninput.test.ts` (`ON_INPUT` retry).
- Examples: 105 `inline_gather:` lines, all `true`; `flow-test/.../hotel_booking` (`CORRECTIONS`, `ON_INPUT`, `SUB_INTENTS`).
- Searched: `CONFIRM`, `ON_INPUT`, `MAX_ATTEMPTS`, `ON_EXHAUSTED`, `CANCEL_ROUTE`, `SEMANTIC_CONTROLS`, `DIGRESSIONS`, `list`.


## Scenario and variant map

"run" = executed. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| Default extraction pass | yes | run | confirmed | covered |
| `inline_gather: true` | yes | run | confirmed | covered |
| Domain tools hidden until complete | yes | run | result code was wrong | covered |
| `GATHER_INCOMPLETE` for a visible early call | yes | code | not reached in runs | dropped from article |
| Fallback extraction | yes | run | can trigger `COMPLETE` in the same turn | covered |
| `True` reads false | yes | run (`True`); `yes` by code | confirmed | covered |
| Voice default `inline_gather` | yes | code | unchanged | covered |
| Fused supervisor skips the tool | yes | code | unchanged | covered |
| `extraction_hints` | yes | run | unchanged | covered |
| `description` | yes | run | ignored by inline tool | covered |
| Optional field eligibility | yes | run (schema) | clarified | covered |
| `extraction_pattern`, `strategy` | yes | code | unchanged | covered |
| FLOW combined question, field prompts | yes | run | replaces `_missingList` | covered |
| Step `PROMPT` with `_missingList` | yes | run | prints names | mistake row |
| Corrections, captured values | yes | run | confirmed | covered |
| Correction without `inline_gather` or `FLOW` | no | run (reviewer) | missed | covered |
| Add a skipped optional at confirmation | no | run | new | covered |
| `validate` rejection | yes | run | generic line | covered |
| `retry_prompt`, `error_message` in step field list | no | run | new | troubleshooting |
| `MAX_ATTEMPTS`, `ON_EXHAUSTED` | yes | run | confirmed | covered |
| `ON_INPUT` `no` branch hands off | yes | run | new | covered |
| Other unchanged replies at confirmation are limited by `MAX_ATTEMPTS` | no | run (`nope` x6) | new | covered |
| `SUB_INTENTS`, `DIGRESSIONS` as other exits | yes | code and example only | new | out of scope: interruption how-tos |
| `CANCEL_ROUTE`, `SEMANTIC_CONTROLS` | yes | code only | new | out of scope: needs model classification, not tested |
| `list`, `range`, `preferences` (many values in one field) | yes | code | new | out of scope: topic is many fields |
| YAML agent format | yes | code (`yaml-parser.ts`) | new | out of scope: how-tos use ABL syntax |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Scripted runs | covered | No real model, no deployed project |
| Companion resources identified | Search tool marked project-local | covered | none |
| Variables have sources | "Variable sources" | covered | none |
| Failure behavior verified | Early call, invalid value, exhaustion, missed extraction | covered | Model retry after a blocked call depends on the model |
| Customer verification path | 8 steps | covered | Trace not checked in Studio |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Flight_Search_Agent | full-document | parse + compile + run | pass: all-at-once, partial | none | changed |
| Block 2: Beneficiary_Setup | full-document | parse + compile + run | pass: happy, partial, correction, invalid, exhaustion | none | changed |

Published blocks compile cleanly but fail at run time: block 1 can end without a search; block 2 shows field names and saves on "yes, but...".

## Product findings

- `COMPLETE` on gathered fields fires before the model calls the tool.
- A FLOW step field list drops `error_message` (IR stores `Invalid <field>`); `retry_prompt` did not show in the reply.
- `_missingList` prints identifiers to customers.
- `inline_gather` ignores `description`.
- An optional value skipped earlier is not captured at a later confirmation (scripted extraction).
| Block 2 with `no` branch | full-document | compile + run: correction, `yes`, `no`, `nope` x6 | pass | `SCRIPTED_ON_INPUT_FIRST_MATCH`, stated in Verification | changed |

## Quality scorecard

Independent reviewer, 2026-12-27. Own harness, scripted model.

| Criterion | Before review | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | Correction limit added | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | Placeholder replaced by heading | 4 |
| Coverage of examples | 4 | Both examples re-run | 4 |
| Search and discovery quality | 4 | Troubleshooting row | 4 |
| Completeness of workflow and failure modes | 3 | Default-mode corrections were missing | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 3 | Correction variant added | 4 |
| Article completeness | 3 | `{{related}}` removed | 4 |

**Gate result:** pass

Scores predate the red-team additions. The author re-ran the additions. No independent review of them.

## Red-team coverage pass

Second pass, 2026-12-27. It replaces a three-question pass with no verdict. Repo tests were read in part, not run. Scripted model only.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime/prompt/tool, tests and examples inspected? | pass | Parser, types, runtime, tests read in part, examples. See sources. No tests run. |
| Synonyms and neighboring constructs searched? | pass | Searched confirm, cancel and exit constructs. |
| Every authoring style, shorthand, alias, default and fallback identified? | pass | Three mechanisms, engines and fallback are in the article. Other exits and YAML are scoped out in the map. |
| Optional helpers separated from required configuration? | pass | `PRESENT`, hints and `MAX_ATTEMPTS` are described as settings; limits stated. |
| Reasoning-layer free-form guidance explained where supported? | pass | Added: `GOAL` and `PERSONA` guide the question order. Code only. |
| Preferred pattern not presented as the only one? | pass | Table gives three mechanisms. |
| Could a customer build it another code-supported way the article omits? | pass | Exits via `SUB_INTENTS`, `DIGRESSIONS` and cancel routes exist; scoped out, not tested. |
| Evidence to show if asked "are you not considering all scenarios?" | pass | Variant map, run output for `no` and `nope`, sources. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Gating and correction behaviour stated | Non-`no` replies can still loop |
| Senior content writer | ready | Tables scan well | Long article |
| Product manager/customer enablement | ready | Limits are stated | Real-model trial |

## Accepted reviewer findings

- Without `inline_gather`, a correction to a collected value is ignored.
- `{{related}}` was still literal.
- Re-run confirmed: hidden tools and result code, fallback, `True`, skipped optional at confirmation, escalation on the 4th invalid reply.
- Fixed: repeated `no` never escalated (run). Added a `no` branch. Other replies such as `nope` still repeat without limit (run); the article says so.
