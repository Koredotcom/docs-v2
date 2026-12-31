# Evidence: collect-required-and-optional-fields (2026-12-27)

Code: hotfix_Artemis_1.11.2 (db320f30555). Previous evidence: 2026-11-08 (1.9.2, code reading only). Runtime, compiler and core ran from current source with a scripted model. No real model or deployed project. Repo tests were not run.

## Source files inspected

- `apps/runtime/src/services/execution/gather-utils.ts` (extraction eligibility).
- `reasoning-executor.ts` (pre-pass ~15000, `__complete__` admission ~35270).
- `flow-step-executor.ts` (step extraction ~21900), `prompt-builder.ts` (~2915, ~3130).
- `packages/compiler/src/platform/constructs/utils.ts` (`checkGatherComplete`), `compiler.ts` (~3845, W822).

Added in the red-team pass:

- `packages/core/src/types/agent-based.ts`: `FlowGatherField`, `FlowGatherConfig`, `GatherLifecycleAST`, `GatherField`.
- `agent-based-parser.ts`: `parseGather`, FLOW field header, shorthand and property parsing.
- `yaml-parser.ts`: `parseGather`, `parseFlowGatherConfig` (relevant lines).
- `parser/constraint-before.ts`: `REQUIRE ... BEFORE` targets.
- `compiler.ts`: W822 and gather field lowering. `constructs/utils.ts`: activation and completion.
- `runtime/.../profile-resolver.ts`: `gather_overrides` merge. No consumer of `gatherOverrides` found beyond a trace flag.
- Tests (read, not run): `gather-required-mode.test.ts` (scenario table), `gather-check-complete-activation.test.ts`.
- Examples: `ai4hc-payer-provider/.../claim_information_agent` (`activation: optional`), `search-ai-strategies/.../aggregation_agent` (`REQUIRE ... BEFORE`).
- Searched: `required: false`, `optional`, `default=`, `REQUIRE`, `BEFORE`, `field_overrides`, `skip`, `satisfied_by`.


## Scenario and variant map

"run" = executed. "code" = read only. Change is against 2026-11-08.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `required: true` in a flow step holds the step | yes | run | unchanged | covered |
| `required: true` in a reasoning agent blocks ending | no | run (`__complete__`; partial `COMPLETE`) | was wrong | covered |
| Governed task-owner threads block `__complete__` | yes | code | new | out of scope: task orchestration only |
| `required: false`, plain: not extracted (reasoning, flow) | yes | run | flow was wrong | covered |
| Optional with `strategy: pattern` / `llm` captured | yes | run | was code-only | covered |
| Optional with `extraction_pattern`, `infer`, `extract_only`, block `strategy` | yes | code | unchanged | covered |
| `activation: optional` captured, never blocks | yes | run | unchanged | covered |
| `activation: optional` shown to model as required | yes | run | new | covered |
| `default` counts as filled, not written | yes | run | confirmed | covered |
| Defaulted field shown as required and extracted (reasoning) | yes | run | new | out of scope: no customer action |
| `W822` | yes | run | unchanged | covered |
| `required: no` reads as optional, no warning | yes | run | confirmed | covered |
| `UNUSED_REQUIRED_GATHER_FIELD` | yes | run | unchanged | covered |
| Misspelled `activation` stalls a flow step, no warning | yes | run | refined | covered |
| Shorthand `optional` vs top-level required | yes | run | confirmed | covered |
| Failed validation or disallowed `satisfied_by` stays missing | yes | code | unchanged | covered |
| `inline_gather: true` updates a stored value | yes | run (reviewer) | new | covered |
| Reasoning agent ignores a correction | yes | run (reviewer) | missed | covered |
| `REQUIRE x IS SET BEFORE calling tool` blocks the call | yes | run | new | covered |
| Same constraint and `__complete__` | does not block ending | run | new | covered |
| `REQUIRE ... BEFORE returning results` blocks ending | no | run (`__complete__`; guard skipped on tool turn) | new | out of scope: does not enforce collection |
| YAML agent format: `required: "no"` reads as required | yes | run (parse and compile) | new | scoped warning to ABL syntax; YAML format out of scope |
| Behavior profile `field_overrides` `required` / `skip` | gap: merged, no consumer found | code | new | out of scope: not shown to work |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Scripted-model runs | covered | No real model |
| Required companion resources identified | None needed | covered | none |
| Referenced variables have sources | All `GATHER` fields | covered | none |
| Fallback/failure/ambiguity behavior verified | Early end, stall, lost value | covered | none |
| Customer verification path defined | Steps 1-6 | covered | Event names not checked in Studio UI |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Order_Issue_Intake | full-document | parse + compile + run (steps 2-4) | pass: phone `+15550102000` | none | kept |
| Block 2: `default` | section-snippet | swapped into block 1 + run | pass | none; `W822` if `required: false` stays | kept |
| `CONSTRAINTS` block | section-snippet | swapped into a tool agent + compile + run | pass: call blocked | unrelated tool warnings from the harness agent | added |

## Quality scorecard

Independent reviewer, 2026-12-27. Own harness, scripted model.

| Criterion | Before review | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | Correction limit added | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | Empty labels removed from the reply | 4 |
| Coverage of examples | 4 | Reply re-run | 4 |
| Search and discovery quality | 4 | Correction troubleshooting row | 4 |
| Completeness of workflow and failure modes | 3 | Corrections were missing | 4 |
| Customer/partner self-service readiness | 3 | Example no longer prints empty labels | 4 |
| Scenario comprehensiveness | 3 | Correction variants added | 4 |
| Article completeness | 4 | Duplicate mistake row removed | 4 |

**Gate result:** pass

Scores predate the red-team additions. The author re-ran the additions. No independent review of them.

## Red-team coverage pass

Second pass, 2026-12-27. It replaces a three-question pass with no verdict. Repo tests were read in part, not run. Scripted model only.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime/prompt/tool, tests and examples inspected? | pass | Parser, types, compiler, runtime, two test files read, two examples. See sources. Targeted sections, not whole files. No tests run. |
| Synonyms and neighboring constructs searched? | pass | Found `REQUIRE ... BEFORE` and profile `field_overrides`. |
| Every authoring style, shorthand, alias, default and fallback identified? | pass | Added YAML format and constraint rows. YAML agent format is out of scope: the how-tos document ABL syntax. |
| Optional helpers separated from required configuration? | pass | The constraint is labeled a snippet and an alternative, not required. |
| Reasoning-layer free-form guidance explained where supported? | pass | Added: `GOAL` and `PERSONA` guide optional questions, without enforcing them. Code only. |
| Preferred pattern not presented as the only one? | pass | Draft named only the flow step. Added the constraint for blocking a tool. |
| Could a customer build it another code-supported way the article omits? | pass | Known other ways: constraint (added), YAML format and profile overrides (scoped out above). |
| Evidence to show if asked "are you not considering all scenarios?" | pass | Variant map, run output for blocked call and early end, sources. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Mandatory values go in a flow step | Real-model trial |
| Senior content writer | ready | Answer first | About 190 words longer than the original |
| Product manager/customer enablement | ready | Clear symptom table | Confirm early end is intended |

## Accepted reviewer findings

- A reasoning agent ignores a correction to a stored value. Draft said nothing.
- The example reply printed empty labels, against its own checklist. Fixed and re-run.
- Re-run confirmed: early end, partial `COMPLETE`, optional capture, shorthand override, `default`, trace events.

## Product findings

- Reasoning agent: `__complete__` succeeds with required fields missing.
- Misspelled `activation` and `required: no` compile without warnings.
- `activation: optional` fields are labeled "(required)" in the model prompt.
- Flow step `required: false` alone does not override a top-level `required: true`; adding `prompt` does.
