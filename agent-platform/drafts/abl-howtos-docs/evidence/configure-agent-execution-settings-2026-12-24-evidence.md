# Evidence: configure-agent-execution-settings

**Date:** 2026-12-24
**Topic:** 1.8 - How to configure model, timeout, and execution settings for an agent
**Workflow:** Refresh from `release_Artemis_1.9.0` to `hotfix_Artemis_1.11.2` (`db320f30555`).
**Review:** `agent-platform/drafts/abl-howtos-docs/reviews/configure-agent-execution-settings-2026-12-24-review.md`
**Verdict:** update-needed

## Method and limits

- Compiler run: `validateABL` from the built `dist` (2026-12-20). HEAD is 2026-12-22.
- Runtime behavior is from reading code. No runtime was started.
- A delegated code audit checked each claim. Profile consumers, model precedence, and history window were re-read in source. Other rows rest on the delegated audit.
- Not added: `remember_flow_opening` and `preserve_reply_boundaries` (the built compiler predates them, so not validated). `token_budget`: no runtime reader found. Studio name for channel recovery not checked.

## Scenario and variant map

Rows from `configure-agent-execution-settings-2026-11-01-evidence.md` still apply, except as changed here.

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| **Wrong today** (change 1) | yes | `llm/model-recovery.ts` lines 346-372; `session-llm-client.ts` line 4821 | proposed |
| New and changed settings (change 2) | yes | `compile-conversation-history-window.ts`; `flow-step-executor.ts` lines 1329, 21014, 22583; `schema.ts` lines 2220, 2261; `execution-prompt-cache.ts` | proposed |
| **Wrong today** (change 3) | yes | `llm/model-recovery.ts`; `llm/request-controls-policy.ts` lines 40-200 | proposed |
| **Wrong today: reversed** (change 4) | yes | `llm/model-resolution.ts` lines 2996-3003, 3766-3775, 5947-5964; test `ABLP-3174` at line 8645 | proposed |
| New feature (change 5) | yes | `step-execution-block.ts`; `compile-step-execution.ts`; `model-resolution.ts` lines 3720-3750 | proposed |
| **Wrong today** (change 6) | yes | `model-resolution.ts`; `agent-based-parser.ts` line 12471 | proposed |
| **Wrong today** (change 7) | yes | `llm/model-recovery.ts` | proposed |
| Row removed: the setting now works (change 8) | yes | `compile-conversation-history-window.ts` | proposed |
| **Wrong today** (change 9) | yes | `llm/model-recovery.ts` | proposed |
| **Wrong today** (change 10) | yes | `llm/model-resolution.ts` lines 2834-2853 | proposed |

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
| Product manager/customer enablement | ready | Guidance matches current behavior | None |

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
