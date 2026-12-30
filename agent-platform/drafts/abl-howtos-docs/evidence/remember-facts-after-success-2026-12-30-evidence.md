# Evidence: remember-facts-after-success (10.5)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

## Sources

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseMemory` 8307, `parseRememberTrigger` 8790) | Syntax |
| `apps/runtime/src/services/execution/memory-executor.ts` | Condition and value rules |
| `apps/runtime/src/services/execution/memory-integration.ts` 836-1297 | Store, dedup, retries, traces |
| `apps/runtime/src/services/execution/flow-step-executor.ts` 10786, 32884, 33705-33900 | When triggers run |
| `packages/compiler/src/platform/ir/validate-ir.ts` 1853-1885, 2084 | Diagnostics |
| `services/session/runtime-session-identity.ts`, `execution-owners.ts` | Who has a user store |
| `abl/reference/memory-and-constraints.mdx` | Cross-check |

Harness: scratchpad `batch2/` (vitest, real `RuntimeExecutor`, in-memory FactStore, mock model and tools). Workspace packages load from `src`, not `dist`: `dist` is older than the branch head or missing. Example check: `v.probe.test.ts`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Condition on `CALL ... AS` result | yes | p2 `resultStatus`, `resultIsSet`; v | covered |
| Condition on `last_<tool>_result` (reasoning) | yes | p5 reasoning | covered |
| Model-set session flag (`__set_context__`) | yes | p5 reasoning | scoped out: model-set flag is not proof of success |
| Flag from step `SET`, `ON_RESULT` set, `ON_INPUT` set | yes | p2, p5 | covered |
| Flag from `ON_SUCCESS` set | no, trigger not evaluated | p2 `onSuccessSet` | covered as warning |
| Gather and `ON_START` values | yes | p2 | gather covered; `ON_START` out of scope (not a success signal) |
| `IS SET`, `IS NOT SET`, comparison, truthy | yes | code `evaluateSimpleCondition`; p2, p5 | covered |
| `AND` | no, never fires, warnings only about variables | p2 `andCond`, p3 | covered |
| Inline and block `STORE`; object value; unset fields skipped | yes | p5, v | covered |
| `append`, `unique`, `maxSize` | yes | p5 | covered |
| `operation: set` | yes (parser) | parser | out of scope: same as overwrite |
| `TTL` | yes | p5 expiry set | linked to 10.8 |
| Unchanged value skipped | yes | p5 `memory_dedup_skipped` | covered; TTL effect inferred, not timed |
| User, project scope; no user ID | yes | p5 anon | covered |
| `execution_tree` target | yes | code | out of scope: 10.3 |
| Undeclared target | error | p3 `UNDECL` | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | probes p1, p2, p5, v | covered | Mocks only |
| Required companion resources identified | `book_trip` tool, caller identity | covered | Tool binding not tested |
| Referenced variables have sources | `destination` gathered, `booking` from `AS` | covered | none |
| Fallback/failure behavior verified | declined run keeps old facts; retries from code | covered | Store failure not run |
| Customer verification path defined | Verify section | covered | Trace names not checked in Studio |
| Production readiness checklist included | Verify and troubleshooting | covered | Folded into Verify |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (trigger) | section-snippet | parse + compile in `AGENT` harness | pass | `UNDEFINED_CONDITION_VAR`, `MISSING_VARIABLE_PRODUCER_WARNING` (harness has no tool) | kept |
| Block 2 (`Trip_Booker`) | full-document | parse + compile + run confirmed, then declined | pass | `MISSING_PARAM_DESCRIPTION` | kept |

Text blocks (model prompt output) are not ABL.

## Quality scorecard

Scored by an independent AI agent on the current text, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Trigger, condition and store rules match the probes. Store retry is code only. |
| Depth of conceptual explanation | 4 | Says there is no success event, then how the trigger works. |
| Readability and usability | 4 | Condition and store tables scan well. |
| Coverage of examples | 4 | Confirmed and declined outcomes; object and append forms. |
| Search and discovery quality | 4 | Exact error text and symptoms listed. |
| Completeness of workflow and failure modes | 4 | Silent failures, repeat triggers and stale values covered. |
| Customer/partner self-service readiness | 4 | The reader must add `book_trip`; the article says so. |
| Scenario comprehensiveness | 4 | Scenario map rows covered or scoped out. `.agent.yaml` not tested. |
| Article completeness | 4 | No separate checklist; "Verify" covers identity, failure and trace tests. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, compiler, validators, executor, prompt builder; two existing tests. `examples/` and type files not reviewed |
| Synonyms and neighbor constructs searched? | pass | `remember`, `recall`, events, prompt sections, grants. Omnichannel recall is a separate project setting, out of scope |
| Every authoring style, alias, default identified? | fix-needed for `.agent.yaml` only | YAML-format agents not tested; stated here as a gap |
| Optional vs required distinguished? | pass | Optional properties marked |
| Reasoning-layer guidance explained? | pass | Prompt and `prompt_llm` behavior |
| Preferred pattern presented as only one? | pass | Tables list alternatives |
| Other code-supported ways not mentioned? | pass | See out-of-scope rows |
| Evidence for "all scenarios?" | pass | Map above and probes |

**Coverage verdict:** pass for ABL-format agents; YAML format not verified

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Silent failures stated. | None. |
| Senior content writer | ready | Answer first. | None. |
| Product manager/customer enablement | ready | Declined-run check. | None. |

## Not verified

- Live project, Studio trace view, voice, real channels, and MongoDB FactStore.
- `.agent.yaml` authoring form.
- Caller identity behavior is from `services/session/execution-owners.ts`; no real channel run.
- Store write failure and retry (code only).
- TTL not restarting on a skipped write (follows from dedup code; no timed test).

## Discrepancies and product bugs

| Item | Detail |
| ---- | ------ |
| `ON_SUCCESS` `SET` skips REMEMBER (likely bug) | `apps/runtime/src/services/execution/flow-step-executor.ts` 33822 uses `applyCallResultSetAssignments` with no `evaluateRememberAfterStateChange`; the call-time evaluation (32884) runs before it. `ON_RESULT`, step, and `ON_INPUT` `SET` paths do evaluate. |
| `AND`/`OR` in `WHEN` silently never fire (likely bug) | `apps/runtime/src/services/execution/memory-executor.ts` 193-224. No compile diagnostic. Reference doc states they are unsupported. |
| Reference: "Evaluated after each turn" | Triggers run after state changes, not every turn (`memory-integration.ts` 836 callers). |
| Reference: `operation` values | Parser also accepts `set` (`packages/core/src/parser/agent-based-parser.ts` 8818). |
| `append` without `unique` | Re-adds on later evaluations while the condition holds (p2 `bare`). |

## Independent review

Date 2026-12-30. Code at `6bd99450cb5`. Own probes: scratchpad `review2/` (real `RuntimeExecutor`, in-memory FactStore, mock model).

| Finding | Severity | Fix |
| ------- | -------- | --- |
| Draft and this file said `AND`/`OR` never fire. Wrong for `!=`: `status != "declined" AND ...` saved a declined result (r1). The product bug is worse than reported. | High | Condition text and troubleshooting corrected. |
| `!=` passes when the field is missing (r1). | Medium | Added; prefer `==`. |
| A save does not update the session value: `{{user.d}}` kept `Old` after the store held `C` (r1). `inject_context` on `tool:<name>:after` reloads it (r2). Likely product bug. | High | New section and troubleshooting row. |
| `maxSize` direction not stated; it keeps the newest (r1). | Low | Added. |
| Confirmed: `ON_SUCCESS` `SET` saves nothing; step `SET`, reasoning `last_<tool>_result`, anonymous project write (r2). | None | No change. |
