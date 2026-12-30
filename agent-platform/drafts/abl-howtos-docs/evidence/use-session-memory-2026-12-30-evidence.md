# Evidence: use-session-memory (10.1)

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
| `prompt-builder.ts`, `__set_context__` path | Model view and writes |

Tests read: `apps/runtime/src/__tests__/memory-activation.test.ts`, helper `authored-language-runtime-harness.ts`. `examples/` not inspected.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch1` (vitest, real `RuntimeExecutor`, in-memory fact store, scripted model and extraction). Session files, not kept in the repo.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Declare bare name or with properties | yes | parser, harness | covered |
| Write by `SET`, `GATHER`, `CALL AS`, model, child return | yes | `session-memory-population.ts`; runtime for SET, GATHER, model | covered; child return linked |
| Undeclared variable by `SET` | yes | runtime `free` | covered |
| Undeclared variable by model | no | runtime: not stored | covered |
| `READONLY` | yes | runtime: model write refused | covered |
| `MODEL_VISIBLE: false` | yes | runtime: hidden from prompt | covered |
| `TYPE` enforcement | no | runtime: model and SET stored text in number | covered |
| `INITIAL`, `RESET` | yes | harness | linked to 10.4 |
| `MODEL_WRITERS`, `EMIT_ON_END` | yes | reference, parser | scoped out, reference link |
| Child session values after completed handoff | yes, fresh | runtime, 3 handoffs | covered |
| GATHER type conflict | yes | compile `MEMORY_GATHER_TYPE_CONFLICT` | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | Mock model |
| Companion resources | none needed | covered | none |
| Variables have sources | `issue`, `issue_count`, `last_issue`, `destination`, `loyalty_id` | covered | none |
| Failure behavior | refused and ignored writes | covered | No-value extraction not run |
| Verification path | Check your agent | covered | Studio context view not checked |
| Production checklist | Check your agent | covered | none |

## Example validation

Command: `run.sh src/v.test.ts` (`parseAgentBasedABL` + `compileToResolvedAgent`). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Ticket_Intake` | full-document | parse, compile, run 5 turns + new session | pass | none | kept |
| `Trip_Helper` | full-document | parse, compile, run with scripted `__set_context__` | pass | `W801` x2 (model-filled and INITIAL-only), intentional | explained in article |

Not run: live model, Studio, voice, `.agent.yaml`.

## Quality scorecard

Scores set by the author before the independent review, and not rescored after it. A separate AI agent then reviewed the draft: see [Independent review](#independent-review).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Removed type-validation claim from the reference after runtime test | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | None | 4 |
| Coverage of examples | 4 | None | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 4 | None | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 4 | None | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass (author self-review)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | See sources. `examples/` not inspected |
| Synonyms and neighbors searched? | pass | `__set_context__`, `SET`, `GATHER`, `session` |
| Every authoring style and default? | pass | `.agent.yaml` forms not verified |
| Optional vs required distinguished? | pass | Property tables |
| Reasoning-layer guidance? | pass | Model writes covered |
| Preferred pattern shown as only one? | pass | `SET`/`GATHER` offered beside model writes |
| Other ways not mentioned? | pass | Persistent memory and `PASS` linked |
| Evidence for "all scenarios?" | pass | Scenario map and harness |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the author before the independent review.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Writer table; fresh-child caveat | Live project not run |
| Senior content writer | ready | Answer first | None |
| Product manager/customer enablement | ready | Test table | None |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Doc mismatch | `memory-and-constraints.mdx` says session `TYPE` is "for runtime validation". Not enforced for `SET` or model writes. |
| Parser silent drop | An unknown property ends the property list; later lines are ignored (`agent-based-parser.ts`, `parseMemory` session loop `else ... break`). |

## Publish notes

- `topics.md` not updated (instructed).
- The `#memory-and-state-management` overview anchor needs the overview section.
- `{{related}}` kept as in other drafts.

## Independent review

Second reviewer, 2026-12-30. Own probes on the same code (real `RuntimeExecutor`, in-memory fact store, scripted model): `scratchpad/review1/`.

| Finding | Severity | Fix |
| --- | --- | --- |
| "Declaring a variable does not send it to another agent" misleads. A handoff copies the caller's non-empty, non-gathered values (`extractSessionMetadata`, `routing-executor.ts:3999`; run: child read an undeclared, unpassed value) | High | Rewrote; kept `PASS` advice |
| Model sees a declared value only once it is set | Low | Reworded |

Confirmed by rerun: examples compile; model writes, `READONLY`, `MODEL_VISIBLE`, type non-enforcement, fresh completed child.
