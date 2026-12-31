# Evidence: phrase-voice-handoffs

**Date:** 2026-12-29
**Topic:** 17.6 - How to phrase handoffs in a voice conversation
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/phrase-voice-handoffs-2026-12-29-draft.md`
**Workflow:** Refresh. Baseline `hotfix_Artemis_1.10.3` (`211196a5720`), current `hotfix_Artemis_1.11.2` (`db320f30555`), read-only.

## Sources

| File | Result of path-scoped diff |
| ---- | -------------------------- |
| `services/execution/handoff-output-policy.ts`, `escalation-template-renderer.ts` | Unchanged. |
| `services/execution/routing-executor.ts` | Handoff line lookup, realtime deferral, voice refusal, secure-input block, `human: silent` gate still match. |
| `services/voice/escalation-voice-transfer.ts`, `korevg/pre-transfer-announcement-policy.ts` | Adds BYE helpers and an `interrupted` outcome. No article claim changes. |
| `services/voice/voice-feature-capabilities.ts`, `execution/transfer-tool-executor.ts` | Read by reviewer: transfer support by voice transport. |
| `execution/constraint-checker.ts`, `routing-executor.ts` (~32742, ~33044) | Read by reviewer: constraint and `ON_FAILURE` escalate set `isEscalated` only. |
| `services/filler/*`, `runtime-executor.ts` | Large rework. `filler_handoff` still applies. Delay gate and project switches apply. |
| `services/voice/korevg/korevg-session.ts`, `amazon-connect-a2a-transfer.ts` | New Amazon Connect Voice escalation path. |
| `korevg/openai-silent-handoff-prompt.ts`, `grok-llm-payload.ts`, `korevg-router.ts` | Realtime handling of `speaking.handoffs.internal`. |
| `packages/core/src/parser/agent-based-parser.ts` (`parseMessages`) | Keys are lowercased, so `filler_handoff_fr-CA` works. |
| `packages/shared/src/prompts/template-engine.ts` | 600 character and 100 word voice limit unchanged. |
| `packages/compiler/src/platform/ir/validate-coordination-config.ts` | New `child_history` and `RESUME_INTENT_WHEN` checks. Not used here. |

New but left out: `speaking.delivery.contextual` (user decision for 17.3), caller-speech filler modes (17.5 owns them), `child_history` and `RESUME_INTENT_WHEN` (handoff articles own them).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| No `EXPERIENCE_MODE` (silent unless `internal` is `brief`/`explicit`) | yes | `handoff-output-policy.ts` | covered |
| `shared_voice_handoff`, `visible_handoff`, `human_escalation`, `silent_delegate` | yes | `handoff-output-policy.ts`; `silent_delegate` delegate default, `routing-executor.ts` ~3582 | covered |
| `speaking.handoffs.internal` / `human`; free values | yes | `conversation-behavior-resolver.ts` ~376-389; probe `brif` gave no diagnostic | covered |
| `handoff_message_voice`, locale order, `{{target}}` warning | yes | `routing-executor.ts` ~16329; probe gave `CUSTOMER_VISIBLE_HANDOFF_TARGET_PLACEHOLDER` | covered |
| `remote_handoff_message_voice` | yes | `routing-executor.ts` ~19248 | covered (added) |
| `filler_handoff`, `filler_general`, language suffix | yes | `filler/message-pools.ts` ~76-95 | covered; `filler_general` left out, filler article owns it |
| `ESCALATE` with `call_transfer_type` sip or pstn | yes | `escalation-voice-transfer.ts` | covered |
| `call_transfer_type: custom` | yes | `routing-executor.ts` custom branch | covered |
| `transfer_method`, project value wins | yes | `llm-wiring.ts` ~3380; `transfer-tool-executor.ts` ~722 | covered |
| `routing.voice.sip_transfer_id` destination | yes | `escalation-voice-transfer.ts`, `call-transfer-destination.ts` ~415 | covered (added) |
| Routing list per channel | yes | `resolveActiveEscalationRouting` | out of scope: `escalate-to-human` owns it (linked) |
| Genesys Audio Connector, Amazon Connect Voice paths | yes | `routing-executor.ts` ~24753; `korevg-session.ts` ~52285 | covered |
| Transfer support by voice transport | yes | `voice-feature-capabilities.ts` | covered (added) |
| Constraint `ON_FAIL: ESCALATE`; handoff/delegate `ON_FAILURE: escalate` | yes, marking only | `constraint-checker.ts`; `routing-executor.ts` ~32742, ~33044; `channels/amazon-connect/outcome-mapper.ts` | covered (corrected) |
| `ON_ERROR` `THEN: ESCALATE`, guardrail escalate, authored line | yes | `routing-executor.ts` ~24585 | covered; constructs table linked |
| `escalation_format`, locale, override, limits, withheld reason | yes | `escalation-template-renderer.ts`; limits 600/100 | covered |
| `call_transfer` FLOW step, `message`, `BARGE_IN`, `ON_FAIL` | yes | `transfer-tool-executor.ts`; harness | covered |
| Speech queued before transfer | yes, streaming TTS only, 12 s | `korevg-session.ts` `playPendingSpeechBeforeTransfer`, ~1568 | covered (corrected) |
| Channel default pre-transfer line | yes | `korevg-session.ts` `dispatchVoiceTransferAndAwait` | covered |
| Realtime transition line | yes: OpenAI, Gemini, Grok, Nova Sonic | `routing-executor.ts` ~8465, ~16405 | covered (corrected) |
| Realtime transition line, Azure OpenAI | gap | Not in the deferred provider list | hedged |
| Realtime `filler_handoff` | gap | Not traced | hedged |
| `RESOLVE_SIP_DESTINATION` | yes | reference `flow.mdx` | linked; reference owns it |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Code reading. No live call. Tests not run. | covered | Live behavior not verified. |
| Required companion resources identified | `Billing_Desk`; project transfer destination; placeholder SIP address | covered | None. |
| Referenced variables have sources | `caller_name`, `invoice_number`, `dispute_amount` | covered | None. |
| Fallback/failure/ambiguity behavior verified | Refused escalation, `ON_FAIL`, over-limit text, marking-only forms, unsupported channels | covered | Failure lines not heard on a call. |
| Customer verification path defined | Seven-step call test | covered | Trace names not checked on a call. |
| Production readiness checklist included | Section present | covered | None. |

## Example validation

Harness: `validateABL` bundled from 1.11.2 source. Re-run by the reviewer after edits, in `/private/tmp/claude-504/s/415441608223/scratchpad/review-phrase-voice-handoffs/`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 `Front_Desk` | full-document | parse + compile with block 2 | pass | none | kept |
| Block 2 `Billing_Desk` | full-document | parse + compile | pass | none | kept |
| Block 3 `Front_Desk` with `ESCALATE` | full-document | parse + compile with block 2 | pass | none | kept |
| Block 4 `Card_Activation_Transfer` | full-document | parse + compile | pass | none | kept; prose limits corrected |
| Block 5 `Dispute_Intake` | full-document | parse + compile; gate step checked in `flow-step-executor.ts` ~32983 | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` on `dispute_amount > 500`. Intentional: the field is required. | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed wait times, realtime providers, marking-only wording. | 4 |
| Depth of conceptual explanation | 4 | Added the channel support table. | 4 |
| Readability and usability | 4 | Short bullets and tables. | 4 |
| Coverage of examples | 3 | Said what each announcement method guarantees. | 4 |
| Search and discovery quality | 4 | Troubleshooting symptoms reworded. | 4 |
| Completeness of workflow and failure modes | 3 | Added unsupported channels and lost-line case. | 4 |
| Customer/partner self-service readiness | 3 | Customer can now tell if the channel can transfer. | 4 |
| Scenario comprehensiveness | 3 | Added `sip_transfer_id`, remote handoff message, channels. | 4 |
| Article completeness | 3 | Evidence map completed. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, examples? | pass | Runtime files above; harness on five blocks and two probes. Tests located (`handoff-output-policy.test.ts`, `korevg-session-transfer-preflush.test.ts`), not run or read. `examples/` not searched. Parser checked for `MESSAGES` keys only. |
| Searched synonyms and neighbors? | pass | `handoff`, `ESCALATE`, `ON_FAILURE`, `call_transfer`, `transfer_to_agent`, `filler_`, `escalation_format`, `agent_transfer`. |
| Every authoring style, alias, default, fallback? | fix-needed, fixed | Added `routing.voice.sip_transfer_id` and `remote_handoff_message_voice`. |
| Optional separated from required? | pass | `call_transfer_type` required on voice. All `MESSAGES` keys optional. |
| Free-form guidance explained? | pass | Prompt-only trigger in block 3; natural-language `WHEN` in blocks 1 and 3. |
| Preferred pattern not the only one? | pass | Three transfer constructs and three announcement methods. |
| Another code-supported way not mentioned? | pass | Routing list, `RESOLVE_SIP_DESTINATION`, `transfer_to_agent`: linked or owned by other articles. |
| Evidence for "all scenarios"? | pass | Variant map above, with two marked gaps. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Channel and provider limits stated. Examples compile. | Before go-live: live SIP call, Azure OpenAI and non-streaming TTS tests. Recorded as not verified. |
| Senior content writer | ready | Goal first; tables; searchable symptoms. | None blocking. Article is long. |
| Product manager/customer enablement | ready | Channel table and checklist support decisions. | None blocking. |
