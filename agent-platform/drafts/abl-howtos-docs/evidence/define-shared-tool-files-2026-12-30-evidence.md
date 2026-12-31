# Evidence: define-shared-tool-files

Topic 11.4. Code: `abl-platform`, `hotfix_Artemis_1.11.2`, `6bd99450cb5` (read only). Date 2026-12-30.

## Method

- Vitest probes from source (not the stale `dist/`), in `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch2/`. Config `vitest.config.mjs`, run with `run.sh <name>`. Probes: p1, p2, p6, p15, v.
- Real parser, compiler, project-tool resolver, `RuntimeExecutor` and `ToolBindingExecutor`. Mocked: the model (scripted tool calls), the outbound request (`dispatch`), the database loader. No network.
- `v.probe.test.ts` reads the draft and compiles, then runs, its examples.

## Sources inspected

- `packages/core/src/parser/tool-file-parser.ts`, `tool-import-resolver.ts`, `agent-based-parser.ts` (`parseTools`, line 7072)
- `packages/project-io/src/import/tool-extractor.ts` (277), `path-normalizer.ts`, `folder-reader.ts`, `export/layer-assemblers/core-assembler.ts`, `export/folder-builder.ts`
- `packages/shared/src/tools/resolve-tool-implementations.ts`, `dsl-property-parser.ts`, `project-tool-persistence.ts`, `serialize-tool-form-to-dsl.ts`, `parse-dsl-to-tool-form.ts`
- `packages/compiler/src/platform/ir/compiler.ts` (`mergeAgentToolBehavior` 498; `compareToolSignatures` 625)
- `packages/artemis-platform-cli/src/commands/tools.ts`, `import.ts`, `export.ts`; Studio `ToolsListPage.tsx`, `ToolDetailPage.tsx`
- `examples/ai4h-payer/tools`, `examples/flow-parallel-usecases/tools`

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Grouped tool file with defaults | yes | p1, p2, v | covered |
| Single tool in a file, no defaults | yes | p6, v | covered |
| `base_url`, `auth`, `timeout`, `headers`, `rate_limit` defaults | yes | p1, p2 | covered |
| `retry`, `retry_delay` defaults | yes | p1 (`retry`); code | covered |
| `retry_policy` default | no | p2: parsed, dropped on import | covered |
| Project import of `tools/*.tools.abl` | yes | extractor run (p1); code | covered |
| CLI `tools update -f` single tool | yes | validator run (p6, v); code | covered |
| CLI `tools create -f` | yes, loses keys | code + round trip (p15) | covered |
| Studio New Tool form | yes | code | out of scope: see 11.1 to 11.3 |
| Studio Import Tool (JSON) | yes | `ToolsListPage.tsx` | out of scope: not a `.tools.abl` path |
| Agent `file:` import | no | p1: ignored, no diagnostic | covered |
| `FROM ... USE`, `USE TOOL:` | no | code, `E720` | covered (`FROM`) |
| Agent override vs project tool | yes | p2, p3, p7, p11 | covered |
| Connector `connector.action` and module `alias__tool` tools | yes | resolver code | out of scope: not tool files |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | v 11.4: endpoint, auth, headers, one call, confirmation | covered | Real HTTP not run |
| Companion resources identified | API URL, auth profile, project tools | covered | none |
| Referenced variables have sources | No session variables | covered | none |
| Fallback/failure behavior | E721, W721, E720 from code; `file:` run | covered | E721 and E720 not run |
| Customer verification path | Tool list, detail, trace | covered | UI not run |
| Production checklist | In article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1 grouped tool file | full-document | import + resolve | pass | none | kept |
| 2 `Order_Status` | full-document | parse, compile with block 1, run | pass | none | kept |
| 3 `Order_Cancel` | full-document | parse, compile with block 1, run | pass | none | kept |
| 4 single tool | full-document | save validator | pass | none | kept |
| bash `tools update` | command | code only | not run | - | flag |

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Bearer header default, override rows and the empty-token behavior match code (`resolveConfigVars` removes an unresolved placeholder). |
| Depth of conceptual explanation | 4 | Explains what wins between agent and project tool, including `auth_profile`. |
| Readability and usability | 4 | Short sections and tables. |
| Coverage of examples | 4 | Both tool files now send a credential from a config variable. Run with the real importer and HTTP executor against a local mock, as recorded below. |
| Search and discovery quality | 4 | Error texts are searchable. |
| Completeness of workflow and failure modes | 4 | Import, override, missing-token and error cases are covered. |
| Customer/partner self-service readiness | 4 | Says which variable to create and how to fix a rejected token. |
| Scenario comprehensiveness | 4 | Variants are covered or scoped out. |
| Article completeness | 4 | Has verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Sources above |
| Synonyms searched (`FROM`, `USE`, `toolImports`, `file:`)? | pass | grep + p1 |
| Another code-supported way? | pass | Studio form, connectors and modules scoped out |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples now carry a credential. | None. |
| Senior content writer | ready | Task order is clear. | None. |
| Product manager/customer enablement | ready | Import preview and token setup are stated. | None. |

## Not verified

- No live server: import apply, export, CLI commands, Studio UI.
- What import does to entities missing from the folder (article says preview first).
- Duplicate tool names across two files at apply time.

## Documentation mismatches

- `abl/reference/tools.mdx` "Tool file imports": `file: "./..." [names]` is not parsed. The line is ignored with no diagnostic. Agents cannot import tool files.
- Same page, "Shared defaults": omits that `retry_policy` is parsed but dropped on import.
- CLI help says `--file` takes a `.tools.abl` file. The server accepts only a signature-first single tool, not a `TOOLS:` file.

## Product issues

Security first.

1. **Studio form save and `tools create --file` drop safety keys.** `confirm`, `immutable`, `consent_required_in`, `consent_action`, `compaction`, signature defaults and a parameter's `value` do not survive. `packages/shared/src/tools/serialize-tool-form-to-dsl.ts:33`, `parse-dsl-to-tool-form.ts:284`, `apps/studio/src/components/tools/ToolDetailPage.tsx:731`, `artemis-platform-cli/src/commands/tools.ts:180`.
   Repro: create a tool with `confirm: always` by import; open it in Studio, change the description, save; read the stored definition. Verified by running parse then serialize (p15), not in the UI. Impact: a confirmed write tool runs without asking.
2. **An agent's `confirm: never` turns off the project tool's `confirm: always`.** `packages/compiler/src/platform/ir/compiler.ts:522`. Run in p11. May be intended.
3. `retry_policy` file default dropped: `packages/project-io/src/import/tool-extractor.ts:277`. Run p2.
4. `file:` line ignored with no diagnostic: `packages/core/src/parser/agent-based-parser.ts:7072` (`parseTools` has no branch for it). Run p1.

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review2/` (scripted model, mocked outbound request, no network). r9, v.

| Finding | Severity | Fix |
| --- | --- | --- |
| Import preview with warnings stops the apply without `--acknowledge-warnings` (`artemis-platform-cli/src/commands/import.ts:122`). | low | Added to step 4 |

Product issues: 1 form round trip drops `confirm`, `immutable`, `consent_action`, `compaction`: confirmed by parse then serialize (r9), not in the Studio UI or CLI. 2 confirmed by code. 3 confirmed by code (`materializeToolFileDefaults` has no `retry_policy`). 4 not rerun. `ON_START` and `HOOKS` calls also skip `confirm`: see the 11.7 evidence.

## Fixes after scoring

- Both tool files now send `Authorization: "Bearer {{config.ORDERS_TOKEN}}"`; `auth: bearer` removed. Added how to create the variable, a checklist line, and a troubleshooting row. The single-tool file also repeats `timeout` and `X-Client`, because the update replaces the whole definition.
- Added the `auth_profile` row to "What wins" (`compiler.ts` `mergeAgentToolBehavior`; `resolve-tool-auth.ts` ~L565-590; the run is in the 11.8 independent review).
- Probe `scratchpad/fix11/f.probe.test.ts` (test `define-shared`): real import extractor, validator, resolver, compiler, HTTP executor, local mock (base URL swapped). `get_order`, `cancel_order`, and the single-tool file sent the token. Zero compile errors. The single-tool run warns that `order_id` has no description.
- Control, variable missing: the request was still sent with `Authorization: Bearer` and no token (`http-tool-executor.ts` ~L2030-2050, ~L2937; `secrets-provider.ts` ~L275). Product issue: no error for a missing config variable in a header.
- Not run: CLI import or update, Studio, a real config store.
