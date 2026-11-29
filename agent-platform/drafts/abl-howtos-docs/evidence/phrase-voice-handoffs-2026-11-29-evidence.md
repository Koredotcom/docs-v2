# Evidence: phrase-voice-handoffs

**Date:** 2026-11-29
**Topic:** 17.6 - How to phrase handoffs in a voice conversation
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/phrase-voice-handoffs-2026-11-29-draft.md`
**Release:** `hotfix_Artemis_1.10.3` (code repo read-only, branch head `211196a5720`)
**Workflow:** New article. No prior draft or evidence.

## Validation harness

- Compile: `validateABL` bundled from the 1.10.3 source. Command: `cd .../scratchpad/h && node v.mjs <file>.abl [more.abl]`.
- Test files: `.../scratchpad/agentB/` (`Front_Desk.abl`, `a46/*.abl`, `t46_*.abl`, `neg/p*.abl`). Draft blocks re-extracted to `art46/block1-5.abl`.
- Handoff blocks need their target in the same compilation. Blocks 1 and 3 were validated together with block 2 (`Billing_Desk`). Result: zero errors and zero warnings for both pairs.
- No live call and no SIP trunk. Runtime behavior rests on code reading and on the tests named below.

## Sources inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/services/execution/handoff-output-policy.ts` | Truth table of `EXPERIENCE_MODE` and `speaking.handoffs` on voice. |
| `apps/runtime/src/services/execution/__tests__/handoff-output-policy.test.ts` | Pins each table row. |
| `apps/runtime/src/services/execution/conversation-behavior-resolver.ts` (310-335) | `shouldSpeakInternalHandoffAnnouncement` (`brief` or `explicit`), `shouldSpeakHumanHandoffAnnouncement` (anything but `silent`). |
| `apps/runtime/src/services/execution/routing-executor.ts` (3340-3405, 14970-15200, 15040-15090, 19265-19300) | Announcement resolution, `handoff_message_voice` lookup, `{{target}}` labels, realtime deferral, async waiting message. |
| `apps/runtime/src/services/execution/authored-text-render.ts` | Fallback to the platform default only when the rendered text is empty. |
| `apps/runtime/src/services/execution/localized-messages.ts` (639-700) | Resolution order: catalog, agent `MESSAGES`, default. |
| `packages/compiler/src/platform/constants.ts` (171, 238-240) and `packages/shared/src/prompts/prompt-catalog.ts` (782, 814-825) | Default texts: handoff line, escalation voice template. |
| `packages/compiler/src/platform/ir/validate-coordination-config.ts` (20-30, 450-467) | `{{target}}` warning, custom voice tool checks. |
| `packages/core/src/parser/agent-based-parser.ts` (9686-9700) | Unknown `EXPERIENCE_MODE` returns undefined (silent). |
| `apps/runtime/src/services/execution/routing-executor.ts` (22940-23010, 23440-23640) | Escalation line source, `human: silent` gate, voice leg transfer, `ESCALATION_VOICE_NOT_CONFIGURED`, `ESCALATION_BLOCKED_SECURE_INPUT_ACTIVE`, failure line. |
| `apps/runtime/src/services/execution/escalation-template-renderer.ts` | Order of escalation templates; 600 character and 100 word voice limit; fallback to the built-in line; leak replacement. |
| `packages/shared/src/prompts/template-engine.ts` (575-615) | Escalation template variables and limits. |
| `apps/runtime/src/services/voice/escalation-voice-transfer.ts` | Opt-in is `call_transfer_type` only; the line goes in as the transfer `message`; speech is discarded at transfer. |
| `apps/runtime/src/services/execution/llm-wiring.ts` (425-445, 2905-3010) | Authored `transfer_method` applies only when the project sets none. |
| `apps/runtime/src/services/voice/korevg/pre-transfer-announcement-policy.ts` | 600 character cap, 12 s floor, 45 s ceiling, played or timeout outcome. |
| `apps/runtime/src/services/execution/transfer-tool-executor.ts` (236-245, 925-950) | Public `call_transfer` keys: `callTransferType`, `message`, `language`, `headers`. |
| `apps/runtime/src/__tests__/channels/korevg-authored-respond-before-transfer.e2e.test.ts` | FLOW `RESPOND` then `call_transfer`; announcement plays in full; failure line. |
| `apps/runtime/src/__tests__/execution/ablp-4688-handoff-child-authored-respond-loss.test.ts` | Real `ON_SUCCESS`/`ON_FAIL` after `call_transfer`. |
| `apps/runtime/src/__tests__/escalation-silent-human-handoff.test.ts` | `human: silent` for flow step and deterministic trigger; model call unchanged; failures spoken. |
| `apps/runtime/src/__tests__/korevg-session-transfer-default-announcement.test.ts` | Channel `defaultTransferAnnouncement`. |
| `apps/runtime/src/services/voice/korevg/korevg-session.ts` (36783-36830) | `onHandoffTransition` speaks the line as interim speech. |
| `apps/runtime/src/services/filler/types.ts`, `config.ts`; `packages/core/src/types/agent-based.ts` (2595-2630) | `filler_handoff` keys. |
| `apps/runtime/src/services/voice/korevg/grok-llm-payload.ts`, `realtime-provider-adapter.ts` | `internalHandoffSpeech` reaches realtime adapters. |
| `agent-platform/abl/reference/multi-agent-and-supervisor.mdx`, `lifecycle-and-hooks.mdx`, `tools.mdx`, `flow.mdx` | Allowed reference. |
| `agent-platform/drafts/abl-howtos-docs/articles/escalate-to-human.md` | Existing article. Checked for overlap and consistency. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `HANDOFF` with `EXPERIENCE_MODE` omitted: silent on voice | yes | policy test row "omitted shared voice mode stays silent" | covered |
| `speaking.handoffs.internal: brief` / `explicit` speaks | yes | policy test rows | covered |
| `internal` other value: silent, no diagnostic | yes | `shouldSpeakInternalHandoffAnnouncement`; harness p1 clean | covered |
| `EXPERIENCE_MODE: shared_voice_handoff` explicit on voice speaks | yes | policy test row | covered |
| `EXPERIENCE_MODE: visible_handoff` always speaks | yes | policy test row | covered |
| `EXPERIENCE_MODE: human_escalation` speaks unless `human: silent` | yes | policy test rows | covered |
| `EXPERIENCE_MODE: silent_delegate` hides transition and child output | yes | policy test row; `suppressChildOutput` | covered |
| `DELEGATE` default `silent_delegate` | yes | `resolveDelegateExperienceMode` | covered |
| Unknown `EXPERIENCE_MODE` | yes, silent | parser returns undefined; harness p4 clean | covered |
| `MESSAGES: handoff_message_voice` | yes | `routing-executor.ts` 14976; harness Front_Desk | covered |
| `{{target}}` in the line | yes, warning | harness p2; `routing-executor.ts` 3389 | covered |
| Session values in the line | yes | `values: {...session.data.values, target}` | covered |
| Empty render falls back to default | yes | `authored-text-render.ts` | covered |
| Locale resolution order | yes | `localized-messages.ts` | covered (one line) |
| `remote_handoff_message_voice` for remote agents | yes | `routing-executor.ts` 17726 | not covered; remote agents are out of scope here (G6) |
| `MESSAGES: filler_handoff` and language suffix | yes | types 2595-2630; harness Front_Desk | covered |
| Filler timing and generated fillers | yes | `filler/` service | out of scope; 17.7 owns it |
| ESCALATE voice leg transfer with `call_transfer_type` sip/pstn | yes | `escalation-voice-transfer.ts`; harness Front_Desk | covered |
| `routing.voice` without `call_transfer_type`: refused at runtime, clean at compile | yes | `routing-executor.ts` 23490; harness p3 | covered |
| `call_transfer_type: custom` | yes | harness p5 error without tools; reference | covered (table row) |
| Genesys Audio Connector path | yes | `routing-executor.ts` 23140-23240 | mentioned only |
| `transfer_method` project vs authored | yes | `llm-wiring.ts` 2960-2990 | covered |
| Escalation line default (voice) | yes | `prompt-catalog.ts` 814-825 | covered |
| `escalation_format` override | yes | `escalation-template-renderer.ts`; harness p6, p8 | covered |
| `escalation_format` variables | yes | `template-engine.ts` 575-585 | covered |
| 600 character / 100 word limit, fallback to built-in line | yes | `escalation-template-renderer.ts` 98-104; harness p9 clean | covered |
| `speaking.handoffs.human: silent` | yes | `escalation-silent-human-handoff.test.ts` | covered |
| Model `__escalate__` unaffected by `human: silent` | yes | same test | covered |
| FLOW `THEN: ESCALATE WITH REASON ... PRIORITY ...` | yes | harness Dispute_Intake | covered |
| FLOW `RESPOND` then `call_transfer` with `ON_SUCCESS`/`ON_FAIL` | yes | e2e test; ablp-4688 test; harness Card_Activation_Transfer | covered |
| `call_transfer` `message` (600 characters) | yes | `pre-transfer-announcement-policy.ts` | covered |
| Pre-transfer wait sized from the text, 12 s minimum bound, 45 s maximum, released at playback complete | yes | same file | covered |
| Channel `defaultTransferAnnouncement` | yes | default-announcement test | covered (one sentence) |
| Pinned `sipTransferId`, `default_source: config` | yes | harness Card_Activation_Transfer; reference | covered |
| `RESOLVE_SIP_DESTINATION` | yes | reference | mentioned only |
| SIP headers, Genesys headers, BYE headers | yes | reference; code | out of scope; transfer reference owns it |
| Escalation blocked while secure input is active | yes | `routing-executor.ts` | covered |
| Failure line `I could not connect you to an agent right now...` | yes | `failVoiceEscalation` literal | covered |
| Realtime: transition line | yes | `routing-executor.ts` 15050-15075 | covered (table) |
| Realtime: `filler_handoff` | gap | not read | hedged |
| Realtime: `internalHandoffSpeech` per provider | partial | Grok payload reads it; others pass it through | covered (hedged) |
| Return-leg speech after `EXPECT_RETURN: true` | yes | `korevg-returned-agent-speech*.ts` | not covered; belongs to returnable-handoff article |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Policy table test; escalation silent test; authored-respond e2e test | covered | No live call. |
| Required companion resources identified | `Billing_Desk` shown. Agent Transfer destination and SIP trunk marked project-local. `sip:cards@sbc.example.com` marked placeholder. | covered | Customer supplies the destination. |
| Referenced variables have sources | `caller_name`, `invoice_number`, `dispute_amount` listed | covered | None. |
| Fallback, failure, ambiguity behavior verified | Refused escalation, failed transfer, `ON_FAIL` step, empty render fallback, over-limit escalation text | covered | Deep failure design belongs to 17.8. |
| Customer verification path defined | Seven-step call test with trace events | covered | Trace event names from code: `handoff`, `escalation`, `escalation_triggered`, `tool_call` with `source: escalation`. |
| Production readiness checklist included | Section present | covered | None. |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Front_Desk` (minimal) | full-document | parse + compile with block 2 | pass | none. Alone it reports `INVALID_HANDOFF_TARGET`. | kept |
| Block 2 `Billing_Desk` | full-document | parse + compile | pass | none | kept |
| Block 3 `Front_Desk` (with ESCALATE) | full-document | parse + compile with block 2 | pass | none. Removed an unused `internal` plus explicit `EXPERIENCE_MODE` pairing during review. | kept |
| Block 4 `Card_Activation_Transfer` | full-document | parse + compile | pass | none. First run warned `ORPHANED_STEP`, `MISSING_PARAM_DESCRIPTION`, `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION`; fixed with `ON_FAIL`, param descriptions, `confirm: never`. | kept |
| Block 5 `Dispute_Intake` | full-document | parse + compile | pass | none. First run included a deterministic trigger that would bypass the authored line; removed. | kept |
| Negative p1 to p9 | evidence only | parse + compile | as expected | p1, p3, p4, p6 to p9 compile clean (no diagnostic). p2 warns `CUSTOMER_VISIBLE_HANDOFF_TARGET_PLACEHOLDER`. p5 errors `CUSTOM_VOICE_TOOLS_REQUIRED`. | kept |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Replaced reference claims with the policy truth table, escalation renderer order, and transfer code facts. | 4 |
| Depth of conceptual explanation | 4 | Added the four-controls table and the "handoff vs transfer" split before examples. | 4 |
| Readability and usability | 3 | Tables for mode, keys, constructs. Short sections. | 4 |
| Coverage of examples | 3 | Added transfer, flow escalation, and combined agent examples. All validated. | 4 |
| Search and discovery quality | 4 | Troubleshooting uses the exact text callers hear ("Escalated to human agent"). | 4 |
| Completeness of workflow and failure modes | 3 | Added refused escalation, failed transfer, over-limit text, secure-input block. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Placeholder SIP address marked. | 4 |
| Scenario comprehensiveness | 3 | Added `silent_delegate`, unknown mode, locale order, empty-render fallback. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | See sources. |
| Did I search neighboring constructs? | pass | Searched `EXPERIENCE_MODE`, `handoff_message`, `filler_handoff`, `escalation_format`, `call_transfer`, `sip`, `human_escalation`, `silent_delegate`, `onHandoffTransition`. |
| Did I identify every authoring style and alias? | pass | `CONTEXT` block vs shorthand, `RETURN` vs `EXPECT_RETURN`, camel/snake coordinator keys. Only the used forms are shown. |
| Optional helpers vs required config? | pass | `call_transfer_type` is required for voice escalation. `handoff_message_voice` is optional. |
| Reasoning-layer use of free-form guidance? | pass | `internal` and `human` values are matched exactly. They are not model guidance. |
| Did I avoid one-pattern bias? | pass | Three transfer constructs. Three ways to set the line. |
| Could a customer build the scenario another supported way? | pass | A `hook` or `ON_ERROR` can hand off. `THEN: HANDOFF` in `ON_ERROR` exists (reference). Out of scope; belongs to 17.8. |
| Evidence for "are you not considering all scenarios"? | pass | 42 scenario rows with code or test evidence. Gaps G1 to G8 listed. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | The mode truth table, the voice-escalation opt-in, and the announcement-before-transfer rule match the code. | Run a live SIP transfer test (G1). |
| Senior content writer | ready | Answer first. Tables carry the decisions. One idea per paragraph. | None. |
| Product manager/customer enablement | ready | A partner can pick a mode, set the line, and verify with the call script. The silent default is stated up front. | None. |

## Open gaps and doc-vs-code discrepancies

- **G1.** No live call and no SIP trunk. Announcement audio, transfer timing, and trace events are code-read only.
- **G2. Doc vs code.** `multi-agent-and-supervisor.mdx` lists `transfer_method` and `call_transfer_type` as equal fields of `routing.voice`. Code opts in on `call_transfer_type` only (`buildEscalationCallTransferParams`). A `voice` block with only `transfer_method` is refused at run time with `ESCALATION_VOICE_NOT_CONFIGURED`. There is no compile diagnostic (harness p3). The article states the code behavior.
- **G3. Doc vs code.** `multi-agent-and-supervisor.mdx` says `shared_voice_handoff` is "hand off while keeping a single shared voice experience". Code makes it silent when omitted and speaking when set explicitly on a voice call. The article states the code behavior.
- **G4.** An unknown `EXPERIENCE_MODE`, an unknown `speaking.handoffs.*` value, and an over-limit `escalation_format` all pass compile with no diagnostic. Suggest compiler warnings. Escalate to the product team.
- **G5.** The existing article `escalate-to-human.md` says the voice confirmation reads "Escalated to human agent. Reason: ... Priority: high." This agrees with the code default. That article does not mention `escalation_format` as the voice override. No conflict.
- **G6.** `remote_handoff_message_voice` and async handoff waiting messages exist. The article does not cover remote agents.
- **G7.** `brief` and `explicit` give the same spoken line in the code reviewed. No difference found. The article says so.
- **G8.** The `filler_handoff` text is documented as pipeline voice. Realtime filler for handoffs was not read.
- **G9. Decision for the user.** The article states code constants (12 s floor, 45 s ceiling, 600 characters, 100 words). Confirm you want them in customer docs.
- **G10.** Hedge: where a project locale entry exists for `handoff_message_voice` or `escalation.voice`, it wins over the agent `MESSAGES`. Studio authors those entries. The article tells the reader to check project locale entries first when text does not change.
