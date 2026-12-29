# Evidence: define-flow-steps-and-entry (topic 9.2)

Date: 2026-12-29. Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only).

## Sources inspected

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseFlow`, EXECUTION keys) | Step headers, `entry_point`, `steps`, arrow line, limits |
| `packages/compiler/src/platform/ir/compiler.ts` (`entry_point` default) | Entry resolution |
| `packages/compiler/src/platform/ir/validate-ir.ts` (`validateFlowGraph`) | Error and warning codes |
| `packages/compiler/src/platform/ir/flow-terminal-target.ts` | `COMPLETE` and `ESCALATE` targets |
| `packages/compiler/src/platform/ir/validate-on-input-overlap.ts` | Two conditional branches warn; examples use one |
| `apps/runtime/src/services/execution/flow-step-executor.ts` | Chaining, waiting, iteration limits, attempts |
| `apps/runtime/src/services/execution/flow-no-progress.ts` | No-progress stop |
| `abl/reference/flow.mdx`, `agent-declaration.mdx`; `abl/how-to/end-conversation-with-complete.mdx` | Context and links |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `entry_point` + `steps` list | yes | Runtime `basic`, `d1` | covered |
| List only; first item starts | yes | `no entry_point` | covered |
| Blocks only; first block starts | yes | `no entry no list` | covered |
| Arrow line `a -> b` (order only) | yes | `arrow`, `arrow then` | covered |
| Column 0 headers | yes | `col0 steps` | covered |
| Comment after header | no | `comment header` (W217, W218) | covered |
| Duplicate step name | warn | `dup` (W209) | covered |
| `entry_point` below a step block | no (silent) | `entry after step` | covered |
| Listed step with no block | silent; error if start | `listed undefined`, `first listed undefined` | covered |
| Block not in list | yes | `defined unlisted` | covered |
| Unknown entry / target / target case | error | `entry unknown`, `then unknown`, `then case` | covered |
| Unreachable step | warn | `orphan` | covered |
| Missing `REASONING` | error | `no REASONING` (E200) | covered |
| `THEN: COMPLETE` any case | yes | `lower complete` | covered |
| Step named `complete` | skipped when a transition names it; runs if it is the entry step | Review `complete step`, `complete via on_input`, `complete entry` | covered |
| Counter limit on a loop through `GATHER` (`SET` + `ON_RESULT`) | yes | Review `counter as written` | covered |
| `THEN: ESCALATE` | yes | `flow-terminal-target.ts`; review `escalate` | linked |
| No `THEN` | step stays current | `no then, not last`, `last no then`, `gather no then` | covered |
| Back edge with and without `CLEAR` | yes | `d2`, `ex2 noclear` | covered |
| Self-retry with `MAX_ATTEMPTS` | yes | `d3`, `max attempts` | covered |
| Limit on a loop through an input step | never triggers | `limit on loop never triggers` | covered (warning) |
| No-progress stop | yes | `self`, `cycle`, `silent cycle` | covered |
| `max_flow_steps_per_turn` | yes | `steps cap` (10) | covered |
| `max_flow_iterations` | yes | `iter cap` (5); default 1500 from code | covered |
| Branch constructs | yes | `validate-ir.ts` targets | out of scope (9.5-9.7) |
| Digression `GOTO` | yes | `validate-ir.ts` | linked |
| YAML-format agent files | gap | `yaml-parser.ts` not exercised | out of scope |
| Reasoning step exits (`EXIT_WHEN`, `MAX_TURNS`) | yes | reference | out of scope (9.4) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | `RuntimeExecutor` with mock extraction model | covered | Not run on a deployed project or voice channel |
| Required companion resources identified | No tools; model for `GATHER` | covered | None |
| Referenced variables have sources | `visit_day` from `GATHER` | covered | None |
| Fallback/failure/ambiguity behavior verified | Limits, no-progress, errors | covered | Error message text is the platform default; not quoted |
| Customer verification path defined | Verification section | covered | Trace event names are runtime event types; Studio labels not checked |
| Production readiness checklist included | Article | covered | None |

## Example validation

Review harness: `/private/tmp/claude-504/s/415441608223/scratchpad/review-define-flow-steps-and-entry/ex.test.ts` (parse, `validateABL`, compile, `RuntimeExecutor`, mock extraction). Logs: `run.log` to `run5.log`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Store_Visit` | full-document | parse + compile + runtime (off-topic, empty, "no", "Friday") | pass | none | kept |
| 2 `Store_Visit_Loop` | full-document | parse + compile + runtime ("Yes.", "YES", "no", empty, unclear) | pass | none | kept |
| 3 Retry steps | section-snippet | built into block 2 as the article says | pass | none | kept |
| 4 Counter steps | section-snippet | built into block 2 as the article says; third "no" reaches `give_up` | pass | none | added |
| 5 `EXECUTION` | section-snippet | added to block 1 | pass | none | kept |

Tool failure: not applicable; no example calls a tool. An empty message gets the platform reply "Please provide a message." and does not count as an attempt.

## Code and reference discrepancies

| Item | Reference says | Code does |
| ---- | -------------- | --------- |
| `flow.mdx` basic syntax uses a step named `complete` with `THEN: complete` | Step runs | Confirmed wrong: the flow ends, the step never runs (`ORPHANED_STEP`) |
| `flow.mdx` attempt limiting | A cycle through deterministic helper steps counts | Correct for helper steps (verified). Incomplete: it does not say that a cycle through a `GATHER` step never counts (verified, `limit loop`) |
| `flow.mdx` `MAX_ATTEMPTS` table: "number of times this step can execute" | Every execution | Only failed or retried attempts |
| `entry_point` below a step block; listed step with no block | Not stated | Ignored with no diagnostic that names it (possible product gap) |
| Hyphenated step name | Not stated | Parser warns `W203`, validation passes with `EMPTY_FLOW` warning, session start throws `Flow step not found` (product bug) |
| `MAX_ATTEMPTS: 1.5` | Positive integer | Accepted with no diagnostic (minor) |
| `THEN: complete` from `ON_INPUT` | Not stated | Ends the agent with an empty reply |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 4 | "Never runs" and "without a warning" claims made exact | 4 |
| Depth of conceptual explanation | 4 | None needed | 4 |
| Readability and usability | 4 | Verification steps state the day input first | 4 |
| Coverage of examples | 3 | Added verified counter limit for loops through `GATHER` | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Counter limit and checklist line added | 4 |
| Customer/partner self-service readiness | 4 | None | 4 |
| Scenario comprehensiveness | 3 | Same loop-limit gap closed | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, validator, terminal targets and attempt code checked; repository tests and `examples/` not verified |
| Synonyms and neighbor constructs searched? | pass | `THEN`, `ON_INPUT`, `ON_RESULT`, attempts, iteration limits; `GOTO: complete` in digressions not verified (mock did not match the intent) |
| All styles, shorthands, defaults, fallbacks identified? | pass | List, blocks only, arrow, column 0 run; YAML format not verified |
| Optional helpers separated from required configuration? | pass | `steps` and `entry_point` shown as optional forms |
| Reasoning guidance explained? | pass | Not a feature of step order; covered by 9.4 |
| Preferred pattern not presented as only one? | pass | Order table lists four forms |
| Another code-supported way not mentioned? | fix-needed, fixed | Counter limit with `SET` and `ON_RESULT` was missing |
| Evidence for "all scenarios"? | pass | Scenario map and run logs |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Runnable examples, runtime stops stated | None after the loop-limit fix |
| Senior content writer | ready | Answer first, short tables | None |
| Product manager/customer enablement | ready | Checklist and mistake table | Before publication, add the Flow control section to the overview page |

## Open items

- The Back badge anchor `#flow-control-and-deterministic-conversation-design` does not exist in `snippets/abl-how-to-overview.mdx`. Add the section at publication.
- Not verified: deployed project, voice channel, real extraction model, Studio labels, YAML-format agents, the 1,500 default (read from code, tested with 4).
