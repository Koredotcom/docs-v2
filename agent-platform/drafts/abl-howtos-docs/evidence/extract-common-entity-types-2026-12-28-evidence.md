# Evidence: extract-common-entity-types

**Date:** 2026-12-28
**Topic:** 7.4 - How to extract dates, numbers, locations, and free text
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/extract-common-entity-types-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2` (`cf1f637c7ed`).
**Verdict:** update-needed. **Risk:** medium: behavior claims and example code changed.

## Method

Author probes plus independent review on current source with tsx. The 7.5 reviewer also ran the runtime executor with a mock model. No real model or deployed project. Targeted repo tests were run (see Tests and examples). The reviewer findings below supersede the author's claim table where they differ.

## Proposed changes

- Currency words such as `euros` fail the type check; verification now uses `€8,000`.
- New: tokens such as `10:30` stay literal (`input-normalization.ts`, ABLP-6871).

## Scenario and variant map

Changes against the 2026-11-08 map. No variant was removed.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Spoken and unit-bearing numbers; "8,5" refused; integer cut | yes | `normalizeByType` probe (pass) | covered |
| Booleans sure, ok, decline | yes | `normalizeByType` probe (pass) | covered |
| `8000 euros` rejected; `8000 EUR` accepted | yes | `normalizeByType` probe (changed) | covered |
| `datetime` natural phrase returns date only | yes | `normalizeByType` probe (pass) | covered |
| Literal tokens preserved | yes | source diff (changed) | covered |
| Unknown type passes through | yes | `normalizeByType` probe (pass) | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Function probes | covered | No live conversation. |
| Required companion resources identified | Article text | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Probes above | covered | none |
| Customer verification path defined | Verification section | covered | Steps not run live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 | full-document | parse + compile from source | pass | none | kept |
| Block 2 | section-snippet | not rerun; unchanged since 2026-11-08 harness pass | pass (earlier) | none | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 3 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Source read, targeted tests run, three examples compiled. Parser tests not run. |
| Searched synonyms and neighboring constructs? | pass | Traced type names through normalization, validation, resolution, eligibility. `lookup`, `components`, `RANGE` not inspected: gap. |
| Every authoring style, shorthand, alias, default, and fallback? | pass | `ordinal`, currency codes, unknown types, `temporal` values. Types declared through `ENTITIES` not probed: gap. |
| Optional helpers separated from required configuration? | pass | `RETRY_PROMPT` and `MAX_RETRIES` need `VALIDATE`. Optional fields need an extraction setting in global `GATHER`. |
| Reasoning-layer free-form guidance explained? | pass | Notes capture uses `STRATEGY: llm`. `components` as model guidance is not verified. |
| Preferred pattern not presented as the only one? | pass | Pattern strategy, ranges, past dates, free text shown as variations. |
| Another code-supported way not mentioned? | pass | `INFER`, inline gather, and `FLOW` strategy can fill optional fields. The article limits its claim to global `GATHER`. |
| Evidence for "all scenarios considered"? | pass | Probes of comma, currency, date, locale, digit `VALIDATE`, optional fields, unknown type, `temporal: soon`. |

**Coverage verdict:** pass (`lookup`, `components`, `RANGE` not inspected)

## Tests and examples

Run by the independent reviewer on 7.3 and 7.4 together. No assertion failures.

| Suite | Result |
| --- | --- |
| `apps/runtime` extraction (14 files) | 429 passed, 3 skipped |
| `packages/compiler` gather and regex (23 files) | 371 passed |

- Not run: `ner-pipeline-e2e`, `ner-per-field-strategy.e2e` (native binding missing), `packages/core` parser tests.
- Examples: `entity_flow_test` compiles. `entity_reasoning_test` fails to compile (repo example bug). `travel/sales_agent` has no `GATHER` errors.
- No test covers comma splitting together with number parsing.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Example compiles and every field can be collected. Comma risk stated. | Escalate the comma bug. Live model not verified. |
| Senior content writer | ready | Type table answers the main question fast. | none |
| Product manager/customer enablement | ready | Test steps avoid ambiguous dates and amounts. | Confirm large amounts until the comma bug is fixed. |

Accepted findings (fixed in draft):

- Stated the comma rewriting risk.
- Added `STRATEGY: llm` to `special_requests`.
- `RETRY_PROMPT` and `MAX_RETRIES` require `VALIDATE`.
- Verification uses explicit dates and new conversations.
- Removed the "wrong case" mistake.
- Spoken-number trigger covers range and digit `VALIDATE` rules.
- Corrected locale date claim, listed currency codes, added `ordinal`.

## Known gaps

- No live model, session, or trace view.
