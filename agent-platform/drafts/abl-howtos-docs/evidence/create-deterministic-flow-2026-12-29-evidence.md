# Evidence: create-deterministic-flow (topic 9.1), 2026-12-29

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2`, HEAD `6bd99450cb5`.

## Sources inspected

| Source | Used for |
| ------ | -------- |
| `packages/core/src/parser` and `packages/compiler/src/platform/ir/{compiler,validate-ir}.ts` (executed) | Parse, compile, `E200`, `DANGLING_STEP_REF`, `ORPHANED_STEP`, `SCRIPTED_ON_INPUT_FIRST_MATCH`, tool warnings |
| `apps/runtime/src/services/runtime-executor.ts`, `execution/flow-step-executor.ts` (executed) | Step transitions, gather, ON_INPUT, CLEAR, CALL, ON_RESULT, ON_FAIL, completion, `_extract_entities_v2`, `dsl_collect` |
| `abl/reference/flow.mdx` | Context and anchors |
| Sibling how-tos: choose-reasoning-agent-or-flow, combine-reasoning-and-flow-steps, collect-with-flow-gather | Overlap control |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| All steps `REASONING: false` | yes | Parse, compile, runtime | covered |
| Mixed `REASONING: true` | yes | Compiler; not run here | out of scope: linked sibling (topic 9.4) |
| Reasoning agent, no FLOW | yes | Not run here | out of scope: linked sibling |
| Entry point and step layout forms | yes | Not checked | out of scope (topic 9.2) |
| `GATHER` then `THEN` | yes | Runtime: waits, advances, skips filled step | covered |
| Several values in one message | yes | Runtime | covered |
| Invalid enum value | yes | Runtime: rejected, asked again | covered |
| `ON_INPUT` with `CLEAR`, `ELSE` | yes | Runtime | covered |
| `ON_INPUT` without `ELSE` | yes | Runtime: step prompt repeats | out of scope: checklist requires `ELSE` |
| `==` match | yes | Runtime: ignores case and outer spaces; "Yes." and "yes please" fail | covered |
| `MAX_ATTEMPTS` + `ON_EXHAUSTED` on a confirm step | yes | Runtime: third other reply goes to target; `no` exit resets count | covered |
| `MAX_ATTEMPTS` on a gather step | yes | Runtime: a partial answer counts | covered: note and link |
| `CALL` + `ON_RESULT` + `ON_FAIL` | yes | Runtime: success, refused, throw, `success: false`, error object, no executor | covered |
| `booked` missing or a string | yes | Runtime: routes to `not_booked` | covered: troubleshooting |
| Step without `THEN` or branches | yes | Runtime: repeats; compiles | covered |
| Message after `COMPLETE` | yes | Runtime | covered |
| SET, TRANSFORM, PARALLEL, digressions | yes | Not run here | out of scope or linked (topics 9.5-9.10) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Runtime runs, mock model and tool | covered | No live project or channel |
| Required companion resources identified | Model for extraction; `book_callback` project tool | covered | HTTP tool setup not verified |
| Referenced variables have sources | `caller_name`, `call_window` from GATHER; `booking` from `AS` | covered | None |
| Fallback/failure/ambiguity behavior verified | `ELSE`, `give_up`, `not_booked`, `ON_FAIL` | covered | Gather step has no limit (stated). Tool timeout not run |
| Customer verification path defined | Verification section | covered | Trace not viewed; `dsl_collect` confirmed in code only |
| Production readiness checklist included | Article | covered | None |

## Example validation

Method: parse + `validateABL` (`val.ts`), then `RuntimeExecutor` bundled from source (`run.ts`) with a mock extraction model and mock tool. Harness: `/private/tmp/claude-504/s/415441608223/scratchpad/review-create-deterministic-flow/`. Rerun after edits.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 | full-document | parse, compile, runtime: yes, no, other ×3, "Yes.", evening, off-topic, empty, both values, post-complete, no model | pass | `SCRIPTED_ON_INPUT_FIRST_MATCH` | Explained in article |
| Block 2 | section-snippet | Applied to block 1 per the listed edits; runtime: booked, refused, throw, `success: false`, empty, error object, string `"true"`, no executor, exhaustion | pass | `SCRIPTED_ON_INPUT_FIRST_MATCH` | Kept |

Negative checks: missing `REASONING` gives `E200`; unknown target gives `DANGLING_STEP_REF`; a missing `THEN` on `greet` gives `ORPHANED_STEP`; a missing `THEN` on the last step gives no warning; without `confirm: never` the compiler warns `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION`.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 4 | Added `success: false` and non-boolean `booked` behavior | 5 |
| Depth of conceptual explanation | 4 | Explained attempt counting | 4 |
| Readability and usability | 4 | None needed beyond short bullets | 4 |
| Coverage of examples | 3 | `confirm` looped forever on "cancel" or "stop"; added limit and `give_up` | 4 |
| Search and discovery quality | 4 | Added `not_booked` symptom | 4 |
| Completeness of workflow and failure modes | 3 | Added exit path, gather-limit note, verification step | 4 |
| Customer/partner self-service readiness | 4 | Example now follows its own checklist | 4 |
| Scenario comprehensiveness | 3 | Added missing variants to article and map | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, type, compiler, runtime, tests, examples? | pass | Parser, compiler, validator, and runtime executed. Type files not reviewed. Tests and examples located, not reviewed |
| Searched synonyms and neighboring constructs? | pass | `MAX_ATTEMPTS`, `ON_EXHAUSTED`, `ON_FAIL`, `ON_RESULT`, sibling how-tos, flow reference |
| Identified authoring styles, shorthand, aliases, defaults? | pass | Scoped to topics 9.2-9.10; not verified here |
| Separated optional sections from required configuration? | pass | `TOOLS` and the action are an added variant; `GOAL` not tested as optional |
| Explained reasoning-layer use of free-form guidance? | pass | Model only reads gathered values; `REASONING: true` linked |
| Avoided presenting one pattern as the only one? | pass | "When to use FLOW" table |
| Other code-supported way not mentioned? | pass | `ON_RESULT` without `CALL` and digressions are linked |
| Evidence if asked about all scenarios? | pass | Variant map and the runtime cases above |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the reviewing agent from the article body.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Runnable example; refused and failed calls differ | Unbounded confirm loop (fixed). Live test remains |
| Senior content writer | ready | Answer first; tables; short sentences | None |
| Product manager/customer enablement | ready | Clear choice table and checklist | None |

## Known gaps

- Not run on a live Studio project, channel, or real model. Extraction quality and voice punctuation are not verified.
- HTTP tool setup in Studio and tool timeout are not verified.
- The harness joins streamed chunks. How a channel separates two messages in one turn is not verified.
- The Back badge anchor needs a "Flow control and deterministic conversation design" section in `snippets/abl-how-to-overview.mdx`. It does not exist yet; add it at publish.
- Reference bug: `abl/reference/flow.mdx` describes `MAX_ATTEMPTS` as "times this step can execute". Its own list says it counts failed attempts.
