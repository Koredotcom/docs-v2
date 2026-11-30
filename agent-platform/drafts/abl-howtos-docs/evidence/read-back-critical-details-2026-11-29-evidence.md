# Evidence: read-back-critical-details

**Date:** 2026-11-29
**Topic:** 17.5 - How to read back numbers, codes, and critical details
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/read-back-critical-details-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only, branch head `211196a5720`)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: `validateABL` bundled from the 1.10.3 source. Command: `cd .../scratchpad/h && node v.mjs <file>.abl`.
- Expressions: `resolveValueDual` from `packages/compiler/src/platform/constructs/dual-evaluator.ts`, bundled with esbuild into `.../scratchpad/agentB/eval.bundle.mjs`. Scripts `ev.mjs`, `ev2.mjs`, `ev3.mjs` ran the spacing expressions.
- Test files: `.../scratchpad/agentB/t45_*.abl`, `neg/r*.abl`, `neg/s*.abl`. Draft blocks re-extracted to `art45/block1-5.abl`.
- Expression results (run):
  - `TRIM(REGEX_REPLACE(REGEX_REPLACE(n, "[^0-9]", ""), "(.)", "$1 "))` on `1234 5678` returned `1 2 3 4 5 6 7 8`.
  - `REGEX_REPLACE(n, "[^0-9]", "")` on `12-34 56.78` returned `12345678`.
  - `TRIM(REGEX_REPLACE(c, "(.)", "$1 "))` on `AB12CD` returned `A B 1 2 C D`.
  - `TRIM(REGEX_REPLACE(REGEX_REPLACE(p, "[^0-9]", ""), "(.)", "$1 "))` on `+14155550100` returned `1 4 1 5 5 5 5 0 1 0 0`.
  - `REPLACE(REPLACE(email, "@", " at "), ".", " dot ")` on `ann.lee@example.com` returned `ann dot lee at example dot com`.
- No live call. Runtime behavior of SSML, DTMF, and SECURE_INPUT rests on code reading, unit tests named below, and the reference.

## Sources inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/yaml-parser.ts` (4800-4900) | `speaking.readback` keys: only `numbers`, `codes`, `critical_details`. Unknown key gives `E439` (harness r1). |
| `packages/compiler/src/platform/ir/compile-conversation-behavior.ts` (184-215) | `readback` and `handoffs` lowering. |
| `apps/runtime/src/services/execution/conversation-behavior-resolver.ts` (540-590, 750-760) | Prompt lines: "Read back numbers using ...". Trace summary `hasReadback`. |
| `apps/runtime/src/__tests__/conversation-behavior-resolver.test.ts` (676-715) | `readback.numbers: digit_by_digit` resolves and is traced. |
| `packages/compiler/src/platform/llm/realtime/voice-coordinator-policy.ts` (185-300) | Coordinator prompt. Accessibility switches add one line "when Runtime requests it". |
| `apps/runtime/src/__tests__/voice/voice-coordinator-policy.test.ts` | Pins the prompt lines. |
| `apps/runtime/src/services/channel/channel-adapter.ts` (15-35, 240-390) | Voice text normalization: markdown strip, ISO date to spoken date (English month names), SSML adapter. |
| `apps/runtime/src/services/channel/constants.ts` (58) | `resolveSsmlCapableEngineKey` returns an engine only for `microsoft`. |
| `apps/runtime/src/services/voice/korevg/ssml-delivery-policy.ts` | Azure is the only wire vendor that renders authored SSML. Azure SSML turns are buffered. |
| `apps/runtime/src/__tests__/channels/ablp-4800-ssml-adapter-selection.test.ts` | Pins "non-Microsoft stays plain, ssml dropped". |
| `apps/runtime/src/services/execution/extraction-validation.ts` (112-125, 192, 406) | Phone to E.164. Currency to number. |
| `packages/compiler/src/platform/constructs/evaluator.ts` (494-640) | `UPPER`, `TRIM`, `REPLACE`, `REGEX_REPLACE`, `JOIN`, `SPLIT` implementations. |
| `apps/runtime/src/services/execution/secure-input-executor.ts` (262-330, 774-845, 1590-1625) | Delivery resolves through the tool IR to an HTTP request. Failure goes to `ON_FAIL`. |
| `apps/runtime/src/services/execution/secure-tool-call-resolver.ts` (282-420) | `no_http_binding`, POST/PUT only, JSON only, no query parameters. |
| `apps/runtime/src/services/execution/routing-executor.ts` (23440-23520) | `ESCALATION_BLOCKED_SECURE_INPUT_ACTIVE`. |
| `packages/compiler/src/platform/ir/validate-*` (SECURE_INPUT codes) | Diagnostics s1 to s4. |
| `examples/pci-secure-input-demo/secure-payment-agent.abl` | Real `SECURE_INPUT` authoring. |
| `apps/runtime/src/__tests__/channels/korevg-field-dtmf.e2e.test.ts` | Field `DTMF:` behavior. Read for scenario shape. |
| `agent-platform/abl/reference/flow.mdx`, `voice.mdx`, `tools.mdx` | Allowed reference. Used for DTMF defaults, SECURE_INPUT semantics, tool confirmation wording. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Authored FLOW read-back with `boolean` confirm | yes | harness t45_min, t45_readback pass | covered |
| Spaced-character expression for speech | yes | evaluator runs above | covered |
| Digit cleanup with `REGEX_REPLACE` | yes | evaluator run | covered |
| Loop with `CLEAR` and attempt limit | yes | harness t45_readback; `MAX_ATTEMPTS`, `ON_EXHAUSTED` reference | covered |
| `speaking.readback.numbers/codes/critical_details` | yes, prompt text only | resolver 540-550; test | covered |
| `readback` unknown sub-key | yes, error | harness r1 `E439` | not covered (low value) |
| `readback` value typo | yes, silent | no vocabulary check; harness r2 | covered as mistake |
| `readback` and authored `RESPOND` | no effect on authored text | resolver builds model prompt lines only | covered |
| SSML `say-as` | yes, Microsoft only on KoreVG pipeline | `resolveSsmlCapableEngineKey`; adapter test | covered with discrepancy G2 |
| `PLAIN_TEXT` fallback | yes | adapter test "ssml dropped" | covered |
| `STREAMING: false` on the read-back | yes | reference "Scoped streaming"; harness t45_readback | covered |
| Barge-in on the read-back | yes | see 17.4 | covered (link) |
| ISO date spoken as "15 December 2025" | yes, English only | `channel-adapter.ts` 15-35, 301 | covered |
| `phone` stores E.164 | yes | `normalizePhone` | covered |
| `currency` stores a number | yes | `normalizeCurrency` | covered |
| `email` spoken form | yes | evaluator run | covered |
| Field `DTMF:` | yes | harness t45_readback; reference | covered |
| Agent `listening.dtmf` default | yes | harness t45_dtmf; d1 warnings | covered |
| `digits` minimum above 1 warning | yes | harness d1, t45_readback first run | covered |
| `finishOnKey: "*"` warning | yes | harness d1 | covered |
| `finishKeyAlone` | yes | reference | not covered (out of scope for read-back) |
| `ASR:` vocabulary | yes | see 17.4 harness t44_unclear | covered by table row and link |
| `TURN_DETECTION` for dictation | yes | harness t44_pause; reference | covered |
| `SECURE_INPUT` secret field | yes | harness t45_secure pass | covered |
| `NOT_SECRET` readable field, `SAVE_AS` | yes | harness t45_secure; s2 warning | covered |
| Secret-field `MODE` error | yes | harness s1 | covered |
| Outcome route with a response | yes, error | harness s3 | covered |
| Embedded `{{secure.*}}` | yes, error | harness s4 | not covered (reference owns it) |
| Delivery tool must be HTTP, POST/PUT, JSON | yes | `secure-tool-call-resolver.ts` | covered |
| Escalation blocked during secure input | yes | `routing-executor.ts` | covered |
| `SECURE_INPUT` on realtime | gap | no realtime path found | not covered (hedged out) |
| Tool `confirmation: require: always` | yes | harness t45_reasoning; reference | covered |
| `tool_confirmation_request` override | yes | harness t45_reasoning; `DEFAULT_MESSAGES` | covered |
| Tool confirmation on realtime | no (provider owns) | reference note | covered |
| `interaction.confirmation`, `interaction.repair` | yes, prompt text | resolver 590-640 | covered |
| `CORRECTIONS: true` | yes | harness t45_corr; reference | covered (prose only) |
| `grounding_guards.tool_arguments`, `reply_figures` | yes | harness t45_reasoning; reference | covered (one bullet; 17.1 owns detail) |
| `EXECUTION.voice.instructions` replaces platform rules | yes | reference | covered |
| Realtime coordinator accessibility switches | yes, prompt line only | `voice-coordinator-policy.ts` 263-266 | covered |
| `pronunciations_ref`, `phrases_ref` | stored and traced only | `compile-conversation-behavior.ts` 195; resolver 756 | not covered; gap G5 |
| `infer_confirm` | yes | reference | out of scope; existing `confirm-inferred-values` |
| Spelling alphabet ("B as in boy") | no platform support found | no code | not covered; gap G6 |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Expression runs; adapter test; secure-input resolver code | covered | No live call. SSML audio not heard. |
| Required companion resources identified | `find_reservation` and `charge_card` marked project-local. `charge_card` must be an HTTP tool. | covered | Customer must supply the tools. |
| Referenced variables have sources | Each full example lists sources. | covered | None. |
| Fallback, failure, ambiguity behavior verified | "no" loops with `CLEAR`; attempt limit; not-found branch; `ON_FAIL`, `ON_TIMEOUT`, `ON_CANCEL` | covered | Failure-fallback depth belongs to 17.8. |
| Customer verification path defined | Eight-step call script | covered | None. |
| Production readiness checklist included | Section present | covered | None. |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Number_Readback` | full-document | parse + compile | pass | none. First run had no `CLEAR`, which compiles but loops wrongly. Added `reset_number`. | kept |
| Block 2 `Reservation_Lookup` | full-document | parse + compile | pass | none. First run warned `GATHER_DTMF_MIN_DIGITS_HOLDS_PAUSE` for `8..8`; changed to `1..8`. | kept |
| Block 3 `Contact_Readback` | full-document | parse + compile | pass | none | kept |
| Block 4 reasoning-agent snippet | section-snippet | wrapped in `Pharmacy_Refill` with `GATHER` and `COMPLETE` (`art45/block4_harness.abl`) | pass | none. First run warned `TOOL_CONFIRMATION_PHRASE_NOT_ACTION`; description now starts with a verb. | kept |
| Block 5 `Card_Payment` | full-document | parse + compile | pass | none | kept |
| Negative r1, r2, s1 to s4, d1 | evidence only | parse + compile | as expected | `E439`, `SECURE_INPUT_FIELD_VOICE_ON_SECRET`, `SECURE_INPUT_NOT_SECRET_CARD_DATA`, `SECURE_INPUT_EMPTY_OUTCOME_ROUTE` with `W208`, `SECURE_EMBEDDED_PLACEHOLDER`, DTMF warnings | kept |
| `Pickup_Booking` (t45_corr) | full-document, not in article | parse + compile | pass | none | evidence only |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Verified SSML engine limit, E.164, secure-input HTTP rule, coordinator prompt. Ran expressions. | 4 |
| Depth of conceptual explanation | 4 | Added the three failure stages and the authored-vs-guided choice before examples. | 4 |
| Readability and usability | 3 | Tables for type-to-speech, realtime, DTMF. | 4 |
| Coverage of examples | 3 | Added phone, email, currency example and the reasoning snippet. | 4 |
| Search and discovery quality | 4 | Troubleshooting uses caller-facing symptoms ("twelve million"). | 4 |
| Completeness of workflow and failure modes | 3 | Added loop limits, not-found branch, secure-input failure routes. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Companion tools stated. | 4 |
| Scenario comprehensiveness | 3 | Added accessibility switches, `CORRECTIONS`, guards, tool confirmation. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | See sources. |
| Did I search neighboring constructs? | pass | Searched `readback`, `read_back`, `say-as`, `digits`, `DTMF`, `SECURE_INPUT`, `NOT_SECRET`, `confirm`, `CORRECTIONS`, `accessibility`. |
| Did I identify every authoring style and alias? | pass | `confirmation:` block vs `confirm:`; `validate` vs `validation`; camel and snake coordinator keys noted. |
| Optional helpers vs required config? | pass | `readback` is guidance. `CLEAR` and `MAX_ATTEMPTS` are required for a safe loop. |
| Reasoning-layer use of free-form guidance explained? | pass | Prompt-line behavior stated; typo risk stated. |
| Did I avoid one-pattern bias? | pass | Authored, guided, tool-confirmation, secure-input paths. |
| Could a customer solve this another supported way? | pass | A tool or `TRANSFORM` could return spoken text. Not shown. The expression is enough. |
| Evidence for "are you not considering all scenarios"? | pass | Scenario map has 42 rows with evidence or an explicit gap. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | The `CLEAR` loop, the HTTP-tool rule, and the SSML engine limit are correct and stated. | Run a live Azure call to hear `say-as` (G1). |
| Senior content writer | ready | Short sections, tables, one idea per sentence. | None. |
| Product manager/customer enablement | ready | A partner can copy the three FLOW patterns and verify with the call script. | None. |

## Open gaps and doc-vs-code discrepancies

- **G1.** No live call. Spoken output of spaced digits and of `say-as` was not heard.
- **G2. Doc vs code.** `voice.mdx` says SSML is read by Google, Azure, and Amazon Polly. Code sends SSML only to the Microsoft engine on KoreVG pipeline voice (`resolveSsmlCapableEngineKey`; adapter test "ssml dropped"). The article states the code behavior. 17.2 should say the same. Escalate to the 17.2 author.
- **G3.** `SECURE_INPUT` on realtime speech-to-speech was not found in code. The article makes no realtime claim for it.
- **G4.** `coordinator_policy.accessibility.confirm_critical_values` and `spell_sensitive_values` only add a coordinator prompt line "when Runtime requests it". I found no runtime code that makes that request. The article tells readers not to rely on them.
- **G5.** `speaking.pronunciations_ref` and `speaking.phrases_ref` are stored and traced only. I found no runtime consumer. The article does not mention them.
- **G6.** The platform has no spelling-alphabet helper. Disambiguating B and D is left to the author.
- **G7.** `flow.mdx` says the `SECURE_INPUT` delivery tool must be an HTTP project tool (the sentence is commented out in the source). Code confirms the HTTP requirement (`no_http_binding`). The article states it.
- **G8.** ISO date speech converts only a bare ISO date and uses English month names. Non-English calls get English month names. Not verified on a non-English call.
- **G9.** `CORRECTIONS: true` wording ("Got it, I've updated the ...") comes from the reference. Harness only compiled it.
- **G10. Decision for the user.** The article recommends REGEX_REPLACE spacing as the portable method because SSML works on one engine only. Confirm this is acceptable as guidance.
