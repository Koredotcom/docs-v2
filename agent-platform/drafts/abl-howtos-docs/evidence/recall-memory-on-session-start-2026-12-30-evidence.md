# Evidence: recall-memory-on-session-start (10.6)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

## Sources

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` 8698-8785, 8875-8930 | `recall` syntax, legacy events |
| `packages/compiler/src/platform/ir/recall-validation.ts`, `validate-ir.ts` 1888-2130, `constants.ts` 613 | Event and path checks |
| `apps/runtime/src/services/execution/memory-executor.ts` 93-175 | Actions |
| `apps/runtime/src/services/execution/memory-integration.ts` 439-530, 570-800, 1310-1510 | Start-up load, event recall |
| `apps/runtime/src/services/execution/event-detector.ts`, `event-matching.ts`, `routing-executor.ts` 16360, 16978 | Events fired |
| `abl/reference/memory-and-constraints.mdx` | Cross-check |

Harness: scratchpad `batch2/` (vitest, real `RuntimeExecutor`, in-memory FactStore, mock model and tools). Workspace packages load from `src`, not `dist`: `dist` is older than the branch head or missing. Example check: `v.probe.test.ts`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Declared user/project path loads without rule; `DEFAULT_VALUE` | yes | p3, v | covered |
| `ACCESS: write` not loaded | yes | code 752 | covered |
| `inject_context`; undeclared or write path errors | yes | p3 | covered |
| `load_memory` with domain, undeclared facts | yes | p3, p5 | covered |
| `load_memory` without domain | yes | code | covered |
| `prompt_llm` | yes | p3, p4 | covered |
| Action inferred from `PATHS`, `DOMAIN`, `INSTRUCTION` | yes | parser 8722-8757 | out of scope: examples write `ACTION` |
| Unknown action, `PATHS` as list | no effect, no diagnostic | p3 `C` | covered |
| Legacy event names | parse error, rule dropped | p6 | covered |
| `session:start`, `agent:*:before` on target | yes | p4, p5 | covered |
| `agent:*:after` on caller | yes | p5 | covered |
| `tool:*:after`, `tool:<name>:after` | yes | p4 | covered |
| `entity:<field>:extracted` | yes | p5 | covered |
| `step:enter`, `step:exit`, `session:end` | compile, never run | p5; no caller in runtime | covered |
| Later `prompt_llm` replaces earlier | yes | p4 (`START-RULE` to `AFTER-RULE`) | covered |
| Target does not run its `session:start` rules; paths load | yes | p4 handoff | covered |
| Delegate and fan-out events | yes (code) | `routing-executor.ts` 21679, 27976 | table says handoff or delegate; delegate not run |
| Omnichannel cross-channel recall | separate feature | project setting | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | probes p3-p6, v | covered | Mocks only |
| Required companion resources identified | a writer for the paths; caller identity | covered | none |
| Referenced variables have sources | stored facts, `DEFAULT_VALUE` | covered | none |
| Fallback/failure behavior verified | new caller, no user ID, bad rules | covered | Store outage not run |
| Customer verification path defined | Verify section | covered | Trace names not checked in Studio |
| Production readiness checklist included | Verify and troubleshooting | covered | Folded into Verify |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (declare path) | section-snippet | parse + compile | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` | kept |
| Block 2 (`Travel_Desk`) | full-document | parse + compile + run new and returning caller | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` (writer is elsewhere; stated in article) | kept |
| Block 3 (actions) | section-snippet | parse + compile with `book_trip` harness | pass | `MISSING_PARAM_DESCRIPTION` (harness) | kept |
| Block 4 (`agent:*:before`) | section-snippet | parse + compile; behavior p4 | pass | none | kept |

Text blocks (model prompt output) are not ABL.

## Quality scorecard

Scored by an independent AI agent on the current text, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Load, actions and events match the probes. Delegate and fan-out events not run. |
| Depth of conceptual explanation | 4 | Says loading needs no rule, then when to add one. |
| Readability and usability | 4 | Action and event tables. |
| Coverage of examples | 4 | Returning and new caller greeting; action and handoff snippets. The writer agent is a stated assumption. |
| Search and discovery quality | 4 | Event and action names are searchable. |
| Completeness of workflow and failure modes | 4 | Anonymous caller, silent bad rules and dead events covered. |
| Customer/partner self-service readiness | 4 | Test steps are followable with a `remember` writer. |
| Scenario comprehensiveness | 4 | Scenario map rows covered or scoped out. |
| Article completeness | 4 | No separate checklist; "Verify" covers both callers and the trace. |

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
| Senior platform architect | ready | Never-firing events flagged. | None. |
| Senior content writer | ready | Answer first. | None. |
| Product manager/customer enablement | ready | Clear verification. | None. |

## Not verified

- Live project, Studio trace view, voice, real channels, and MongoDB FactStore.
- `.agent.yaml` authoring form.
- Caller identity behavior is from `services/session/execution-owners.ts`; no real channel run.
- Delegate and fan-out recall events.

## Discrepancies and product bugs

| Item | Detail |
| ---- | ------ |
| Events that never fire (likely bug) | `step:enter/exit` and `session:end` pass `LIFECYCLE_PATTERNS` (`constants.ts` 613-621) but no runtime path calls them; `detectStepEvents` (`apps/runtime/src/services/execution/event-detector.ts` 40) has no caller. Reference lists them as firing. |
| Later `prompt_llm` replaces earlier (likely bug) | `apps/runtime/src/services/execution/memory-executor.ts` 155-161 builds a new `_recallPrompts` per event; assignment overwrites. |
| Silent bad rules (likely bug) | Unknown `ACTION` or multi-line `PATHS` yields no action and no diagnostic (`packages/core/src/parser/agent-based-parser.ts` 8722-8757). |
| Reference: `INSTRUCTION` required | Not required by parser or runtime. |
| Reference: `prompt_llm` is the default action | With no `ACTION` or properties the rule does nothing (`memory-executor.ts` 107-112). |
| Reference: `inject_context` loads "into the session context" | True; values do not enter the prompt (see 10.7). |

## Independent review

Date 2026-12-30. Code at `6bd99450cb5`. Own probes: scratchpad `review2/` (real `RuntimeExecutor`, in-memory FactStore, mock model).

| Finding | Severity | Fix |
| ------- | -------- | --- |
| `load_memory` reads at most 100 facts, newest update first (`mongodb-fact-store.ts` 486-491; code only). | Medium | Added. |
| `INSTRUCTION: \|` sends the single character `\|`, no error (r1). Likely product bug. | Medium | Added. |
| "A value does not reach the model by itself" is false for a handoff target (r4). | Medium | Scoped to the loading agent. |
| Confirmed: unknown `ACTION`, list-style `PATHS`, legacy event error, undeclared path error, entity and tool events, `agent:*:before` on target. | None | No change. |
