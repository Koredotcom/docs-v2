# Evidence: handle-tool-failures (11.9)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch3` (vitest on source, real `RuntimeExecutor`, local mock HTTP server, scripted model and extraction). Session files, not kept in the repo.

## Sources

| Source | Used for |
| --- | --- |
| `packages/compiler/src/platform/constructs/executors/http-tool-executor.ts`, `tool-binding-executor.ts` | Retry, breaker, rate limit |
| `apps/runtime/src/services/execution/tool-timeout-policy.ts`, `error-handler-router.ts`, `error-taxonomy.ts`, `flow-tool-retry-policy.ts`, `reasoning-executor.ts`, `flow-step-executor.ts` | Timeouts, handlers |
| `packages/compiler/src/platform/constructs/executors/resilience/` | Breaker scope |
| `packages/shared/src/tools/dsl-property-parser.ts` (~L4650-4810) | Project tool keys |
| `packages/compiler/src/platform/ir/compiler.ts` | Built-in handler, ignored agent keys |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Tool `timeout`, `EXECUTION.tool_timeout`, 30 s default | yes | probes T1-T4; code | covered |
| Step-level `tool_timeout` override | yes | `tool-timeout-policy.ts` | not in the article (step execution settings) |
| Agent tool `timeout`, `retry`, `hints.timeout` | no effect | probe e7 | covered |
| `retry`, `retry_delay` | yes | HTTP probes, e5 | covered |
| `retry_policy` | yes | HTTP probes | covered |
| `circuit_breaker`, inline or nested | yes | breaker probes | covered |
| `rate_limit` | yes | breaker probes; parser | covered |
| `on_http_error: error` | yes | HTTP probe | covered |
| Step and agent `ON_ERROR`, subtypes | yes | handler probes | covered |
| `RETRY_BACKOFF`, `RETRY_MAX_DELAY`, other error types | yes | router | linked to reference |
| Tool `on_error` set/do | yes | reasoning probe (`set`) | `set` covered; `do` in reference |
| MCP, Lambda, workflow timeouts | yes | separate executors | out of scope: 11.2, 11.3, workflow topics |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | probes | covered | Mock model and server |
| Companion resources identified | tool file and agents | covered | none |
| Variables have sources | `order_id`, `order`, `lookup_error` | covered | none |
| Failure and fallback behavior verified | probes | covered | Lost connection not run |
| Verification path defined | Verification section | covered | Breaker-open row checked at threshold 2, not 5 |
| Production checklist included | Write-safety and breaker guidance | covered | none |

## Example validation

Command: `sh run.sh v.probe` (`parseAgentBasedABL` and `compileToResolvedAgent`, with the article's tool file as project tools). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Tool file | full-document | extract, run | pass | none | kept |
| `Order_Status` | full-document | parse, compile, run: ok, 5 s delay, 503, 404 | pass | `MISSING_PARAM_DESCRIPTION` (advisory) | kept |
| `EXECUTION` | section-snippet | wrapped compile; behavior probe | pass | none | kept |
| `retry_policy` | illustrative-fragment | same keys run in HTTP probe | pass | none | kept |
| `ON_ERROR` | section-snippet | wrapped compile; handler probe | pass | none | kept |
| `Order_Helper` | full-document | parse, compile, run timeout and 404 | pass | `MISSING_PARAM_DESCRIPTION` (advisory) | kept |

Not run: Redis-backed breaker, breaker reset after `resetMs` (code only), staging or production sharing, lost-connection errors, the 120 s timeout cap, live model, Studio.

## Issues found

Security and reliability (report to engineering):

1. **Tool `retry` re-sends writes.** A `POST` tool with `retry: 2` that receives HTTP 503 sends 3 requests (run). `packages/compiler/src/platform/constructs/executors/http-tool-executor.ts` ~L4390-4440 retries 429 and 5xx with no method check. Effect: duplicate orders, charges, or messages. A `POST` that times out is not retried (run).
2. **Circuit breaker key has no project (code read, not run).** The key is tenant plus tool name: `http-tool-executor.ts` ~L5143-5150 (`cacheKey`), `resilience/tool-resilience-factory-core.ts`. Effect: a failing tool in one project could block a same-named tool in another project. Repro to run: two projects, same tool name, staging or production.

Product bugs:

- Uppercase `SUBTYPE` never matches. The parser keeps the authored case (`agent-based-parser.ts` ~L11355-11362, ~L11462); `error-handler-router.ts` `findMatchingHandler` compares exactly. Run: `tool_timeout` matched, `TOOL_TIMEOUT` did not. No compiler warning.
- Agent `TOOLS` `timeout`, `retry`, `hints.timeout` are silently ignored for project tools (run). `compiler.ts` `mergeAgentToolBehavior` ~L505-590.
- `Retry-After` is ignored (run: 3 s header, 86 ms delay). `http-tool-executor.ts` ~L4860.
- `retry_policy` without `strategy`, or `max_attempts`, is ignored with no warning (run). `dsl-property-parser.ts` ~L4743.
- Reasoning agents: the first `ON_ERROR` retry has no effect-uncertain check (code read, not run). `reasoning-executor.ts` ~L38300-38350.

Doc mismatches:

- `tools.mdx`: `rate_limit` says per second; code is per minute (`dsl-property-parser.ts` ~L4735).
- `tools.mdx`: tool `on_error` example `error.message` is not set (run; `assignment-resolver.ts` ~L36-45).
- `tools.mdx`: `retry_delay` is described as a fixed delay; the delay doubles with jitter.
- `tools.mdx`: breaker counts "consecutive" failures; the in-memory breaker only decrements on success (`circuit-breaker.ts`).
- `lifecycle-and-hooks.mdx` ~L694: `SUBTYPE` is described as case-insensitive, conventionally uppercase. False.
- Published `handle-tool-success-and-failure`: built-in retry "also applies to tools that change data". A write that timed out after send is not repeated.
- Published `run-auth-profile-lookup-on-start`: sets `hints.timeout` on the agent tool. No effect.

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Retry, timeout and subtype claims were run or marked from code. Shared breaker and rate-limit scope rechecked in code. |
| Depth of conceptual explanation | 4 | Explains thrown errors versus returned data and how retries multiply. |
| Readability and usability | 4 | Tables and lists. Long, but each section is one topic. |
| Coverage of examples | 4 | Flow and reasoning examples were run. |
| Search and discovery quality | 4 | Symptoms and error codes are searchable. |
| Completeness of workflow and failure modes | 4 | Timeout, HTTP error and open-circuit paths are covered. Lost connection was not run. |
| Customer/partner self-service readiness | 4 | Warns about the cross-project sharing and gives a workaround. |
| Scenario comprehensiveness | 4 | Now states the workspace-wide scope for staging and production. |
| Article completeness | 4 | Has verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | partial | Tests and `examples/` not inspected |
| Synonyms searched? | pass | `retry`, `retry_policy`, `timeout`, `ON_ERROR`, `on_error`, `circuit`, `rate_limit` |
| Every authoring style? | pass | Project tool, step, agent, tool handlers |
| Optional vs required? | pass | Each setting is optional |
| Sibling overlap? | pass | ON_SUCCESS and ON_FAILURE linked, not repeated |

**Coverage verdict:** pass, with the limits listed under Not run.

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | States attempt counts and breaker scope. | None required. The cross-project sharing still needs an engineering fix. |
| Senior content writer | ready | Scannable. | None. |
| Product manager/customer enablement | ready | Clear write-safety rule. | None required. The product owner should approve publishing the sharing warning. |

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review3` (session files, not kept). Real `RuntimeExecutor`, local mock servers, local in-memory MongoDB, scripted model. No live model, OAuth provider, or Studio UI.

| Finding | Severity | Fix |
| --- | --- | --- |
| Verification row "five failed requests in one session, then another lookup" cannot be run: the example completes the conversation, and each development session has its own breaker. | High | Replaced with a `threshold: 2` test (run: two requests, then `TOOL_CIRCUIT_OPEN`). |
| Thrown HTTP errors had no subtype mapping. A thrown 404 matches no subtype. | Medium | Added to the subtype table (429, 500 run; 401, 403, 404 from code). |
| Missing variant: step `EXECUTION.tool_timeout` (reasoning steps only). | Low | Added (code only). |
| `retry_policy.max_retries` replaces `retry`; breaker needs both `threshold` and `resetMs`. | Low | Added. |
| 242 lines. | Low | Cut to 224: merged sections, two tables to lists, two duplicate troubleshooting rows removed. |

Security and product findings:

1. Tool `retry` re-sends `POST` on 429 or 5xx: **confirmed** (run: 3 requests). `http-tool-executor.ts` L4396-4420.
2. Circuit breaker shared across projects: **confirmed**. `http-tool-executor.ts` L5143-5150 keys on tenant and tool name; `projectId` is passed in but not used. Repro: two executors, same tenant and tool name, projects A and B, `threshold: 2`; two 503 calls in A; the call in B fails with `TOOL_CIRCUIT_OPEN` although its API is healthy. Applies to staging and production. `rate_limit` uses the same key (code only). The article does not mention it.
3. Uppercase `SUBTYPE` never matches: **confirmed** (run).
4. Agent `TOOLS` `timeout`, `retry` ignored: **confirmed** (run).
5. `Retry-After` ignored: **confirmed** by code (L4860 uses the policy delay only).
6. `retry_policy` without `strategy` ignored: **confirmed** (run: one request). `max_attempts` not rechecked.
7. "Reasoning agents: the first `ON_ERROR` retry has no effect-uncertain check": **wrong**. A `POST` that timed out sent one request with no handler and with `RETRY: 2`; trace shows `tool_call_retry_skipped`.

Not verified: Redis-backed breaker, reset after `resetMs`, lost connections, the 120 s cap.

## Fixes after scoring

- Added a warning, and a troubleshooting row: in staging and production, same-named tools in all projects of a workspace share the breaker and rate limit. Development sessions are separate (`llm-wiring.ts` ~L1886, `tool-binding-executor.ts` ~L635, L1840).
- Probe `scratchpad/fix11/f.probe.test.ts` (test `scope`): two HTTP executors, same tenant and tool name, projects A and B, `production`, limit 1 per minute, real resilience factory without Redis. A succeeded; B failed with `TOOL_RATE_LIMITED_LOCAL` and sent nothing. The breaker case was run by the independent review.
- Not run: Redis-backed limiter or breaker.
