# Evidence: use-ssml-and-voice-settings

**Date:** 2026-11-29
**Topic:** 17.2 - How to use SSML and voice-specific response settings
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/use-ssml-and-voice-settings-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: shared `validateABL` harness (`scratchpad/h/v.mjs`). Files in `scratchpad/agentA/val/`, extracted from the draft by script.
- IR: `scratchpad/agentA/ir.mjs`, `ir3.mjs` (parse plus `compileABLtoIR`).
- Runtime functions executed for real: `channel-adapter.ts` bundle (`probe-adapter.mjs`).
- No live call and no KoreVG gateway. Provider-specific audio results (Azure plays SSML) rest on code and on the unit tests named below.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/services/channel/channel-adapter.ts` | `hasRenderableSsml` (`/^\s*<speak[\s>/]/`), `SSMLVoiceAdapter`, `PlainTextVoiceAdapter`, `RealtimeVoiceAdapter`, registry keys. |
| `apps/runtime/src/services/channel/constants.ts` (58-60) | `resolveSsmlCapableEngineKey`: `microsoft` returns `azure_speech`. All other vendors return `undefined`. |
| `apps/runtime/src/services/voice/korevg/ssml-delivery-policy.ts` | `isAzureWireVendor`, `ssmlRequiresBufferedDelivery`, interim SSML handling, playback watchdog. |
| `apps/runtime/src/services/voice/korevg/ssml-delivery-plan.ts` | Ordered plan: SSML segment on SSML-capable engine, else plain. Never dropped. |
| `apps/runtime/src/services/voice/korevg/korevg-session.ts` (10767, 17841-18040, 19099-19144, 35709, 37234) | `getSupportedTurnTtsProviders`, `resolveVoiceConfigTtsOverride`, `applyCurrentTurnTtsOverride`, `voice_config_resolved` trace event. |
| `apps/runtime/src/services/voice/voice-config-normalization.ts` | `resolveTurnTtsOverride`, `supportsRuntimeTtsSpeed`, `supportsRuntimeTtsTemperature`, `mergeRuntimeTtsOptions`, buffered delivery rule. |
| `apps/runtime/src/services/voice/voice-config-resolver.ts` | Call-level merge: profile over `EXECUTION.voice`. `pace` is not read here. |
| `apps/runtime/src/services/voice/korevg/korevg-router.ts` (6648-6680, 8493-8525, 7040-7120) | IR voice params applied at connect. "IR voice config > connection config > URL params". Credential gate. |
| `packages/config/src/constants/voice-providers.ts` (916-935, 1480-1495, 1751) | `microsoft` and legacy `azure` have `wireVendor: 'microsoft'`. Provider labels. |
| `apps/runtime/src/services/execution/value-resolution.ts` (422-480) | `interpolateVoiceConfig`: only `ssml` is XML-escaped. `speed` and `temperature` are not templated. `voice_id` is. |
| `packages/core/src/parser/voice-block.ts` | `VOICE:` keys, case-insensitive. `speed` and `pace` parsed separately. Unknown keys silently dropped (warning only inside a GATHER field). |
| `packages/compiler/src/platform/ir/action-payload-compiler.ts` (46-75) | `speed: ast.speed ?? ast.pace`. |
| `packages/compiler/src/platform/ir/compiler.ts` (7690-7860) | `SSML_SPEAK_TAG_PATTERN`. Template reference resolution for `VOICE.SSML` and `VOICE.PLAIN_TEXT`. Error `E601` for an unknown template. |
| `packages/core/src/parser/agent-based-parser.ts` (11780-11900) | `EXECUTION.voice` keys: `provider`, `voice_id`, `speed`, `pace`, `temperature`, `ssml`, `instructions`, `plain_text`, `auto_tts_language_switch`, end-of-speech keys. |
| `apps/runtime/src/services/execution/profile-resolver.ts` (520-780) | Profile `voice` merge. `resolveEffectiveStepVoiceConfig`. Step profile voice. |
| `apps/runtime/src/services/voice/voice-startup-greeting.ts` | Greeting precedence: `plain_text`, then `respond`. SSML rides along, not used by realtime. |
| `apps/runtime/src/__tests__/channels/ablp-4800-ssml-adapter-selection.test.ts` | Only `microsoft` returns an SSML engine. Non-Azure drops SSML and speaks `plain_text`. |
| `apps/runtime/src/__tests__/channels/ablp-4800-ssml-e2e.integration.test.ts` | Parse, compile, adapter end to end with a real Azure SSML agent. |
| `apps/runtime/src/__tests__/channels/ablp-5463-voice-rendering-parity.test.ts` | Plain parity across vendors. `ssmlRequiresBufferedDelivery`. |
| `apps/runtime/src/__tests__/execution/ablp-4800-ssml-interpolation-escaping.test.ts` | XML escaping of interpolated data. `plain_text` not escaped. |
| `examples/flow-test/agents/hotel_booking.agent.abl`, `examples/travel/agents/*.agent.abl` | `VOICE:` nested under `RESPOND`. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/voice.mdx`, `rich-content.mdx`, `behavior-profiles.mdx` | Allowed cross-check. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `VOICE: SSML` under a FLOW step `RESPOND` | yes | `val/172_b1`; IR `voice_config.ssml` | covered |
| `VOICE` under `ON_START` `RESPOND` | yes | `i4.abl` IR `on_start.voice_config`; `val/172_b2` | covered (realistic example) |
| `VOICE` under a `COMPLETE` condition | yes | `i4.abl` IR `completion.conditions[0].voice_config` (`plain_text`, `speed`). | covered in the Concept list. No dedicated block. |
| `VOICE` in a named template, `RESPOND: TEMPLATE(name)` | yes | `i5.abl` IR step `voice_config` from template; `val/s172_b6` | covered |
| `VOICE.SSML: TEMPLATE(name)` and unknown name | yes | `n1.abl`: `TEMPLATE_RESOLUTION_FAILED ... E601 ... unknown template "missing"` | covered (one sentence) |
| SSML plays only on Microsoft (and legacy Azure) in KoreVG pipeline | yes | `constants.ts` 58; adapter-selection test | covered |
| SSML on Google, Amazon Polly, ElevenLabs | no | `resolveSsmlCapableEngineKey('google')` is `undefined`. Test asserts `google`, `deepgram`, `elevenlabs` return `undefined`. Probe: `elevenlabs` engine key gives plain text. | covered ("get the plain version") |
| SSML value must start with `<speak` | yes | Probe: `hasRenderableSsml('Hello <speak>x</speak>')` false. `c1.abl` and `c2.abl` compile clean, no diagnostic. | covered |
| SSML delivered as one buffered message on Azure | yes | `ssmlRequiresBufferedDelivery`; parity test | covered |
| SSML structure is not validated at compile for `RESPOND` | yes | `c3.abl` (unclosed `<speak>`) compiles clean. `validateNoInputSsml` runs for no-input SSML only. | covered ("platform does not check SSML structure") |
| `{{var}}` XML-escaped in `ssml`, not in `plain_text` | yes | `interpolateVoiceConfig`; escaping test | covered |
| `plain_text` spoken on non-SSML engines, ISO dates converted | yes | Probe outputs | covered |
| `plain_text` used for realtime coordinator text | partial | `voice-turn-coordinator.ts` 583-595 resolves through the adapter with `voice_realtime`. Legacy-mode provider behavior not verified. | covered, hedged cell ("when the platform supplies the text"). See G3. |
| `provider`, `voice_id` per reply | yes | `resolveTurnTtsOverride`; `val/s172_b4` IR | covered |
| Provider must be in the call's supported set | yes | `getSupportedTurnTtsProviders`: session vendor plus strict voice snapshot profiles | covered |
| `speed` support limited to `elevenlabs`, `sarvam`, `cartesia`, `playht`, `rimelabs`, `soniox`, `custom:*` | yes | `supportsRuntimeTtsSpeed` | covered |
| `temperature` support limited to `sarvam`, `playht`, `rimelabs`, `inworld`, `custom:*` | yes | `supportsRuntimeTtsTemperature` | covered |
| `pace` is an alias for `speed`; `speed` wins | yes | `compileVoiceConfig` `speed ?? pace`. `c4.abl` (`SPEED: 1.2`, `PACE: 0.9`) gives `speed: 1.2`. | covered |
| No default speed in code | yes | `mapToVoiceParams`, `resolveTurnTtsOverride`: absent means untouched | covered ("channel's voice settings apply") |
| Applied voice settings force buffered delivery | yes | `requiresBufferedDelivery` in `resolveTurnTtsOverride` | covered |
| Unsupported options ignored, reason traced | yes | `voice_config_resolved` event: `supported`, `unsupportedReasons`, `appliedVoice`, `appliedSpeed`, severity `warning` | covered |
| Call-level `EXECUTION.voice` provider, voice, speed, temperature, language switch | yes | `val/s172_b3` IR; router 8493-8525 | covered |
| Behavior profile `VOICE` at connect | yes | `resolveVoiceConfig` with initial profile resolution; `val/172_b5` | covered |
| Step profile or inline step `VOICE` changes voice mid-call | yes | `resolveEffectiveStepVoiceConfig`; `applyCurrentStepTtsOverride` | covered (one sentence) |
| Agent profile matched later in the call changes TTS | gap | `resolveVoiceConfig` runs only at connect in the code inspected. No mid-call agent-profile TTS path found. Not proven absent. | covered neutrally ("To change the voice later, set the keys on a FLOW step..."). See G4. |
| `auto_tts_language_switch` | yes | Router 6654-6660; `val` IR; strict profile map | covered in one subsection, points to 17.3 |
| `instructions` on a reply | partial | No pipeline TTS consumer found. Greeting `instructions` rides along (`voice-startup-greeting.ts`), no realtime consumer found. | covered ("Not applied to speech" for pipeline; link for realtime). See G3. |
| SSML in `EXECUTION.voice.ssml` | yes (parsed) | `e6.abl` IR has `voice.ssml`. No runtime reader found. | not covered. Not customer-useful. Logged D4. |
| Realtime S2S ignores SSML | yes | `voice-startup-greeting.ts` comment and code. Realtime adapters do not use `ssml`. | covered |
| SSML on non-KoreVG transports (Twilio media, AudioCodes, LiveKit) | gap | Registry has `google_tts` and `azure_speech` adapters. `twilio-media-handler.ts` passes `session.ttsEngine`. Not traced. | out of scope (G5) |
| Unknown key inside a step `VOICE:` | yes (silent) | `c4.abl` with `FOO: bar` compiles clean | not covered. Minor. |

## Probe results (real code)

```text
resolve({text:'**Hi** AB12', voiceConfig:{ssml:'<speak>Hi <say-as interpret-as="characters">AB12</say-as></speak>', plain_text:'Hi A B one two'}}, {channelType:'korevg', engine:<key>})
  engine undefined        -> "Hi A B one two"
  engine azure_speech     -> "<speak>Hi <say-as interpret-as=\"characters\">AB12</say-as></speak>"
  engine google_tts       -> same SSML (registry adapter exists, but KoreVG never passes this key)
  engine elevenlabs       -> "Hi A B one two"
  engine openai_realtime  -> "Hi A B one two"
no plain_text, ssml '<speak>x</speak>' -> "Hi AB12 on 15 December 2026" (display text, cleaned)
hasRenderableSsml('Hello <speak>x</speak>') -> false ; hasRenderableSsml('  <speak version="1.0">x</speak>') -> true
```

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Adapter probes. Unit tests. Provider support functions read in full. | covered | No live call (G1). |
| Required companion resources identified | Voice IDs and provider names marked project-local. Profile file and agent file shown. Template defined in the same block. | covered | None. |
| Referenced variables have sources | Every `{{variable}}` is a `GATHER` field (`booking_ref`, `check_in`, `tracking_code`, `delivery_date`). `access_code` in the per-reply snippet is stated to be a collected field or session value. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Unsupported provider, speed, temperature (trace reasons). Missing `<speak>`. Non-Azure provider. Unknown template error. Possible credential rejection. | covered | Credential rejection is hedged (G2). |
| Customer verification path defined | Five steps: Azure call, ElevenLabs call, transcript, `voice_config_resolved` trace, broken `<speak>` test. | covered | None. |
| Production readiness checklist included | Six items. | covered | None. |

## Example validation

Command: `cd .../scratchpad/h && node v.mjs <files>`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`Booking_Confirmation`) | full-document | `validateABL` (`val/172_b1.abl`); IR check (`ssml`, `plain_text` present) | pass | none | kept. First draft hard-coded a date. Replaced with a `date` `GATHER` field so the SSML variable has a source. |
| Block 2 (`Delivery_Update`) | full-document | `validateABL` (`val/172_b2.abl`); IR check (`on_start.voice_config`, step `voice_config.speed`, `execution.voice.speed`) | pass | none | kept |
| Block 3 (`EXECUTION.voice` defaults) | section-snippet | wrapped in `Harness_Agent` (`val/s172_b3.abl`); IR check | pass | none | kept |
| Block 4 (per-reply `VOICE_ID`, `SPEED`) | section-snippet | wrapped with a `GATHER` for `access_code` (`val/s172_b4.abl`); IR check (`voice_id`, `speed`) | pass | none | kept |
| Block 5 (profile `voice_slow`) | full-document | with agent `Slow_Voice_Agent` that attaches it (`val/172_b5.abl` + `val/h172_b5_agent.abl`) | pass | none | kept |
| Block 6 (`TEMPLATES` plus `FLOW`) | section-snippet | wrapped (`val/s172_b6.abl`); IR check (voice from template) | pass | none | kept |

Negative controls:

| Control | Result |
| ------- | ------ |
| `SSML: "Hello <break/> there."` with no `<speak>` (`c1.abl`) | Compiles clean. Runtime treats it as plain (`hasRenderableSsml` false). |
| `SSML: TEMPLATE(missing)` (`n1.abl`) | Error `TEMPLATE_RESOLUTION_FAILED: ... E601: VOICE.SSML in FLOW step "greet" RESPOND VOICE references unknown template "missing"`. |
| `PROVIDER`, `VOICE_ID`, `SPEED`, `PACE`, `TEMPERATURE`, `FOO` in one step (`c4.abl`) | Compiles clean. IR: `provider`, `voice_id`, `speed: 1.2`, `temperature`. `pace` and `FOO` dropped. |
| Lowercase `plain_text`, `speed` keys (`j1.abl`) | Compiles. IR identical. |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Found the Azure-only SSML rule. Replaced the reference's "Google, Azure, Amazon Polly". Read every provider support function. | 5 |
| Depth of conceptual explanation | 4 | Added the key-by-engine table and the decision table. | 4 |
| Readability and usability | 4 | Tables for engine support. Short rules list. | 4 |
| Coverage of examples | 3 | Replaced a hard-coded date with a gathered one. Added a realistic multi-provider file, profile, template, per-reply, and call-level variants. | 4 |
| Search and discovery quality | 4 | Troubleshooting rows use symptoms: "no pause", "voice does not change", "reply is slow to start". | 4 |
| Completeness of workflow and failure modes | 4 | Added `unsupported_*` trace reasons, buffered delivery, template error. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Project-local notes on voices and providers. | 4 |
| Scenario comprehensiveness | 4 | Every `yes` row covered or scoped. `COMPLETE` voice has a list entry and no block. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | `voice-block.ts`, `agent-based-parser.ts`; `compiler.ts`, `action-payload-compiler.ts`, `schema.ts`; adapter, delivery policy, session, router; tests listed; `examples/`. |
| Did I search neighboring constructs? | pass | `ssml`, `plain_text`, `speak`, `wireVendor`, `microsoft`, `auto_tts_language_switch`, `voice_id`, `ttsOptions`, `speed`, `pace`, `temperature`, `TEMPLATE(`, `interpolateVoiceConfig`. |
| Did I identify every authoring style, alias, default, fallback? | pass | Case-insensitive keys; `pace` alias; `voiceId` alias in parser; `autoTtsLanguageSwitch` alias; no default speed; fallback to plain text. |
| Did I distinguish optional helpers from required config? | pass | `plain_text` is advised, not required (code spoken text falls back to reply text). Article says "Always add". It is a recommendation, not a code requirement. |
| Did I explain how the runtime uses the values? | pass | How it works, items 1-4. Per-reply settings subsection. |
| Did I avoid making one pattern sound like the only one? | pass | Five variation blocks. Decision table. |
| Could a customer build the same outcome another way? | pass | `EXECUTION.voice`, profile, template, per reply, plus channel-level connection settings (mentioned only as "the channel's voice settings"). |
| What evidence would I show for "are you not considering all scenarios"? | pass | Scenario map. Non-KoreVG transports and `COMPLETE` voice block are listed. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Engine matrix matches code. Buffered-delivery and provider-restriction rules are stated. Trace event named. | Confirm provider credential behavior and mid-call profile behavior with engineering (G2, G4). Hedged in the article. |
| Senior content writer | ready | Opens with the user need. One matrix and one decision table. Common mistakes separate from Troubleshooting. | Long for one page. The skill template requires all sections. |
| Product manager/customer enablement | ready | A single file serves Microsoft and ElevenLabs channels. Clear "what each channel does" table. | None. |

## Open gaps and doc-vs-code discrepancies

| ID | Item | Detail |
| -- | ---- | ------ |
| D1 | SSML engine list | `voice.mdx` and `rich-content.mdx` say SSML is for "Google, Azure, Amazon Polly". Code plays SSML in KoreVG pipeline only for the `microsoft` wire vendor (`resolveSsmlCapableEngineKey`, ABLP-4800 tests). Google and Polly get `plain_text`. `behavior-profiles.mdx` (no-input SSML notes) already says Azure only. Reference docs need a fix. |
| D2 | `speed` default | `rich-content.mdx` lists default `1.0`. Code has no default: an absent `speed` leaves the channel setting. |
| D3 | `instructions` on a reply | Reference says it is for OpenAI Realtime and Gemini Live. No consumer found for per-reply `instructions` in pipeline or realtime paths. Article says "Not applied to speech" for pipeline and links 17.3 for realtime. |
| D4 | `EXECUTION.voice.ssml` | Parsed and stored. No reader found. Not documented anywhere. |
| D5 | Provider and speed limits | The reference lists `provider`, `speed`, `pace`, `temperature` without saying that unsupported providers and options are ignored. |
| G1 | No live call | Audio results are from code and tests. |
| G2 | Provider credential gate | `korevg-router.ts` closes the call when a configured voice credential is unavailable. Whether a call-level `EXECUTION.voice.provider` with no credential is rejected was not exercised. Article hedges ("may"). |
| G3 | Realtime handling of `plain_text` and `instructions` | Legacy and Runtime guarded modes let the provider model speak its own words. Where `plain_text` lands there was not traced. |
| G4 | Agent profile TTS mid-call | `resolveVoiceConfig` runs at connect. A later-matching agent profile may not retune TTS. Article does not promise it. |
| G5 | Other transports | Twilio media, AudioCodes, VXML, LiveKit use the registry with their own engine keys. Out of scope. |
| G6 | Malformed SSML at runtime | No compile-time check. Azure's reaction (error, silence, or fallback) was not traced. Article says "test every SSML reply on a call". |

User decisions needed: confirm the reference-doc fixes (D1, D2, D3) are wanted before publication.
