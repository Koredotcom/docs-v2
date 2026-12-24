# Evidence: build-claims-appeals-case-flows

**Date:** 2026-12-20
**Topic:** 23.4 - How to build claims, appeals, and case-management flows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-claims-appeals-case-flows-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs <files>` (`validateABL`, all files as one project). Test files: `scratchpad/a234/`. Draft blocks were re-extracted from the draft into `scratchpad/a234x/` and compared with the validated files (byte-equal after trim, 8 of 8).
- Project Tools bindings: `scratchpad/h/pt.mjs` runs `parseDslProperties` plus `buildHttpBindingFromProps` or `buildWorkflowBindingFromProps` from `packages/shared/dist/tools/dsl-property-parser.js`. `scratchpad/h/tf.mjs` runs `parseToolFile`.
- IR inspection: `scratchpad/h/ir2.mjs` (`parseAgentBasedABL` plus `compileABLtoIR`). Checked flow steps, `on_result.set`, `on_error`, handoff `memory_grants`, and `call_spec.result_as`.
- No live runtime session, no case system, no workflow engine, no human-agent platform. Runtime behavior rests on code reading and unit tests (named below).

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/parser/agent-based-parser.ts` (282-310, 7220) | `TOOL_IMPLEMENTATION_PROPERTIES`: `endpoint`, `method`, and others in an agent `TOOLS:` raise `E720`. `type`, `workflow_id`, `mode` are not in the set. |
| `packages/core/src/parser/tool-file-parser.ts` | `parseToolFile`. Drops `workflow_id` and `mode` (they live in `dslContent` properties). |
| `packages/shared/src/tools/dsl-property-parser.ts` (5205-5257) | `buildWorkflowBindingFromProps`: `workflow_id` required, `mode` `sync` or `async`, `timeout_ms`, `param_mapping` parsed with `JSON.parse`. |
| `apps/runtime/src/services/workflow/workflow-tool-executor.ts` (655-720, 1755, 2265-2300, 2440-2470, 565-600) | `resolveJsonPath` (only `$.` paths), `applyParamMapping`, async return `{executionId, workflowId, status: "running"}`, `WorkflowOutcomeUnknownError`, `nextAction: check_workflow_status`. |
| `apps/runtime/src/services/workflow/async-workflow-result-reader.ts` | Result read used by `check_workflow_status` and `RESULT_AS`. |
| `apps/runtime/src/services/execution/reasoning-executor.ts` (37154) | `check_workflow_status` injected for agents with async workflow tools. |
| `packages/compiler/src/platform/constructs/executors/tool-binding-executor.ts` (1640-1700) | Workflow timeout: `Math.min(configured, 300000)`. |
| `packages/compiler/src/platform/ir/result-as-calls.ts` | `CALL_RESULT_AS_NOT_ASYNC` only for a declared tool known not to be async. A contract-only tool gets no warning. |
| `packages/compiler/src/platform/ir/validate-field-refs.ts` (1310-1350) | `MISSING_VARIABLE_PRODUCER_WARNING`. Known variables do not include `granted_memory.*`. |
| `apps/runtime/src/services/execution/memory-scope-runtime.ts` (387-440, 867-930) | `buildGrantedMemoryState` keeps grant metadata when the value is undefined. `applyScopedMemoryWrite` writes `granted_memory.*` through to `executionTreeValues`. |
| `apps/runtime/src/__tests__/memory-scope-runtime.test.ts` (196-230) | Readwrite grant write updates `executionTreeValues`, `values['workflow.auth_token']`, and nested `granted_memory`. |
| `apps/runtime/src/__tests__/execution/cross-agent-memory-policy.test.ts` (233), `e2e/abl-contract-hardening-phase9.e2e.test.ts` (207) | `SET: granted_memory.workflow.auth_token = ...` in a flow. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (14405-14480, 28190-28260) | ABLP-5711: flow `CALL` with `ON_ERROR` `THEN: ESCALATE` calls `dispatchAuthoredEscalation`. Returns undefined when the agent has no `ESCALATE` section. |
| `apps/runtime/src/services/execution/authored-escalation.ts` (126-170) | One escalation per conversation. `ESCALATION_ROUTING_UNAVAILABLE` fallback. |
| `examples/DisputeTransaction/` (README, supervisor, `agent_transfer`, `dispute`) | Reference shape: supervisor, case-filing agent, escalation agent, feedback agent. |
| `examples/ai4h-payer/tools/claims.tools.abl`, `examples/tool-bindings/` | Claim lookup tool; tool-file format; `FROM ... USE` usage in examples is stale (removed, `E720`). |
| `/Users/Prabhat.Singh/Documents/GitHub/docs-v2/agent-platform/abl/reference/tools.mdx` (workflow tools, RESULT_AS), `flow.mdx` (CALL, step ON_ERROR, step order), `memory-and-constraints.mdx` (READONLY), `multi-agent-and-supervisor.mdx` (EXPECT_RETURN), `lifecycle-and-hooks.mdx` (ON_START) | Allowed cross-check. Code wins. See discrepancies. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Intake by flow `GATHER` | yes | Validation of `Claim_Intake_Agent`; `flow.mdx` | covered |
| Intake by reasoning agent with top-level `GATHER` | yes | Parser and IR accept; not built as an example | covered (decision table, link to choose-reasoning-agent-or-flow) |
| Case creation by HTTP tool in a flow `CALL` | yes | IR `open_case.call_spec`; `pt.mjs` HTTP binding | covered |
| Status lookup by read-only tool | yes | `Claim_Status_Agent`; `effect: read_only` | covered |
| Appeal of a prior decision with rule check before filing | yes | `Claim_Appeal_Agent` IR `check_decision.on_result` | covered |
| Repeat appeal escalates | yes | `THEN: ESCALATE WITH REASON ... PRIORITY` in `on_result` (IR) | covered |
| Workflow tool, async (default for long work) | yes | `buildWorkflowBindingFromProps`; `workflow-tool-executor.ts` 2265-2300 | covered |
| Workflow tool, sync with `timeout_ms` | yes | `pt.mjs` on `check_coverage`; 300000 cap in `tool-binding-executor.ts` | covered (variation) |
| Async result by `check_workflow_status` | yes | `reasoning-executor.ts` 37154 | covered (variation, reasoning agents) |
| Async result by `RESULT_AS` | yes | `a234c` compile clean; IR `result_as` | covered (variation, with limits) |
| `param_mapping` | yes, JSON only | `pt.mjs` negative control below | covered as a trap; example omits it |
| Case ID in execution-tree memory with grants | yes | `memory-scope-runtime.ts`; IR `memory_grants` | covered |
| Case ID by `PASS` | yes | Existing HowTo `pass-fields-between-agents` | covered (variation, link) |
| Case ID by GATHER from the customer | yes | Status and appeal `GATHER` fallback | covered |
| Escalation by flow terminal | yes | IR; `flow-step-executor.ts` | covered |
| Escalation by flow `CALL` `ON_ERROR` `THEN: ESCALATE` | yes | ABLP-5711 code | covered |
| Escalation by `ESCALATE` trigger with deterministic `WHEN` | yes | Existing HowTo `escalate-to-human` | link only. Not combined with a flow agent in this article (G3). |
| Escalation by `CONSTRAINTS` `ON_FAIL: ESCALATE` | yes (marks only) | Existing HowTo `escalate-to-human` table | link only |
| Return to supervisor (`EXPECT_RETURN: true`) | yes | `multi-agent-and-supervisor.mdx` | covered (variation, link) |
| Human completion resumes the session (`on_human_complete`) | yes | Existing HowTo `resume-after-child-or-human-agent` | link only |
| Tool constraints (`REQUIRE ... BEFORE calling`) | yes | Existing HowTo | covered (variation, link) |
| Tool defined in agent file with `endpoint` | no | `E720` warning plus `TOOL_SCHEMA_*_BINDING_MISSING` error | covered ("Where each part lives") |
| `FROM "./tools/x.tools.abl" USE:` | no | `E720` error | covered |
| Workflow existence checked at compile time | gap | `tools.mdx` says yes. `validateABL` without a workflow catalog reported nothing. | not claimed in article |
| Multi-claim sessions (customer with several claims) | gap | Memory holds one path. A second claim overwrites it. | not covered (G4) |
| Claim document upload (attachments) | gap | Not inspected | out of scope |

## Negative controls and traps

| Control | Result |
| ------- | ------ |
| `endpoint`/`method` and `type: http` in agent `TOOLS:` | 5 errors (`TOOL_SCHEMA_HTTP_BINDING_MISSING`, `TOOL_SCHEMA_WORKFLOW_BINDING_MISSING`) and 8 `E720` warnings. |
| `FROM "./tools/claims-api.tools.abl" USE: ...` | `E720` error ("syntax has been removed"). The tool file read as an agent gives `E123`, `E124`. |
| `param_mapping:` with nested YAML (`claimId: claim_id`) | `parseDslProperties` returns `param_mapping: ""`. Binding has no `paramMapping`. No diagnostic. |
| `param_mapping: {"claimId": "claim_id"}` (no `$.`) | `resolveJsonPath` returns undefined when the path lacks `$.` (code 656). Not run live. |
| `param_mapping: {"claimId": "$.claim_id"}` | Binding `{"workflowId":"claim-review","mode":"async","paramMapping":{"claimId":"$.claim_id"}}`. |
| First draft used `claim_id` as a `READONLY` session field | Not kept. `READONLY` is project-wide (`memory-and-constraints.mdx`). Renamed `opened_claim_id`. |
| `SET: claim_id = COALESCE(granted_memory..., claim_id)` in the same step as `GATHER` | `FLOW_STEP_SET_READS_GATHER_FIELD` (entry `SET` runs before `GATHER`). Replaced by a plain read. |
| Workflow tool param without a structured source | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`. Fixed with top-level `GATHER` fields and a runtime-sourced, hidden param plus `context_access`. |
| Model-writable session var read by a runtime-sourced param | `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE`. Fixed with `READONLY: true`. |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Grant write-through (unit test). Flow `CALL` `ON_ERROR` escalation (code). Async return shape (code). | covered | No live run (G1). Read of `granted_memory.*` in a flow expression is inferred from session state shape (G2). |
| Required companion resources identified | Four tools, one workflow, `claims_desk` connection, two queues named as project-local assumptions. | covered | None. |
| Referenced variables have sources | "Variable sources" list in the article. `opened_claim_id` source is the flow `SET`. | covered | None. |
| Fallback/failure/ambiguity behavior verified | Tool failure and no-claim-ID paths escalate. Non-denied appeal. Missing grant falls back to `GATHER`. Escalation unreachable (table in `escalate-to-human`). | covered | Workflow run failure after start is not observable by the flow (async). Article says to write outcome to the case record. |
| Customer verification path defined | Ten-step Verification with trace events. | covered | Trace event names follow published HowTos (`handoff`, tool calls). |
| Production readiness checklist included | Eight items. | covered | None. |

## Example validation

Command: `cd scratchpad/a234x && node ../h/v.mjs *.agent.abl`. Result for the five agent files together: 0 errors, 5 warnings.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Claims_Supervisor` | full-document | `validateABL` with blocks 2-5; IR check of `handoffs` | pass | none on this file | kept |
| Block 2 `Claim_Intake_Agent` | full-document | same run; IR check of `open_case`, `start_review` | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` on `claim_amount > 50000` | kept. Justified: republish notice for `>`. A missing amount reads as 0 and does not escalate. Intended. |
| Block 3 `Claim_Status_Agent` | full-document | same run | pass | `MISSING_VARIABLE_PRODUCER_WARNING` on `granted_memory.workflow.claim_id` | kept. Justified: the runtime attaches grants at handoff. The compiler cannot see them. Documented in the article. |
| Block 4 `Claim_Appeal_Agent` | full-document | same run; IR check of `check_decision` | pass | the same two warnings | kept, same justification |
| Block 5 `Adjuster_Desk_Agent` | full-document | same run | pass | the same producer warning | kept, same justification |
| Block 6 Project Tools (4 tools) | section-snippet (Project Tools definitions, not an agent file) | `parseDslProperties` + `buildHttpBindingFromProps`/`buildWorkflowBindingFromProps` (`pt.mjs`); `parseToolFile` of the same text under `TOOLS:` | pass (4 of 4) | none | kept. Not run through `validateABL`, which treats a file as an agent. |
| Block 7 sync workflow binding | section-snippet (Project Tools) | `pt.mjs` | pass | none | kept |
| Block 8 `start_review` with `RESULT_AS` | section-snippet | step substituted into the intake agent (`scratchpad/a234y/`), full project validated | pass | same two warning kinds as above | kept |

Count: 8 blocks. 8 pass, 0 fail. 5 full-document, 3 section-snippet, 0 illustrative-fragment.

Not validated: a workflow named `claim-review` exists in a real project (G5).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 4 | Fixed the `check_workflow_status` claim to match the reference and code. Marked grant read and live escalation as gaps. Added negative controls. | 4 |
| Depth of conceptual explanation | 4 | Decision table first. "Where each part lives". Sync or async table. | 5 |
| Readability and usability | 4 | Answer-first opening. Tables for decisions and failure paths. Files shown whole, each followed by a short explanation. | 4 |
| Coverage of examples | 4 | Added sync binding and `RESULT_AS` variations. Showed all four Project Tools. | 4 |
| Search and discovery quality | 4 | Title and headings use "claims", "appeal", "case", "workflow tool", "async", "escalate". Troubleshooting uses error codes. | 4 |
| Completeness of workflow and failure modes | 4 | Tool failure, no claim ID, workflow start failure, repeat appeal, non-denied appeal, missing grant. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Project-local assumptions named. Verification uses test console and trace. | 4 |
| Scenario comprehensiveness | 4 | Variation list covers sync, async, `RESULT_AS`, polling, `PASS`, constraints, return. Gaps G3, G4 recorded. | 4 |
| Article completeness | 5 | All template sections present. | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Source table above. |
| Synonyms and neighbors searched? | pass | `workflow`, `workflow_id`, `RESULT_AS`, `check_workflow_status`, `granted_memory`, `memory_grants`, `ESCALATE`, `on_human_complete`, `EXPECT_RETURN`, `param_mapping`, `E720`. |
| Every authoring style, alias, default, fallback covered? | pass | `RETURN` alias not used (reference says `EXPECT_RETURN` is primary). Workflow mode default `sync`, 60 s default wait, 300000 cap. |
| Optional helper sections vs required config separated? | pass | Contract (agent) vs binding (Project Tools). `INTENTS` is used for stable routing. |
| Reasoning-guidance variant explained? | pass | Reasoning agent route stated in decision table and variations. |
| Preferred pattern stated as the only one? | pass | Flow is chosen by decision; reasoning, `PASS`, polling, and sync alternatives are named. |
| Could the customer build it another supported way not mentioned? | pass | Deterministic `ESCALATE` triggers and constraint-based escalation are linked, not detailed (G3). Persistent `SCOPE: user` memory for a returning customer's open case is not covered (G4). |
| Exact evidence for "are you not considering all scenarios?" | pass | Variant map above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Separates contract from binding. Shows the `param_mapping` trap. Notes `READONLY` project scope. Uses the case record for durable status. | Run once on a live project to close G1 and G2 before publication. |
| Senior content writer | ready | Answer first. Decision table. Short rows. Files followed by short explanations. | Article is long (about 3,800 words with code). Acceptable for a composite pattern. |
| Product manager/customer enablement | ready | Names every project-local assumption. Ten-step verification. Go-live checklist. | Add a workflow HowTo link when "workflow as a tool" article exists. |

## Known gaps and decisions for the reviewer

- **G1.** No live run. Handoff grants, escalation transfer, and the async workflow start are verified by code and unit tests only.
- **G2.** The status, appeal, and adjuster agents read `granted_memory.workflow.claim_id` in a flow `SET`. Code shows the nested `granted_memory` object in session values and tests write it. No test reads it in a flow expression. If the read is empty, the `GATHER` asks the customer. The compiler warns on this read (documented).
- **G3.** Escalation `triggers` with a deterministic `WHEN` are not combined with the flow agents. The published HowTo says triggers run before each model turn. A flow with `REASONING: false` steps is not confirmed. The article uses flow terminals only.
- **G4.** One claim ID per conversation tree. A customer with several claims, or a returning customer with an open case (`SCOPE: user` memory), is not covered.
- **G5.** `tools.mdx` says the compiler validates that the workflow exists. `validateABL` gave no such check without a catalog. The article does not claim it.
- **G6.** `confirm: never` on side-effect tools is a choice for flow-collected inputs. Confirm behavior of a flow `CALL` was not verified. The checklist tells the reader to set it by policy.
- Decision: the draft has no YAML frontmatter, like the other drafts. Add title and description when publishing.

## Code vs reference discrepancies (doc bugs)

1. `tools.mdx` workflow tools example shows `param_mapping` as nested YAML with bare parameter names (`customerId: customer_id`). Code parses `param_mapping` as one-line JSON and resolves only `$.`-prefixed paths. The YAML form is dropped silently. Values without `$.` resolve to undefined. The binding table says "workflow key → tool parameter", which is correct for the key side only.
2. `escalate-to-human` (published HowTo) table says `ON_ERROR` with `THEN: ESCALATE` only marks the session. Code (ABLP-5711, `flow-step-executor.ts` 14405) runs a full escalation for a flow `CALL` step `ON_ERROR`. The agent-level handler path was not re-checked. The table may need a split.
3. `examples/tool-bindings/agents/hotel_search.agent.abl` uses `FROM "./tools/..." USE:`, which now fails with `E720`.
4. `tools.mdx` says workflow tools are validated at compile time for existence. Not reproduced (G5).
