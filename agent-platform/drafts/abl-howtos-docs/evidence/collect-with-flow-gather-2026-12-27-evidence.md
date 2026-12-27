# Evidence: collect-with-flow-gather

**Date:** 2026-12-27
**Topic:** 6.2 - How to collect information inside a FLOW step
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/collect-with-flow-gather-2026-12-27-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2`.
**Workflow:** Refresh.

## Method

- Parse and compile with current source (`scratchpad/harness/validate.mts`).
- Runtime runs through `RuntimeExecutor` with a scripted extraction model (`scratchpad/collect-with-flow-gather/*.mts`). Source aliases replace stale `dist/`. No real model, channel, database, or agent desktop.

## Source inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/services/execution/gather-utils.ts` | `isGatherFieldExtractionEligible`: optional fields need pattern, infer, extract_only, or strategy |
| `apps/runtime/src/services/execution/flow-step-executor.ts` | `trackValidationRetries`, re-ask prompt choice, corrections at `THEN` target |
| `packages/compiler/src/platform/ir/compiler.ts` | Validation rule lowering with `retry_prompt`, `max_retries` |
| `packages/compiler/src/platform/ir/validate-ir.ts` | ON_INPUT warnings |
| `packages/core/src/parser/agent-based-parser.ts` | Field properties |
| `apps/runtime/src/__tests__/helpers/mock-v2-extraction-llm.ts` | Extraction contract for the scripted model |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage | Diff vs 2026-11-08 |
| ------------------- | ---------- | -------- | ---------------- | ------------------ |
| List item `required` / `optional` | yes | run | covered | same |
| `default=X` (W822) | yes | compile, run | covered | same |
| Bare item, map form, inline | yes | run | covered | now run |
| `PRESENT`, `PROMPT`, `_missingList` | yes | run | covered | now run |
| `_missing` | renders JSON | run | removed | corrected |
| Inheritance; shorthand keeps `required` | yes | run | covered | now run |
| `# comment` on shorthand | field stays required | parser output | covered | same |
| Optional field never asked; optional-only step passes | yes | run | covered | gap closed |
| Optional field captured | only with strategy/infer/pattern or recognizer | code, run | covered | corrected |
| Re-ask: prompt, fixed text | yes | run | covered | same |
| `retry_prompt` | only after `validate` failure, not with `CORRECTIONS` | run | covered | corrected |
| `MAX_ATTEMPTS` + `ON_EXHAUSTED` (both required) | yes | compile, run | covered | counting corrected |
| `max_retries` + agent `ON_ERROR` | yes | run, trace | covered | corrected |
| Step `ON_ERROR` for max retries | no | run | covered | new |
| `CORRECTIONS`, including at next step | yes | run | covered | now run |
| `RESPOND` + `GATHER` repeats `RESPOND` | yes | run | covered | gap closed |
| `ON_INPUT` with `GATHER` (warning) | yes | compile | covered | same |
| Multi-line `validate` (W174) | no | compile | covered | same |
| Block `STRATEGY`, `FIELDS` | yes | code | out of scope (6.4) | same |
| `infer`, `extract_only` | yes | code | out of scope (inference topics) | same |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | scripted runs | covered | No real model |
| Required companion resources identified | `ESCALATE` connection and queue | covered | Project-local |
| Referenced variables have sources | All are GATHER fields | covered | none |
| Fallback/failure/ambiguity behavior verified | invalid value, limits, "no", "yes but" | covered | Limit of 5 is a suggested value |
| Customer verification path defined | Steps 1-8 | covered | Studio trace names not checked in UI |
| Production readiness checklist included | yes | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| 1 Appointment_Booker (published) | full-document | parse, compile, run | fail | `notes` not captured | `strategy: llm` |
| 2 Card_Replacement (published) | full-document | parse, compile, run | fail | "no" loops; "yes but" submits; `retry_prompt` ignored | revised |
| 1 (draft) | full-document | parse, compile, run: happy, notes, phone, bad email | pass | none | keep |
| 2 (draft) | full-document | parse, compile, run: yes, change, no, yes-but, 3 digits x4 | pass | none (first try warned `ESCALATE_WITHOUT_ESCALATION_ROUTE`, fixed) | keep |

## Claims not run (code-only or unchanged)

- Concept table: top-level vs step differences.
- `strategy: llm` behavior with a real model; `genesys` transfer.

## Quality scorecard

Independent reviewer scores.

| Criterion | Score | Note |
| --- | --- | --- |
| Grounding in the code | 4 | Key claims re-run. |
| Depth of conceptual explanation | 4 | |
| Readability and usability | 4 | Longer than the original. |
| Coverage of examples | 4 | Both examples re-run. |
| Search and discovery quality | 4 | |
| Completeness of workflow and failure modes | 4 | |
| Customer/partner self-service readiness | 4 | No real model, Studio, or `genesys` run. |
| Scenario comprehensiveness | 4 | |
| Article completeness | 4 | |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Table above |
| Synonyms and neighbors searched? | pass | retry, max_retries, ON_ERROR, strategy, correction |
| All authoring styles identified? | pass | Variant map |
| Optional vs required separated? | pass | Optional capture rule added |
| Preferred pattern not presented as only one? | pass | Global GATHER linked |
| Other supported ways? | pass | `infer`, `extract_only` scoped to their topics |
| Evidence for "all scenarios"? | pass | Variant map and runs |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Limits run as described | Real transfer run |
| Senior content writer | ready | Scannable | none |
| Product manager/customer enablement | ready | Card example now follows its own checklist | Confirm the limit of 5 |

## Independent review

Re-run with a separate harness: both examples, confirmation paths, limits, `retry_prompt`, step and agent `ON_ERROR`, optional capture, `RESPOND` repeat, compile warnings.

Accepted findings, all fixed:

1. Card step had no `MAX_ATTEMPTS`, against the article's checklist.
2. Extraction step omitted optional fields with `strategy`.
3. "Without one, the step keeps asking" ignored `MAX_ATTEMPTS`.
4. Duplicate mistake row removed.
