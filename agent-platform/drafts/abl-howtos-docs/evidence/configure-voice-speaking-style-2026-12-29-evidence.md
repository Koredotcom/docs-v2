# Evidence: configure-voice-speaking-style

**Date:** 2026-12-29. **Topic:** 17.3. **Draft:** `reviews/configure-voice-speaking-style-2026-12-29-draft.md`
**Code:** `hotfix_Artemis_1.11.2` at `db320f30555`, read only. Previous release: `hotfix_Artemis_1.10.3`.
**Review:** independent agent, not the author. No live call and no Studio session.

## Contextual delivery: can a customer use it?

Technically yes. By product policy, no.

| Check | Result | Evidence |
| ----- | ------ | -------- |
| Parse, compile | Accepted on agent and agent-level profile. Error on a `FLOW` step profile. | Probes; `validate-contextual-delivery.ts` |
| Runtime wiring | Wired on pipeline voice. Other voice modes resolve to Off. | `turn-contextual-delivery.ts`, `pipeline-filler-turn-config.ts`; IR admission lists `voice_contextual_delivery` |
| Feature flag or runtime guard | None found. | Same files; `ABL_SPEC.md` |
| UI | No Studio control found for the channel key. | Search of `apps/studio/src` |
| Turn handling | KoreVG only: newer caller speech can supersede the turn and stop the next tool call. | `korevg-session.ts` 27122, 40970; `turn-supersession.ts`; `reasoning-executor.ts` 23948, 25106 |
| Release status | "Lab and dev only until increment 3. Customer projects keep it Off." Feature is ALPHA. | `docs/reference/ABL_SPEC.md` 5307; `docs/features/sub-features/pipeline-voice-filler-continuation.md` 5, 621 |
| New in this release | Marker not present at 1.10.3. | `git grep` on `origin/hotfix_Artemis_1.10.3` |

The policy rows come from repository prose documents. They are used only to restrict advice.

## Source files inspected

- `conversation-behavior-resolver.ts`, `conversation-delivery-settings.ts`, `turn-contextual-delivery.ts`, `pipeline-filler-turn-config.ts`, `status-protocol-instruction.ts`, `prompt-builder.ts`, `profile-resolver.ts`
- `validate-contextual-delivery.ts`, `collect-ir-features.ts`
- `voice-coordinator-policy.ts`, `voice-prompt-profile.ts` (diagnostics), `voice-config-resolver.ts`, `voice-turn-coordinator.ts`
- `korevg-router.ts`, `korevg-session.ts`, `openai-live-commands.ts`, `filler/config.ts`, `filler/coordinated-filler-batch.ts`
- `channels/manifest.ts`, `ExecutionEditor.tsx`, `RuntimeConfigTab.tsx`, `studio.json`
- Examples with `speaking:`: `voice-bargein-repro-ablp2232`, `voice-bargein-continuation-repro-ablp5017`. No example uses `coordinator_policy`.
- Tests were not read, except snippets for `SET_INTERACTION_LANGUAGE`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `speaking.style`, `tone`, `emotion`, `pace` | yes | Resolver 627-642; probes | covered |
| `max_sentences`, `one_thing_at_a_time`, `tool_lead_in`, `tool_results.*` | yes | Resolver 658-685 | covered |
| `readback.*`, `handoffs.*` | yes | Resolver 668-695 | out of scope: 17.5 and 17.6 linked |
| `language_policy` (three values), `fixed_language` pairing | yes | Probes | covered |
| `EXECUTION.voice.instructions`; profile `VOICE` `instructions` (replaces it) | yes | `prompt-builder.ts` 1573-1584 | covered |
| Voice-only style through a behavior profile | yes | Block 3 and 4; `channels/manifest.ts` | covered |
| Audio `speed`, `provider`, `voice_id` | yes, pipeline | `voice-config-resolver.ts`; `korevg-router.ts` 9908 | covered, linked to 17.2 |
| `auto_tts_language_switch` | yes | `voice-config-resolver.ts` | covered |
| `SET_INTERACTION_LANGUAGE` in a `before_turn` `WHEN` branch | yes | Probe: IR action, warning `HOOK_LANGUAGE_ACTIONS_REQUIRE_SETTING` | covered, one paragraph |
| `SET_INTERACTION_LANGUAGE` in `ON_START`; `CLEAR_INTERACTION_LANGUAGE` | yes | Parser; `ON_START` probe | out of scope: language routing, not speaking style |
| `coordinator_policy` keys, enums, defaults, camelCase | yes | `voice-coordinator-policy.ts`; probes | covered |
| `delivery.ownership`, `acknowledge` (Runtime guarded) | yes | Probes; Nova and GPT-Live code | covered |
| Guarded delivery on GPT-Live | no | `openai-live-commands.ts` 17-32; `korevg-router.ts` 10957, 12556 | covered |
| `delivery.contextual` | yes, lab and dev only | Table above | covered as "keep off" |
| Channel keys `realtimeContextualDelivery`, `realtimeDeliveryGuidance` | yes (API) | `turn-contextual-delivery.ts` | out of scope: channel setting, and lab only |
| `delivery.guidance`, `reflect.echo` | parsed, no consumer found | Search of runtime source | covered (no effect) |
| `speaking.variety` | no | `CONVERSATION_DEFERRED_FIELD` | covered |
| `phrases_ref`, `pronunciations_ref` | parsed, trace only | Probe; resolver | covered |
| `EXECUTION.voice.grounding_guards` | dropped from IR | Probe | covered |
| `PERSONA` or profile `INSTRUCTIONS` as free-text tone | yes | Profile block | partial: shown in the profile example only |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Source read; compile probes | covered | No live call |
| Required companion resources identified | `get_claim_status` marked project-local; profile and agent files shown | covered | None |
| Referenced variables have sources | `claim_number` is a tool input | covered | None |
| Fallback/failure/ambiguity behavior verified | Invalid policy values, compile errors, GPT-Live start failure | covered | Provider fallback not exercised |
| Customer verification path defined | Seven steps in the article | covered | Studio steps read from source only |
| Production readiness checklist included | Eight items | covered | None |

## Example validation

Harness: esbuild bundle of current source; `validateABL` and `compileABLtoIR`. Scripts in `scratchpad/review-configure-voice-speaking-style/`. Snippets wrapped in a minimal agent.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (minimal agent) | full-document | validate + compile | pass | none | kept |
| Block 2 (realistic agent) | full-document | validate + compile | pass | none | kept |
| Block 3 (profile `voice_calm`) | full-document | with block 4 | pass | none | `WHEN` list extended |
| Block 4 (`Support_Agent`) | full-document | with block 3 | pass | none | kept |
| Block 5 (`coordinator_policy`) | section-snippet | wrapped | pass | none | kept |
| Block 6 (`language_policy: fixed`) | section-snippet | wrapped | pass | none | kept |
| Block 7 (language switching) | section-snippet | wrapped | pass | none | kept |
| Block 8 (`speaking.delivery`) | section-snippet | wrapped | pass | none | kept |

The `contextual` block was removed. Negative probes confirmed: `CONVERSATION_DEFERRED_FIELD`, `CONVERSATION_INVALID_COMBINATION`, `CONVERSATION_INVALID_VALUE`, unknown-key error (`E439` in the registry), typo `wram` accepted, invalid `coordinator_policy` values accepted by the compiler.

## Quality scorecard

Scored by an independent agent, not the author. First review scores the author's draft. The author's evidence had no full scenario map or readiness map, so the skill caps six criteria at 3.

| Criterion | First review | Final review | Reason for change |
| --------- | ------------ | ------------ | ----------------- |
| Grounding in the code | 3 | 4 | Fixed "only `language_policy` is checked". Not 5: no live call. |
| Depth of conceptual explanation | 4 | 4 | No change needed. |
| Readability and usability | 4 | 4 | About 2,600 words: longer than one page. |
| Coverage of examples | 3 | 4 | Voice channel names added. |
| Search and discovery quality | 4 | 4 | No change needed. |
| Completeness of workflow and failure modes | 3 | 4 | GPT-Live start failure added. |
| Customer/partner self-service readiness | 3 | 4 | Lab-only feature no longer presented as usable. |
| Scenario comprehensiveness | 3 | 4 | Language action added; maps completed. |
| Article completeness | 3 | 4 | Evidence maps completed. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | Parser and compiler run by probes; runtime files above; two examples. Tests mostly not read. |
| Did I search for synonyms and neighboring constructs? | pass | `contextual`, `delivery`, `guidance`, `SET_INTERACTION_LANGUAGE`, `acknowledgement.mode`, channel types. Found the language action and the GPT-Live limit. |
| Did I identify every authoring style, shorthand, alias, default, and fallback? | pass | camelCase policy keys, defaults, profile merge. `.agent.yaml` authoring not verified. |
| Did I distinguish optional helpers from required configuration? | pass | All `speaking` keys are optional; pairing rule stated. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | "What the model is told" table matches resolver text. |
| Did I avoid making one pattern sound like the only one? | pass | Prompt lines, instructions, profile, coordinator policy, delivery. |
| Could a customer build the same result another way? | pass | `PERSONA` text also carries tone. Not called out; low risk. |
| What evidence answers "are all scenarios considered"? | pass | Scenario map, probes, and the gaps below. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Mode table; defaults; `pace` versus `speed`. | None blocking. Live test of provider behavior is open. |
| Senior content writer | ready | Clear split of wording and delivery; tables. | Over one page. Cutting needs an owner decision. |
| Product manager/customer enablement | ready | Studio checks; "keep off" warning; no-effect keys. | Confirm the `contextual` wording with the voice product owner. |

## Gaps

- No live call or Studio session.
- Not verified: fixed `RESPOND` text is spoken unchanged; one language voice per language on the channel; realtime `speed` rests on a router comment; `ownership: free` behavior; `acknowledge.mode` on providers other than Nova and GPT-Live.
- `E439` probe went through the parser message; the code was confirmed in the diagnostics registry.
- Public reference `behavior-profiles.mdx` `speaking.variety` issue: carried from 2026-11-29, not rechecked.

## Publication decision (2026-12-29)

The user approved publication with all `contextual` content removed, because the setting is for lab and development projects only. This replaces any coverage of `contextual` recorded above.
