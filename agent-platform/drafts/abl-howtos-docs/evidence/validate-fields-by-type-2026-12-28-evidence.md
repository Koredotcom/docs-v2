# Evidence: validate-fields-by-type

**Date:** 2026-12-28
**Topic:** 8.1 - How to validate collected fields by type
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/validate-fields-by-type-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: numbers can be stored wrongly in a top-level `GATHER`.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Typed scalar, `FLOW` | yes | Run: "1,200" to 1200 | covered |
| Numeric, top-level, default strategy | partly | Run: "1,200" to 1, "-5" to 5 | stated |
| Numeric, `strategy: llm` | yes | Run | covered |
| Text list | yes | Run | covered |
| Number or date list | no | Run | stated as a limit |
| Range, top-level default | no | Run: stores one number | stated |
| Range, `FLOW` or `strategy: llm` | yes | Run | covered |
| Top-level re-ask | yes | Prompt capture | covered |
| `retry_prompt`, top-level | no | Prompt capture | stated |
| Phone region from locale | yes | Run with `fr-FR` | covered |
| Sensitive re-ask | yes | Value masked | covered |
| `ON_ERROR` after `max_retries` | yes | Run | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | No tools or auth | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Rejection, re-ask, retry runs | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| YAML blocks | full-document and labeled snippets | compile and runtime | pass | snippet unused-field warnings | `strategy: llm` added; date list replaced with text list |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 4 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 3 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 2 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Can a reader get a wrong value? | pass | Fixed: numeric and range fields set `strategy: llm`. |
| Does every documented variant run? | pass | Fixed: number and date lists stated as limits. |
| Do Verification steps run in order? | pass | Fixed: one row corrected. |
| Are older gaps still open? | pass | Yes, product gaps: `min(18)`, `validation_process: CODE`, boolean word lists. |

**Coverage verdict:** pass

## Tests and examples

- 14 targeted repo test files (shared by 8.1 and 8.2): 1,032 passed.
- All YAML blocks in both drafts compile with no errors. Wrapped snippets show unused-field warnings only.
- Verification rows run in order as written.
- Not run: real model, live session, Studio trace view, ML sidecar, project-level `llm` extraction mode.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Number risk is stated with a fix. | none |
| Senior content writer | ready | Clear and scannable. | none |
| Product manager/customer enablement | needs-improvement | Limits are stated. | Product limits only: no minimum-value rule, no number or date lists. |

Accepted findings (fixed in draft):

- Numeric and range fields in the examples set `strategy: llm`.
- Number and date lists are stated as not working.
- Corrected a Verification row and the `max_retries` advice.

## Known gaps

- The code block changes need user approval.
- The final checklist wording was applied after scoring.
- Suspected bugs: pattern pre-read truncates numbers, fills several fields from one number, and ignores `range: true`; `retry_prompt` is not used in the top-level re-ask; `min(18)` is read as a regular expression.
