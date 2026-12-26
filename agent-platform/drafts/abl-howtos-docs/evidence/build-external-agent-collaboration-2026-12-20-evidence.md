# Evidence: build-external-agent-collaboration

**Date:** 2026-12-20
**Topic:** 23.14 - How to build external-agent collaboration workflows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-external-agent-collaboration-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL`, all files as one project). Test files: `scratchpad/a2314/`. Blocks were re-extracted from the final draft into `scratchpad/a2314/x/` and compared with the validated files (byte-equal after trim for blocks 1, 2, 5; block 4 equals `v/fallback.agent.abl`).
- IR probes: `scratchpad/h/ir2.mjs` (`parseAgentBasedABL` + `compileABLtoIR`). Checked `coordination.handoffs[].remote`, `on_return`, `async`, `asyncTimeout`, `on_failure`.
- Condition probe: `evaluateConditionDetailed` from `packages/compiler/dist/index.js` on `partner_screened IS SET AND risk_level != "low"`. Result: `risk_level` missing gives `true`; `"medium"` gives `true`; `"banana"` gives `true`; `"low"` gives `false`.
- No live runtime, no A2A partner, no registry database, no async infrastructure. Runtime behavior is "verified from code" and unit-test reading. Not tested live.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/agent-based-parser.ts` (9400-9440, 9850-9900) | HANDOFF `LOCATION`, `ENDPOINT`, `PROTOCOL`, `ASYNC`, `TIMEOUT` (sets `asyncTimeout`, `parseInt`). No `REMOTE:` block, no `remote.timeout`, no `remote.auth` in text ABL. |
| `packages/core/src/types/agent-based.ts` (2180-2200) | `RemoteAgentConfig` type (`auth`, `timeout` exist in the type only). |
| `packages/compiler/src/platform/ir/compiler.ts` (4690-4725, 5421-5470) | Handoff IR: `remote` only when `location === 'remote'`; `on_failure` `continue`/`escalate`/`respond`. |
| `packages/compiler/src/platform/ir/validate-coordination-config.ts` (85-135) | Endpoint optional when remote ("resolved from External Agent Registry"). `INVALID_REMOTE_AGENT_ENDPOINT` only for a literal non-URL. |
| `packages/shared-kernel/src/types/external-agent.ts` | Auth types `none`, `bearer`, `api_key`, `headers`; protocols `a2a`, `rest`. |
| `packages/database/src/models/external-agent-config.model.ts` | Registry record: `name`, `endpoint`, `protocol`, `authType`, `authProfileId`, `encryptedAuthConfig`, `lastDiscoveredCard`, connection status. Unique on tenant + project + name. |
| `apps/runtime/src/routes/external-agents.ts` (560-760) | Create route: SSRF check, auth profile compatibility, background card fetch and status. |
| `apps/runtime/src/services/external-agents/auth-profile-compatibility.ts` | Incompatible profile types, personal profiles, query-param API keys. |
| `apps/runtime/src/services/execution/agent-lookup.ts` (60-215) | Remote entry synthesized from HANDOFF; empty endpoint allowed for registry-backed route; `remote.timeout` from `remote.timeout` only. |
| `apps/runtime/src/services/execution/routing-executor.ts` (3436-3510, 11496-11830, 12870-13030, 14212-14230, 14665-14725, 18878-18960, 19040-19800, 20490-20800, 31470-31540, 32819-32920) | Registry enrichment (registry wins, headers/auth profile/signing), auth-required vs setup-failed, SSRF preflight, bounded projection, mode resolution, sync path (30 s default, cancel on error), streaming, async suspend and poll fallback, `extractA2AResponseOutput`, `handleHandoffFailure`. |
| `apps/runtime/src/services/execution/reasoning-executor.ts` (35607-35660) | Failed `handoff_to_*` result returns to the model; loop continues (`breakLoop` only on success). |
| `apps/runtime/src/services/execution/resumption-service.ts` (920-1000), `services/runtime-executor.ts` (33655-33760), `services/queues/suspension-timeout-worker.ts` (165-200) | Async resume passes response text only; a timeout resumes as a return with a timeout message. |
| `packages/a2a/src/infrastructure/a2a-trace-propagation.ts` | Outbound `traceparent` and `X-Trace-Id`. |
| `apps/runtime/src/services/hosted-agents/export/hosted-compatibility.ts` (325-345, 410-425) | `BUNDLE_EXTERNAL_AGENT_UNSUPPORTED` (skipped for async remotes in the first check). |
| `apps/studio/src/components/external-agents/RegisterExternalAgentModal.tsx`, `packages/i18n/locales/en/studio.json` (`externalAgents`) | Studio flow: endpoint, card discovery, registry name, protocol, auth, Register, Test Connection. |
| `apps/runtime/src/__tests__/routing/routing-remote-handoff.test.ts` | Timeout (590), bounded projection (615), unsafe endpoint (767), return values merge (875, 1396), `resume_intent` (1245), `input-required` (1295), `ON_FAILURE` on failed state (2411) and dispatch failure (2505), async cases (3253-3755), redaction (1215). |
| `examples/a2a-demo/`, `examples/external-a2a-bridge/` | Sync, streaming, async routes; registry-backed config var; platform callback connection; placeholder local agent for compile-time target validation. |
| `packages/hosted-agent-provider/src/errors.ts` | `BUNDLE_EXTERNAL_AGENT_UNSUPPORTED` code. This package is hosted-agent export, not A2A client code. |
| `docs-v2/agent-platform/abl/reference/multi-agent-and-supervisor.mdx` | Allowed cross-check. Code wins. See discrepancies. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Remote `HANDOFF` with `LOCATION: remote`, `PROTOCOL: a2a`, registry-backed (no `ENDPOINT`) | yes | `agent-lookup.ts` 160-185; validator comment; IR probe shows no endpoint; `validateABL` clean | covered (main example) |
| Remote `HANDOFF` with literal `ENDPOINT` | yes | Parser 9878; `v/endpoint` compile clean | covered (variation) |
| `ENDPOINT: "{{config.KEY}}"` | yes (compile-time) | `external-a2a-bridge` example; `validateABL` without config gives `INVALID_REMOTE_AGENT_ENDPOINT` | covered (one sentence); not harness-validated |
| Registry record overrides route endpoint and adds credentials | yes | `enrichWithRegistryAuth` 11690-11835 | covered |
| Registry auth: bearer, API key, headers, auth profile (header profiles, AWS SigV4) | yes | `enrichWithRegistryAuth`; `createClientForAgent`; compatibility file | covered |
| Route with `ENDPOINT` and no registry record sends no auth | yes | `enrichWithRegistryAuth` returns entry on miss; `createClientForAgent` falls to plain client | covered (rule and mistake) |
| Agent card discovery on registration, Test Connection | yes | Create route background fetch; Studio modal | covered |
| Protocol `rest` in registry | no (accepted, not dispatched) | See closed item 4 | covered |
| Sync dispatch, 30 s timeout | yes | `remoteTimeoutMs = remote.timeout ?? 30_000`; text ABL never sets `remote.timeout` | covered |
| Streaming dispatch (card `streaming` and connected user) | yes | `resolveCurrentA2AHandoffMode` | covered (modes table) |
| Async push (`ASYNC`, `TIMEOUT`, suspend) | yes | `handleAsyncRemoteHandoff` 20490-20700 | covered (variation) |
| Async return values via `MAP`, task state, structured data | no | Closed item 1 | covered (limit stated) |
| Async timeout or failure runs `ON_FAILURE` | no | Closed item 1; `ON_RETURN` runs | covered |
| Result mapping by `ON_RETURN` `MAP`/`SET` from `returnValues` data part (task artifact, status message, or message) | yes | `collectA2AParts`, `mergeStructuredDataPart`; tests 875, 1396 | covered |
| `input-required` multi-turn continuation | yes | Sync path branch; `continueActiveRemoteHandoff`; tests 1295, 1358 | covered (failure table) |
| `ON_FAILURE` `CONTINUE`/`RESPOND`/`ESCALATE` for remote failures | yes | `handleHandoffFailure` | covered |
| Failure to model-guided fallback route | yes (model-dependent) | `reasoning-executor.ts` 35607-35660: failure returned to model, no loop break | covered (variation, labeled non-deterministic) |
| Deterministic fallback route on failure | no | Closed item 5 | covered (RESPOND recommended) |
| Human fallback by full escalation | yes | `escalate-to-human` HowTo; `Internal_Review_Agent` flow terminal with `ESCALATE:` block | covered |
| Context minimization (`PASS`, `SET`, `HISTORY`, `memory_grants`) | yes | Prior article `preserve-context-for-remote-agents`; `buildRemoteHandoffHistory`; test 615 | covered (table, link) |
| Forwarded message text is model-written or last user message | yes | `routing-executor.ts` 19145 | covered (table) |
| Session ID sent as `contextId` | yes | `sdkMessage.contextId: session.id` | covered (table) |
| Output protection on partner reply text | yes | `protectSessionOutputForUser` in sync path; test 1215 | covered (one line) |
| Trace propagation | yes | `a2a-trace-propagation.ts`; `runWithA2ACallerTrace`; events `a2a_mode_resolved`, `a2a_invocation_envelope`, `a2a_call`, `handoff_progress`, `handoff_failure` | covered |
| `DELEGATE` to remote agent | no (compiles, fails at run time) | Compile probe `d/del.agent.abl` clean, no warning; `handleDelegate` requires `targetAgentInfo.ir` | covered (decision table, mistakes) |
| `REMOTE:` nested block with `timeout` and `auth` | no | Probe `d/rem.agent.abl`: `location/endpoint/protocol` read with `HANDOFF_INDENTATION` warnings; no `timeout`/`auth` in IR | not in article body (discrepancy below) |
| Platform agent called back by the external agent (platform A2A channel connection) | yes | `external-a2a-bridge` README and example | covered (one short section) |
| Hosted agent export | yes (blocked) | `hosted-compatibility.ts` | covered (one rule) |
| File parts, platform-to-external | no | Bridge README: outbound path is text-first | out of scope |
| Inbound A2A server (platform as the A2A server for partners) | yes | Bridge README, channel connection | out of scope (separate topic; mentioned for callbacks) |
| Agent card discovery at run time for routing choice | gap | Card read only for async or streaming mode | covered (modes table) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading of routing, resume, registry, mode resolution; unit tests named above; condition probe | covered | Not tested live. Say "verified from code". |
| Required companion resources identified | Partner registered by name, `check_internal_rules` project tool, `fraud_desk` connection and `fraud_intake` queue listed as project-local assumptions | covered | None |
| Referenced variables have sources | `transaction_id` GATHER and PASS; `risk_level` MAP; `partner_screened` SET; `rules` tool output | covered | None |
| Fallback/failure/ambiguity behavior verified | Failure table; `handleHandoffFailure`; async resume and timeout worker; unexpected `risk_level` probe | covered | None. Model-chosen fallback is labeled non-guaranteed. |
| Customer verification path defined | Eight verification steps with trace events | covered | None |
| Production readiness checklist included | Checklist with registry, data list, partner contract, fallback, async, escalation, monitoring | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`vendor-desk.agent.abl`) | full-document | `v.mjs` with block 2, re-extracted from draft | pass | none | kept |
| Block 2 (`internal-review.agent.abl`) | full-document | `v.mjs` with block 1, re-extracted from draft | pass | none | kept |
| Block 3 (partner A2A response, `json`) | illustrative-fragment | `JSON.parse`; shape compared with `makeCompletedTaskWithReturnValues` in the unit tests and `collectA2AParts` | pass | not ABL | kept, labeled in article |
| Block 4 (fallback `HANDOFF` section) | section-snippet | Spliced into block 1 in place of `HANDOFF`; `v.mjs` with block 2 | pass | none | kept |
| Block 5 (async route) | section-snippet | Wrapped in a minimal supervisor with `INTENTS` and `GATHER`; `v.mjs` | pass | none | kept |
| Prose: `ON_FAILURE: ESCALATE` | not fenced | `v/escalate.agent.abl` (block 1 with one line changed) | pass | none | n/a |
| Prose: literal `ENDPOINT` | not fenced | `v/endpoint.agent.abl` with `https://fraud.partner.example.com/a2a` | pass | none | n/a |

Warnings removed during drafting: `W801` for `transaction_id` in `Internal_Review_Agent` (fixed with a `GATHER` field), `W801` for `risk_level` and `partner_screened` in the async harness (fixed by using a minimal wrapper that has no unused memory).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Found that async resume carries no `returnValues` and that registry overrides the route endpoint. Second pass closed five open items with citations, removed the unverified polling claim, and corrected the async push-body and failure behavior. | 5 |
| Depth of conceptual explanation | 4 | Added building-block decision table, what-leaves table, mode table, trust rules. | 5 |
| Readability and usability | 4 | Tables for decisions, modes, failures, auth. Examples follow the explanation. | 4 |
| Coverage of examples | 3 | Added fallback, async, endpoint, escalate variations. Labeled the JSON fragment. | 4 |
| Search and discovery quality | 4 | Title and headings use "external agent", "A2A", "registry", "partner". | 4 |
| Completeness of workflow and failure modes | 3 | Added failure table (timeout, auth, input-required, async, empty reply) and verification steps for each. | 4 |
| Customer/partner self-service readiness | 4 | Assumptions listed. Studio steps added. No source paths. | 4 |
| Scenario comprehensiveness | 3 | Covered every `yes` row; stated `rest`, async-MAP, REMOTE block limits. | 4 |
| Article completeness | 4 | All template sections present (concept, example, how it works, variations, verification, readiness, mistakes, troubleshooting, related). | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, types, compiler, runtime, tests, and examples? | pass | Source table. Parser 9400-9900, compiler 4690-4725, runtime routing, resume, registry; unit tests; two examples. |
| Did I search synonyms and neighbors (`HANDOFF`, `DELEGATE`, `REMOTE`, `external agent`, `registry`, `A2A`, `ASYNC`)? | pass | Found the registry, the nested `REMOTE` probe, `DELEGATE` remote failure, hosted export, platform callback connection. |
| Did I identify every authoring style, shorthand, alias, default, fallback? | pass | Registry-backed, literal endpoint, config var; `TIMEOUT` alias trap (`ASYNC_TIMEOUT` ignored); defaults 30 s sync, 300 s async. |
| Did I separate optional helpers from required configuration? | pass | `ENDPOINT` optional; `ON_FAILURE`, `HISTORY`, `ASYNC` optional; registry record required for auth. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | Quoted `WHEN` fallback is model-guided and labeled non-deterministic. |
| Did I avoid making the preferred pattern the only pattern? | pass | Variations: endpoint in ABL, async, escalate, model-guided fallback. |
| Could a customer build this another supported way I omit? | pass | Tool, workflow tool, local agent shown in decision table. Inbound A2A channel and file parts are scoped out. |
| What evidence answers "are you not considering all scenarios?" | pass | Scenario map with 30 rows, each tied to code or a probe. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Registry precedence, no-auth trap, mode table, async-MAP limit, allow-list check, escalation distinction. Compiles clean. | None. Second pass closed the timeout, async, registry, REST, and fallback items from code. |
| Senior content writer | ready | Answer-first intro, tables, short steps. Examples follow concepts. No source paths. | Article is long for a composite pattern. Keep. |
| Product manager/customer enablement | ready | Decision table, Studio registration steps, data-sharing list, production checklist, eight-step verification. | None. |

## Closed review items (from code)

| Item | Result | Citations |
| ---- | ------ | --------- |
| 1. Async push path | Closed. Dispatch: `routing-executor.ts` `handleAsyncRemoteHandoff` (20490-20840) creates suspension, callback id and HMAC secret, sends non-blocking `message/send` with push URL and token. Receiver: `packages/a2a/src/infrastructure/a2a-callback-handler.ts` (215-232) and `routes/callbacks.ts` (240-262) verify the callback, then enqueue `payload = req.body?.params \|\| req.body` unchanged. Worker: `queues/resumption-worker.ts` (88-110) calls `ResumptionService.resume`. Completion: `resumption-service.ts` `resumeRemoteHandoff` (920-1000) builds text from top-level `payload.response` (string), else `payload.message` (string, or object as `JSON.stringify`), else `Remote handoff timed out.` / `Remote handoff failed.` only for a string `payload.status`, else `Remote agent completed`. It never reads `status.state`, `status.message`, `artifacts`, or `returnValues`. `runtime-executor.ts` (33655-33760) calls `dispatchHandoffOnReturnBehavior` without `returnValues` or `childThreadIndex`, so `ON_RETURN` `MAP` has nothing to copy; `SET` runs. Test `ablp-7747-async-remote-return-characterization.test.ts` records the three generic strings. Example partner `examples/a2a-demo/remote-risk-agent/server.ts` (170-200) pushes `params.message` as an object, which the runtime shows as JSON text. Timeout: `queues/suspension-timeout-worker.ts` (173-195) resumes with `status: timeout` and `Remote handoff timed out after <ms>`; the same return path runs `ON_RETURN` with trace source `remote_handoff_timeout`. No `handleHandoffFailure` call exists in the resume path (grep of `resumption-service.ts`, `runtime-executor.ts`). Submit failure after the mode check returns `{success:false, code remote_async}` without `handleHandoffFailure` (`routing-executor.ts` 20833-20838). Mode failure (no async infrastructure or no `pushNotifications`) does call `handleHandoffFailure` (19285-19310). Article states all of this as verified behavior. |
| 2. Sync timeout | Closed. `routing-executor.ts` 19201: `agentInfo.remote?.timeout ?? 30_000` (continuation: 19899). `remote.timeout` is set only from a compiled `remote.timeout` (`agent-lookup.ts` 186, `session-agent-registry.ts` 113). The text parser never sets it (9421-9431, 9874-9884). The registry model has no timeout field (`external-agent-config.model.ts`). No env or project config is read (grep of `remoteTimeoutMs`, env registry). Article: fixed, not configurable from ABL, registry, or project settings. |
| 3. Registry precedence | Closed. `routing-executor.ts` `enrichWithRegistryAuth` (11686-11835): skips only when the entry already has inline `auth.value`, `headers`, or `signing`; the text parser never produces those. On a hit it returns `endpoint`, `protocol`, and `auth` from the registry record, replacing the route values. On a miss (or no tenant, project, or lookup hook) it returns the entry unchanged. `createClientForAgent` (18886-18915) falls back to the plain unauthenticated client. |
| 4. `rest` protocol | Closed. Search of `routing-executor.ts`, `agent-lookup.ts`, `session-agent-registry.ts`, `packages/a2a/src`, `packages/hosted-agent-provider/src`, compiler: no branch on `protocol === 'rest'` in any dispatch path. Handoff hard-codes `protocol: 'a2a'` (9402, 19135, 19443, 19957) and uses `sendTask`. Delegate never dispatches remote (needs local IR). Article: REST is listed by the registry but not dispatched; do not select it. |
| 5. Fallback after `ON_FAILURE: CONTINUE` | Closed. `validate-coordination-config.ts` 167-178 allows only `continue`, `escalate`, `respond`. Model tool-call route: `reasoning-executor.ts` 35607-35660 puts the failure result (`success:false`, `error`, `failure` code) in the tool result and leaves `breakLoop` false, so the model may call another route. Deterministic or pipeline route: `reasoning-executor.ts` 1405-1440 returns `buildFailedHandoffExecutionResult` and ends the turn; no second route runs. No ABL setting routes a failure to another agent. Deterministic alternatives: `RESPOND` (fixed message, next turn retries because `WHEN` still holds) and `ESCALATE` (marks only; confirmed in `handleHandoffFailure` 32910-32913). The article makes `RESPOND` the recommended design and labels the model-chosen fallback as optional. |

## Removed or changed in the article

- Removed: "polls the task every 30 seconds". Only an optional `registerPollFallback` interface exists (`types.ts` 4293); no implementation was found.
- Removed: "Only `a2a` is verified" hedge. Replaced with the verified statement above.
- Changed: async limits are now stated as verified, and the push-body shape, task-state blindness, and submit-failure behavior were added.
- No "confirm on a live runtime" hedge remains. General statement: nothing was run live; behavior is read from code and unit tests.

## Known gaps

- G1: No live run. All runtime behavior is read from code and unit tests.
- G2: Behavior of two routes to the same target agent was not verified. The article says "use one route per target" without a reason.
- G3: `{{config.KEY}}` endpoint resolution is compile-time per the bridge example. Not harness-validated.
- G4: Whether a structured (non-text) ABL document can set `remote.timeout` was not found. The article claims only that text ABL, the registry, and settings cannot.

## Doc discrepancies (code vs reference)

- Reference `multi-agent-and-supervisor.mdx` (Remote agent support) says `DELEGATE` supports remote agents with a `REMOTE` block. Code compiles it without a warning, but the runtime fails with `Agent not found` because remote entries come only from HANDOFF and a delegate needs a local IR.
- The reference lists `timeout` and `auth` (`type`, `header`) in the remote block. The text parser reads only `location`, `endpoint`, `protocol`. A nested `REMOTE:` block parses with `HANDOFF_INDENTATION` warnings and drops `timeout` and `auth`. A sync remote call uses 30 s. Credentials come only from the registry.
- The reference says `endpoint` is the remote URL. When a registry record with the same name exists, the registry endpoint and credentials replace it.
- The reference says async handoffs notify the caller when the remote finishes. It does not state that `ON_RETURN` `MAP` gets no values in async push mode, or that a timeout or failure runs `ON_RETURN`.

## Absolute URLs added

- `https://fraud.partner.example.com/a2a` (placeholder partner endpoint, in the "Declare the endpoint in ABL" variation).

## Addendum 2026-12-26: fixes published after approval

Scripted-model runtime harness. No independent review or rescore of these edits.

`SUPERVISOR` + `ROLE: router` never called the partner. Now `AGENT`, no role, `ON_RETURN` `continue`. Retest: low risk completes; high risk reaches Internal_Review_Agent in the same turn. Partner was a local stand-in: the remote A2A call was not run. The async and failure variations were not rerun.
