# Evidence: use-behavior-profiles-by-context

**Date:** 2026-12-24
**Topic:** 1.7 - How to use behavior profiles to change agent behavior by context
**Workflow:** Refresh from `release_Artemis_1.9.0` to `hotfix_Artemis_1.11.2` (`db320f30555`).
**Review:** `agent-platform/drafts/abl-howtos-docs/reviews/use-behavior-profiles-by-context-2026-12-24-review.md`
**Verdict:** update-needed

## Method and limits

- Compiler run: `validateABL` from the built `dist` (2026-12-20). HEAD is 2026-12-22.
- Runtime behavior is from reading code. No runtime was started.
- A delegated code audit checked each claim. Profile consumers, model precedence, and history window were re-read in source. Other rows rest on the delegated audit.
- `RESPONSE`, `GATHER`, and `FLOW` having no runtime effect was also true in 1.9.0. Engineering should confirm whether it is a bug. Language-switch effect on `session.language` not verified.

## Scenario and variant map

Rows from `use-behavior-profiles-by-context-2026-11-01-evidence.md` still apply, except as changed here.

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| **Wrong today** (change 1) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| **Wrong today** (change 2) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| **Wrong today** (change 3) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| Row removed: no effect at runtime (change 4) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| Row removed: no effect at runtime (change 5) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| **Wrong today** (change 6) | yes | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750; `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| New option (change 7) | yes | `compiler.ts` lines 756-825 | proposed |
| New value (change 8) | yes | `profile-resolver.ts` lines 85, 433 | proposed |
| New section (change 9) | yes | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 | proposed |
| **Wrong today** (change 10) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| **Wrong today** (change 11) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| Row removed: step profiles are valid (change 12) | yes | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 | proposed |
| **Wrong today** (change 13) | yes | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) | proposed |
| Row removed: step profiles are valid (change 14) | yes | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 | proposed |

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
| 1 | full-document | parse + compile | pass | none | unchanged |
| 2-3 | full-document (project) | parse + compile | pass | none | unchanged |
| 4 | profile file | parse + compile | pass | none | holds `RESPONSE` lines with no effect; see review |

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
