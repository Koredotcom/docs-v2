# Evidence: build-order-return-refund-flows

**Date:** 2026-12-20
**Topic:** 23.3 - How to build order tracking, returns, and refund flows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-order-return-refund-flows-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL` over all files as one project). Files in `scratchpad/a233/`: `commerce-supervisor`, `order-tracking-agent`, `returns-agent`, `live-agent` (together), `refund-reasoning-agent` (alone). Blocks re-extracted from the draft as `blk1`-`blk5` and revalidated: same result.
- IR inspection: `compileABLtoIR` over parsed documents (`ir.mjs`). Checked flow `check`, `route_by_amount`, `review`, `start_return`, `refund`, the two constraints, and tool parameters, effects, and confirmation.
- Not run: a live session. Runtime behavior rests on code reading and the existing evidence of `block-tool-calls-with-constraints`.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/retail/agents/returns_and_refunds.agent.abl` | Real returns agent: eligibility tool, `ESCALATE` trigger `refund_amount > 200`, templates. Shows the target shape. |
| `examples/retail/agents/order_tracking.agent.abl` | Real order-tracking flow, handoff to returns. |
| `examples/retail/agents/retail_supervisor.agent.abl` | Supervisor routing with intent categories. |
| `packages/compiler/src/platform/ir/validate-ir.ts` (2255-2360) | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`: handoff target tool params need a required `GATHER` field, a `PASS` field, or a non-model source. |
| `packages/compiler/src/platform/ir/standard-expression-semantics.ts` | `STANDARD_EXPRESSION_SEMANTICS_CHANGED`: fires for any ordered comparison with a non-literal operand. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (7785-8085, 8500-8530, 16070-16110, 32587-32595) | `CALL WITH` resolution; runtime-private params (`WITH` value or session key satisfies); FLOW `CALL` `beforeDispatch` constraint check; flow `THEN: ESCALATE`. No tool-confirmation gate in this file. |
| `apps/runtime/src/services/execution/constraint-checker.ts` (1466-1490) | Constraint `escalate` action: sets `isEscalated`, shows message, trace `source: constraint_violation`. No transfer. |
| `apps/runtime/src/services/execution/readonly-session-fields.ts` | `READONLY: true` fields are not model-writable. |
| `apps/runtime/src/services/execution/tool-confirmation.ts`, `reasoning-executor.ts` | Confirmation gate lives on the reasoning path. |
| Reference: `tools.mdx` (108-200), `flow.mdx` (319-340, 480-520, 935-982), `memory-and-constraints.mdx` (85, 118-141) | `source: runtime`, `hidden`, `context_access`; `ON_RESULT`; inherited `GATHER`; `READONLY`. |
| Existing articles | `block-tool-calls-with-constraints`, `escalate-to-human`, `package-human-escalation-context`, `design-supervisor-routing-agent`, `combine-reasoning-and-flow-steps`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Read-only order lookup agent (`effect: read_only`, no write tools) | yes | `validateABL` pass; reference `tools.mdx` effect values | covered |
| Deterministic returns `FLOW` with eligibility `CALL`, `ON_RESULT` routing, `ON_FAIL` | yes | IR `check` step: `on_result`, `on_failure` | covered |
| Threshold escalation as flow branch plus `THEN: ESCALATE WITH REASON ... PRIORITY` | yes | IR `review` step; runtime flow ESCALATE terminal | covered |
| Threshold escalation as deterministic `ESCALATE` trigger on a reasoning agent | yes | `refund-reasoning-agent` compiles; `escalate-to-human` evidence | covered (variation) |
| Confirmation by gathered boolean in a flow | yes | IR `confirm`/`decide`; constraint IR | covered |
| Confirmation by tool `confirm: when_side_effects` (reasoning agent) | yes | `reasoning-executor` gate; compile pass | covered (variation) |
| Tool `confirm` in a flow `CALL` | no | No confirmation gate in `flow-step-executor.ts` (grep) | covered as a mistake row |
| `BEFORE calling` constraint as backstop on side-effect tools | yes | IR constraint checkpoint `tool_call`; flow `beforeDispatch` | covered |
| Constraint `ESCALATE` reaches a person | no (marks session, message only) | `constraint-checker.ts` 1466-1490 | covered |
| Hidden `runtime` params from `READONLY` memory for refund amount | yes | IR: `defaultSource: runtime`; warnings fixed | covered |
| Handoff from tracking to returns mid-conversation | yes | `HANDOFF` in `Order_Tracking_Agent`; retail example | covered |
| Order tracking as `FLOW` | yes | `examples/retail/agents/order_tracking.agent.abl` | covered (variation, prose) |
| Policy decided by tool (`needs_approval`) | yes | Same mechanism as `eligible`; not separately validated | covered (prose, labeled as option) |
| Refund after item receipt | yes (design option) | Flow can end after `create_return` | covered (prose) |
| Exchange, store credit, partial refund, multi-item | gap | Retail example has `initiate_exchange`; not built here | out of scope: separate flows |
| Multi-currency or tiered approval limits | gap | Not tested | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading of flow executor, constraint checker, readonly fields | covered | No live session run (G1) |
| Required companion resources identified | Four agents defined; tools marked project-local; `support_desk` and queues named | covered | None |
| Referenced variables have sources | "Variable sources" list in article | covered | None |
| Fallback/failure/ambiguity behavior verified | Failure-path table; IR `on_failure` on all calls | covered | Partial-failure (refund fails after return) has no auto-retry; documented |
| Customer verification path defined | Verification table of 11 cases | covered | None |
| Production readiness checklist included | Checklist section | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Commerce_Supervisor` | full-document | `validateABL` with blocks 2-4 | pass | none | kept |
| Block 2 `Order_Tracking_Agent` | full-document | same | pass | none | kept |
| Block 3 `Returns_Agent` | full-document | same, plus IR inspection | pass | 2x `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (justified) | kept |
| Block 4 `Live_Agent` | full-document | same | pass | none | kept |
| Block 5 `Refund_Assistant_Agent` | full-document | `validateABL` alone | pass | 2x `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (justified) | kept |

Iterations fixed before final:

- `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` (3): renamed `reason` to `return_reason`; made `return_id` and `refund_amount` hidden `runtime` parameters.
- `TOOL_CONTEXT_ACCESS_UNDECLARED_MEMORY` (2): declared both in `MEMORY`.
- `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE` (2): added `READONLY: true`.
- `TOOL_CONFIRMATION_PHRASE_NOT_ACTION` (1, block 5): rewrote the tool description to start with a verb.

Justified warning: `STANDARD_EXPRESSION_SEMANTICS_CHANGED` fires on every `<`, `<=`, `>`, `>=` with a non-literal operand. It is a publish-time migration notice. The rules use `IS SET` so a missing value fails closed. The article lists it in troubleshooting.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Resolved each compiler warning against `validate-ir.ts`; confirmed no flow confirmation gate; cited constraint-escalate behavior | 4 |
| Depth of conceptual explanation | 4 | Decision table first; step table; failure-path table | 4 |
| Readability and usability | 3 | Replaced prose with tables; kept variations short | 4 |
| Coverage of examples | 3 | Added reasoning-agent variation; validated all 5 blocks | 4 |
| Search and discovery quality | 4 | Troubleshooting uses warning codes and symptoms | 4 |
| Completeness of workflow and failure modes | 3 | Added five failure rows and partial-failure note | 4 |
| Customer/partner self-service readiness | 4 | No repo paths in article; project-local assumptions named | 4 |
| Scenario comprehensiveness | 3 | Added variations and gap scoping | 4 |
| Article completeness | 4 | All template sections present | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Compiler validators, IR, flow executor, constraint checker, retail example. Parser reached through compile of every construct. |
| Searched synonyms and neighbors? | pass | `ESCALATE`, `confirm`, `immutable`, `BEFORE calling`, `READONLY`, `default_source`, `HANDOFF`, `ON_RESULT`. |
| Every authoring style covered? | pass | Flow, reasoning-agent, and trigger styles; tool-decided approval named. |
| Optional vs required distinguished? | pass | Constraints called a backstop; `INTENTS` kept as-is from the supervisor article. |
| Reasoning-layer guidance explained? | pass | Order tracking agent is reasoning-driven; flow variant explained. |
| Preferred pattern not the only one? | pass | Four variations. |
| Another code-supported way? | pass | `process.before.require` on the tool (covered by the constraints article, not repeated). Retail example uses an `ESCALATE` trigger instead of a branch; variation 1 shows it. |
| Evidence if asked "all scenarios"? | pass | Variant map above, with gaps. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Fail-closed amount rule, hidden refund parameters, partial-failure note, constraint-escalate caveat. | Run a live session to confirm trace wording (G1). |
| Senior content writer | ready | Decisions first, tables, short sentences. | Article is longer than a page. Allowed for a composite pattern. |
| Product manager/customer enablement | ready | Verification table of 11 cases, checklist, troubleshooting by symptom. | Decide whether to publish 23.1 and 23.2 first, since the supervisor article is the closest prerequisite. |

## Known gaps

- G1: No live session run. Confirm in a project that the flow confirmation prompt shows the amount, that `issue_refund` receives the hidden values, and that the flow `ESCALATE` creates a desk task.
- G2: `{{eligibility.currency}}` in the `confirm` prompt and `RESPOND` relies on template interpolation of a tool-result field. Compiled but not run.
- G3: Running two side-effect calls in sequence has no rollback. Documented as a design note.
- G4: Retail example text uses `ESCALATE` trigger `refund_amount > 200` and a 30-day window. The article uses 200 as an example limit only.

## Doc bugs and discrepancies

- None found between code and the reference for the constructs used. The reference states "A FLOW `CALL` uses its `WITH` value when the key is unavailable." The article relies on the session key, not `WITH`.
- `STANDARD_EXPRESSION_SEMANTICS_CHANGED` fires on every ordered comparison, so any threshold rule shows it. Worth a note in the reference.

## Follow-up correction, 2026-12-28

- A constraint `ESCALATE` creates no task or transfer (runtime test, mocks). Examples that need a person now use `HANDOFF` to an agent with a `WHEN: true` trigger. Approved and published. Not re-scored.
