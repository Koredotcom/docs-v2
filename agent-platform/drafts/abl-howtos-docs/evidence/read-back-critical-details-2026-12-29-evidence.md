# Evidence: read-back-critical-details (refresh)

**Date:** 2026-12-29
**Topic:** 17.5
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/read-back-critical-details-2026-12-29-draft.md`
**Code:** `hotfix_Artemis_1.11.2` (`db320f30555`), read only. Previous: `hotfix_Artemis_1.10.3` (`211196a5720`).

## Sources inspected

| File | Finding |
| ---- | ------- |
| `packages/core/src/parser/agent-based-parser.ts`, `yaml-parser.ts` | New step key `REQUIRE_GATHER_PROMPT_PLAYBACK` / `require_gather_prompt_playback`. `SPEECH_AS` field key. |
| `packages/compiler/src/platform/ir/validate-preflight.ts` | `FLOW_GATHER_PROMPT_PLAYBACK_UNSUPPORTED` rules. |
| `apps/runtime/src/services/voice/korevg/korevg-session.ts`, `korevg-router.ts`, `guarded-realtime-readback.ts` | Runtime gate, fail-closed hangup, `runtime_guarded` OpenAI/Nova path. |
| `.../korevg/streaming-only-tts-delivery.ts`, `packages/config/src/constants/tts-streaming-capability.ts` | BYO custom TTS is streaming-only, so playback cannot be proved. |
| `.../korevg/secure-input/secure-speech-normalize.ts`, `secure-validators.ts` | Spoken digits default; regex is case-sensitive. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` | Attempt counter reset rules; `CLEAR` runs before `SET` on step entry. |
| `packages/i18n/locales/en/studio.json` | "Runtime guarded" is a selectable channel setting. |
| `channel-adapter.ts`, `ssml-delivery-policy.ts`, `constants.ts`, `extraction-validation.ts`, `voice-coordinator-policy.ts`, `secure-tool-call-resolver.ts` | Diff from 1.10.3: no change to article claims (SSML engine, ISO date, types, accessibility, HTTP tool rule). |
| `conversation-behavior-resolver.ts`, `secure-input-executor.ts` | Changes are contextual delivery (excluded), recording-off handling, secure keypad `BARGE_IN`. |
| `.../execution/secure-input-executor.ts`, `secure-delivery-result.ts`, `agent-based-parser.ts` (`parseSecureSuccessWhen`) | Any 2xx is success without `SUCCESS_WHEN`. |
| `korevg-session.ts` (`isSpeechCancelKeywordMatch`, default cancel key `*`) | `*` cancels secure entry. |
| Tests read: `secure-input-executor.test.ts`, `ablp-7358-gather-semantic-lifecycle.test.ts`, `mock-v2-extraction-llm.ts` | Harness pattern for the runtime runs. |
| `agent-platform/abl/reference/flow.mdx` | GATHER playback, `SPEECH_AS`, `MAX_ATTEMPTS`, corrections. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Authored read-back in the `GATHER` prompt, confirm, `CLEAR` | yes | Runtime run | covered |
| Read-back in `RESPOND` on the same `GATHER` step | yes (plays twice) | Runtime run; `flow-step-executor.ts` intro (~31802) and default respond (~33945) | covered as a mistake |
| Step-level `VOICE` SSML over a `GATHER` prompt | yes | Runtime run: one `voiceConfig` with `ssml`, `plain_text` | covered |
| Spaced characters, typed values, ISO date | yes | Compiler and runtime run | covered |
| SSML `say-as` with `PLAIN_TEXT` | yes | `ssml-delivery-policy.ts`; engine support not re-verified | covered |
| `DTMF:`, `ASR:`, turn detection | yes | Compile check | covered |
| Tool confirmation, `CORRECTIONS`, `readback` guidance | yes | `flow.mdx`; not run | covered |
| `REQUIRE_GATHER_PROMPT_PLAYBACK` | yes | `validate-preflight.ts`; `korevg-router.ts` ~15628 | covered |
| Rejection limit on a confirm loop | yes | Runtime run | covered |
| `SECURE_INPUT` with `SPEECH_AS: text`, `SUCCESS_WHEN`, `CANCEL` | yes | `executeSecureInput` run | covered |
| `SECURE_INPUT` on chat or realtime | no | `flow-step-executor.ts` `secure_input_unavailable` | covered |
| Multi-field `GATHER` (asks all open questions at once) | yes | Runtime run | covered |
| `SECURE_INPUT` `BARGE_IN: dtmf` | yes | `flow.mdx` | out of scope: not a read-back control |
| Contextual delivery | yes | Earlier review | out of scope: user removed it from 17.3 |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Runtime and secure executor runs | covered | No live call |
| Required companion resources identified | `find_reservation`, `charge_card`, `place_refill` contracts in the article | covered | Project-local tools |
| Referenced variables have sources | "Variable sources" lines | covered | none |
| Fallback/failure/ambiguity behavior verified | Rejection limit, unusable answers, decline, HTTP 500, cancel | covered | Secure timeout route not run |
| Customer verification path defined | Verification steps 1-9 | covered | none |
| Production readiness checklist included | Article section | covered | none |

## Example validation

Harness 1: `validateABL` and `compileABLtoIR`, bundled from 1.11.2 source (`h.ts`). Harness 2: vitest `rt.test.ts`, real `RuntimeExecutor` and `executeSecureInput`, mock extraction model, mock tools, mock voice session and fetch. Files are in the session scratchpad, `review-read-back-critical-details/`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Number_Readback` | full-document | parse + compile + runtime | pass: "no" re-asks, "yes" completes | none | fixed replay |
| 2 Guarded confirm | section-snippet | merged into block 1; compile + runtime (playback gate not run) | pass | none | kept |
| 3 `Reservation_Lookup` | full-document | parse + compile + runtime | pass: found, third not-found, third "no", third unusable answer | none | fixed replay |
| 4 `Contact_Readback` | full-document | parse + compile + runtime | pass with `$120`; `120 dollars` rejected | none | noted in article |
| 5 Reasoning guidance | section-snippet | wrapped in `AGENT`; compile | pass (not run) | none | kept |
| 6 `Card_Payment` | full-document | parse + compile + `executeSecureInput` | pass: yes, 1, "yes, please", decline, "No.", "Yes, but no", `*`, HTTP 500 | none | fixed success check and routes |

Negative checks: snippet without `BARGE_IN: disallow`, and guarded step as entry point, both give `FLOW_GATHER_PROMPT_PLAYBACK_UNSUPPORTED`.

Live page, same harness: the third "no" does not end the loop; "Yes." fails; `approved: false` reaches `payment_done`; the read-back repeats after each answer.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 2 | Fixed decline, replay, and currency claims from runs | 4 |
| Depth of conceptual explanation | 4 | Explained `SUCCESS_WHEN` and prompt placement | 4 |
| Readability and usability | 4 | Targeted edits only | 4 |
| Coverage of examples | 2 | Three full examples changed and rerun | 4 |
| Search and discovery quality | 4 | Added symptom rows | 4 |
| Completeness of workflow and failure modes | 3 | Decline, delivery failure, no consent, cancel, realtime secure input | 4 |
| Customer/partner self-service readiness | 2 | Examples no longer report a false payment success | 4 |
| Scenario comprehensiveness | 3 | Added multi-field and step-level voice behavior | 4 |
| Article completeness | 4 | None needed | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Sources table. `examples/` not searched. |
| Synonyms and neighboring constructs searched? | pass | `SUCCESS_WHEN`, `CANCEL`, `voiceConfig`, `secure_input_unavailable` added. |
| Every authoring style, alias, default, fallback? | pass | Scenario map. Default cancel key `*`, 3 secure attempts. YAML form not covered in the article. |
| Optional helpers separated from required configuration? | pass | `SUCCESS_WHEN`, guarded playback, SSML stated as optional controls with their effect. |
| Reasoning-layer guidance explained? | pass | "Guide a reasoning agent". |
| Preferred pattern not shown as the only one? | pass | Authored versus guided table; tool confirmation. |
| Another code-supported way not mentioned? | pass | Delegated `VALIDATE: CALL` and `SAFE_DETAILS_AS` exist; neither changes the read-back. |
| Evidence for "all scenarios"? | pass | Scenario map, validation table, runtime runs. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Examples run; decline and failure routes are safe. | None. Live call still needed. |
| Senior content writer | ready | Decision tables, symptom rows. | None. The page is long; a split is optional. |
| Product manager/customer enablement | ready | Copyable examples, clear checklist. | None. |

## Not verified

- No live call: speech engines, SSML playback, guarded playback and hangup, real extraction of spoken values.
- How a recognizer writes money, and whether a real extraction model returns `120` for "120 dollars".
- `SECURE_INPUT` timeout route and spoken cancel.
- Guarded snippet on a realtime provider; gateway prompt length limit.
