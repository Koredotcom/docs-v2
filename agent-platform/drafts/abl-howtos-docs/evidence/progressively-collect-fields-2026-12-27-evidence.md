# Evidence: progressively-collect-fields (2026-12-27)

Code: hotfix_Artemis_1.11.2 (db320f30555). Previous: 1.9.2, source reading only. Runtime, core and compiler ran from current source. Scripted model, no deployed project. Repo tests read, not run.

## Source files inspected

- `packages/compiler/src/platform/constructs/utils.ts`: `checkGatherComplete`, `isGatherFieldActivationSatisfied`, `getActiveGatherFieldNames`.
- `packages/compiler/src/platform/constants.ts` (~457, gather prompt), `ir/validate-field-refs.ts`.
- `apps/runtime/src/services/execution/`: `reasoning-executor.ts` (~14040-15260, extraction scope and supplementary fields), `flow-step-executor.ts` (~9160-9470, ~31270-31320), `correction-reconciler.ts`, `gather-slot-ledger.ts`, `trace-helpers.ts`.
- `apps/runtime/src/__tests__/execution/flow-gather-oninput.test.ts`, `helpers/mock-v2-extraction-llm.ts`.

Added in the red-team pass:

- `packages/core/src/types/agent-based.ts`: `FlowGatherField`, `FlowGatherConfig`, `GatherLifecycleAST`, `GatherField`.
- `agent-based-parser.ts`: `parseGather`, FLOW field header, shorthand and property parsing.
- `yaml-parser.ts`: `parseGather`, `parseFlowGatherConfig` (relevant lines).
- `constructs/utils.ts`: `isGatherFieldActivationDeclarationValid`.
- Tests (read, not run): `gather-check-complete-activation.test.ts`; titles in `gather-activation.test.ts`, `ir/yaml-gather-activation-ir.test.ts`.
- Examples: no `depends_on` found. `activation:` in one example agent (`optional`). `flow-test/.../hotel_booking` (steps with `ON_INPUT`).
- Searched: `progressive`, `depends_on`, `when`, `WHEN`, `CHECK`, `ON_FAIL`, `ON_INPUT`, `skip`.


## Scenario and variant map

"run" = executed. "code" = read only. Diff is against 2026-11-08.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `FLOW` `depends_on` and `when` gating | yes | run | confirmed | covered |
| Top-level gating of prompts | no | run | was "yes" | covered (limit) |
| Top-level extraction skips an inactive field | yes, unless a condition reads it | run (reviewer) | corrected | covered |
| Top-level completion check skips inactive | yes | run (direct call) | confirmed | covered |
| `required`, `optional`, `progressive` without `depends_on` | yes | run (direct call); `optional` by code | unchanged | covered |
| `FLOW` never asks an optional field | yes | run | new | covered |
| Early answer dropped in `FLOW` | yes | run | was partial | covered |
| Pattern cascade | only without `CORRECTIONS: true` | run (reviewer) | corrected | covered |
| `CORRECTIONS: true` clears `depends_on` fields | yes | run | condition made explicit | covered |
| No `CORRECTIONS`: change ignored | yes | run | new | covered |
| `when`-only field kept on correction | yes | run | missed before | covered |
| `depends_on` plus `when`: cleared | yes | run | new | covered |
| Inline `when`, unknown mode | no (silent) | run, both forms | confirmed | covered |
| Capitalized mode | `FLOW` only | run | confirmed | covered |
| Multi-line `depends_on` | no | run | refined | covered |
| `required` plus `depends_on` does not gate | yes | run | confirmed | covered |
| `INVALID_DEPENDS_ON_REF`, `CIRCULAR_DEPENDS_ON`, `INVALID_CEL_SYNTAX`, `UNDEFINED_CONDITION_VAR` | yes | compile run | confirmed | covered |
| Uppercase `WHEN:` | yes | run | unchanged | not needed |
| Dependency filled by `default` | gap | not verified | unchanged | not stated |
| Branch to a separate step with `CHECK` / `ON_FAIL` | yes | run, both branches; no warnings | new | covered |
| Branch with `ON_INPUT` on the gather step | yes | run; warns `FLOW_ON_INPUT_GATHER_ORDER_AMBIGUITY` | new | not shown: `CHECK` form is warning-free |
| Step-level `WHEN` skips a step entered by `THEN` | no | run (domestic still asked SWIFT) | new | mistake row |
| YAML agent format `activation` | yes | code and test file | new | out of scope: how-tos use ABL syntax |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness runs | covered | no real model |
| Companion resources identified | both agents self-contained | covered | none |
| Variables have sources | gathered fields | covered | none |
| Failure behavior verified | invalid modes, early answers, corrections | covered | correction after step completes not tested |
| Customer verification path | 6 steps | covered | events not checked in Studio UI |
| Production checklist | article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 Travel_Booking (new) | full-document | parse + compile + run: gating, correction, completion | pass | none | replaced |
| Block 2 Transfer_Collector | full-document | parse + compile + run: domestic, international, change to domestic | pass | none | fixed |

Published examples: both compile clean. Travel completes but does not gate (also "5 star, 3 nights" gave 5 nights). Transfer printed empty `SWIFT` and `memo`.
| Branch-to-step snippet | section-snippet | `AGENT`/`GOAL` added + compile + run both branches | pass | none | added |

## Quality scorecard

Independent reviewer, 2026-12-27. Own harness, scripted model.

| Criterion | Before review | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Two claims corrected | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | Duplicate mistake row removed | 4 |
| Coverage of examples | 4 | Both examples re-run | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Invalid-mode symptom corrected | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 3 | Cascade and top-level conditions | 4 |
| Article completeness | 3 | `{{related}}` removed | 4 |

**Gate result:** pass

Scores predate the red-team additions. The author re-ran the additions. No independent review of them.

## Red-team coverage pass

Second pass, 2026-12-27. It replaces a three-question pass with no verdict. Repo tests were read in part, not run. Scripted model only.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime/prompt/tool, tests and examples inspected? | pass | Parser, types, compiler, runtime, tests read in part, examples. See sources. No tests run. |
| Synonyms and neighboring constructs searched? | pass | Found step branching and step-level `WHEN`. |
| Every authoring style, shorthand, alias, default and fallback identified? | pass | Activation modes, forms and failure cases are mapped. YAML format scoped out. |
| Optional helpers separated from required configuration? | pass | `CORRECTIONS` and `depends_on` roles are stated. |
| Reasoning-layer free-form guidance explained where supported? | pass | Not applicable: gating is rule-based. The article says the top-level model can ask early. |
| Preferred pattern not presented as the only one? | pass | Draft showed only `activation`. Added the `CHECK` branch. |
| Could a customer build it another code-supported way the article omits? | pass | Step branching (added). YAML format scoped out. |
| Evidence to show if asked "are you not considering all scenarios?" | pass | Variant map, run output for both branches, sources. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | `FLOW` choice is correct | Real-model trial |
| Senior content writer | ready | Answer first | About 200 words longer than the original |
| Product manager/customer enablement | ready | Common traps listed | None |

## Accepted reviewer findings

- The `extraction_pattern` exception fails on a step with `CORRECTIONS: true`, as in the example.
- An inline `when` or unknown mode does not hide the field. The step asks and never stores the answer.
- Top-level extraction skips an inactive field unless a condition reads it.
- `{{related}}` was still literal.
- Re-run confirmed: early answers dropped, dependents cleared, `when`-only value kept, SWIFT branches, compiler codes.
