# Evidence: define-reusable-entities

**Date:** 2026-12-28
**Topic:** 7.1 - How to define reusable entities for structured extraction
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/define-reusable-entities-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2` (`cf1f637c7ed`).
**Verdict:** update-needed. **Risk:** medium: behavior claims and example code changed.

## Method

Author probes plus independent review on current source with tsx. The 7.5 reviewer also ran the runtime executor with a mock model. No real model or deployed project. Targeted repo tests were run (see Tests and examples). The reviewer findings below supersede the author's claim table where they differ.

## Proposed changes

- Added `VALIDATE` to the booking field in both examples.
- Corrected the runtime steps, FLOW error codes, verification, and troubleshooting.


## Scenario and variant map

Changes against the 2026-11-08 map. No variant was removed.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| 8 entity properties; W171, W172; unknown property silent | yes | compiler probe + parser read (pass) | covered |
| ENTITY_REF conflict and unresolved errors; duplicate names silent | yes | compiler probe (pass) | covered |
| ENTITIES + NLU duplicate error (`- NAME:` form) | yes | compiler probe (pass) | covered |
| Field description override; hint merge; empty list clears | yes | `entity-descriptor.ts` mergeExtractionHints (pass) | covered |
| First field gets a single value | yes | `slot-assignment.ts` unchanged since 1.9.2 (pass (code diff only)) | covered |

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
| Block 2 | full-document | parse + compile from source | pass | none | kept |
| Block 3 | section-snippet | not rerun; unchanged since 2026-11-08 harness pass | pass (earlier) | none | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 4 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 3 | 4 |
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
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Source read, targeted tests run, both `entity-test` agents compiled. AST and IR type files not read separately. |
| Searched synonyms and neighboring constructs? | pass | `ENTITY_REF`, `ENTITIES`, `NLU` entities, FLOW `GATHER`, project-level entity names, trace event names. |
| Every authoring style, shorthand, alias, default, and fallback? | pass | Probed global `GATHER`, FLOW `GATHER`, `NLU:` form, lowercase keys, duplicates, default type. Legacy aliases not searched separately. |
| Optional helpers separated from required configuration? | pass | `DESCRIPTION` and hints are optional. `VALIDATE` is needed to enforce a format. |
| Reasoning-layer free-form guidance explained? | pass | `DESCRIPTION` and `EXTRACTION_HINTS`, with field and entity merge. |
| Preferred pattern not presented as the only one? | pass | Plain `GATHER` and `NLU:` entities are both named as alternatives. |
| Another code-supported way not mentioned? | pass | Added the variant found in `entity-extraction-gap-fixes.test.ts`: a field named like an `NLU:` entity inherits it. |
| Evidence for "all scenarios considered"? | pass | Compile probes of all draft blocks, `VALIDATE` accept and reject probes, extraction probes, FLOW error-code probe. No live model. |

**Coverage verdict:** pass

## Tests and examples

Run by the independent reviewer on 7.1 and 7.2 together. All passed; 7 skipped.

| Package | Result |
| --- | --- |
| `core` (4 parser files) | 59 passed |
| `compiler` (6 entity and NLU files) | 93 passed |
| `runtime` (9 entity and extraction files) | 304 passed, 7 skipped |

- Not run: `ner-pipeline-e2e`, `ablp-3145-3148-ner-qa.e2e` (Kafka binding not built).
- `examples/entity-test`: `entity_flow_test` compiles with warnings. `entity_reasoning_test` fails with `GATHER_VALIDATION_RULE_REQUIRED` (repo example bug).

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | `PATTERN` versus `VALIDATE` is clear. Both examples compile. FLOW error codes given. | None. Trace steps confirmed by code reading only. |
| Senior content writer | ready | Clear use-when list, property table, short numbered steps. | Optional: "exact-match value" reads oddly next to "inside a sentence". |
| Product manager/customer enablement | ready | Concrete sample phrases, checklist, troubleshooting. | Run the verification steps in a live project before publishing. |

Accepted findings (fixed in draft):

- Added the `NLU:` same-name inheritance variant.
- Removed the claim that several agents share one entity.
- Removed the clarification and disambiguation claim.
- `PATTERN` does not reject values. Added `VALIDATE` to `booking` in both examples.
- Corrected trace events in verification and troubleshooting.
- Limited the first-field rule to values found without the model.
- Limited the 10,000-character skip to pattern and exact-match extraction.
- Added FLOW error codes and an `NLU:` snippet.
- Corrected the `W171` advice.
- Retry prompt now says "two capital letters".

## Known gaps

- No live model or Studio trace view. ENTITIES `VALIDATION` enforcement not traced. Runtime computes clarification but never asks the customer.
