# Evidence: build-application-intake-workflows

**Date:** 2026-12-20
**Topic:** 23.6 - How to build loan, application, or intake workflows
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-application-intake-workflows-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs` (`validateABL`, all files as one project). Files in `scratchpad/a236/`: `supervisor.abl`, `application.abl`, `status.abl` (together); `reasoning-variant.abl` (alone). Blocks re-extracted from the draft as `blk1`-`blk6` and revalidated: same result. `blk2.abl` is byte-identical to `application.abl`.
- Tool files: `parseToolFile` (`h/vt.mjs`, `h/tf.mjs`) on `project-tools.tools.abl` (6 tools) and `workflow-variant.tools.abl`. `validateABL` treats a `.tools.abl` as an agent, so it is not used for them.
- IR inspection: `a236/ir.mjs` (`compileABLtoIR`) for steps `resume_check`, `about_you`, `save_about_you`, `income_proof`, `confirm`, `eligibility`, `submit`, `start_review`, both constraints, gather fields, and tool parameters.
- Probe: `a236/gc.mjs` calls `checkGatherComplete` to confirm that a field with a value counts as collected and a null or undefined field counts as missing.
- Not run: a live session.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/retirement-service-demo/agents/rollover_specialist.agent.abl` | Real intake flow: enum gathers, `CHECK`/`ON_FAIL`, case-opening tool with consent and `immutable`, advisor follow-up. Shape of the target pattern. |
| `examples/banknexus/agents/fund_transfer.agent.abl` | Multi-step transfer flow: fetch, validate, limits, review, execute. Review-before-execute pattern. |
| `examples/ai4h-payer/agents/authentication_agent.agent.abl` | Attempt-limit constraint, confirm-before-authenticate flow. |
| `examples/pci-secure-input-demo/secure-payment-agent.abl` | `SECURE_INPUT` step for values that must not reach the model. |
| `examples/flow-test/agents/hotel_booking.agent.abl` | Many-step flow with `CONSTRAINTS`, digressions, `CORRECTIONS`. |
| `examples/travel/agents/booking_manager.agent.abl` | `remember` and `recall` `session:start` `inject_context`. |
| `apps/runtime/src/services/execution/await-attachment-executor.ts` | Upload states: attachment ID stored in the session value; category mismatch re-prompts; timeout checked only when a message arrives; `onTimeout` step. |
| `apps/runtime/src/services/execution/readonly-session-fields.ts`, `session-assignment-executor.ts` | `READONLY` refuses model writes only. The attachment assignment path has no read-only refusal. |
| `packages/compiler/src/platform/constructs/utils.ts` (`checkGatherComplete`) | Completeness test: a field with a collected value is not missing. |
| `packages/compiler/src/platform/ir/recall-validation.ts`, `apps/runtime/src/__tests__/memory-executor.test.ts` | `RECALL` event names; `inject_context` returns `user.*` paths. |
| `packages/compiler/src/platform/ir/validate-ir.ts` | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`, `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE`, `TOOL_CONTEXT_ACCESS_UNDECLARED_MEMORY`, `MISSING_PARAM_DESCRIPTION`. |
| Reference: `flow.mdx` (GATHER in flow, CORRECTIONS, AWAIT_ATTACHMENT, SECURE_INPUT, ON_ERROR), `gather.mdx`, `memory-and-constraints.mdx`, `tools.mdx` | Syntax and documented behavior. |
| Existing articles | `build-claims-appeals-case-flows`, `build-order-return-refund-flows`, `build-account-servicing-agent`, `collect-sensitive-pii-fields`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Long form as a `FLOW` with one `GATHER` step per section | yes | IR `about_you`, `employment`, `loan_details`; compile pass | covered |
| Short request as a reasoning agent with top-level `GATHER` and tool `confirm: always` | yes | `reasoning-variant.abl` compile pass, 0 warnings | covered (variation) |
| Sensitive field in a flow step (`sensitive`, `transient`, `pii_type`, `validate`) | yes | IR `about_you` gather keeps all five properties | covered; masking details linked |
| Field validation by regex, enum, type | yes | IR: pattern, enum, intrinsic validation | covered |
| Document upload with `AWAIT_ATTACHMENT` (category, required, timeout, `ON_TIMEOUT`) | yes | `await-attachment-executor.ts`; IR `income_proof` | covered |
| Consent as a gathered boolean plus constraint before the check | yes | Constraint IR `check_eligibility` checkpoint, `goto_step consent` | covered |
| Eligibility via tool with three-way decision | yes | IR `eligibility` `on_result` | covered |
| Hard rules as `REQUIRE ... BEFORE calling` | yes | Constraint IR for both tools | covered |
| Confirmation by gathered boolean in a flow | yes | IR `confirm`, `decide` | covered |
| Tool `confirm` on a flow `CALL` | no | Batch-1 verified fact | covered as mistake row |
| Save and resume via draft tool | yes | IR `resume_check`; `checkGatherComplete` probe | covered |
| Save and resume via persistent user memory (`PATH` load + `remember`) | yes (code trace; not run) | `memory-integration.ts` `loadPathsFromStore`, `initializeActivatedAgentMemory`, `evaluateRememberAfterStateChange`; `memory-executor.ts` `resolveStoreValue`; `memory-variant.abl` compile pass | covered (variation, Block 7) |
| Submit via HTTP tool, then async workflow tool | yes | `parseToolFile` pass; tool contract compile pass | covered |
| One async workflow for submit and underwrite | yes | `workflow-variant.tools.abl` parse pass | covered (variation) |
| Sync workflow tool for fast checks | yes | Reference `tools.mdx` | linked via claims article, not repeated |
| Read async result by `RESULT_AS` / status tool | yes | Claims article evidence | linked |
| Escalation to loan officer from flow (`THEN: ESCALATE`, `ON_ERROR THEN: ESCALATE`) | yes | IR `on_error` `then: escalate`; `ESCALATE` block with routing | covered |
| Escalation trigger on the supervisor | yes | Supervisor compiles | covered |
| `CORRECTIONS: true` on a section step | yes | Compile pass of a temp copy (`corr.abl`) | covered (prose) |
| `activation` / `depends_on` conditional questions | yes | Reference `gather.mdx`; linked article | covered (prose, linked) |
| `SECURE_INPUT` for card or bank numbers by voice | yes | Reference; `pci-secure-input-demo` | covered (prose) |
| Identity gate from `session.identityTier` | yes | Batch-1 account-servicing evidence | covered; verification agent linked |
| `ON_ERROR` with a step name as `THEN` | no | IR shows `then: continue` for a step name | covered as mistake row |
| Multi-applicant, co-borrower, document OCR, e-signature | gap | Not tested | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading: attachment executor, gather completeness, constraint IR | covered | No live session (G1) |
| Required companion resources identified | Three agents defined; tools bound in a tool file; `loan_desk`, `loan_officers`, `loan-underwriting`, origination API named as project-local | covered | None |
| Referenced variables have sources | "Variable sources" list in article | covered | None |
| Fallback/failure/ambiguity behavior verified | IR: `on_error` on every `CALL`; unknown decision goes to refer; timeout, mismatch, declined consent | covered | Partial failure after submit (underwriting does not start) escalates; no rollback |
| Customer verification path defined | 13-case verification list (case 13 checks `user.loan_draft` in a trace) | covered | None |
| Production readiness checklist included | Checklist section | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Loan_Supervisor` | full-document | `validateABL` with blocks 2-3 | pass | none | kept |
| Block 2 `Loan_Application_Agent` | full-document | same, plus IR inspection | pass | `W801` x2 (`customer_id`, `income_proof_id`) | kept; justified below |
| Block 3 `Application_Status_Agent` | full-document | same | pass | `W801` (`customer_id`) | kept; justified below |
| Block 4 Project Tools | full-document (tool file) | `parseToolFile` | pass | none | kept |
| Block 5 `Loan_Intake_Reasoning_Agent` | full-document | `validateABL` alone | pass | none | kept |
| Block 6 workflow tool | section-snippet (tool file) | `parseToolFile` | pass | none | kept |
| Block 7 `Loan_Draft_Memory_Agent` | full-document | `validateABL` alone | pass | none | kept |

Iterations fixed before final:

- `MISSING_PARAM_DESCRIPTION` (18): added `params` descriptions, including on hidden parameters.
- `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` (3): removed the `section` parameter from `save_draft`; made `income_proof_id` and `application_id` hidden runtime parameters.
- `TOOL_CONTEXT_ACCESS_UNDECLARED_MEMORY` (1) and `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE` (1): declared `income_proof_id` in `MEMORY` as `READONLY: true`.
- Silent trap: `ON_ERROR ... THEN: <step name>` compiled to `then: continue`. Replaced with `THEN: CONTINUE` and a step-level `THEN`.
- Step `load_draft` renamed `resume_check` to avoid sharing the tool name.

Justified warnings: `W801` fires for variables filled only by `PASS` (`customer_id`) or by `AWAIT_ATTACHMENT` (`income_proof_id`). The compiler does not count those writers. Both are listed in the article.

No `STANDARD_EXPRESSION_SEMANTICS_CHANGED`: the flow uses only equality tests.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Probed `checkGatherComplete`; read attachment executor; found the `ON_ERROR THEN` trap in IR | 4 |
| Depth of conceptual explanation | 4 | Decision table, draft-contents table, sync/async table | 4 |
| Readability and usability | 3 | Step table, variable-source list, short sentences | 4 |
| Coverage of examples | 3 | Added reasoning, workflow, and persistent-memory variants; validated 7 blocks | 4 |
| Search and discovery quality | 4 | Troubleshooting by symptom and error code | 4 |
| Completeness of workflow and failure modes | 3 | Timeout, mismatch, consent decline, decline, refer, tool failure rows | 4 |
| Customer/partner self-service readiness | 4 | Project-local assumptions named; no repo paths | 4 |
| Scenario comprehensiveness | 3 | Variations for correction, conditional fields, memory draft, secure input | 4 |
| Article completeness | 4 | All template sections present | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | IR, validators, attachment executor, gather completeness, memory tests, six examples. |
| Searched synonyms and neighbors? | pass | `AWAIT_ATTACHMENT`, `SECURE_INPUT`, `remember`, `recall`, `CORRECTIONS`, `activation`, `sensitive`, `transient`, `consent_*`. |
| Every authoring style covered? | pass | Flow, reasoning agent, one-workflow submit, memory draft (Block 7, code trace only; article and checklist say it was not run live). |
| Optional vs required distinguished? | pass | Constraints called a backstop; variations marked optional. |
| Reasoning-layer guidance explained? | pass | Reasoning variant explains `confirm: always` and `immutable`. |
| Preferred pattern not the only one? | pass | Four variations and two prose options. |
| Another code-supported way? | pass | Tool `process.before.require` and consent properties (see retirement example) are covered by linked articles. |
| Evidence if asked "all scenarios"? | pass | Variant map above, with gaps. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Draft excludes PII, consent, upload; hard rules as constraints; read-only result fields; `ON_ERROR` trap documented; memory variant limits stated; checklist flags the unrun memory resume. | Live run of resume, upload timeout, and `user.loan_draft` SET (G1, G2, G5). |
| Senior content writer | ready | Decision table first, step table, short sentences. | Article is long. Allowed for a composite pattern. |
| Product manager/customer enablement | ready | 12-case verification, checklist with retention and dedup items, troubleshooting by symptom. | None. |

## Known gaps

- G1: No live session. Confirm in a project that a resumed session skips filled fields, that `save_draft` omits unset optional parameters, and that `ESCALATE` reaches `loan_officers`.
- G2: `SET` of a null draft field (a section the customer never finished) relies on the null counting as missing. The `checkGatherComplete` probe confirms the test. The `SET` write of null was not run.
- G3: The upload timeout fires only on the next customer message. A customer who stays silent keeps the pending state until a new session starts at `resume_check`.
- G4: `save_draft` and `load_draft` use the `{customer_id}` path placeholder. How the HTTP binding builds the body (path parameter excluded or not) was not tested. The claims article uses the same form.
- G5 (restated, mostly closed): persistent-memory draft traced in code, not run. Vitest cannot run in this checkout (workspace packages such as `@agent-platform/analytics-clickhouse` and `pipeline-engine/alerts/client` are not built; even the existing `memory-integration.test.ts` fails to load). A temporary probe was created, failed on import, and deleted. `git status` in the code repo shows no changes. Trace results:
  1. Load: `loadPersistentDefaults` -> `loadPathsFromStore` reads declared `user` paths (`ACCESS` not `write`) with `getMany` and writes each with `applyMemorySessionValue` -> `applySessionAssignment`. The value is stored under the flat key `user.loan_draft` and under a nested alias (`setNestedValueAlias`), so `user.loan_draft.full_name` resolves by either route. A missing fact leaves the path unset.
  2. Timing: entry agent: `initializeAllMemory` is awaited in session init (`runtime-executor.ts` ~13231) before the first turn. Handoff target: `activateAgentThread` awaits `initializeActivatedAgentMemory` (`agent-activation-context.ts` ~211), which calls `loadPersistentDefaults`, before the target runs. `session:start` RECALL runs only in `initializeAllMemory` (entry agent), not at handoff activation. So the example relies on the `PATH` declaration, not on `recall`.
  3. Write: flow steps call `evaluateRememberAfterStateChange`. `evaluateRememberTriggers` uses `evaluateSimpleCondition` (single `IS SET`, `IS NOT SET`, one comparison, or truthy; no `AND`). `resolveStoreValue` builds a composite object and skips unset fields. The write replaces the whole object.
  4. Compile: `memory-variant.abl` has 0 errors and 0 warnings. No persistent-path access or producer warning.
  5. Dotted reads such as `user.name` in `SET` and `COALESCE` are used in `examples/banknexus` and shown in the memory reference.
  Remaining unverified: a live run of the flow `SET` from `user.loan_draft.<field>` and the `IS SET` test on the object. Needs a built checkout.
- G6: Multi-applicant, e-signature, and OCR are out of scope.

## Doc bugs and discrepancies

- Reference `flow.mdx` (ON_ERROR) lists `THEN` values only in prose tables for `llm_error`. For a `tool_error` step handler, `THEN: <step name>` is silently read as `CONTINUE`. No warning. Worth a note or a diagnostic.
- Reference `flow.mdx` `AWAIT_ATTACHMENT` says `ON_TIMEOUT` is the "step to transition to if the upload times out". It does not say the check runs only when the customer sends another message. Code: `await-attachment-executor.ts` State 2.
- Reference `memory-and-constraints.mdx` says `recall` loads facts at `session:start`. Code: `session:start` RECALL runs for the entry agent only. A handoff target loads declared persistent paths at activation instead. Worth a note.
- `W801` does not count `AWAIT_ATTACHMENT` or `PASS` as writers. Noisy for this pattern.
- Absolute URLs added: `https://loans.example.com/api/...` placeholders in Block 4 (project-local, example domain).

## Re-run after Block 7 (2026-12-20)

Scorecard, red-team, and persona tables above were re-scored against the updated draft. All criteria stay at 4 or higher. Wording check: the article claims only documented memory behavior for Block 7. The checklist and verification case 13 tell the reader to confirm the `SET` from `user.loan_draft` in a trace. Block 7 is in the scenario map and the example validation table.
