# Evidence: troubleshoot-realtime-voice (topic 17.9), refresh

Date: 2026-12-29. Codebase: `abl-platform`, branch `hotfix_Artemis_1.11.2`, compared with `hotfix_Artemis_1.10.3`.

## Sources inspected

- `trace-event-registry.ts` (diff). All `voice_*` names in the article still have source matches.
- `korevg-session.ts`, `korevg-router.ts`, `realtime-voice-session.ts`, `korevg-reattach-rearm.ts`, `korevg-startup-wait-feedback.ts`, `speech-provider-error.ts`, `filler-caller-speech/eligibility.ts`.
- Studio: `AppShell.tsx`, `SessionInvestigationPage.tsx`, `BoundedVoiceQualityView.tsx`, `SummaryVoiceQuality.tsx`, `VoiceMetricsTab.tsx`, `voice-metrics-sections.ts`, `bounded-trace-visibility.ts`, `session-investigation-voice-projection.ts`, `SessionsListPage.tsx`, `MetadataFilterFields.tsx`, `config/navigation.ts`, `en/studio.json`.
- `session-list-query.ts`, `session-metadata-reader.ts`, `session-transcript-exports.ts`, `services/transcript-export/settings.ts`.
- Published 17.7 article (context for channel limits).

Mirror drift: `articles/` differs from the live page only in frontmatter, Back badge, H1, and the Related heading.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Past-session **Voice quality** view (call details, termination, configuration, turn latency, metrics, SIP ladder) | yes (changed) | `SessionInvestigationPage.tsx`, `BoundedVoiceQualityView.tsx` | covered |
| Recorded turn latency from session summary | yes (new) | `SummaryVoiceQuality.tsx` | covered |
| Containment card | yes (changed) | `voice-quality-derivations` use | covered |
| Voice Metrics tab in the chat or playground debug panel | yes | `DebugTabs.tsx` | out of scope: the article is about reviewing calls |
| Performance view of a session | yes | `PerformanceView.tsx` | out of scope: not voice-specific |
| Timeline trace search | yes | `bounded-trace-visibility.ts` | covered |
| Project **Traces** page | yes | `TracesPage.tsx` | removed: its search behavior for `voice_` was not verified |
| Recording playback from a turn | yes | `RecordingBand.tsx`, `media.recording_off` | covered |
| Session filter by request metadata | yes (new) | `session-metadata-reader.ts` | covered |
| Transcript CSV export | yes (new) | transcript export routes | covered |
| Voice Analytics page | yes | `navigation.ts` | covered |
| `voice_reattach_replay`, `voice_turn_output_suppressed`, `voice_startup_wait_feedback` | yes | emit sites | covered |
| `voice_filler_caller_speech_decision` | yes, needs a chosen decision model or hub model | `eligibility.ts` | out of scope: belongs to filler configuration; availability not verified |
| Voice quality cards: Network Quality, TTS Quality, Call Termination, Call details | yes | `VoiceMetricsTab.tsx` card render code, `buildVoiceCallDetails` | covered (corrected in review) |
| KoreVG realtime provider errors and events | yes | `korevg-router.ts` `emitRealtimeProviderErrorTrace` writes `error` / `realtime_provider_error`; emits `voice_realtime_diagnostic`, `voice_realtime_tool_call` | covered (corrected) |
| Web SDK and Twilio realtime provider events | yes | `realtime-voice-executor.ts` `session_config`, `provider_event`, `provider_error`, `diagnostic` | covered; persistence not verified |
| `voice_realtime_turn_start`, `voice_realtime_turn_end` | gap | `voice-trace.ts` sends them only to an optional `platformTracer`; the executor passes none | removed |
| Trace search beyond loaded rows | yes | `en/studio.json` `trace.search_scope`, `available_search_description` | covered |
| STT confidence gate, default off | yes | `stt-min-confidence.ts` (`> 0` only) | covered |
| Genesys and LiveKit voice diagnostics | gap | not reviewed | out of scope: article names KoreVG, Web SDK, Twilio only |
| `voice_silence_detected`, `voice_realtime_connection`, `voice_realtime_interruption` | gap | no emitter in `apps/runtime/src` | omitted |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | source reading; `initializeSession` runs the entry flow step at call start | covered | No live call. |
| Required companion resources identified | example has no tools or agents; `day` is gathered and used in `RESPOND`; Caller hold setting; metadata search | covered | Metadata filter needs ClickHouse reads on the deployment (else 503). |
| Referenced variables have sources | `_meta.voice_exit` set in hooks, `ON_ERROR`, step; `{{day}}` from `GATHER` | covered | Code: a route turn emits `turn_start`/`turn_end` and the emitter stamps live `customDimensions`. Not run. |
| Fallback/failure/ambiguity behavior verified | symptom table | covered | Unchanged rows rely on the 2026-11-29 evidence. |
| Customer verification path defined | Verification table and call steps | covered | None. |
| Production readiness checklist included | checklist; now includes a silent-call filter test | covered | None. |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1: `Store_Hours_Voice` (changed in review) | full-document | `parseAgentBasedABL` + `compileABLtoIR` from `packages/*/dist` (built 2026-12-20) | pass | none | Re-run by the reviewer. Old block also compiled, but its only step completed at call start, so silence and hold could not occur. Added `ask_day` `GATHER`. |

One merge (PR 7028) changed `core` and `compiler` after the build. It touches opt-in execution keys, not constructs in this block.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed MOS, TTS Quality, termination, call details, realtime events, configuration claims | 4 |
| Depth of conceptual explanation | 4 | Added channel scope and search scope | 4 |
| Readability and usability | 4 | Short edits only | 4 |
| Coverage of examples | 2 | Example now waits for input, so the silence and hold exits are reachable | 4 |
| Search and discovery quality | 4 | UI strings now match Studio | 4 |
| Completeness of workflow and failure modes | 3 | Added KoreVG realtime error path, confidence gate, silent-call filter test | 4 |
| Customer/partner self-service readiness | 3 | Same fixes; a customer can now reproduce the exit tags | 4 |
| Scenario comprehensiveness | 3 | Split KoreVG from Web SDK and Twilio | 4 |
| Article completeness | 4 | No "Common variations" section: mode differences are in the tables. Scoped out | 4 |

**Gate result:** pass (static review only)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, compiler, runtime, UI, tests, examples inspected? | pass | Reviewer ran parse and compile; read `runtime-executor.ts`, `korevg-session.ts`, `korevg-router.ts`, `realtime-voice-executor.ts`, `voice-trace.ts`, Studio voice view. Tests and `examples/` not re-read. |
| Synonyms and neighbouring constructs searched? | pass | Searched all `voice_*` names, `emitNoInputTrace`, `voice_realtime_*`, `turn_quality`, `customDimensions`. |
| Every authoring style, default, and fallback? | pass | Default-off STT gate added. Exit tags: hook, `ON_ERROR`, step `SET`. |
| Optional helpers separated from required configuration? | pass | Caller hold setting, confidence gate, and hooks are stated as conditions. |
| Reasoning-layer free-form guidance? | pass | Not applicable: the topic is observation; `PERSONA` does not drive any claim. |
| Preferred pattern presented as the only one? | pass | `_meta` tagging is one filter method; Sessions, Voice Analytics, and export are also listed. |
| Another supported way not mentioned? | pass | Playground Voice Metrics tab, Performance view, and project Traces page are scoped out in the map. |
| Evidence for "all scenarios?" | pass | The scenario map above, including gaps for Genesys, LiveKit, and Web SDK persistence. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewing agent from the draft body.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Splits modes and channels; example paths are reachable | Run one silent call and one realtime error call before publication |
| Senior content writer | ready | Task order; symptom tables are searchable | None blocking; the article is long but table-based |
| Product manager/customer enablement | ready | Verification table maps each test call to evidence | None blocking |

## Open gaps

1. Not run against a live Studio or call.
2. Code shows the hook value reaches the turn event. Not run. Test one silent call.
3. Latency color bands (800 and 1,500 ms) re-checked only in `VoiceMetricsTab.tsx`.
4. Compile diagnostic codes in the article all still exist in `core` or `compiler` source; their triggers were not re-probed.
5. Not verified: that Web SDK and Twilio realtime provider events are stored in the session trace.
6. Live page errors (fixed only in the draft): MOS card values, missing-data text, termination end time, provider settings in call details, `voice_realtime_turn_*` events, KoreVG realtime error event, and an example whose silence exit cannot happen.
