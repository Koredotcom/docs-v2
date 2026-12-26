# Evidence: escalate-to-human (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve. All 9 scores are 4 and all personas are ready. Scripted model only; transfer and inbox were not exercised.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/escalate-to-human-2026-12-26-draft.md`. Repo tests were found by search and not run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools. No database or transfer service.

| Example | Result |
| --- | --- |
| Billing 750 / 200 dollars | pass: escalates / completes |
| Flow help, as published | **Failed.** First step did not wait; typing `agent` did nothing. |
| Flow help, fixed | pass: escalates on `agent`, self-service otherwise |
| Refund and identity, as published | Escalated, but the customer saw stray quote marks. |
| Refund and identity, fixed | pass: clean reason text |
| Flow exhausted, prompt-only, routing list, lookup, custom message, supervisor | pass |

## Open items for the reviewer

- **The published article has a broken flow example.** This draft fixes it.
- **Your call:** state here that `on_human_complete` actions are not run? The linked resume article already says so.
- **Engineering:** `POST .../escalation/resolve` does not clear the session escalated flag.
- **Engineering:** quoted `ESCALATE "..."` in a constraint leaks quote marks to the customer.
- **Check:** `resume-after-child-or-human-agent.mdx` line 19 looks wrong for the resolve API (batch 3).
- Trace event names under Verification were not all confirmed in the runs.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed marking-only, voice, forwarding and condition rules | 4 | pass | Wrong claims fixed; flow-step wording narrowed. |
| Depth of conceptual explanation | 4 | No change | 4 | pass | Constructs, triggers, routing and failures precede examples. |
| Readability and usability | 4 | Marking-only split into bullets | 4 | pass | Tables scan well; some repeats, well over one page. |
| Coverage of examples | 3 | Scope line | 4 | pass | 11 blocks compile and run. `ON_ERROR`, guardrail and `ON_FAILURE` in the table only. |
| Search and discovery quality | 4 | Added "live agent" wording | 4 | pass | Symptom wording present. |
| Completeness of workflow and failure modes | 3 | Task-only and voice outcomes | 4 | pass | Marking-only, task-only and failed-transfer outcomes stated. |
| Customer/partner self-service readiness | 3 | Recovery step added | 4 | pass | Recovery steps and voice test warning. |
| Scenario comprehensiveness | 3 | Out-of-scope routes named | 4 | pass | Out-of-scope routes named. |
| Article completeness | 4 | Scope line | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Core parser; escalate-route-validator.ts, deterministic-condition.ts; routing-executor, runtime-executor, resolution-handler, korevg router and session. Types spot-checked only. |
| Synonyms and neighboring constructs searched? | pass | escalat, isEscalated, [HUMAN AGENT], ON_FAILURE, ON_TIMEOUT, transfer_to_agent, on_human_complete, resume, resolve, reset. |
| Every authoring style, alias, default, fallback identified? | pass | Both WITH REASON forms; connector_action scoped out. |
| Optional helpers separated from required configuration? | pass | Routing and default connection rules stated. |
| Free-form reasoning guidance explained where supported? | pass | Prompt-only triggers explained. |
| Preferred pattern not presented as the only one? | pass | Construct table lists every option. |
| Another code-supported way left unmentioned? | pass | transfer_to_agent (examples/agent-transfer) scoped out. |
| Evidence for "are all scenarios considered"? | pass | Variant map below, including voice engines. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Construct and failure tables; examples compile. | none |
| Senior content writer | ready | Answer-first tables. | Optional: remove two repeats |
| Product manager/customer enablement | ready | Recovery path and go-live checklist. | none |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Deterministic trigger | yes | apps/runtime/src/__tests__/routing/routing-executor-escalation-persistence.integration.test.ts | covered |
| Prompt-only trigger | yes | apps/runtime/src/__tests__/routing/routing-executor-unit.test.ts | covered |
| Recheck after tools | yes | apps/runtime/src/__tests__/execution/escalation-trigger-after-tool-result.test.ts | covered |
| Flow terminal, ON_EXHAUSTED | yes | apps/runtime/src/__tests__/execution/runtime-flow-semantics-matrix.test.ts | covered |
| Constraint, MAX_REPEATS | yes | apps/runtime/src/__tests__/escalation-negative.test.ts | covered |
| ON_ERROR, guardrail | yes | apps/runtime/src/__tests__/execution/ablp-5462-5711-authored-escalation.test.ts | covered |
| HANDOFF/DELEGATE ON_FAILURE | yes | apps/runtime/src/__tests__/routing/routing-delegate-failures.test.ts | covered |
| Routing list | yes | apps/runtime/src/__tests__/execution/escalation-routing-dispatch.integration.test.ts | covered |
| Default connection, unknown connection | yes | apps/runtime/src/__tests__/routing/routing-agent-transfer-default-routing.integration.test.ts | covered |
| Failed transfer not refired | yes | apps/runtime/src/__tests__/execution/ablp-7790-escalation-trigger-sweep.test.ts | covered |
| Pipeline voice after marking-only | yes | korevg-session.ts:29084, 38286 | covered as "behavior depends on engine" |
| Grok/Gemini realtime | yes | korevg-router.ts:46715 | covered as above |
| Other realtime | yes | korevg-router.ts:33185 | covered as above |
| Amazon Connect resume | yes | channels/amazon-connect/__tests__/escalation-resume.test.ts | covered |
| transfer_to_agent tool | yes | examples/agent-transfer | scoped out |
| connector_action | yes | tests not searched | scoped out |
| on_human_complete actions | gap | resolution-handler.ts:333-355 | linked article; see open items |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Source reading | covered | Nothing run live |
| Companion resources identified | Article text | covered | none |
| Variables have sources | Article text | covered | none |
| Failure behavior verified | Code | covered | Voice varies by engine |
| Customer verification path | Verification section | covered | Trace events not run |
| Production checklist | Article | covered | none |

## Example validation

Compiled with built packages of 2026-12-20; some source files are newer. Runs are listed under Example runs.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Billing_Agent | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; warning explained |
| Block 2: Account_Help_Agent (changed) | full-document | parse + compile + run | pass | FLOW_ON_INPUT_GATHER_ORDER_AMBIGUITY, UNUSED_REQUIRED_GATHER_FIELD | kept; warning explained |
| Block 3: Service_Picker_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 4: Returns_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 5: Claims_Agent | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; warning explained |
| Block 6: Support_Supervisor | full-document | parse + compile + run | pass | none | kept |
| Block 7: Billing_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 8: Refund_Agent (changed) | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; warning explained |
| Block 9: Identity_Agent (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 10: Lookup_Agent | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; warning explained |
| Block 11: Billing_Agent | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept; warning explained |
