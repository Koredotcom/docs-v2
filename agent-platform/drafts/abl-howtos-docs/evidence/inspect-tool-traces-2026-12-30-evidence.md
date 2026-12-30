# Evidence: inspect-tool-traces (11.10)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch3` (vitest on source, real `RuntimeExecutor`, local mock HTTP server, scripted model and extraction). Session files, not kept in the repo.

## Sources

| Source | Used for |
| --- | --- |
| `apps/runtime/src/services/execution/reasoning-executor.ts`, `flow-step-executor.ts` | Tool trace events |
| `apps/runtime/src/services/auth-profile/` | `tool_auth_resolved` |
| `packages/shared/src/tools/dsl-property-parser.ts` | `visibility_trace` |
| `apps/studio` debug panel and `studio.json` | UI labels |
| `agent-platform/sessions.mdx` (public docs) | Session page steps, not verified in a running Studio |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Session page | yes | public docs and `studio.json` | covered |
| Test chat debug panel | yes | Studio source | covered |
| Flow and reasoning calls | yes | probes e2, e3 | covered |
| `standard` and `verbose` trace levels | yes | e2: tool events at both | no difference for tool events |
| Hide parameters | yes | probe e6 | covered |
| HTTP retries in trace | no | HTTP probe: one `tool_call` | covered |
| Cache status, confirmation events | yes | public reference, executor | out of scope: 11.5, 11.7 |
| Telemetry export, API | yes | separate feature | linked from sessions page |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | probes e2, e3, e6 | covered | UI not run |
| Companion resources identified | session, project tool | covered | none |
| Variables have sources | no variables used | covered | none |
| Failure and fallback behavior verified | probes | diagnose table | Breaker and precondition events not read in a trace |
| Verification path defined | Verification section | covered | none |
| Production checklist included | Hide sensitive values section | covered | none |

## Example validation

Command: `sh run.sh v.probe` (`parseAgentBasedABL` and `compileToResolvedAgent`, with the article's tool file as project tools). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `get_account` tool file | full-document | extract as project tool | pass | none | hidden-parameter behavior run in e6 with the same keys |

Not run: Studio UI, exported JSON, persisted traces, PII redaction settings, `tool_precondition_failed`.

## Issues found

No security defect confirmed. Observed in the run: the trace endpoint shows the origin only; `api_key` and `password` response fields were masked; a `visibility_trace: false` parameter was absent from all captured events and still sent to the API.

Limit: HTTP tool retries do not appear in the trace.

Doc mismatch: published `debug-routing-traces` says to open a **Traces** tab on a session. `sessions.mdx` and Studio strings show **Timeline**; **Traces** is the test chat panel. Check in Studio.

## Quality scorecard

Scored by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Event and field claims were run and corrected. UI labels are from code and public docs. |
| Depth of conceptual explanation | 4 | Event table explains a call lifecycle. Brief. |
| Readability and usability | 4 | Short and task-first. |
| Coverage of examples | 4 | One tool example for hiding values. No sample trace event. |
| Search and discovery quality | 4 | Error codes and symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Missing call, missing input, HTTP error, timeout, breaker and auth cases are covered. |
| Customer/partner self-service readiness | 4 | No internal paths. UI not clicked through. |
| Scenario comprehensiveness | 4 | Telemetry export is scoped out in evidence. |
| Article completeness | 4 | Has verification and troubleshooting. A production checklist was judged not needed for a diagnostic page. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Runtime emit sites inspected? | pass | Probes show the events |
| Synonyms searched? | pass | `tool_call`, `tool_result`, `dsl_call`, `tool_auth_resolved` |
| UI claims proven? | partial | Labels from code and public docs; Studio not run |
| Secret and masking claims proven? | pass | Limited to what probe e6 showed |

**Coverage verdict:** pass, with the limits listed under Not run.

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Says hidden values can remain elsewhere. | None. |
| Senior content writer | ready | Task order is clear. | None. |
| Product manager/customer enablement | ready | Diagnose table. | None. Screenshots would help. |

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review3` (session files, not kept). Real `RuntimeExecutor`, local mock servers, local in-memory MongoDB, scripted model. No live model, OAuth provider, or Studio UI.

| Finding | Severity | Fix |
| --- | --- | --- |
| The `pin` example proved nothing: without `visibility_trace`, `pin` is already `[REDACTED]`. | High | Now `date_of_birth`. Run: value in traces without the setting, absent with it. |
| "Keep values out of traces" and "do not appear anywhere in the exported JSON" are false. A `FLOW` run still had the value in `user_message`, extraction, and `llm_call` events. | High | Scoped to tool events. |
| Missing input shows as `tool_precondition_failed` (`FLOW`) or "missing required input" (reasoning), not "missing required parameter". | Medium | Fixed. |
| Auth failures carry `output.code`, not `errorCode`. `httpStatus` is only on 4xx or 5xx returned as data. | Medium | Fixed. |
| "**Search loaded evidence**" is not a label in Studio strings. | Low | Now "the trace search box". |

Security: no new defect. A `visibility_trace: false` parameter is absent from tool events and still sent to the API: **confirmed**. Masking by name (`pin`): **confirmed**.

Doc mismatch: `sessions.mdx` L204 names **Search loaded evidence**; `studio.json` has no such string. Check in Studio.

Not verified: Studio UI, exported JSON, persisted traces, `tool_auth_resolved` in a trace.
