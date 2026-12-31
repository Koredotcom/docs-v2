# Evidence: initialize-and-reset-memory (10.4)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-30.

## Sources

| Source | Used for |
| --- | --- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseMemory`, `parseSessionMemoryInitialValue`, `parsePersistentMemoryDefaultValue`) | Syntax, silent drops |
| `packages/core/src/types/agent-based.ts`, `authored-vocabulary.ts` | AST fields, scope and access values |
| `packages/compiler/src/platform/ir/compiler.ts`, `validate-ir.ts`, `session-memory-population.ts` | Lowering, diagnostics, W801 sources |
| `apps/runtime/src/services/execution/memory-integration.ts` | Init, reset, load, REMEMBER |
| `apps/runtime/src/services/session/runtime-session-identity.ts`, `execution-owners.ts` | Who gets a user store |
| `apps/runtime/src/services/stores/mongodb-fact-store.ts` | 90-day default TTL, scope keys |
| `runtime-executor.ts` (`resetSession`), `flow-step-executor.ts` (per_step, CLEAR) | Reset behavior |
| `flow-step-executor.ts` (`applyClearValues`, per_step block) | CLEAR, per_step |

Tests read: `apps/runtime/src/__tests__/memory-activation.test.ts`, helper `authored-language-runtime-harness.ts`. `examples/` not inspected.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch1` (vitest, real `RuntimeExecutor`, in-memory fact store, scripted model and extraction). Session files, not kept in the repo.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `INITIAL` number, text, list, object, null, legacy `initial_value`, lowercase | yes | parser, runtime | covered |
| `INITIAL` multi-line list | no, creates phantom variable | parser output | covered |
| `#` after a value | stored in value | runtime, parser | covered |
| Existing value beats `INITIAL` | yes | `materializeSessionMemoryInitialValues` | covered |
| `per_session` | yes | runtime reset | covered |
| `per_step` incl. self loop | yes | runtime | covered |
| `per_activation` | yes | direct call of `initializeActivatedAgentMemory`; repo test read | covered |
| `never` | same as `per_session` | no handler; `resetSession` wipes it (runtime) | covered |
| Misspelled `RESET` | silently ignored | parser, IR | covered |
| `CLEAR` with and without `INITIAL`, persistent | yes | runtime; `applyClearValues` | covered |
| `DEFAULT_VALUE` | yes | runtime | covered |
| `DEFAULT_VALUE: null` | stores text `null` | parser | covered |
| `INITIAL` on persistent, `DEFAULT_VALUE` on session | no, drops following lines | parser | covered |
| Conversation reset | yes | `resetSession`, runtime | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | Mock extraction |
| Companion resources | none | covered | none |
| Variables have sources | `item`, `item_count`, `step_actions`, `currency` | covered | none |
| Failure behavior | silent parser cases | covered | none |
| Verification path | results table, Check your agent | covered | Reset control in Studio not checked |
| Production checklist | Check your agent | covered | none |

## Example validation

Command: `run.sh src/v.test.ts` (`parseAgentBasedABL` + `compileToResolvedAgent`). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Cart_Helper` | full-document | parse, compile, run 5 turns + reset | pass | `SCRIPTED_ON_INPUT_FIRST_MATCH`, `UNUSED_REQUIRED_GATHER_FIELD`, `W801`, accepted | explained |
| `RESET` snippet | section-snippet | wrap, compile | pass | `W801` | expected |
| `CLEAR` snippet | section-snippet | FLOW wrap, compile | pass | none | kept |
| `DEFAULT_VALUE` snippet | section-snippet | wrap, compile | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` | expected |

Not run: live project, voice, `.agent.yaml`, `per_activation` end to end through a resumed handoff.

## Quality scorecard

Scored by an independent AI agent on the current text, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Reset and clear rules match the evidence. `per_activation` was not run end to end. |
| Depth of conceptual explanation | 4 | Task table gives the decision before syntax. Little rationale. |
| Readability and usability | 4 | Short tables by keyword. |
| Coverage of examples | 4 | Runnable example with expected values; `per_activation` snippet. |
| Search and discovery quality | 4 | Keywords are in headings. |
| Completeness of workflow and failure modes | 4 | Silent parser cases and the constraint `CLEAR` difference covered. |
| Customer/partner self-service readiness | 4 | No external resources needed. |
| Scenario comprehensiveness | 4 | Scenario map rows covered. |
| Article completeness | 4 | No separate checklist; "Check your agent" covers tests. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | See sources. `examples/` not inspected |
| Synonyms and neighbors searched? | pass | `reset`, `initial_value`, `default_value`, `CLEAR` |
| Every authoring style and default? | pass | `.agent.yaml` forms not verified |
| Optional vs required distinguished? | pass | Property tables |
| Reasoning-layer guidance? | pass | Not applicable |
| Preferred pattern shown as only one? | pass | `RESET` and `CLEAR` both shown |
| Other ways not mentioned? | pass | `SET` linked |
| Evidence for "all scenarios?" | pass | Scenario map and harness |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Reset table is precise. | None. |
| Senior content writer | ready | Task table first. | None. |
| Product manager/customer enablement | ready | Troubleshooting covers silent errors. | None. |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Doc/code mismatch, likely bug | `RESET: never` has no runtime handling; `resetSession` removes it. Reference says it lasts for the process lifetime. |
| Bug | `DEFAULT_VALUE: null` becomes the string `"null"` (`parsePersistentMemoryDefaultValue`, `agent-based-parser.ts:474-486`). |
| Bug | Invalid `RESET` accepted with no diagnostic (`agent-based-parser.ts`, `resetMatch`, about line 8421). |
| Bug | Trailing `#` comment becomes part of `INITIAL`, `DEFAULT_VALUE`, `RESET`. |
| Bug | Multi-line `INITIAL:` list creates an extra session variable; no error. |
| Parser silent drop | Unknown property (for example `DEFAULT_VALUE` on a session variable) drops the following properties. |

## Publish notes

- `topics.md` not updated (instructed).
- The `#memory-and-state-management` overview anchor needs the overview section.
- `{{related}}` kept as in other drafts.

## Independent review

Second reviewer, 2026-12-30. Own probes on the same code (real `RuntimeExecutor`, in-memory fact store, scripted model): `scratchpad/review1/`.

| Finding | Severity | Fix |
| --- | --- | --- |
| `CLEAR` in constraint `ON_FAIL` or step `CHECK` `ON_FAIL` calls `deleteSessionValue`, so `INITIAL` does not return (`constraint-checker.ts:142`, `flow-step-executor.ts:26259`). Constraint path run; step `CHECK` code read | High | Added |
| "Counts its own visits" was wrong: `per_activation` restarts the count each time | High | Rewrote lead-in |
| A completed handoff target starts from `INITIAL` even with `per_session`; contradicted the table and 10.1 | Medium | Added |
| Reset has no chat control; only the reset route calls `resetSession` (`routes/sessions.ts:8003`). Check step was not followable | Medium | Said so; check uses a new conversation |

Product behavior to raise: the two `CLEAR` paths treat `INITIAL` differently. Not run: `per_activation` on a resumed, uncompleted agent. Studio reset control not checked.
