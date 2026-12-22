# Evidence: build-multilingual-support-agents

**Date:** 2026-12-20
**Topic:** 23.11 - How to build multilingual support agents
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-multilingual-support-agents-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL`, all files as one project). Test files: `scratchpad/a2311/`. Draft blocks were re-extracted from the final draft into `scratchpad/a2311/ex/b1..b12` and validated from there, so validated text equals article text.
- IR probes: `scratchpad/a2311/probe*.mjs` (`parseAgentBasedABL` plus `compileABLtoIR`). Checked hook `interaction_language_actions`, `on_start.set_interaction_language_expression`, `coordination.escalation.routing_entries`, step `message_key`, entity `synonyms`, gather `message_key`, `messages`, `identity.language`.
- JSON locale blocks: `JSON.parse`, plus a script that compares the `MESSAGE_KEY` names in blocks 2 and 3 with the keys of blocks 4, 5, 6 (no missing, no extra).
- No live runtime session, no language detection service, no human-agent platform. Runtime behavior rests on code reading and unit tests. Say "verified from code", never "tested live".

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/agent-based-parser.ts` (2015, 11827-11840, 14560-14576) | `LANGUAGE:` directive (`doc.language`). ON_START and hook action `SET_INTERACTION_LANGUAGE` and `CLEAR_INTERACTION_LANGUAGE`. |
| `packages/core/src/parser/interaction-language-value.ts` | Literal BCP-47 tag canonicalized at compile time. Dotted path, `{{template}}`, or `${path}` kept as a runtime expression. |
| `packages/compiler/src/platform/ir/compile-interaction-language-fields.ts`, `schema.ts` (689, 1359-1383, 2403, 4244) | IR fields `set_interaction_language`, `set_interaction_language_expression`, `clear_interaction_language`. `project_runtime_config.language_detection` and `conversation_language`. `identity.language`. |
| `packages/compiler/src/platform/ir/compiler.ts` (2011, 7682) | `language: doc.language` into identity. NLU `allowCodeSwitching` and `languageModels` copied to IR only. |
| `apps/runtime/src/services/execution/interaction-context.ts` (1403-1700) | `resolveInteractionContext`: layer order override, explicit, message hint, session preference, contact preference, channel hints, client info, agent default, project default, defaults. Message hint needs 3+ characters and confidence 0.6. |
| `apps/runtime/src/services/execution/session-interaction-context-refresh.ts` (62-75, 140-200) | `resolveAgentDefaultInteractionInput` reads `agentIR.identity.language`. Project default only when the project opted in. Voice language-list restriction. |
| `apps/runtime/src/services/execution/authored-interaction-language.ts` | `isAuthoredInteractionLanguageEnabled`: project `language_detection.enabled` and not a realtime turn. Prompt section "Interaction Language". |
| `apps/runtime/src/services/execution/interaction-language-override.ts` (107-200) | Chat without the project setting: `VOICE_LANGUAGE_OVERRIDE_UNAVAILABLE`. With the setting and no list: any valid tag. With a voice list: only listed languages (`VOICE_LANGUAGE_NOT_CONFIGURED`). Invalid tag: `INVALID_INTERACTION_LANGUAGE`. Trace `interaction_language_override_changed`. |
| `apps/runtime/src/services/execution/hook-language-actions.ts`, `hook-branch-evaluation.ts` | `before_turn` early pass, first matching branch, fail closed. Trace `hook_executed` phase `language_early_pass`. |
| `apps/runtime/src/services/execution/thread-interaction-language.ts` | A child thread copies the parent's language state. Control returning to a parent carries the language up. Each thread owns its copy. |
| `apps/runtime/src/services/execution/localized-messages.ts` (200-760) | Catalog build from `locale:<code>/<asset>.json`. Fallback chain (`es-MX`, `es`) from locale then language. Agent asset before `_shared`. Source order catalog, agent `MESSAGES`, default. No English fallback in the chain. `strings` and `messages` wrapper keys. Dotted keys become nested paths. |
| `apps/runtime/src/services/execution/flow-reasoning-surface.ts` (103-120), `gather-prompt-renderer.ts` (95-215) | `renderLocalizedFlowTemplate` with `MESSAGE_KEY` and the authored text as fallback. Gather `message_key` falls back to the authored prompt. A `{{locale.KEY}}` with no entry renders empty in customer-visible text. |
| `apps/runtime/src/__tests__/execution/authored-respond-locale-placeholders.test.ts`, `localized-messages.test.ts` | Placeholders inside locale text render. Missing-reference handling. |
| `apps/runtime/src/services/execution/escalation-routing-select.ts` (60-145) | `system.channel`, `system.channelType`, `system.isVoice`, `system.locale` (from `_locale`), `system.language` (from `_language`). First-match, default entry, deterministic check, per-entry trace. |
| `apps/runtime/src/services/execution/routing-executor.ts` (24539-24577, 25251, 1320) | `routing_entries`, fail closed with `escalation_routing_no_match`, trace `escalation_routing_check`. Queue `{{template}}` resolution. |
| `packages/compiler/src/platform/ir/escalation-routing-validation.ts` (196) | `ESCALATE_ROUTING_WHEN_PROMPT_ONLY`. |
| `apps/runtime/src/services/execution/prompt-builder.ts` (1601-1660, 1735-1760) | Voice interaction-language policy prompt section. Authored language prompt section. |
| `examples/multilingual-insurance-support/` (supervisor, README, `locales/{en,es}/*.json`) | Spanish agents, `strings` wrapper JSON, keyword intents in two languages. Legacy `dsl_format`. Not copied. |
| `examples/multilingual-insurance-production/`, `multilingual-insurance-imported/` | Spanish only. `locales/es` JSON. No language switching. Not copied. |
| `examples/multilingual-retail-advisory/` | English locale file `locales/en/*.json` with `strings`. No switching. Not copied. |
| `packages/i18n/src/` (`resolve-locale.ts`, `format-message.ts`, `rtl.ts`) | Platform UI i18n (Studio strings, emails, errors). Not used by agent replies. Out of scope. |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/` `lifecycle-and-hooks.mdx` (118-135, 436-600, 786-830), `flow.mdx` (842, 933-956, 2400-2440), `multi-agent-and-supervisor.mdx` (125-160, 1170-1240, 1320-1360), `nlu.mdx` (8, 240-264), `rich-content.mdx` (1125-1180) | Allowed cross-check. Code wins. See discrepancies. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Saved language at session start (`ON_START` `SET_INTERACTION_LANGUAGE` from a profile value) | yes | IR `on_start.set_interaction_language_expression`; `interaction-language-override.ts` | covered (block 1) |
| Detected language through a `before_turn` hook | yes | IR `hooks.before_turn.interaction_language_actions`; `hook-language-actions.ts` | covered (blocks 1-3) |
| Detected-language guard against flapping and ask-first | yes | b8 compiles; reference recipe | covered (block 8) |
| `CLEAR_INTERACTION_LANGUAGE` to return to default | yes | b9 compiles; parser 14572 | covered (block 9) |
| Agent `LANGUAGE:` default | yes | IR `identity.language`; `resolveAgentDefaultInteractionInput` | covered (block 7, precedence table) |
| Project default conversation language | yes (project setting) | `schema.ts` `conversation_language`; refresh code | covered (precedence table, one line) |
| Language from channel or SDK metadata, contact preference | yes | `resolveInteractionContext` layers | covered (precedence table) |
| Language inferred from message text without the project setting | yes (hint only) | `inferInteractionContextFromUserMessage`, 3 characters, 0.6 | covered (precedence row 3) |
| Model reply in current language (reasoning step or agent) | yes | prompt-builder interaction-language section; reference | covered (Concept, How it works) |
| Fixed `RESPOND` localized by `MESSAGE_KEY` | yes | IR step `message_key`; `renderLocalizedFlowTemplate` | covered (blocks 2, 3) |
| Fixed text by bare `{{locale.KEY}}` | yes | tests; missing renders empty | covered (How it works) |
| Gather prompt localized by `message_key` | yes | IR gather `message_key`; `gather-prompt-renderer.ts` | covered (blocks 2, 3) |
| Platform messages by `MESSAGES:` plus locale files | yes | `localized-messages.ts` order; IR `messages` | covered (block 10, 11) |
| Locale file precedence (regional, language, agent, shared) | yes | `buildLocaleFallbackChain`; asset before shared | covered (How it works) |
| English fallback from locale catalog | no | chain holds only session locale and language | covered (stated as absent) |
| `TEMPLATES:` per language | no | template properties have no language map (reference) | covered (one sentence) |
| `{{locale.KEY}}` inside a `TEMPLATES` body | yes (DEFAULT body in a flow `RESPOND: TEMPLATE(name)`) | Compiler inlines the body into the step `respond` (IR probe: identical to a direct `{{locale.welcome_text}}`); `renderLocaleAwareTemplate` then resolves it | covered (block 12). Other format variants not probed and not claimed. |
| Multilingual enum synonyms | yes | IR entity `synonyms` with Spanish and French words | covered (block 3) |
| Language-specific `INTENTS` examples | yes (classifier reads descriptions) | `nlu.mdx` 100; per-language quality is model-dependent | covered, gap G2 |
| NLU `languages`, `default_language`, `allow_code_switching`, `language_models` | no (parsed, not read) | grep: IR copy only; `nlu.mdx` 8, 242 | covered (How it works, mistakes) |
| Language-aware escalation queue by `system.language` | yes | `escalation-routing-select.ts`; IR `routing_entries` | covered (blocks 2, 3) |
| Regional queue by `system.locale` | yes | b12 IR order | covered (block 12) |
| Routing list without default fails closed | yes | `routing-executor.ts` 24571, 25251 | covered |
| Plain-language routing `WHEN` | no (compile error) | `ESCALATE_ROUTING_WHEN_PROMPT_ONLY` | covered |
| Specialist inherits language on handoff; parent takes it back | yes | `thread-interaction-language.ts` | covered (Concept table) |
| Supervisor routes a language to a specialist by `HANDOFF` `WHEN` | yes | Existing HowTo `route-by-role-channel-language-state` | link only |
| Voice: hook on pipeline voice, not on realtime S2S | yes | `hook-language-actions.ts` imports `isRealtimeVoiceTurn`; reference | covered (How it works, brief) |
| Voice: speaking `language_policy`, channel `auto_tts_language_switch` | yes | `conversation-behavior-resolver.ts` 643-655 (prompt lines); `channel-connections.ts` 845, 9559 (connection setting); `agent-based.ts` 100 | covered in one short Voice section with links to existing voice HowTos. Per-language TTS voice profile setup is scoped out with that link. |
| Escalation confirmation text localized by `escalation_format` or `escalation.<channel>` | yes | `escalation-template-renderer.ts` 60-100: catalog keys `escalation.<channel>` then `escalation_format`, placeholders `reason`, `priority`, `agent.name`, `channel`, `escalated_at` | covered (one section) |
| Language sent to the human-agent provider | yes for the Kore adapter | `transfer-routing-context.ts` 237, 430, 698 carry `interactionContext.language`; `smartassist-client.ts` 46, 596 `InteractiveLanguage`, fallback `en` | covered for the Kore adapter only. Other providers not claimed. |
| Right-to-left rendering, `packages/i18n` | n/a | UI library | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code paths listed in Source files inspected. | covered | Verified from code. Not tested live. |
| Required companion resources identified | Tools, `support_desk`, queues, skills, locale files, project detection setting, `user.preferred_language`. | covered | All labeled project-local assumptions. |
| Referenced variables have sources | "Variable sources" list in the article. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Failure paths table: setting off, low confidence, not allowed, invalid saved language, missing key, no routing match, unsupported language. | covered | Detection-service outage status values listed from the reference, not run. |
| Customer verification path defined | Verification table with trace events `language_detection`, `interaction_language_override_changed`, `hook_executed`, `escalation_routing_check`. | covered | None. |
| Production readiness checklist included | Checklist section. | covered | None. |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`Global_Support_Supervisor`) | full-document | parse + compile with blocks 2 and 3 as one project; IR probe for hook and `ON_START` | pass | `HOOK_LANGUAGE_ACTIONS_REQUIRE_SETTING` (expected reminder: project setting is not visible to the compiler; article says to turn it on). `STANDARD_EXPRESSION_SEMANTICS_CHANGED` for `>=` (expected; `status == "detected"` guard; article troubleshooting row). | kept |
| Block 2 (`Order_Support_Agent`) | full-document | parse + compile with blocks 1 and 3; IR probe for step `message_key`, gather `message_key`, `routing_entries` | pass | Same two warnings as block 1. | kept |
| Block 3 (`Live_Support_Agent`) | full-document | parse + compile with blocks 1 and 2; IR probe for synonyms and `routing_entries` | pass | Same two warnings. An earlier draft had `UNUSED_REQUIRED_GATHER_FIELD` for `help_topic`. Fixed by the `route_topic` branch, which reads it. | kept |
| Block 4 (`locales/en/_shared.json`) | full-document (JSON locale file) | `JSON.parse`; key cross-check against `MESSAGE_KEY` names | pass | none | kept |
| Block 5 (`locales/es/_shared.json`) | full-document (JSON locale file) | `JSON.parse`; key cross-check | pass | none | kept |
| Block 6 (`locales/fr/_shared.json`) | full-document (JSON locale file) | `JSON.parse`; key cross-check | pass | none | kept |
| Block 7 (`LANGUAGE:` agent) | section-snippet | Smallest `AGENT:` harness (shown whole); IR `identity.language` is `es-EC` | pass | none | kept |
| Block 8 (flapping guard) | section-snippet | `AGENT:` harness with `MEMORY` (shown whole); compile | pass | `HOOK_LANGUAGE_ACTIONS_REQUIRE_SETTING`, `STANDARD_EXPRESSION_SEMANTICS_CHANGED` x2 (expected, same reasons) | kept |
| Block 9 (clear on English) | section-snippet | `AGENT:` harness (shown whole); compile | pass | Same two warnings. | kept |
| Block 10 (`MESSAGES:` override) | section-snippet | `AGENT:` harness (shown whole); IR `messages.error_default` equals the authored text | pass | none | kept |
| Block 11 (`locales/es/_shared.json` with `error_default`) | section-snippet (JSON) | `JSON.parse` | pass | none | kept |
| Block 12 (localized template) | section-snippet | `AGENT:` harness (shown whole); compile. IR probe: step `respond` is `{{locale.welcome_text}}` and `templates.welcome` is the same text | pass | none | added |
| Block 13 (regional routing) | section-snippet | `AGENT:` harness (shown whole); IR `routing_entries` order `mexico`, `spanish`, `default` | pass | none | kept (renumbered from 12) |

Counts: 13 blocks. 13 pass, 0 fail. Blocks re-extracted from the revised draft and revalidated. Full ABL documents 3 (0 errors). Warnings on full documents: 2 kinds, both expected and explained.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Verified precedence layers, locale lookup, no English fallback, `system.language` versus `system.locale`, hook gating and trace events in code. Corrected a voice claim (list restricts, does not enable). Removed an unverified "omits default lines" sentence. Closed label, template, escalation, provider, and voice claims from code (see Known gaps). | 5 |
| Depth of conceptual explanation | 3 | Added the language-source order table, the "what the language changes" table, and the neutral versus localized table. | 5 |
| Readability and usability | 4 | Goal first. Tables for decisions and failures. Variations are small. | 4 |
| Coverage of examples | 3 | Three full files plus three locale files. Five snippets for variants. Every ABL block compiles. | 4 |
| Search and discovery quality | 4 | Headings and troubleshooting use `multilingual`, `language detection`, `locale`, `queue by language`, and exact warning and event names. | 4 |
| Completeness of workflow and failure modes | 3 | Failure-path table. Verification table with negative cases. Checklist per language. | 4 |
| Customer/partner self-service readiness | 4 | Assumptions labeled. No source paths. Studio setting named as a project setting. | 4 |
| Scenario comprehensiveness | 3 | Added declared language, detection, `LANGUAGE:`, clear, regional queues, platform messages. Template localization, escalation confirmation, Kore provider language, and the voice language settings now covered. Per-language TTS profile setup is scoped out with links. | 5 |
| Article completeness | 4 | Concept, example, how it works, variations, verification, checklist, mistakes, troubleshooting, related. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | See Source files inspected. Parser 2015 and 14560. Types `agent-based.ts`. Compiler IR probes. Runtime files listed. Tests `authored-respond-locale-placeholders`, `localized-messages`. Four multilingual examples. |
| Did I search synonyms and neighbors, not only one name? | pass | Searched `interaction.language`, `locale`, `LANGUAGE:`, `MESSAGES`, `TEMPLATES`, `language_detection`, `languageDetection`, `allow_code_switching`, `language_models`, `routing_entries`, `system.locale`, `_language`, `preferred_language`. |
| Did I identify every authoring style, shorthand, alias, default, fallback? | pass | Literal tag, path, `{{template}}`, `${path}` forms. YAML hook form `interaction_language_actions` named in reference only. Message keys by catalog, `MESSAGES`, authored text. Fallback chain. |
| Did I separate optional helpers from required configuration? | pass | The project detection setting is required for hooks. `LANGUAGE:` and `MESSAGES:` are optional. Locale files are required only for fixed text in other languages. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | Model replies follow the language through a prompt section. Fixed `RESPOND` does not. Stated in Concept and How it works. |
| Did I avoid making a preferred pattern sound exclusive? | pass | Detection or saved language or both. Reasoning step or flow. Language specialist by handoff linked. |
| Could a customer build it another code-supported way? | pass | Yes: specialists per language through `HANDOFF` `WHEN` (linked), a reasoning agent with no locale files, `LANGUAGE:` pinning. All mentioned. Voice TTS profiles and provider-side language are scoped out (G4, G5). |
| If asked "Are you not considering all scenarios?", what is the evidence? | pass | The scenario and variant map above. Out-of-scope rows name a reason and a gap. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Precedence order, hook gating, no-English-fallback, `system.language` versus `system.locale`, fail-closed routing, trace events, and template localization are stated. Every ABL block compiles. | None from code. Live run still pending, as for all drafts. |
| Senior content writer | ready | Goal first. Decision table, then example, then mechanics. Tables carry the decisions. Sentences are short. | None. The three locale files make the article long. The files are needed for copy and paste. |
| Product manager/customer enablement | ready | Production checklist covers per-language staffing, locale key parity, native review. Verification table has negative cases. | Optional: add Studio screenshots of the Localization page and the Language detection section. |

## Known gaps

Closed from code in this revision:

- G1 closed. Studio label: **Settings > Runtime Config**, section **Language detection**, toggle **Enabled** (`packages/i18n/locales/en/studio.json` 15741, 15786-15788; `RuntimeConfigTab.tsx`; `ProjectSettingsPage.tsx` `runtime-config`). Related fields **Confidence threshold**, **Minimum message length**, **Allowed languages**. Setting key `language_detection` (`enabled`, `confidence_threshold`, `min_text_length`, `allowed_languages`, `history_messages`) in the project runtime config. Service-unset message exists in the same file (15795). The **Localization** page label is at 16227. Article uses these labels.
- G3 closed. `{{locale.KEY}}` resolves in a `TEMPLATES` `DEFAULT` body used by a flow `RESPOND`. Article keeps it with block 12.
- G4 closed. `escalation_format` and `escalation.<channel>` verified. Provider language verified for the Kore adapter only. The article claims only that.
- G5 closed. Voice facts verified in code. Article links `configure-voice-speaking-style`, `write-voice-friendly-responses`, `use-ssml-and-voice-settings`.

Removed claim: the earlier sentence that `TEMPLATES` need `RESPOND` with `MESSAGE_KEY` for translation, replaced by the verified `{{locale.KEY}}` form.

Remaining, not settleable from code:

- G2: Intent classification quality per language depends on the model. The article tells readers to test each language.
- G6: Whether platform default lines are omitted or sent in English for non-English sessions is unclear (IR `messages` holds English defaults; `flow.mdx` 842 says omitted). The article makes no claim.
- Not run live: detection service, hook, routing, human-agent platform.

## Doc discrepancies

| Item | Reference says | Code shows | Action |
| ---- | -------------- | ---------- | ------ |
| D1 | `multi-agent-and-supervisor.mdx` routing example uses `system.locale == "es"` and mentions only `system.channel` and `system.locale`. | `system.locale` holds the full tag such as `es-MX` or is absent. `system.language` holds the primary code. A test `== "es"` on `system.locale` misses `es-MX`. `system.language` and `system.isVoice` and `system.channelType` exist but are not documented. | Update the reference example to `system.language == "es"` and list the other reserved values. |
| D2 | `lifecycle-and-hooks.mdx` says language actions take effect only when the project detection setting is on. | `setInteractionLanguageOverride` also accepts a tag when the voice channel has a supported-language list, regardless of the setting. | Clarify the gating text for voice with a language list. |
| D3 | `flow.mdx` 842 says a non-English session with no localized text omits the sentence. | The agent IR already holds English defaults in `messages`, and `resolveLocalizedAgentMessageWithSource` returns the default as the last step. | Confirm intended behavior and align the text. |
| D4 | `topics.md` links the L2 "Normalize user language" for this scenario. | The article `normalize-user-language` covers value normalization (units, synonyms, lookups), not language handling. | Rename or add a note so readers do not expect language handling there. |
| D5 | Example folders `multilingual-*` suggest multilingual routing. | They are single-language (Spanish or English) projects with `locales/` files, no switching, and legacy `dsl_format`. | Rename or describe them as single-language examples. |
