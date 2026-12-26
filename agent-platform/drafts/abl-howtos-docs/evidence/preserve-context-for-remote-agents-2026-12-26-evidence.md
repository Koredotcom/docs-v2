# Evidence: preserve-context-for-remote-agents (2026-12-26)

**Decision:** approved and published 2026-12-26. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Previous: 1.9.2 (cf1f637c7ed). Draft: `reviews/preserve-context-for-remote-agents-2026-12-26-draft.md`.

## Method

Runtime source, `RuntimeExecutor`, scripted model, stubbed A2A client (`routing.createClientForAgent`); the outgoing `sendMessage` payload was captured. No real partner, model, or push callback. Compiler/core from dist dated 2026-12-20; newer source is not reflected. Tests: scratchpad `h/preserve-context-for-remote-agents/`. "run" = executed. "code" = read only.

## Source files inspected

`apps/runtime/src/services/execution/`: `routing-executor.ts` (mode resolver, remote projection, `handleRemoteHandoff`, `continueActiveRemoteHandoff`, `handleAsyncRemoteHandoff`, registry auth, `handleHandoffFailure`, `executeDelegate`), `handoff-history-window.ts`, `resumption-service.ts` (~920-975), `session-agent-registry.ts`, `agent-lookup.ts`, `types.ts`; `runtime-executor.ts` (remote resume ~33745); `packages/a2a/src/application/send-task.ts`; `packages/core/src/parser/agent-based-parser.ts` (remote keys); `packages/compiler/src/platform/ir/compiler.ts`. Repo tests were not audited or run.

## Scenario and variant map (diff against 2026-11-08)

| Scenario or variant | Supported? | Evidence | Article coverage | Change |
| --- | --- | --- | --- | --- |
| `SUPERVISOR` with `GATHER` gate | no | run: published example sends nothing | covered as unsupported | was wrong |
| `AGENT` with `GATHER` gate | yes | run | covered | new example |
| Repeat calls while `WHEN` stays true | yes (default) | run: 1 call per message | covered, guard | missed |
| Guard with `ON_RETURN` `SET` | yes | run | covered | new |
| Guard with `CONTEXT` `set` (also stops failure retries, but sends the flag) | yes | run | scoped out: leaks a value to partner | new |
| `LOCATION`, `ENDPOINT`, `PROTOCOL` | yes | run | covered | |
| Registry endpoint replaces `ENDPOINT`; credentials | yes | run (method call), code | covered | was wrong |
| No `ENDPOINT`, registry-backed | yes | code; without registry fails (run) | scoped out | new |
| History `full` (unset), `last_n`, `last_2`, `none`, `summary_only`, `auto` | yes | run | covered | |
| HTTP 401 gives `remote_exception` | yes | run | covered | |
| Sensitive-field reply redaction in history | partial | run: unfilled reply `[redacted]`, filled value raw | covered | changed |
| Message text: model-written or latest message | yes | run, code | covered | was wrong |
| Context keys incl. `_handoff_summary`, `_handoff_route_*` | yes | run | covered | published said `_` keys are not sent |
| `intent` control key | only when classified | code; absent in run | covered | published expected it always |
| Channel message metadata, session/trace IDs sent | yes | run | covered | new |
| `conversationSummary`, `user`, `gender`, `location` | yes | code | covered | |
| `memory_grants` to remote | yes | code | linked | |
| `RETURN: true` / `false` | yes | run | covered | |
| `input-required` continuation | yes | run: same task, context, no history | covered | missed |
| `MAP`, `SET result.*` from message, status, artifact data | yes | run | covered | |
| Text-only, data-only, empty reply | yes | run | covered | data-only new |
| `ASYNC` without prerequisites | fails | run | covered | |
| `ASYNC` success, `TIMEOUT` default 300 s | yes | code | covered | |
| Async callback: no `returnValues`; failure resumes without `ON_FAILURE` | yes | code | covered | published implied `MAP` works |
| Waiting call limit 30 s; `TIMEOUT` ignored without `ASYNC` | yes | run | covered | missed |
| Unreachable, rejected task, unsafe target | yes | run | covered | |
| `ASYNC_TIMEOUT` | no (text ABL) | code (YAML parser reads `async_timeout`) | covered | |
| Remote `DELEGATE` | no | code (~23416: no IR, `Agent not found`) | covered | |
| Remote fan-out, flow-step and `ON_START` routes | yes | code | out of scope | new |
| Streaming failure skips `ON_FAILURE`, guard stays empty | yes | run | covered | found in review |
| Async submit failure skips `ON_FAILURE` | yes | run (stubbed async infra) | covered | found on recheck |
| Async `failed`/`timeout` resume runs `ON_RETURN` only | yes | run (stubbed resume) | covered | found in review |
| Rule fires on the next message if the model does not call the route | yes | run | covered | found in review |
| `kind: handoff` guardrail: block; redact unchanged; errored check passes | yes | run | covered | found in review |
| Model-supplied `context` values sent | yes | run (forced argument, `INFER: true` field) | covered | found in review |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | runs above | covered | Real partner and model not run |
| Companion resources identified | partner endpoint and registration marked | covered | none |
| Variables have sources | `GATHER`, `MEMORY`, `returnValues` | covered | none |
| Failure behavior verified | unreachable, rejected, unsafe, 30 s, async prerequisite, follow-ups | covered | Failures retry on each message |
| Customer verification path | Verification section | covered | Trace names not checked in Studio UI |
| Production checklist | article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 (Fraud_Intake) | full-document | validateABL + run success, failure, follow-up, streaming, guardrail | pass | none | unchanged |
| Block 2 (`HISTORY: none`) | section-snippet | swapped into block 1, run | pass | none | unchanged |
| Block 3 (data part) | illustrative (JSON) | fed to stub, run | pass | n/a | unchanged |
| Block 4 (`MAP`) | section-snippet | merged into block 1, validate + run | pass | none | unchanged |
| Block 5 (`ASYNC`) | illustrative-fragment | run with stubbed async infra: submit, submit failure, failed and timeout resume | pass | none | kept |

The former opening snippet (no guard) was removed.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass, with limit | Runtime, parser, compiler read and run. Repo tests and examples not re-audited for this refresh. |
| Searched synonyms and neighboring constructs? | pass (first pass missed) | Added handoff guardrails and streaming transport. Also `DELEGATE`, fan-out, flow routes. |
| Identified every authoring style, shorthand, alias, default, fallback? | pass (first pass missed) | Added call modes, late rule firing, `auto` pipeline exception. Variant map. |
| Separated optional helpers from required configuration? | pass | Guard stated as required; `MAP`, `ASYNC`, history options optional. |
| Explained how free-form reasoning guidance is used? | pass | Model-picked route writes the message and can add values. |
| Avoided presenting a preferred pattern as the only one? | pass | `RETURN: false`, async, history options shown. |
| Another supported way not mentioned? | pass, scoped out | Remote fan-out, flow-step and `ON_START` routes exist (code). Article covers one `HANDOFF`. |
| Evidence if asked about all scenarios? | pass | Variant map, runs in `h/preserve-context-for-remote-agents/`, review report. |

Review additions: failure handling differs by mode (documented); examples run for turns after success; raw outgoing payload compared with the "receives" table.

**Coverage verdict:** pass

## Quality scorecard

Initial: independent AI reviewer, first draft (FAIL). Final: independent rescore of the fixed draft (PASS).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 2 | Timing and failure claims corrected by run | 4 |
| Depth of conceptual explanation | 3 | Added call timing and mode table | 4 |
| Readability and usability | 4 | Removed snippet before concept; defined waiting call | 4 |
| Coverage of examples | 2 | Removed unguarded snippet | 4 |
| Search and discovery quality | 4 | Added 401 and generic-error rows | 4 |
| Completeness of workflow and failure modes | 2 | Streaming, async, guardrail failures | 4 |
| Customer/partner self-service readiness | 3 | Verification matches first run; customer-visible failures stated | 4 |
| Scenario comprehensiveness | 3 | Modes, guardrails, model values | 4 |
| Article completeness | 4 | Restored dropped facts | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Fixed claims verified by run | Optional: say the pipeline-route sentence applies to `auto` |
| Senior content writer | ready | Answer first, scannable | None |
| Product manager/customer enablement | ready | Self-service as written | Optional: limit verification step 7 to non-streaming partners |

## Unverified

- Real A2A partner and real model.
- Async with real infrastructure and callback (run with stubs only).
- Project-policy guardrails, `memory_grants` payload, project default history.
- Whether project PII redaction changes stored history or first-call context.
- `auto` pipeline exception and `TIMEOUT` cap (code only).
