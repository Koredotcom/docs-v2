# Evidence: manage-flow-variables (9.8)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-29.

## Sources

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` (step `SET`, `CLEAR`, `TRANSFORM`, `parseSetAssignment`) | Syntax, accepted forms |
| `packages/compiler/src/platform/ir/compiler.ts` | Lowering; customer-visible expression check |
| `packages/compiler/src/platform/constructs/cel-functions.ts` | Built-in registration |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (step entry, `applyClearValues`, TRANSFORM block) | Order, CLEAR default restore, TRANSFORM skip |
| `ordered-step-set.ts`, `value-resolution.ts`, `literal-set-values.ts` | SET order and value resolution |
| `abl/reference/flow.mdx`, `expressions-and-functions.mdx`, `memory-and-constraints.mdx` | Cross-check |

Harness: scratchpad `manage-flow-variables/` (vitest, real `RuntimeExecutor`, mock tool executor, mock extraction model).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `SET` block, inline, `key: value` | yes | runtime | covered (`key: value` omitted) |
| `SET` with `-` list or `{}` | no, silently empty | IR shows `set: []` | covered |
| Written order, same-name lines | yes | runtime (`n = n + 1`) | covered |
| Bare word, `{{}}`, `IS SET` in `SET` | yes, stored as text or looked up | runtime | covered |
| Failed expression removes old value | yes | runtime `fail-norender` | covered |
| `CLEAR` `[a, b]`, `a, b`, `a` | yes | runtime | covered |
| `CLEAR` multi-line list | no, silently empty | IR shows `clear: []` | covered |
| `CLEAR` default restore, readonly | yes | runtime | covered |
| `CLEAR` dotted path | yes | runtime | covered |
| `CLEAR` before `SET` | yes | runtime, code | covered |
| `SET` before `CALL` and `TRANSFORM`; `TRANSFORM` before `RESPOND` | yes | runtime | covered |
| `LOG`, `DO` position | not verified | not run | covered |
| Entry-only `CLEAR`/`SET`; rerun on loop | yes | runtime `loop` | covered |
| `FILTER`, `MAP`, `SORT_BY` ASC/DESC, `LIMIT` | yes | runtime | covered |
| `TRANSFORM` separate-line header | no | parser `E203` (`AS:` must be nested under `CALL:`); runtime harness did not run it | covered |
| `TRANSFORM` dotted source | no | warning `TRANSFORM_SOURCE_PATH_NOT_READ` | covered |
| `TRANSFORM` dotted target | no, silently dropped | parser: no transform, no error | covered |
| Blank line in `SET` or `TRANSFORM` block | no, rest silently dropped | parser and runtime | covered |
| `#` comment after a `SET` value | stored as part of value | runtime | covered |
| `CLEAR` brackets split across lines | no, silently nothing | parser gives `clear: ["["]` | covered |
| Math on text (`ADD`, `SUB`) | `ADD` joins, `SUB` no value | runtime | covered |
| `SORT_BY` default `ASC`; no `MAP` | yes | runtime | covered |
| Two `TRANSFORM` in one step | last wins | runtime; parser warning `W218` | covered |
| Source not a list | skipped | code; runtime | covered |
| Missing / null / empty in conditions | yes | runtime, 9 cases | covered |
| `ON_RESULT` match skips `TRANSFORM` | yes | code; sibling 9.7 | covered |
| `RESPOND` with a function | no, activation error | runtime `CUSTOMER_VISIBLE_UNSUPPORTED_EXPRESSION` | covered |
| Step `RESET` modes, `_meta.` keys, hooks, `set_expression_failure: keep_text`, `setValueMode` | various | not tested | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | harness | covered | Mock tools and models; no live project |
| Required companion resources identified | `search_rooms` HTTP or other tool | covered | Binding not tested |
| Referenced variables have sources | `city`, `searches`, `budget`, `result`, `rooms`, `offers`, `offer_count` | covered | none |
| Fallback/failure behavior verified | thrown tool, `{}`, `null`, `[]` rooms, no match | covered | none |
| Customer verification path defined | Check your flow | covered | Trace names found in code; not checked in Studio |
| Production readiness checklist included | `Check your flow` tests match, no match, failure, missing list | covered | No separate checklist; topic adds no external write |

## Example validation

Independent re-run: scratchpad `review-manage-flow-variables/` (parser, compile, real `RuntimeExecutor`, mock tool and extraction model).

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| `Room_Finder` | full-document | parse, compile, run: 150/change/80/done; no match; thrown tool; error object; missing, null and non-list `rooms`; wrong, off-topic, empty and negative input | pass | parse: none. Compile warnings: `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (republish notice), `MISSING_PARAM_DESCRIPTION`, one variable-producer warning | kept |
| `SET` snippet | section-snippet | harness wrap, run | pass | none | kept |
| `CLEAR` snippet | section-snippet | harness wrap, run | pass | none | kept |
| `TRANSFORM` snippet | section-snippet | harness wrap, run | pass | none | kept |

Observed limits, accepted for a sample: a non-list `rooms` shows the raw `{{#each}}` text (article covers this rule); any reply without "change" ends the call.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed separate-line `TRANSFORM` and "no error" claims | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | Warning changed to a list | 4 |
| Coverage of examples | 4 | None | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Added blank line, trailing comment, split brackets, `SUB` on text | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 3 | Same additions; `SORT_BY` default | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser step cases, compiler `WHEN` check, `evaluator.ts`, `cel-functions.ts`, executor, one built-in test. Type files and `examples/` not verified |
| Synonyms and neighbor constructs searched? | pass | `SET`, `CLEAR`, `TRANSFORM` in how-to and reference. Digression, hook and `action_handler` forms not verified |
| Every authoring style, alias, default identified? | pass | Added `SORT_BY` default. `.agent.yaml` forms not verified |
| Optional vs required distinguished? | pass | `TRANSFORM` parts marked optional |
| Reasoning-layer guidance explained? | pass | Not applicable; `READONLY` covers model writes |
| Preferred pattern presented as only one? | pass | Inline and block `SET`, both `CLEAR` forms shown |
| Other code-supported ways not mentioned? | pass | Persistent memory and handoff linked |
| Evidence for "all scenarios?" | pass | Scenario map above and both harness folders |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Order table; silent-failure warnings; runnable example | None. Live project and voice not verified |
| Senior content writer | ready | Task table first; short sections | None |
| Product manager/customer enablement | ready | Test steps and trace names | None |

## Discrepancies and open items

| Item | Detail |
| ---- | ------ |
| `TRANSFORM` reference form | `expressions-and-functions.mdx` line 505 and `flow.mdx` line 1296 show `SOURCE:`/`AS:`/`INTO:` lines. The `.abl` parser reports `E203` and builds no transform. `compileToResolvedAgent` does not stop on it. `.agent.yaml` form not tested. |
| `ADD` with strings | `expressions-and-functions.mdx` line 151 says `ADD("2", "3")` returns `5`; a unit test on `BUILTIN_FUNCTIONS` also expects 5. In `SET`, the runtime stored `"23"`. Product bug. |
| Silent parser drops | `-` list `SET`, `{}` `SET`, multi-line `CLEAR`, blank line in block, dotted `TRANSFORM` target: no parser error or warning. No `-` list `SET` or multi-line `CLEAR` found in `abl/how-to/*.mdx` or `abl/reference/*.mdx`. |
| `IS SET` on `null` | Session variable holding `null`: false in `ON_INPUT`, as the reference says. Dotted `r.x` differs (9.7 finding). |
| Step-level `WHEN` | Confirmed: a step with a false `WHEN` still runs. Known: the compiler warns `FLOW_STEP_WHEN_IGNORED`. Not in the article. |
| Function count | Reference says both "43" and "36" built-ins. |
| `{{this.name}}` in `{{#each}}` | Author: rejected at activation; `{{name}}` works. |
| `RESPOND` on `ON_FAILURE` run | Mock tool was called twice (retry). Not covered. |
| Channels | Not run separately on voice. |
| Comments in reference | `expressions-and-functions.mdx` lines 367-368 put `#` comments after `SET` values; the runtime stores them in the value. |
| Integer literals | `FORMAT_CURRENCY(5, "USD")` in `SET` gives no value; a variable holding 5 works. |
| `{{this.name}}` | Not verified by the reviewer. |
