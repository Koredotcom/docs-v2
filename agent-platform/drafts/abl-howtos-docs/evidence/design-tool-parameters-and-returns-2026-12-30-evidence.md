# Evidence: design-tool-parameters-and-returns

Topic 11.5. Code: `abl-platform`, `hotfix_Artemis_1.11.2`, `6bd99450cb5` (read only). Date 2026-12-30.

## Method

- Vitest probes from source (not the stale `dist/`), in `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch2/`. Config `vitest.config.mjs`, run with `run.sh <name>`. Probes: p2, p3, p4, p5, p16, p17, v.
- Real parser, compiler, project-tool resolver, `RuntimeExecutor` and `ToolBindingExecutor`. Mocked: the model (scripted tool calls), the outbound request (`dispatch`), the database loader. No network.
- `v.probe.test.ts` reads the draft and compiles, then runs, its examples.

## Sources inspected

- `packages/core/src/parser/tool-parser-utils.ts`, `tool-file-parser.ts`
- `packages/shared/src/tools/dsl-property-parser.ts` (`parseSignatureLine`, `parseDslParamMetadata` 4347, `toToolDefinition` 1716)
- `packages/compiler/src/platform/ir/compiler.ts` (`mergeAgentToolParameterBehavior` 552)
- `packages/compiler/src/platform/constructs/executors/tool-binding-executor.ts` (`validateToolInputs` 1861, default injection)
- `apps/runtime/src/config/index.ts:447` (`undeclaredParameterPolicy` default `audit`)

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Required, `?`, signature default, `params: default` | yes | p2, p4, p5, v | covered |
| Agent signature default | yes | p5, v | covered |
| `description`, `enum` under `params:` | yes | p4 | covered |
| `required:` under `params:` | no (project tool) | p2 | covered |
| `parameters:` alias | no (project tool); yes (agent only) | p2 | covered |
| Types string, number, integer, boolean, object, array, date, `string[]` | yes | p16 | covered |
| Nested `schema:` object and array | yes | p4, v | covered |
| Agent-side `properties:`/`items:` | yes, partial | p3 | out of scope: every agent tool binds to a project tool |
| Inline object type in signature | broken | p3 | covered |
| `source: runtime`, `config`, `expr` | yes | p5, v (`runtime`, `config`) | covered |
| `source: system`, `auth`, `lookup` | yes | code | out of scope: reference link |
| Undeclared argument | sent (`audit`) | v | covered |
| Return types | parsed, not checked or sent to model | p4, p17 | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | p4, p5, p16, v | covered | Real model not run |
| Companion resources | Project tool, endpoint, memory key | covered | none |
| Variable sources | `account_id` from a trusted step | covered | Producer is project-local |
| Failure behavior | Missing, type, enum rows | covered | none |
| Customer verification | Utterance table and trace | covered | Model choices not run |
| Production checklist | In article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1 `find_rooms` tool | full-document | resolve + run | pass | none | kept |
| 2 `Room_Search` | full-document | parse, compile, run | pass | none | kept |
| 3 `search_hotels` schema | full-document | resolve, compile, run | pass | none | kept |
| 4 `get_statement` hidden | full-document | resolve, compile, run with harness agent | pass | `MISSING_PARAM_DESCRIPTION` on hidden params, `W801` from harness `INITIAL` | intentional |
| 5 `MEMORY` snippet | section-snippet | harness agent (with `INITIAL`) | pass | `W801` | kept |

## Quality scorecard

Scored by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Type, default and source rules were run and rechecked. |
| Depth of conceptual explanation | 4 | Explains required, optional, default and model-hidden values. |
| Readability and usability | 4 | One table per decision. |
| Coverage of examples | 4 | Minimal, object and hidden-value examples were run. |
| Search and discovery quality | 4 | Error texts and symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Bad-value and missing-value paths are covered. |
| Customer/partner self-service readiness | 4 | No internal paths. The session-value producer is left to the reader, with a link. |
| Scenario comprehensiveness | 4 | `system`, `auth` and `lookup` sources are linked to the reference. |
| Article completeness | 4 | Has verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, types, compiler, runtime inspected? | pass | Sources above |
| Aliases searched (`parameters`, `default_source`, `computed`)? | pass | p2, p5 |
| Secrets and trust claims traced? | pass | p5/v: model value for hidden params dropped |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Says which signature wins. | None. |
| Senior content writer | ready | Scannable. | None. |
| Product manager/customer enablement | ready | Separates model values from trusted values. | None. |

## Not verified

- Real model choice of arguments.
- `source: system`, `auth`, `lookup`; `TOOL_PARAM_CONTEXT_KEY_NOT_READABLE` (from the reference).
- Real HTTP request encoding.
- The 'reject' and 'strip' undeclared-parameter settings.

## Documentation mismatches

- `tools.mdx` says `parameters:` is an alias of `params:`. A project tool ignores `parameters:`.
- `tools.mdx` "Object parameters" shows nested fields written directly under `parameters:`. The `items:` form of that shape produced no nested fields (p3, agent only). `properties:` shorthand (`email: string`) is also dropped.
- `tools.mdx` implies `= value` supplies a default. In a project tool it only makes the parameter optional.

## Product issues

No security issue found. Model-supplied values for hidden parameters were dropped (p5).

1. Project tool drops the signature default: `packages/shared/src/tools/dsl-property-parser.ts:1740-1750` uses only `params:` `default`. Run p2, p5.
2. `opts: {a: string, b: number}` in a project signature becomes two broken parameters, with no import warning: `dsl-property-parser.ts` (`parseSignatureLine`). Run p3.
3. `parameters:` silently ignored: `dsl-property-parser.ts:4347` block.

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review2/` (scripted model, mocked outbound request, no network). r5, r8, v.

| Finding | Severity | Fix |
| --- | --- | --- |
| Missing variant: a required `source: runtime` parameter with no session value blocks the call. A model-supplied value is not used (r5). | low | One sentence added |

Rechecked and held: type table (13 inputs), `required:` and `parameters:` ignored, context-key diagnostic, examples.

Product issues: 2 not rerun; 1 and 3 confirmed (3 in r8). No security issue found. The security statement holds.
