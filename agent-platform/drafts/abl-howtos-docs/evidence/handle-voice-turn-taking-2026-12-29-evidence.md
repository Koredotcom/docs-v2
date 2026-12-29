# Evidence: handle-voice-turn-taking (refresh)

**Date:** 2026-12-29
**Topic:** 17.4 - How to handle barge-in, pauses, and unclear audio
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`). Previous article release `hotfix_Artemis_1.10.3`. Code read only.
**Draft:** `reviews/handle-voice-turn-taking-2026-12-29-draft.md`
**Reviewer:** independent agent, not the author. No live call was placed.

## Sources inspected

- Compiler and types: `flow-terminal-target.ts`, `validate-no-input-targets.ts`, `validate-secure-input-field-voice.ts`, `agent-based.ts` (continuation limits), harness runs.
- Shared: `voice-barge-in-policy.ts`, `filler-caller-speech.ts`, `project-runtime-config.ts` (silence actions).
- Runtime: `conversation-behavior-resolver.ts`, `end-of-speech-timeout.ts`, `stt-min-confidence.ts`, `expected-answer-shape.ts`, `turn-detection.ts`, `no-input-config.ts`, `bargein-continuation.ts`, `gateway-backchannel-verdict.ts`, `filler-caller-speech/eligibility.ts`, `korevg-filler-caller-speech.ts`, `secure-input-executor.ts`, `openai-realtime-barge-in-policy.ts`, parts of `korevg-session.ts` and `korevg-router.ts`.
- Tests (read, not run): filler e2e test list and kept-playing case; `korevg-listening-barge-in-background` and `-tt-states`.
- `examples/`: searched. Two voice barge-in repro folders; no `filler_caller_speech` example.
- Studio: filler settings form and strings; `content/abl-reference/full-specification.mdx` (generated product reference).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `listening.barge_in` allow / disallow | yes | `voice-barge-in-policy.ts` | covered |
| Barge-in synonyms (`enabled`, `off`, `deny`) | yes, warning | same file; harness `deny`, `off`, `enabled` | covered |
| Unknown `barge_in` | yes, warning, ignored | harness; `resolveListeningBargeInDefault` falls to `on_overlap`, then channel | covered (corrected) |
| `on_overlap` as default; unknown value silent | yes | `voice-barge-in-policy.ts`; harness `deny` | covered |
| Scoped `BARGE_IN` (reply, template, field, tool policy, step) | yes | Studio full specification; invalid `VOICE` value errors in harness; bare step value silent | covered |
| Channel welcome barge-in | yes | full specification; `greetingChannelWelcomeBargeIn` | covered (added) |
| Derived `background`: earlier `disallow` line interruptible | yes | e2e `korevg-listening-barge-in-background` | covered (added; example fixed) |
| Mode `background` / `turn_taking`; channel, agent, derived | yes | full specification; harness `LISTENING` in `VOICE` errors | covered |
| `turn_taking` with `allow` is interruptible | yes | `korevg-session.ts:12225`; tt-states e2e header | covered (was wrong) |
| `on_caller_backchannel` phrases | yes | harness warnings; full specification | covered |
| Gateway back-channel verdict, no phrases, any mode | yes | `gateway-backchannel-verdict.ts` | covered |
| `max_duration_ms` no effect | yes, warning | harness | covered |
| `on_hold` phrases, `grace_ms`, `max_holds`, `suppress_response` | yes | resolver defaults; `korevg-session.ts:10740`, `:40705` | covered |
| `phrases_by_locale` | yes | harness compile | covered |
| Same phrase in both lists; blocks without phrases | error; warning | harness | covered |
| `barge_in_continuation`, default on, limits | yes | `bargein-continuation.ts:32`; `agent-based.ts:176` | covered |
| Project `voiceBargeInContinuation` | yes | `bargein-continuation.ts:282` | out of scope (project tuning of the same keys) |
| `on_pause` 800 / 1500 / 2500 | yes | `parsePauseTimeoutMs`; harness unknown value silent | covered |
| `END_OF_SPEECH_TURN_TYPE`, `_TIMEOUT_MS` 100 to 5000 | yes | `end-of-speech-timeout.ts`; harness 9000 silent | covered |
| `TURN_DETECTION`, `eou_threshold`; channel setting | yes | `turn-detection.ts`; harness; full specification | covered (channel added) |
| Expected digit count hint | yes | `expected-answer-shape.ts` | covered |
| `filler_caller_speech` four modes and path support | yes | `filler-caller-speech.ts` matrix; resolver | covered |
| Filler judge required | yes | `eligibility.ts` header | covered |
| Filler stops without gateway turn detection, even `smart` | yes, UI text | Studio `mode_smart_help`, `notes.turn_detection`; no runtime test found | covered |
| `on_no_input` static, dynamic, timeout, retries | yes | harness ranges; full specification | covered |
| `order`, `play_style`, `barge_in` on `on_no_input` | yes | full specification; `no-input-config.ts:93` | covered (added) |
| `streaming`, `relaxed_interval_ms`, `exhausted_ssml`, `generation.*` | yes | full specification | out of scope (delivery and generation tuning; see reference) |
| `on_exhausted` `hangup`, `custom`, `hook` | yes | `flow-terminal-target.ts`; harness | covered |
| `on_exhausted` step, `COMPLETE`, `ESCALATE` | yes, pipeline | harness (step, `COMPLETE`, `ESCALATE`, missing block errors) | covered (was missing) |
| Routes and hooks on realtime and Twilio act as `custom` | yes | `no-input-config.ts:421`; full specification | covered (added) |
| Route limit 10 per call | yes | `korevg-session.ts:1798` | covered (added) |
| Agent or step `transfer` | warns, call ends | `validate-no-input-targets.ts`; harness | covered |
| Project default hangup, transfer (SIP/PSTN), handoff | yes | `project-runtime-config.ts:1234-1300`; `no-input-config.ts:592` | covered (added) |
| Step `VOICE: ON_NO_INPUT`, step message after agent message | yes | `selectNoInputPromptParts`; full specification | covered |
| `sttMinConfidence` | yes | `stt-min-confidence.ts` | covered |
| Field `ASR:`; other fields in step | yes; warning | harness | covered |
| `on_unclear_audio`, `on_self_correction`, `repair` | yes, prompt text | resolver `:705`, `:1318` | covered |
| `backchannels`, `use_audio_cues` | no, error | harness | covered |
| `SECURE_INPUT` `BARGE_IN: dtmf` / `none` | yes | validator; executor; harness pass and error | covered |
| OpenAI realtime barge-in, greeting and platform reply protection | yes | `openai-realtime-barge-in-policy.ts`; router `:13825`, `:47535` | covered |
| OpenAI per-reply window option; Gemini greeting option | yes | same files (Gemini not re-read) | out of scope (channel API options); needs user confirmation |
| Network caller hold | yes | not verified in this review | cross-linked |
| Behavior profile listening overrides | yes | full specification | out of scope (profiles article) |
| Gemini, Nova, Grok turn-taking | gap | not read | hedged "test on your provider" |
| `speaking.delivery.contextual` | yes, lab only | prior evidence; not verified | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code and tests above | covered | No live call; tests not run. |
| Required companion resources identified | `verify_account`, `open_claim`, `record_silence`, `create_ticket`, `Transfer_Desk`, filler judge | covered | Tools are signature-only. |
| Referenced variables have sources | Draft "Variable sources" lines; harness compile | covered | None. |
| Fallback/failure/ambiguity behavior verified | Exhausted silence, routes, no judge, below confidence, hold cap | covered | Network hold not re-verified. |
| Customer verification path defined | Seven-step call test with trace events | covered | Event names found in code, not captured from a call. |
| Production readiness checklist included | Draft section | covered | None. |

## Example validation

Method: `validateABL` (parse and compile), bundled with esbuild from HEAD source in `/private/tmp/claude-504/s/415441608223/scratchpad/review-handle-voice-turn-taking/`. Run again after the edits.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Table_Booking` | full-document | parse + compile | pass | none | kept |
| 2 `filler_caller_speech` | section-snippet | `AGENT` harness | pass | none | kept |
| 3 `Account_Verifier` | full-document | parse + compile | pass | none | added `mode: background` |
| 4 `Claim_Intake` | full-document | parse + compile | pass | none | kept |
| 5 `Card_Support` | full-document | compiled with block 6 | pass | none; alone it cannot resolve `Transfer_Desk` (expected) | kept |
| 6 `Transfer_Desk` | full-document | alone and with block 5 | pass | none | kept |
| 7 `Loan_Terms_Agent` | full-document | parse + compile | pass | none | kept |
| 8 `Dig_Site_Locator` | full-document | parse + compile | pass | none | kept |
| 9 `Terms_Reader` | full-document | parse + compile | pass | none | `barge_in: disallow` |

## Quality scorecard

Scored by an independent agent, not the author. The author's scorecard was visible in the evidence file before the first scoring; the first scores come from this review's own findings.

| Criterion | First review | Final review |
| --------- | ------------ | ------------ |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 3 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

First review reasons: two examples did not do what they claim; `turn_taking` was explained wrongly; silence flow targets and project actions were missing.

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime/prompt/tool execution, tests, and examples? | pass | Sources above. Parser checked through harness, not read line by line. Tests read, not run. |
| Did I search for synonyms and neighboring constructs? | pass | Barge-in, overlap, back-channel, hold, filler, endpointing, turn detection, no-input, exhausted, DTMF, secure input. |
| Did I identify every supported authoring style, shorthand, legacy alias, default, and fallback? | pass | Fixed: flow targets, project actions, reprompt keys. Scoped-out keys are in the map. |
| Did I distinguish optional helper sections from required configuration? | pass | Phrases required for back-channel and hold; judge required for `smart`; `ESCALATE` block required for that target. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | "Unclear audio": guidance lines join the prompt; `REASONING: false` steps ignore them. |
| Did I avoid making a preferred pattern sound like the only one? | pass | Three pause controls; hook, step, and escalate silence paths. |
| Could a customer build this another supported way not mentioned? | pass | Profile overrides and channel API options; scoped out above. |
| What evidence shows all scenarios were considered? | pass | The map, with one `gap` row (Gemini, Nova, Grok). |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Path limits are explicit; examples now match behavior. | Confirm on a live call before publishing. |
| Senior content writer | ready | Task headings and tables; symptoms in caller language. | The page is long; consider splitting silence handling later. |
| Product manager/customer enablement | ready | Test script, checklist, and symptom table. | Decide whether to document channel API options. |

## Open gaps

- No live call, trace capture, or test run.
- "Filler still stops without turn detection" rests on two Studio strings. The gateway is not in this repository, and no runtime test combines the filler setting with turn detection.
- Not verified: network caller hold, Gemini greeting option, Gemini/Nova/Grok turn-taking, contextual delivery, re-ask on failed `validate`.
- Publish refusal on an older runtime rests on the product reference and Studio strings.
- Retry reset on recognized speech rests on the product reference, not on runtime code.
- Reference doc issue for a human: `behavior-profiles.mdx` shows agent `on_exhausted: transfer`, which ends the call. `voice.mdx` omits `filler_caller_speech`.

## Live test on staging (2026-12-29)

- A silent-caller call used `timeout_ms: 6000`. The first window was 6000 ms; the two later windows were 15000 ms.
- Code: `apps/runtime/src/services/voice/field-asr/resolve-no-input-silence.ts:18`, `korevg/korevg-router.ts:24709`, default in `no-input-config.ts:26`.
- One sentence added to the article with user approval. Pipeline voice tested; realtime checked in code only.
