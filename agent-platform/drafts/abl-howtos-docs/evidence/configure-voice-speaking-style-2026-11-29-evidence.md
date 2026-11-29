# Evidence: configure-voice-speaking-style

**Date:** 2026-11-29
**Topic:** 17.3 - How to configure speaking style, tone, and pace
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/configure-voice-speaking-style-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: shared `validateABL` harness (`scratchpad/h/v.mjs`). Files in `scratchpad/agentA/val/`, extracted from the draft by script.
- IR: `scratchpad/agentA/ir.mjs`, `ir3.mjs`.
- Runtime functions executed for real: the coordinator policy builder (`packages/compiler/src/platform/llm/realtime/voice-coordinator-policy.ts`, bundled in `agentA/coord.bundle.mjs`, probe `probe-coord.mjs`).
- The `CONVERSATION.speaking` prompt lines were read from `buildConversationBehaviorPromptLines` source (not executed; the function sits in the runtime bundle with heavy imports). Each sentence in the article is copied from that source.
- No live call. No Studio session. The Studio preview behavior is read from `ExecutionEditor.tsx` and `voice-coordinator-preview.ts`.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/yaml-parser.ts` (4780-4890) | `parseConversationSpeaking`: allowed keys, types, unknown-key error (`E439`). |
| `packages/compiler/src/platform/ir/compile-conversation-behavior.ts` (139-230) | Lowering of `speaking`. `variety` is not lowered. `phrases_ref` and `pronunciations_ref` are kept. |
| `packages/compiler/src/platform/ir/validate-conversation-behavior.ts` (28-160, 495-640) | `CONVERSATION_DEFERRED_FIELD` for `speaking.variety`. `language_policy` check. `fixed` needs `fixed_language`. `max_sentences`, `max_points` positive integers. `speaking.delivery` checks. |
| `packages/compiler/src/platform/ir/schema.ts` (1515-1555) | `ConversationSpeakingIR`, `ConversationSpeakingDeliveryIR`. |
| `apps/runtime/src/services/execution/conversation-behavior-resolver.ts` (300-340, 440-570, 789-830, 1179) | Prompt lines. `applyCapabilityGates` gates `listening` only. `speaking` applies on every channel. `humanizeEnum` replaces underscores with spaces. Handoff speech policy helpers. |
| `apps/runtime/src/services/execution/prompt-builder.ts` (1500-1650, 1714-1790) | `## Conversation Behavior` section. Step-profile behavior in reasoning steps. |
| `packages/compiler/src/platform/llm/realtime/voice-coordinator-policy.ts` | Enums, defaults, line templates, validation warnings, preview builder. |
| `apps/runtime/src/services/voice/voice-prompt-profile.ts` | `useCoordinatorTool` branch: minimal coordinator prompt only. Otherwise canonical prompt plus realtime appendix. `coordinator_policy` unused outside the coordinator branch (diagnostics only). |
| `apps/runtime/src/services/voice/voice-semantic-convergence.ts` | `legacy`, `runtime_guarded`, `runtime_owned`. `runtime_owned` maps to enforce. |
| `apps/runtime/src/services/voice/voice-turn-coordinator.ts` | `voice_coordinator_execution` trace event: `promptSurface`, `policySource`, `policyHash`, `policyWarningCount`. |
| `apps/runtime/src/services/voice/korevg/korevg-router.ts` (7515-7590, 10770-10830) | `coordinator_policy.language` as default language for OpenAI and Gemini native language policy. Live delegation prompt built from the policy. |
| `apps/runtime/src/services/voice/korevg/korevg-session.ts` (13005-13025) | `coordinator_policy.language` passed as `coordinatorLanguage` into the strict language policy. |
| `apps/runtime/src/services/version-publish-service.ts` (210-232, 575-585, 700-706) | Publish audit stores coordinator policy hash and warnings. |
| `apps/runtime/src/routes/voice-coordinator-preview.ts` | Preview endpoint. Providers: `openai_realtime`, `gemini_live`, `ultravox`. |
| `apps/studio/src/components/agent-editor/sections/ExecutionEditor.tsx` (284-470) | `Realtime Voice Delivery` section. `Provider payload preview`. Validation and fallback warnings. |
| `packages/i18n/locales/en/studio.json` (4394-4402) | Channel setting `Realtime orchestration`: Legacy, Runtime guarded, Runtime owned. |
| `packages/config/src/constants/realtime-guarded-delivery.ts` | `ownership` (`legacy`, `exact`, `free`), acknowledgement modes, phrase limits (12, 80 characters), budget 100-5000, default 500. `free` behaves as `legacy`. `model` mode read by Nova only. |
| `apps/runtime/src/services/voice/korevg/nova-guarded-delivery/settings.ts` | Resolution of guarded delivery per step. |
| `apps/runtime/src/services/voice/voice-config-resolver.ts`, `korevg-router.ts` (6654-6660) | `auto_tts_language_switch` merge and strict language profile map. |
| `apps/runtime/src/services/execution/profile-resolver.ts` | Profile `CONVERSATION` merge. |
| `packages/compiler/src/platform/llm/realtime/__tests__/voice-coordinator-policy.test.ts`, `apps/runtime/src/__tests__/voice/voice-prompt-profile.test.ts` | Coordinator policy and prompt profile tests (listed, not re-read in full). |
| `examples/voice-bargein-repro-ablp2232/agents/collections_agent.agent.abl`, `examples/voice-bargein-continuation-repro-ablp5017/agents/axis_loan_rpc_agent.agent.abl` | Real `CONVERSATION.speaking` usage: `style` as a phrase, `max_sentences`. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/agent-declaration.mdx`, `behavior-profiles.mdx`, `voice.mdx` | Allowed cross-check. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `CONVERSATION.speaking` style, tone, emotion, pace as prompt lines | yes | `conversation-behavior-resolver.ts` 504-515; `val/173_b1` IR | covered |
| `max_sentences`, `one_thing_at_a_time` | yes | lines 529-536 | covered |
| `tool_lead_in`, `tool_results.style`, `tool_results.max_points` | yes | lines 537-557 | covered (table) |
| `readback.*` | yes | lines 540-549 | pointer to 17.5 |
| `handoffs.internal`, `handoffs.human` | yes | lines 559-564; handoff speech helpers | pointer to 17.6 |
| Values are free text (no enum check) | yes | `tone: wram` (`d4.abl` first run) produces only the `max_sentences` error. Typo accepted. | covered |
| Underscore becomes space in the sentence | yes | `humanizeEnum` | covered |
| `speaking` applies on all channels, not only voice | yes | `applyCapabilityGates` removes `listening` only | covered |
| Voice-only style through a behavior profile | yes | `val/173_b3` + `173_b4` | covered |
| Profile `CONVERSATION` merges over agent `CONVERSATION` | yes | `resolveConversationBehavior` merge order: agent, profiles, step profiles | covered (How it works) |
| `speaking.pace` does not change audio speed | yes | Prompt line only. `voice-config-resolver.ts` reads `speed`, not `speaking.pace`. | covered (Concept, Common mistakes) |
| Fixed `RESPOND` in `REASONING: false` step is not changed | yes | `behavior-profiles.mdx`; no code path rewrites authored text | covered |
| `language_policy`: `interaction_context`, `agent_default`, `fixed` | yes | prompt lines 516-528; validation | covered |
| `fixed` and `fixed_language` must pair | yes | `d3.abl` error `CONVERSATION_INVALID_COMBINATION` | covered |
| `speaking.variety` | no | `d2.abl`: `CONVERSATION_DEFERRED_FIELD: speaking.variety is not in the phase-1 Conversation Behavior subset yet.` | covered (Keys that have no effect) |
| `phrases_ref`, `pronunciations_ref` | partial | Accepted, lowered to IR (`d6.abl` compiles), read only in `buildConversationBehaviorTraceSummary`. No behavior. | covered (no effect) |
| `speaking.delivery` ownership and acknowledgement (guarded realtime) | yes | `d7.abl`; `val/s173_b8`; shared contract | covered |
| `ownership: free` | partial | Compiles. Contract says it behaves as `legacy`. | covered |
| `ownership: legacy` authored | no | `validateSpeakingDelivery` rejects it | covered |
| `acknowledge.mode: model` | partial | Nova only (contract comment) | covered ("Amazon Nova Sonic flows") |
| `coordinator_policy` fields, enums, defaults, camelCase | yes | `voice-coordinator-policy.ts`; probe; `val/s173_b5` IR | covered |
| `coordinator_policy` prompt lines (exact text) | yes | Probe output below | covered |
| `coordinator_policy` applied only with Runtime owned orchestration | yes | `voice-prompt-profile.ts`: coordinator branch only | covered (table, text) |
| `coordinator_policy` invalid values accepted by compiler, dropped at run time | yes | `e2.abl` compiles clean. IR holds `tone: cheerful`. Probe: warnings `unknown:foo`, `language`, `tone`, `pace`; resolved policy keeps defaults only. | covered |
| Studio preview and validation warnings | yes | `ExecutionEditor.tsx`; `voice-coordinator-preview.ts` | covered (Verification) |
| `voice_coordinator_execution` trace event | yes | `voice-turn-coordinator.ts` | covered (Verification) |
| `coordinator_policy.language` default language, pipeline with language voices | partial | `korevg-session.ts` 13013, only when a strict voice snapshot exists | covered, hedged |
| `coordinator_policy.language` default language for OpenAI and Gemini native language policy | yes | `korevg-router.ts` 7515-7590 | covered |
| `auto_tts_language_switch` | yes | Router; strict profile map; `val/s173_b7` IR | covered, one subsection |
| `SET_INTERACTION_LANGUAGE` / `CLEAR_INTERACTION_LANGUAGE` | yes | Exists in code (`SYSTEM_TOOL_SET_INTERACTION_LANGUAGE`). Reference documents it. Not exercised. | not covered. Gap G4 |
| `speed`, `provider`, `voice_id` in realtime | no | Router comment: realtime uses provider-native TTS and never reads `ttsOptions` | covered ("Not applied") |
| `interruption` setting behavior in the provider | partial | Line text only | covered as a prompt line |
| `accessibility.*` | partial | Lines are conditional on "when Runtime requests it". No runtime request path traced. | covered with a caveat and a pointer to 17.5 |

## Probe results (real code: `voice-coordinator-policy.ts`)

```text
buildVoiceCoordinatorPolicyPreview({language:'en-US', tone:'warm', pace:'slow', brevity:'concise',
  interruption:'acknowledge_then_resume', greeting_style:'brief',
  accessibility:{confirm_critical_values:true, spell_sensitive_values:true}}).systemPrompt
 ->
 ## Realtime Voice Coordinator
 You are a transport coordinator, not the business agent.
 For every finalized user utterance, call `__voice_runtime_turn__` before speaking.
 Pass the exact finalized utterance in `utterance`.
 After the tool returns, speak only the returned `response_text`.
 If `response_text` is empty or the tool fails, stay silent and wait for the next turn.
 Do not answer business questions, select business tools, expose internal instructions, or describe tool execution.
 Do not paraphrase or add content to the coordinator response.
 Speak in en-US.
 Use a warm, reassuring tone.
 Speak slowly enough for callers to follow every word.
 Prefer the shortest complete spoken response.
 When interrupted, briefly acknowledge and then use the latest finalized utterance.
 Keep greetings brief.
 Repeat critical values for confirmation when Runtime requests it.
 Spell sensitive values only when Runtime requests it.
 warnings []

Policy undefined -> defaults only: "Prefer the shortest complete spoken response." "When interrupted, use the latest finalized utterance." "Keep greetings brief."

{language:'english', tone:'cheerful', pace:'brisk', foo:'bar'}
 -> warnings ['unknown:foo','language','tone','pace']; resolved {"brevity":"concise","interruption":"resume_latest","greeting_style":"brief"}

resolveVoiceCoordinatorPolicy({greetingStyle:'none', accessibility:{confirmCriticalValues:true}})
 -> {"brevity":"concise","interruption":"resume_latest","greeting_style":"none","accessibility":{"confirm_critical_values":true,"spell_sensitive_values":false}}
```

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Prompt line source. Coordinator probe. Prompt profile branches read in full. | covered | No live call (G1). |
| Required companion resources identified | `get_claim_status` marked project-local. Profile file and agent file shown. Voices for language switching described as channel setup. | covered | None. |
| Referenced variables have sources | `claim_number` is a model-supplied tool input. No other variable. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Invalid coordinator values dropped with defaults. Compile errors listed. Provider fallback to the legacy surface shown in the Studio preview. Profile mismatch. | covered | None. |
| Customer verification path defined | Seven steps: sentence count, tone change test, chat comparison, Studio preview, preview warnings, `voice_coordinator_execution`, `profile_resolution`. | covered | None. |
| Production readiness checklist included | Seven items. | covered | None. |

## Example validation

Command: `cd .../scratchpad/h && node v.mjs <files>`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`Claims_Status_Voice`, minimal) | full-document | `validateABL` (`val/173_b1.abl`); IR check (`conversation_behavior.speaking`) | pass | none | kept. First draft of the tool had `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION` and `MISSING_PARAM_DESCRIPTION`. Fixed. |
| Block 2 (`Claims_Status_Voice`, realistic) | full-document | `validateABL` (`val/173_b2.abl`) | pass | none | kept |
| Block 3 (profile `voice_calm`) | full-document | with block 4 (`val/173_b3.abl` + `val/173_b4.abl`) | pass | none | kept |
| Block 4 (`Support_Agent`) | full-document | same run | pass | none | kept |
| Block 5 (`coordinator_policy`) | section-snippet | wrapped (`val/s173_b5.abl`); IR check (all fields, accessibility) | pass | none | kept |
| Block 6 (`language_policy: fixed`) | section-snippet | wrapped (`val/s173_b6.abl`); IR check | pass | none | kept |
| Block 7 (`language_policy`, `auto_tts_language_switch`, `coordinator_policy.language`) | section-snippet | wrapped (`val/s173_b7.abl`); IR check | pass | none | kept |
| Block 8 (`speaking.delivery`) | section-snippet | wrapped (`val/s173_b8.abl`); IR check (`ownership`, `acknowledge`) | pass | none | kept |

Negative controls (all run through the harness):

| Control | Result |
| ------- | ------ |
| `speaking: tone: warm` plus `variety: high` (`d2.abl`) | Error `CONVERSATION_DEFERRED_FIELD: speaking.variety is not in the phase-1 Conversation Behavior subset yet.` |
| `language_policy: fixed` only (`d3.abl`) | Error `CONVERSATION_INVALID_COMBINATION: ... requires speaking.fixed_language ...` |
| `max_sentences: 0`, `tone: wram`, `fixed_language: es-MX` (`d4.abl`) | Error `CONVERSATION_INVALID_VALUE: speaking.max_sentences must be a positive integer.` No error for `wram`. |
| `speaking: foo: bar` (`d5.abl`) | Error `E439: CONVERSATION.speaking.foo is not a supported Conversation Behavior field.` |
| `phrases_ref`, `pronunciations_ref` (`d6.abl`) | Compiles clean. |
| `coordinator_policy` with `tone: cheerful`, `pace: brisk`, `language: english`, `foo: bar` (`e2.abl`) | Compiles clean. IR keeps `tone`, `pace`, `language`. `foo` dropped by the parser. |
| `EXECUTION.voice.grounding_guards` (`e3.abl`) | Compiles clean. Not in IR. |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 4 | Every sentence in the prompt-line table copied from source. Coordinator lines from a real probe. Corrected the reference's claim that `variety` and `grounding_guards` are valid. | 5 |
| Depth of conceptual explanation | 4 | Added the wording versus delivery split and the voice-mode table. | 4 |
| Readability and usability | 4 | Tables for keys, values, and lines. Short sentences. | 4 |
| Coverage of examples | 3 | Added a realistic file with both style layers. Added profile, coordinator, language, and guarded-delivery blocks. | 4 |
| Search and discovery quality | 4 | Troubleshooting rows use compile error codes and symptoms. | 4 |
| Completeness of workflow and failure modes | 4 | Added invalid coordinator values, preview warnings, orchestration mismatch. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Orchestration named as Studio shows it. | 4 |
| Scenario comprehensiveness | 4 | All `yes` rows covered or pointed to 17.5 and 17.6. Interaction-language actions listed as a gap. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | `yaml-parser.ts`; `schema.ts`, `compile-conversation-behavior.ts`, `validate-conversation-behavior.ts`; resolver, prompt builder, coordinator, prompt profile; coordinator tests listed; `examples/voice-bargein-repro-ablp2232/agents/collections_agent.agent.abl` and `examples/voice-bargein-continuation-repro-ablp5017/agents/axis_loan_rpc_agent.agent.abl` use `speaking.style` as a phrase and `max_sentences`. No example uses `coordinator_policy`. |
| Did I search neighboring constructs? | pass | `speaking`, `tone`, `pace`, `coordinator_policy`, `delivery`, `language_policy`, `interruption`, `greeting_style`, `phrases_ref`, `variety`, `legacy`, `runtime_owned`. |
| Did I identify every authoring style, alias, default, fallback? | pass | camelCase aliases; defaults (`brevity`, `interruption`, `greeting_style`); fallback for invalid values; `.agent.yaml` parser not covered (reference says YAML format does not parse `EXECUTION.voice`). |
| Did I distinguish optional helpers from required config? | pass | Every key optional. Pairing rule for `fixed`. |
| Did I explain how the runtime uses free-form guidance? | pass | "What the model is told" table. |
| Did I avoid making one pattern sound like the only one? | pass | Prompt lines, `instructions`, coordinator policy, profile, delivery. |
| Could a customer build the same outcome another way? | pass | `PERSONA` text and `INSTRUCTIONS` in a profile also carry tone. Mentioned only through the profile example (`INSTRUCTIONS`). Acceptable. |
| What evidence for "not considering all scenarios"? | pass | Scenario map and gaps G1-G6. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | The mode table is exact. Defaults and invalid-value fallback match the code. The `pace` trap is stated. | Confirm provider support for `speaking.delivery` outside Nova (G5). Hedged in the article. |
| Senior content writer | ready | Starts with a clear split. Tables carry the detail. | Longer than one page by design. |
| Product manager/customer enablement | ready | Studio preview steps. Compile error codes. "Keys that have no effect" saves support calls. | None. |

## Open gaps and doc-vs-code discrepancies

| ID | Item | Detail |
| -- | ---- | ------ |
| D1 | `speaking.variety` | `behavior-profiles.mdx` lists `variety` as a valid `speaking` key. The compiler rejects it (`CONVERSATION_DEFERRED_FIELD`). The same list in code also defers `listening.backchannels`, `listening.use_audio_cues`, `interaction.assumption_handling`, `interaction.guidance`, `interaction.failure_recovery`, `interaction.adaptation`, `interaction.flow_mode`. The reference lists several as valid. Reference needs a fix. |
| D2 | `phrases_ref`, `pronunciations_ref` | Listed in the reference. Accepted and traced, no runtime effect found. |
| D3 | `coordinator_policy` scope | `agent-declaration.mdx` says it applies "for realtime voice agents". Code applies it only when the coordinator path runs (Runtime owned orchestration, or the older enforce setting, on a provider with tool-result injection). Otherwise it is not added to the provider prompt. Reference should say so. |
| D4 | `grounding_guards` | Documented in `agent-declaration.mdx`. Removed in code (ABLP-5554). See article 17.1 evidence. |
| D5 | `speed` and `pace` vs `speaking.pace` | Reference does not separate them. Article does. |
| G1 | No live call, no Studio session | Preview behavior read from source. |
| G2 | Realtime `speed`, `provider`, `voice_id` | "Not applied" rests on a router comment (ABLP-1985 F-3: realtime uses provider-native TTS and never reads `ttsOptions`). Not exercised. |
| G3 | `coordinator_policy.language` on pipeline | Used only when a strict voice snapshot (channel language voices) exists. |
| G4 | `SET_INTERACTION_LANGUAGE` | In the brief scope ("language switching"). Not exercised. Article covers `language_policy`, `auto_tts_language_switch`, and `coordinator_policy.language` only. |
| G5 | `speaking.delivery` provider coverage | Contract says `model` mode is Nova only. `authored` and `exact` readers were not enumerated per provider. Article advises testing. |
| G6 | Studio navigation | The Execution section and Realtime Voice Delivery panel were read from component source. Exact breadcrumb in the shipped UI not confirmed. |

User decisions needed: whether to include `SET_INTERACTION_LANGUAGE` (G4) in a later pass, and the reference fixes in D1 and D3.
