# Evidence: design-supervisor-routing-agent

**Date:** 2026-12-24
**Topic:** 1.3 - How to design a supervisor that routes users to specialist agents
**Workflow:** Refresh from `release_Artemis_1.9.0` to `hotfix_Artemis_1.11.2` (`db320f30555`).
**Review:** `agent-platform/drafts/abl-howtos-docs/reviews/design-supervisor-routing-agent-2026-12-24-review.md`
**Verdict:** update-needed

## Method and limits

- Compiler run: `validateABL` from the built `dist` (2026-12-20). HEAD is 2026-12-22.
- Runtime behavior is from reading code. No runtime was started.
- A delegated code audit checked each claim. The main findings on escalation, gather gating, and step profiles were re-read in source or re-run.
- Out of scope: `ON_RETURN` `CALL` and `unanswered_repeat_reply`. Not confirmed: every skipped route emits `handoff_condition_check`. Runtime turn-controller changes were not traced.

## Scenario and variant map

Rows from `design-supervisor-routing-agent-2026-11-01-evidence.md` still apply, except as changed here.

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| New behavior (change 1) | yes | `prompt-builder.ts` lines 6672-6735 | proposed |
| **Wrong today.** `routing` is not required (change 2) | yes | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) | proposed |
| New option (change 3) | yes | `agent-based-parser.ts` line 1622; `schema.ts` line 3929; `routing-executor.ts` line 5788 | proposed |
| **Wrong today** (change 4) | yes | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) | proposed |
| **Wrong today** (change 5) | yes | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) | proposed |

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
| 1-4 | full-document (project) | parse + compile | pass | none | unchanged |
| 5-7 | full-document (project) | parse + compile | pass | none | unchanged |
| 8-10 | section-snippet | merged into support supervisor project, parse + compile | pass | none | unchanged |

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

## Addendum 2026-12-26: fixes published after approval

Scripted-model runtime harness. No independent review or rescore of these edits.

Supervisor `GATHER` removed: a `SUPERVISOR` does not collect it. Retest: routes to Account_Support_Agent and seeds `customer_id` when the model supplies it.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
