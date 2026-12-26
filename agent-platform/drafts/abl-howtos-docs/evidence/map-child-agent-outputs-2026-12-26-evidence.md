# Evidence: map-child-agent-outputs (2026-12-26)

**Decision:** approved and published 2026-12-26. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/map-child-agent-outputs-2026-12-26-draft.md`. Runtime ran from current source; compiler and core from dist built 2026-12-20. Scripted model, stubbed tools. Repo tests were searched and spot-checked, not run.

## Source files inspected

- `apps/runtime/src/services/execution/routing-executor.ts`: `applyHandoffOnReturnEffects` (~7533), `handleReturnToParent` effects (~9000-9160), default return merge and `appendMissingChildToolResultStateToParent` (~1622, ~17125-17550), `shouldPreserveResolvedReturnValue` (~7253), delegate return mapping (~23890, `mapDelegateReturns` ~32395).
- `apps/runtime/src/services/execution/model-writer-return-admission.ts`.
- `packages/compiler/src/platform/ir/validate-cross-agent.ts` (~154, ~320-385), `validate-coordination-config.ts` (~280), `delegate-result-contract.ts`.
- Published how-tos `returnable-agent-handoff` and `delegate-and-map-result`, as cross-check and companion agents.

## Scenario and variant map

"run" = executed in the harness. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `ON_RETURN.MAP`, same and renamed field | yes | run | unchanged | covered |
| `MAP` as allowlist | yes | run | confirmed | covered |
| No `MAP`: gathered fields return | yes | run | missed before | covered |
| No `MAP`: tool results return | yes | code | missed before | covered |
| No `MAP`: child `SET` values stay | yes | run (flow `SET`) | missed before | covered |
| `ON_RETURN.SET` | yes | run | runs on hand-back | covered |
| Early hand-back (`__return_to_parent__`) | yes | run; partial `MAP` by code | missed before | covered |
| `action: continue` checks routes | yes | run | was wrong | covered |
| `action: resume_intent` | yes | run | unchanged | covered |
| `CLEAR`, `CALL` order | yes | code; test `thread-return-effects` | added after review | covered |
| `RESUME_INTENT_WHEN` | yes | code | new | out of scope: return control, linked article |
| `execution_tree` memory shared despite `MAP` | yes | run | added after review | covered |
| Early hand-back without `MAP` returns nothing | yes | run | added after review | covered |
| Reserved target: `SET` skipped, other `MAP` lines copy on completion | yes | run | corrected after review | covered |
| Route that just returned is suppressed for the turn | yes | run | added after review | covered |
| Secret-like `RETURNS` field redacted | yes | run (direct call); test `delegate-returns-allowlist` | added after review | covered |
| Named handler | yes | code; sibling article | unchanged | linked |
| `UNKNOWN_HANDOFF_RETURN_FIELD` | yes | run | unchanged | covered |
| `HANDOFF_ON_RETURN_WITHOUT_RETURN` | yes | run | unchanged | covered |
| Empty or `null` keeps parent value | yes | code | handoff side added | covered |
| Parent type not enforced | yes | run (text into `number`) | new | covered |
| Model-writer admission (`RETURN_MODEL_WRITER_UNTRUSTED_SOURCE`) | yes | code | new | out of scope: only with explicit model writers |
| Delegate `RETURNS` map, `USE_RESULT` | yes | run | unchanged | covered |
| `RETURNS` partial, none mapped | yes | run | unchanged | covered |
| `RETURNS` `null` clears; default result name; lookup order | yes | code | unchanged | covered |
| `RETURNS` applies to model, flow-step and `ON_START` delegates | yes | flow-step run; others sibling evidence | added after review | covered |
| `RETURNS` schema form | yes | sibling article | unchanged | mistake row, link |
| Remote child `returnValues` | yes | code | unchanged | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model, no deployed project |
| Companion resources identified | Both agents given; snippet names its companion | covered | none |
| Variables have sources | "Variable sources" | covered | none |
| Failure behavior verified | Hand-back, reserved target, delegate tool failure, no fields | covered | A child stuck without hand-back depends on the model |
| Customer verification path | 8 steps | covered | Step 7 depends on the model; events not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Refill_Request_Agent (changed) | full-document | parse + compile + run | pass: success, follow-up, hand-back | none | changed |
| Block 2: Delivery_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 3: `DELEGATE RETURNS` | section-snippet | in Order_Desk: parse + compile + run | pass | none | kept; failure paths run with the sibling's same mapping |
| Block 4: `resume_intent` | illustrative-fragment | inserted into block 1 + run | pass | `UNUSED_REQUIRED_GATHER_FIELD` on child `delivery_window`, never read by the child | noted in article |

Published block 1 result: happy path passes. Early hand-back replies "Thanks. Your refill ships to ." and ends the conversation.

## Review findings

| Finding | Verdict | Proof | Fix |
| --- | --- | --- | --- |
| 1 Reserved target | accepted | run: `target_a` copied, `SET` skipped | rule and troubleshooting row |
| 2 Warning cause | accepted | run: warns on same name; clears when child reads it | reworded |
| 3 No `MAP`, early hand-back | accepted | run: nothing returns | qualified |
| 4 Handoff failure path | accepted | published checklist | restored |
| 5 `execution_tree` | accepted | run: `zone` shared | added |
| 6 Suppression, `CLEAR`/`CALL`, JSON reply | accepted | run; code | added |
| Persona: dense rules | accepted | | split |

None rejected.

## Product and engineering findings

- `UNUSED_REQUIRED_GATHER_FIELD` ignores `ON_RETURN.MAP` as a reader: it fires when the child never reads a required field that the parent receives and reads.
- A reserved `MAP` target rejects all effects in the return handler, but other `MAP` lines still copy on completion (two code paths disagree).
- Return mapping does not enforce the parent variable's `TYPE` (run: text stored in a `number`).
- `ON_RETURN.SET` runs on an early hand-back. The published example hit this.
- Example `travel/booking_manager.agent.abl` sets `USE_RESULT` to prose, which stores nothing.

## Quality scorecard

Initial: independent AI reviewer, first draft (FAIL). Final: independent rescore of the fixed draft (PASS).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed reserved-target and warning claims | 4 |
| Depth of conceptual explanation | 4 | Qualified what returns | 4 |
| Readability and usability | 4 | Split `MAP` rules | 4 |
| Coverage of examples | 4 | None needed | 4 |
| Search and discovery quality | 4 | Corrected troubleshooting row | 4 |
| Completeness of workflow and failure modes | 3 | Failure path; hand-back without `MAP` | 4 |
| Customer/partner self-service readiness | 3 | Fixed row and rule | 4 |
| Scenario comprehensiveness | 3 | `execution_tree`, `CLEAR`/`CALL`, delegate starters, redaction | 4 |
| Article completeness | 4 | None needed | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| 1. Parser, type, compiler, runtime, tests, examples inspected? | pass | Runtime and validators read; parser exercised by compile. Tests spot-checked: `thread-return-effects`, `delegate-returns-allowlist`. Examples: retirement, flow-test, telco, travel. Tests not run. |
| 2. Synonyms and neighboring constructs searched? | pass | `MAP`, `SET`, `CLEAR`, `CALL`, `RETURNS`, `USE_RESULT`, `returnValues`, `execution_tree`, `gatheredKeys`, hand-back. |
| 3. Every authoring style, alias, default, fallback identified? | pass | Inline and block `MAP` (retirement example), named handler, delegate starters, default result name, no-`MAP` default. |
| 4. Optional helpers separated from required configuration? | pass | `MAP` controls returns; values also return without it. |
| 5. Free-form reasoning guidance explained where supported? | pass | Mapping is deterministic. Only hand-back is the model's choice (stated). |
| 6. Preferred pattern not presented as the only one? | pass | Handoff, delegate, remote, shared memory. |
| 7. Another supported way omitted? | pass | Added `execution_tree` memory and delegate starters. `memory_grants` shares values during the run: covered by the context-passing how-tos, not here. |
| 8. Evidence for "all scenarios considered"? | pass | Variant map. Behavior claims checked on completion, early hand-back and failure; `null`, remote and `CALL` order by code only. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Claims verified by run | Optional: note redaction also triggers on the parent variable name |
| Senior content writer | ready | Answer first, scannable | None |
| Product manager/customer enablement | ready | Self-service as written | Optional: flow-action `DELEGATE` `ON_RETURN` `MAP` unmentioned (code only) |

## Addendum 2026-12-26: fixes published after approval

Scripted-model runtime harness. No independent review or rescore of these edits.

Reserved `MAP` target (`session_id`), `action: continue`, local agents. Child completes: other `MAP` lines copy, `SET` skipped. Early hand-back: nothing applies. `SET session_id` fails to compile. `RESPOND` not verified.
