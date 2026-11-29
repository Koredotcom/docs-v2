# Evidence: troubleshoot-realtime-voice (topic 17.9)

Date: 2026-11-29. Codebase: `abl-platform`, branch `hotfix_Artemis_1.10.3`. Draft: `reviews/troubleshoot-realtime-voice-2026-11-29-draft.md`.

"Realtime" in the topic title is read as "live calls". The article covers pipeline voice and realtime speech-to-speech and says where they differ.

## Sources inspected

ABL reference (allowed): `voice.mdx` (diagnostics tables), `behavior-profiles.mdx` (no-input trace names), `lifecycle-and-hooks.mdx` (route-turn hooks), `errors-and-warnings.mdx` (code names only). Existing HowTo `debug-routing-traces.md` (`_meta` dimensions).

Code:

- `packages/shared-kernel/src/constants/trace-event-registry.ts`: `VOICE_TRACE_EVENT_TYPES`, `VOICE_NO_INPUT_ROUTE_TRACE_EVENT_TYPES`, `VOICE_CALLER_HOLD_TRACE_EVENT_TYPES`.
- `apps/runtime/src/observability/voice-trace.ts` (timing breakdown, trace hierarchy), `voice-dead-air.ts` (wait reasons, phases, summary fields), `voice-quality-analyzer.ts` (five ASR signals, 0 to 100 proxy), `asr-cascade-detector.ts` (risk bands, root cause), `interaction-latency.ts`.
- `apps/runtime/src/services/voice/korevg/korevg-session.ts`: `emitVoiceTraceEvent` call sites for `voice_stt_below_confidence` (~24969), `voice_config_resolved` (~6204, ~11948), `voice_filler_playback` (~34945), `voice_tts` failure data (~12814), `voice_tts_stream_unavailable` (~12777), `voice_speech_provider_error` (~26799), `voice_no_input_<event>` via `emitNoInputTrace` (~11866), `voice_no_input_route_*` (~11140), transfer failure events (~11315, ~43697); `korevg-router.ts` (`voice_barge_in`, `voice_session_reattach`, `voice_control.dtmf`, `voice_parallel_stt`).
- `apps/runtime/src/services/voice/korevg/speech-provider-error.ts` (catalog codes), `tts-failure-message.ts`, `turn-quality/tracker.ts` and `packages/shared-kernel/src/realtime-turn-quality.ts` (`voice_turn_quality` fields), `apps/runtime/src/config/voice-turn-quality-policy.ts` and `env.registry.yaml` (`VOICE_TURN_QUALITY_TRACKING`, default `on`), `services/voice/realtime-voice-executor.ts` (`voice_realtime_provider_event` and `_error`), `voice-turn-coordinator.ts` and `voice-feature-capabilities.ts` (`voice_feature_diagnostic`).
- Studio: `components/session/VoiceMetricsTab.tsx`, `components/session/investigation/BoundedVoiceQualityView.tsx`, `features/observatory/session-investigation-voice-projection.ts` (`VOICE_E2E_BANDS` 800 and 1,500 ms), `packages/i18n/locales/en/studio.json` (`sessions.voice.*`, `sessions.investigation.voice_quality.*`, `voice_analytics.*`).

Tests read: `voice-pipeline-trace.test.ts`, `voice-realtime-trace.test.ts` (names only), `korevg-no-input.e2e.test.ts` (trace names), `tool-result-cache-voice.e2e.test.ts` (`cache.status`), `korevg-tts-no-audio-recovery.e2e.test.ts`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Per-call metrics in Studio (Voice Metrics tab panels) | yes | `VoiceMetricsTab.tsx`; i18n `sessions.voice.*` | covered |
| Per-turn latency table (STT, LLM, TTS, first audio, end to end) and colors | yes | `BoundedVoiceQualityView.tsx`; bands 800 and 1,500 ms | covered, bands labeled as display colors |
| Voice Analytics dashboard (project trends) | yes | i18n `voice_analytics.*` | covered (one paragraph) |
| Trace events: lifecycle, timing, silence cover, recognition, turn-taking, settings, silence handling, hold, transfer, speech failures | yes | Registry plus emission sites | covered (table) |
| Trace events: realtime provider events | yes | `realtime-voice-executor.ts` | covered |
| `voice_turn_quality` per caller turn (pipeline and realtime) | yes | `tracker.ts`, `realtime-turn-quality.ts`, deployment switch | covered |
| Dead-air classification | yes | `voice-dead-air.ts` | covered |
| ASR quality and cascade scores | yes | analyzers, i18n | covered |
| Network quality (MOS), SIP ladder, call termination | yes | i18n, `VoiceMetricsTab.tsx` | covered |
| Compile diagnostics for voice settings | yes | `voice.mdx` tables; harness probes from 17.7 and 17.8 | covered (short table plus link) |
| Custom dimensions to tag exits (`SET _meta.*`) | yes | Existing HowTo; block compiles | covered (example) |
| Test checklist per behavior | yes | Derived from the above | covered |
| Voice Speculation panel | yes | i18n `sessions.voice.speculation.*` | mentioned in 17.7, not here |
| `voice_silence_detected` | gap | Registered in the registry and read by Studio. No emitter found in `apps/runtime/src`. | omitted from the article |
| `voice_realtime_connection`, `voice_realtime_interruption` | gap | Registered. No emitter found in `apps/runtime/src`. | omitted |
| Export, API access to traces and retention policy | gap | Not inspected in depth | out of scope; the checklist tells readers to confirm retention scope |
| Genesys and Twilio transport-specific observability | gap | Separate surfaces | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Emission sites read for the events the article names | covered | Not run on a live call. |
| Required companion resources identified | The example agent has no tools or companions | covered | None. |
| Referenced variables have sources | `_meta.voice_exit` is set by the agent. Hook and handler `SET` write it. | covered | See gap 2. |
| Fallback/failure/ambiguity behavior verified | Failure events by area; symptom table | covered | None. |
| Customer verification path defined | Verification table with expected evidence per call | covered | None. |
| Production readiness checklist included | Checklist section | covered | None. |

## Example validation

Harness: `node v.mjs ../agentC/t1.abl` from `.../scratchpad/h`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1: `Store_Hours_Voice` | full-document | parse + compile | pass | none | kept |

Probe: the first version used a reasoning agent with `COMPLETE: WHEN: hours_given == true` and a `MEMORY` variable. Result: warning `W801` (no population source for `hours_given`). Replaced with a one-step `FLOW` that ends in `THEN: COMPLETE`.

Final check: the single fenced block was re-extracted from the draft text and re-run (`agentC/final/c1.abl`): zero errors, zero warnings.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Event names checked against emission sites. Four unemitted events removed. Studio labels from the locale file. | 4 |
| Depth of conceptual explanation | 3 | Three-layer model, mode comparison, panel table with cautions, event-by-area table. | 4 |
| Readability and usability | 4 | Tables; answer first. | 4 |
| Coverage of examples | 3 | One validated full-document example plus a step list. This is an observation topic, so tables carry most of the content. | 4 |
| Search and discovery quality | 3 | Symptom wording in the troubleshooting table; event names in code format. | 4 |
| Completeness of workflow and failure modes | 3 | Verification table covers each behavior; troubleshooting covers each failure area. | 4 |
| Customer/partner self-service readiness | 3 | No repo paths. Privacy and limits stated. | 4 |
| Scenario comprehensiveness | 3 | All `yes` rows covered; `gap` rows out of scope or omitted. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Parser and compiler through harness probes. Runtime and Studio by reading. |
| Synonyms and neighbors searched? | pass | `voice_`, `dead_air`, `quality`, `cascade`, `turn_quality`, `speech_provider_error`, `feature_diagnostic`, `reattach`. |
| Authoring styles and defaults? | pass | Deployment switch for turn quality, default `on`. |
| Optional helpers vs required config? | pass | `_meta` tagging is optional. |
| Did an event named in the first draft lack an emitter? | fix applied | `voice_silence_detected`, `voice_realtime_connection`, `voice_realtime_interruption` removed. The no-input list was extended from emission sites. |
| Another supported way not mentioned? | pass | Trace API and export, Playground live debug, and gateway protocol traces (`voice_gateway_verb`) are not covered. Listed as gaps. |
| "Are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Event names and fields trace to emission sites. Pipeline and realtime evidence differ clearly. Studio display bands are not presented as limits. | None. |
| Senior content writer | ready | Tables are scannable; the symptom table is the entry point for support staff. | The event table is dense. It stays one table so readers can search by area. |
| Product manager/customer enablement | ready | A support engineer can follow Verification with no code. Privacy limits are stated. | None. |

## Open gaps and doc-vs-code discrepancies

1. `voice_silence_detected`, `voice_realtime_connection`, and `voice_realtime_interruption` are in `VOICE_TRACE_EVENT_TYPES` but have no emitter in `apps/runtime/src`. Studio color and grouping tables still reference them. Confirm whether another service emits them.
2. `SET: _meta.*` inside the route-turn hooks (`on_no_input_exhausted`, `on_caller_hold_limit`) compiles. Runtime write was not run. Existing HowTo lists lifecycle hooks as a legal place. Confirm on a call.
3. `voice_no_input_*` events (`armed`, `fired`, `exhausted`, and others) are built from a template string in `emitNoInputTrace`. They are not all listed in the registry; only the `route_*` family is. Trace consumers may show them as unmapped.
4. `voice_tts_stream_unavailable` is emitted and read by Studio but absent from `VOICE_TRACE_EVENT_TYPES`.
5. UI strings in `sessions.voice.*` include example thresholds in info text (for example MOS and latency). The article does not repeat them. Only the coded display bands (800 and 1,500 ms) are quoted.
6. Studio location of the **Voice Analytics** page was not traced to a navigation item. The article names the page, not a path.
7. Not run against a live Studio or call.
