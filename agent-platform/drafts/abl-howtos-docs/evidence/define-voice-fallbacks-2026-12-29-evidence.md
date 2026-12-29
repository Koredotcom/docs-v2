# Evidence: define-voice-fallbacks (topic 17.8), refresh

Date: 2026-12-29. Codebase: `abl-platform`, `hotfix_Artemis_1.11.2` @ `db320f30555`. Previous: `hotfix_Artemis_1.10.3` (`define-voice-fallbacks-2026-11-29-evidence.md`). Draft: `reviews/define-voice-fallbacks-2026-12-29-draft.md`.

## Sources inspected

- Author: path-scoped diff 1.10.3..HEAD of channel recovery, voicemail, transfer, caller hold, KoreVG and recovery services; runtime recovery, escalation, no-input and realtime backup code; compiler route validators.
- Reviewer: `parser/agent-based-parser.ts` (`parseErrorHandler`, `parseStepOnErrorBlock`, `parseOnError`), `ir/compiler.ts` (`compileErrorHandler`), `shared/validation/channel-recovery.ts`, `project-runtime-config.ts` (`newProjectCallerHoldSeed`), `llm/model-recovery.ts`, `session-llm-client.ts` (attempt limit), `execution/{authored-escalation, error-handler-router, error-taxonomy, configuration-diagnostics, flow-step-executor, reasoning-executor}.ts`, `runtime-executor.ts` (turn recovery), `recovery/channel-recovery.ts`, `voice/caller-hold/limit-action.ts`, `voice/no-input-config.ts`, `korevg-router.ts` and `realtime-backup/` (opt-in, provider selection, startup), `RuntimeConfigTab.tsx`, `studio.json`.
- Published pages for consistency: `handle-voice-turn-taking.mdx`, `escalate-to-human.mdx`, `configure-agent-execution-settings.mdx`.
- Tests: author read diffs of `channel-recovery.test.ts`, `realtime-backup-same-as-primary.test.ts`, `nova-backup-model.test.ts`. No tests were run.
- Drift: the `articles/` mirror differs from the live page only in H1, frontmatter, Back badge and Related footer.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Agent, step, project no-input | yes | `no-input-config.ts` | covered |
| `on_exhausted` `hangup`, `custom`, `hook`, `ESCALATE`, step, `COMPLETE` | yes | `korevg-session.ts`, `validate-no-input-targets.ts` | covered |
| Agent/step `on_exhausted: transfer` | no (warns, call ends) | `transfer_target_unresolved` | covered |
| Routes on realtime/Twilio | no (act as `custom`) | `no-input-config.ts` `NO_INPUT_ROUTE_CHANNEL` | covered |
| `ON_ERROR` types, subtypes, retries | yes | `error-handler-router.ts` | covered |
| `ON_ERROR` `VOICE` nested under `RESPOND`, agent keyed handler | yes | reviewer probes: IR `voice_config` present | covered |
| `ON_ERROR` `VOICE` level with `RESPOND`, list form, or step | no (silently dropped) | `parseErrorHandler` has no `VOICE` case; probes v1, v2, v4, v5 | covered |
| `ON_ERROR` `THEN: ESCALATE` (CALL, validation, reasoning) | yes, full escalation | `authored-escalation.ts`, `flow-step-executor.ts` | covered |
| `llm_error` in a scripted flow during field collection | gap (NER stage errors are stored, not thrown, by code reading) | `runV2Extraction`, `extraction_unavailable` | covered as "do not expect it" |
| Code Tool non-retryable error | yes (not retried) | `flow-tool-retry-policy.ts` | covered |
| Text backup models, purposes, attempts 0-4 (default 1) | yes | schema, `model-recovery.ts` | covered |
| `fallback_model` as last backup | yes, within the attempt limit | `planModelRecovery`; `modelCalls >= plan.maxAttempts` | covered |
| Request hedging, recovery messages | yes | `studio.json`, schema | covered |
| Realtime voice backup | yes; Studio section has no feature flag | `opt-in.ts`, `RuntimeConfigTab.tsx` | covered |
| Call starts on backup when the main provider cannot start | yes | `korevg-router.ts` `prepareRealtimeStartup` | covered |
| Caller hold limit actions; new-project default `hangup` | yes | `newProjectCallerHoldSeed` | covered |
| Transfer failure line (4,000 ms) | yes | `transfer-outcome-coordinator.ts` | covered |
| TTS retry, stream unavailable, backup credential | yes | author check; not re-verified | covered |
| Voicemail and outbound answering-machine settings | yes | `voicemail-config.ts` | out of scope: outbound dialing |
| Session reattach, Genesys fallbacks | gap | no author control verified | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | code above; IR probes | covered | Code reading only; no live call. |
| Required companion resources identified | `get_card_status`, `Transfer_Desk`, Agent Transfer target, hold limit action, backup models, Nova voice service | covered | None. |
| Referenced variables have sources | `last_four`, `card`, `account_number`, `issue_resolved` | covered | None. |
| Fallback/failure/ambiguity behavior verified | whole article | covered | Transfer started from the hold hook not traced or run. |
| Customer verification path defined | Verification table | covered | No test run on a live call. |
| Production readiness checklist included | checklist | covered | None. |

## Example validation

Harness, rebuilt by the reviewer from HEAD source: `validateABL` (parse and compile), plus a `parseAgentBasedABL` + `compileABLtoIR` IR dump. Files in `scratchpad/review-define-voice-fallbacks/`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Card_Status_Voice` | full-document | parse + compile with block 2; IR dump | pass | none | code kept; prose fixed (no scripted model call, hold action setting) |
| Block 2 `Transfer_Desk` | full-document | parse + compile with block 1; IR dump | pass | none | kept |
| Block 3 `Account_Number_Voice` | full-document | parse + compile; IR keeps step `on_no_input` | pass | none | kept |
| Block 4 `Error_Voice_Delivery` | full-document | parse + compile; IR dump | pass after fix | none; before the fix `VOICE` was dropped with no warning | indented `VOICE` under `RESPOND` |
| Block 5 `Closing_Voice` | full-document | parse + compile; IR keeps `sip_headers` | pass | none | kept |

Author probes, not re-run: `on_exhausted: COMPLETE` with FLOW is clean; without FLOW errors `NO_INPUT_TARGET_NO_FLOW`; `THEN: ESCALATE` with no block warns `ESCALATE_WITHOUT_ESCALATION_ROUTE`.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Removed the model-failure row for the scripted agent; corrected `VOICE` placement, `fallback_model` limit, backup voice rule. | 4 |
| Depth of conceptual explanation | 4 | None needed. | 4 |
| Readability and usability | 4 | None needed. The page is long. | 4 |
| Coverage of examples | 3 | `Error_Voice_Delivery` now does protect the line. | 4 |
| Search and discovery quality | 4 | Added mistake and troubleshooting rows. | 4 |
| Completeness of workflow and failure modes | 3 | Added hold limit action, validation escalation, startup on backup, scripted `llm_error` limit. | 4 |
| Customer/partner self-service readiness | 3 | The hold example can now be set up as written. | 4 |
| Scenario comprehensiveness | 4 | Added `VOICE` placements and realtime startup. | 4 |
| Article completeness | 4 | None needed. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests and examples? | pass | Parser, schema, compiler and runtime files listed above. Tests: diffs only, none run. `examples/` not searched in this refresh. |
| Did I search synonyms and neighboring constructs? | pass | `fallback_model`, recovery, backup, hedge, `THEN: ESCALATE`, `llm_error`, `extraction_unavailable`, caller hold `onLimit`. |
| Did I identify every authoring style, shorthand, alias, default and fallback? | pass | Fixed: keyed, list and step `ON_ERROR` forms differ for `VOICE`. Added new-project hold default. Inline `error_name: ESCALATE` shorthand exists and is not documented; scoped out as a variant of `THEN`. |
| Did I separate optional helpers from required configuration? | pass | Recovery and backups are stated as off until turned on; hold hook needs the project action. |
| Did I explain reasoning-layer free-form guidance? | pass | Not applicable: fallbacks are declarative. `ON_ERROR` covers scripted and reasoning agents, with the scripted limit stated. |
| Did I avoid presenting one pattern as the only one? | pass | No-input has three levels and several actions; errors use `ON_ERROR`, `MESSAGES` or project recovery. |
| Could a customer build this another code-supported way? | pass | `ESCALATE` triggers and guardrail escalation are covered by the linked escalation page; voicemail is out of scope. |
| What evidence answers "are you considering all scenarios?" | pass | The scenario map, IR probes v1-v5 and b4n, and the two listed gaps (reattach, Genesys). |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewing agent from the draft body.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Channel limits per feature; traces per test. | None blocking. Run live tests for hold-hook transfer and realtime backup before go-live. |
| Senior content writer | ready | Answer first; tables; troubleshooting in caller language. | None blocking. The page is long; split only if the user asks. |
| Product manager/customer enablement | ready | Copyable examples; companion resources; checklist. | None after the hold action fix. |

## Open gaps

- Not verified live: voice transfer from `ON_ERROR` escalation; transfer started from the hold hook; realtime backup switch and lines; `BARGE_IN: disallow` on an error line.
- Not verified: `RETRY` on an `llm_error` handler; `THEN: RETRY_STEP` for a tool error; TTS retry behavior (author check only).
- `llm_error` with a scripted field collection: code reading only.
- Product issue to raise: a misplaced `VOICE` in `ON_ERROR` is dropped with no warning, although `abl/reference/lifecycle-and-hooks.mdx` lists `VOICE` as an error handler property.
- `design-low-latency-voice-flows.mdx` uses the old recovery section and toggle names.
