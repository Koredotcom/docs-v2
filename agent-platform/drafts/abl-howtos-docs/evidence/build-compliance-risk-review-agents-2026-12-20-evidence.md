# Evidence: build-compliance-risk-review-agents

**Date:** 2026-12-20
**Topic:** 23.10 - How to build compliance, fraud, and risk review agents
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-compliance-risk-review-agents-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)
**Workflow:** New article. Composite pattern. Building blocks link to existing HowTos.

## Validation harness

- Compile: `node scratchpad/h/v.mjs` over four files together (`blk1`-`blk4`, re-extracted from the draft): 0 errors, 2 warnings (both `STANDARD_EXPRESSION_SEMANTICS_CHANGED`, expected: `risk.score >= 80` and `>= 50`; a missing score is caught first by `risk.score IS NOT SET`).
- Snippets: the `llm_check` snippet and the tool-input/handoff/`fix` snippet were each placed in the full intake agent and validated with the other three files: 0 errors, same 2 warnings. Snippet text is a substring of the harness file.
- Block equality: the four `abl` blocks in the draft were re-extracted and compared to the validated files (4 of 4 byte-equal after trim).
- IR probe (`a2310/ir.mjs`): flow steps, `record_review` params (`recommendation`, `risk_band` = `defaultSource: runtime`), constraint checkpoint `tool_call`/`record_review`, guardrails with kinds and actions, `escalation` routing, supervisor rules and order.
- Runtime check of guardrail checks (`a2310/g.mjs`, `g3.mjs`): compiled guardrails run through the real `Tier1Evaluator`. 17 of 17 cases gave the expected result (escalate, block, redact, fix, pass; `tool_name` scoping; `tool_input`, `handoff`).
- Not run: a live session, `llm_check`, flow `tool_output` redaction end to end, `session.user_role` routing.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/guardrails/agents/*.abl`, `README.md` | Guardrail shapes, actions. Its `abl.contains_pii` + `redact` confirms check-true = violation. |
| `examples/DisputeTransaction`, `banknexus`, `ai4h-payer` | Consulted. Old-style constraint/tool forms. Not copied. |
| `packages/compiler/src/platform/guardrails/tier1-evaluator.ts` | `true` = violation; errors fail open. |
| `packages/compiler/src/platform/constructs/cel-functions.ts` | Registered helpers: `abl.contains_pii`, `detect_pii`, `redact_pii`, `matches_pattern`, `not_matches_pattern`, `length`, and others. |
| `packages/compiler/src/platform/constructs/guardrail-context.ts` | Variables `input`, `output`, `text`, `tool_name`; `content` only with `guardrail_builtins`. |
| `packages/compiler/src/platform/guardrails/tier3-evaluator.ts`, `builtin-templates.ts` | LLM score vs `threshold`; templates are policy `additionalGuardrails`, not ABL-authored. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (15140-15330) | `tool_output` guardrails run on flow `CALL`; redacted JSON replaces the result. |
| `reasoning-executor.ts` (17349, 28331), `flow-input-guardrails.ts` (535-585) | Guardrail `escalate` dispatches a real escalation; no `ESCALATE` block keeps the block. |
| `packages/shared-kernel/src/constants/trace-event-registry.ts` | Event names used in the audit table. |
| Reference: `guardrails.mdx`, `memory-and-constraints.mdx`, `gather.mdx`, `tools.mdx` | Cross-checked. |
| Existing articles | `choose-constraints-or-guardrails`, `escalate-to-human`, `collect-sensitive-pii-fields`, `route-by-role-channel-language-state`, `build-order-return-refund-flows`, `build-claims-appeals-case-flows`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Read-only evidence and scoring tools (`effect: read_only`) | yes | IR effects on `get_case`, `get_evidence`, `score_risk` | covered |
| Deterministic rule branch before scoring (`ON_RESULT`) | yes | IR `apply_rules` | covered |
| Threshold banding in the flow | yes | IR `classify`, `set_*`; `IS NOT SET` guard | covered |
| Reasoning step limited to one read-only tool (`AVAILABLE_TOOLS`) | yes | IR `available_tools: [get_case]`. `[]` parses as a tool named `[]`, so it was not used. | covered |
| Fixed fallback when a reasoning step runs out (`MAX_ATTEMPTS` + `ON_EXHAUSTED`) | yes | Compile error `INVALID_FLOW_STEP_ATTEMPT_CONTRACT` without both | covered |
| Reviewer approval as a gathered answer, constraint backstop | yes | IR constraint, checkpoint `tool_call`/`record_review` | covered |
| Tool-level confirmation (`confirm`) in a flow `CALL` | no | Brief fact (no gate in flow executor) | covered (`confirm: never` explained) |
| No adverse-action tool | yes (design) | Tool list in IR | covered |
| Hidden runtime params from `READONLY` memory | yes | IR `defaultSource: runtime`; `W`-free compile | covered |
| Guardrail `input`: `escalate`, `block`, `redact` | yes | `Tier1Evaluator` run; `reasoning-executor.ts` 17349 | covered |
| Guardrail `output`: `block`, `redact`, `fix` (`redact_pii`) | yes | `Tier1Evaluator` run | covered |
| Guardrail `tool_output` on flow `CALL`, `redact` | yes | `flow-step-executor.ts` 15149-15300; evaluator run | covered |
| Guardrail `tool_input`, `handoff` | yes | Evaluator run; compile | covered (variation) |
| Guardrail `both`, `severity_actions`, `reask`, streaming | yes (reference, parser) | `guardrails.mdx`; parser properties | covered (table, not run) |
| Tier 2 provider guardrail | yes (reference) | Needs a registered provider | covered (one line, not run) |
| Tier 3 `llm_check` | compiles | Not run live | covered (variation, labeled) |
| Built-in injection templates | yes, via project policy only | `builtin-templates.ts` header | not used; own pattern written |
| Guardrail `escalate` starts a real escalation, needs `ESCALATE` block | yes | `flow-input-guardrails.ts` 535-585; `reasoning-executor.ts` | covered |
| Constraint `ESCALATE` reaches a person | no (marks only) | Brief fact | covered (mistake row) |
| Flow `THEN: ESCALATE` terminal | yes | IR `mandatory_referral` | covered |
| Prompt-only `ESCALATE` trigger | yes | IR; `escalate-to-human` | covered; model-judged (G3) |
| Audit via trace events | yes | `trace-event-registry.ts` | covered |
| PII: guardrail redaction, `sensitive` fields, project PII protection, `SECURE_INPUT` | yes | Reference, linked article | covered (table, links) |
| Role routing from session | yes | Existing article | covered (G4) |
| Constraint keywords `RESTRICT`, `LIMIT`, `WARN`, `MAX_REPEATS` | yes | `memory-and-constraints.mdx` | not covered. Article uses `REQUIRE ... BEFORE calling`. Linked article covers the rest. |
| Second approver (four-eyes) | gap | `case_record` visibility to a constraint not verified | out of scope: case system's job |
| Regulatory filing, case-system approval | gap | Outside ABL | out of scope |
| Multi-case sessions | gap | Not inspected | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Guardrail checks run in `Tier1Evaluator` (17 cases). Flow steps, constraint, params checked in IR. `tool_output` redaction on flow `CALL` read in code. | covered | No live session (G1). |
| Required companion resources identified | Five project-local tools, `risk_desk` connection, queues `compliance_review` and `fraud_intake`, `session.user_role` named as assumptions. | covered | None. |
| Referenced variables have sources | "Variable sources" list. `case_record`, `evidence`, `risk` are tool outputs. | covered | None. |
| Fallback/failure/ambiguity behavior verified | `lookup_failed`, `incomplete`, `score_failed`, record failure, missing score, narrate exhaustion, guardrail check error (fails open). | covered | `ESCALATE` unreachable case relies on linked article. |
| Customer verification path defined | 17-row verification table plus trace checks. | covered | None. |
| Production readiness checklist included | 11 items. | covered | None. |

## Example validation

Command: `cd scratchpad/a2310 && node ../h/v.mjs blk1.abl blk2.abl blk3.abl blk4.abl` (blocks extracted from the draft). Snippets: the full intake agent with the snippet added, validated with the other three agents.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Risk_Supervisor` | full-document | `validateABL` with blocks 2-4; IR check of rules | pass | none | kept |
| Block 2 `Case_Review_Agent` | full-document | same run; IR of flow, tools, constraint | pass | 2 x `STANDARD_EXPRESSION_SEMANTICS_CHANGED` (`risk.score >= 80`, `>= 50`) | kept. Justified: republish notice. A missing score is caught by `risk.score IS NOT SET` first. |
| Block 3 `Suspicious_Activity_Agent` | full-document | same run; evaluator run of all 5 guardrails | pass | none | kept |
| Block 4 `Live_Agent` | full-document | same run | pass | none | kept |
| Block 5 `llm_check` guardrail (yaml fence) | section-snippet | Added to the intake agent, project validated | pass | same 2 warnings as block 2 | kept. `llm_check` not run live (G1). |
| Block 6 tool_input, handoff, `fix` guardrails (yaml fence) | section-snippet | Added to the intake agent, project validated; 5 evaluator cases | pass | same 2 warnings | kept |

Count: 6 blocks. 6 pass, 0 fail. 4 full-document, 2 section-snippet, 0 illustrative-fragment. Blocks 5 and 6 use a `yaml` fence in the draft.

Fixed during drafting: `INVALID_FLOW_STEP_ATTEMPT_CONTRACT`, `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`, `SET_QUOTED_VALUE_READ_AS_PATH`, `W801`.

## Negative controls and traps

| Control | Result |
| ------- | ------ |
| Unprefixed helper (`not_contains_pii(input)`) in a `check` | Compiles with no new warning. Evaluation errors "no matching overload". The check passes (fail open). |
| Inverted check (`abl.not_matches_pattern`) | Compiles silently. Blocks safe text. |
| `AVAILABLE_TOOLS: []` | IR holds a tool named `[]`. Replaced by `[get_case]`. |
| Quoted literals in an `ON_RESULT` `SET` | `SET_QUOTED_VALUE_READ_AS_PATH`. Moved to step-level `SET`. |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Ran compiled guardrails through `Tier1Evaluator`. Read flow `tool_output` and escalate paths. Added negative controls. Live behavior and `llm_check` remain unverified. | 4 |
| Depth of conceptual explanation | 4 | Added when-to-use and when-not-to-use. Decision table covers rule, score, band, narrative, decision, adverse action. | 4 |
| Readability and usability | 4 | Tables per layer. Kept explanations short after each file. | 4 |
| Coverage of examples | 3 | Added a `tool_input`/`handoff`/`fix` snippet and a control table. Both snippets validated. | 4 |
| Search and discovery quality | 4 | Title and headings use compliance, fraud, risk, guardrails, PII, audit trail, escalation. | 4 |
| Completeness of workflow and failure modes | 3 | Added the `record_review` failure row to verification. All flow failure paths have a step. | 4 |
| Customer/partner self-service readiness | 4 | No repo paths. Assumptions named. Verification uses test conversation and trace. | 4 |
| Scenario comprehensiveness | 3 | Added other guardrail controls and a tool/handoff snippet. Constraint keywords beyond `REQUIRE` and four-eyes are left out with reasons (see map). | 4 |
| Article completeness | 4 | All template sections present. | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass | Source table: parser keys, compiler guardrail modules, runtime executors, `examples/guardrails`, `DisputeTransaction`, `banknexus`, `ai4h-payer`. Test files in `packages/core/src/__tests__` were listed, not read line by line. |
| Did I search synonyms and neighbors? | pass | `GUARDRAILS`, `CONSTRAINTS`, `ESCALATE`, `pii`, `redact`, `sensitive`, `secure_input`, `pii_access`, `tool_output`, `handoff`, trace events. |
| Did I identify every authoring style, shorthand, alias, default, fallback? | fix-needed, now pass | `type:` is an alias of `kind:` and `msg:` of `message:` in the parser; not mentioned in the article by design (use `kind`, `message`). Default `kind` is `output` and default `action` is `warn`: linked article covers them. |
| Did I separate optional helpers from required config? | pass | `ESCALATE` block is required for `escalate` guardrails and flow terminals; stated. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | `LIMITATIONS` are guidance, not enforcement; `narrate` goal limited by tool list. |
| Did I avoid making a preferred pattern the only pattern? | pass | Variations: LLM check, provider check, policy-owned rules, fail mode, other controls. |
| Could a customer build this another code-supported way I did not mention? | pass | Built-in templates via project policy, `pii_access` on tools, and `RESTRICT`/`MAX_REPEATS` constraints are not covered. Recorded as out of scope in the map. |
| What exact evidence would I show if asked "are you not considering all scenarios"? | pass | Scenario map above with a row per variant and a reason for each gap. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | The agent has no adverse-action tool. The score and band are deterministic. Hidden runtime params protect the recommendation. Checks were run in the real evaluator. | Run once on a live project to close G1 and G4. |
| Senior content writer | ready | Answer-first opening. Tables for decisions, guardrails, audit. Each file followed by a short explanation. | Long for a composite article (about 600 lines with code). Acceptable for the pattern. |
| Product manager/customer enablement | ready | Names every project-local assumption. 17-row verification. 11-item checklist. | Add a link to a workflow or PII-protection HowTo if one is published. |

## Known gaps

- G1: No live session. `llm_check`, flow `tool_output` redaction, and `user_role` routing are code-read only.
- G2: Thresholds 80 and 50 are examples.
- G4: `session.user_role` routing relies on the existing HowTo. Role values come from your channel or SDK. Not run.
- G3: A plain-language `ESCALATE` trigger is model-judged, not deterministic.

## Doc discrepancies (code vs reference)

1. `guardrails.mdx` examples write `check` as a pass condition (`not_contains_blocked_words(input)`, `length(output) < 10000`). Code: `true` = violation. Verified with `Tier1Evaluator`.
2. Reference examples use helpers that do not exist or lack the `abl.` prefix (`not_contains_ssn`, `toxicity_score`, `not_matches_pattern(input, ...)`, `length(...)`). Evaluation errors with "no matching overload". The check then passes (fail open). The compiler gives no warning for an unprefixed helper or an inverted check.
3. `guardrails.mdx` lists "built-in guardrail templates" without saying they attach through project policy `additionalGuardrails`, not an ABL line.
4. Reference `redact` row says content is replaced with a marker; for `tool_output` the runtime parses the result as JSON and keeps the original if it is not valid JSON.
5. Existing `examples/guardrails` uses `provider: your_registered_safety_provider` placeholder.

## Absolute URLs

None added.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
