# Evidence: choose-handoff-history-strategy (2026-12-26)

**Decision:** update-needed. Ready for approval: independent review passed. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Old article: cf1f637c7ed. Repo tests were not run.

## Method

Runtime from current source (`RuntimeExecutor`, scripted model and scripted extraction). Parser and compiler from built `dist` dated 2026-12-20; some source is newer.

## Source files inspected

- `apps/runtime/src/services/execution/routing-executor.ts` (`resolveHistoryStrategy`, handoff context and thread creation)
- `execution/handoff-history-window.ts`, `execution/tool-activity-history.ts`, `execution/types.ts` (history assembly, return projection)
- `execution/agent-activation-context.ts` (`agentNeedsLLMWiring`)
- `services/deployment-resolver.ts` (`coordination_defaults`)
- `packages/compiler/src/platform/ir/compiler.ts`, `schema.ts`, `validate-coordination-config.ts`
- `packages/core/src/parser/agent-based-parser.ts`, `diagnostics/configuration-warnings.ts`

## Example runs

| Example | As published | Fixed draft |
| ------- | ------------ | ----------- |
| Care_Hub + four specialists | **Failed:** `customer_ref` never stored; Fraud route blocked (`condition_false`). Same with `BEHAVIOR` removed. | pass: all four routes, blocked route without a reference |
| Follow-up after specialist completes | not reached | "This conversation has been completed." |
| `last_5` variation | n/a | pass: 5 rows |

## Scenario and variant map (diff)

"run" = executed. "code" = read only.

| Scenario or variant | Supported? | Change since 2026-11-08 | Evidence | Article coverage |
| ------------------- | ---------- | ----------------------- | -------- | ---------------- |
| `full`, `last_N`, `summary_only`, `auto`, `none` | yes | none | run | covered |
| Block form `mode` / `count` | yes | preferred form in contracts | run | linked (5.3) |
| `last_0` | yes | newly recorded | run | linked (5.3) |
| Omitted or misspelled value: `full` | yes | parser now warns | run | covered |
| Current request always delivered | yes | missed before | run | covered |
| Model-written `message` replaces request | yes | missed before | run | covered |
| `SUMMARY` sent with `none` | yes | missed before | run | covered |
| `auto`: no summary or scripted target: last 5 | yes | none | run | covered |
| `auto` after pipeline short-circuit: last 5 | yes | none | code | covered |
| Project default strategy | no product setting found | removed | code | omitted |
| `full` includes customer turns from child agents | yes | new (ABLP-7747) | code | covered by "whole conversation" |
| Resumed returnable target gets missed messages | yes | new (ABLP-7617) | code | out of scope (5.3) |
| `ON_RETURN.child_history: full` | yes | new | code; trace seen | out of scope: return trip |
| Return trip with `RETURN: true` | yes | made specific | run; resume catch-up code only | covered |
| `last_N` counts tool calls and results | yes | missed before | run (window function) | covered |
| Completed `RETURN: false` specialist ends the conversation | yes | missed before | run | covered |
| Delegate receives model-added input and session values | yes | missed before | code (routing-executor.ts ~23385) | covered |
| Delegate has no history | yes | none | code | covered |
| Remote target | yes | rows are now role and content only | code | linked |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | runs | covered | no real model |
| Companion resources identified | router and one specialist shown; three derived | covered | none |
| Variables have sources | "Variable sources" | covered | none |
| Failure behavior verified | blocked route, `auto` fallback, typo | covered | pipeline path code only |
| Customer verification path | Verification section | covered | trace payloads not checked in Studio UI |
| Production checklist | article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1: Care_Hub (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 2: Fraud_Agent | full-document | parse + compile + run | pass | none | kept |
| Block 3: `last_5` | section-snippet | swapped into Care_Hub; parse + compile + run | pass | none | kept |

Code blocks did not change after review. All were re-run against the revised draft on 2026-12-26.

Negative checks: `last5` gives a parse warning; `summary_only` without `SUMMARY` gives `HANDOFF_SUMMARY_ONLY_WITHOUT_SUMMARY`. The published `SUPERVISOR` router compiles with **no warning**.

## Quality scorecard

Initial = independent review of the first draft (FAIL). Final = independent rescore of the fixed draft (PASS). Pass mark is 4.

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Fixed `last_N` count and current-request rule | 4 |
| Depth of conceptual explanation | 4 | Added return-trip effect | 4 |
| Readability and usability | 4 | Rewrote unclear lines | 4 |
| Coverage of examples | 4 | Snippet instruction clarified | 4 |
| Search and discovery quality | 4 | Added completion symptom | 4 |
| Completeness of workflow and failure modes | 3 | Completion behavior; summary and `PASS` check | 4 |
| Customer/partner self-service readiness | 4 | Verification works with model rewording | 4 |
| Scenario comprehensiveness | 3 | Model message, return, delegate | 4 |
| Article completeness | 4 | Restored checklist line and mistake row | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Independent rescore 1: FAIL

| Criterion | Score |
| --------- | ----- |
| Grounding in the code | 3 |
| Depth of conceptual explanation | 4 |
| Readability and usability | 4 |
| Coverage of examples | 4 |
| Search and discovery quality | 4 |
| Completeness of workflow and failure modes | 3 |
| Customer/partner self-service readiness | 3 |
| Scenario comprehensiveness | 3 |
| Article completeness | 4 |

Both findings hold (re-run 2026-12-26) and are fixed:

- A specialist's first `llm_call` is entity extraction. Step 4 now names the `response_gen` event.
- Router history after `RETURN: true`:

| Value | Reasoning specialist | `FLOW` specialist, no model |
| ----- | -------------------- | --------------------------- |
| `summary_only` | final reply only | final reply only |
| `none` | all replies | final reply only |
| `auto` with `SUMMARY` | final reply only | all replies |
| `full`, `last_3` | all replies | all replies |

This replaces the "`none` copied both, like `full`" note below, which holds for reasoning specialists only.

## Independent review findings

| # | Finding | Verdict | Proof |
| - | ------- | ------- | ----- |
| 1 | Model message can leak earlier content | holds, fixed | run: `none` target got only the model text; `full` got both |
| 2 | `last_N` counts tool rows | holds, fixed | run: window of 5 kept `q2`, call, result, `a2`, `q3` |
| 3 | Completion behavior missing | holds, fixed | run; `RETURN: true` router continues |
| 4 | Summary and `PASS` not verified | holds, fixed | run: both in the target system prompt |
| 5 | Return, delegate, checklist, mistake dropped | holds, fixed; one claim corrected | see below |
| 6 | `auto` condition ambiguous | holds, fixed | code: `agentNeedsLLMWiring` |
| 7 | Snippet can be pasted wrongly | holds, fixed | text |
| 8 | `last_n` / `last_N` mixed | holds, fixed | text |

Rejected part of finding 5: "`summary_only` keeps child replies out of the parent". The final `COMPLETE` reply still reached the parent history under `summary_only`; only the in-progress reply was kept out (run). `none` copied both, like `full`.

Also not adopted: a trace setting name. Trace lists omit LLM payloads and load them per event (`trace-llm-payload-omission.ts`, code); no retention setting name was confirmed.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Sources above. Repo tests and examples not audited. |
| Synonyms and neighboring constructs searched? | pass | `history`, `summary_only`, `last_n`, `child_history`, `coordination_defaults`, `DELEGATE`, remote. |
| Every style, alias, default, fallback identified? | pass | Variant map. |
| Optional separated from required? | pass | Default stated. |
| Reasoning guidance explained? | pass | Model-written request. |
| Preferred pattern not the only one? | pass | Decision table. |
| Other supported way omitted? | pass | Block form is in 5.3. |
| Evidence for "all scenarios"? | pass | Variant map and runs. |

**Coverage verdict:** pass (author). The independent review found gaps, now fixed.

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Runnable example; return rules; trace checks | None. Optional: drop "with no model" from the `none` bullet |
| Senior content writer | ready | Decision table first; searchable symptoms | None. Optional: use `last_N` on line 3 |
| Product manager/customer enablement | ready | Clear choice guidance; go-live checklist | None. Optional: confirm `{{related}}` renders as a heading |

## Open items

- Engineering: a `SUPERVISOR` with `GATHER` never stores the value, and nothing warns.
- Engineering: under `summary_only` and `none`, the model-written `message` can carry earlier conversation content to the target. The design intent is not confirmed.
- Check sibling how-tos that use `SUPERVISOR` with router `GATHER`.
- Not verified: real model, `SENSITIVE` gather under `full`, pipeline short-circuit, remote, realtime voice history limits, compaction under `full`, resume catch-up, trace payloads in Studio.
