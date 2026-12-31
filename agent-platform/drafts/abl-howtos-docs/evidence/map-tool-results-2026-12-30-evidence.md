# Evidence: map-tool-results

Topic 11.6. Code: `abl-platform`, `hotfix_Artemis_1.11.2`, `6bd99450cb5` (read only). Date 2026-12-30.

## Method

- Vitest probes from source (not the stale `dist/`), in `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch2/`. Config `vitest.config.mjs`, run with `run.sh <name>`. Probes: p7, p8, p9, p10, p17, v.
- Real parser, compiler, project-tool resolver, `RuntimeExecutor` and `ToolBindingExecutor`. Mocked: the model (scripted tool calls), the outbound request (`dispatch`), the database loader. No network.
- `v.probe.test.ts` reads the draft and compiles, then runs, its examples.

## Sources inspected

- `apps/runtime/src/services/execution/reasoning-executor.ts` (`applyToolLifecycleSetMapping` 10872), `flow-step-executor.ts` (~17980-18240)
- `packages/compiler/src/platform/ir/tool-result-storage.ts`, `compiler.ts` 498
- `packages/core/src/parser/tool-file-parser.ts` (`parseToolEventBlock`), `packages/shared/src/tools/dsl-property-parser.ts` (`toToolDefinition`, event parsers 2509, 3721, 3830)

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `on_result.set` project and agent | yes | p7, v | covered |
| `on_error.set` | yes | p8, v | covered |
| `do:` with `IF`/`ELSE` | yes | p10, v | covered |
| `do:` other actions | yes | code | out of scope: reference link |
| Clear with `null`, `""`, `CLEAR` | yes | p17 | `null` covered |
| Result shapes: success:false, error, 4xx/5xx, throw | yes | p7, p8, v | covered |
| FLOW `AS` + `SET` | yes | p9, v | covered |
| FLOW without `AS` | yes | p9 | covered |
| `last_<tool>_result`, `store_result` | yes | p7 | covered |
| `MEMORY: session` visibility | yes | p8 | covered |
| `MODEL_CONTEXT` agent | yes | p10, v (`FIELDS`) | covered |
| `MODEL_CONTEXT` template form | yes | code | out of scope: reference |
| `MODEL_CONTEXT` project tool | no | p10 | covered |
| `response.headers`, `RESULT_AS`, `result_secrets`, `compaction` | yes | code | out of scope: compaction linked |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | p7-p10, p17, v | covered | none |
| Companion resources | `get_order` project tool | covered | none |
| Variable sources | All from result or input | covered | none |
| Failure behavior | Block table | covered | Timeout run only as a thrown error |
| Customer verification | Test reply table | covered | Live trace view not run |
| Production checklist | In article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1 `Order_Tracker` | full-document | parse, compile, run 4 replies | pass | `MISSING_PARAM_DESCRIPTION` from stub tool | kept |
| 2 `do:` branch | section-snippet | run on agent and project tool | pass | none | kept |
| 3 `Order_Check` FLOW | full-document | parse, compile, run success and 500 | pass | `MISSING_VARIABLE_PRODUCER_WARNING` (compiler does not see result bindings) | intentional |
| 4 `MODEL_CONTEXT` | section-snippet | harness agent, run | pass | none | kept |

## Quality scorecard

Scored by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Block selection and `result.body` for HTTP errors were rechecked through the real executor. |
| Depth of conceptual explanation | 4 | Explains both blocks, placement and the automatic copy. |
| Readability and usability | 4 | Table-first. |
| Coverage of examples | 4 | Model and `FLOW` paths were run. The tool definition is left to the reader. |
| Search and discovery quality | 4 | Symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Success, error and `success: false` paths are covered. |
| Customer/partner self-service readiness | 4 | Self-contained with a linked project tool step. |
| Scenario comprehensiveness | 4 | Reference-only variants are scoped out. |
| Article completeness | 4 | Has verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, compiler, both executors inspected? | pass | Sources above |
| Neighbors searched (`store_result`, `AS`, `MODEL_CONTEXT`, `ON_RESULT`)? | pass | grep + probes |
| Control without the construct? | pass | p7 compares storage with and without `on_result` |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Calls out the `success: false` trap. | None. |
| Senior content writer | ready | Easy to scan. | None. |
| Product manager/customer enablement | ready | Failure checks are in Verification. | None. |

## Not verified

- Live platform trace view; real model.
- Real HTTP errors (returned shapes were mocked).
- Persistent-memory targets in `set:`.

## Documentation mismatches

- `tools.mdx` "Result transformation" uses `balance_error: error.message`. It stores nothing. `result.error` works (p8).
- `handle-tool-success-and-failure` treats `success: false` as failure (FLOW blocks). Tool `on_result` still runs for it (p8, p9). Not wrong, but easy to confuse.

## Product issues

Security first.

1. **`MODEL_CONTEXT` in a project tool is ignored.** The full result, including fields the author meant to hide, goes to the model. `packages/shared/src/tools/dsl-property-parser.ts:1716` (`toToolDefinition` does not map it).
   Repro: add `MODEL_CONTEXT: FIELDS: [status]` to a project tool, return `{status, card}`, read the tool message sent to the model. Run p10.
2. `do:` `SET` written `name = value` is silently ignored in a project tool; agent `TOOLS` accepts it. `dsl-property-parser.ts:3830`. Run p10.
3. `on_result` runs for `success: false` while a FLOW step takes `ON_FAILURE`. Run p9.
4. `CONCAT("Order ", result.status)` in `on_result.set` stored no value (p17). Cause not traced.

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review2/` (scripted model, mocked outbound request, no network). r4, r6, r7, v.

| Finding | Severity | Fix |
| --- | --- | --- |
| For HTTP 4xx/5xx, `result.error` is empty. The body is `result.body`. Run through the real HTTP executor with a stubbed fetch (r6, r7). The draft said to read `result.error`; the earlier probe mocked the reply shape. | high | Failure table and troubleshooting row |

Rechecked and held: mapping table lines, `MODEL_CONTEXT` on the current and next turn, `last_<tool>_result` rules, `FLOW` with and without `AS`, `success: false`.

Product issues: 1 `MODEL_CONTEXT` ignored in a project tool: not rerun by me beyond code (`toToolDefinition` does not map it). Do not treat it as a secrets control. 2 not rerun. 3 confirmed (r7). 4 `CONCAT` stores nothing: confirmed (r8), cause not traced. No new security issue.
