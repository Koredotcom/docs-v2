# Evidence: branch-with-on-input (topic 9.5), 2026-12-29

Code: `artimus-bitbucket-src/abl-platform`, branch `hotfix_Artemis_1.11.2`.

## Sources

| Source | What it shows |
| ------ | ------------- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseOnInput`) | Branch keys, `THEN` required (E204), unknown keys (W206). |
| `packages/core/src/parser/yaml-parser.ts` (`parseInputBranch`) | YAML form of the same branches. |
| `packages/compiler/src/platform/constructs/utils.ts` (`evaluateOnInput`) | Trim and lowercase of `input`, first match, `ELSE`, `dsl_on_input` trace. |
| `packages/compiler/src/platform/constructs/dual-evaluator.ts` | Condition evaluation, `matches` captures. |
| `packages/compiler/src/platform/ir/validate-ir.ts` | GATHER mix, promptless trap, branch order. |
| `packages/compiler/src/platform/ir/collect-ir-features.ts`, `apps/runtime/src/services/execution/scripted-on-input-overlap.ts` | First match versus queue. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` | Prompt-only wait, digressions before `ON_INPUT`, retry counting, branch action order (CLEAR, SET, LOG, CALL, RESPOND). |
| `agent-platform/abl/reference/flow.mdx` | Context only. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `==`, `!=`, `IN`, `contains`, `startsWith`, `matches "..."`, `AND`/`OR` | yes | Runtime probe, 14 inputs per condition | covered |
| `matches /.../i` | yes | Runtime probe | out of scope: input is already lowercase |
| `starts_with` | no | Warns `UNDEFINED_CONDITION_VAR`, never matches | covered |
| Uppercase literal | no match | Runtime probe | covered |
| Stored variable in condition | yes, case-sensitive | `vars` run | covered |
| `ELSE` | yes | Runtime | covered |
| `ELSE` before `IF` | compile error | `UNREACHABLE_BRANCH_ORDER` | covered |
| No `ELSE`, prompted step | repeats; `THEN` and `MAX_ATTEMPTS` ignored | Runtime | covered |
| `CLEAR`, `SET`, `CALL`, `RESPOND`, `THEN` | yes | Runtime | covered |
| `LOG`, `MESSAGE_KEY` | yes | Parser and executor read only | listed |
| `match[1]`, `SET v = input` | yes | Runtime | covered |
| Quoted SET value in branch | read as path first | `SET_QUOTED_VALUE_READ_AS_PATH` | covered |
| `turn_input` | yes | Code; reference | out of scope: reference covers it |
| Promptless gate after consumed reply | waits, no reply | Runtime | covered |
| `GATHER` with `ON_INPUT` in one step | warns | Compile | covered |
| Digression priority | yes | Code order; independent run with `KEYWORDS` (lexical) | covered |
| Digression with `RESUME` at an `ON_INPUT` step | yes | Runtime: branches run on empty `input`; `ELSE` uses an attempt | covered (added in review) |
| Digression without `RESUME` | yes | Runtime: replies and waits | covered |
| Multi-intent `queue` | yes | Code | mentioned through the warning |
| Buttons and `ON_ACTION` | yes | Not inspected | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | `rt.test.ts` with mock model | covered | No live model or voice channel. |
| Required companion resources identified | Examples need no tools; `GATHER` needs a model | covered | None. |
| Referenced variables have sources | `delivery_day` GATHER; `box_count` SET from `match` | covered | None. |
| Fallback/failure/ambiguity behavior verified | No-match, attempts, cancel, stop | covered | Semantic cancel at `GATHER` with a live model not run. |
| Customer verification path defined | Verification section | covered | None. |
| Production readiness checklist included | Article | covered | None. |

## Example validation

Independent re-run: `/private/tmp/claude-504/s/415441608223/scratchpad/review-branch-with-on-input/` (`rt.test.ts`; `run.log`, `run2.log`, `run3.log`). Parse, compile, and `RuntimeExecutor` with a mock extraction model. No live model.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Delivery_Change` | full-document | Parse, compile, run: 25 replies at `confirm` (incl. empty, off-topic, "don't cancel"), retry, repeated "no", invalid days | Pass | `SCRIPTED_ON_INPUT_FIRST_MATCH` (explained) | Block unchanged. |
| 2 `Box_Order` (revised) | full-document | Parse, compile, run: "3 boxes.", "cancel", "Stop.", words x3; earlier version also "0", "-1", "3.5", empty | Pass | `SCRIPTED_ON_INPUT_FIRST_MATCH`, `MISSING_VARIABLE_PRODUCER_WARNING` for `match` (explained) | Cancel branch added. |

Other runs: every condition-table row (10 inputs each); uppercase literals with `==`, `IN`, `contains`, `matches` never matched; no `ELSE` with step `THEN` and `MAX_ATTEMPTS: 2` repeated the question 4 times; branch `CALL` that threw or returned `ok: false` / `success: false` still sent `RESPOND` and ran `THEN`; `SET`, `match[1]`, quoted values; `E204`, `W206`, `UNREACHABLE_BRANCH_ORDER`, promptless gate. Empty replies return "Please provide a message." and use no attempt.

## Discrepancies and gaps

| Item | Detail |
| ---- | ------ |
| Trace note | `evaluateOnInput` NO_MATCH note says "will use step default THEN". A prompted step repeats the question instead. |
| `reference/flow.mdx` ON_INPUT example | Mixes `GATHER` and `ON_INPUT` (compiler warns). `contains("no")` also matches "know". |
| Sibling pages | "`input == "yes"` ignores case" holds only for a lowercase literal. |
| `handle-flow-digressions` / product | Says `RESUME` asks the pending question again. At an `ON_INPUT` step, the branches run first on an empty `input`. The third such turn reached `give_up` without the digression text. |
| Four published sibling pages | Checked read only: `create-deterministic-flow`, `define-flow-steps-and-entry`, `use-deterministic-flow-steps`, `use-reasoning-zones-in-flow`. All `ON_INPUT` literals are lowercase, and the "ignores case" sentences are correct for them. No failing literal found. Stored-value literals depend on the project's tool data. |
| Author claims | All three confirmed by run: reference example warns `FLOW_ON_INPUT_GATHER_ORDER_AMBIGUITY` and "I don't know" cancels; unmatched replies repeat despite the trace note; `== "Yes"` never matches. |
| Unverified | Live model (incl. semantic cancel at `ask_day`), live voice transcripts, DTMF input, model-classified digressions, `LOG` and `MESSAGE_KEY` output, publish-version compatibility claim at runtime. |


## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Added digression `RESUME` behavior; limited the `ask_day` cancel claim to the mock test. | 4 |
| Depth of conceptual explanation | 4 | None. | 4 |
| Readability and usability | 4 | None. | 4 |
| Coverage of examples | 4 | Cancel branch in `Box_Order`. | 4 |
| Search and discovery quality | 4 | None. | 4 |
| Completeness of workflow and failure modes | 3 | Digression path; `Box_Order` cancel; checklist wording. | 4 |
| Customer/partner self-service readiness | 4 | Checklist no longer contradicts the examples. | 4 |
| Scenario comprehensiveness | 3 | Added digression variants to the map. | 4 |
| Article completeness | 4 | None. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | `parseOnInput`, `evaluateOnInput`, `applyOnInputBranchResult`, digression block, `validate-ir` warnings by compile. Repository tests and `examples/`: not verified in review. |
| Synonyms and neighbors searched? | pass | `ON_RESULT`, `turn_input`, digressions, `GATHER` gate. `ON_ACTION`: not verified. |
| All styles, aliases, defaults, fallbacks? | pass | Map above. YAML form `parseInputBranch`: not verified in review. |
| Optional versus required? | pass | `ELSE` and `MAX_ATTEMPTS` are stated as author choices with their effect. |
| Reasoning-layer guidance? | pass | Not applicable: conditions are deterministic. |
| Preferred pattern presented as the only one? | pass | Table lists every operator form tested. |
| Another code-supported way not mentioned? | pass | `ON_RESULT` with `turn_input` is linked; buttons are scoped out. |
| "All scenarios?" evidence | pass | `run.log` to `run3.log`. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Failure paths match runtime; tool-failure warning. | Fixed: digression `RESUME`. Live model test still open. |
| Senior content writer | ready | Answer first; short tables. | None. |
| Product manager/customer enablement | ready | Checklist and troubleshooting are usable. | Fixed: second example has a cancel route. |
