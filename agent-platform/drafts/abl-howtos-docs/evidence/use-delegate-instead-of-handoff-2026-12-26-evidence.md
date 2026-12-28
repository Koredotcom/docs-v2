# Evidence: use-delegate-instead-of-handoff (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with one limit: scripted model only. All 9 scores are 4 and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/use-delegate-instead-of-handoff-2026-12-26-draft.md`. Repo tests were found by search and not run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools. No database or transfer service.

| Example | Result |
| --- | --- |
| Loan, as published | **Failed.** Delegate blocked; customer always got the failure message. |
| Transfer, as published | **Failed.** Customer sent to compliance with no screening. |
| Loan, fixed: one message and two turns | pass: `Your credit band is B.` |
| Loan, fixed: tool fails | pass: `ON_FAILURE` message |
| Transfer, fixed: clear / match | pass: screening, then Payment / Compliance |
| Transfer, fixed: tool fails | pass: `ON_FAILURE` message, no handoff |

## Open items for the reviewer

- **The published article has two broken examples.** This draft fixes them.
- The examples rely on the model to store values before it delegates. Not tested with a real model.
- Runtime-started delegate failure and the `escalate` reply text are code traces only.
- **Engineering:** an unset boolean can satisfy `== false` in a route `WHEN`.
- **Engineering:** a parent `GATHER` can be skipped on a turn that offers delegates.
- **Engineering:** a child can delegate back to the root agent once.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed failure messages, GATHER privacy, PASS alias | 4 | pass | The three new rules match code and runs. |
| Depth of conceptual explanation | 4 | No change | 4 | pass | Decision model, start paths and optional settings precede the first example. |
| Readability and usability | 4 | No change | 4 | pass | Answer first; text before the first example is long. |
| Coverage of examples | 3 | Scope and alias lines, links | 4 | pass | Both examples run on success and failure. No `continue`/`escalate` snippet. |
| Search and discovery quality | 4 | No change | 4 | pass | Error codes searchable. No "Delegate timeout" row. |
| Completeness of workflow and failure modes | 3 | Added runtime-started and plain-text question failures | 4 | pass | Failure, timeout, wait and blocked cases stated. |
| Customer/partner self-service readiness | 3 | Recommends respond; states customer-visible text | 4 | pass | Buildable as written. No expected reply text per check. |
| Scenario comprehensiveness | 3 | Start paths, aliases, limits | 4 | pass | Start paths, aliases, limits and out-of-scope cases named. |
| Article completeness | 4 | No change | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | agent-based-parser.ts; validate-*.ts; routing-executor.ts; reasoning-executor.ts; null-safe-eval.ts; examples/flow-test, telco, travel. |
| Synonyms and neighboring constructs searched? | pass | delegate_to_, handleDelegate, ON_FAIL, FAILURE_MESSAGE, EXPERIENCE_MODE, ENABLED_WHEN, fan_out, USE_RESULT, MEMORY_GRANTS, PASS. |
| Every authoring style, alias, default, fallback identified? | pass | PASS map-only rule and aliases added. |
| Optional helpers separated from required configuration? | pass | "Only AGENT is required." |
| Free-form reasoning guidance explained where supported? | pass | Quoted WHEN and PURPOSE explained. |
| Preferred pattern not presented as the only one? | pass | Model-called and runtime-started paths shown. |
| Another code-supported way left unmentioned? | pass | Flow step, ON_START, tool hook, intent short-circuit, remote, system named. |
| Evidence for "are all scenarios considered"? | pass | Variant map and test paths below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Failure behavior and privacy accurate; start paths listed. | none |
| Senior content writer | ready | Answer first; clear tables. | none |
| Product manager/customer enablement | ready | States what the customer sees on failure. | none |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| WHEN expression / quoted WHEN | yes | apps/runtime/src/__tests__/routing/routing-delegate-failures.test.ts:172, 288, 314 | covered |
| Self, cycle, depth limits | yes | same file :707-765 | covered |
| 64 calls per turn | yes | services/execution/__tests__/delegate-turn-budget.test.ts | covered |
| Timeout ends turn | yes | apps/runtime/src/__tests__/routing/delegate-safety.test.ts:967 | covered |
| continue / respond / escalate | yes | apps/runtime/src/__tests__/routing/routing-delegate-failures.test.ts:1373-1420 | covered |
| Child waits for the customer | no | apps/runtime/src/__tests__/execution/handoff-delegate-return-semantics.test.ts:806 | covered |
| Permanent handoff in child | no | packages/compiler/src/__tests__/handoff-delegate-terminal-semantics.test.ts | covered |
| Runtime-started delegate | yes | apps/runtime/src/__tests__/e2e/authored-delegate-continuation-redispatch.e2e.test.ts | covered; failure path has no test |
| ON_START delegate | yes | apps/runtime/src/__tests__/execution/on-start-delegate-execution.test.ts | scoped out |
| Inherited caller values | yes | apps/runtime/src/__tests__/routing/routing-executor-metadata-propagation.test.ts | covered |
| MEMORY_GRANTS | yes | apps/runtime/src/__tests__/routing/routing-delegate-failures.test.ts:1028 | linked |
| TO / PASS / SUMMARY aliases | yes | packages/core/src/__tests__/handoff-delegate-symmetry.repro.test.ts:59 | covered |
| USE_RESULT / schema map | yes | packages/compiler/src/__tests__/delegate-result-contract.test.ts | covered |
| Fan-out | yes | apps/runtime/src/__tests__/execution/pre-refactor/handoff-delegate-fanout.test.ts (content not checked) | covered |
| retry, ON_FAIL, PASS list | no | compile probes | covered |
| Remote and system delegates | yes | parser | scoped out |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Code trace | covered | Nothing run live |
| Companion resources identified | Article text | covered | none |
| Variables have sources | GATHER, INPUT, RETURNS, SET | covered | none |
| Failure behavior verified | Code and tests found | covered | Runtime-started failure has no test |
| Customer verification path | Verification section | covered | No expected reply text; steps 4 and 6 not run |
| Production checklist | Article | covered | No permissions or monitoring item |

## Example validation

Compiled with built packages of 2026-12-20; some source files are newer. Runs are listed under Example runs.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Loan_Application_Agent (changed) | full-document | parse + compile + run | pass | W801 | kept; warning explained |
| Block 2: Credit_Check_Agent (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 3: Transfer_Desk_Agent (changed) | full-document | parse + compile + run | pass | W801 | kept; warning explained |
| Block 4: Sanctions_Screening_Agent (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 5: Payment_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 6: Compliance_Review_Agent | full-document | parse + compile + run | pass | none | kept |

## Follow-up correction, 2026-12-28

- `ON_FAILURE: ESCALATE` reaches no person (runtime tests with mocks). Page corrected, approved, and published. Not re-scored.
