# Evidence: resume-after-flow-digression (topic 9.9), 2026-12-29

Code: `artimus-bitbucket-src/abl-platform`, branch `hotfix_Artemis_1.11.2`.

## Sources

| Source | What it shows |
| ------ | ------------- |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (`executeDigressionActionsInAgentView`, `resume`) | `RESUME` returns `continue` with `consumeMessage`; the step loop runs the step with an empty message. |
| Same file (`handleDeferredGatherInterruptWithoutExtraction`, `handleDeferredGatherResumeInterruptWithPrompt`) | Digressions during `GATHER`; re-prompt of missing fields. |
| Same file (`shouldQueueGatherLockedDigression`) | Queued `GOTO` and returning `DELEGATE`. |
| `packages/compiler/src/platform/ir/validate-ir.ts` | Digression rules. |
| `agent-platform/abl/how-to/handle-flow-digressions.mdx`, `agent-platform/abl/reference/flow.mdx` | Context only. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `RESUME` on `GATHER` step | yes | Runtime: missing field prompts, step `RESPOND` not sent, 5 digressions with `MAX_ATTEMPTS: 3` did not exhaust | covered |
| `RESUME` on `ON_INPUT` step with `ELSE` | yes | Runtime: `dsl_on_input` with empty input, `ELSE`, `flow_step_attempts_exhausted` | covered |
| `RESUME` on `ON_INPUT` step without `ELSE` | yes | Runtime | covered |
| No ending | yes | Runtime | covered |
| `CLEAR` before `RESUME` | yes | Runtime: cleared field asked later, not in the same prompt | covered in "Kept" table only |
| `GOTO` earlier step | yes | Runtime: `CALL` and `RESPOND` run again | covered |
| `ELSE` with `THEN` to another step, then `RESUME` | yes | Review run: flow left the step | added |
| `ELSE` with no `RESPOND` | yes | Review run: digression reply streamed, absent from final reply; attempts counted | added to Troubleshooting |
| Answer and side question at `ON_INPUT` | yes | Review run: only the digression ran | added |
| Tool failure in digression `CALL` | yes | Review run, throw and `success: false`: empty value, no error text | added to checklist |
| `GOTO` current step | yes | Runtime: reply streamed, not in final reply | covered |
| Answer plus digression | yes | Runtime with mock extraction; sibling | linked |
| `SET` then resume | yes | Code | covered in "Kept" table; not run |
| `DELEGATE` then `RESUME` | yes | Code | out of scope: sibling covers |
| `HANDOFF` | yes | Sibling | linked |
| Returning `HANDOFF` exception on `GATHER` | documented | `flow.mdx` | out of scope: not verified |
| Reasoning steps | not tested | None | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | `rt.test.ts` | covered | No live model, classifier, or voice channel. |
| Required companion resources identified | `get_delivery_fee` | covered | Customer provides the tool. |
| Referenced variables have sources | `order_id`, `new_day` GATHER; `fee_text` tool | covered | None. |
| Fallback/failure/ambiguity behavior verified | `ELSE`, exhaustion | covered | Review run: tool failure gives an empty value. |
| Customer verification path defined | Verification section | covered | None. |
| Production readiness checklist included | Article | covered | None. |

## Example validation

Harness: `/private/tmp/claude-504/s/415441608223/scratchpad/resume-after-flow-digression/` (`rt.test.ts`, `go.sh`). `RuntimeExecutor`, strict mock extraction, stubbed tool, keyword detection.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Delivery_Change` | full-document | Parse, compile, run of the block extracted from the draft: sample conversation, four fee questions, three invalid replies | Pass | `SCRIPTED_ON_INPUT_FIRST_MATCH` (explained) | None. |
| 1 (review, 2026-12-29) | full-document | Parse, compile, rerun after edits. Adversarial: `no`, off-topic, empty, `cancel`, two intents in one message, tool throw and failure | Pass. No loop, no false success | Same warning. Empty message returns "Please provide a message." | Kept. |

## Known gaps and observations

- Confirmed by review: a `CALL` on a step with `RESPOND` and `ON_INPUT` (no `GATHER`) did not run when the step was the entry step or was entered by `THEN` from a `GATHER`, `ON_INPUT`, or `RESPOND` step, or on any reply. No compiler warning. `resolvePromptOnlyOnInputLifecycle` prompts and waits before the `CALL` block. The same `CALL` ran without `RESPOND` or without `ON_INPUT`. Handoff entry and action events: not verified. Needs engineering review.
- The queued and classifier-based paths were not run with a live model.

- At `collect`, "wrong order" does nothing. At `confirm`, "wrong order and what is the fee" runs only the fee digression.
- `handle-flow-digressions.mdx` says `RESUME` asks the pending question again. That is not true for `ON_INPUT` with `ELSE`. Replacement text reported to the caller; page not edited.

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --------- | ------------ | ----------------- | ------------ |
| Grounding in the code | 3 | Fixed the `ELSE` row and attempt count. | 4 |
| Depth of conceptual explanation | 4 | Added answer plus side question at `ON_INPUT`. | 4 |
| Readability and usability | 4 | Short targeted edits. | 4 |
| Coverage of examples | 4 | Example claim on order correction narrowed to confirmation. | 4 |
| Search and discovery quality | 4 | Added "digression reply is missing" symptom. | 4 |
| Completeness of workflow and failure modes | 3 | Added tool failure and missing reply. | 4 |
| Customer/partner self-service readiness | 4 | None. | 4 |
| Scenario comprehensiveness | 3 | Added `ELSE` variants. | 4 |
| Article completeness | 4 | None. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Runtime executor and validator read; parse, compile, run. Parser, types, repo tests, and `examples/`: not verified in this review. |
| Synonyms and neighbors searched? | pass | `GOTO`, no ending, `CLEAR`, `SET`, global and step digressions run. `DELEGATE`: not verified. |
| Every authoring style, alias, default? | pass | Legacy flat form is in the sibling; not run here. |
| Optional vs required separated? | pass | `MAX_ATTEMPTS` effect tested with and without. |
| Free-form guidance reasoning explained? | pass | Reasoning steps out of scope; not verified. |
| Preferred pattern not shown as only one? | pass | Ending table lists four choices. |
| Another way not mentioned? | fix-needed, fixed | `ELSE` that moves on; `ELSE` without `RESPOND`. |
| Evidence for "all scenarios?" | pass | Scenario map; harness in scratchpad `review-resume-after-flow-digression/`. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Runtime table matches runs. | Done: `ELSE` variants, tool failure. No live model or classifier. |
| Senior content writer | ready | Answer first; scannable tables. | None. |
| Product manager/customer enablement | ready | Clear choice of ending; verifiable sample. | Done: customer must answer again after a side question. |
