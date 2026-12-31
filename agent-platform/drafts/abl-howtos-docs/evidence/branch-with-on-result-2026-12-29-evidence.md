# Evidence: branch-with-on-result (9.7)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-29.

## Sources

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseOnInput`, case `ON_RESULT`) | Branch syntax, `E203`, `E204`, `W206` |
| `packages/core/src/parser/yaml-parser.ts` (`on_result`) | YAML form |
| `packages/compiler/src/platform/ir/compiler.ts` (on_result lowering) | IR |
| `packages/compiler/src/platform/ir/validate-ir.ts`, `validate-flow-consumed-input.ts`, `standard-expression-semantics.ts` | Branch order, `input` warning, semantics warning |
| `packages/compiler/src/platform/constructs/utils.ts` (`evaluateOnInput`) | First match, ELSE, lowercasing, `dsl_on_input` |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (ON_RESULT block, `isToolLifecycleErrorResult`, `toolInvocationSucceeded`) | Failure deferral, after-match behavior |
| `apps/runtime/src/services/execution/flow-condition-scope.ts` | `turn_input` |
| `agent-platform/abl/reference/flow.mdx`, `expressions-and-functions.mdx`, `errors-and-warnings.mdx` | Cross-check |

Harness: scratchpad `branch-with-on-result/` (vitest, real `RuntimeExecutor`, mock tool executor, mock extraction model).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Named result (`AS`) | yes | runtime | covered |
| No `AS` (bare field names) | yes | probe `noas` | covered |
| First match, `ELSE` | yes | probes `order`; code | covered |
| `ELSE` before `IF` | no | `UNREACHABLE_BRANCH_ORDER` | covered |
| Branch without `THEN` | no | `E204` | covered |
| Branch `RESPOND`, `SET` | yes | runtime, code | covered |
| Branch `CLEAR`, `LOG` | yes | parser and executor only | covered |
| Branch `CALL` inline args | yes | run `branch-call` | covered |
| `THEN: ESCALATE` / `COMPLETE` | yes | run `escalate-target` | covered |
| No match: outcome block, THEN, or wait | yes | probes `nomatch-*`; reviewer `NM *` | covered |
| Failed call with/without `ON_FAILURE` | yes | probes `throw-*` | covered |
| `ON_FAIL:` block form | partly: only after `CALL`, without `GOTO` / `CLEAR` / `COLLECT` / `RETRY` | reviewer probes `ONFAIL-*`; parser `case 'ON_FAIL'` | covered |
| `ON_FAIL: step` one line defers ELSE | no | probe `throw-ONFAIL-alias` | covered |
| `success: false` / `ok: false` not deferred | yes | probes `successfalse`, `okfalse` | `success` covered; `ok` out of scope |
| `SUCCESS_WHEN` with ON_RESULT | yes | probe `successwhen-false` | covered |
| Gate without `CALL` | yes | runs gate, `G *` | covered |
| `PARALLEL` with ON_RESULT | yes | `validate-parallel.ts` | out of scope (PARALLEL topic) |
| `response.headers` for HTTP tools | yes | executor | out of scope (tools reference) |
| Branch `VOICE`, rich content, actions | yes | code | out of scope (voice and content topics) |
| Written-order `SET` in a branch | yes | flow reference | out of scope (reference) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | harness | covered | Mock tools and models; no live project |
| Required companion resources identified | `get_order` | covered | none |
| Referenced variables have sources | `order_id` GATHER, `order.*` tool, `refund_amount` SET, `amount` GATHER | covered | none |
| Fallback/failure/ambiguity behavior verified | probes | covered | Timeout not simulated; thrown error used |
| Customer verification path defined | Verification section | covered | `dsl_on_input` visibility in Studio not checked |
| Production readiness checklist included | article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 (intro) | section-snippet | harness wrap, parse, compile, run | pass | `MISSING_PARAM_DESCRIPTION` (harness) | kept |
| 2 `Refund_Check` | full-document | reviewer re-run after edits: totals 40, 0, 100, 101, 400, -5, missing, null, text, boolean, array, object; shipped; not found; thrown, retryable, `is_error` | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (explained); `MISSING_PARAM_DESCRIPTION` (advisory) | amount guard and replies changed |
| 3 `Expense_Gate` | full-document | parse, compile, run: 100, 900, "no", "lots", -5 | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (expected) | `-5` was collected as `5` (mock extraction; see open items) |

Reviewer also ran on block 2: "no", off-topic, and empty replies at the order prompt re-prompt; three bad replies reach `failed`.

## Discrepancies and open items

| Item | Detail |
| ---- | ------ |
| `IS SET` on `null` | Confirmed. `expressions-and-functions.mdx` line 46 says null is not set. A `null` field in a dotted path (`r.x`, or `d.x` without `AS`) tested `IS SET` true. A bare name matched the reference. Possible product bug. |
| Ordered comparison on non-numbers | `true`, `false`, `[]` passed `<= 100`. The first example approved `total: true`. Fixed with `IS_NUMBER`. Possible product bug. |
| Negative number entry | Gate example: `-5` collected as `5`. Seen with mock extraction only. Cause not verified. |
| `flow.mdx` ON_RESULT | Says it branches on a `CALL` result only (line 1644); it also works without `CALL`. Does not say conditioned branches run on a failed call, or that `success: false` goes to `ELSE`. |
| Failed call, conditioned branch | A response with a non-empty `error` field still matched the refund branch. |
| Pre-1.11.0 missing number reads 0 | From reference and compiler source; not run against an old artifact. |
| Channels | Shared executor; voice channels not run separately. |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed `ON_FAIL` block claim; scoped `IS SET` to dotted paths; added branch voice and rich content. | 4 |
| Depth of conceptual explanation | 4 | Added why `IS_NUMBER` matters. | 4 |
| Readability and usability | 4 | Fixed the cautions lead-in. | 4 |
| Coverage of examples | 3 | Example no longer approves `true`, `[]`, or negative totals. | 4 |
| Search and discovery quality | 4 | None. | 4 |
| Completeness of workflow and failure modes | 3 | Added no-match with only `ON_FAILURE`; failed response with data. | 4 |
| Customer/partner self-service readiness | 3 | Replies no longer claim an approval or a human review that does not happen. | 4 |
| Scenario comprehensiveness | 4 | Added boolean, array, and `IS_NUMBER` rows. | 4 |
| Article completeness | 4 | Checklist and verification updated. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, compiler, runtime, examples inspected? | pass | `case 'ON_FAIL'`, `flow-step-executor.ts` ON_RESULT block, `evaluateOnInput`; reviewer harness. Product test files not read. |
| Synonyms and neighbors searched? | pass | `ON_FAIL`, `ON_FAILURE`, `ON_SUCCESS`, `IS SET`, `has(`. |
| All authoring styles, aliases, defaults? | fix-needed, fixed | `ON_FAIL` block forms differ. YAML form not re-run. |
| Optional vs required distinct? | pass | `ELSE` and `AS` shown as advice; `THEN` as required. |
| Reasoning-layer guidance? | pass | Not applicable: conditions are deterministic. |
| Preferred pattern not sole pattern? | pass | No-`AS` form and gate form stated. |
| Another code-supported way not mentioned? | pass | `PARALLEL` with `ON_RESULT` and `response.headers` scoped out in the map. |
| Evidence for "all scenarios?" | pass | Scenario map and reviewer probes (conditions, no-match, failure forms, bad input). |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Top strengths | Top gaps | Required changes |
| ------- | ------- | ------------- | -------- | ---------------- |
| Platform architect | ready | Failure table; bad-value tables. | No live project run. Voice not run. | None. |
| Content writer | ready | Answer first; scannable tables. | Dense value tables. | None. |
| Enablement lead | ready | Checklist and verification steps. | Refund is not issued by the example (now stated). | None. |

Before the edits, architect and enablement lead were `needs-improvement` (false approval, false review promise).

## Sibling draft check (9.6)

No conflict after edits. Before edits, two: this draft said any indented `ON_FAIL` block works (9.6: only `RESPOND` and `THEN` after `CALL`); and "`ON_SUCCESS` or `ON_FAILURE` block runs" on no match did not cover a missing outcome block (9.6: `THEN` still followed).
