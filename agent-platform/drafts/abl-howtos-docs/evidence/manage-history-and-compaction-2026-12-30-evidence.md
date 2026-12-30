# Evidence: manage-history-and-compaction (10.10)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch3/`. Vitest run from the scratchpad with a real `RuntimeExecutor`, `mongodb-memory-server`, the real `MongoDBFactStore`, a mock model, and mock tools. Unbuilt workspace packages resolve to `src`. Compile checks use built `packages/core` and `packages/compiler` (`blocks.mjs`). No live model, Studio, Redis, voice, or project PII settings.

## Sources

| Source | Used for |
| --- | --- |
| `agent-based-parser.ts:12072, 12460-12510, 12760` | `compaction`, window, threshold parsing |
| `apps/runtime/src/services/execution/compaction-policy.ts` | Defaults and merge |
| `apps/runtime/src/services/execution/reasoning-executor.ts:10558, 15336` | Prior-turn compaction, auto-compact call |
| `apps/runtime/src/services/execution/flow-step-executor.ts:3471, 21014, 22094` | Extraction and INFER window |
| `apps/runtime/src/services/session/compaction-engine.ts`, `session/types.ts:725-737`, `config/index.ts:119` | Auto-compaction, default off |
| `apps/runtime/src/services/execution/tool-result-compressor.ts` | Current-turn strategies |
| `apps/runtime/src/services/session/session-service.ts:1026` | `appendToConversation` trim has no caller |
| `abl/reference/agent-declaration.mdx:338-520`, `tools.mdx` Result compaction, `gather.mdx:231` | Cross-check |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Model history has no agent window | yes | run: 61 messages at turn 30, window 2 and none | covered |
| Extraction window 0, 1, default 2, 6, 10 | yes | run | covered |
| Window out of range | default 2, `CONFIGURATION_INVALID_VALUE` | run + compile | covered |
| `INFER` uses the window | yes | code; `gather.mdx` | covered, not run |
| `prior_turns` `compact`, `summarize`, `placeholder`, `none` | yes | run: `art.probe.ts` | covered |
| `assistant_preview_chars` | yes | code | covered, not run |
| Old tool results replaced under every strategy | yes | run: all four | covered |
| `tool_results` `truncate`, `none`, default | yes | run | covered |
| `tool_results` `structured`, `summarize` over threshold | yes | code only | covered, not run |
| Per-tool `essential_fields` | yes | reference, code | linked |
| Auto-compaction engine | yes | direct `CompactionEngine` run: off returns null, on summarizes 40 to 21 | covered |
| Authored `compaction_threshold` reaching the engine | yes | code (`llm-wiring.ts:4071`), not run end to end | covered |
| Unknown strategy name | accepted silently | compile | covered |
| `compaction.model` | deprecated | code | covered |
| `prompt_context` settings | yes | probe: declared memory variable stayed whole at `value_max_chars: 50` | out of scope; reference linked |
| `keep_recent`, `max_description_length`, timeouts, `summarize_prompt`, project-level config | yes | code only | out of scope; reference linked |
| Handoff history | yes | sibling article | linked |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | Mock model; token limits not tested |
| Required companion resources identified | `get_orders` binding; platform auto-compaction setting | covered | Binding not tested |
| Referenced variables have sources | tool parameter `customer` is model-supplied | covered | none |
| Fallback/failure behavior verified | invalid values, setting off | covered | Context overflow not tested |
| Customer verification path defined | Check it | covered | Studio trace view not checked |
| Production readiness checklist included | Before production | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Order_Help` | full-document | parse, compile, run 3 turns per prior strategy | pass | `MISSING_PARAM_DESCRIPTION` (short sample) | kept |
| `compaction_threshold` | section-snippet | parse, compile in harness | pass | none | kept |

## Quality scorecard

Scores set by the author before the independent review, and not rescored after it. A separate AI agent then reviewed the draft: see [Independent review](#independent-review).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Corrected the reference claim that the window sets LLM context | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | None | 4 |
| Coverage of examples | 4 | None | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 4 | None | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 4 | None | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | Sources above. `examples/` not searched |
| Synonyms and neighbors searched? | pass | `history`, `window`, `compaction`, `trim` |
| Every authoring style and default? | pass | Advanced keys scoped to reference. YAML format not run |
| Optional vs required distinguished? | pass | All settings optional; defaults first |
| Reasoning-layer guidance? | pass | Keep facts in variables |
| Preferred pattern presented as only one? | pass | All strategies listed |
| Other ways not mentioned? | pass | Project-level policy exists; not covered |
| Evidence for all scenarios? | pass | Scenario map and probes |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the author before the independent review.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Corrects the window misconception | Engineering to confirm no other history cap in deployment |
| Senior content writer | ready | Task table first | none |
| Product manager/customer enablement | ready | Clear defaults and fixes | Say how SaaS customers request auto-compaction |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Doc mismatch: window | `agent-declaration.mdx:378` says it sets prior messages "in the LLM context" with a platform default. Runtime uses it for extraction and INFER only; default 2. |
| Doc mismatch: compaction | `agent-declaration.mdx:366` omits that auto-compaction is off by default. `prior_turns: summarize` behaves like `compact`. |
| Product bug candidate: 40-message window unused | `SESSION_CONVERSATION_WINDOW` (default 40) trims only in `appendToConversation`, which has no caller. History reached 61 messages in the harness (no session service attached). |
| Silent config | Unknown strategy names are accepted. `compaction_threshold: 80` warns but is kept, so compaction never triggers. |

## Independent review

2026-12-30, same commit `6bd99450cb5`. Probes rerun or new in `scratchpad/review3/`. Scripted model, no live project.

| Finding | Severity | Fix |
| --- | --- | --- |
| `conversation_history_window: 0` turns `INFER` off (`flow-step-executor.ts`, `windowSize === 0` returns). Draft said it only removed earlier context. `INFER` counts the latest message. | Medium | Corrected. |
| `MODEL_CONTEXT` tool views survive later turns, with no marker (run `mc.probe.ts`). Draft said all old results become a marker. | Medium | Added. |
| "Section snippet" is internal wording. | Low | Removed. |

History size, prior-turn strategies, extraction window and engine off/on reproduced. `appendToConversation` has no caller (grep): bug candidate stands, but no deployed session store was run.
