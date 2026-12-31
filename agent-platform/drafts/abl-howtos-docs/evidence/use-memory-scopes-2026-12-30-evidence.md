# Evidence: use-memory-scopes (10.3)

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
| `routes/internal-memory.ts` | Workflow writes to project scope |
| `memory-scope-runtime.ts` | Execution-tree values |

Tests read: `apps/runtime/src/__tests__/memory-activation.test.ts`, helper `authored-language-runtime-harness.ts`. `examples/` not inspected.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch1` (vitest, real `RuntimeExecutor`, in-memory fact store, scripted model and extraction). Session files, not kept in the repo.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `SCOPE: user` (default) | yes | runtime, 2 users | covered |
| `SCOPE: project` | yes | runtime, shared across users and anonymous | covered |
| `SCOPE: execution_tree` | yes | runtime supervisor to agent | covered |
| Path prefix sets scope | no | IR: `project.noscope` -> `user` | covered |
| Invalid `SCOPE` | falls back to user | parser warning `MEMORY_INVALID_SCOPE` | covered |
| Project write by `REMEMBER` | yes | runtime | covered with caution |
| Project write by workflow | yes | `internal-memory.ts`, key used as is; `loadPathsFromStore` matches full path | covered, not run |
| `READS:`/`WRITES:` scope | user only | parser | covered in 10.2 |
| Grants | yes | sibling article | linked |
| `SCOPE` in `.agent.yaml` (case-sensitive) | gap | parser warning text | not verified |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | In-memory store |
| Companion resources | both agent files given; workflow optional | covered | none |
| Variables have sources | `language`, `saved`, `project.support_hours`, `workflow.case_id` | covered | `C-204` marked stand-in |
| Failure behavior | anonymous, wrong scope, key mismatch | covered | none |
| Verification path | results table, Check your scopes | covered | none |
| Production checklist | Protect project values, checks | covered | none |

## Example validation

Command: `run.sh src/v.test.ts` (`parseAgentBasedABL` + `compileToResolvedAgent`). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Help_Desk` | full-document | parse, compile, run 4 sessions + seeded project value | pass | `MISSING_VARIABLE_PRODUCER_WARNING`, `INERT_PERSISTENT_MEMORY_DECLARATION`, intentional | explained |
| `Case_Desk` + `Status_Agent` | full-document | parse, compile, run | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` on `Status_Agent` | kept |
| `memory.project.set` | illustrative (JavaScript) | code read only | not run | n/a | kept |

Not run: workflow write, live project, `.agent.yaml`.

## Quality scorecard

Scored by an independent AI agent on the current text, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Scope behavior matches probes; workflow write key checked in `internal-memory.ts`, not run. |
| Depth of conceptual explanation | 4 | Scope table gives the decision model first. |
| Readability and usability | 4 | One section for each scope. |
| Coverage of examples | 4 | User, project and execution-tree examples with expected results. Project write needs a workflow. |
| Search and discovery quality | 4 | Searchable scope names and warning codes. |
| Completeness of workflow and failure modes | 4 | Wrong scope, key mismatch, overwrite risk and anonymous caller covered. |
| Customer/partner self-service readiness | 4 | All agent files are given. |
| Scenario comprehensiveness | 4 | All three scopes and the invalid value covered. |
| Article completeness | 4 | No separate checklist; checks and project-value protection cover it. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | See sources. `examples/` not inspected |
| Synonyms and neighbors searched? | pass | `scope`, `projectFactStore`, `execution_tree`, `memory.project` |
| Every authoring style and default? | pass | `.agent.yaml` forms not verified |
| Optional vs required distinguished? | pass | Property tables |
| Reasoning-layer guidance? | pass | No model role |
| Preferred pattern shown as only one? | pass | All three scopes |
| Other ways not mentioned? | pass | Grants linked |
| Evidence for "all scenarios?" | pass | Scenario map and harness |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Prefix trap and full-key rule. | None. |
| Senior content writer | ready | Table first. | None. |
| Product manager/customer enablement | ready | Concrete two-user table. | None. |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Doc mismatch | `memory-and-constraints.mdx` says the first segment "typically indicates the scope". The prefix has no effect; default is `user`. |
| Product trap | Any conversation can overwrite a project value via `REMEMBER`. |
| Product trap | Workflow `memory.project.set("x")` does not fill ABL path `project.x`; the key must be the full path. Code read only. |
| Doc gap | Project values expire after 90 days by default. |

## Publish notes

- `topics.md` not updated (instructed).
- The `#memory-and-state-management` overview anchor needs the overview section.
- `{{related}}` kept as in other drafts.

## Independent review

Second reviewer, 2026-12-30. Own probes on the same code (real `RuntimeExecutor`, in-memory fact store, scripted model): `scratchpad/review1/`.

| Finding | Severity | Fix |
| --- | --- | --- |
| `Case_Desk` example did not prove `execution_tree`: it printed `C-204` with no declaration at all, because handoff copies values. The earlier runtime evidence for this scope was a false positive | High | New 3-agent example: one child sets, another reads. With the scope: `C-204`; with a plain session variable: empty. Run with a known and an anonymous user |
| "To let another agent's model read it without declaring it" not supported by the test | Medium | Reworded |
| `MEMORY_INVALID_SCOPE` is an error under strict validation (`strict-validation.ts:19`) | Low | Added |
| Results table did not say "next conversation" | Low | Fixed |

New example: 0 errors, 1 warning (`INERT_PERSISTENT_MEMORY_DECLARATION` on `Status_Agent`), explained in the article.
