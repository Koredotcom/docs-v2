# Evidence: handle-tool-success-and-failure (9.6), 2026-12-29

Code: abl-platform, branch hotfix_Artemis_1.11.2 (read only).

## Sources

| Area | File |
| ---- | ---- |
| Parser | packages/core/src/parser/agent-based-parser.ts (SUCCESS_WHEN ~3996, ON_FAIL ~3999-4128, call-result blocks 6384-6775, SECURE_INPUT ~5767-5855) |
| Compiler | packages/compiler/src/platform/ir/compiler.ts (success_when ~6979, compileErrorHandling 5879) |
| Flow routing | packages/compiler/src/platform/constructs/executors/flow-executor.ts extractNextStep |
| Runtime | apps/runtime/src/services/execution/flow-step-executor.ts (toolInvocationSucceeded 8381-8401, SUCCESS_WHEN 2085-2135, ON_ERROR ~14760-15060, CALL routing ~32180-34000) |
| Retry | execution/error-handler-router.ts, execution/flow-tool-retry-policy.ts |
| HTTP | compiler/.../constructs/executors/http-tool-executor.ts (~4370-4480 4xx/5xx, ~4700-4950 ambiguous outcome), normalizeHttpRetryPolicy ~1095 |
| Tool keys | packages/shared/src/tools/dsl-property-parser.ts (on_http_error) |
| Reference | abl/reference/tools.mdx, flow.mdx, lifecycle-and-hooks.mdx |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| ON_SUCCESS / ON_FAILURE, simple and IF/ELSE | yes | parser, runtime, ex1, ex2 | covered |
| SUCCESS_WHEN | yes | runtime, probes | covered |
| ON_SUCCESS only / step THEN only | yes (unsafe) | probes success_only, then_only | covered |
| ON_FAIL inline or GOTO on CALL | no (silently ignored) | probes onfail_inline, onfail_goto | covered |
| ON_FAIL with RESPOND/THEN after CALL | yes | probe onfail_block | covered |
| ON_FAIL with CLEAR (also RETRY, COLLECT by the same parser path) | no (ignored) | probe onfail_clear_resp; parser | covered |
| `ON_FAILURE: step_name` | no (ignored; step waits, call repeats) | review probe onfailure_inline | covered |
| ON_FAILURE block or ELSE without THEN | yes (unsafe: call repeats) | probes fail_nothen, else_nothen | covered |
| `GOTO:` inside ON_FAILURE | no (W205 warning) | probe onfailure_goto | out of scope: compiler reports it |
| `on_http_error: error` | yes (tool DSL) | HttpToolExecutor | out of scope: not in reference/tools.mdx or the Studio HTTP form |
| success:false, ok:false, error, is_error | yes | runtime, probes | covered |
| Thrown error, default retry | yes | probes throw (2 calls) | covered |
| Step ON_ERROR: CONTINUE, COMPLETE, ESCALATE, RETRY_STEP, RETRY | yes | probes | covered |
| ON_ERROR HANDOFF, BACKTRACK | yes | runtime code, not run | out of scope (reference link) |
| Tool-level on_result / on_error hooks | yes | runtime | out of scope (tool definition) |
| Branch CALL inside ON_SUCCESS/ON_FAILURE | yes, for another tool | probe branch_call_other; a branch CALL of the same tool did not send a second request (cause not verified) | mentioned as "another tool" |
| ON_RESULT precedence | yes | probes onresult* | covered; branching detail left to 9.7 |
| PARALLEL ON_PARTIAL, RESOLVE_SIP_DESTINATION, SECURE_INPUT | yes | code only | listed |
| CALL on REASONING: true step | gap | probe: no call at step entry with mock model | article says use REASONING: false |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | RuntimeExecutor run, mock model, real HttpToolExecutor against a local server | covered | No live model, Studio project tool, or voice channel |
| Companion resources identified | project tools | covered | none |
| Variables have sources | night (GATHER), rate and booking (AS) | covered | none |
| Failure behavior verified | refusal, pending, HTTP shape, timeout, network, empty, error field | covered | none |
| Verification path | test table | covered | needs a test endpoint |
| Production checklist | article | covered | none |

## Example validation

Harness: /private/tmp/claude-504/s/415441608223/scratchpad/handle-tool-success-and-failure/ (rt.test.ts, run.sh): parse, compile, run.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| ex1 Refund_Request | full-document | parse + compile + 8 runtime cases (final text) | pass | MISSING_PARAM_DESCRIPTION | added IS_STRING(refund_id): approved with no id reported a blank reference |
| ex2 Room_Booking | full-document | parse + compile + 12 runtime cases (final text) | pass | MISSING_PARAM_DESCRIPTION | added IS_STRING(booking_id): confirmed with no id reported a blank reference |
| ON_FAILURE branches | section-snippet | part of ex2 | pass | none | kept |
| ON_ERROR handler | section-snippet | part of ex2 (1 book_room call on thrown 503) | pass | none | kept |

Note: SUCCESS_WHEN overrides `success:false`, as the article states.

Review harness: /private/tmp/claude-504/s/415441608223/scratchpad/review-handle-tool-success-and-failure/ (rt.test.ts, final.out, two.out). The two `yaml` fragments repeat parts of ex2.

## Discrepancies and gaps

1. how-to/use-deterministic-flow-steps (published), "Tool retries": says an HTTP 500 runs once more. An HTTP tool returns 500 as data, so no ON_ERROR retry runs (executor and runtime run: one request). Replace the first sentence with: "By default, a `CALL` that throws a retryable error, such as a `GET` request timeout, runs once more before `ON_FAILURE`. An HTTP tool returns a 4xx or 5xx reply as data, so this retry does not run."
2. reference/lifecycle-and-hooks.mdx, "Then actions": says RETRY_STEP re-runs the step. After a failed CALL it did not. The reference/flow.mdx table that mentions RETRY_STEP is scoped to reasoning model failures and does not make this claim.
3. reference/flow.mdx "Step-level error handling" example: RESPOND with THEN: CONTINUE on a CALL step is never shown to the user.
4. Likely product defects, no compiler warning: `ON_FAIL: step` on CALL ignored; `ON_FAILURE: step` ignored and the call repeats; ON_FAILURE without THEN repeats the call, including writes.
5. The built-in handler retries a retryable thrown error even for POST tools (seen with on_http_error: error).
6. topics.md 9.6 title says ON_FAIL. Change it to ON_FAILURE. The how-to overview snippet has no row for this article yet.
7. Not verified: live model, voice, Studio project tools, MCP/workflow/code tool error shapes, PARALLEL, RESOLVE_SIP_DESTINATION and SECURE_INPUT at runtime, ON_RESULT table (author probes only, not re-run by the reviewer).

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 4 | Confirmed HTTP rows with the real executor. Removed undocumented on_http_error. | 5 |
| Depth of conceptual explanation | 4 | Added the decision rule in the opening. | 4 |
| Readability and usability | 4 | Targeted short edits. | 4 |
| Coverage of examples | 3 | Both examples reported success with a blank reference. Fixed and re-run. | 4 |
| Search and discovery quality | 4 | Added symptom "tool runs again on each message". | 4 |
| Completeness of workflow and failure modes | 3 | Added ON_FAILURE: step_name, missing THEN, handler RESPOND on RETRY_STEP and ESCALATE. | 4 |
| Customer/partner self-service readiness | 4 | Added accepted confirmation words and retry safety. | 4 |
| Scenario comprehensiveness | 3 | Added CLEAR/RETRY/COLLECT and repeat-call variants. | 4 |
| Article completeness | 4 | Checklist and troubleshooting rows added. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, compiler, flow executor, flow-step executor, retry policy, HTTP executor. Repository tests and examples: not surveyed. |
| Synonyms and neighbors searched? | pass | ON_FAIL, ON_FAILURE, ON_PARTIAL, ON_RESULT, ON_ERROR, RETRY_STEP, SECURE_INPUT. |
| All styles, aliases, defaults, fallbacks? | pass | Added inline ON_FAILURE and missing THEN. Default handler: retry 1, 1000 ms, CONTINUE. |
| Optional versus required? | pass | SUCCESS_WHEN shown as needed only for calls that can refuse. |
| Free-form reasoning guidance? | pass | Not applicable: article scopes to REASONING: false. |
| Preferred pattern not the only one? | pass | ON_FAIL block alias and ON_RESULT are described. |
| Another supported way not mentioned? | pass | Tool-level on_result/on_error hooks and ON_ERROR HANDOFF/BACKTRACK stay out of scope; handler reference linked. |
| Evidence for "all scenarios"? | pass | Scenario map and review harness runs. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Outcome table, write safety, runnable examples. | None open. Live provider test stays with the customer. |
| Senior content writer | ready | Answer first, tables, short sentences. | None open. |
| Product manager/customer enablement | ready | Clear keyword rule, test table, checklist. | None open. Publishing needs the overview row. |
