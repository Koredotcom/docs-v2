# Evidence: pass-summary-during-handoff (2026-12-26)

**Decision:** update-needed. Ready for approval: independent review passed. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/pass-summary-during-handoff-2026-12-26-draft.md`. Repo tests were not audited or run. Compiler and core ran from dist dated 2026-12-20.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model (router, extraction and specialists). No deployed project.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Billing_Hub (`SUPERVISOR`) | **Failed:** `GATHER` never collected; four messages, no handoff. Compiles clean. | pass as `AGENT` |
| `WHEN` on `account_id` only (`AGENT` router) | **Gap:** "disputes a charge of ." | pass with `disputed_amount IS SET` |
| Payment plan route (`auto`, multi-line) | Blocked by the router | pass: summary, no earlier messages |
| `last_5` snippet | Blocked by the router | pass |
| `disputed_amount` optional (after review) | Router prompt asked every customer for it | pass: prompt says `(optional)`; dispute, payment and one-message runs hand off |
| Block form `mode: last_n`, `count: 5` | n/a | pass |
| No matching route | n/a | router keeps the conversation (two messages) |
| Specialist model error | n/a | "An error occurred. Please try again."; specialist stays active, also on the next message |
| Router sends `message` / omits it | n/a | specialist gets the router's text / the customer's text |
| `SUPERVISOR` + `inline_gather: true` | n/a | hands off one message late; not used |

## Source files inspected

- `apps/runtime/src/services/execution/routing-executor.ts`: context assembly (~14300-14420), history at handoff and resume (~15600-15750), remote history (~19150-19200), `resolveHistoryStrategy` (31764).
- `agent-activation-context.ts` (`agentNeedsLLMWiring`, 129), `handoff-history-window.ts`, `types.ts` (756, 797, 7236), `prompt-builder.ts` (3739, 4001), `reasoning-executor.ts` (~14590).
- `packages/core/src/parser/agent-based-parser.ts` (9384, 9678-9702, 9865-9875).
- `packages/compiler/src/platform/ir/compiler.ts` (`compileHistoryStrategy`, 5485), `validate-coordination-config.ts` (~350).

## Scenario and variant map (diff from 2026-11-08)

"run" = executed. "code" = read only.

| Scenario or variant | Supported? | Change | Evidence | Article coverage |
| --- | --- | --- | --- | --- |
| `SUMMARY:` one line | yes | same | run | covered |
| `CONTEXT.summary` multi-line | yes | same | run | covered |
| `SUMMARY: \|` on the route | no: value is `\|`, no warning | new finding | run | covered |
| Variable fill, missing is empty | yes | same | run | covered |
| Variables from `CONTEXT.set` | yes | new | run | covered |
| `_handoff_summary` in target prompt | yes | same | run | covered |
| Model cannot set it | yes | same | code | covered |
| `summary_only` with no `SUMMARY` | warns; `PASS` fields still arrive | corrected | run | covered |
| `HISTORY` omitted | full, project default can override | clarified | run, code | covered |
| `auto`: model target / scripted target / short-circuit | summary only / last 5 / last 5 | same | run, run, code | covered |
| `last_5` includes current message | yes | new | run | covered |
| Target gets the router's forwarded request; customer text only if `message` is omitted | yes | corrected after review | run, `prompt-builder.ts` 6752 | covered |
| `auto` message count is a project setting, default 5 | yes | corrected after review | code | covered |
| Block form `last_n` | yes | restored | run | covered |
| No route matches / specialist error | router keeps / error, no return | new | run | covered |
| Scripted target variable warning `MISSING_VARIABLE_PRODUCER_WARNING` | yes | new | run | covered |
| Router `GATHER` on `AGENT` / `SUPERVISOR` | yes / no by default | new finding | run | covered |
| Scripted target renders `{{_handoff_summary}}` | yes | new | run | covered |
| `SENSITIVE` field in summary | sent unmasked | new finding | run | covered |
| Returnable handoff, resumed child | summary refreshed | same | code | covered (summary only) |
| `DELEGATE` `SUMMARY` is `PURPOSE` | yes | same | code | covered |
| LLM-generated summary | no | same | code | covered |
| Remote target | out of scope | same | n/a | linked article |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model or project extraction settings |
| Companion resources identified | Router and both specialists given | covered | none |
| Variables have sources | Stated after the example | covered | none |
| Failure behavior verified | Missing value, no match, specialist error, no summary, wrong name | covered | Failed handoff setup (`on_failure: continue`) and escalation not run |
| Customer verification path | Steps 1-6 | covered | `_handoff_summary` location not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Opening two lines | illustrative-fragment | covered by block 2 | pass | n/a | new |
| Billing_Hub (changed, `disputed_amount` optional) | full-document | parse + compile + run | pass | none | changed |
| Dispute_Agent | full-document | parse + compile + run | pass | none | kept |
| Payment_Plan_Agent | full-document | parse + compile + run | pass | none | kept |
| `last_5` (changed) | section-snippet | parse + compile + run in hub | pass | none | changed |

## Quality scorecard

Initial = independent review of the first draft (FAIL). Final = independent rescore of the fixed draft (PASS). Pass mark is 4.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Corrected the forwarded-request claim and `auto` default | 4 |
| Depth of conceptual explanation | 4 | Explained `intent.category` | 4 |
| Readability and usability | 4 | Failure cases in a table | 4 |
| Coverage of examples | 4 | `disputed_amount` optional | 4 |
| Search and discovery quality | 4 | Sharper `auto` row | 4 |
| Completeness of workflow and failure modes | 3 | No-match, specialist error, escalation, tests | 4 |
| Customer/partner self-service readiness | 4 | Restored dropped guidance | 4 |
| Scenario comprehensiveness | 4 | Block form, scripted-target warning | 4 |
| Article completeness | 4 | Fallback checklist items | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, compiler, runtime, tests, examples inspected? | pass | Sources above. Tests and repo examples not re-audited. |
| Synonyms and neighbors searched? | pass | `PASS`, `set`, `HISTORY`, `PURPOSE`, `inline_gather`. |
| Aliases, defaults, fallbacks identified? | pass | Shorthand and `CONTEXT` forms, project default, `auto` fallbacks. |
| Optional separated from required? | pass | `HISTORY`, `PASS`, `set` shown as optional. |
| Reasoning guidance explained? | pass | Not applicable to `SUMMARY`: it is a template. |
| Preferred pattern not presented as the only one? | pass | History variants and links. |
| Another way left unmentioned? | pass | `SUPERVISOR` with `inline_gather` works one message late; left out on purpose. |
| Evidence for "all scenarios"? | pass | Variant map and run table. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Runnable agents, history table, failure cases | Fixed: router GOAL now asks for the disputed amount. Live model behavior unverified |
| Senior content writer | ready | Answer first, scannable tables, searchable symptoms | None. Optional: move `FLOW` and `DELEGATE` detail lower |
| Product manager/customer enablement | ready | Clear decision guidance, checklist, escalation link | None. Optional: confirm verification step 2 with a live model |

## Review findings

| Finding | Result | Proof |
| --- | --- | --- |
| F1 forwarded request | fixed | run `k.test.ts` |
| F2 failure paths | fixed; rejected the suggested "a failed handoff stays with the router" for errors after transfer | run `j.test.ts`: specialist stays active |
| F3 amount asked of payment customers | fixed in the ABL, not by a warning | run `j.test.ts`, `l.test.ts` |
| F4 `auto` count | fixed | code `routing-executor.ts` 31784 |
| F5 dropped content | fixed, all five | run (block form) |
| F6 `intent.category`, warning | fixed | condition trace and tool schema; run `k.test.ts` |
| F6 frontmatter title | rejected | the draft keeps the published article's shape; the public `.mdx` already has `title` |
