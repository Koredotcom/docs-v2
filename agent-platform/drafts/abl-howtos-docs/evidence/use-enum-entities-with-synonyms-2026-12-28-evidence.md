# Evidence: use-enum-entities-with-synonyms

**Date:** 2026-12-28
**Topic:** 7.2 - How to use enum entities with synonyms
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/use-enum-entities-with-synonyms-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2` (`cf1f637c7ed`).
**Verdict:** update-needed. **Risk:** medium: behavior claims and example code changed.

## Method

Author probes plus independent review on current source with tsx. The 7.5 reviewer also ran the runtime executor with a mock model. No real model or deployed project. Targeted repo tests were run (see Tests and examples). The reviewer findings below supersede the author's claim table where they differ.

## Proposed changes

- Only double quotes are removed from `VALUES` items.
- NLU synonym keys cannot contain a hyphen (old text said they can).

## Scenario and variant map

Changes against the 2026-11-08 map. No variant was removed.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Block VALUES empty; trailing comment corrupts; single quotes stay | yes | compiler probe (changed) | covered |
| Block and flow-map synonyms dropped; comma splits; quotes stay | yes | compiler probe (pass) | covered |
| NLU hyphen synonym key skipped | yes | compiler probe (changed) | covered |
| Exact, case-insensitive, synonym match; first declared wins | yes | `validateExtractedValue` probe (pass) | covered |
| No partial match; error message; sensitive omits value | yes | `validateExtractedValue` probe (pass) | covered |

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
| Searched synonyms and neighboring constructs? | pass | `SYNONYMS`, `OPTIONS`, `EXTRACTION_HINTS`, `inline_gather`, `NLU:` synonyms, rejection reason codes. |
| Every authoring style, shorthand, alias, default, and fallback? | pass | Probed block and inline lists, quotes, comments, hyphen keys, `NLU:` form. Flow-map `{A: [x]}` not probed. |
| Optional helpers separated from required configuration? | pass | Hints are optional and widen what the model can map. |
| Reasoning-layer free-form guidance explained? | pass | Corrected: one hint lets the model map any phrase. `inline_gather` skips the synonym check. |
| Preferred pattern not presented as the only one? | pass | Covers entity, `OPTIONS`, and `NLU:` forms. |
| Another code-supported way not mentioned? | pass | Added the `NLU:` same-name synonyms and the earlier-value reference (`ner-choice-guidance.test.ts`). |
| Evidence for "all scenarios considered"? | pass | Parser probes, `runResolutionStage` with and without hints, `validateExtractedBatch`. `inline_gather` not run end to end. |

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
| Senior platform architect | ready | States hint and `inline_gather` effects. Syntax table matches probes. | Test model mapping with a real model. |
| Senior content writer | ready | Short tables, searchable symptoms. | none |
| Product manager/customer enablement | ready | Clear choice between strict and flexible matching. | none |

Accepted findings (fixed in draft):

- Added `NLU:` same-name synonyms and earlier-value references.
- The model can map unlisted phrases when hints exist.
- Verification tests strict rejection without hints.
- Separated block-list and trailing-comment symptoms.
- Replaced internal rejection message and reason code with what users and traces show.
- First key in `SYNONYMS` wins.
- Added the `NLU:` snippet and casing rule.
- Orphan synonyms still reach the model.
- Fixed the key-case row and added field-level hints.

## Known gaps

- No real model or Studio trace view.
