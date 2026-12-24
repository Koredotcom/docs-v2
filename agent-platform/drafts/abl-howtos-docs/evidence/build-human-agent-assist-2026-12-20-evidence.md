# Evidence: build-human-agent-assist

**Date:** 2026-12-20
**Topic:** 23.13 - How to build human-agent assist experiences
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-human-agent-assist-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL`, all files as one project). Test files: `scratchpad/a2313/`. Draft blocks were re-extracted from the final draft into `scratchpad/a2313/art/` (`b1`-`b8`) and revalidated. Validated text equals article text. The JSON block was diffed against `scratchpad/a2313/req.json`.
- IR probe: `scratchpad/a2313/probe.mjs` (`parseAgentBasedABL` + `compileABLtoIR`). Checked handoff `expect_return`, `hand_back`, `on_return`, `enabled_when`, and tool `effect`.
- Request body check: `scratchpad/a2313/zt.mjs` copies the `v1ExecuteBodySchema` zod schema (strict) and parses the JSON block. Result: schema OK.
- No live runtime session, no Agent Assist product, no case system, no human-agent platform. Runtime behavior rests on code reading. Say "verified from code", not "tested live".

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/routes/agent-assist.ts` | Four endpoints (`runs/execute`, `sessions`, `sessions/terminate`, `test`). `resolveAndAuthorize` (401 `API_KEY_REQUIRED`, 404 `APP_NOT_FOUND` for paused, missing, or cross-tenant). Execute: stream, async push, `isAsync` without `callbackUrl` falls to sync, `extractTextInput` joins `text` blocks only, 400 `INVALID_INPUT`, 400 `INVALID_CALLBACK_URL`. |
| `apps/runtime/src/routes/agent-assist.schemas.ts` | Strict request schema. `text` up to 16,000 chars. `object` and `tool_input` accepted. `invoke`, `attachments`, `additionalArgs`, `metrics` accepted, not used. |
| `apps/runtime/src/services/agent-assist/constants.ts` | 50-entry history cap, credential key list, server-owned keys, `agent_suggestions` source tag, SSE heartbeat 15 s. |
| `apps/runtime/src/services/agent-assist/metadata-normalizer.ts` | `aa_uamsgs` bounded and aliased as `history`. `allQueryParams.customdata` decoded into `customData`. Credential keys stripped, also inside `allQueryParams`. |
| `apps/runtime/src/services/agent-assist/execution-bridge.ts` | `materializeAgentAssistSession` (deterministic session ID, `callerContext` tier 0, `_agentAssist` tag, hosted-agent refusal). `executeTurn` (ON_START deferred for side effects, `executeMessage`, transcript persistence on channel `agent-assist-v1`). |
| `apps/runtime/src/services/agent-assist/envelope-builder.ts`, `types.ts` | Response envelope has `output[].content`, `sessionInfo`, `metadata`, `events`. No escalation or transfer field. |
| `apps/runtime/src/services/agent-assist/activity-events.ts` | `debug.enable` returns activity events, cap 100. |
| `apps/runtime/src/services/agent-assist/welcome-resolver.ts` | Welcome comes from the entry agent `ON_START`, delivered by `POST /sessions`. |
| `apps/runtime/src/services/agent-assist/kore-agent-assist-connection-resolver.ts` | Connection type `kore_agent_assist`. Status `active` or `inactive`; `inactive` becomes a 404. |
| `apps/studio/src/components/deployments/channels/channel-registry.tsx`, `KoreAgentAssistSetupGuide.tsx` | Setup steps: create connection, copy Domain URL, Environment, App ID, API Key (shown once), paste into Kore Agent AI product, Pause or Resume. Testing tab simulator. |
| `apps/runtime/src/services/session-metadata.ts` | `updateSessionMetadata` merges per turn (shallow, size-checked) and syncs all threads. |
| `apps/runtime/src/services/execution/prompt-builder.ts` (~3737, ~3999) | Keys that start with `_` are left out of the model context. |
| `apps/runtime/src/__tests__/integration/ablp-4965-stream-persistence-parity.integration.test.ts` | `RESPOND: "MARKER[{{_metadata.marker}}]"` interpolates `_metadata` keys. |
| `apps/runtime/src/services/agent-transfer/transfer-suppression.ts` | Only `genesys` (opted in) and Amazon Connect suppress transfer. Agent Assist sessions are not exempt. |
| `apps/runtime/src/services/agent-transfer/agent-event-job-types.ts`, `packages/agent-transfer/src/adapters/kore/event-handler.ts` | `proactive_agentassist` maps to `agent:assist_suggestion`, queued as `agent_assist_suggestion`. No consumer found in the message bridge. |
| `apps/runtime/src/services/agent-transfer/handoff-context-assembly.ts`, `packages/agent-transfer/src/handoff-context/` | Desk packet assembly (`routing.metadata`, `user_info`). Covered by published HowTo `package-human-escalation-context`. |
| `packages/agent-transfer/src/config/schema.ts`, `adapters/genesys/open-messaging-handoff.ts` | `transcriptPolicy` (`summary_and_recent_turns`, `full_recent_window`) and `postAgentBehavior` exist for the Genesys Open Messaging handoff only. Provider-specific. Not documented in the article. |
| `packages/agent-transfer/src/tools/*`, `apps/runtime/src/services/execution/transfer-tool-executor.ts` | Built-in tools `transfer_to_agent`, `check_hours`, `check_availability`, `set_queue`, `call_transfer`. Tool-driven transfer. Out of scope (see variant map). |
| `packages/compiler/src/platform/ir/validate-tool-param-sources.ts`, `validate-cross-agent.ts` | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` and `ENABLED_WHEN` stable roots (`_metadata`, `config`, `env`, `caller`, `session`, `user`). |
| `examples/agent-transfer/`, `examples/device-care-support/`, `examples/retail/` | `agent-transfer` uses the legacy `dsl_format` with untyped `params:` and `transfer_to_agent` as a declared tool. Used as a source of ideas only. Not copied. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/multi-agent-and-supervisor.mdx` (HAND_BACK, `EXPECT_RETURN`, `ENABLED_WHEN`), `tools.mdx` (`effect`, `side_effects`) | Allowed cross-check. Code wins. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Project as backend of Kore Agent Assist (V1 facade) | yes | `agent-assist.ts`; `KoreAgentAssistSetupGuide.tsx` | covered |
| Dedicated ABL assist mode (construct, `ASSIST`, copilot flag) | no | Search of `core/src`, `compiler/src`, `runtime/src` for `copilot`, `agent assist`, `suggested reply`. Only the facade and channel type exist. No parser or IR field. | covered (stated in the opening) |
| Synchronous request and response | yes | `agent-assist.ts` sync path | covered |
| SSE stream (`stream.enable`) | yes | Stream path; `streamMode` read only by the debug recorder | covered (variation; `streamMode` note) |
| Async push with `callbackUrl` | yes | Async path, 202 `processing` envelope, `validateCallbackUrl`, callback worker | covered (variation) |
| `isAsync` without `callbackUrl` | yes | Falls through to sync (code comment and path) | covered |
| Create or fetch session with welcome (`POST /sessions`) | yes | Route; `welcome-resolver.ts` | covered |
| Terminate session | yes | Route | covered |
| Connection test (`POST /test`) | yes | Route registry | not covered in detail (Studio Testing tab covers verification) |
| Transcript as request text | yes | `extractTextInput`; 16,000 chars per block | covered |
| Transcript as `metadata.aa_uamsgs` | yes | `metadata-normalizer.ts` | covered (table). Model cannot read it (closed, G1). |
| `allQueryParams.customdata` decoded to `customData` | yes | `decodeCustomData` | covered |
| `_metadata` read in `RESPOND`, nested path | yes | Resolver `interpolateMessage` + `getNestedValue` (`packages/compiler/src/platform/constructs/evaluator.ts`) walks any depth. Harness `scratchpad/a2313/interp.mjs` on `{_metadata:{customData:{case_id,desk}}}` returned `Assisting on case C-1001 for the billing desk.`; missing keys return empty text. Flow RESPOND uses session values as context (parity integration test, flat key). | covered (variation) |
| `_metadata` read in `ENABLED_WHEN` | yes | `multi-agent-and-supervisor.mdx`; IR shows `enabled_when` | covered (variation) |
| `_metadata` visible to the model automatically | no | `prompt-builder.ts` (~3737 broad-context loop and ~3999 Current Context loop) skip keys that start with `_`. `_metadata` is also in the reserved personalization root keys. | covered (verified behavior) |
| `_metadata` readable by tool parameters | not verified | Param sources are `context.<key>` (listed in `context_access.read`), runtime, system, config, auth, expr (`validate-tool-param-sources.ts`). No `_metadata` source found. `message_metadata` alias is filled only from the `messageMetadata` option, which the facade does not pass. | removed from article; article says it does not rely on it |
| `_metadata` in GOAL, PERSONA, INSTRUCTIONS template for the reasoning path | not verified | `collectAuthoredPromptReferences` collects authored references and reads `session.data.values`, but later redaction and model-hidden filters were not fully traced. | removed from article; article says it does not rely on it |
| Case brief from a tool, deterministic | yes | `Case_Brief_Agent`; compile; IR `effect: read_only` | covered |
| Reply draft by model, human sends | yes | `Reply_Draft_Agent`; IR `hand_back: when_finished` | covered |
| Knowledge lookup | yes | `Policy_Lookup_Agent`; existing HowTo | covered |
| Transcript summary by model | yes (pattern) | Same agent type as the drafter. No dedicated example. | covered in a short variation, not built |
| Next-action suggestions | yes (pattern) | `next_step` field of the case record in the brief | covered |
| Return to the supervisor after each specialist | yes | Reference `EXPECT_RETURN`, `HAND_BACK`; IR `ret: true` | covered |
| Write action with human confirmation in assist | gap | Tool `confirm` gate exists on the reasoning path. Delivery of the prompt through the facade not traced. | not covered; article keeps tools read-only |
| `ESCALATE` from an assist agent | no (not advised) | Envelope has no transfer field. `transfer-suppression.ts` does not exempt `api` sessions. | covered (stated) |
| Front-line escalation with packet | yes | Existing HowTo. `Support_Front_Agent` compiles clean. | covered |
| Packet: reason, priority, history, `routing.metadata`, contact card | yes | `handoff-context-assembly.ts`; published HowTo | covered (table, link) |
| Control returns after the person: `post_agent: return` or `end` | yes | Published HowTo `resume-after-child-or-human-agent` | covered (table, link) |
| `on_human_complete` pause and resolve | yes | Published HowTo | link only |
| Genesys Open Messaging `transcriptPolicy` | yes (provider-specific) | `config/schema.ts` | out of scope: provider setting, not ABL |
| Desk-side suggestion event (`proactive_agentassist`) | gap | Event mapped and queued. No consumer in the message bridge found. | not covered (G4) |
| Built-in `check_availability` and `transfer_to_agent` tools | yes | `transfer-tool-executor.ts` | out of scope: tool-driven transfer, not `ESCALATE` |
| Hosted-agent environment | no | `refuseHostedAgentAssist` returns 422 | covered (How it works, troubleshooting) |
| Identity tier for assist callers | yes (tier 0) | `materializeAgentAssistSession` `callerContext` | covered |
| Attachments from the human agent | no | `attachments` accepted and ignored | covered ("Accepted and ignored" row covers object blocks; attachments not named) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Nested `_metadata` interpolation (resolver harness). Facade routes, session reuse, ON_START deferral, metadata merge, prompt exclusion of `_` keys (code). `ENABLED_WHEN` and `HAND_BACK` (reference plus IR). | covered | No live run (G3, general). Duplicate reply after a specialist returns is not observed (G5). |
| Required companion resources identified | Tools `get_case`, `search_policies`; connection `support_desk`, queue `case_followup`, skill `support`; Kore Agent Assist connection and Agent AI product. All named as project-local. | covered | None. |
| Referenced variables have sources | `case_id` and `query` from `GATHER`. `rec` and `kb` from `CALL ... AS`. `_metadata.customData.*` from request metadata. `case_id` and `issue_summary` in the front agent from `GATHER`. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Case read failure, no KB result, search failure (flow branches). Missing metadata prints empty text (resolver harness). Missing pasted message (`when_finished`). API errors table. | covered | None. |
| Customer verification path defined | Eight-step Verification: Studio Testing tab, sample requests, `debug.enable`, trace events, desk task check. | covered | Trace event names follow published HowTos (`handoff`, `handoff_completed`, `escalation`). |
| Production readiness checklist included | Nine items. | covered | None. |

## Example validation

Command: `cd scratchpad/a2313/art && node ../../h/v.mjs b1.agent.abl b2.agent.abl b3.agent.abl b4.agent.abl b6.agent.abl b8.agent.abl`. Result: 0 errors, 0 warnings.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Assist_Supervisor` | full-document | `validateABL` with blocks 2-4, 6, 8; IR probe of handoffs | pass | none | kept |
| Block 2 `Case_Brief_Agent` | full-document | same run; IR probe of tool `effect` | pass | none | kept |
| Block 3 `Reply_Draft_Agent` | full-document | same run; IR probe (no tools) | pass | none | kept |
| Block 4 `Policy_Lookup_Agent` | full-document | same run | pass | First draft: `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` (field was `question`). Fixed by naming the `GATHER` field `query`. | kept after fix |
| Block 5 execute request (JSON) | illustrative-fragment (JSON, not ABL) | `zt.mjs` strict zod parse of the facade request schema; diff against validated file | pass | none | kept. Sample values labeled in the article. |
| Block 6 `Support_Front_Agent` | full-document | `validateABL` alone and with others | pass | First draft: `UNUSED_REQUIRED_GATHER_FIELD` x2 (nothing read the fields). Fixed with a read-back `RESPOND` in `pass_to_person`. | kept after fix |
| Block 7 route with `ENABLED_WHEN` | section-snippet | Swapped into `Assist_Supervisor` as the second route (`b7h.agent.abl`); full project validated; IR shows `enabled_when` | pass | none | kept |
| Block 8 `Assist_Banner_Agent` | full-document | `validateABL`; separate project file | pass | none | kept. Nested `customData` resolution proven by `interp.mjs` (G2 closed). |

Count: 8 blocks. 8 pass, 0 fail. 6 full-document (blocks 1, 2, 3, 4, 6, 8), 1 section-snippet (block 7), 1 illustrative-fragment (block 5, JSON). Warnings in the final run: 0.

Not validated: the project tools `get_case` and `search_policies` bind to real systems (stated as project-local). A live Agent Assist request was not sent.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | First pass assumed the model could read `_metadata.history`. Code shows `_`-prefixed keys stay out of the model context. Draft says so. Nested interpolation proven by harness. Unproven `_metadata` uses (tool params, GOAL text) removed from claims. | 5 |
| Depth of conceptual explanation | 4 | Opening states there is no assist mode. Table of what the platform supports. Request mapping table. Two directions separated. | 5 |
| Readability and usability | 4 | Answer first. Tables for decisions, mapping, modes. Each file followed by a short note. | 4 |
| Coverage of examples | 4 | Four assist agents, a front-line agent, route gating, banner, JSON request. All validated. | 4 |
| Search and discovery quality | 4 | Title and headings use "human agent", "assist", "Kore Agent Assist", "escalate", "return". Troubleshooting uses HTTP codes and error codes. | 4 |
| Completeness of workflow and failure modes | 4 | Case read failure, no KB result, search failure, missing pasted message, paused connection, hosted refusal, long input. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Project-local assumptions named. Verification uses Studio Testing tab and `debug.enable`. | 4 |
| Scenario comprehensiveness | 4 | Covers sync, stream, push, metadata, transcript, route gating, escalation packet, return. Gaps G3-G6 remain; G1, G2 closed. Provider transcript policy and built-in transfer tools scoped out. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Source table. Parser and IR checked through compile and the IR probe. Example folders inspected. |
| Synonyms and neighbors searched? | pass | `agent assist`, `agentassist`, `copilot`, `suggested reply`, `agent_suggestions`, `assist_suggestion`, `proactive_agentassist`, `kore_agent_assist`, `transfer_to_agent`, `check_availability`, `post_agent`, `on_human_complete`, `conversationSummaryForAgentTransfer`, `transcriptPolicy`. |
| Every authoring style, alias, default, fallback covered? | pass | `isAsync` fallback, `stream` precedence, `customData` precedence, `RETURN` alias (not used), `HAND_BACK` default `after_reply`. |
| Optional helper sections vs required config separated? | pass | Contract in agent file, binding in project tools. `HAND_BACK` and `ENABLED_WHEN` shown as optional. |
| Reasoning-guidance variant explained? | pass | The drafter is a reasoning agent. Brief and policy are flows. The choice is stated. |
| Preferred pattern stated as the only one? | pass | The article says ABL has no assist mode and lists the transcript and metadata options. |
| Could the customer build it another supported way not mentioned? | pass | A single reasoning agent with tools instead of a supervisor works. Not shown, because routing by intent is the larger pattern and links to `choose-single-agent-or-specialists`. Built-in transfer tools and Genesys transcript policy are scoped out and named in evidence. |
| Exact evidence for "are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Admits there is no assist mode. Shows, from code, that `_metadata` is not model-visible. Nested interpolation proven. Keeps tools read-only. Keeps `ESCALATE` out of assist agents. | Live run (G3) only. |
| Senior content writer | ready | Answer first. Support table in the first screen. Short rows. Files followed by short notes. | Article is long (about 3,700 words with code). Acceptable for a composite pattern. |
| Product manager/customer enablement | ready | Setup steps match Studio. Names every project-local assumption. Eight-step verification. Go-live checklist. | Add a link to a Knowledge Base article when one exists. |

## Known gaps and decisions for the reviewer

- **G1. Closed.** The model cannot read `_metadata.history` or `aa_uamsgs`. Verified from code: `prompt-builder.ts` skips `_`-prefixed keys in both context loops. The article tells readers to send the transcript as request text. Whether authored `GOAL` text can interpolate `_metadata` was not settled, so the article makes no claim about it. Tool parameters have no `_metadata` source (see variant map).
- **G2. Closed.** Nested `{{_metadata.customData.x}}` resolves in a flow `RESPOND`. Proof: `interpolateMessage` harness run, and `getNestedValue` source. Missing keys give empty text. Scope: session values (`_metadata` root).
- **G3.** No live run. All runtime behavior rests on code reading, the reference, and IR probes.
- **G4.** The `proactive_agentassist` desk event maps to `agent:assist_suggestion` and is queued, but no consumer was found. The article does not mention it. A person-side suggestion feature may be unfinished.
- **G5.** After a specialist returns with `ON_RETURN: continue`, whether the supervisor adds a second reply was not observed. The Verification section tells the reader to check the trace.
- **G6.** Write actions with a human confirmation prompt through the facade were not traced. The article keeps assist tools read-only.
- **Product name. Closed.** Studio (`packages/i18n/locales/en/studio.json`, `channel-registry.tsx`) names the connection "Kore Agent Assist" (card, "Kore Agent Assist Connection Created") and the external product "Kore Agent AI" ("Copy these values into your Kore Agent AI product configuration"). The article uses both as Studio does. Studio also says the App ID is the project ID for new connections.
- Decision: the draft has no YAML frontmatter, like the other drafts. Add title and description when publishing. Fences stay `abl`.

## Code vs reference discrepancies (doc bugs)

1. The ABL reference has no page for the Kore Agent Assist connection, the `_metadata` keys it fills (`customData`, `aa_uamsgs`, `history`, `_agentAssist`), or the source tag `agent_suggestions`. The `ENABLED_WHEN` section names `_metadata` but not where it comes from.
2. `examples/agent-transfer` uses the legacy `dsl_format` with untyped `params:` and a declared `transfer_to_agent` tool. It does not show `ESCALATE`. It is not a model for current agents.
3. The facade schema accepts `stream.streamMode` (`tokens`, `messages`) and a type comment says only `tokens` is implemented. The handler never reads the value. Either remove the claim from the code comment or implement the switch.
4. `HANDOFF` examples in published HowTos use both `RETURN:` and `EXPECT_RETURN:`. The reference names `EXPECT_RETURN` as primary. This draft uses `EXPECT_RETURN`.
