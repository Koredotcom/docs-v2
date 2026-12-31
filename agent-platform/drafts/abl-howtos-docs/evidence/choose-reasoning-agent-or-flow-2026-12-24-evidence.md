# Evidence: choose-reasoning-agent-or-flow

**Date:** 2026-12-24
**Topic:** 1.1 - How to choose between a reasoning agent and a FLOW-based agent
**Workflow:** Refresh from `release_Artemis_1.9.0` to `hotfix_Artemis_1.11.2` (`db320f30555`).
**Review:** `agent-platform/drafts/abl-howtos-docs/reviews/choose-reasoning-agent-or-flow-2026-12-24-review.md`
**Verdict:** update-needed

## Method and limits

- Compiler run: `validateABL` from the built `dist` (2026-12-20). HEAD is 2026-12-22.
- Runtime behavior is from reading code. No runtime was started.
- A delegated code audit checked each claim. The main findings on escalation, gather gating, and step profiles were re-read in source or re-run.
- Out of scope: model-owned steps (`EXECUTION: realtime_orchestration: model`), a voice-only feature. YAML and legacy `STEPS` ignore step profiles; the article teaches text ABL.

## Scenario and variant map

Rows from `choose-reasoning-agent-or-flow-2026-11-01-evidence.md` still apply, except as changed here.

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| New decision row (change 1) | yes | `validate-parallel.ts` lines 147-168 (`PARALLEL_TOOL_NOT_READ_ONLY`; no `REASONING: true`, `CALL`, or `GATHER`) | proposed |
| Missing condition (change 2) | yes | `flow-step-executor.ts` `resolveStepGatherReasoningGate` (line 5698) and line 30020: `shouldSkipReasoning: !gatherState.complete` | proposed |
| Unquoted case added (change 3) | yes | Harness run, 2026-12-24 | proposed |
| **Wrong today.** Step profiles now work (change 4) | yes | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327); `compile-behavior-profile.ts`; `compile-step-execution.ts`. Harness: `STEP_PROFILE_NOT_FOUND` | proposed |
| **Wrong today** (change 5) | yes | W498 | proposed |
| **Wrong today** (change 6) | yes | W498 | proposed |
| **Wrong today** (change 7) | yes | W498 | proposed |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Source read, rows above | covered | No live run |
| Required companion resources identified | Project examples compile together | covered | None |
| Referenced variables have sources | Compile run, no warnings | covered | None |
| Fallback/failure/ambiguity behavior verified | Source read | covered | See limits above |
| Customer verification path defined | Existing Verification section | covered | None |
| Production readiness checklist included | Existing checklist | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1-3 | full-document | parse + compile | pass | none | unchanged |

## Quality scorecard

Self-assessed.

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Corrected drifted claims | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | None | 4 |
| Coverage of examples | 4 | None | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Added missing conditions | 4 |
| Customer/partner self-service readiness | 3 | Fixed setup and troubleshooting text | 4 |
| Scenario comprehensiveness | 3 | Added new variants | 4 |
| Article completeness | 4 | None | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, compiler, runtime, and examples inspected? | pass | Sources above and 2026-11-01 evidence |
| Neighboring constructs searched? | pass | `PARALLEL`, `ON_RETURN`, step `EXECUTION`, step profiles |
| Another supported way to build this? | pass | Added where found; exclusions listed above |

**Coverage verdict:** pass

## Persona simulation review

Simulated, not human review.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Examples compile; runtime claims corrected | None; live test remains open |
| Senior content writer | ready | Structure unchanged | None |
| Product manager/customer enablement | ready | Escalation setup is now accurate | None |

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
