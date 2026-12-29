# Evidence: design-low-latency-voice-flows (topic 17.7)

Date: 2026-12-29. Codebase: `abl-platform`, branch `hotfix_Artemis_1.11.2` (previous scan: `hotfix_Artemis_1.10.3`). Draft: `reviews/design-low-latency-voice-flows-2026-12-29-draft.md`. This refresh builds on the 2026-11-29 evidence.

## Sources inspected

- `packages/shared-kernel/src/voice-wait-presets.ts`.
- `apps/runtime/src/services/filler/config.ts`, `types.ts`, `config-resolver.ts`, `message-pools.ts`.
- `apps/runtime/src/services/execution/pipeline-filler-turn-config.ts`.
- `apps/runtime/src/services/config/voice-latency-profile.ts`, `voice-latency-profile-seeding.ts`.
- `apps/runtime/src/services/voice/korevg/korevg-startup-wait-feedback.ts`, `korevg-session.ts` (start-up fillers, answer gap, streaming unavailable).
- `apps/runtime/src/services/llm/session-llm-client.ts` (hedge gate), `packages/shared/src/validation/channel-recovery.ts`.
- `packages/compiler/src/platform/ir/project-runtime-config.ts` (`mapFillerConfig`), `constants.ts`.
- `apps/studio/src/components/settings/RuntimeConfigTab.tsx`, `voice-wait-model.ts`, `VoiceWaitExperience.tsx`, `packages/i18n/locales/en/studio.json`.
- Path-scoped `git diff hotfix_Artemis_1.10.3 HEAD` on the paths above and `model-resolution.ts`.
- Sibling articles `handle-voice-turn-taking.mdx`, `use-ssml-and-voice-settings.mdx`.

## Scenario and variant map


| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Scripted `FLOW` step (`REASONING: false`) as the fast path | yes | `flow.mdx`; block 2 compiles clean | covered |
| Reasoning agent tuned for voice (`inline_gather`, timeouts, `reasoning_effort`, `max_tokens`) | yes | `agent-declaration.mdx`; blocks 1 and 4 clean | covered |
| Gateway turn detection (`EXECUTION.voice.turn_detection`, step/field/response scopes, channel switch) | yes | `flow.mdx`; harness n5 (`VOICE_INVALID_TURN_DETECTION`), n6 (`VOICE_TURN_DETECTION_WITH_END_OF_SPEECH`); Studio label strings | covered |
| End-of-speech hints (`END_OF_SPEECH_TURN_TYPE`, `END_OF_SPEECH_TIMEOUT_MS`) | yes | `flow.mdx`; block 2 | covered |
| Tool result cache (`cacheable`, `cache_ttl_ms`) | yes | `tools.mdx`; `tool-result-cache-voice.e2e.test.ts` | covered |
| `PARALLEL` lookups | yes | `flow.mdx`; block 3 clean | covered |
| Tool `VOICE` reply policy `STREAMING` | yes | `tools.mdx` | covered in the settings table only (no example; streaming default is on) |
| Per-output `STREAMING` and channel **Stream speech** | yes | `flow.mdx`, `voice.mdx`; Studio strings `voice_streaming_*` | covered |
| Filler: `MESSAGES` `filler_*` keys, language suffix | yes | `lifecycle-and-hooks.mdx`; `message-pools.ts` order; block 5 clean | covered |
| Filler: project Filler settings, generated fillers, follow-up gap, answer gap | yes | `fillerConfigSchema`; `filler/config.ts`; Studio strings | covered (table and troubleshooting) |
| Voice low-latency profile (model tier, inline gather, compaction, fillers); seeded at project create or first voice channel | yes | `voice-latency-profile.ts`, seeding, `project-service.ts` | covered |
| Prompt caching (`prompt_cache_key`, `prompt_version`) | yes | `agent-declaration.mdx`; ABLP-6072 test | covered, with provider limits |
| Realtime native hold phrases (Gemini/Vertex native turn filler, GPT-Live) | yes | `realtime-s2s-turn-filler-contract.ts`, `openai-live-filler.ts`, Studio strings. Other providers not verified | covered |
| Speculative inference (Off, Observe, Warm, Speculate) | yes (experimental) | Studio strings; `voice-speculation-coordinator.ts` | covered in the settings table |
| Channel-recovery request hedging (published, channel on, backup model) | yes | `session-llm-client.ts` ~5225; `recovery/channel-recovery.ts` `rankRecoveryHedgeCandidates`; `en/studio.json` `channel_recovery_*` | updated |
| `voice_latency_target` (ABL `EXECUTION`) | gap | Compiles to IR `voice_latency_target_ms` (500 scripted, 1,000 interactive). No runtime reader found. | covered as "not read; do not tune with it" |
| Tool hint `latency: fast/medium/slow` | gap | Documented as "for runtime scheduling". No runtime reader found. | same note |
| Background listening mode as a latency lever | no | Listening mode is a turn-taking choice, not a latency control in code | out of scope (see 17.4) |
| Speech vendor selection and STT endpointing numbers | yes (channel) | Studio string: managed defaults 600 ms endpointing, 1,500 ms utterance end | mentioned only as a channel setting; no numbers claimed in the article |
| Pipeline filler defaults 300 / 3,000 / 650 ms | yes | `voice-wait-presets.ts`, `filler/config.ts` | updated |
| Realtime first-filler wait 500 / 300 ms | yes | same | added |
| Natural wait preset | yes | `NATURAL_WAIT_PRESET`, Studio strings | added |
| Voice style Professional, Friendly | yes | `voice_wait_style_*` | out of scope: tone |
| Start-up fillers, pipeline voice | yes | `korevg-startup-wait-feedback.ts` | added |
| Start-up hold music | gap | Needs Filler Noise audio; feature gate not rechecked | left out |
| Connect greeting clip (covers call start) | yes, pipeline voice | `ConfigurationTab.tsx` ~7182; `connect_greeting_*` | added by reviewer |
| Buffered replies when Barge-in is off and no listening mode is set | yes | `applyListeningModeStreamingCell`, `perOutputStreaming`, `resolveChannelListeningMode`, `derived_turn_taking_buffered` | added by reviewer |
| Caller speech during fillers | yes, by call type | sibling 17.4 | linked |
| Contextual filler delivery flag | gap | No Studio control found | out of scope |


## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code read; examples compile | covered | Not run on a live call or live Studio. |
| Required companion resources identified | Project tools; `fast` tier model | covered | None. |
| Referenced variables have sources | `GATHER` fields and `AS` bindings | covered | None. |
| Fallback/failure/ambiguity behavior verified | Block 2 `ON_FAIL` with `CLEAR`; block 3 `ON_PARTIAL` and `ON_FAILURE`; 17.8 link | covered | Block 2 has no retry cap; the article says to add one. |
| Customer verification path defined | Sessions, **Voice quality** view; trace events; `tool_call` `cache.status` | covered | Studio labels read from locale file and routing code. |
| Production readiness checklist included | Checklist section | covered | None. |

## Example validation

Harness: `node v.mjs <file>` (parse and compile, current 1.11.2 source) in `/private/tmp/claude-504/s/415441608223/scratchpad/review-design-low-latency-voice-flows/`. The reviewer re-extracted all blocks after editing.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Order_Status_Voice` | full-document | parse + compile; IR inspected | pass | none | kept |
| 2 `Order_Status_Scripted` | full-document | parse + compile; IR inspected | pass | none | added `CLEAR: [order_id]` |
| 3 `Account_Summary_Voice` | full-document | parse + compile; IR inspected | pass | none | `ON_PARTIAL` now replies and ends |
| 4 `Fast_Voice_Agent` | full-document | parse + compile | pass | none | kept |
| 5 `Fast_Voice_Agent_Localized` | full-document | parse + compile | pass | none | kept |

Negative probes: turn detection with an end-of-speech hint and `STREAMING` under `EXECUTION.voice` gave `VOICE_TURN_DETECTION_WITH_END_OF_SPEECH` and `VOICE_DELIVERY_KEY_IGNORED_PLACEMENT` warnings. `eou_threshold: 0.95` gave error `VOICE_INVALID_TURN_DETECTION`.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed the **Voice Metrics** tab name (past sessions use **Voice quality**), realtime filler providers and timings, hedging conditions, filler lookup order, removed the unproven barge-in cancel claim. | 4 |
| Depth of conceptual explanation | 4 | Stated how generated fillers affect a `MESSAGES` phrase. | 4 |
| Readability and usability | 4 | Short targeted edits only. | 4 |
| Coverage of examples | 3 | Block 2 retried without asking again. Block 3 could speak an empty value. Both fixed. | 4 |
| Search and discovery quality | 4 | None needed. | 4 |
| Completeness of workflow and failure modes | 3 | Added the Barge-in buffering cause and the partial-failure reply. | 4 |
| Customer/partner self-service readiness | 3 | Verification steps now match the Studio view. | 4 |
| Scenario comprehensiveness | 3 | Added Connect greeting and Barge-in buffering. Completed the variant map. | 4 |
| Article completeness | 4 | None needed. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | Parser (`CLEAR` in call branches, voice diagnostics), compiler IR for blocks 1 to 3, runtime filler, profile, timeout, `PARALLEL`, streaming code. Tests and examples were not rerun; the 2026-11-29 list stands. |
| Did I search synonyms and neighbors? | pass | `filler`, `streaming`, `listeningMode`, `bargeIn`, `hedge`, `connectGreeting`, `llm_timeout`, `tool_timeout`, `speculat`, Voice Metrics components. |
| Every authoring style, alias, default, fallback? | pass | ABL, Runtime Config, channel settings. `ON_FAIL` compiles to `on_failure`. Defaults: LLM 120,000 ms (`llm-timeout-policy.ts`), tool 30,000 ms (`tool-timeout-policy.ts`), filler defaults. |
| Optional helpers vs required configuration? | pass | Each lever is described as optional. |
| Free-form reasoning guidance? | pass | Short instructions listed; depth is in 17.1. |
| Preferred pattern shown as the only one? | pass | Scripted, reasoning, parallel, profile, channel settings shown. |
| Another supported way not mentioned? | pass | Added Connect greeting. Left out: start-up hold music, voice style, contextual delivery flag (see map). |
| What evidence shows all scenarios were considered? | pass | The variant map and the negative probes above. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Defaults match code. Examples now behave as described. | None blocking. Live-call check still open. |
| Senior content writer | ready | Answer first, tables, no internal paths. | None blocking. The page is long for one read. |
| Product manager/customer enablement | ready | Clear split between ABL and Studio settings. Verification needs no code. | None blocking. |

## Unverified

- Live-call timings and Studio screens.
- Tool `VOICE` reply policy (settings table mention only), speculative inference runtime behavior, prompt cache provider support: carried from 2026-11-29.
- Projects with a filler block saved through API or import: the compiler fills `maxPerTurn: 5` and generated fillers off, which can beat profile defaults. Not in the article.
- Start-up fillers with a welcome-first greeting: code read only.
- Live debug panel still has a **Voice Metrics** view (`DebugTabs.tsx`); the article uses the session view.
- `voice_latency_target` and tool `hints.latency`: no runtime reader found.
