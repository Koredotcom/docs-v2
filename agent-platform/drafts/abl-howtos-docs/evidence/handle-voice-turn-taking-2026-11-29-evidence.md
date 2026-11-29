# Evidence: handle-voice-turn-taking

**Date:** 2026-11-29
**Topic:** 17.4 - How to handle barge-in, pauses, and unclear audio
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/handle-voice-turn-taking-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only, branch head `211196a5720`)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: `validateABL` (parse + compile) from `packages/compiler/src/platform/ir/validate-ir.ts`, bundled from the 1.10.3 source. Command: `cd .../scratchpad/h && node v.mjs <file>.abl [more.abl]`.
- Test files: `.../scratchpad/agentB/` (`t44_*.abl`, `neg/*.abl`). The draft blocks were re-extracted and re-run from the draft itself (`art44/block1-8.abl`).
- Expression check: `resolveValueDual` bundled from `dual-evaluator.ts` (used only in 17.5).
- No live call was placed. Runtime behavior rests on code reading and on the named tests. Realtime behavior is code-read only.

## Sources inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/yaml-parser.ts` (4780-5200) | `CONVERSATION.listening` keys, sub-block keys, unknown-key handling, tolerated keys. |
| `packages/core/src/parser/agent-based-parser.ts` (1980, 11892-11905, 12712-12745, 13200-13260) | ABL `CONVERSATION:` section is YAML-loaded; `LISTENING` in `VOICE` error; step `VOICE` handling. |
| `packages/core/src/types/agent-based.ts` (60-330) | `ConversationListeningAST`, `VoiceConfigAST`, limits constants. |
| `packages/compiler/src/platform/ir/compile-conversation-behavior.ts` | Lowering of listening keys to IR; barge-in synonym canonicalization. |
| `packages/compiler/src/platform/ir/validate-conversation-behavior.ts` | Deferred-field errors, barge-in warnings, background-mode warnings, phrase checks, no-input checks, ranges. |
| `packages/shared-kernel/src/types/voice-barge-in-policy.ts` | Barge-in and `on_overlap` vocabularies; resolution order. |
| `apps/runtime/src/services/execution/conversation-behavior-resolver.ts` | Turn default, `on_pause` to ms, prompt lines for listening and interaction keys, back-channel and hold resolution, defaults (30000 ms, 2 holds). |
| `apps/runtime/src/services/execution/prompt-builder.ts` (1600-1660, 1735-1775) | `## Conversation Behavior` prompt section. |
| `apps/runtime/src/services/voice/end-of-speech-timeout.ts` | Preset timeouts, 100 to 5000 ms range, resolution order of sources. |
| `packages/config/src/constants/speech-timeout-policy.ts` | Provider bounds for pause timeouts (Microsoft, Deepgram Flux, Soniox). |
| `apps/runtime/src/services/voice/korevg/korevg-router.ts` (8440-8620, 9355-9395, 25865-25930) | Pause timeout bootstrap, turn detection, OpenAI realtime interrupt and per-question silence. |
| `apps/runtime/src/services/voice/korevg/korevg-session.ts` (6255-6330, 8640-8700, 9030-9110, 12018-12040, 24940-24990, 33795-33830) | Per-turn apply of listening config, mode settle, below-confidence no-input, hold handling, trace events. |
| `apps/runtime/src/services/voice/hold-detection.ts`, `backchannel.ts` | Exact whole-utterance phrase matching, per-locale hold sets. |
| `apps/runtime/src/services/voice/stt-min-confidence.ts` | Channel-over-project precedence, zero sentinel, fail-open rules, strict `<`. |
| `apps/runtime/src/services/voice/korevg/openai-realtime-turn-detection-controller.ts`, `openai-no-interrupt-window.ts` | OpenAI realtime question-silence layer and no-interrupt window. |
| `packages/shared/src/validation/project-runtime-config.ts` (1930-1990) | Caller hold bounds and limit actions. |
| `apps/runtime/src/__tests__/conversation-behavior-resolver.test.ts` | `on_pause: wait_briefly` gives 800 ms; inert back-channel and hold without phrases; defaults. |
| `apps/runtime/src/__tests__/channels/korevg-backchannel-hold.e2e.test.ts` | "okay" dropped; "yes but stop" kept; "I can't hold on any longer" kept; exact hold phrase silent; locale isolation. |
| `apps/runtime/src/__tests__/channels/korevg-listening-barge-in-*.e2e.test.ts`, `korevg-no-input*.e2e.test.ts`, `ablp-7261-no-input-check-in.e2e.test.ts` | Listening mode, scoped barge-in, no-input behavior. Read for scenario shape only. |
| `examples/voice-bargein-repro-ablp2232/`, `examples/voice-bargein-continuation-repro-ablp5017/` | Real agent authoring of `on_caller_backchannel`, `on_hold`, `barge_in_continuation`, `on_pause`, `on_no_input`. |
| `agent-platform/abl/reference/voice.mdx`, `behavior-profiles.mdx`, `flow.mdx`, `lifecycle-and-hooks.mdx` | Allowed reference. Code wins on conflict (see discrepancies). |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Agent-wide barge-in `listening.barge_in` allow or disallow | yes | `voice-barge-in-policy.ts`; harness n3, n7, n8 | covered |
| Barge-in synonyms (`enabled`, `off`, `deny`) | yes, warning | `CONVERSATION_BARGE_IN_SYNONYM` (harness n8) | covered |
| Unknown `barge_in` value | yes, ignored with warning | `CONVERSATION_BARGE_IN_UNKNOWN_VALUE` (n7) | covered |
| `on_overlap` as barge-in default | yes | `parseOverlapInterruptionPolicy`; harness t44_projdef | covered |
| Unknown `on_overlap` value (`deny`) | yes, silent | harness n9: no diagnostic; runtime ignores | covered as mistake |
| Scoped `BARGE_IN` on step, reply, field | yes | harness t44_flow, g1, g2, g4; `resolveScopedBargeInPolicy` | covered |
| Bare step `BARGE_IN` invalid value | yes, silent | harness f1: no diagnostic. In `VOICE` block it errors (g2) | covered as mistake |
| `BARGE_IN` under `EXECUTION.voice` | yes, ignored with warning | harness f7 `VOICE_DELIVERY_KEY_IGNORED_PLACEMENT` | covered (placement rule) |
| Listening mode `background` / `turn_taking` | yes | parser enum; harness t44_tt, n17; `emitCallListeningModeResolved` | covered |
| `LISTENING` in a `VOICE` block | yes, error | harness f3 | covered (explained in "How it works") |
| Background plus disallow warning | yes | harness n3 | covered |
| Back-channel with `turn_taking` warning | yes | harness n4 | covered |
| `on_caller_backchannel` phrases, exact whole-utterance match | yes | `backchannel.ts`; e2e test names | covered |
| Back-channel `max_duration_ms` | yes, no effect, warning | harness n5 | covered (mistakes table) |
| Gateway back-channel verdict without authored phrases | yes | reference `voice.mdx`; e2e test "ABLP-7330" | not covered (platform-side behavior, no authoring action) |
| `on_hold` phrases, `grace_ms`, `max_holds`, `suppress_response` | yes | `hold-detection.ts`; session 9030-9110, 33795-33830; harness t44_bc | covered |
| `on_hold.phrases_by_locale` | yes | harness b1 compiles in ABL | covered |
| Backchannel and hold phrase overlap | yes, error | harness n10 | covered |
| Inert enabled block with no phrases | yes, warning | harness n11, n12 | covered |
| `barge_in_continuation` and limits | yes | harness n16; `CONVERSATION_BARGE_IN_CONTINUATION_LIMITS` | covered |
| `on_pause` word mapping 800/1500/2500 ms | yes | `parsePauseTimeoutMs`; test `pauseTimeoutMs: 800` | covered |
| `on_pause` unknown text | yes, 1500 ms, no diagnostic | harness n6; resolver default branch | covered |
| `END_OF_SPEECH_TURN_TYPE` presets | yes | `end-of-speech-timeout.ts` | covered |
| `END_OF_SPEECH_TIMEOUT_MS` explicit, 100 to 5000 | yes | same; harness f6 (out of range silent) | covered |
| `TURN_DETECTION` enabled, `eou_threshold` 0.3 to 0.9 | yes | harness f5 error text; t44_pause | covered |
| Turn detection plus end-of-speech hint warning | yes | harness f4 | covered |
| Channel `speechTimeout` | yes | `normalizeSpeechTimeoutMs` in router 8484 | out of scope (channel setting in Studio); `on_pause` overrides it |
| `on_no_input` static, `timeout_ms`, `max_retries`, messages | yes | harness t44_min, n13, n14 | covered |
| `on_no_input` dynamic mode | yes, pipeline only | `ablp-7261` test; router `dynamic_unsupported` | covered (one line) |
| `on_exhausted` hangup, transfer, custom, hook | yes | parser `NO_INPUT_EXHAUSTED_ACTION_WORDS`; harness n15, h1 | covered |
| `on_no_input_exhausted` hook, no `RESPOND` | yes | harness h1 `NO_INPUT_HOOK_RESPOND_UNSUPPORTED` | covered |
| Step `VOICE: ON_NO_INPUT` | yes | harness t44_silence; f2 error for wrong placement | covered |
| Project `voiceNoInput` default | yes | reference `behavior-profiles.mdx`; not re-read in code | covered (one paragraph; see G8) |
| `sttMinConfidence` discard as no input | yes | `stt-min-confidence.ts`; session 8645 | covered |
| Field `ASR:` vocabulary and silence wait | yes | harness t44_unclear | covered |
| `on_unclear_audio`, `on_self_correction` | yes, prompt text only | resolver 572-583; `onUnclearAudio` has no consumer outside tests | covered |
| `interaction.repair.*` | yes, prompt text only | resolver `repair` prompt lines (rendered after `uncertainty`) | covered |
| `backchannels`, `use_audio_cues` | no, error | harness n1, n2 `CONVERSATION_DEFERRED_FIELD` | covered as mistake |
| Network caller hold (`callerHold`) | yes | `project-runtime-config.ts` 1930-1990; `caller-hold/` | cross-linked to 17.8 (owner) |
| Realtime: OpenAI per-question silence | yes | router 25865-25930; controller | covered (table) |
| Realtime: OpenAI authored-disallow no-interrupt window | yes (greeting) | `openai-no-interrupt-window.ts` header | covered (table, hedged) |
| Realtime: agent `barge_in` on OpenAI | no effect | router 9357 comment | covered (table) |
| Realtime: Gemini, Nova, Grok barge-in and VAD | gap | not read | not covered; hedged "test on your provider" |
| Profile-level listening overrides | yes | `resolveConversationBehavior` merge | not covered; belongs to `use-behavior-profiles-by-context` |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code paths above; e2e test names for back-channel, hold, no-input | covered | No live call run. See G1. |
| Required companion resources identified | `Card_Support` needs `Transfer_Desk` and `record_silence`; `Account_Verifier` needs `verify_account`; `Claim_Intake` needs `open_claim`; `Dig_Site_Locator` needs `create_ticket` | covered (each example names its project-local tools) | Tools are signature-only in the samples. |
| Referenced variables have sources | Each full-document example lists its variable sources | covered | None. |
| Fallback, failure, ambiguity behavior verified | Exhausted silence, hook, below-confidence, hold cap (`voice_hold_expired`) | covered | Failure-fallback detail is owned by 17.8. |
| Customer verification path defined | Seven-step call test with named trace events | covered | Event names read from code, not captured from a run. |
| Production readiness checklist included | Section present | covered | None. |

## Example validation

Run: `node v.mjs <file>`. All draft blocks were extracted from the draft and re-run.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Table_Booking` | full-document | parse + compile | pass | none | kept |
| Block 2 `Account_Verifier` | full-document | parse + compile | pass | none. First run warned `MISSING_PARAM_DESCRIPTION`; fixed with `= null` defaults. | kept |
| Block 3 `Claim_Intake` | full-document | parse + compile | pass | none | kept |
| Block 4 `Card_Support` | full-document | parse + compile with block 5 | pass | none. Alone it reports `INVALID_HANDOFF_TARGET` because `Transfer_Desk` is a separate file. First run warned `UNDEFINED_CONDITION_VAR`; fixed with a `MEMORY` entry. | kept |
| Block 5 `Transfer_Desk` | full-document | parse + compile | pass | none | kept |
| Block 6 `Loan_Terms_Agent` | full-document | parse + compile | pass | none | kept |
| Block 7 `Dig_Site_Locator` | full-document | parse + compile | pass | none. First run errored `GATHER_VALIDATION_RULE_REQUIRED` for `RETRY_PROMPT` without `validate`; lines removed. | kept |
| Block 8 `Terms_Reader` | full-document | parse + compile | pass | none | kept |
| Negative n1 to n17, f1 to f7, g1 to g4, h1, d1 | n/a (evidence only) | parse + compile | as expected | Diagnostics quoted in the scenario map and mistakes table. | kept as evidence |
| `on_hold.phrases_by_locale` (b1) | section-snippet in harness agent | parse + compile | pass | none | kept (see G3) |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Replaced reference-doc claims with code facts (800/1500/2500 ms, presets, hold defaults). Hedged realtime rows. | 4 |
| Depth of conceptual explanation | 4 | Added the decision table and the mode/precedence explanation before any example. | 4 |
| Readability and usability | 3 | Cut prose to tables. Moved realtime to one table. | 4 |
| Coverage of examples | 3 | Added silence-hand-off, slow-speaker, unclear-audio, turn-taking examples, each validated. | 4 |
| Search and discovery quality | 4 | Headings and troubleshooting use caller-facing wording ("keeps talking", "cuts off"). | 4 |
| Completeness of workflow and failure modes | 3 | Added hook failure rule, exhausted paths, hold cap, below-confidence path, mistakes table. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Project-local tools stated. | 4 |
| Scenario comprehensiveness | 3 | Added deferred keys, `on_overlap`, bare-key diagnostics gap, realtime table. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | See sources table. |
| Did I search neighboring constructs? | pass | Searched `barge`, `backchannel`, `on_hold`, `on_pause`, `END_OF_SPEECH`, `turn_detection`, `no_input`, `sttMinConfidence`, `callerHold`, `interrupt_response`. |
| Did I identify every authoring style, shorthand, legacy alias? | pass | Barge-in synonyms, `on_overlap`, bare vs `VOICE` step keys, camel/snake aliases noted in types. |
| Optional helpers vs required config distinguished? | pass | Article says phrases are required for back-channel and hold; guidance keys are prompt-only. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | Prompt-line behavior stated for `on_unclear_audio`, `on_self_correction`, `repair`, `on_pause` text. |
| Did I avoid making one pattern the only pattern? | pass | Three pause mechanisms; three silence scopes; two barge-in keys. |
| Could a customer build this another supported way? | pass | Profile-level listening overrides exist. They are out of scope here and belong to `use-behavior-profiles-by-context`. |
| What evidence for "are you not considering all scenarios"? | pass | Scenario map above lists 44 rows with harness or code evidence and the explicit gaps G1 to G8. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Mode and precedence rules match the code. Realtime hedged. Hook and handoff prerequisites stated. | Capture a live trace to confirm event names (G1). |
| Senior content writer | ready | Answer first, tables, short sentences, one example per variation. | None. |
| Product manager/customer enablement | ready | Decision table, test script, and symptom table let a partner self-serve. | None. |

## Open gaps and doc-vs-code discrepancies

- **G1.** No live call or trace capture. Trace event names (`voice_no_input_armed`, `voice_no_input_exhausted`, `voice_hold_detected`, `voice_hold_expired`, `voice_stt_below_confidence`, `voice_listening_mode_resolved`) come from `emitVoiceTraceEvent` calls in code.
- **G2. Doc vs code.** `behavior-profiles.mdx` lists `backchannels` and `use_audio_cues` as valid `listening` keys. Code rejects both with `CONVERSATION_DEFERRED_FIELD`. Code wins. The article warns against them.
- **G3. Doc vs code.** `behavior-profiles.mdx` says `on_hold.phrases_by_locale` is authored only in `.agent.yaml` and the legacy `.agent.abl` parser rejects it. The 1.10.3 ABL parser accepts it (harness b1). The article documents it.
- **G4. Doc vs code.** `voice.mdx` and `flow.mdx` say end-of-speech hints are ignored on realtime voice. Code applies per-question hints as `silence_duration_ms` on OpenAI realtime with server voice detection (router 25865-25930). The article states the code behavior for OpenAI and hedges the rest.
- **G5. Doc vs code.** `flow.mdx` says an invalid `BARGE_IN` or `STREAMING` is a diagnostic. A bare step-level key with an invalid value compiles clean (f1, g3). Inside a `VOICE` block it errors (g2). The article notes the bare form.
- **G6.** `on_caller_backchannel.max_duration_ms` is accepted and has no effect (warning `CONVERSATION_BACKCHANNEL_DURATION_CAP_IGNORED`). Covered in the mistakes table.
- **G7.** Barge-in continuation limits come from `CONVERSATION_BARGE_IN_CONTINUATION_LIMITS` (code). Covered in the article.
- **G8.** Project `voiceNoInput` and `voiceListening` defaults are taken from the reference. I did not re-read the project-config route code.
- **G9.** `on_unclear_audio` is compiled and resolved into `onUnclearAudio` on the voice runtime config, but no runtime consumer other than the prompt line was found. `on_overlap` is also prompt text plus the barge-in default.
- **G10.** Gemini, Nova, and Grok realtime turn-taking behavior was not read. The article says "test on your provider".
- **G11. Decision for the user.** The article names trace events and defaults (800, 1500, 2500, 650, 850, 1000, 1250, 1600, 30000, 2) that are code constants. Confirm you want constants in customer docs.
