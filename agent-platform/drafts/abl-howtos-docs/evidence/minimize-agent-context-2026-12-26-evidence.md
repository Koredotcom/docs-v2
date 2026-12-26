# Evidence: minimize-agent-context (2026-12-26)

**Decision:** approved and published 2026-12-26. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/minimize-agent-context-2026-12-26-draft.md`.

## Method

- Current runtime source, `RuntimeExecutor`, scripted model. Captured every model call (system prompt, messages, tools), including extraction calls, and searched them for probe strings.
- Compiler and core from built dist dated 2026-12-20; some source is newer. No real model or deployed project. Repo tests not audited or run.
- PII protection: `NLU_PII_REDACTION_ENABLED=true` (default policy, core recognizers), not a project policy.
- Remote: `handleRemoteHandoff` and the SSRF check stubbed to capture the payload. The wire call was read, not run.
- Tests: scratchpad `h/minimize-agent-context/*.test.ts`.

## Source files inspected

- `apps/runtime/src/services/execution/routing-executor.ts`: context assembly, `extractSessionMetadata`, readonly drop, history strategy, resume catch-up, remote handoff and A2A message.
- `execution/types.ts`: automatic keys, `selectMissedParentHistory`, `buildHandoffConversationHistory`, `hasSensitiveGatherField`, `tokenizeThreadContextForStorage`.
- `execution/handoff-history-window.ts`, `execution/reasoning-executor.ts` (supervisor gather planning), `pii/session-pii-context.ts`, `packages/compiler/src/platform/nlu/config.ts`.

## Run results

| # | Setup | What the receiving model saw |
| - | ----- | ---------------------------- |
| 1 | Published example, `none`, `summary_only`, `full`, unset, `last_2`; with and without the model supplying `dispute_id` | **Specialist never called.** Router blocked: `dispute_id IS SET -> not met`; supervisor gather traced `planned_with_routing_tool`, never stored. |
| 2 | Fixed example, `none` / `summary_only` / `last_2` | Current message verbatim, `dispute_id`, summary. No card number, no name, no risk score. |
| 3 | Fixed example, `full` / unset | Also earlier card number and name. |
| 4 | Router model supplies `message` | Specialist gets that text instead of the customer's. |
| 5 | Target `GOAL` names `{{internal_risk_score}}` (router `MODEL_VISIBLE: false`), `{{internal_note}}`; `user`, `location` set | All four in system prompt. Unnamed value not. Also with the target declaring `MODEL_VISIBLE: false`. |
| 6 | `PASS` to local target, 9 field names, with and without `SENSITIVE` | **`SENSITIVE` has no effect on `PASS`.** `ssn`, `card_no`, `card_last4`, `account_ref`, `card_pin`: raw. `pin`, `password`, `cvv`, `api_token`: `[REDACTED]`, by name, also without `SENSITIVE`. |
| 7 | `acct` gathered, `PASS`, `full` | `SENSITIVE`, `password`, `passcode`: earlier customer messages `[redacted]`; plain string: not. Current message and router reply with the value stay raw. Passed value raw in all. |
| 8 | Sensitive `pin` in `SUMMARY` | **Raw in target system prompt.** |
| 9 | Sensitive `pin` in `CONTEXT.set` alias | **Raw in target system prompt.** Shorthand `SET:` on the entry passed nothing. |
| 10 | Sensitive `pin`, `PASS`, remote, `none` and `full` | **Raw in the projected remote context.** Unpassed and hidden values absent; `user` included. |
| 11 | Specialist gathers sensitive field, `RETURN: true` / sibling | Its customer turns held back; its replies (with echoed value) reach router and sibling. Echo shown to customer as `[redacted]`. |
| 12 | Specialist with `SENSITIVE` `card_last4` | Own extraction and reasoning calls see the raw value on that turn; redacted in later history. |
| 13 | PII on, `full` and `none` | Card, email, phone tokenized in messages, `PASS`, `SUMMARY`; no raw in traces. Name and four digits readable. |
| 14 | Model-selected delegate | One message (model-written), `case_id`; `user`, `gender`, `location`, `conversationSummary` without `INPUT` or naming; other values only if named. No history. |
| 15 | `handoff` trace event | `context` empty: `PASS` values not listed. Specialist has two `llm_call` traces; extraction `messages` shows `[redacted]`, its `systemPrompt` holds history under `full`; reply call readable. |
| 17 | PII on, router model writes card, email, name in `message`, `none` | Card and email tokenized, name readable. |
| 16 | Follow-up after specialist completes (`RETURN: false`) | "This conversation has been completed." |

## Handoff guardrail runs

Tried in the article, failed independent review, and **removed**.

| Behavior | Author run | Independent reviewer run |
| -------- | ---------- | ------------------------ |
| `builtin-pii` `block` on personal data in `PASS` or `SUMMARY` | Blocked | Blocked |
| Personal data only in the request text | Passed through | **Blocked.** Results depend on the path; do not claim either way |
| Value set but not passed | Not run | Blocked: all caller values are checked |
| Clean dispute | Not run | **Falsely blocked in 1 of 25 and 2 of 200 runs:** the session ID matches the phone pattern |
| `redact` | Target still receives the value | Same |
| PII protection on | Not blocked | Some values blocked, others not |

## Repo tests and examples

| Checked | Result |
| ------- | ------ |
| `handoff-child-history-*`, `ablp-7358-ownership-history-handoff`, `ablp-7358-auxiliary-model-input-policy`, `ablp-3293-queued-delegate-history` (runtime) | 191 passed, 19 skipped, across 7 files |
| `handoff-context-escalation.integration`, `runtime-central-history-handoff.integration` | **Not run: need Redis** |
| `builtin-pii-e2e`, `guardrail-compilation` (compiler) | 49 passed |
| `examples/`: `banknexus`, `ai4hc-payer-provider`, `retirement-service-demo` | Compile; handoffs use `history: summary_only`, consistent with the article |
| `examples/`: `SENSITIVE` or `kind: handoff` with a handoff | None found (`SENSITIVE` appears only in `entity-test`, collection only) |

## Scenario and variant map (diff against 2026-11-08)

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| ------------------- | ---------- | -------- | ------ | ---------------- |
| History `none`, `summary_only`, `full`, `last_n` | yes | run 2, 3 | current message always sent (was omitted) | covered |
| `auto`, project default | yes | code | not in old map | default caveat; strategy article linked |
| `PASS` | yes | run | same | covered |
| `CONTEXT.set` | yes | run 9 | leak found | covered |
| `SUMMARY` | yes | run 2, 8 | leak found | covered |
| Automatic keys | yes | run 5, 14; reviewer run (`gender`, `conversationSummary` on handoff) | same | covered |
| Other session values copied | yes | run 5 | now stated with `MODEL_VISIBLE` | covered |
| Gathered values not copied | yes | run 7 | same | implied by `PASS` |
| `SENSITIVE` | yes | run 6-12 | old claims incomplete | covered |
| `MODEL_VISIBLE: false` | yes | run 5 | owner only | covered |
| PII protection | yes | run 13 | tested now | covered |
| Return path, sibling | yes | run 11 | old claim incomplete | covered |
| Delegate | yes | run 14; flow text from code | old claim false | covered |
| Remote | yes | run 10, code | sensitive `PASS` raw | covered, linked |
| Memory grants | yes | code | same | linked |
| Readonly model-supplied drop | yes | code | same | removed (narrow) |
| `kind: handoff` guardrail | yes | handoff guardrail runs | new | out of scope: false blocks and `redact` has no effect; report to engineering first |
| Supervisor `GATHER` gating a route | no | run 1 | new | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | runs 1-17 | covered | No real model |
| Required companion resources identified | Router and specialist given | covered | none |
| Referenced variables have sources | `ON_START` stand-ins stated | covered | none |
| Fallback/failure/ambiguity behavior verified | blocked route (run 1) | covered | Remote failure: linked article |
| Customer verification path defined | runs 2, 3, 13, 15 | covered | Studio view of `llm_call` not checked |
| Production readiness checklist included | article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1: Payments_Hub (changed) | full-document | `validateABL` with block 2 + run | pass | none | kept |
| Block 2: Card_Dispute_Agent | full-document | `validateABL` + run | pass | none | unchanged |
| Block 3: summary_only | section-snippet | swapped into block 1, `validateABL` + run | pass | none | unchanged |
| Published block 1 | full-document | `validateABL` + run | **fails at run** | none | replaced |

## Quality scorecard

Initial: independent AI reviewer, on the first draft (FAIL). Final: independent rescore of the fixed draft (PASS).

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 2 | `SENSITIVE` `PASS` claim corrected | 4 |
| Depth of conceptual explanation | 4 | Request text added | 4 |
| Readability and usability | 4 | Internal wording removed | 4 |
| Coverage of examples | 3 | Snippet labeled | 4 |
| Search and discovery quality | 4 | Symptom row | 4 |
| Completeness of workflow and failure modes | 3 | Request-text risk, trace check | 4 |
| Customer/partner self-service readiness | 3 | No masking promise | 4 |
| Scenario comprehensiveness | 3 | Delegate keys, password types | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Red-team coverage pass

Redone against the fixed draft. The first pass marked every row "pass"; the independent review then failed the draft on claims that pass had missed. Run numbers refer to [Run results](#run-results).

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, limited | Runtime, parser, compiler as above. Related repo tests and examples: see [Repo tests and examples](#repo-tests-and-examples). Two Redis suites not run. Compiler build (2026-12-20) is older than some source. |
| Synonyms and neighboring constructs searched? | pass | `PASS`, `CONTEXT.set`, `SUMMARY`, `HISTORY`, `INPUT`, `DELEGATE`, `SENSITIVE`, `TYPE: password`/`passcode`, `MODEL_VISIBLE`, redact, tokenize, remote, memory grants, `ON_RETURN` path (runs 6-14). |
| Every style, alias, default, fallback identified? | pass, limited | `none`, `summary_only`, `full`, `last_2`, unset run (runs 2, 3). `auto` and the project default read in code only; the history strategy article covers them. Shorthand `SET:` on a route passes nothing (run 9). |
| Optional helpers separated from required configuration? | pass | `PASS`, `SUMMARY`, `HISTORY` are presented as controls. The article states what is sent even when none is set: the request and automatic session keys. |
| Free-form reasoning guidance explained? | pass | The routing model can write the request text, which can carry earlier data past `HISTORY: none` (runs 4, 17). The first draft missed the privacy effect. Fixed. |
| Preferred pattern not presented as the only one? | pass | Handoff, `summary_only`, delegate and remote are all shown or linked. |
| Another code-supported way left unmentioned? | pass, scoped out | `kind: handoff` guardrail: run, then left out because it can block clean handoffs. See [Handoff guardrail runs](#handoff-guardrail-runs). |
| "Are you considering all scenarios?" What evidence? | pass, limited | Run results 1-17 and the variant map. Not covered: real model, project PII policy, remote wire payload, sensitive values in tool parameters, `FLOW` delegate request text, full list of masked field names. |

**Missed by the first pass, found by independent review, now fixed**

| Miss | Fix in draft |
| ---- | ------------ |
| `SENSITIVE` `PASS` shown as `[REDACTED]`; it sends the real value | Claim removed; the article says it sends the real value. |
| Model-written request text bypasses `HISTORY: none` | Stated in the opening, table and verification. |
| `DELEGATE` sends `user`, `gender`, `location`, `conversationSummary` without `INPUT` | Delegate section corrected. |
| Extraction trace masks `messages` the model received | Verification step 4 corrected. |

**Coverage verdict:** pass, with the handoff guardrail deliberately left out.

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Claims match runs | None |
| Senior content writer | ready | Answer first | Optional: trim repeated `SENSITIVE` warnings |
| Product manager/customer enablement | ready | Runnable and checkable | None. Remote targets, memory grants and live PII unverified |

## Known gaps

- Product bugs: handoff guardrail reads the session ID and can block clean handoffs; `action: redact` does not change the context.
- Two Redis-backed repo suites not run.
- Real-model behavior; project PII policy and custom patterns.
- Name-based masking: only the 9 names in run 6 tried; full list not read.
- Sensitive values in tool parameters, `FLOW` delegate request text: not run.
- Remote wire payload: `sessionMetadata: context` read in code, not captured.
