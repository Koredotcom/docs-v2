# Evidence: limit-flow-retries (topic 9.10), 2026-12-29

Code: abl-platform, branch hotfix_Artemis_1.11.2 (read only).

## Sources inspected

| Source | Used for |
| ------ | -------- |
| apps/runtime/src/services/execution/flow-step-executor.ts (recordFailedFlowStepAttempt, resetFlowStepAttemptCount, transitionIfStepAttemptsExhausted, transitionToFlowTarget, ON_INPUT and reasoning paths) | What counts, reset, exit, max_flow_iterations |
| flow-tool-retry-policy.ts, error-handler-router.ts | ON_ERROR RETRY eligibility, built-in retry |
| compiler/.../executors/http-tool-executor.ts (normalizeHttpRetryPolicy, 429/5xx branch, ambiguous failure) | Tool retry, write tools |
| compiler/.../ir/validate-ir.ts, validation-code-meta.ts | INVALID_FLOW_STEP_ATTEMPT_CONTRACT |
| abl/reference/flow.mdx, tools.mdx, agent-declaration.mdx | Context |
| Siblings: branch-with-on-input, use-reasoning-zones-in-flow, handle-tool-success-and-failure, recover-from-validation-failures, escalate link | Avoid repeats |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| MAX_ATTEMPTS on GATHER step | yes | mock runtime run | covered |
| MAX_ATTEMPTS on ON_INPUT self-return | yes | mock runtime run | covered |
| Return through helper steps counts | yes | review helper probe: exits on 2nd failure | covered |
| Empty or blank message | yes (not counted) | "Please provide a message.", count unchanged | covered |
| MAX_ATTEMPTS on reasoning step | yes | p_turns probe | covered |
| Loop through an input step | no (not counted) | p_loop probe | covered |
| ON_INPUT without ELSE | no (limit does not apply) | noelse probe: 4 turns, no exit | covered |
| Counter with SET + CHECK | yes | full run | covered |
| ON_EXHAUSTED step / ESCALATE / COMPLETE / self | yes | complete_g, complete_i, esc_noblock, self probes | covered |
| One setting only, or 0 | no (compile error) | one_only, zero probes | covered |
| max_retries per field | yes | sibling article | linked |
| MAX_TURNS | yes | p_turns probe | covered |
| Tool retry / retry_policy | yes | HttpToolExecutor run against a local server (scalar retry only) | covered; retry_policy not run |
| ON_ERROR RETRY, built-in retry | yes | retry and nohandler runs | covered |
| max_flow_iterations | yes | p_loop probe | covered briefly |
| max_flow_steps_per_turn, no-progress stop | yes | reference only, not run | out of scope: loops without input |
| Voice silence max_retries | yes | sibling; not verified here | linked |
| CONVERSATION repair.max_attempts | yes | author code reading; not verified | out of scope: wording stage |
| CONSTRAINTS / secure input MAX_ATTEMPTS | yes | author reading; not verified | out of scope: other constructs |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | mock-model RuntimeExecutor; real HTTP executor | covered | No live model, Studio, stage, or voice run |
| Required companion resources identified | get_slot project tool; ESCALATE connection and queue | covered | Hand-off to a real desktop not verified |
| Referenced variables have sources | day (GATHER), slot (CALL AS), searches (SET) | covered | none |
| Fallback/failure/ambiguity behavior verified | thrown error, 500 data, {}, empty time, "no", off-topic, empty | covered | none |
| Customer verification path defined | reply tables, trace events | covered | tool_call_retry name from code only |
| Production readiness checklist included | article "Before production" | covered | none |

## Example validation

Harness: RuntimeExecutor, mock extraction model (returns no value for unclear and yes/no replies), mocked tool executor. Parser and compiler from source. Files in scratchpad/review-limit-flow-retries/.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 Order_Lookup | full-document | parse + compile + runtime | pass | none | kept |
| Block 2 Slot_Finder | full-document | parse + compile + runtime, all table rows | pass | SCRIPTED_ON_INPUT_FIRST_MATCH, STANDARD_EXPRESSION_SEMANTICS_CHANGED (x2), MISSING_PARAM_DESCRIPTION; all intentional (one branch matches; counter is always a number) | edited: SUCCESS_WHEN, ESCALATE |
| Block 3 reasoning settings | section-snippet | parse + compile in an AGENT harness; runtime with MAX_TURNS 2 | pass | UNDEFINED_CONDITION_VAR (answer), expected in harness | kept |

"not sure" in the table was run as "huh" (the mock cannot judge meaning).

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed the COMPLETE claim for ON_INPUT steps; removed an escalation trigger that never fires in scripted steps | 5 |
| Depth of conceptual explanation | 4 | Added that HTTP 4xx/5xx data skips RETRY and built-in retry | 4 |
| Readability and usability | 4 | Prerequisites as a short list | 4 |
| Coverage of examples | 3 | Empty time string no longer offered as a slot | 4 |
| Search and discovery quality | 4 | Symptom row reworded | 4 |
| Completeness of workflow and failure modes | 3 | Empty message row; hand-off setup and test | 4 |
| Customer/partner self-service readiness | 3 | ESCALATE now has routing; warns when no person receives it | 4 |
| Scenario comprehensiveness | 4 | Ran the helper-step, no-ELSE and HTTP retry variants | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser CLEAR handling, HTTP executor, retry policy read; runtime run. `examples/` not searched in review |
| Synonyms and neighbouring constructs searched? | pass | retry, max_retries, MAX_TURNS, max_flow_iterations, CLEAR across how-tos |
| Every authoring style, default, fallback identified? | pass | CLEAR inline, comma, block; retry default 0; retry_policy not run |
| Optional helpers distinguished from required config? | pass | ESCALATE routing or default connection stated |
| Free-form reasoning guidance explained? | pass | Reasoning steps covered through EXIT_WHEN and MAX_TURNS |
| Preferred pattern not presented as only one? | pass | Limit table lists six mechanisms |
| Another code-supported way not mentioned? | pass | Guarded ESCALATE trigger is in the linked escalation article |
| Evidence for "all scenarios?" | pass | Scenario map and probes above |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Limits are separated by what they count; both loops end | none. Live-model and desktop runs remain |
| Senior content writer | ready | Answer first; tables carry the detail | none |
| Product manager/customer enablement | ready | Test tables and symptom table | none |

## Code and reference discrepancies

| Finding | Evidence |
| --- | --- |
| Block-list `CLEAR:` in a step compiles to an empty list, with no parse or compile warning; the value stays | cl_block probe: [] ; reply "v=[777]" |
| A quoted ESCALATE trigger does not act on a reply to a REASONING: false step | "I want a person" went to ELSE |
| `THEN: ESCALATE` with no ESCALATE block compiles clean and shows "Escalated to human agent" | esc_noblock probe |
| `ON_EXHAUSTED: COMPLETE` sends no recovery message; on a GATHER step the reply is empty | complete_g, complete_i probes |
| flow.mdx says MAX_ATTEMPTS limits times the step "can execute"; it counts failed attempts | flow.mdx line 360 |
| flow.mdx says MAX_TURNS forces exit; the step stays | flow.mdx line 157, p_turns |
| Tool `retry` repeats 429/5xx for POST too; a dropped POST is not repeated | HTTP run: POST 500 retry 2 = 3 requests; POST drop = 1 |

No other how-to uses block-list `CLEAR:` (searched agent-platform/abl/how-to/*.mdx).

## Unverified

- retry_policy, idempotency headers, Studio Project Tools retry fields.
- Live model extraction, stage, voice channel, real agent desktop hand-off.
