# Evidence: use-persistent-memory (10.2)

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
| `tool-memory-bridge.ts`, `code-tool-memory-flag.ts`, `routes/internal-memory.ts` | Other write paths |

Tests read: `apps/runtime/src/__tests__/memory-activation.test.ts`, helper `authored-language-runtime-harness.ts`. `examples/` not inspected.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch1` (vitest, real `RuntimeExecutor`, in-memory fact store, scripted model and extraction). Session files, not kept in the repo.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Declare bare, `PATH:`, `READS:`, `WRITES:` | yes | parser; compile | covered |
| `ACCESS` read/write/readwrite | yes | runtime (write not loaded); compile (REMEMBER on read) | covered |
| `DEFAULT_VALUE` | yes | runtime, not saved | covered |
| Automatic load at start and activation | yes | runtime; `loadPersistentDefaults` | covered |
| Save by `REMEMBER` | yes | runtime, 3 conversations | covered, detail in 10.5 |
| Save by `SET` | no | runtime: store empty | covered |
| Save by model | no | runtime: store empty | covered by the ways-to-save list |
| Workflow `memory.user.set` | yes | `internal-memory.ts` (needs end user) | covered, not run |
| Code Tool memory | yes, off by default | `code-tool-memory-flag.ts` | covered, not run |
| Gather `preferences` auto-detection writing `preferences.*` | yes | `detectAndStorePreferences` | scoped out: separate feature |
| Anonymous user | no user store | runtime; `rewireRuntimeSessionFactStores` | covered |
| Legacy bare key `nick` read as `user.nick` | yes | runtime | out of scope: compatibility path |
| `RECALL`, TTL, sensitive | yes | other topics | linked |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | In-memory store, not MongoDB |
| Companion resources | identified user | covered | none |
| Variables have sources | `seat`, `last_seat`, `user.preferred_seat` | covered | none |
| Failure behavior | anonymous, invalid target, read-only | covered | Store outage not tested |
| Verification path | test table, trace names | covered | Studio trace view not checked |
| Production checklist | Before production | covered | none |

## Example validation

Command: `run.sh src/v.test.ts` (`parseAgentBasedABL` + `compileToResolvedAgent`). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Seat_Booking` | full-document | parse, compile, run 5 sessions (2 users, anonymous) | pass | none | kept |
| Declare-a-path | section-snippet | wrap, compile | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` x2 (no consumer in wrapper) | expected |

Not run: live project, MongoDB store, expiry, workflow and Code Tool writes, Studio test chat identity (code read: `websocket/studio-debug-scope.ts`).

## Quality scorecard

Scored by an independent AI agent on the current text, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | `SET` does not save and 90-day default match code. Workflow and Code Tool writes read in code, not run. |
| Depth of conceptual explanation | 4 | Lifecycle table and identity rule explain when values save and load. |
| Readability and usability | 4 | Answer and main trap first. |
| Coverage of examples | 4 | Three-conversation example with expected output; declaration variants shown. |
| Search and discovery quality | 4 | Error codes and symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Anonymous, read-only, undeclared target and removal covered. |
| Customer/partner self-service readiness | 4 | Test path is clear for a signed-in user. |
| Scenario comprehensiveness | 4 | Scenario map rows covered, linked or scoped out. |
| Article completeness | 4 | Has example, verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | See sources. `examples/` not inspected |
| Synonyms and neighbors searched? | pass | `factStore.set`, `REMEMBER`, `memory.user` |
| Every authoring style and default? | pass | `.agent.yaml` forms not verified |
| Optional vs required distinguished? | pass | Property tables |
| Reasoning-layer guidance? | pass | No model save path |
| Preferred pattern shown as only one? | pass | Three write ways listed |
| Other ways not mentioned? | pass | Scopes, TTL, recall linked |
| Evidence for "all scenarios?" | pass | Scenario map and harness |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Identity rule and default lifetime stated. | None. |
| Senior content writer | ready | Scannable. | None. |
| Product manager/customer enablement | ready | Two-user and anonymous tests. | None. |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Likely product trap | `SET user.x` succeeds in session but never persists, with no warning. |
| Likely product trap | Anonymous users: REMEMBER is skipped; only trace `memory_unavailable`. |
| Doc gap | Reference omits the 90-day default TTL (`mongodb-fact-store.ts:77,350`). |
| Compiler | `INERT_PERSISTENT_MEMORY_DECLARATION` fires for `ACCESS: read` paths that do load at start (`validate-ir.ts` near line 1919). |

## Publish notes

- `topics.md` not updated (instructed).
- The `#memory-and-state-management` overview anchor needs the overview section.
- `{{related}}` kept as in other drafts.

## Independent review

Second reviewer, 2026-12-30. Own probes on the same code (real `RuntimeExecutor`, in-memory fact store, scripted model): `scratchpad/review1/`.

| Finding | Severity | Fix |
| --- | --- | --- |
| "90 days after the last save": an unchanged value is not rewritten (`memory_dedup_skipped`); conflicts with 10.8 | Medium | "after it last changed" |
| No way given to delete a stored value; workflow `memory.user.delete` exists (`internal-memory.ts` delete route) | Low | Added. Code read only |

Open: the workflow end-user ID comes from the agent session projection (`agent-session-resolver.ts:55-100`) and may differ from the memory owner on some channels. Workflow write and delete not run.
