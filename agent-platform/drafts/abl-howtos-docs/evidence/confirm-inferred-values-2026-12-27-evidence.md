# Evidence: confirm-inferred-values (2026-12-27)

**Decision:** update-needed, awaiting approval.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/confirm-inferred-values-2026-12-27-draft.md`. Runtime, parser and compiler ran from current source. Scripted extraction and classifier models. Repo tests read or searched, not run.

## Source files inspected

- `apps/runtime/src/services/execution/flow-step-executor.ts`: prior-turn inference (~22070-22205), pending prompt (~31160-31230), answer handling (~24640-24745), confirmation categories, `retireGatherConfirmationOnStepExit`, `declinedFieldsAwaitingCorrection` (~35200).
- `interaction-confirmation-resolver.ts`, `interaction-state-rules.ts`, `confirmation-action-prefixes.ts`, `field-inference.ts`, `services/pipeline/{config,types,classifier,model-resolver}.ts`, `decision-models/surfaces/interaction.ts`.
- `packages/core/src/parser/agent-based-parser.ts` (~3110, ~7708), `types/agent-based.ts`, `packages/compiler/src/platform/ir/{compiler,schema,project-runtime-config}.ts`.
- `packages/database/src/models/project-runtime-config.model.ts` (pipeline default), `apps/studio/src/components/settings/RuntimeConfigTab.tsx`, `studio.json` labels.
- Tests: `ablp-4891-prior-turn-gather`, `inference-confirmation-flow`, `ablp-7189-on-input-beats-semantic-lifecycle`.
- `examples/`: no `infer_confirm` usage found.

## Scenario and variant map

"run" = executed. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `true` / omitted holds the value | yes | run | unchanged | covered |
| `false` stores at once; mixed step | yes | run | unchanged | covered |
| `yes`, `True`, `no`, `"true"`, `"false"` read as `false` | yes | run | quoted form new | covered |
| Project `inference.confirm: false` changes the default | yes | run (injected config) | missed before | covered |
| Typed accept/decline, pipeline off | no | run | was wrong | covered |
| Typed accept/decline, pipeline on | yes | run (scripted classifier) | unchanged | covered |
| Decision Models confirmation surface | yes | code, repo test read | new | covered |
| Action IDs accept/decline (no pipeline) | yes | run | confirmed | covered |
| `defer` action ID; typed exact ID | yes | run | missed before | `defer` covered; typed ID out of scope (protocol text) |
| Unclear reply repeats, no limit | yes | run (x5) | limit added | covered |
| Digression or cancel while pending | no | run | missed before | covered |
| "No, Rome" without pattern re-asks | yes | run | was wrong | covered |
| "No, Rome" with `extraction_pattern` | yes | run | was wrong | covered |
| Entity `pattern` as the correction reader | yes | code | new | covered |
| Entry step does not infer | yes | run | missed before | covered |
| Pending values hidden from conditions | yes | run (not in values); code | unchanged | covered |
| `satisfied_by: [user_input]` rejects accept, then re-asks | yes | run | refined | covered |
| Sensitive field masked in question | yes | run | unchanged | covered |
| Leaving the step drops the pending value | yes | code | new | out of scope: internal cleanup |
| Custom `ON_INPUT` confirmation | yes | run | example added | covered |
| Reasoning agent has no confirmation | no | code (no readers outside FLOW) | unchanged | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model, no deployed project |
| Companion resources identified | **Enable Pipeline** and model; client action IDs | covered | Studio path read in code only |
| Variables have sources | "Variable sources" | covered | none |
| Failure behavior verified | Unclear, decline, rejected write, digression | covered | none |
| Customer verification path | 7 steps | covered | Events not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Trip_Intake | full-document | parse + compile + run | pass: accept, decline, unclear | none | kept |
| Block 2: custom confirmation steps | section-snippet | composed into block 1: parse + compile + run | pass: yes, unclear, no, new value | `SCRIPTED_ON_INPUT_FIRST_MATCH` (conditions cannot both match) | noted in article |

## Quality scorecard

Scored by an independent reviewer (2026-12-27). Replaces the author scores.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | Added Decision Models route | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 4 | none | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 4 | Model-unavailable cause | 4 |
| Customer/partner self-service readiness | 3 | Verification step 2 fixed | 4 |
| Scenario comprehensiveness | 4 | Decision Models stated | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| 1. Parser, type, compiler, runtime, tests, examples inspected? | pass | See source list. |
| 2. Synonyms and neighboring constructs searched? | pass | `infer_confirm`, `pending_inferences`, `inference_*`, `confirmation`, `classifier`, `ON_INPUT`, `satisfied_by`. |
| 3. Every style, alias, default, fallback identified? | pass | Boolean spellings, project default, action IDs, typed ID. |
| 4. Optional helpers separated from required configuration? | pass | Pipeline required for typed replies only. |
| 5. Free-form reasoning guidance explained where supported? | pass | None applies. Classifier reads replies; no authorable wording. |
| 6. Preferred pattern not presented as the only one? | pass | Built-in, direct store, action IDs, custom step. |
| 7. Another supported way omitted? | pass | Decision Models added after independent review. |
| 8. Evidence for "all scenarios considered"? | pass | Variant map. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Claims reproduced with production-shaped config | Run on a deployed project with a real model |
| Senior content writer | ready | Blocker stated early | none |
| Product manager/customer enablement | ready | Fallback without the pipeline | none |

## Accepted review findings

- Typed yes/no is unread in a default project. Reproduced with the real runtime-config model, Studio new-project seed and IR mapper: stored `pipeline.enabled: false`. Same with no row or a legacy row. No lexical fallback in `resolveFiniteConfirmation`.
- Decision Models `interaction_confirmation` is a second reader with the pipeline off. Accept is LLM-only by default, so "yes" stays unread; "no" can resolve (code + repo test `interaction-parity`, read, not run). Added to article.
- Verification step 2 said "In the first turn". On a channel with no greeting, the first message is not used (run). Fixed.
- "Yes." repeats in the custom step (run). Added.
- Pipeline on without a resolvable model gives `classifier_unavailable` (run). Added to troubleshooting.
