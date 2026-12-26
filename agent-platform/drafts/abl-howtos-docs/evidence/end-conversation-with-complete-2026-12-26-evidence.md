# Evidence: end-conversation-with-complete (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve. All 9 scores are 4 and all personas are ready. Two code blocks changed.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/end-conversation-with-complete-2026-12-26-draft.md`. Repo tests were found by search and not run. No live LLM or live session.

## Open items for the reviewer

- `completion_withheld_by_constraint`: in the reviewer run, a `GATHER` value that failed a constraint was cleared at once, so nothing was withheld. The verification step can fail for `GATHER` values.
- Optional: add a symptom row for "no reply after a child returns".
- Other articles that use `ON_RETURN` `action: continue` may need the same `resume_intent` check.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed supervisor example and delegate behavior | 4 | pass | Main claims run or traced. Channel close and some checkpoints not verified. |
| Depth of conceptual explanation | 4 | Added delegate role | 4 | pass | Roles, checkpoints, holds and messages covered. |
| Readability and usability | 4 | No change | 4 | pass | Clear tables; one dense bullet list. |
| Coverage of examples | 3 | Supervisor and refund examples fixed | 4 | pass | 8 blocks compile; no delegate or ON_ERROR snippet. |
| Search and discovery quality | 4 | No change | 4 | pass | Searchable title and symptom table. |
| Completeness of workflow and failure modes | 3 | Delegate, refusal and out-of-scope cases | 4 | pass | Delegate added; refusal exit is advice only. |
| Customer/partner self-service readiness | 3 | Examples now behave as written | 4 | pass | Supervisor and refund examples behave as written. |
| Scenario comprehensiveness | 3 | Delegate covered; ON_ACTION and cancel scoped out | 4 | pass | All ways covered or scoped out. |
| Article completeness | 4 | No change | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | agent-based-parser.ts:10935-11106; validate-ir.ts:1040-1060; routing-executor.ts:29298-29600; constraint-checker.ts; examples/: 126 files with COMPLETE:, 41 with THEN: COMPLETE. Types partly read. |
| Synonyms and neighboring constructs searched? | pass | __complete__, CLEAR:, ON_FAIL, ON_ERROR, DELEGATE:, RETURN: true, gather_cancelled, CANCEL_ROUTE, handoff_return_handler. |
| Every authoring style, alias, default, fallback identified? | pass | Delegate default included. |
| Optional helpers separated from required configuration? | pass | Optional properties marked. |
| Free-form reasoning guidance explained where supported? | pass | Finish action and no plain-English WHEN. |
| Preferred pattern not presented as the only one? | pass | COMPLETE section and THEN both given. |
| Another code-supported way left unmentioned? | pass | ON_ACTION and cancel named as out of scope. |
| Evidence for "are all scenarios considered"? | pass | Variant map and test paths below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples run with a scripted model. | none |
| Senior content writer | ready | Answer first; consistent tables. | none |
| Product manager/customer enablement | ready | Role table, mistakes, troubleshooting. | none |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Ordered conditions, STORE | yes | apps/runtime/src/__tests__/execution/pre-refactor/completion-conditions.test.ts | covered |
| Flow THEN: COMPLETE | yes | apps/runtime/src/__tests__/yaml-flow.test.ts | covered |
| Terminal step | yes | apps/runtime/src/__tests__/execution/pre-refactor/completion-detection.test.ts | covered |
| Constraint hold and release | yes | apps/runtime/src/__tests__/execution/completion-withheld-bound.test.ts | covered |
| Step RESPOND plus completion | yes | apps/runtime/src/__tests__/execution/ablp-7084-step-respond-before-complete.test.ts | covered |
| Child return, resume_intent | yes | apps/runtime/src/__tests__/execution/ablp-6312-reroute-return-map.test.ts | covered |
| TERMINAL: false | yes | apps/runtime/src/__tests__/ablp-5701-ended-session-release.integration.test.ts | covered |
| MODEL_CONTEXT | yes | apps/runtime/src/__tests__/execution/ablp-5496-model-context.e2e.test.ts | covered |
| Default message | yes | apps/runtime/src/__tests__/execution/completed-session-guard-tracing.test.ts | covered |
| Plain-English WHEN | no | packages/compiler/src/__tests__/validate-integration.test.ts | covered |
| W360, W362, W363 | yes | packages/core/src/__tests__/parser-item-property-boundaries.test.ts | covered |
| DELEGATE target completion | yes | scripted-model run; no repo test found | covered |
| ON_ERROR | yes | apps/runtime/src/__tests__/on-error-handler-precedence.test.ts (COMPLETE branch not confirmed) | covered |
| ON_ACTION | yes | apps/runtime/src/__tests__/action-handlers-integration.test.ts (not confirmed) | scoped out |
| Cancelled GATHER | yes | apps/runtime/src/__tests__/execution/ablp-7358-same-turn-handoff-cancel.test.ts (partial) | scoped out |
| Refund CLEAR + RESPOND | yes | scripted-model run; no repo test found | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Scripted-model runs, not a live LLM | covered | Channel close, voice, realtime not verified |
| Companion resources identified | Three agents compile and run together | covered | none |
| Variables have sources | GATHER, SET, MAP | covered | intent.category not tried with a real classifier |
| Failure behavior verified | Runs and code | covered | No refusal exit example |
| Customer verification path | Verification section | covered | Trace names not all run |
| Production checklist | Article | covered | none |

## Example validation

`parseAgentBasedABL` + `compileABLtoIR`, project agents compiled together. Built packages of 2026-12-20; some source files are newer.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Payment_Agent | full-document | parse + compile | pass | none | kept |
| Block 2: Order_Lookup_Agent | full-document | parse + compile | pass | none | kept |
| Block 3: Account_Supervisor (changed) | full-document | parse + compile | pass | none | kept |
| Block 4: Customer_Lookup_Agent | full-document | parse + compile | pass | none | kept |
| Block 5: Account_Service_Agent | full-document | parse + compile | pass | none | kept |
| Block 6: Order_Status_Agent | full-document | parse + compile | pass | none | kept |
| Block 7: Refund_Agent (changed) | full-document | parse + compile | pass | none | kept |
| Block 8: Payment_Agent | full-document | parse + compile | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; advisory on numeric comparison |
