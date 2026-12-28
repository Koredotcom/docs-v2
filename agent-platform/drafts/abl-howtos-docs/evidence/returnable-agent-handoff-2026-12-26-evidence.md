# Evidence: returnable-agent-handoff (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with limits: scripted model only, and the topic check was not tried in Studio. All 9 scores are 4 or higher and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/returnable-agent-handoff-2026-12-26-draft.md`. Repo tests were read, not run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model. No deployed project.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Minimal gate, `MAP`, replay | runs; **prose was wrong** | pass |
| `action: continue` + `SET` | runs; **prose was wrong** | pass |
| `CONTEXT` with `resume_with` | pass | pass |
| Return handler | runs; one claim wrong | pass |
| Child hand-back route | runs; incomplete | pass, gate sends the customer back as stated |
| Topic change (`parentReturn`) | **Failed.** No effect. | pass: replaced with a working 3-block example |

## Open items for the reviewer

- **New code:** the topic-change variation is new (blocks 6-8). Blocks 1-5 are unchanged.
- **Try the topic check once in Studio before publishing.** Classifier score and project settings were set by hand.
- The topic check depends on a project pipeline setting marked experimental.
- Deleted: two `siblingIntentMs` sentences and the old `parentReturn` text.
- Not covered: remote return, route `TIMEOUT`, `childReroute`.
- Long article (about 2,700 words).
- **Engineering:** `ON_RETURN` `SET` runs on an unfinished hand-back.
- **Engineering:** `ON_FAILURE: continue` on a `WHEN` route shows "I was unable to complete the response".
- **Engineering:** `CALL: tool(a=b)` in `ON_RETURN` compiles, then fails at run time.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Ran `parentReturn`; fixed `answerFirst` default | 4 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | Said who checks the topic | 4 | pass | Return paths come before the example. |
| Readability and usability | 4 | Bullets; removed internal detail | 4 | pass | Scannable. |
| Coverage of examples | 3 | Working 3-step topic example | 4 | pass | All examples run. |
| Search and discovery quality | 4 | Topic-change heading and symptom | 4 | pass | Searchable. |
| Completeness of workflow and failure modes | 3 | Route order and troubleshooting | 4 | pass | Failure and off-topic paths stated. |
| Customer/partner self-service readiness | 3 | Prerequisite, steps, expected events | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 4 | Scope line | 4 | pass | Gaps scoped out. |
| Article completeness | 5 | None | 5 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, with limit | Parser, pipeline/config.ts, flow-step-executor.ts, compiler, runtime; two tests read. Examples folder not re-checked. |
| Synonyms and neighboring constructs searched? | pass | parentReturn, answerFirst, ON_RETURN, CALL, child_history, INTENTS, __return_to_parent__. |
| Every authoring style, alias, default, fallback identified? | pass | RETURN/EXPECT_RETURN, CONTEXT vs flat, handler, HAND_BACK, history forms. |
| Optional helpers separated from required configuration? | pass | parentReturn is an optional variation. |
| Free-form reasoning guidance explained where supported? | pass | Quoted WHEN; model route on replay. |
| Preferred pattern not presented as the only one? | pass | Built-in return, hand-back route, topic check. |
| Another code-supported way left unmentioned? | pass, with limits | `childReroute` not covered. |
| Evidence for "are all scenarios considered"? | pass | Variant map below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Failure outcomes and route order explicit. | none blocking |
| Senior content writer | ready | Goal first; tables; numbered steps. | none blocking (length) |
| Product manager/customer enablement | ready | Minimal example, decision table, checklist. | none blocking (topic check is experimental) |

## Scenario and variant map

"run" = executed in the harness.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `RETURN: true` gate with `COMPLETE` | yes | run | covered |
| `EXPECT_RETURN` alias; `True` or `"true"` reads false | yes | run | covered |
| `resume_intent`, `continue`, unknown action | yes | run | covered |
| `resume_with` | yes | run | covered |
| `MAP`, renamed, none | yes | run | covered |
| `SET`, including unfinished hand-back | yes | run | covered |
| `CALL` with `WITH`; `child_history: full` | yes | run | covered |
| Return handler; `RESPOND` with `RESUME_INTENT` errors | yes | run, compile | covered |
| No `ON_RETURN`; built-in return action | yes | run | covered |
| Hand-back route to a waiting parent | yes | run | covered |
| Child without `GATHER` or `COMPLETE`; `when_finished` | yes | run | covered |
| Child with `GATHER`, no `COMPLETE` | yes, stays | run | covered |
| Supervisor topic check | yes | run | covered |
| `ON_FAILURE` respond, continue, escalate | yes | run | covered |
| `HISTORY` forms | yes | run, code | covered |
| Unwritable target drops return effects | yes | test `handoff-return-invalid-target` (read) | covered |
| `ENABLED_WHEN` | yes | run | troubleshooting only |
| Remote return; route `TIMEOUT` | yes | schema, compile | scoped out |
| `childReroute` | yes | runtime-executor.ts | gap, not covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model run |
| Companion resources identified | All agents defined; pipeline setting named | covered | Project needs a pipeline model |
| Variables have sources | GATHER, SET, INTENTS | covered | none |
| Failure behavior verified | ON_FAILURE, low confidence, ambiguous | covered | Timeout not run |
| Customer verification path | Verification section | covered | Not run in Studio |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: minimal, 3 agents | full-document | parse + compile + run | pass | none | kept |
| Block 2: `continue` | section-snippet | parse + compile + run | pass | W801 without SET, as stated | kept |
| Block 3: `CONTEXT` | section-snippet | parse + compile + run | pass | none | kept |
| Block 4: handler | section-snippet | parse + compile + run | pass | none | kept |
| Block 5: hand-back route | section-snippet | parse + compile + run | pass | none | kept |
| Block 6: INTENTS + EXECUTION (new) | section-snippet | parse + compile + run | pass | none | kept |
| Block 7: Hours_Agent route (new) | section-snippet | parse + compile + run | pass | none | kept |
| Block 8: Hours_Agent (new) | full-document | parse + compile + run | pass | none | kept |

## Addendum 2026-12-26: fixes published after approval

Scripted-model runtime harness. No independent review or rescore of these edits.

Reserved `MAP` target (`session_id`), `action: continue`, local agents. Child completes: other `MAP` lines copy, `SET` skipped. Early hand-back: nothing applies. `SET session_id` fails to compile. `RESPOND` not verified.

## Follow-up correction, 2026-12-28

- `ON_FAILURE: ESCALATE` reaches no person (runtime tests with mocks). Page corrected, approved, and published. Not re-scored.
