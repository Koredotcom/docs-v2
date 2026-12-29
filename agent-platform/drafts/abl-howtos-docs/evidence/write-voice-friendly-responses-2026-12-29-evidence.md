# Evidence: write-voice-friendly-responses (refresh)

**Date:** 2026-12-29
**Topic:** 17.1
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/write-voice-friendly-responses-2026-12-29-draft.md`
**Code:** `abl-platform` `hotfix_Artemis_1.11.2` (`db320f30555`). Read only.
**Previous evidence:** `write-voice-friendly-responses-2026-11-29-evidence.md`
**Reviewer:** independent agent, not the author.

## Source files checked in this review

Under `apps/runtime/src/`:

- `services/execution/prompt-voice-response-rules.ts`
- `services/execution/prompt-builder.ts` (`isVoiceChannel`, voice sections at 1572-1585, template variables, custom prompt path)
- `services/execution/profile-resolver.ts` (merge, priority sort)
- `services/execution/reasoning-executor.ts` (final cleanup, table strip, `profile_resolution`)
- `services/execution/flow-step-executor.ts` (`plain_text` interpolation)
- `services/runtime-executor.ts` (stream cleanup)
- `services/channel/channel-adapter.ts`, `voice-text-sanitizer.ts`
- `services/voice/voice-prompt-profile.ts`, `voice-startup-greeting.ts`, `voice-turn-coordinator.ts`
- `services/voice/korevg/korevg-router.ts` (session channel type), `korevg-session.ts` (prompt build)
- `channels/manifest.ts`

Also: `packages/compiler/src/platform/constants.ts` (default rule text), `packages/shared/src/channels/channel-types.ts`.

Tests in the repository: not read or run in this review.

## Change since 1.10.3

| File | Lines added/removed | Effect on article |
| ---- | ------------------- | ----------------- |
| `prompt-voice-response-rules.ts`, `prompt-catalog.ts`, `constants.ts` | 0 | None |
| `channel-adapter.ts` | 11/11 | None found |
| `manifest.ts` | 84/1. Adds voice channel `amazon_connect_voice` | Name added to the example `WHEN` |
| `profile-resolver.ts` | 11/0 | None found |
| `prompt-builder.ts` | 917/194. Not reviewed line by line | Current voice paths checked |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Default voice rules on voice channels | yes | `constants.ts:515`; `prompt-builder.ts:3109` | covered |
| `EXECUTION.voice.instructions` replaces the default | yes | `prompt-voice-response-rules.ts`; compile: `identity.voice_response_rules` | covered |
| Profile `VOICE.instructions` wins over the agent value | yes | `prompt-voice-response-rules.ts` | covered |
| Two matching profiles: higher `PRIORITY` wins | yes | `profile-resolver.ts:496, 683` | covered (added) |
| Profile `INSTRUCTIONS` adds rules and keeps the default | yes | `prompt-builder.ts:1564-1569`; parse probe | covered (added) |
| Custom `SYSTEM_PROMPT`: no default rules; agent or profile rules still appended | yes | `prompt-builder.ts:1572-1585`, custom prompt path | covered |
| Step profile voice instructions during one FLOW step | yes | `prompt-builder.ts:1807` | out of scope (article 17.3 and profile article) |
| Per-reply `VOICE.instructions` | yes (not for pipeline speech) | `voice-startup-greeting.ts:177`; SSML article table | covered (added, with link) |
| Markup cleanup of reply text | yes | `channel-adapter.ts:236`; probes | covered |
| Cleanup gaps: tables, backticks, HTML, `#Heading`, raw URLs, some emoji | yes | Probes | covered (URLs and emoji added) |
| Underscore and asterisk pairs removed | yes | Probes | covered (asterisks added) |
| Table strip for adaptive-template agents with a rendered table | yes | `reasoning-executor.ts:29826` | out of scope (rich content) |
| Cleanup cannot change provider-generated audio | yes | Code: cleanup acts on text only; `RealtimeVoiceAdapter` | covered (added) |
| `PLAIN_TEXT` skips markup cleanup, converts ISO dates | yes | `channel-adapter.ts:106` | covered |
| `{{variable}}` in `PLAIN_TEXT` | yes | `flow-step-executor.ts:4617`; `interpolateVoiceConfig` callers | covered |
| Realtime: rules in the provider prompt, or in platform text for Runtime owned | yes | `voice-prompt-profile.ts:195-257` | covered |
| Sentence and point limits (`CONVERSATION.speaking`) | yes | Compile probe; runtime lines not rechecked | covered, links to 17.3 |
| Voice grounding guards | no | Compile probe: no diagnostic, key dropped | covered as not available |
| Rich content on voice | gap | Not inspected | out of scope |

## Channel names

- `channel.name` is the session channel type (`profile-resolver.ts:415`).
- Calls through KoreVG are created as `voice` (`korevg-router.ts:8722`), including Amazon Connect by that path.
- Other paths use `voice_twilio`, `voice_livekit`, `voice_vxml`, `audiocodes`, and `genesys_audio_connector`.
- The manifest also lists `voice_realtime`, `voice_pipeline`, `korevg`, and `amazon_connect_voice`. The example keeps them. Which of them a live session reports: not verified.

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code paths above; cleanup and profile-match probes | covered | No live call |
| Required companion resources identified | `get_booking` marked project-local (no backend); profile file and agent file shown | covered | Customer must replace the tool |
| Referenced variables have sources | `booking_id` is a model-supplied tool input | covered | None |
| Fallback/failure/ambiguity behavior verified | Profile mismatch, markup leaks, long replies, dates | covered | Tool failure not covered (not a voice-wording topic) |
| Customer verification path defined | Seven steps; `profile_resolution` with `matchedProfiles` (`reasoning-executor.ts:17063`) | covered | Trace not observed live |
| Production readiness checklist included | Six items | covered | None |

## Example validation

Harness: `npx tsx` against current source (`parseAgentBasedABL`, `compileABLtoIR`, `resolveActiveProfiles`), scripts in `scratchpad/review-write-voice-friendly-responses/`. Blocks read from the final draft. The article fences are `yaml`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Booking_Voice_Agent` | full-document | parse + compile | pass | none | kept |
| Block 2 profile `voice_plain_speech` | full-document | parse; compile with block 3 | pass | none | `WHEN` list extended |
| Block 3 `Reservation_Help` | full-document | parse; compile with block 2 | pass | none. Alone it gives `PROFILE_NOT_FOUND`, as expected | kept |
| Block 4 `CONVERSATION` | section-snippet | parse + compile in a minimal agent | pass | none | kept |

Probes:

- Profile `WHEN` matches all ten listed names and not `web_debug`.
- `VOICE:` at the indent of the reply text: no diagnostic; `VOICE:` becomes reply text.
- `EXECUTION.voice.grounding_guards`: no diagnostic; dropped.
- `stripForVoice`: menu becomes one line; `ab_12_cd` to `ab12cd`; `3 * 4 * 5` to `3 4 5`; raw URL stays and loses underscore pairs; some emoji stay; a date with a time is unchanged.

## Quality scorecard

Scored by an independent agent, not the author. "First review" is the author's draft as received.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Corrected "runs on every voice reply" and "emoji" cleanup claims; softened the model-output promise | 4 |
| Depth of conceptual explanation | 4 | Added the speech-to-speech limit | 4 |
| Readability and usability | 4 | Replaced the extra channel sentence with one full `WHEN` list | 4 |
| Coverage of examples | 4 | `WHEN` covers all voice channel names | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Added provider audio, raw URL, emoji, asterisk cases | 4 |
| Customer/partner self-service readiness | 4 | Said the tool must be replaced | 4 |
| Scenario comprehensiveness | 3 | Added profile `INSTRUCTIONS`, priority rule, per-reply `instructions` | 4 |
| Article completeness | 5 | None | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime/prompt/tool execution, tests, and examples? | pass | Parser and compiler by probes; runtime and prompt files listed above. Tests and `examples/` not read in this review; the 2026-11-29 evidence lists them. |
| Did I search for synonyms and neighboring constructs? | pass | `voice_response_rules`, `voiceFormatRules`, `Voice Delivery`, `voiceConfig`, `stripForVoice`, `grounding`, channel types |
| Did I identify every authoring style, shorthand, legacy alias, default, and fallback? | pass | Fixed: profile `INSTRUCTIONS`, priority, per-reply `instructions`. Step profiles scoped out. Legacy channel aliases `vxml`, `twilio_voice` are not listed in the article. |
| Did I distinguish optional helpers from required configuration? | pass | All voice settings are optional; a default applies |
| Did I explain how the reasoning layer uses free-form guidance? | pass | Rules go into the prompt; limits are advice |
| Did I avoid making one pattern sound like the only one? | pass | Problem table plus the new `INSTRUCTIONS` option |
| Could a customer build the scenario another supported way? | pass | `PERSONA` or `SYSTEM_PROMPT` wording (linked article or covered); step profiles (scoped out) |
| What evidence shows all scenarios were considered? | pass | Map above; rich content is a stated gap |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewer from the draft body.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | States replace-not-add, cleanup limits, and the indent trap | None blocking. Confirm with a live call. |
| Senior content writer | ready | Answer first; problem table; caller-heard symptoms | Longer than one page (about 1,950 words). Owner decides. |
| Product manager/customer enablement | ready | Decision table; copyable profile; checklist | None blocking |

## Open gaps

- No live call. No repository tests run.
- Provider-generated speech: not observed. Whether it speaks `PLAIN_TEXT` word for word is not verified.
- Channel name reported by live sessions on each path: from code only.
- Database prompt-template overrides: not inspected.
- Rich content on voice: not inspected.
- The compiler gives no warning for the `VOICE:` indent trap or for `grounding_guards`.
