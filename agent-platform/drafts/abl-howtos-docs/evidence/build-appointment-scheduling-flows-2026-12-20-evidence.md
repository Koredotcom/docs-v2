# Evidence: build-appointment-scheduling-flows

**Date:** 2026-12-20
**Topic:** 23.5 - How to build appointment booking and scheduling flows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-appointment-scheduling-flows-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`, HEAD `940f7d12e38`, read-only)
**Workflow:** New article. Composite pattern. Links to existing HowTos for each building block.

## Validation harness

- Compile: `node /private/tmp/claude-504/s/725168772490/scratchpad/h/v.mjs <files>` (parse + `validateABL`, all files as one project). Files in `/private/tmp/claude-504/s/725168772490/scratchpad/a235/`. The draft code blocks were generated from these files, so article text equals validated text.
- IR inspection: `a235/ir.mjs` (`parseAgentBasedABL` + `compileABLtoIR`). Showed ON_RESULT lowering, `call_with`, `on_failure`, tool `defaultSource`.
- Expression probes: `a235/ev.mjs` (`evaluateOnInput` from the compiler platform bundle) for `IN`, `==`, missing-variable cases.
- No live runtime session. Runtime claims rest on code reading and the probes.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/flow-test/agents/hotel_booking.agent.abl` | Booking flow: GATHER, CALL, ON_INPUT, confirm step, `{{#each}}` menu. Pattern source. |
| `examples/external-a2a-bridge/agents/appointment_desk.agent.abl` | Remote A2A appointment supervisor. Basis for variation 2. |
| `examples/telco/agents/maintenance_scheduler.agent.abl` | Scheduler flow with CALL, ON_FAIL, constraints, `ON_ERROR`. |
| `packages/compiler/src/platform/utils/date-extraction.ts` | chrono-based date extraction. ISO `YYYY-MM-DD` output. `timezone`, `referenceInstant`, `forwardDate` options. 12 locale parsers. |
| `apps/runtime/src/services/execution/entity-slot-assignment.ts` (165-260) | Temporal backstop. `dateContext` timezone from `getCurrentInteractionTimezone(session.data, 'UTC')`. |
| `apps/runtime/src/services/execution/ner-stages/temporal-date.ts` | `checkTemporalDirection` (rejects past for `future`), `recoverForwardDate` (year-less dates), `dateTemporalHint`. |
| `apps/runtime/src/services/execution/gather-prompt-renderer.ts` | Rejection reason prepended to deterministic re-ask. |
| `apps/runtime/src/services/execution/interaction-context.ts` | Timezone sources: message/channel `interactionContext`, legacy `clientInfo.timezone`, user memory `user.timezone`/`preferred_timezone`, session, agent and project defaults. `_timezone` alias. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (32740-32850) | ON_RESULT runs after a CALL. Failed call: conditioned branches still run. Unconditional ELSE defers to ON_FAIL when the step has an authored failure path (ABLP-4848). |
| `apps/runtime/src/services/execution/tool-confirmation.ts` and importers | Tool `confirm:` snapshot logic. Importers are `reasoning-executor.ts` and helpers. No reference in `flow-step-executor.ts`. |
| `apps/runtime/src/services/execution/readonly-session-fields.ts` | `READONLY` memory: model cannot write. Authored SET can. Runtime-private identity class. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (8783), `flow-reasoning-surface.ts` (244) | `defaultSource` non-model counts as supplied outside model. |
| `packages/compiler/src/platform/ir/validate-ir.ts` (2240-2370) | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`: only top-level required GATHER, `CONTEXT.pass`, or non-model `defaultSource` count. |
| `packages/compiler/src/platform/ir/standard-expression-semantics.ts` | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` fires on `<`, `<=`, `>`, `>=` with a non-literal operand. |
| `abl/reference/gather.mdx`, `flow.mdx`, `tools.mdx`, `expressions-and-functions.mdx` | Allowed cross-check. Code wins. See discrepancies. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------------------- | ---------------- |
| Deterministic FLOW: collect, search, choose, confirm, write | yes | Block 3 compiles. IR shows chain. `hotel_booking.agent.abl` | covered |
| Book | yes | Block 3 | covered |
| Reschedule (shares search/choose with book) | yes | Block 3, `route_change` to `reschedule_slot` | covered |
| Cancel | yes | Block 3, `confirm_cancel` to `cancel_slot` | covered |
| Date normalization to ISO, `temporal: future` | yes | `date-extraction.ts`, `entity-slot-assignment.ts`, `temporal-date.ts` | covered |
| Year-less date forward bias | yes | `recoverForwardDate` | covered |
| Time zone anchor for relative dates (default UTC) | yes | `getCurrentInteractionTimezone(..., 'UTC')` | covered |
| Time-zone conversion of slot times | no | No conversion in runtime; tool-side | covered as "tool does it" |
| Slot choice validation | yes | `IN` probe true/false. Index `IS SET` compile warning `CEL_CONDITION_UNRESOLVED_CALL` (observed) | covered |
| Confirm before side effect in FLOW (boolean GATHER) | yes | Block 3 | covered |
| Confirm via tool `confirm: always` in reasoning agent | yes | v1 compiles | covered (variation) |
| Constraint before tool call | yes | v1 `REQUIRE ... BEFORE calling` | covered (variation) |
| Slot taken race, re-search | yes | `slot_taken` branch | covered |
| No availability fallback with counter | yes | `COALESCE + 1`, `== 3` | covered |
| Not found fallback with counter | yes | `lookup_misses == 2` | covered |
| Tool failure to escalate | yes | `ON_FAIL`; ON_RESULT/ON_FAIL precedence in executor | covered |
| Human handoff via `THEN: ESCALATE WITH REASON ... PRIORITY` | yes | Block 3 compiles; IR `then` string | covered |
| Supervisor routing and `Live_Agent` escalation | yes | Block 1, 2 | covered |
| Remote A2A scheduling agent | yes | v2, example | covered (variation) |
| Waitlist / hold slot | gap | No construct; only a tool contract could do it | out of scope |
| Voice read-back of codes and dates | yes | Existing HowTo | linked |
| Reminders / outbound notifications | gap | Not inspected | out of scope |
| Tool `confirm:` honored on FLOW `CALL` | gap | No reference in `flow-step-executor.ts`; behavior not proven by test | stated hedged in article |
| `interactionContext.timezone` payload shape per channel | gap | `extractInteractionContextFromMetadata` reads `metadata.interactionContext`. Not traced per channel. | named, not shown |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Executor code, probes | covered | No live run (G1). |
| Required companion resources identified | Five tools (contract table), queue and skill, human-agent connection, Live_Agent, supervisor | covered | None. |
| Referenced variables have sources | "Variable sources" list in article | covered | None. |
| Fallback/failure/ambiguity behavior verified | `slot_taken`, no openings, not found, tool error, decline, invalid number | covered | None. |
| Customer verification path defined | 11-step Verification | covered | None. |
| Production readiness checklist included | 8 items | covered | None. |

## Example validation

Command: `node .../h/v.mjs <files>`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Appointment_Supervisor` | full-document | `b1_supervisor.abl + b2_live.abl + b3_agent.abl` | pass | none | kept |
| Block 2 `Live_Agent` | full-document | same run | pass | none | kept |
| Block 3 `Appointment_Agent` | full-document | same run | pass | none | kept. See iteration notes. |
| Block 4 `Appointment_Quick_Agent` | full-document | `v1_reasoning.abl` alone | pass | none | kept |
| Block 5 `Appointment_Desk` | full-document | `v2_remote_sup.abl` alone | pass | none | kept. Literal placeholder `https://scheduling.example.com/a2a`. Needed because `{{config.X}}` fails alone with `INVALID_REMOTE_AGENT_ENDPOINT`. |

Result: 5 of 5 pass, 0 errors, 0 warnings.

Iteration notes (first draft had 19 warnings):

- 4 x `STANDARD_EXPRESSION_SEMANTICS_CHANGED`: ordered comparisons. Replaced with `==` and `IN`.
- 11 x `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`: added top-level GATHER for six fields. Hidden runtime params + `MEMORY` (`READONLY`) + `context_access.read` for `slot_id`, `appointment_id`.
- 3 x `MISSING_VARIABLE_PRODUCER_WARNING` on `{{#each}}` in `PRESENT`: replaced with tool-supplied `menu`.
- `slots[n].slot_id IS SET`: warning `CEL_CONDITION_UNRESOLVED_CALL` ("can never be true"). Silent runtime trap. Replaced with `IN availability.valid_choices`.
- Chain of follow-on warnings fixed: `MISSING_PARAM_DESCRIPTION`, `TOOL_PARAM_CONTEXT_KEY_NOT_READABLE`, `TOOL_CONTEXT_ACCESS_UNDECLARED_MEMORY`, `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE`.

Expression probes (`ev.mjs`): `slot_choice IN [1,2,3]` true for 2, false for 7, false for string `"2"`. `availability.slot_count == 0` is false when `availability` is missing (so a failed call does not read as "no openings"). `lookup_misses == 2` true.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 4 | Hedged tool `confirm:` on FLOW CALL. Marked channel timezone payload as gap. | 4 |
| Depth of conceptual explanation | 4 | Decision table first. Time-zone and race sections. | 5 |
| Readability and usability | 3 | Path table, short sections. Long agent file kept as one block for copy-paste. | 4 |
| Coverage of examples | 4 | Reasoning variation, remote variation. | 4 |
| Search and discovery quality | 4 | Troubleshooting uses warning codes and symptoms. | 4 |
| Completeness of workflow and failure modes | 4 | Race, counters, tool failure, decline. | 5 |
| Customer/partner self-service readiness | 4 | Tool contract table. No repo paths. | 4 |
| Scenario comprehensiveness | 4 | Out-of-scope gaps listed here. | 4 |
| Article completeness | 4 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Parser via harness; compiler validators; runtime executor and temporal code; three examples. No dedicated runtime test for this exact flow (G1). |
| Searched synonyms (booking, schedule, reschedule, slot, availability)? | pass | Examples grep: `appointment`, `schedul`, `booking`. |
| Other authoring styles? | pass | Reasoning agent + `confirm` and constraint (variation). Remote A2A (variation). `ON_INPUT` branching on a slot number (hotel example) is another style. Not shown because `ON_INPUT` plus `GATHER` in one step warns. |
| Optional vs required separated? | pass | Hidden runtime params are optional. Article says why they exist. |
| Preferred pattern sounds the only one? | pass | Decision table plus variations. |
| Another code-supported build? | fix-needed, resolved | `DELEGATE` to a scheduler child agent also works. Not shown. Mentioned only through links. Recorded as G5. |
| Evidence if asked "all scenarios"? | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Race handling, failure precedence, READONLY ids, honest timezone limits. | Add a live-runtime test before publication (G1). |
| Senior content writer | ready | Answer first, tables, short sentences. | The 400-line agent block is long. Consider an accordion at publish time. |
| Product manager/customer enablement | ready | Tool contract table, 11-step verification, checklist. | Confirm the A2A placeholder URL wording. |

## Known gaps and decisions for the reviewer

- G1: No live runtime session. Flow behavior (boolean parse of "yes"/"no", `integer` extraction, `CORRECTIONS`) is from code and docs, not observed.
- G2: `confirm:` on a FLOW `CALL`. No importer in `flow-step-executor.ts`, so the article says the flow does its own confirmation. Verify with the runtime team.
- G3: Channel payload for `interactionContext.timezone` not traced. The article names the field but gives no JSON.
- G4: Absolute URL added: `https://scheduling.example.com/a2a` (placeholder, in variation 2). Human review needed.
- G5: `DELEGATE` to a scheduler child agent not covered.
- G6: Block 3 is long. Decide on an expandable section.

## Doc bugs and discrepancies (code vs reference)

- `flow.mdx` and `gather.mdx` do not mention that `slots[n].field IS SET` in a flow condition compiles to `can never be true` (`CEL_CONDITION_UNRESOLVED_CALL`). Code behavior observed.
- `STANDARD_EXPRESSION_SEMANTICS_CHANGED` fires on every ordered comparison with a variable, even in a new agent with no published version. Reference `errors-and-warnings.mdx` should say it is a migration notice.
- `tools.mdx` says a FLOW `CALL` honors hidden runtime parameters and uses `WITH` when the key is unavailable. Observed only through compile checks, not runtime.
- `tools.mdx` calls the block `confirmation:` with `require`. The code and existing articles use `confirm:`. A `REVIEW` comment in `tools.mdx` already flags this.
- Reference uses `parameters:`; examples and existing HowTos use `params:`. Both compile.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
