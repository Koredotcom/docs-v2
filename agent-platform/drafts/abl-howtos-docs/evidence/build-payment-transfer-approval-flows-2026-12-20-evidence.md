# Evidence: build-payment-transfer-approval-flows

**Date:** 2026-12-20
**Topic:** 23.7 - How to build payment, transfer, and approval flows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-payment-transfer-approval-flows-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)

## Validation harness

- `node scratchpad/h/v.mjs` (validateABL, all files as one project). Files in `scratchpad/a237/`. Blocks re-extracted from the draft into `ex/` and revalidated: same result. `pt.mjs` for Project Tools bindings (HTTP and workflow). `ir2.mjs` for IR of flow steps, constraints, tool params.
- Not run: a live session, a workflow engine, a voice call.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/banknexus/agents/fund_transfer.agent.abl` | Real transfer flow: limits, fee, review, execute. Uses `input.contains` confirmation and `RETRY` on tool errors. Not copied. |
| `examples/pci-secure-input-demo/secure-payment-agent.abl`, README | `SECURE_INPUT` shape, validators, ON_* routes. |
| `examples/DisputeTransaction/agents/dispute.agent.abl` | Constraint forms with `OR`, `WHEN`. Reference only. |
| `apps/runtime/src/services/execution/tool-confirmation.ts` | Snapshot, `immutable` lock (all params locked when list empty), 5-minute TTL, decline records. |
| `apps/runtime/src/services/execution/tool-execution-idempotency.ts`, `request-write-idempotency.ts` | Durable receipts, request-scoped replay, trace decision `tool_execution_idempotency` (`request_replayed`), successful results only. |
| `packages/compiler/src/platform/constructs/executors/http-tool-executor.ts` (2096-2145) | `idempotency_header` sends the runtime key. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (31810-31900) | `SECURE_INPUT` needs a voice session; else trace `secure_input_unavailable`, route `ON_FAIL`. `SECURE_INPUT_ENABLED=false` skips the step. |
| `apps/runtime/src/services/execution/secure-session-args.ts` | `"{{amount}}"` whole-value session args allowed in delivery `WITH`. |
| `packages/compiler/src/platform/ir/schema.ts` (4983, 5198), flow executor | `human_approval` exists in IR only. No parser section, no executor. Not used. |
| Reference: `tools.mdx` (workflow tools, confirmation, authority), `flow.mdx` (CALL, SECURE_INPUT), `lifecycle-and-hooks.mdx` | Cross-check. Code wins. |
| Existing articles | `build-account-servicing-agent`, `build-order-return-refund-flows`, `build-claims-appeals-case-flows`, `read-back-critical-details`, `collect-sensitive-pii-fields`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| In-flow confirmation by gathered boolean | yes | IR `confirm`/`decide`; constraint IR | covered |
| Tool confirmation `confirm: always`, `immutable`, `consent_action` (reasoning agent) | yes | `tool-confirmation.ts`; compile pass | covered (variation) |
| Tool confirmation in a flow `CALL` | no | No gate in flow executor | covered as mistake |
| Limits decided by a tool (`allow`/`approve`/`deny`) | yes | IR `check_limits` | covered |
| Threshold in ABL | yes | Bill agent constraint and trigger | covered |
| Approval by sync workflow tool | yes | `pt.mjs` binding; flow IR `request_approval` | covered |
| Approval by async workflow tool | yes | tools reference; not built | covered (prose, labeled not validated) |
| Approval by `ESCALATE` | yes | Variant compile pass | covered (variation) |
| In-flow `HUMAN_APPROVAL` step | no | IR type only, no parser or executor | not documented (see gaps) |
| `SECURE_INPUT` card collection | yes (voice only) | demo; executor; compile pass | covered (variation) |
| Card number in chat | gap | No chat secure input | covered as guidance, no ABL |
| Idempotency: `transfer_id`, `idempotency_header`, runtime guard | yes | files above | covered |
| Cut-off write "effect unknown" | yes | tools reference | covered |
| Failure and timeout routing | yes | IR `on_failure` on all calls | covered |
| Audit via trace | partial | trace decision names verified | covered; durable audit left to the payments API |
| Fees, multi-currency, scheduled or recurring payments | gap | Not built | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading | covered | No live run (G1) |
| Companion resources identified | Project-local tools, workflow, connection, queue named; `Verify_Identity` linked | covered | None |
| Variables have sources | "Variable sources" list | covered | None |
| Failure behavior verified | Failure table; IR | covered | Late approval after timeout is a workflow concern (G3) |
| Verification path defined | 10-row table | covered | None |
| Production checklist | Section present | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 `Payments_Supervisor` | full-document | `validateABL` with blocks 2, 3, `Verify_Identity` | pass | none | kept |
| 2 `Transfer_Agent` | full-document | same, plus IR | pass | 2x `W801` (justified: only `PASS` fills the variables) | kept |
| 3 `Live_Agent` | full-document | same | pass | none | kept |
| 4 Tool bindings | tool bindings | `pt.mjs` (HTTP, workflow) | pass | none | kept |
| 5 Supervisor additions | section-snippet | Full supervisor with bill route compiled with all agents | pass | none | kept |
| 6 `Bill_Pay_Agent` | full-document | `validateABL` with block 1-3 | pass | 2x `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (justified, `IS SET` guard), 2x `W801` | kept |
| 7 `request_approval` replacement | section-snippet | Full agent with step swapped and dead steps and tool removed | pass | 3x `W801` | kept |
| 8 `Card_Payment_Agent` | full-document | `validateABL` alone | pass | none | kept |

Iterations fixed: `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` (made `transfer_id` a hidden runtime param); `SET_QUOTED_VALUE_READ_AS_PATH` (moved literal `SET` to step level); `MISSING_PARAM_DESCRIPTION` (card agent); orphaned steps in escalation variant (removed in the instructions).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Verified idempotency, confirmation lock, SECURE_INPUT voice gate, no `HUMAN_APPROVAL` runtime | 4 |
| Depth of conceptual explanation | 4 | Decision table first | 4 |
| Readability and usability | 3 | Tables for steps, failures, constraints | 4 |
| Coverage of examples | 3 | Added bill pay, escalation, card voice | 4 |
| Search and discovery quality | 4 | Warning codes and symptoms in troubleshooting | 4 |
| Completeness of workflow and failure modes | 3 | Six failure rows; cut-off write note | 4 |
| Customer/partner self-service readiness | 4 | No repo paths; assumptions labeled | 4 |
| Scenario comprehensiveness | 3 | Gap rows scoped | 4 |
| Article completeness | 4 | All template sections | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, compiler, runtime, tests, examples? | pass | Files above. Tests not run. |
| Synonyms and neighbors searched? | pass | `confirm`, `immutable`, `consent_*`, `idempotency`, `HUMAN_APPROVAL`, `SECURE_INPUT`, `ESCALATE`, workflow `mode`. |
| Every authoring style covered? | pass | Flow, reasoning, workflow, escalation, voice. |
| Preferred pattern not the only one? | pass | Five variations. |
| Another supported way? | pass | `process.before.require` on tools (covered in constraints article). |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Fail-closed constraints, one send per ID, no retry of writes | Live run (G1) |
| Senior content writer | ready | Decisions first, tables | Longer than one page; allowed for a composite pattern |
| Product manager/customer enablement | ready | Verification table, checklist | Decide whether to publish the voice variation |

## Known gaps

- G1: No live session. Confirm the read-back shows the amount, hidden params reach the tools, and flow `ESCALATE` creates a desk task.
- G2: Platform-level duplicate protection is scoped to one conversation. Cross-session safety depends on the payments API honoring `transfer_id`.
- G3: A late approval after a sync timeout does nothing in ABL. The workflow must expire its task. Not verified.
- G4: Async approval variation is prose only.
- G5: Placeholder URL `https://payments.example.com/v1/...` in bindings.

## Doc bugs and discrepancies

- `tools.mdx` says `immutable` lists parameters that cannot change. Code locks all parameters when the list is empty. Add this to the reference.
- `tools.mdx` says `idempotency_header` carries "a durable dedupe key". The key is a hash of session, agent, step, tool, and inputs. It is not `transfer_id`.
- `flow.mdx` hides the voice-only and `SECURE_INPUT_ENABLED` warning inside a comment block. The runtime fail-closed behavior without a voice session is not visible in the published page.
- `HUMAN_APPROVAL` has an IR type but no parser or executor. The reference does not mention it as unsupported.

## Follow-up correction, 2026-12-28

- A constraint `ESCALATE` creates no task or transfer (runtime test, mocks). Examples that need a person now use `HANDOFF` to an agent with a `WHEN: true` trigger. Approved and published. Not re-scored.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
