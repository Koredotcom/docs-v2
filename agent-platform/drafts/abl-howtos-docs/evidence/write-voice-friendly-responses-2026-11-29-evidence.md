# Evidence: write-voice-friendly-responses

**Date:** 2026-11-29
**Topic:** 17.1 - How to write voice-friendly agent responses
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/write-voice-friendly-responses-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: `validateABL` bundle in the shared harness (`scratchpad/h/v.mjs`). Parse plus compile. Test files are in `scratchpad/agentA/val/` (extracted from the draft by `agentA/extract.py` and `agentA/mkval.py`, so the validated text equals the article text).
- IR inspection: `scratchpad/agentA/ir.mjs` (parse plus `compileABLtoIR`, prints `voice_config`, `execution.voice`, `on_start`). Needed because `validateABL` alone does not show that a `VOICE:` block was absorbed into a multi-line `RESPOND:` (see Example validation, note 1).
- Runtime functions: `channel-adapter.ts` bundled with esbuild (`agentA/adapter.bundle.mjs`, probes `probe-adapter.mjs`, `probe2.mjs`). `stripForVoice`, `createVoiceStreamChunkNormalizer`, and `getChannelAdapterRegistry().resolve` ran for real.
- No live runtime session, no KoreVG gateway, no real call. Runtime behavior beyond the probes rests on code and the unit tests named below.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/services/execution/prompt-voice-response-rules.ts` | `resolveVoiceResponseRules`: profile `VOICE.instructions`, then `identity.voice_response_rules`, then `PromptCatalog.voiceFormatRules`. |
| `packages/shared/src/prompts/prompt-catalog.ts` (82-86, 178, 306, 424, 833) | Default voice rules text. The `Response Format (Voice Channel)` section in four system templates. |
| `apps/runtime/src/services/execution/prompt-builder.ts` (1016-1025, 1500-1530, 2717-2718, 4127, 4375-4569, 4847-4870) | `isVoiceChannel`. `## Voice Delivery Instructions` section. `voice_format_rules` template variable. Custom `SYSTEM_PROMPT` path appends no catalog voice rules but still adds the effective-config sections. |
| `packages/compiler/src/platform/ir/compiler.ts` (1936-1939) | `EXECUTION.voice.instructions` lowers to `identity.voice_response_rules`. |
| `apps/runtime/src/services/channel/channel-adapter.ts` | `stripVoiceMarkup`, `stripForVoice`, `stripForVoiceStreamChunk`, `createVoiceStreamChunkNormalizer`, `resolvePlainVoiceText`, `PlainTextVoiceAdapter`, `hasRenderableSsml`. |
| `apps/runtime/src/services/channel/voice-text-sanitizer.ts` | Invisible character removal. |
| `apps/runtime/src/services/execution/value-resolution.ts` (422-480) | `interpolateVoiceConfig`: `plain_text` and `instructions` interpolated without escaping. |
| `packages/core/src/parser/voice-block.ts`, `agent-based-parser.ts` (11780-11900) | `VOICE:` block and `EXECUTION.voice` parsing. Keys outside the known list are dropped. No `grounding_guards` key. |
| `packages/compiler/src/platform/ir/action-payload-compiler.ts` (46-75) | `compileVoiceConfig`. |
| `apps/runtime/src/services/execution/conversation-behavior-resolver.ts` (502-565) | `max_sentences`, `one_thing_at_a_time`, `tool_results.max_points` prompt lines. |
| `packages/compiler/src/platform/ir/validate-conversation-behavior.ts` (130-142) | `max_sentences` and `max_points` must be positive integers. |
| `apps/runtime/src/services/execution/profile-resolver.ts` (633-780) | Profile `voice` merged per field, last wins. |
| Git history, commit `1d200440ee4` (ABLP-5554), in `HEAD` | "Remove SOURCE: user and voice grounding guards". BREAKING CHANGE. |
| `apps/runtime/src/__tests__/profile-integration.test.ts` (369-402) | Profile voice instructions replace default rules, voice channel only. |
| `apps/runtime/src/__tests__/routing/prompt-builder.test.ts` (3112-3160) | Authored `voice_response_rules` shown on voice, not on digital. |
| `apps/runtime/src/__tests__/channels/ablp-5463-voice-rendering-parity.test.ts` | Stream chunk normalizer and final text parity. |
| `apps/runtime/src/__tests__/observability/trace-profile-resolution.test.ts` | `profile_resolution` trace event (`evaluatedProfiles`, `matchedProfiles`). |
| `apps/runtime/src/__tests__/execution/returnable-child-completion-evidence.test.ts` | Only remaining mention of `grounding_guards`. It is a test fixture. No assertion on the guard. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/voice.mdx`, `agent-declaration.mdx`, `behavior-profiles.mdx`, `rich-content.mdx` | Allowed cross-check. Code wins. See discrepancies. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Default voice rules in the prompt on voice channels | yes | `prompt-catalog.ts` 833 and template blocks; `prompt-builder.ts` 2717 | covered |
| `EXECUTION.voice.instructions` replaces the default rules | yes | `compiler.ts` 1936; `prompt-voice-response-rules.ts`; `prompt-builder.test.ts` 3112. IR check: `identity.voice_response_rules` set. | covered |
| Behavior profile `VOICE.instructions` takes priority over the agent value | yes | `prompt-voice-response-rules.ts` order; `profile-integration.test.ts` 369 | covered |
| Voice rules apply to voice channels only | yes | `isVoiceChannel`; both tests | covered |
| Custom `SYSTEM_PROMPT` gets no default rules | yes | `prompt-builder.ts` 4847-4870 | covered (How it works, item 3) |
| `Voice Delivery Instructions` section duplicates the same text | yes | `prompt-builder.ts` 1520-1527 and `voice_format_rules`; both carry the same string | not in article. Not customer-relevant. Logged as observation O1. |
| Platform cleanup of markdown, emoji, links, citations, headings, list markers, ISO dates | yes | Probe outputs below | covered |
| Cleanup gaps: tables, backticks, HTML, `#Heading` | yes | Probe outputs | covered |
| Underscore stripping (`ab_12_cd`) | yes | Probe: `"Ref: ab12cd and the filenamex."` | covered |
| Streaming cleanup per chunk | yes | `createVoiceStreamChunkNormalizer`; probe with 7-character chunks left `**Check-in**` and a link intact | covered, hedged (see G3) |
| `PLAIN_TEXT` skips markdown cleanup, converts ISO dates | yes | `resolvePlainVoiceText`; probe `"**Bold** on 15 December 2026 - item"` | covered |
| `PLAIN_TEXT` interpolation, no escaping | yes | `interpolateVoiceConfig`; `ablp-4800-ssml-interpolation-escaping.test.ts` | covered |
| Profile-scoped voice rules (chat unchanged) | yes | Validation 171_b2/b3. `profile_resolution` event. | covered |
| `CONVERSATION.speaking` length limits as prompt lines | yes | `conversation-behavior-resolver.ts` 529-558 | covered, points to 17.3 |
| Realtime: rules in provider prompt (Legacy, Runtime guarded) | yes | `voice-prompt-profile.ts` canonical surface path | covered (table) |
| Realtime: Runtime owned orchestration speaks platform text | yes | `voice-prompt-profile.ts` `useCoordinatorTool` branch; `voice-turn-coordinator.ts` 588 | covered (table), cross-link to 17.3 |
| Voice grounding guards (`tool_arguments`, `reply_figures`, `reply_repairs`) | no | Removed in `1d200440ee4`. IR check: key absent after compile. Compiles with no diagnostic. | covered as "not available" |
| Rich content (cards, carousels) on voice | gap | Not inspected. Out of scope for this article. | out of scope |
| `RESPOND` with `RICH_CONTENT`/`FORMATS` on voice | gap | Not inspected. | out of scope |
| Spelling and read-back of numbers and codes | yes | Not part of this article | out of scope. Article 17.5. |
| ISO dates with a time are left unchanged | yes | Probe: `"Call 2026-12-15 10:30..."` unchanged | covered in Troubleshooting |

## Probe results (real code, `channel-adapter.ts` bundle)

```text
stripForVoice("**Your booking** is confirmed.\n- Flight: BA117\n- Date: 2026-12-15\n1. Check in online [1](https://x.y) <emoji> See [our site](https://a.b) #Heading")
 -> "Your booking is confirmed. Flight: BA117 Date: 15 December 2026 Check in online See our site #Heading"
stripForVoice("Order #12345 total is 3*4 and snake_case_name ok.")
 -> "Order #12345 total is 3*4 and snakecasename ok."
stripForVoice("Call 2026-12-15 10:30 or 2026-02-30.")  -> unchanged
stripForVoice("You can:\n- **Change** the dates\n- **Cancel** the booking\n- **Add** a guest\nWhich one do you want?")
 -> "You can: Change the dates Cancel the booking Add a guest Which one do you want?"
stripForVoice("| a | b |\n|---|---|\n| 1 | 2 |")      -> "| a | b | |---|---| | 1 | 2 |"
stripForVoice("Use `npm test` and <b>bold</b> text.") -> unchanged
stripForVoice("Ref: ab_12_cd and the file_name_x.")   -> "Ref: ab12cd and the filenamex."
registry.resolve({text, voiceConfig:{plain_text:"**Bold** on 2026-12-15 - item"}}, {channelType:'korevg'})
 -> "**Bold** on 15 December 2026 - item"
stream 7-char chunks of "Your stay starts on 2026-12-15. **Check-in** is at 3 pm. See [policy](https://x.y) [2]."
 -> "Your stay starts on 15 December 2026. **Check-in** is at 3 pm. See [policy](https://x.y) [2]."
```

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Probes above. Prompt tests above. | covered | No live call (G1). |
| Required companion resources identified | `get_booking` marked project-local. Profile file and agent file shown. Profile attached by name. | covered | None. |
| Referenced variables have sources | `booking_id` stated as a model-supplied tool input. No other variable. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Profile `WHEN` mismatch, markup leakage, `#Heading`, tables, underscore stripping in Troubleshooting. | covered | None. |
| Customer verification path defined | Seven-step Verification: voice call, transcript, chat comparison, `profile_resolution` trace. | covered | None. |
| Production readiness checklist included | Six items. | covered | None. |

## Example validation

Command: `cd .../scratchpad/h && node v.mjs <files>`. All results below were read from the real harness output.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`Booking_Voice_Agent`) | full-document | `validateABL` (`val/171_b1.abl`); IR check | pass | none | kept. First draft had `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION` and `MISSING_PARAM_DESCRIPTION`. Fixed with `confirm: never`, `effect: read_only`, `params` description. |
| Block 2 (profile `voice_plain_speech`) | full-document | `validateABL` with block 3 (`val/171_b2.abl` + `val/171_b3.abl`); IR check | pass | none | kept |
| Block 3 (`Reservation_Help`) | full-document | same run as block 2 | pass | none | kept. See note 1. |
| Block 4 (`CONVERSATION` speaking) | section-snippet | wrapped in `Harness_Agent` plus a `COMPLETE` (`val/s171_b4.abl`) | pass | none | kept |

Note 1: the first draft of block 3 put `VOICE:` at the same indent as the lines of a multi-line `RESPOND: |` block. `validateABL` passed, but the IR showed `VOICE:` and `PLAIN_TEXT:` inside the reply text (`respond` ended with `VOICE:\n  PLAIN_TEXT: ...`). Fix: indent the block lines deeper than `VOICE:`. The IR then showed `voice_config.plain_text` and a clean `respond`. The article warns about this. This is a silent authoring trap that no compiler diagnostic catches.

Negative controls:

| Control | Result |
| ------- | ------ |
| `EXECUTION.voice.grounding_guards` (`e3.abl`) | Compiles with no diagnostic. IR `execution.voice` holds only `instructions`. |
| `VOICE: BARGE_IN` in a profile (`f2.behavior_profile.abl`, first run) | `VOICE_BARGE_IN_ILLEGAL_PLACEMENT` error. Not used in the article. |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 4 | Replaced a paraphrased default-rules quote with "in substance". Hedged streaming cleanup. Added IR checks after the `VOICE:` absorption finding. | 5 |
| Depth of conceptual explanation | 4 | Added the three-layer table, the cleanup table, the voice-mode table. | 4 |
| Readability and usability | 4 | Split reply paths by problem. Moved gotchas to Common mistakes. | 4 |
| Coverage of examples | 3 | Reworked the profile pair so the profile instructions affect a reasoning agent (the first pair used a fixed step, so the profile did nothing). Added the `PLAIN_TEXT` menu. | 4 |
| Search and discovery quality | 4 | Troubleshooting uses caller-heard symptoms ("asterisk", "pound", table as pipes). | 4 |
| Completeness of workflow and failure modes | 4 | Added the grounding-guard removal, `WHEN` mismatch, test-channel gotcha. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths in the body. Companion-resource notes. | 4 |
| Scenario comprehensiveness | 4 | All `yes` rows covered or scoped out with a reason. Rich content marked out of scope. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | Parser `voice-block.ts`. Compiler `compiler.ts`, `action-payload-compiler.ts`. Runtime `prompt-*`, `channel-adapter.ts`. Tests listed. Examples: `examples/travel`, `examples/flow-test` (VOICE under RESPOND). |
| Did I search neighboring constructs? | pass | `voice_response_rules`, `voiceFormatRules`, `Voice Delivery`, `grounding`, `plain_text`, `stripForVoice`, `RICH_CONTENT` (out of scope). |
| Did I identify every authoring style, alias, default, fallback? | pass | `instructions` at agent, profile; `PLAIN_TEXT` per reply; default catalog text; custom `SYSTEM_PROMPT`. Lowercase and uppercase `VOICE:` keys both parse (`val/j1`). |
| Did I distinguish optional helpers from required config? | pass | All three layers are optional. Article says cleanup is a safety net. |
| Did I explain how the model uses free-form guidance? | pass | Instructions go in the prompt. `max_sentences` is advice, not enforced (stated). |
| Did I avoid making one pattern sound like the only one? | pass | Decision table lists four tools. |
| Could a customer build the same outcome another way? | pass | `CONVERSATION.speaking` (cross-linked), `SYSTEM_PROMPT` (covered), `PERSONA` text (not mentioned; allowed by existing article `write-agent-goals-personas-instructions`). |
| What evidence would I show if asked "are you not considering all scenarios"? | pass | Scenario map above. Rich content and non-KoreVG transports are listed gaps. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Runtime facts are exact: replace-not-add, custom prompt, cleanup list, `profile_resolution`. The `VOICE:` indent trap is called out. | None blocking. Live-call confirmation of streaming cleanup would raise confidence (G3). |
| Senior content writer | ready | Answer-first opener. Tables over prose. Short sentences. Troubleshooting uses caller symptoms. | Article is longer than one page. The skill template requires every section. Report this to the owner. |
| Product manager/customer enablement | ready | Decision table by problem. Production checklist. Profile pair is copyable. | None. |

## Open gaps and doc-vs-code discrepancies

| ID | Item | Detail |
| -- | ---- | ------ |
| D1 | `grounding_guards` documented but removed | `agent-declaration.mdx` and `voice.mdx` document three guards as live. Code removed them in ABLP-5554 (commit `1d200440ee4`, in `HEAD`). Compile gives no warning. Article says "not available". Reference docs need a fix. |
| D2 | Reference says default rules text with a dash | Reference text "Replaces the platform's default voice formatting rules (plain speech, no markdown, no emoji, no numbered lists)". Code text is longer. Article says "in substance". |
| O1 | Same instruction text appears twice in the prompt | `EXECUTION.voice.instructions` fills both the `Response Format (Voice Channel)` rules slot and the `Voice Delivery Instructions` section. Not harmful. Not in the article. |
| G1 | No live call | All runtime claims come from code, unit tests, and function probes. |
| G2 | Tenant prompt template override | `promptTemplateLoader.getSystemPrompt` can load a database template in place of the catalog. A tenant override may change the default rules text. Not inspected. |
| G3 | Streaming cleanup | The probe used 7-character chunks. Real model chunk boundaries differ. A final reconcile step exists in KoreVG (`korevg-filler-boundary`). Whether it repairs a split marker was not traced. Article hedges ("can reach the speaker"). |
| G4 | Other voice transports | Twilio media streams, AudioCodes, VXML, and LiveKit call the same adapter registry with other engine keys. Article scope is Studio voice channels. |
| G5 | Rich content on voice | Cards, carousels, and quick replies on a voice channel were not inspected. |

User decisions needed: none. Confirm the owner accepts a longer-than-one-page article.
