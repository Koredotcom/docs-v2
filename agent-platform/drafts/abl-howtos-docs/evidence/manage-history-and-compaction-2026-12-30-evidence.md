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
| `conversation_history_window` | section-snippet | parse, compile in minimal `AGENT:` harness; value 4 present in IR | pass | none | added after scoring |

## Quality scorecard

Rescored by an independent AI agent on the current text, after the fixes, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Defaults and the 10-message and 80% values match code. `structured`, `summarize` and `INFER` not run. |
| Depth of conceptual explanation | 4 | States what reaches the model before the settings. |
| Readability and usability | 4 | Task table first. |
| Coverage of examples | 4 | A snippet shows `conversation_history_window` under `EXECUTION` and says which agents need it. |
| Search and discovery quality | 4 | Setting names and symptoms present. |
| Completeness of workflow and failure modes | 4 | Silent misspellings and disabled auto-compaction covered. |
| Customer/partner self-service readiness | 4 | The tool binding and admin dependency are stated; the window syntax is on the page. |
| Scenario comprehensiveness | 4 | Advanced keys are linked to the reference. |
| Article completeness | 4 | Has example, checks, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Settings in the examples act; window placement shown. | Optional: add a check that shows the window effect. |
| Senior content writer | ready | Task table first; syntax next to its explanation. | None. |
| Product manager/customer enablement | ready | Clear defaults and fixes. | None. |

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

## Fixes after scoring

2026-12-30, commit `6bd99450cb5`. Probe `scratchpad/fix4/f.probe.ts` (real `RuntimeExecutor`, `MongoDBFactStore`, scripted model, no live project). Rescored afterwards: see the scorecard.

- Removed `conversation_history_window` and its table row from `Order_Help`. The window section stays.
- Run: edited example compiles; tool result cut to 4,000, older reply whole, old result marker present.
- Applied to the review draft, `articles/` copy, and published page.

Second fix: added an `EXECUTION.conversation_history_window: 4` section snippet under "Set the extraction window". Validation: see the scorer's rescore.
