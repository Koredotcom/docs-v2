# Evidence: extract-pattern-based-values

**Date:** 2026-12-28
**Topic:** 7.3 - How to extract pattern-based values like IDs and phone numbers
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/extract-pattern-based-values-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2` (`cf1f637c7ed`).
**Verdict:** update-needed. **Risk:** medium: behavior claims and example code changed.

## Method

Author probes plus independent review on current source with tsx. The 7.5 reviewer also ran the runtime executor with a mock model. No real model or deployed project. Targeted repo tests were run (see Tests and examples). The reviewer findings below supersede the author's claim table where they differ.

## Proposed changes

- Example pattern now ends with `\b` (it stored 6 digits of a 7-digit number). **Code block change: needs approval.**
- Verification step 4 was wrong: "order 12345" never matches the pattern.
- New mistake and troubleshooting rows.

## Scenario and variant map

Changes against the 2026-11-08 map. No variant was removed.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Case-sensitive; `(?i)` works; all matches returned | yes | `runPatternStage` probe (pass) | covered |
| Double backslash never matches; missing group returns whole match | yes | `runPatternStage` probe (pass) | covered |
| Lookahead, back-reference, nested quantifier, 500 limit | yes | compiler probe (pass) | covered |
| Open-ended digit pattern partial match; phone fallback takes 7 digits | yes | `runPatternStage` probe (changed) | covered |
| Regex VALIDATE rejects numbers | yes | `validateField` probe (pass) | covered |
| Phone to E.164 | yes | `normalizeByType` probe (pass) | covered |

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

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 3 | 4 |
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
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Source read, targeted tests run, two `entity-test` agents compiled. Parser tests not run. |
| Searched synonyms and neighboring constructs? | pass | `extraction_pattern`, `extraction_group`, `inline_gather`, `extraction_mode`, strategy and entity-observation paths. |
| Every authoring style, shorthand, alias, default, and fallback? | pass | Entity `PATTERN`, field `EXTRACTION_PATTERN`, `VALIDATE`, built-in email and phone, `hybrid` alias, extraction modes, first match. YAML authoring form: gap. |
| Optional helpers separated from required configuration? | pass | `EXTRACTION_GROUP` defaults to 0. `STRATEGY` is optional, but needed for patterns in `llm` mode. |
| Reasoning-layer free-form guidance explained? | pass | The model can fill a field the pattern missed. `DESCRIPTION` effect on the model: gap. |
| Preferred pattern not presented as the only one? | pass | Three attachment points and engine choice shown. |
| Another code-supported way not mentioned? | pass | `FLOW` step `GATHER` also takes patterns (compile probe). Added one sentence. No live `FLOW` turn. |
| Evidence for "all scenarios considered"? | pass | Probes of `auto` versus `llm` mode, two matches, built-in phone, wrong case, bad regex forms, `VALIDATE` on `ticket`. |

**Coverage verdict:** pass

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
| Senior platform architect | ready | Example compiles. `ticket` enforces its format. Mode limits stated. | Live model and trace UI not verified. |
| Senior content writer | ready | Goal first. Scannable tables. | Optional: say how to run "the validator". |
| Product manager/customer enablement | ready | Test steps with expected results. Clear troubleshooting. | none |

Accepted findings (fixed in draft):

- Stated that `EXTRACTION_PATTERN` works in `FLOW` steps.
- Patterns need `STRATEGY: pattern` in `llm` or `ml` mode.
- Corrected `skipped` or missing `pattern` stage guidance.
- Added `VALIDATE` and `RETRY_PROMPT` to `ticket`.
- Replaced the "raw message" claim with comma and spoken-number rewriting.
- Added first-match behavior and the 10,000-character limit.
- Added `{n}` to rejected repeat forms.
- Each test step starts a new conversation.

## Known gaps

- No live model or session.
