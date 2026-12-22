# Evidence: build-customer-support-triage

**Date:** 2026-12-20
**Topic:** 23.1 - How to build a customer support triage agent
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-customer-support-triage-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (read-only checkout)
**Workflow:** New article.

## Validation harness

- `validateABL` via `/private/tmp/claude-504/s/725168772490/scratchpad/h/v.mjs` over all agent files as one project (folder `scratchpad/a231/`).
- `parseToolFile` via `h/vt.mjs` for the tool file.
- IR dump `a231/ir.mjs` for routing, execution policy, and escalation lowering.
- Not run: a live session. Runtime claims rest on code reading.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/training-support-desk/agents/*.agent.abl`, `tools/*.tools.abl` | Real supervisor, order, escalation agents and HTTP tool pattern. |
| `examples/device-care-support/agents/device_care_supervisor.agent.abl` | Priority-ordered routes, supervisor `ESCALATE`, `ON_ERROR`. |
| `examples/flow-parallel-usecases/tools/get_order.tools.abl`, `examples/tool-bindings/tools/hotels-api.tools.abl` | `.tools.abl` HTTP format with `base_url`. |
| `examples/retirement-service-demo/agents/rollover_specialist.agent.abl` | Agent-level `on_result: SET`. |
| `packages/core/src/parser/tool-file-parser.ts` | `parseToolFile`; agent `TOOLS` rejects implementation properties (E720). |
| `packages/compiler/src/platform/ir/compiler.ts` (1736-1765) | Supervisor role resolution; router needs a `HANDOFF`. |
| `packages/compiler/src/platform/ir/validate-ir.ts` (2150-2270) | Required tool parameter source check. |
| `apps/runtime/src/services/execution/routing-executor.ts` (24105-24200) | `evaluateEscalationTriggers`. |
| `apps/runtime/src/services/execution/reasoning-executor.ts` (17546) | Triggers evaluated before the model on each reasoning turn. |
| Existing HowTos: `design-supervisor-routing-agent`, `returnable-agent-handoff`, `route-to-fallback-agent`, `escalate-to-human`, `package-human-escalation-context` | Behavior claims reused; cited, not re-taught. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Router supervisor with `INTENTS` and `intent.category` routes | yes | IR: role `router`, 4 rules, 4 categories | covered |
| Route order as priority | yes | IR `priority` 1-4 | covered |
| `RETURN: true` short lookup with `ON_RETURN: continue` | yes | IR `return: true`; harness pass | covered |
| `RETURN: true` + `resume_intent` multi-topic | yes | `var_return.abl` pass | covered |
| Shared escalation agent, `WHEN: true` trigger | yes | IR trigger `when: "true"`; `reasoning-executor.ts` 17546 | covered |
| In-specialist `ESCALATE` with prompt-only trigger | yes | `var_esc.abl` pass | covered |
| Quoted plain-language specialist `HANDOFF` | yes | harness pass | covered |
| `ON_ERROR ... THEN: HANDOFF` | yes | Needs a declared `HANDOFF` target (`INVALID_HANDOFF_TARGET` error seen in first run) | covered (common mistake) |
| Tool result to memory via `on_result: SET`, `COMPLETE` on it | yes | harness pass; retirement example | covered |
| `confirm: when_side_effects` for case creation | yes | harness; tool file parses `confirmation` | covered |
| Constraint gating tool call | yes | harness pass | covered (link) |
| `EXECUTION.pipeline` classification | yes | `device_care_supervisor` | out of scope: linked HowTos cover it |
| Fallback agent route | yes | existing HowTo | linked |
| Multi-intent messages | yes | existing HowTo | linked; router routes one at a time |
| Supervisor-level deterministic `ESCALATE` triggers (handoff counters) | yes | `device_care_supervisor` | out of scope: not needed for the pattern. Gap G3 |
| Knowledge/policy specialist | yes | `training-support-desk` Policy agent | out of scope: article 23.8 |
| Live run of the full conversation | gap | not run | see G1 |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Supervisor | full-document | `validateABL` project (5 files) | pass | none | kept |
| Order_Status_Agent | full-document | same | pass | first draft: `INVALID_HANDOFF_TARGET`, `W801`, side-effect warnings | fixed: added `HANDOFF`, `MEMORY`, `effect`, `params` |
| Billing_Support_Agent | full-document | same | pass | first draft: `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` | fixed: one tool per agent with params named like `GATHER` fields |
| Technical_Support_Agent | full-document | same | pass | same as above | fixed |
| Human_Escalation_Agent | full-document | same | pass | first draft `W801` | fixed: optional `GATHER` fields |
| Tool file | full-document | `parseToolFile` | pass | none | kept |
| `RETURN: true` supervisor variation | full-document | `validateABL` with the other 4 agents | pass | none | kept |
| In-specialist `ESCALATE` technical agent | full-document | `validateABL` with supervisor, order, billing, escalation agent | pass | none | kept |

Counts: 8 pass, 0 fail. Final project: 0 errors, 0 warnings.

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading of trigger evaluation, router role, IR | covered | No live run (G1) |
| Required companion resources identified | All targets defined; tools in tool file; `support_desk` marked project-local | covered | none |
| Referenced variables have sources | "Variable sources" lists; tool-result `SET` | covered | `PASS` fill is model-driven |
| Fallback/failure/ambiguity behavior verified | `ON_ERROR`, router question, no-connection behavior | covered | Router question from existing HowTo |
| Customer verification path defined | Utterance table | covered | Trace names rest on code |
| Production readiness checklist included | Yes | covered | none |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Fixed all warnings from harness; removed an unverified claim | 4 |
| Depth of conceptual explanation | 4 | Decision table | 4 |
| Readability and usability | 4 | Numbered build steps, tables | 4 |
| Coverage of examples | 4 | Two validated variations | 4 |
| Search and discovery quality | 4 | Title, troubleshooting symptoms | 4 |
| Completeness of workflow and failure modes | 4 | Tool failure, no match, no desk | 4 |
| Customer/partner self-service readiness | 4 | No repo paths; placeholders flagged | 4 |
| Scenario comprehensiveness | 4 | Linked neighbours | 4 |
| Article completeness | 4 | Template sections present | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Source table. No tests read beyond examples. |
| Neighbours searched (`ESCALATE`, `RETURN`, pipeline, fallback)? | pass | Variant map. |
| Other build styles mentioned? | pass | Pipeline, fallback, in-specialist escalation, multi-intent linked. |
| Optional vs required separated? | pass | Optional `GATHER` in escalation agent explained. |
| Reasoning-layer behavior explained? | pass | Quoted `WHEN` is model guidance. |
| Preferred pattern shown as only one? | pass | Decision table and variations. |
| Evidence for "all scenarios?" | pass | Variant map. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Validated project, failure paths | Add a live run when available (G1) |
| Senior content writer | ready | Answer first, tables, short sections | none |
| Product manager/customer enablement | ready | Utterance table, checklist | Confirm the `support_desk` setup guide link exists |

## Known gaps

- G1: No live session. Router clarifying question, `WHEN: true` trigger firing on handoff entry, and `COMPLETE` on tool result rest on code reading and existing HowTos.
- G2: `https://support.example.com/api` is a placeholder URL. The tool `auth: bearer` credential setup is not covered.
- G3: Supervisor-level deterministic escalation (handoff counters) not shown.
- G4: Doc discrepancy: the training-support-desk example completes on gathered fields before the tool result, which this article avoids. Its `.tools.abl` uses a `TOOL:` format that `parseToolFile` and `validateABL` do not accept; the `TOOLS:` format is current.
