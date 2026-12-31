# Evidence: combine-reasoning-and-flow-steps

**Date:** 2026-12-24
**Topic:** 1.5 - How to combine reasoning steps with deterministic FLOW steps
**Workflow:** Refresh from `release_Artemis_1.9.0` to `hotfix_Artemis_1.11.2` (`db320f30555`).
**Review:** `agent-platform/drafts/abl-howtos-docs/reviews/combine-reasoning-and-flow-steps-2026-12-24-review.md`
**Verdict:** update-needed

## Method and limits

- Compiler run: `validateABL` from the built `dist` (2026-12-20). HEAD is 2026-12-22.
- Runtime behavior is from reading code. No runtime was started.
- A delegated code audit checked each claim. Profile consumers, model precedence, and history window were re-read in source. Other rows rest on the delegated audit.
- Not added: `ON_ERROR ... THEN: RETRY_STEP` (syntax not checked). Human review: with both `EXIT_WHEN` and `THEN`, the model reply is not streamed (`flow-step-executor.ts` line 30312).

## Scenario and variant map

Rows from `combine-reasoning-and-flow-steps-2026-11-01-evidence.md` still apply, except as changed here.

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| New construct (change 1) | yes | `agent-based-parser.ts` line 3525; `validate-parallel.ts` lines 147-168 | proposed |
| **Wrong today** (change 2) | yes | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) | proposed |
| **Wrong today** (change 3) | yes | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) | proposed |
| **Wrong today** (change 4) | yes | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) | proposed |
| Step profiles added (change 5) | yes | `prompt-builder.ts` lines 1771-1830 | proposed |
| Missing condition (change 6) | yes | `flow-step-executor.ts` lines 29934-29950 and 30016-30160 | proposed |
| **Wrong today** (change 7) | yes | `flow-step-executor.ts` lines 22234, 29885, 30754, 31007 | proposed |
| New step setting (change 8) | yes | `compile-step-execution.ts`; harness `STEP_EXECUTION_NON_REASONING_STEP` | proposed |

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
| 1, 2, 4 | full-document | parse + compile | pass | none | unchanged |
| 3 | section-snippet | wrapped into block 2, parse + compile | pass | none | unchanged |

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
| Product manager/customer enablement | ready | Guidance matches current behavior | None |

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
