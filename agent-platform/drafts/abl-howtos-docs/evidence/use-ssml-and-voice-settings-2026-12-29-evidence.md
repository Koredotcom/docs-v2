# Evidence: use-ssml-and-voice-settings (refresh)

**Date:** 2026-12-29
**Topic:** 17.2
**Code:** `abl-platform`, `hotfix_Artemis_1.11.2`, HEAD `db320f30555` (read-only)
**Draft:** `reviews/use-ssml-and-voice-settings-2026-12-29-draft.md`
**Previous evidence:** `use-ssml-and-voice-settings-2026-11-29-evidence.md`
**Review:** by an independent agent, not the author. No live call was made.

Short paths: `voice/` and `channel/` are under `apps/runtime/src/services/`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `VOICE` under FLOW step `RESPOND` | yes | blocks 1, 2 compiled | covered |
| `VOICE` under `ON_INPUT` branch `RESPOND` | yes | probe compiled; IR `on_input[0].voice_config` | covered (list) |
| `VOICE` under `ON_ERROR` handler `RESPOND` | yes | probe compiled; IR `error_handling.handlers[0].voice_config` | covered (list) |
| `VOICE` under `ON_START` | yes | block 2 IR; `voice/korevg/korevg-session.ts` `applyInitialGreetingVoiceOverride` | covered |
| `VOICE` under `COMPLETE` condition | yes | `compiler.ts` `compileVoiceConfig` calls; 2026-11-29 probe, not rerun | covered (list) |
| `VOICE` on a `GATHER` field | yes | probe compiled; IR `gather.fields[0].voice_config` | covered (one sentence) |
| Named template with `VOICE` | yes | block 6 IR | covered |
| `TEMPLATE(name)` in `SSML`; unknown name | yes | probe: error E601 | covered |
| SSML plays on `microsoft` vendor only | yes | `channel/constants.ts` `resolveSsmlCapableEngineKey`; adapter executed | covered |
| SSML or per-reply settings on Twilio or LiveKit | no | SSML engine key, `resolveVoiceConfig`, `resolveTurnTtsOverride` are used only in KoreVG code | covered (scope note) |
| `ssml` must start with `<speak` | yes | `shared-kernel/src/voice-transcript.ts` `hasSsmlSpeakRoot`; probe compiled with no message | covered |
| XML escaping of `ssml` variables only | yes | `execution/value-resolution.ts` `interpolateVoiceConfig` executed | covered |
| `plain_text` spoken on other engines; ISO date spoken form | yes | `channel/channel-adapter.ts` executed | covered |
| Realtime: `plain_text` used, `ssml` not | yes | `RealtimeVoiceAdapter` executed; realtime call path not traced | covered (hedged) |
| Per-reply `provider`, `voice_id` | yes | `resolveTurnTtsOverride` executed | covered |
| Provider limited to channel and language-map providers, exact string | yes | `korevg-session.ts` `getSupportedTurnTtsProviders`; `ElevenLabs` rejected in probe | covered |
| Unsupported provider drops all settings | yes | executed | covered |
| Unsupported speed or temperature drops only that setting | yes | executed: `voice_id` kept with `unsupported_temperature` | covered |
| Speed and temperature provider lists | yes | `voice/voice-config-normalization.ts` | covered |
| `pace` alias; `speed` wins | yes | `action-payload-compiler.ts`; probe: 1.3 | covered |
| Unknown key in `RESPOND` `VOICE` | yes (ignored) | probe: `SPEEED` gives no message | covered |
| Keys in either case | yes | `voice-block.ts`; probe | covered |
| Applied setting forces buffered delivery | yes | `requiresBufferedDelivery` | covered |
| ElevenLabs v3/v4 ignore `speed` when streaming | yes | `packages/config/src/constants/tts-streaming-capability.ts` | covered |
| Cartesia `speed`, Sarvam/RimeLabs `temperature` stop call streaming | yes | same file; `korevg-session.ts` `forceNonStreamingForTtsCompatibility` | covered |
| `EXECUTION.voice` of entry agent | yes | `korevg-router.ts` `resolveVoiceConfig(preflightRuntimeAgentIR, …)` | covered |
| Profile overrides `EXECUTION.voice` | yes | `voice/voice-config-resolver.ts` | covered |
| New call-level provider drops channel voice ID | yes | `voice/korevg/korevg-tts-voice.ts` | covered |
| Step or step-profile `VOICE` mid-call | yes | `korevg-session.ts` `resolveCurrentStepVoiceConfig`, `applyCurrentStepTtsOverride` | covered |
| `auto_tts_language_switch` | yes | `voice-config-resolver.ts`; `korevg-router.ts` | covered (links 17.3) |
| Per-reply `instructions` | gap | no pipeline consumer in `resolveTurnTtsOverride`; realtime not traced | covered for pipeline only |
| `EXECUTION.voice.ssml` | gap | no reader found (2026-11-29, not re-traced) | out of scope: no verified effect |
| Caller-silence `ssml` | yes | `voice/no-input-config.ts` | out of scope: see Define voice fallbacks |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | adapter, override, and interpolation functions executed from current source | covered | no live call |
| Required companion resources identified | voice IDs, providers marked project-local; profile attach linked | covered | none |
| Referenced variables have sources | `booking_ref`, `check_in`, `tracking_code`, `delivery_date` are `GATHER` fields; `access_code` source stated | covered | none |
| Fallback/failure/ambiguity behavior verified | unsupported settings, missing `<speak>`, E601 | covered | call-level provider rejection not exercised (article says "may") |
| Customer verification path defined | phone call, transcript, `per_turn_tts` trace, broken `<speak>` | covered | steps not run on a call |
| Production readiness checklist included | draft section | covered | none |

## Example validation

Current source bundled with esbuild (no `dist`). Each block: `parseAgentBasedABL`, then `compileABLtoIR`; block 5 `parseAgentBasedABL` and `compileBehaviorProfile`. Scripts: session scratchpad `review-use-ssml-and-voice-settings/`. `validateABL` was not run.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Booking_Confirmation` | full-document | parse + compile | pass | none | kept |
| Block 2 `Delivery_Update` | full-document | parse + compile; IR `speed` 0.95 and 0.9 | pass | none | kept |
| Block 3 `EXECUTION.voice` | section-snippet | agent harness | pass | none | kept |
| Block 4 per-reply settings | section-snippet | agent harness with `GATHER access_code` | pass | none (without `GATHER`: undefined `access_code` warning, expected) | kept |
| Block 5 `voice_slow` profile | full-document | profile compile; attached to harness agent | pass | none | kept |
| Block 6 template | section-snippet | agent harness; IR voice from template | pass | none | kept |

## Quality scorecard

Scored by an independent agent, not the author. First review applies the caps: the author's evidence had only a map diff and no readiness table.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed the "ignores all four settings" error. Added the KoreVG scope. | 4 |
| Depth of conceptual explanation | 4 | None needed. | 4 |
| Readability and usability | 4 | Split the failure rules into two bullets. | 4 |
| Coverage of examples | 3 | Completed the evidence maps. No code change. | 4 |
| Search and discovery quality | 4 | Added a Twilio/LiveKit symptom row. | 4 |
| Completeness of workflow and failure modes | 3 | Added unknown keys, streaming effects, channel limit. | 4 |
| Customer/partner self-service readiness | 3 | Added "test on a phone call" and the trace scope. | 4 |
| Scenario comprehensiveness | 3 | Added placements, profile priority, voice ID carry-over. | 4 |
| Article completeness | 3 | Template sections already present; cap removed. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, compiler, runtime, config read or executed. Tests and `examples/` not re-read; 2026-11-29 lists them. |
| Synonyms and neighboring constructs searched? | pass | `ssml`, `plain_text`, `voice_config`, `resolveVoiceConfig`, `engineName`, `interpolateVoiceConfig`, streaming compatibility. |
| Every authoring style, shorthand, alias, default, fallback? | fix-needed, fixed | Added `ON_INPUT`, `ON_ERROR`, `GATHER` field placements. |
| Optional helpers separated from required configuration? | pass | `plain_text` is advice; reply text is the fallback. |
| Reasoning-layer guidance explained? | pass | Reasoning replies have no `VOICE`; article points to `EXECUTION.voice` and instructions. |
| Preferred pattern not shown as the only one? | pass | Decision table and five variations. |
| Another code-supported way not mentioned? | fix-needed, fixed | Caller-silence `ssml` is in the fallbacks article; channel connection settings are named. |
| Evidence for "all scenarios?" | pass | Scenario map above, with gaps marked. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Engine table; failure rules match code. | None blocking. Confirm ElevenLabs v3/v4 buffered `speed`. |
| Senior content writer | ready | Goal first; tables scan well. | Page is long; the article template requires these sections. |
| Product manager/customer enablement | ready | Decision table; channel limit is stated early. | Run one phone test before go-live. |

## Not verified

- No live call or gateway. Audio results rest on code.
- Per-reply `speed` on ElevenLabs v3/v4 buffered delivery.
- Realtime call handling of `plain_text` and `instructions`.
- Agent profile (not step) voice changes later in a call.
- SSML in the transcript for interim lines on a live call.
- Prettier was not run.
