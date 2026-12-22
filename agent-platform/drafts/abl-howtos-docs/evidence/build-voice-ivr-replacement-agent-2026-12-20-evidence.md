# Evidence: build-voice-ivr-replacement-agent

**Date:** 2026-12-20
**Topic:** 23.12 - How to build voice IVR replacement agents
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-voice-ivr-replacement-agent-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. Composite pattern. Building blocks link to existing voice HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL`, all files as one project). Test files: `scratchpad/a2312/`. Draft blocks were re-extracted from the draft into `scratchpad/a2312x/` and compared with the validated files (byte-equal after trim, 9 of 9). The five agent files were revalidated from the extracted copies. Snippet harnesses: `a2312/snip/harness.agent.abl`, `harness-ivr.agent.abl`, `harness-desk.agent.abl`.
- Project Tools bindings: `scratchpad/h/pt.mjs` (`parseDslProperties` plus `buildHttpBindingFromProps`).
- IR inspection: `scratchpad/h/ir2.mjs`. Checked `conversation_behavior`, `hooks`, `flow.definitions.*` (`voice_config`, `secure_input`, `on_result`), `coordination.escalation.routing`, enum values of the menu field.
- No live runtime, no voice gateway, no billing API. Runtime behavior is "verified from code" only.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/services/voice/korevg/korevg-caller-context.ts` | `caller_ani` and `dnis` set into session values (`applyKorevgVoiceSessionAliases`). Phone-like check is 7 to 15 digits, normalized to `+digits`. `buildKorevgCallerContext` sets tier from `resolveProviderVerification`. `inboundCallerDefaultCountry` channel config normalizes national numbers. |
| `apps/runtime/src/services/voice/korevg/korevg-router.ts` (9120-9220) | `session.rawCallerId`, `rawFrom`, `calledNumber`, `callDirection`, `channelNumber` written, then aliases applied. Called at session setup and later turns (44498, 46625). |
| `apps/runtime/src/services/identity/provider-verification-policy.ts` | A provider-verified caller is tier 1 (weak) by default. Tier 2 when the connection config holds `providerVerificationStrength: strong` (top level or under `identityVerification`). No caller artifact gives tier 0. |
| `apps/runtime/src/services/voice/korevg/secure-input/secure-input-voice-session-adapter.ts` | The secure facade attaches to KoreVG pipeline sessions only. The realtime (S2S) branch has no secure primitives, so the field stays unset and the executor fails closed. |
| `apps/runtime/src/services/voice/escalation-voice-transfer.ts` | An `ESCALATE` with `routing.voice` calls `call_transfer` through `TransferToolExecutor`. Destination is never authored. `routing.metadata` becomes caller-supplied SIP headers. |
| `apps/runtime/src/services/voice/handoff-metadata-sip-projection.ts` | Metadata becomes `x-custom-data` (JSON aggregate) plus one `x-<key>` header per key. The project's outbound header policy can drop a name (`not_allowed`). The call still transfers. `user-to-user` is not a target. |
| `apps/runtime/src/services/execution/transfer-tool-executor.ts` (70-100, 328-350, 490-505) | Built-in tool names. Voice-only tools: `ivr_menu`, `ivr_digit_input`, `call_transfer`, `deflect_to_chat`, `send_dtmf`. Project setting `includeSummaryInSipHeader` puts a conversation summary on the UUI header. |
| `apps/runtime/src/services/voice/voice-feature-capabilities.ts` (440-520) | Some transports support `call_transfer` only. `transfer_to_agent` needs a desk bridge (Twilio). |
| `packages/agent-transfer/src/tools/ivr-menu.ts`, `ivr-digit-input.ts` | `ivr_menu` input and result contract (`dtmfMappings`, `noInputConfig`, `noMatchConfig`, result `digit`, `matched`, `branch`). |
| `apps/runtime/src/services/execution/transfer-tool-executor.ts` (1375-1470) | `ivr_menu` returns the prepared menu (`{success, data:{payload, voiceResult}}`). `ivr_digit_input` dispatches a pipeline gather and returns `{success:true, data:{digits, digitCount, completionReason}}`, or `{success:false, error:{code}}` with `VOICE_GATHER_<STATUS>`. On realtime it only sets keypad rules. Both are in `VOICE_ONLY_TOOLS`. Built-in names come from `BUILTIN_AGENT_TOOL_NAMES`. |
| `packages/agent-transfer/src/types.ts` (864-940), `tools/ivr-digit-input.ts` | Completion statuses `completed`, `no_input`, `no_match`, `cancelled`, `failed`. `digits` is an opaque vault token whenever a vault exists. |
| `apps/runtime/src/__tests__/channels/korevg-voice-tool-boundary-filler.e2e.test.ts` (170-190), `korevg-localized-ivr-digit-prompt.e2e.test.ts` (138-217) | How an agent declares both tools (signature in `TOOLS:`) and calls them in a flow (`CALL ... WITH` nested objects, `AS`, `ON_RESULT` on `.success` and `.error.code`). The `ivr_menu` test routes the pressed key as the next user message `1`. |
| `packages/agent-transfer/src/tools/transfer-to-agent.ts` (30-60, 300-360, 470-545), `apps/runtime/src/services/execution/transfer-tool-executor.ts` (1090-1215) | `transfer_to_agent` input schema (`provider` required, `skills`, `queueId`, `priority`, `metadata` up to 16 KB, `postAgentAction` `return` or `end`). Adapter looked up by `provider`; `PROVIDER_NOT_FOUND` if absent. Voice success returns `status: waiting`. `VOICE_TRANSFER_UNSUPPORTED` when the transport does not allow the tool. |
| `apps/runtime/src/services/execution/runtime-expression-context.ts` (334-376, 386-396), `flow-step-executor.ts` (10601-10700, 25351-25385) | Flow step `SET` resolves against `{...session.data.values}` (top-level names). Unknown bare tokens keep a legacy literal fallback. |
| `apps/runtime/src/services/voice/korevg/korevg-router.ts` (9160-9220, 10028, 9764) | `syncRuntimeCallerAndCallMetadata` runs at session setup (10028) and on `session:new` data (9764), calling `applyKorevgVoiceSessionAliases`, which writes `caller_ani`, `dnis`, `session_id` into `runtimeSession.data.values`. |
| `apps/runtime/src/__tests__/lifecycle-call-when.test.ts` | `caller_ani` read in `ON_START` `SET`; guarded lookup by caller number. |
| `apps/runtime/src/__tests__/ablp-3293-project-fixtures/fixtures/bankassist/agents/authenticationagent.agent.abl` | Real shape of an ANI lookup, then PIN, with multi-profile handling. Guards against the literal text `"session.rawFrom"` after an unresolved `SET`. |
| `examples/agent-transfer/agents/ivr-transfer.agent.abl` | Compiled by `v.mjs`: 2 errors (`UNDEFINED_TOOL_CALL` for `set_queue`, `transfer_to_agent`), old flow layout. Not copied. |
| `examples/pci-secure-input-demo/secure-payment-agent.abl` | `SECURE_INPUT` shape with `VALIDATE`, `CANCEL`, `ON_TIMEOUT`, `ON_FAIL`. |
| `examples/banknexus/agents/BankNexus_Supervisor.agent.abl` | Supervisor `ON_START` and handoff shape. Chat banking. Not voice. |
| `examples/telco`, `examples/retail` | Read for shape. No voice IVR content. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/voice.mdx`, `flow.mdx` (SECURE_INPUT, RESOLVE_SIP_DESTINATION, DTMF), `tools.mdx` (trusted SIP destinations), `lifecycle-and-hooks.mdx` (`on_no_input_exhausted`, ON_START `WHEN`), `multi-agent-and-supervisor.mdx` (voice transfer settings), `behavior-profiles.mdx` (identity tier) | Allowed cross-check. Code wins. See discrepancies. |
| Existing HowTos `phrase-voice-handoffs`, `define-voice-fallbacks`, `handle-voice-turn-taking`, `read-back-critical-details`, `package-human-escalation-context`, `build-account-servicing-agent` | Style, linking, and overlap check. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Open-ended routing with supervisor `INTENTS` | yes | `ivr-front-door` compiles. IR `routing` and handoffs. | covered |
| Keypad menu as fallback, agent-level `CONVERSATION.listening.dtmf` plus `GATHER` enum plus `HANDOFF WHEN` | yes | `keypad-menu` compiles. IR `listening.dtmf` min 1, max 1. Enum values `['1','2','0']`. | covered |
| Keypad menu as flow with `THEN: HANDOFF` in `ON_RESULT` | no | `DANGLING_STEP_REF` ("HANDOFF X" is not a step). First attempt. | covered (Common mistakes) |
| Built-in `ivr_digit_input` in a flow `CALL` | yes | Declared by signature in `TOOLS:`. Harness `harness-ivr` compiles with 0 warnings. Result shape from the executor. | covered (validated snippet) |
| Built-in `ivr_menu` in a flow `CALL` | yes | Same harness. Executor returns the prepared menu only. No runtime code reads `dtmfMappings[].nextStep` (grep over `apps/runtime/src`, `packages/compiler/src`). The pressed key arrives as the next user message (e2e test). | covered (validated snippet, `ON_INPUT` routing) |
| `ivr_digit_input` in a reasoning agent | yes | `toToolDefinition()` exposes it to the model. Same signature declaration. Not built as an example. | covered in one sentence only (flow is the validated path) |
| `ivr_digit_input` for a secret | no | `digits` is a vault token and the tool is not `SECURE_INPUT`. | covered (warning in the article) |
| Quoted enum `options: ["1","2","0"]` | no (silent trap) | IR `enum_values` keeps quote marks: `["\"1\"", ...]`. | covered (Common mistakes) |
| Silence: reprompt, then hook, then handoff to keypad menu | yes | IR `on_no_input` with `on_exhausted: hook`; `hooks.on_no_input_exhausted.handoff`. Reference text. | covered |
| Silence on realtime voice | yes (limited) | Reference: `hook` acts as `custom` on realtime. | covered (table) |
| Caller identity from ANI (`caller_ani`) | yes | `korevg-caller-context.ts`. Test `lifecycle-call-when.test.ts`. | covered |
| ANI missing or non-phone value | yes | `firstPhoneLikeValue` returns undefined for a SIP username. | covered (`check_number` regex guard) |
| ANI maps to several accounts | gap (tool-side) | Fixture handles it with a Phone ID prompt. ABL has no multi-match construct. | covered as a variation: tool returns `found` only for one match |
| Identity tier from voice caller number | yes | `resolveProviderVerification`: tier 1, or 2 with `providerVerificationStrength: strong`. | covered |
| PIN by `SECURE_INPUT` (dtmf) with delivery `CALL`, `AS`, `RESULT_FIELDS`, `SUCCESS_WHEN` | yes | IR `secure_input.deliver`. `flow.mdx`. | covered |
| PIN retry on wrong PIN | yes (flow counter) | `SUCCESS_WHEN` mismatch takes `ON_FAIL` at once (reference). `pin_failed` counts with equality. | covered |
| `SECURE_INPUT` on realtime voice | no | Adapter comment: realtime has no secure primitives. Fails closed. | covered (pipeline or realtime table) |
| Spoken PIN by `MODE: [dtmf, speech]` | yes | Reference. | out of scope (article uses keypad only; link to `collect-sensitive-pii-fields`) |
| Field `DTMF:` for account number | yes | IR `dtmf` on `account_number`. Warning `GATHER_DTMF_MIN_DIGITS_HOLDS_PAUSE` appeared at `6..10`; fixed to `1..10`. | covered |
| Per-field `ASR:` vocabulary | yes | Reference. | out of scope (link) |
| Voice delivery: SSML with `PLAIN_TEXT` in a flow step | yes | IR `voice_config.ssml`, `plain_text`. | covered |
| Barge-in policy per scope, listening mode | yes | IR `listening.mode: background`, `barge_in: allow`. | covered (link to turn-taking) |
| Transfer by `ESCALATE` + `routing.voice` (`sip`, `refer`) | yes | IR `routing.voice`. `escalation-voice-transfer.ts`. | covered |
| Context to the human on a voice transfer by `routing.metadata` | yes | `handoff-metadata-sip-projection.ts`. IR `routing.metadata`. | covered |
| `context_for_human` on voice | partial | Goes to the task and trace, not the call (existing HowTo). | covered by link; the example uses metadata |
| Transfer by `call_transfer` with pinned `sipTransferId` and `message` | yes | Snippet compiles with 0 warnings. | covered (variation) |
| Dynamic destination, `RESOLVE_SIP_DESTINATION`, `approved_authorities` | yes | Reference `flow.mdx`, `tools.mdx`. | covered as a pointer, not validated |
| Custom voice transfer (`call_transfer_type: custom`) | yes | Reference. Notification only. | covered (table row) |
| `transfer_to_agent` (agent desk) | yes (transport-limited) | `transfer-to-agent.ts`, executor, `voice-feature-capabilities.ts` (KoreVG pipeline supported; Twilio `call_transfer` only). Harness `harness-desk` compiles with 0 warnings. | covered (decision table plus validated snippet) |
| `caller_ani` and `dnis` read in a flow | yes | Runtime write (`korevg-router.ts` 10028, `korevg-caller-context.ts` 270-296) into `session.data.values`. Flow `SET` context is `{...session.data.values}` (`runtime-expression-context.ts` 338). | covered |
| Caller hold | yes | Reference. | out of scope (link to `define-voice-fallbacks`) |
| Conversation summary on UUI header | yes (project setting) | `includeSummaryInSipHeader` in `transfer-tool-executor.ts`. Studio label not verified. | not covered in the article (G5) |
| Outbound campaign calls | gap | Not inspected. | out of scope |

## Negative controls and traps

| Control | Result |
| ------- | ------ |
| First draft of the menu as a flow with `THEN: HANDOFF X` | 3 errors `DANGLING_STEP_REF`. Replaced by a reasoning agent with `HANDOFF` rules. |
| Menu `options: ["1","2","0"]` | IR enum values keep quotes. Unquoted `[1, 2, 0]` gives `['1','2','0']`. |
| Tool param `caller_phone` with no source | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` for every tool called from the flow. Fixed with hidden runtime-sourced params and `context_access`. |
| `match` as a variable name | `RESERVED_VARIABLE_NAME`. Renamed `phone_match`. |
| `caller_ani` read in `WITH` and in `context_access` | 3 `MISSING_VARIABLE_PRODUCER_WARNING` plus `TOOL_CONTEXT_ACCESS_UNDECLARED_MEMORY`. Replaced by one `SET` into declared `caller_number`. |
| Declaring `caller_ani` in `MEMORY` | `W801` (no producer). Not kept: the interaction with the runtime write was not verified. |
| `IF: caller_number IS SET` after `SET: caller_number = caller_ani` | Compiles. Not kept. The bankassist fixture guards against an unresolved `SET` that leaves the literal path text. Used a regex `MATCHES` guard. |
| `digits: 6..10` on the account field | Warning `GATHER_DTMF_MIN_DIGITS_HOLDS_PAUSE`. Fixed to `1..10`. |
| Wrong PIN with only `MAX_ATTEMPTS: 3` | Not kept. Reference: a `SUCCESS_WHEN` mismatch takes `ON_FAIL` at once. Added `pin_failed` counter. |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | `caller_ani` write (`korevg-caller-context.ts`). Tier policy. Secure facade on pipeline only. Voice escalation path. Metadata to SIP headers. Reference for `SECURE_INPUT`, silence hook, DTMF. | covered | No live call (G1). Flow read of `caller_ani` and `dnis` is settled from code: runtime write plus flow `SET` context (see sources). |
| Required companion resources identified | Four HTTP tools, Agent Transfer destination, SIP header policy, `https://billing.example.com`, `https://directory.example.com`, `sip:billing-queue@sbc.example.com` named as project-local assumptions. | covered | None. |
| Referenced variables have sources | "Variable sources" list in the article. `caller_number`, `account_id`, `pin_attempts` are `SET`. `{{secure.pin}}` is scoped to the step. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Silence to keypad menu. Unclear to menu. Lookup failure to account question. Wrong PIN loop. PIN API failure counts as a wrong PIN. Balance failure escalates. Transfer failure per existing HowTo. Realtime limits. | covered | Escalation when no Agent Transfer target exists: reference only. |
| Customer verification path defined | Nine-row test table with trace names (`secure_input_disabled`, `secure_input_stray_finish_key_ignored`, `voice_no_input_route_unsupported`, `voice_call_transfer_failed`). | covered | Trace names come from the reference and existing HowTos. Not rechecked in code except `voice_no_input_route_unsupported` (reference). |
| Production readiness checklist included | Nine items. | covered | None. |

## Example validation

Command: `cd scratchpad/a2312x && node ../h/v.mjs *.agent.abl`. Result for the five agent files together: 0 errors, 1 warning.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `IVR_Front_Door` | full-document | `validateABL` with blocks 2-5. IR check of `conversation_behavior`, `hooks`, handoffs. | pass | none | kept |
| Block 2 `Account_Self_Service` | full-document | same run. IR check of `secure_input`, `voice_config`, `pin_failed`, escalation routing. | pass | `MISSING_VARIABLE_PRODUCER_WARNING` for `caller_ani` in `check_number` `SET` | kept. Justified: the KoreVG runtime writes `caller_ani` into the session values (`applyKorevgVoiceSessionAliases`). The compiler does not know it. Documented under "Variable sources". |
| Block 3 `Service_Info_Agent` | full-document | same run | pass | none | kept |
| Block 4 `Keypad_Menu_Agent` | full-document | same run. IR check of enum values and `listening.dtmf`. | pass | none | kept |
| Block 5 `Live_Transfer_Agent` | full-document | same run. IR check of escalation routing and the terminal. | pass | none | kept |
| Block 6 Project Tools (4 tools) | section-snippet (Project Tools definitions, not an agent file) | `parseDslProperties` + `buildHttpBindingFromProps` (`pt.mjs`) | pass (4 of 4) | none | kept. Not run through `validateABL`, which treats a file as an agent. |
| Block 7 `call_transfer` snippet | section-snippet | Wrapped in `Snippet_Harness` (`a2312/snip/harness.agent.abl`) with the minimal `AGENT`, `GOAL`, `PERSONA`, and the two flow steps | pass | none | kept |

| Block 8 built-in keypad tools snippet | section-snippet | Wrapped in `Snippet_Harness_Ivr` (`harness-ivr.agent.abl`) with `AGENT`, `GOAL`, `PERSONA`, `MEMORY` (`menu_keys`), an `ESCALATE` voice block, and four flow steps. IR check of nested `WITH`, `on_input`. | pass | none (first run had `MISSING_PARAM_DESCRIPTION` and `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION`; fixed with param descriptions and `confirm: never`) | kept |
| Block 9 `transfer_to_agent` snippet | section-snippet | Wrapped in `Snippet_Harness_Desk` (`harness-desk.agent.abl`) | pass | none | kept. `provider: "kore"` and `queueId` are project-local assumptions. |

Count: 9 blocks. 9 pass, 0 fail. 5 full-document, 4 section-snippet, 0 illustrative-fragment.

Not validated: that the four tools, the Agent Transfer provider, and the queue exist in a real project (G6), a live voice call (G1).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 4 | Replaced the `caller_ani` reads with one `SET`. Added tier 1 fact from `resolveProviderVerification`. Added pipeline-only `SECURE_INPUT` from the adapter. Added metadata-to-SIP projection. Marked live behavior as unverified. | 4 |
| Depth of conceptual explanation | 4 | Decision table for five jobs. Pipeline or realtime table. Identity fact table. Transfer table. When to keep the menu. | 5 |
| Readability and usability | 4 | Answer-first opening. Tables for decisions. Each file followed by short bullets. Links instead of re-teaching. | 4 |
| Coverage of examples | 4 | Five full agents, four tools, three snippets (`call_transfer`, built-in keypad tools, `transfer_to_agent`). All validated. | 5 |
| Search and discovery quality | 4 | Title and headings use "voice", "IVR", "keypad", "PIN", "SECURE_INPUT", "caller number", "transfer", "barge-in". Troubleshooting uses error codes and trace names. | 4 |
| Completeness of workflow and failure modes | 4 | Added the wrong-PIN loop after the reference showed a mismatch takes `ON_FAIL` at once. Added silence, unclear, lookup failure, transfer failure, no caller number, realtime. | 4 |
| Customer/partner self-service readiness | 4 | Project-local assumptions named. Nine-row verification. Nine-item checklist. No repo paths. | 4 |
| Scenario comprehensiveness | 4 | Variant map covers 33 rows. All three transfer tools and both keypad tools covered. Realtime and shared-number cases named. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Source table above. |
| Synonyms and neighbors searched? | pass | `ANI`, `caller_ani`, `callerNumber`, `dnis`, `DTMF`, `SECURE_INPUT`, `ivr_menu`, `ivr_digit_input`, `send_dtmf`, `call_transfer`, `transfer_to_agent`, `sipTransferId`, `ESCALATE`, `routing.voice`, `routing.metadata`, `on_no_input_exhausted`, `identityTier`, `providerVerificationStrength`. |
| Every authoring style, alias, default, fallback covered? | pass | `parameters:` alias for `params:` is in the reference only. `default_source` and `source` alias used as in sibling articles. Defaults: `max_retries` 3, `MAX_ATTEMPTS` 3, platform DTMF default (2 s, `#`, 1 to 12). |
| Optional helper sections vs required config separated? | pass | Contract (agent) vs binding (Project Tools). `INTENTS` is routing guidance. `routing.voice` needs `call_transfer_type`. |
| Reasoning-guidance variant explained? | pass | Supervisor `INTENTS` and `HANDOFF` for routing. Reasoning menu agent. The PIN path is a deterministic flow by design. |
| Preferred pattern stated as the only one? | pass | Pipeline vs realtime, ESCALATE vs `call_transfer` vs custom, and the keypad-menu options are named. |
| Could the customer build it another supported way not mentioned? | pass | Yes: spoken PIN, summary on UUI, caller hold. Each is named as out of scope or linked (G5). |
| Exact evidence for "are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | States that ANI is tier 1, not proof. PIN stays out of the model. Pipeline-only limit named. Metadata dropped by header policy is in the checklist. | Run one live call to close G1 before publication. |
| Senior content writer | ready | Answer first. Decision tables. Each file followed by short bullets. Heavy linking to existing voice HowTos. | The article runs about 4,500 words with code, mostly code. Acceptable for a composite pattern. |
| Product manager/customer enablement | ready | Names every project-local assumption. Nine-row test table. Keypad fallback explained. | Add a link to a Studio voice-channel setup page when one exists in the HowTo set. |

## Known gaps

- G1: No live call. Runtime behavior is code-read.
- G5: The `includeSummaryInSipHeader` project setting is not in the article. The Studio label is not verified.
- G6: The four tools, the Agent Transfer provider and queue, and the SIP header allow list are project-local and not created here.
- G7: Behavior with several matching accounts depends on the lookup tool. ABL has no multi-match construct.

Closed in this revision:

- G2 (`caller_ani` read in a flow): settled. `applyKorevgVoiceSessionAliases` writes `caller_ani` and `dnis` into `runtimeSession.data.values` (`korevg-router.ts` 10028 and 9764; `korevg-caller-context.ts` 270-296). Flow step `SET` resolves against `{...session.data.values}` (`runtime-expression-context.ts` 338, `flow-step-executor.ts` 25351-25385). The hedge is removed. The article keeps the E.164 pattern guard because unknown bare names keep a literal fallback (`runtime-expression-context.ts` 389-394).
- G3 (`ivr_menu`, `ivr_digit_input`): settled and validated in Block 8. Removed claim: that the flow can read the entered digits. The executor returns `data.digits`, but `digits` can be a vault token, so the article says to pass it to a tool and not branch on it. Removed claim: that `dtmfMappings[].nextStep` routes the call. No runtime code reads it.
- G4 (`transfer_to_agent`): settled and validated in Block 9. Removed claim: that the gateway reports a terminal transfer outcome in the trace for a desk transfer. Not checked.

## Doc discrepancies

- `examples/agent-transfer/agents/ivr-transfer.agent.abl` does not compile (2 errors, old flow layout). The README presents it as a voice IVR example.
- Reference `voice.mdx` does not document the `caller_ani` and `dnis` session values or the identity tier of a voice caller. It also does not say that `SECURE_INPUT` is pipeline-only. It says only that the step needs a live voice call.
- Reference `multi-agent-and-supervisor.mdx` calls `routing.metadata` an opaque pass-through. Code projects it into SIP headers (`x-custom-data` and `x-<key>`) on a voice transfer, subject to the project's header policy.
- Sibling draft `build-account-servicing-agent` lists voice as identity tier 0. Code gives tier 1 for a KoreVG call with a caller number. Tier 0 applies only when no number arrives.
- Quoted enum `options` (`["1","2","0"]`) keep the quote marks in the allowed values. `gather.mdx` shows only unquoted options and does not warn.
- Sibling `define-voice-fallbacks` says `THEN: ESCALATE` in `ON_ERROR` only marks the session. The batch brief says it escalates fully when the agent has an `ESCALATE:` block. This article uses a flow terminal `THEN: ESCALATE`, which both agree escalates.
- `examples/agent-transfer` and the `agent-transfer` README present `transfer_to_agent` with `set_queue` as an IVR flow; the file compiles with 2 errors here, so the article's `transfer_to_agent` snippet is built from the tool's input schema instead.
- Reference `flow.mdx` shows `ivr_digit_input` in a flow `CALL` but does not list its result shape (`data.digits`, `error.code`) or say `digits` can be a vault token. It does not mention `ivr_menu` routing.
