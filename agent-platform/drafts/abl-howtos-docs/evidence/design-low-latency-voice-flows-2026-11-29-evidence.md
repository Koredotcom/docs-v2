# Evidence: design-low-latency-voice-flows (topic 17.7)

Date: 2026-11-29. Codebase: `abl-platform`, branch `hotfix_Artemis_1.10.3`. Draft: `reviews/design-low-latency-voice-flows-2026-11-29-draft.md`.

## Sources inspected

ABL reference (allowed): `voice.mdx`, `behavior-profiles.mdx`, `flow.mdx` (scoped streaming, gateway turn detection, per-turn endpointing, PARALLEL), `tools.mdx` (voice reply policy, result caching, hints), `lifecycle-and-hooks.mdx` (filler overrides), `agent-declaration.mdx` (EXECUTION properties, provider prompt caching).

Code:

- `apps/runtime/src/services/config/voice-latency-profile.ts`, `voice-latency-profile-status.ts`, `voice-latency-profile-seeding.ts`: profile id `customer_service_voice_low_latency_v1`, model routing defaults, compaction defaults, filler defaults, seeding on first voice channel.
- `apps/runtime/src/services/filler/types.ts` (`DEFAULT_VOICE_PIPELINE_FILLER_CONFIG`, `DEFAULT_FILLER_RUNTIME_CONFIG`), `filler/config.ts` (`resolveFillerConfig` precedence), `filler/message-pools.ts` (static filler order).
- `apps/runtime/src/services/runtime-executor.ts` (~11060: profile overlay, `inline_gather` default only when agent leaves it unset).
- `apps/runtime/src/services/llm/model-resolution.ts` (profile tier routing, `VOICE_LATENCY_MODEL_UNAVAILABLE`, reasoning defaults), `llm-timeout-policy.ts` (default 120,000 ms when `llm_timeout` is not authored), `packages/compiler/src/platform/constants.ts` (`DEFAULT_TOOL_TIMEOUT_MS` 30,000).
- `apps/runtime/src/services/voice/voice-provider-capabilities.ts` (native turn filler by provider), `korevg/voice-speculation-coordinator.ts` (speculation modes, tool calls rejected).
- `apps/runtime/src/observability/voice-trace.ts`, `voice-dead-air.ts`, `interaction-latency.ts`: timing breakdown and dead-air classes.
- `packages/shared/src/validation/project-runtime-config.ts` (`fillerConfigSchema`, `voiceLatencyConfigSchema`), `channel-recovery.ts` (hedge schema).
- `packages/shared-kernel/src/constants/trace-event-registry.ts` (voice trace event names).
- `apps/studio/src/components/settings/RuntimeConfigTab.tsx`, `VoiceLatencyProfileNotice.tsx`, `packages/i18n/locales/en/studio.json` (UI labels: Voice low-latency profile, Apply recommended defaults, Filler Settings, Stream speech, Voice gateway turn detection, Experimental Speculative Inference, Voice Metrics tab, Turn latency columns), `apps/studio/src/features/observatory/session-investigation-voice-projection.ts` (`VOICE_E2E_BANDS` 800 and 1,500 ms).
- `packages/compiler/src/platform/ir/compiler.ts` (~1869: `voice_latency_target_ms` lowering).

Tests and examples read: `channels/channel-connections-voice-latency-pin.integration.test.ts`, `korevg-voice-tool-boundary-filler.e2e.test.ts`, `runtime-owned-speech-korevg-openai-fillers.integration.test.ts`, `tool-result-cache-voice.e2e.test.ts` (tool cache `hit` on every voice mode, `data.cache.status`), `ablp-6072-korevg-prompt-cache-breakpoint.e2e.test.ts`, `korevg-turn-detection-levels.e2e.test.ts`, `examples/voice-bargein-repro-ablp2232/agents/collections_agent.agent.abl` (real authoring syntax).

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
| Voice low-latency profile (model tier, inline gather, compaction, fillers) | yes | `voice-latency-profile.ts`, seeding, `model-resolution.ts` | covered |
| Prompt caching (`prompt_cache_key`, `prompt_version`) | yes | `agent-declaration.mdx`; ABLP-6072 test | covered, with provider limits |
| Realtime native fillers (Gemini, Vertex, Nova Sonic default capable; OpenAI channel opt-in; Grok, Microsoft not) | yes | `voice-provider-capabilities.ts`; Studio strings | covered briefly in the realtime table; per-provider detail is out of scope (set on the realtime channel) |
| Speculative inference (Off, Observe, Warm, Speculate) | yes (experimental) | Studio strings; `voice-speculation-coordinator.ts` | covered in the settings table |
| Channel-recovery request hedging | yes | `channel-recovery.ts` schema; `session-llm-client.ts` ~4265 | covered in the settings table |
| `voice_latency_target` (ABL `EXECUTION`) | gap | Compiles to IR `voice_latency_target_ms` (500 scripted, 1,000 interactive). No runtime reader found. | covered as "not read; do not tune with it" |
| Tool hint `latency: fast/medium/slow` | gap | Documented as "for runtime scheduling". No runtime reader found. | same note |
| Background listening mode as a latency lever | no | Listening mode is a turn-taking choice, not a latency control in code | out of scope (see 17.4) |
| Speech vendor selection and STT endpointing numbers | yes (channel) | Studio string: managed defaults 600 ms endpointing, 1,500 ms utterance end | mentioned only as a channel setting; no numbers claimed in the article |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Profile resolution, filler precedence, timeout policy, cache hit test, dead-air classes read in code and tests | covered | Not run on a live call. |
| Required companion resources identified | `get_order_status`, `get_account_info`, `get_limit_info` are project tools; stated in the article | covered | Harness rejects `type: http` and `endpoint` inside agent `TOOLS` (see discrepancies), so examples declare signature only. |
| Referenced variables have sources | `order_id` and `account_id` are `GATHER` fields; `order`, `account`, `limits` are `AS` bindings | covered | None. |
| Fallback/failure/ambiguity behavior verified | Failed lookup branch in block 2 and `ON_FAILURE` in block 3; slow-timeout pairing sends the reader to 17.8 | covered | Block 2 loops on failure with no cap; the article tells the reader to add a limit (17.8). |
| Customer verification path defined | Voice Metrics, Turn latency, `voice_dead_air`, `tool_call` `cache.status` | covered | Studio bands are display colors only. |
| Production readiness checklist included | Checklist section | covered | None. |

## Example validation

Harness: `cd .../scratchpad/h && node v.mjs <files>` (parse plus compile, 1.10.3 source). Test files are in `.../scratchpad/agentC/`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`Order_Status_Voice`) | full-document | `node v.mjs ../agentC/l1.abl` | pass | none | kept |
| Block 2 (`Order_Status_Scripted`) | full-document | `l2.abl` | pass | none | kept |
| Block 3 (`Account_Summary_Voice`) | full-document | `l3.abl` | pass | none | kept |
| Block 4 (`Fast_Voice_Agent`, EXECUTION settings) | full-document (smallest agent) | `l4.abl` | pass | none | kept; model name left out on purpose |
| Block 5 (`Fast_Voice_Agent_Localized`, `filler_*_fr-CA`) | full-document (smallest agent) | `l5.abl` | pass | none | kept |

Probes that changed the article:

- First draft of block 1 used `type: http`, `endpoint`, `method` in agent `TOOLS`: harness error `TOOL_SCHEMA_HTTP_BINDING_MISSING` plus warning `E720` ("Implementation property not allowed in agent DSL TOOLS section"). Removed; tool is declared as a project tool.
- Tool without `parameters` description: warning `MISSING_PARAM_DESCRIPTION`. Fixed with a `parameters:` block.
- `n5.abl`: `eou_threshold: 0.95` is error `VOICE_INVALID_TURN_DETECTION` (allowed values 0.3 to 0.9 in 0.1 steps); `STREAMING` under `EXECUTION.voice` warns `VOICE_DELIVERY_KEY_IGNORED_PLACEMENT`; `llm_timeout: 500000` warns `AGENT_LLM_TIMEOUT_EXCEEDS_INTERACTIVE_CAP`.
- `n6.abl`: turn detection plus `END_OF_SPEECH_TURN_TYPE` warns `VOICE_TURN_DETECTION_WITH_END_OF_SPEECH`.

Final check: all 5 fenced blocks were re-extracted from the draft text and re-run (`agentC/final/a1..a5.abl`): zero errors, zero warnings.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Replaced reference-only claims with code reads (filler defaults, profile precedence, timeout defaults, cache test). Flagged two unread settings as gaps. | 4 |
| Depth of conceptual explanation | 3 | Added stage table, pipeline versus realtime table, filler and profile mechanics before examples. | 4 |
| Readability and usability | 4 | Tables over prose; answer first; examples after concept. | 4 |
| Coverage of examples | 3 | Added scripted, parallel, model/prompt, localized filler examples, all validated. | 4 |
| Search and discovery quality | 3 | Titles and headings use "low latency", "filler", "turn detection", "dead air", "Stream speech". | 4 |
| Completeness of workflow and failure modes | 3 | Timeout pairing, failed lookup branch, production checklist, troubleshooting table, link to 17.8. | 4 |
| Customer/partner self-service readiness | 3 | No repo paths in the body. Studio labels from the product UI. | 4 |
| Scenario comprehensiveness | 3 | All `yes` rows covered; `gap` rows stated. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | See sources. Parser/type read was limited to harness runs and the reference; compiler lowering of `voice_latency_target` read directly. |
| Synonyms and neighbors searched? | pass | Searched `latency`, `filler`, `streaming`, `turn_detection`, `eou`, `endpoint`, `speculat`, `cache`, `hedge`, `timeout`. |
| All authoring styles, shorthands, defaults? | pass | Authored (ABL), project (Runtime Config), channel (Studio). Defaults for filler, timeouts, turn detection, cache TTL (60,000 default is in the reference; the example sets 30,000). |
| Optional helpers vs required config distinguished? | pass | Article says each lever is optional and trades speed for accuracy. |
| Reasoning-layer free-form guidance covered? | pass | Short instructions are covered by 17.1; this article points there. |
| Preferred pattern shown as only pattern? | pass | Scripted, parallel, reasoning, profile and channel settings all shown. |
| Another supported way not mentioned? | pass | Realtime native fillers per provider and Genesys filler scope are not detailed (out of scope; channel-specific). |
| "Are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Defaults and precedence are from code. Realtime limits stated. Timeouts and cache are production-safe. | Block 2 fail loop is flagged and sent to 17.8. |
| Senior content writer | ready | Answer first, tables, short sentences, no internal paths. | None. |
| Product manager/customer enablement | ready | A tester can follow Verification without code. Clear separation of ABL and Studio settings. | None. |

## Open gaps and doc-vs-code discrepancies

1. `voice_latency_target` and tool `hints.latency`: no runtime consumer found by grep in `apps/runtime/src`. The reference describes both as tuning inputs. The article tells readers not to rely on them. Confirm with the owning team before publish.
2. Reference shows `type: http`, `endpoint`, `method` inside agent `TOOLS`. The 1.10.3 harness rejects them in an agent file (`TOOL_SCHEMA_HTTP_BINDING_MISSING`, `E720`). Project tools own the binding. The reference should say so.
3. Existing HowTo `configure-agent-execution-settings` states `llm_timeout` default 120,000 ms. Code agrees (`llm-timeout-policy.ts`). The compiler constant `DEFAULT_LLM_TIMEOUT_MS` (30,000) is not used at runtime when the value is not authored. Not a conflict, but easy to misread.
4. Studio UI text says a filler follow-up gap runs 800 to 3,000 ms; profile default 1,200 ms. The article does not quote the range.
5. Studio end-to-end bands (800 and 1,500 ms) are display colors. The article says so.
6. Not run on a live call or a live Studio. UI labels come from the English locale file.
