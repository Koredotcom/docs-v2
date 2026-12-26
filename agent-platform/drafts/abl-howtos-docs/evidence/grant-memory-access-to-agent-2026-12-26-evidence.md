# Evidence: grant-memory-access-to-agent (2026-12-26)

**Decision:** approved and published 2026-12-26. Limit: scripted model only.

**Decision:** Update needed. The published concept is wrong: a grant does not isolate values.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/grant-memory-access-to-agent-2026-12-26-draft.md`. Repo tests were not run.

## Source files inspected

- `packages/core/src/parser/agent-based-parser.ts` (memory_grants, E322, persistent `DEFAULT_VALUE`).
- `packages/compiler/src/platform/ir/validate-coordination-config.ts`, `compiler.ts` (~4688-4720).
- `apps/runtime/src/services/execution/routing-executor.ts` (~3875, ~4026-4165, ~14415, ~15690, ~23475).
- `apps/runtime/src/services/execution/memory-scope-runtime.ts`, `memory-model-context.ts`, `session-assignment-executor.ts` (~661, ~1150), `prompt-builder.ts` (~4580-4700, ~6265).
- `apps/runtime/src/__tests__/execution/cross-agent-memory-policy.test.ts` (listed, not run).
- `packages/core/src/parser/yaml-parser.ts` (~2089, ~2232; YAML `memory_grants`, code only).

## Example runs

`RuntimeExecutor` from current source, scripted model, no fact store, no deployed project. Compiler runtime packages from dist dated 2026-12-20; diagnostics used current compiler source. Tests: `h/grant-memory-access-to-agent/{a..g}.test.ts`.

| Case | Result |
| --- | --- |
| Minimal example, 3 turns | pass: question, "I will send the March statement.", then conversation completed |
| Target reply prompt, with / without grant | "Granted Memory" present / absent |
| Extraction call of target | value absent: verify the reply call |
| Target templates without grant (handoff and delegate) | **caller values readable** (`workflow.customer_id`, session `region`, unpassed `tier`) |
| Target flow condition without grant | **true** on caller value |
| Target declares execution-tree path, no grant | value in model prompt |
| `user.preferred_language` without grant | value in "Current Context" |
| `readwrite` flow `SET granted_memory.*` | shared value updated; bare name stale in same step; new on next turn |
| `readwrite` with no initial value | write persists |
| `readwrite` model context tool | offers `granted_memory.workflow.customer_id`; write persists |
| `read` grant write | ignored, no error, no refusal event seen |
| `SET workflow.customer_id` under read grant | target copy changes, shared value unchanged |
| Missing value | nothing attached; blank (handoff) or raw placeholder (delegate without grant) |
| `DEFAULT_VALUE` with no stored value | attached |
| `execution_tree.` prefix path | read only as `granted_memory.execution_tree.<path>` |
| Target declares path, `SET` with no grant or `read` grant | **shared value overwritten** |
| `- path` omitted, inline list, mixed list | grants dropped, no message |
| `RETURN: true` with `intent.category` `WHEN` | next message repeats the handoff |
| Full path with quoted `WHEN`: verify, other question, statement | pass: `cust-2077` in `Statement_Agent` prompt |
| Profile variation | both values in "Granted Memory" |
| Delegate variation with reasoning `Eligibility_Checker` | ID in delegate prompt |
| Follow-up after `RETURN: false` | "This conversation has been completed." |

## Scenario and variant map (diff from 2026-11-08)

| Scenario or variant | Supported? | Evidence | Article coverage | Change |
| --- | --- | --- | --- | --- |
| Handoff `CONTEXT.memory_grants` | yes | run | covered | none |
| Delegate `MEMORY_GRANTS` | yes | run | covered | now run |
| `access` default `read` | yes | run | covered | none |
| Session grant | yes | run | covered | now run |
| User / project grant | yes | run with in-session value; stored value code only | covered | none |
| Execution-tree `readwrite` (flow, model) | yes | run | covered | model path new |
| `execution_tree.` prefix | yes | run, compile | covered as discouraged | namespace and undeclared acceptance new |
| Grant as isolation | **no** | run | covered | **was claimed** |
| Target-declared path overwrite without `readwrite` | yes | run | covered | found in review |
| List item without `- path:`, inline list | silently dropped | run | covered | found in review |
| `RETURN: true` route `WHEN` form | intent form repeats | run | covered | found in review |
| YAML-format `memory_grants` | yes | code | scoped out in article | found in review |
| Undeclared / empty path, bad readwrite | error | compile | covered | none |
| `grant_memory` in `CONTEXT` | E322 | compile | covered | none |
| `memory_grants` outside `CONTEXT` | silently ignored | compile | covered | "silent" new |
| `access: write` | silently `read` | compile | covered | new |
| `MEMORY_GRANTS` uppercase in handoff `CONTEXT` | warned, ignored | compile | out of scope: warning is self-explaining | new |
| Declared default | `DEFAULT_VALUE` | run | covered | keyword named |
| Target `MODEL_VISIBLE: false` hides grant from prompt | yes | code | out of scope: advanced | new |
| Remote (A2A) target grants | yes | code (`routing-executor.ts` ~14766) | scoped out in article | stated |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model; no stored user/project value |
| Companion resources identified | Both agents given; snippets marked | covered | none |
| Variables have sources | `ON_START` stand-in, marked | covered | none |
| Failure behavior verified | Missing value, read-only write, silent mistakes | covered | none |
| Customer verification path | Verification section | covered | Studio trace view not checked |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 Account_Hub | full-document | parse + compile + run | pass | none | unchanged |
| Block 2 Statement_Agent | full-document | parse + compile + run | pass | none | unchanged |
| Block 3 profile route | section-snippet | wrapper compile + run | pass | none | rewritten with `INTENTS`, `MEMORY`, `ON_START` |
| Block 4 Profile_Agent | full-document | parse + compile + run | pass | none | new |
| Block 5 Verify_Agent | full-document | parse + compile + run | pass | none | unchanged |
| Block 6 grant list | illustrative-fragment | used in Block 5 runs | pass | n/a | unchanged |
| Block 7 verify and statement routes | section-snippet | wrapper compile + run | pass | none | new |
| Block 8 delegate grant | section-snippet | wrapper compile + run | pass | none | rewritten |
| Block 9 Eligibility_Checker | full-document | parse + compile + run | pass | none | new |
| "Granted Memory" text block | output sample | run | pass | not ABL | new |

## Quality scorecard

Initial: independent AI reviewer, first draft (FAIL). Final: independent rescore of the fixed draft (PASS).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 2 | Write-control claim and step 2 corrected | 4 |
| Depth of conceptual explanation | 4 | Concept table covers declared-path writes | 4 |
| Readability and usability | 4 | Removed "In tests" | 4 |
| Coverage of examples | 3 | Full readwrite path; complete variations | 4 |
| Search and discovery quality | 4 | New troubleshooting row | 4 |
| Completeness of workflow and failure modes | 2 | Repeat handoff, overwrite, dropped grants | 4 |
| Customer/partner self-service readiness | 3 | Runnable readwrite check | 4 |
| Scenario comprehensiveness | 3 | List forms; YAML and A2A scoped | 4 |
| Article completeness | 4 | Added "Why it happens" column | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

All reviewer findings (1-6 and the four red-team exposures) were reproduced or confirmed in code. None rejected.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| 1. Parser, types, compiler, runtime, tests, examples inspected? | pass, with limits | Parser, compiler validator and runtime read and run. AST types, repo tests and repo examples not reread or run this cycle. |
| 2. Synonyms and neighboring constructs searched? | pass | `memory_grants`, `memoryGrants`, `granted_memory`, `grant_memory`, `PASS`, execution-tree writes. Found: declared-path overwrite; A2A forwarding. |
| 3. Every style, shorthand, alias, default, fallback? | pass | Found: items without `- path:` and inline lists dropped; `access: write` becomes `read`; `grant_memory` E322; `DEFAULT_VALUE` fallback; `execution_tree.` prefix; YAML form (code only). |
| 4. Optional separated from required? | pass | `access` optional; `- path:` and `CONTEXT` required; `DEFAULT_VALUE` optional. |
| 5. Free-form reasoning guidance explained? | pass | Quoted `WHEN` needed with `RETURN: true`; reasoning targets write through the context tool. |
| 6. Preferred pattern not presented as the only one? | pass | `PASS`, direct declared-path access and `SET` fields on delegate (linked) exist; first two stated. |
| 7. Another supported way omitted? | pass | Declaring the same execution-tree path shares it without a grant (now stated). YAML and A2A scoped out. |
| 8. Proof for "all scenarios"? | pass, with limits | Variant map and run table. Not run: real model, stored user/project values, PII, YAML, A2A, Studio trace. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | All findings fixed; changed examples run | None |
| Senior content writer | ready | Fixed draft reads cleanly | Optional: move the scope note out of "How it works" step 2 |
| Product manager/customer enablement | ready | Buildable as written | Optional: say "declares the same path as writable" |
