# Evidence: use-reasoning-zones-in-flow (9.4), 2026-12-29

Code: abl-platform, branch hotfix_Artemis_1.11.2 (6bd99450cb5). Read only.

## Sources

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` (step keys, EXIT_WHEN, MAX_TURNS) | Syntax |
| `packages/compiler/src/platform/ir/compiler.ts` ~6684 | `max_turns` default 10, `exit_when` lowering |
| `packages/compiler/src/platform/ir/validate-reasoning-tool-surface.ts`, flow validators | Warnings |
| `apps/runtime/src/services/execution/flow-step-executor.ts` ~29828-31060 | Zone run, exit, THEN, attempts |
| `.../flow-reasoning-surface.ts` | Prompt, tool filtering, exit instruction |
| `.../reasoning-executor.ts` ~13118, ~29700, ~37200, ~39135 | MAX_TURNS, set_context exit, `last_<tool>_result` |
| `.../prompt-builder.ts` ~5763 | Runtime-owned tool result names |
| `agent-platform/abl/reference/flow.mdx` | Context only |
| `agent-platform/abl/how-to/combine-reasoning-and-flow-steps.mdx` | Sibling, not repeated |

Harness: `/private/tmp/claude-504/s/415441608223/scratchpad/use-reasoning-zones-in-flow/` (RuntimeExecutor, scripted mock model, digital channel; logs `run*.log`).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Exit on model-written variable | yes | Runtime run | covered |
| Exit on tool result `last_<tool>_result.success` | yes | Runtime run | covered |
| Exit on bare result field name | no | `line_status IS SET`, `success == true`, `run_line_test_result.success` never exited | covered |
| `EXIT_WHEN` without `THEN` | yes, stays | Runtime run | covered |
| `THEN` without `EXIT_WHEN` | yes, one shot; visible reply defers next step to next message | Runtime run `oneshot` | covered (corrected in review) |
| `MAX_TURNS` hit | yes, fallback, stays | Runtime run | covered |
| `MAX_ATTEMPTS`/`ON_EXHAUSTED` | yes | Runtime run | covered |
| Only one of the two | no (compile error `INVALID_FLOW_STEP_ATTEMPT_CONTRACT`) | Compile | covered |
| `AVAILABLE_TOOLS` list / `[]` / omitted | yes | Runtime run; `[]` compiles to `["[]"]` but gives no tools | covered |
| Unlisted tool call | blocked | `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE` | covered |
| `CONTEXT_UPDATES` list / false | yes | Runtime run (`set_context_scope_refused`) | covered (`[]`, `true`: reference and code) |
| `READONLY` write refused | yes | Code; combine article | covered, not run |
| `STEP_CONSTRAINTS` | yes, prompt only | `flow-reasoning-surface.ts` | covered |
| Step `EXECUTION` | yes | Reference, code | linked, not run |
| Step `GATHER` before reasoning | yes | Code | out of scope: collect-with-flow-gather |
| Handoff/delegate/return inside a step | yes | Code | out of scope: routing how-tos |
| Speech-to-speech | provider owns model | `deferReasoningToRealtimeProvider` | limited to EXECUTION note; gap |
| YAML form | yes | Reference | out of scope |
| Model claims success, step not exited | yes | Run `wrongval` | covered (added) |
| Entry-point step runs at session start | yes | Run `b2_success` | covered (added) |
| Stale value satisfies exit on return visit | yes | Runs `revisit_noreset`, `revisit_set` | covered (added) |
| `MAX_TURNS` fallback counts as attempt | yes | Run `maxturns_all` | covered (added) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Mock-model runs | covered | No real model or stage run |
| Required companion resources identified | Both tools marked as project assumptions | covered | none |
| Referenced variables have sources | GATHER, `__set_context__`, tool result, SET | covered | none |
| Fallback/failure/ambiguity behavior verified | Exhaust, MAX_TURNS, bad value, unlisted write/tool, `success: false`, tool throws, "no", off-topic, empty message | covered | Mock model only |
| Customer verification path defined | Verify section | covered | Trace names taken from runtime events; Studio labels not checked |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 Router_Support_Agent | full-document | Reviewer re-run: parse + compile + runtime (success, exhaust, bad value, wrong case, MAX_TURNS, tool throws) | pass | none | kept |
| 2 Line_Check_Agent | full-document | Reviewer re-run: parse + compile + runtime (success, `success: false`, throw, return visit) | pass | none | kept |

## Code and reference discrepancies

| Reference says | Code does |
| -------------- | --------- |
| `MAX_TURNS`: "Maximum reasoning turns before forced exit". | No exit. Fallback message; step stays. |
| `AVAILABLE_TOOLS` default "All agent tools". | Correct, and a list also hides `__escalate__`; reference does not say. |
| `MAX_ATTEMPTS`: "times this step can execute" (line 360) | Counts customer messages that leave `EXIT_WHEN` unmet. |
| (none) | `AVAILABLE_TOOLS: []` compiles to a tool named `[]`. Harmless. |
| (none) | Tool-result exit needs `last_<tool>_result`; not stated in `flow.mdx`. |

Reviewer harness: `/private/tmp/claude-504/s/415441608223/scratchpad/review-use-reasoning-zones-in-flow/` (`run.log` to `run4.log`).

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed one-shot behavior. | 4 |
| Depth of conceptual explanation | 4 | None. | 4 |
| Readability and usability | 4 | None. | 4 |
| Coverage of examples | 4 | None. Code unchanged. | 4 |
| Search and discovery quality | 4 | Added return-visit symptom. | 4 |
| Completeness of workflow and failure modes | 3 | Added false success, session-start run, stale exit, MAX_TURNS attempt. | 4 |
| Customer/partner self-service readiness | 3 | Fixed refund test input. Added off-topic and tool-failure tests. | 4 |
| Scenario comprehensiveness | 3 | Added four scenario rows. | 4 |
| Article completeness | 4 | None. | 4 |

**Gate result:** pass, with the gaps below.

Gaps: no real model, stage, or voice run. Studio trace labels and `READONLY` refusal not run. The Back badge anchor `#flow-control-and-deterministic-conversation-design` does not exist yet in `snippets/abl-how-to-overview.mdx`; add the section at publish.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parse, compile, runtime re-run; `flow-step-executor.ts`, `flow-reasoning-surface.ts`. Repo tests and examples: not verified. |
| Synonyms and neighbors searched? | pass | `reasoning_zone`, `context_updates`, `__set_context__`, `_result`, `store_result`. |
| All styles, defaults, fallbacks identified? | pass | `[]`, omitted, `false`; reference lines 147-200. |
| Optional vs required distinguished? | pass | Opening table scopes settings to waiting steps. |
| Free-form guidance explained? | pass | `GOAL`, `STEP_CONSTRAINTS` "guide the model". |
| Preferred pattern not shown as only one? | pass | Variable exit, tool exit, one-shot, no `THEN`. |
| Another code-supported way not mentioned? | pass | Step `GATHER` with reasoning, routing inside a step: scoped to sibling how-tos. |
| Evidence for "all scenarios?" | pass | Scenario map and reviewer logs. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Exit, limits, and tool scope match runtime runs. | None blocking. Run on stage before go-live. |
| Senior content writer | ready | Answer first; short tables; searchable symptoms. | None. |
| Product manager/customer enablement | ready | Two runnable examples and test table. | Publish the overview section so the Back link lands. |
