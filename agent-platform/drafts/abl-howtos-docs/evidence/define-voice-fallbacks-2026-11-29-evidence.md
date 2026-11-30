# Evidence: define-voice-fallbacks (topic 17.8)

Date: 2026-11-29. Codebase: `abl-platform`, branch `hotfix_Artemis_1.10.3`. Draft: `reviews/define-voice-fallbacks-2026-11-29-draft.md`.

## Sources inspected

ABL reference (allowed): `voice.mdx`, `behavior-profiles.mdx` (voice turn-taking, `on_no_input`), `lifecycle-and-hooks.mdx` (`on_no_input_exhausted`, `on_caller_hold_limit`, ON_ERROR, MESSAGES, voice delivery for lifecycle replies), `flow.mdx` (step-level no-input, step ON_ERROR, model-failure fallback lines), `multi-agent-and-supervisor.mdx` (voice transfer settings, COMPLETE, SIP headers on BYE), `tools.mdx`, `errors-and-warnings.mdx` (codes).

Existing HowTos used for consistency (allowed by the skill): `escalate-to-human.md` and its evidence (ON_ERROR `THEN: ESCALATE` marks only; flow terminal escalates), `configure-agent-execution-settings.md` (`fallback_model` does not switch), `end-conversation-with-complete.md`.

Code:

- `packages/compiler/src/platform/ir/validate-no-input-targets.ts`, `flow-terminal-target.ts` (`on_exhausted` classification; errors and warnings), `compiler.ts` `compileErrorHandling` (generated default handler: `error_default`, retry 1, 1,000 ms, `continue`).
- `apps/runtime/src/services/voice/no-input-config.ts` (defaults: `enabled: false`; built-in final line; route only on channel `korevg`), `korevg/korevg-session.ts` (`handleNoInputExhausted` ~11100-11250; below-confidence gate ~33110; TTS failure traces ~12814; stream unavailable ~12777; `TTS_NO_AUDIO_MAX_RETRIES_PER_CALL = 2`; transfer failure paths ~11290, ~43680), `voice/transfer-outcome-coordinator.ts` (fixed line, 4,000 ms model wait, 20,000 ms confirm timeout), `voice-feature-capabilities.ts` and `voice-turn-coordinator.ts` (`voice_feature_diagnostic`).
- `apps/runtime/src/services/execution/flow-step-executor.ts` (~12960-13090: retries run before handler `SET`/`RESPOND`; `tool_call_retry`, `tool_call_retry_skipped`, `error_handler_response`), `flow-tool-retry-policy.ts` (no retry when effect is uncertain).
- `packages/shared/src/validation/channel-recovery.ts`, `apps/runtime/src/services/recovery/channel-recovery.ts`, `runtime-executor.ts` ~20746, `llm/session-llm-client.ts` ~4265 and ~4505 (sequential fallback and hedging).
- `packages/shared-kernel/src/constants/trace-event-registry.ts` (trace names), Studio `packages/i18n/locales/en/studio.json` (Voice No-Input Defaults, Caller hold, Channel recovery, Backup credential, Nova action fallback), `RuntimeConfigTab.tsx`.

Tests read: `korevg-no-input.e2e.test.ts` (configs, `voice_no_input_exhausted`, unresolved transfer plays final message then hangs up), `korevg-tts-no-audio-recovery.e2e.test.ts`, `runtime-owned-speech-korevg-failure.integration.test.ts`, `korevg-caller-hold*.e2e.test.ts` (names only), `voice-feature-capabilities.test.ts`, `examples/voice-bargein-repro-ablp2232` (real syntax).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Silent caller: agent `on_no_input` | yes | `no-input-config.ts`; example agent; blocks 1 and 3 | covered |
| Step-level `VOICE: ON_NO_INPUT` | yes | `flow.mdx`; block 3 clean | covered |
| Project default `voiceNoInput` (hangup, transfer, handoff) | yes | Studio strings; `behavior-profiles.mdx` | covered (table sentence) |
| `on_exhausted`: `hangup`, `custom`, `transfer`, `hook`, `ESCALATE`, step name | yes | `validate-no-input-targets.ts`, `flow-terminal-target.ts`; probes n1, n2 | covered |
| `on_no_input_exhausted` hook with `HANDOFF` | yes | block 1 clean; n1 error without hook | covered |
| Low-confidence or empty STT | yes | `korevg-session.ts` ~33110: discard counts as silence and advances retries | covered |
| `ON_ERROR` agent-level (`llm_error`, `tool_error`, `default`, SUBTYPE) | yes | blocks 1 and 4; n3 (`ON_ERROR_HANDLER_TYPE_DRIFT`) | covered |
| Step-level `ON_ERROR` on a `CALL` with `RETRY` | yes | block 1; `flow-step-executor.ts` retries before `RESPOND` | covered |
| Generated default handler and `error_*` fallback lines | yes | `compileErrorHandling`; `flow.mdx` table | covered |
| `ON_ERROR` `VOICE` block (agent-level only) | yes | `flow.mdx`; block 4 clean | covered |
| `ON_ERROR` `THEN: ESCALATE` reaching a person | no | Marks only (existing HowTo evidence; `flow-step-executor.ts` 22135, `reasoning-executor.ts` 22237 per that evidence) | covered as a mistake |
| `fallback_model` | no (compiles, never switches) | Existing HowTo `configure-agent-execution-settings` | covered as a mistake |
| Project channel recovery: sequential model fallback | yes | `session-llm-client.ts` ~4505 | covered |
| Project channel recovery: hedging | yes | `session-llm-client.ts` ~4265 | covered, links to 17.7 |
| Project channel recovery: localized recovery lines for errored turns | yes | `runtime-executor.ts` ~20746 | covered with limit (call stays open) |
| Recovery voice keys `voice.recovery.asr_*`, `tts_unavailable` | gap | Catalog and coordinator define them. No pipeline path found that raises STT or TTS failures as an errored turn. | not promised in the article |
| Caller hold limit (end, transfer, hook) | yes | `voice.mdx`, `lifecycle-and-hooks.mdx`, Studio strings; n3 error | covered |
| Transfer failure line | yes | `transfer-outcome-coordinator.ts` | covered |
| TTS no-audio retry; streaming unavailable; backup credential | yes | `korevg-tts-no-audio-recovery.e2e.test.ts`; `korevg-session.ts` ~12777; Studio `admin.voice.fallback` strings | covered |
| COMPLETE hang-up and SIP headers on BYE | yes | `multi-agent-and-supervisor.mdx`; block 2 (`f3`) clean | covered |
| Realtime Nova Sonic failed tool call fallback | yes | Studio `nova_action_fallback_*` strings | covered (table row) |
| Unsupported-feature degradation (hook on realtime, dynamic no-input, caller hold, features by transport) | yes | `voice-feature-capabilities.ts`; `behavior-profiles.mdx`; Studio strings | covered (table) |
| Gateway disconnect and session reattach | gap | `voice_session_reattach` trace exists; mode is a deployment setting, `off` by default in tests | out of scope here; named in 17.9 |
| Realtime provider failures (1011 and others) | gap | `runtime-owned-speech-korevg-failure.integration.test.ts` covers provider-specific recovery. No author-facing setting. | out of scope (no author control) |
| Genesys and other transports' fallbacks | gap | Transport-specific | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reads listed above | covered | Not run on a live call. Two points rest on code reading only (see gaps 1 and 2). |
| Required companion resources identified | `get_card_status` is a project tool. `Transfer_Desk` is defined in block 1b. Transfer target is a project setting. | covered | None. |
| Referenced variables have sources | `last_four` (GATHER), `card` (CALL AS), `account_number` (GATHER) | covered | None. |
| Fallback/failure/ambiguity behavior verified | The whole article | covered | See gaps. |
| Customer verification path defined | Test table per failure with trace events | covered | Event names from the registry and emission sites. |
| Production readiness checklist included | Checklist section | covered | None. |

## Example validation

Harness: `node v.mjs <files>` from `.../scratchpad/h`. Test files in `.../scratchpad/agentC/`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1: `Card_Status_Voice` plus `Transfer_Desk` | full-document (two files) | `v.mjs f1.abl f1b.abl` | pass | none | kept |
| Block 2: `Account_Number_Voice` (step no-input, MESSAGES, ESCALATE) | full-document | `f2.abl` | pass | none | kept |
| Block 3: `Error_Voice_Delivery` (ON_ERROR with VOICE) | full-document | `f4.abl` | pass | none | kept |
| Block 4: `Closing_Voice` (COMPLETE `sip_headers`) | full-document | `f3.abl` | pass | none | kept |

Probes that shaped the article:

- First `Card_Support` draft: warnings `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION` (side-effect tool), `UNDEFINED_CONDITION_VAR` (`block_card.blocked`, `transfer_reason`). Replaced by a read-only status tool and a handoff with no context variable.
- `Transfer_Desk` with `WHEN: transfer_reason IS SET`: warning `W801` (no source). Replaced with a flow that ends in `THEN: ESCALATE`.
- `ESCALATE` trigger `WHEN: always` on an error agent would escalate every call; removed (block 3 has no trigger).
- Probe `n1.abl`: `on_exhausted: hook` with no hook: error `NO_INPUT_TARGET_NO_HOOK`.
- Probe `n2.abl`: `on_exhausted: transfer` at agent level: warning `NO_INPUT_TRANSFER_UNRESOLVED` ("no transfer target can be resolved, so the call will end after the final message").
- Probe `n3.abl`: `RESPOND` in `on_caller_hold_limit`: error `CALLER_HOLD_HOOK_RESPOND_UNSUPPORTED`; handler type `tool_timeout`: warning `ON_ERROR_HANDLER_TYPE_DRIFT`.
- Probe `n4.abl`: an agent with no `on_no_input` compiles clean (silence handling stays off).

Final check: all 5 fenced blocks were re-extracted from the draft text and re-run (`agentC/final/b1..b5.abl`; b1 and b2 together as the pair): zero errors, zero warnings. In the article the pair is two files, so the article has 5 blocks; the table above lists the pair as one row.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Removed reference-only claims. Corrected `ON_ERROR` `ESCALATE`, `transfer`, retry order after code reads. | 4 |
| Depth of conceptual explanation | 3 | Decision table, failure table, per-failure mechanics before examples. | 4 |
| Readability and usability | 4 | Tables, short sentences, answer first. | 4 |
| Coverage of examples | 3 | Four validated full-document blocks across silence, tool, model, hold, transfer, COMPLETE. | 4 |
| Search and discovery quality | 3 | Headings and symptoms use caller-search wording (silent caller, call ends, transfer fails, hold). | 4 |
| Completeness of workflow and failure modes | 3 | Test table per failure, checklist, mistakes, troubleshooting. | 4 |
| Customer/partner self-service readiness | 3 | No repo paths. Studio labels from locale strings. | 4 |
| Scenario comprehensiveness | 3 | All `yes` rows covered; `gap` rows out of scope or named. | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | See sources. |
| Synonyms searched? | pass | `fallback`, `recovery`, `ON_ERROR`, `exhausted`, `hold`, `transfer_failed`, `no_audio`, `unsupported`, `degrade`, `backup`. |
| Authoring styles, aliases, defaults? | pass | Agent, step, project, channel, admin levels. Defaults: no-input off; generated error handler; caller hold defaults. |
| Optional helpers vs required config? | pass | Recovery policy stated as opt-in. |
| Did the first draft present a wrong pattern as the answer? | fix applied | `ON_ERROR` `THEN: ESCALATE` was in the first draft as a route to a person. Corrected to `HANDOFF` after reading the existing escalation evidence. A reviewer should check the final article contains no such use. |
| Another supported way not mentioned? | pass | Project `voiceNoInput` `handoff`, ESCALATE `custom` voice transfer (notification only; belongs in 17.6), `RETRY_STEP`, `BACKTRACK` are not detailed. |
| "Are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Defaults, ordering, and non-obvious limits are stated and match code: retries first, recovery keeps the call open, hook limits, transfer target ownership. | None. Two code-read-only claims are flagged below. |
| Senior content writer | ready | Decision table first; mechanics grouped by failure; short sentences. | The article is long. It stays as one article because each section answers one failure. |
| Product manager/customer enablement | ready | A tester can run each failure in the verification table and name the trace event. | None. |

## Open gaps and doc-vs-code discrepancies

1. `on_exhausted: hangup` with no `exhausted_message`: `handleNoInputExhausted` reaches `this.hangup('no_input_exhausted')` with no final line on pipeline voice. Realtime router paths use `resolveNoInputExhaustedMessage` (built-in line). The Studio hint says "The final message plays first". Code-read only; confirm with a call.
2. Transfer failure: the model-written line is supported through `announceFailureViaModel`. Some pipeline paths (rejected BYE release) speak the fixed line at once. The article says both. Not run.
3. Reference `voice.mdx` lists agent-level `on_exhausted: transfer` as valid. In code it always warns `NO_INPUT_TRANSFER_UNRESOLVED` and the call ends after the final message. Only the project default with an Agent Transfer target resolves. The reference should say this.
4. Channel recovery: `retry`, `reconcile_side_effect`, and `transfer_or_close` decisions only replace the reply text and return `action: continue`, `sessionEnded: false` (`applyRecoveryActionToExecutionResult`). Nothing re-runs the turn, and nothing ends or transfers the call. The Studio label "Recovery retries" suggests more. Confirm intended behavior with the owning team. The article states the observed behavior.
5. Recovery catalog keys `voice.recovery.asr_confirm`, `asr_repeat`, `barge_in`, `tts_unavailable`, `voice_reconnect`, `voice_idle_check` exist. No pipeline code path found that produces them. Not mentioned as working.
6. Reference note on `ON_ERROR` tells authors to use `THEN: ESCALATE with REASON`. The existing escalation HowTo evidence shows it does not transfer. This article avoids it.
7. `voice_tts_stream_unavailable` is emitted (`korevg-session.ts` ~12777) and Studio reads it (`error-entries.ts`), but it is missing from `VOICE_TRACE_EVENT_TYPES`. It may show as unmapped in some trace consumers.
8. Reconnect and reattach, realtime provider failures, and Genesys paths have no author setting here. Out of scope.
