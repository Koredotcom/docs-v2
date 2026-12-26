# Evidence: pass-fields-between-agents (2026-12-26)

**Decision:** update-needed. Ready for approval: independent review passed. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Previous scan: cf1f637c7ed. Draft: `reviews/pass-fields-between-agents-2026-12-26-draft.md`.

## Method

"run" = `RuntimeExecutor` from current source, scripted model and scripted entity extraction, no deployed project. Compiler and core from `dist` dated 2026-12-20; some source is newer, so compile results may lag. "code" = read only. Tests: `scratchpad/h/pass-fields-between-agents/` (`fix.test.ts` runs the current draft blocks). Repo tests and examples were not rerun or re-audited.

## Source inspected

- `apps/runtime/src/services/execution/routing-executor.ts`: `seedPassedGatherValues` (~1899), `applyHandoffContextSet` (~3032), `extractSessionMetadata` (~3999), `resolveHandoffPassFieldValue` (~5731), context assembly (~14297), `mapDelegateInput` (~31839).
- `apps/runtime/src/services/execution/prompt-builder.ts`: `buildHandoffInputSchema` (~6741), prompt value authorization.
- `apps/runtime/src/services/execution/types.ts` (~756), `readonly-session-fields.ts` (header, ~1181).
- `packages/core/src/parser/agent-based-parser.ts`: HANDOFF keys (~9850-9990), DELEGATE `INPUT`/`PASS` (~9402).
- `packages/compiler/src/platform/ir/compiler.ts`: `resolvePassFields` (~4565).

## Published article against current runtime

| Claim or example | Result |
| --- | --- |
| Minimal example: router gathers the number, then routes | **Fails (run).** Supervisor `GATHER` is never collected (`dsl_collect` skipped, `planned_with_routing_tool`). `policy_number IS SET` stays false, even when the model passes the number as a tool argument. No handoff ever happens. Compiles with no warning. |
| Block list snippet passes `incident_type` | **Wrong.** The router never declares or holds it (code). |
| `request` variation routes to `Glass_Claims_Agent` | Agent and `glass_claim` intent are not defined. |
| "`request` arrives empty: caller holds an empty variable" | **Wrong (run).** Blank counts as missing; the current message is used. |
| "Unknown section error on `SET`" | **Wrong (run).** Message is `SET is only valid inside an ON_RETURN block for HANDOFF.` |
| `{{related}}` | Stray placeholder, also in the live `.mdx`. |

## Scenario and variant map (diff against 2026-11-08)

| Scenario or variant | Supported? | Evidence | Article coverage | Change |
| --- | --- | --- | --- | --- |
| Caller `AGENT` gathers, then `PASS` | yes | run | covered (minimal) | new main path |
| Supervisor `PASS`, value from routing model | yes | run: with and without value | covered | new |
| Supervisor gathers, then routes on `IS SET` | no | run | covered as mistake | **was "yes"** |
| `PASS` shorthand and `CONTEXT.pass` | yes | run | covered | same |
| `PASS` block list | yes | run | covered | same |
| `CONTEXT.set`; value also stored on caller | yes | run | covered | storage note new |
| `SET` on route | no, parse error | run | covered | message corrected |
| `MEMORY_GRANTS` on route | no, silently ignored | run (compile) | covered | silent ignore new |
| Uppercase key in `CONTEXT` | no, ignored with warning | run (compile) | covered | warning new |
| Misspelled `PASS` name | skipped, no warning | run (compile), code | covered | same |
| Missing or blank value skipped | yes | code; blank `request` run | covered | same |
| Dotted path | yes | code | covered | same |
| Current-message names | yes | run (`request`) | covered | same |
| Seeding of `GATHER` | yes | run | covered | same |
| `SATISFIED_BY` rejects chat-extracted value | yes | run, code | covered | stated |
| `HISTORY` default `full` reaches target; `summary_only` blocks | yes | run | covered | added |
| `TYPE: enum` normalizes case | yes | run | covered | added |
| Passed, not declared by target | sent, seeds nothing | run | covered | clarified |
| Automatic values; `location` reaches prompt, custom key does not | yes | run | covered | same |
| Model value for `READONLY` field dropped | yes | code | not covered (edge; no article scenario) | new |
| Delegate `INPUT` map | yes | run: value reached sub-agent | covered | same |
| Delegate `PASS` alias | yes (map only) | code | out of scope, link to delegate article | not listed before |
| Remote target, return mapping | yes | n/a | out of scope | same |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model or deployed run |
| Companion resources identified | Intake, hub, two specialists given; `Refund_Checker` marked as reader's agent | covered | none |
| Variables have sources | "Where the values come from" | covered | none |
| Failure behavior verified | No matching route, missing value, `SATISFIED_BY` (run) | covered | none |
| Customer verification path | Verification section | covered | Events not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

Parse + compile with companions, then run. YAML blocks numbered in order.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1: lead route | section-snippet | same route as block 2 | pass | none | new |
| 2: `Claims_Intake` | full-document | compile + run: auto ("Auto"), home, "car", follow-up, history | pass | none | changed |
| 3: `Auto_Claims_Agent` | full-document | compile + run | pass | none | unchanged |
| 4: `Home_Claims_Agent` | full-document | compile + run | pass | none | unchanged |
| 5: `Claims_Hub` | full-document | compile + run: with number, wrong type, history (without number: run before this fix) | pass | W801, explained in article | changed |
| 6: block list | section-snippet | swapped into block 2 + run | pass | none | changed |
| 7: `request` route | section-snippet | swapped into block 5 + run | pass | W801 | changed |
| 8: `request` field | section-snippet | inserted into block 3 + run | pass | none | new |
| 9: `DELEGATE` | section-snippet | wrapped in `Order_Desk` + stand-in; failure run only | pass | return failure as documented; successful `RETURNS` not run | unchanged |

## Quality scorecard

Initial = independent review of the first draft (FAIL). Final = independent rescore of the fixed draft (PASS). Pass mark is 4.

| Criterion | Initial score (independent) | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | History default, `SATISFIED_BY`, enum stated | 4 |
| Depth of conceptual explanation | 3 | Added `HISTORY` default and table row | 4 |
| Readability and usability | 4 | Lead block labelled | 4 |
| Coverage of examples | 3 | `enum` claim type; variants explain `claim_type` and `request`; delegate labelled | 4 |
| Search and discovery quality | 4 | Added two error strings | 4 |
| Completeness of workflow and failure modes | 3 | Capitalization, wrong argument type, delegate return failure, end of conversation | 4 |
| Customer/partner self-service readiness | 3 | Context leak and stall explained | 4 |
| Scenario comprehensiveness | 3 | History default and `SATISFIED_BY` values added | 4 |
| Article completeness | 4 | Restored dropped checks | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Review findings

| Finding | Result | Check |
| --- | --- | --- |
| 1. Target gets full history by default | fixed | Run: without `HISTORY`, the sub-agent sees an unpassed sentence; with `summary_only`, not. `HISTORY: summary_only` restored on auto routes. |
| 2. "Auto"/"car" stalls the intake | fixed | Run: with `enum`, "Auto" hands off; "car" is not stored. |
| 3. `SATISFIED_BY` not actionable | fixed | Code: chat extraction is `source: inference` (reasoning-executor.ts ~33148), rejected by `isHandoffProvenanceAllowed`. Run: field stays waiting after the customer repeats it. Parser ~3208 drops other values. |
| 4. Block list, `request`, delegate, lead block | fixed | Run: `claim_type` and `request` reach the sub-agent's model; delegate fails as quoted when `eligible` is not set. |
| 5. Wrong-typed argument, step 6 message, ended conversation | fixed | Run. |
| 5. Missing `title` frontmatter | rejected | The draft follows the `articles/` shape. The live `abl/how-to/pass-fields-between-agents.mdx` already has `title: How to pass specific fields between agents`. |
| 6. Dropped true content | fixed | Restored all three. |

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, limited | Parser, compiler, runtime read or run. Repo tests and examples not re-audited. |
| Synonyms and neighboring constructs searched? | pass | `PASS`, `INPUT`, `CONTEXT`, `SET`, grants, `handoff_to_` arguments. |
| Every style, alias, default, fallback identified? | pass | Variant map. |
| Optional helpers separated from required configuration? | pass | `SUMMARY`, `history`, `set` shown as optional settings. |
| Free-form reasoning guidance explained? | pass | Supervisor: model fills the argument from the message. |
| Preferred pattern not presented as the only one? | pass | Intake, supervisor, delegate. |
| Another way left unmentioned? | pass | Fan-out and remote targets have their own articles. |
| Evidence for "all scenarios"? | pass | Variant map and validation table. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Runnable examples; default history stated; failure rows | Fixed: home route now limits history; `SATISFIED_BY` wording softened. Supervisor behavior on a deployed project unverified |
| Senior content writer | ready | Answer first; decision table; searchable errors | None. Optional: explain `last_n: 6` on the home route |
| Product manager/customer enablement | ready | Clear choice guide, verification, go-live checklist | None. Optional: add `HISTORY` to the lead snippet, which shares the full conversation when copied |

## Unverified

- No real model. Whether it fills the supervisor `PASS` argument or calls the intake handoff depends on the model.
- Supervisor `GATHER` behavior not checked on a deployed project.
- Code only: dotted path, default tool-argument description, `READONLY` drop, guardrail changes to context.

## Product issues for engineering

- A supervisor's `GATHER` is silently never collected; a route that requires it never fires. No compiler warning.
- `MEMORY_GRANTS` directly on a route is silently ignored.
- A `PASS` name that no one holds compiles with no warning.
- `SATISFIED_BY: [user_input]` rejects a value the customer typed in chat. Unknown values are dropped silently.
- A supervisor `MEMORY.session` field filled only by the routing model raises `W801`.
