# Evidence: validate-fields-with-enums

**Date:** 2026-12-28
**Topic:** 8.2 - How to validate fields with enums and allowed values
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/validate-fields-with-enums-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: multi-select was documented but does not work.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Enum forms, synonyms, entity, hints | yes | Runtime runs | covered |
| Enum hint or rewrite without hint | hint yes; no hint rejected | Trace error matched | covered |
| Enum list, one value | yes | `FLOW` gives a list; top-level a string | stated |
| Enum list, two values | no | Run: rejected | stated as a limit |
| Top-level re-ask | yes | Prompt capture | covered |
| Quoted inline options | gap: keep quotes | Run | covered |
| Enum with no options | gap: accepts anything | Run | covered |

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
| YAML blocks | full-document and labeled snippets | compile and runtime | pass | snippet unused-field warnings | none |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 3 | 4 |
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
| Can a reader get a wrong value? | pass | No. An unlisted phrase stored nothing. |
| Does every documented variant run? | pass | Fixed: enum list stated as not working. |
| Do Verification steps run in order? | pass | Fixed: each row uses a new session. |
| Are older gaps still open? | pass | Yes, product gaps: quoted values keep quotes; enum without options accepts anything. |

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
| Senior platform architect | ready | Rejection behavior is precise. | none |
| Senior content writer | ready | Clear and scannable. | none |
| Product manager/customer enablement | needs-improvement | Limits are stated. | Product limit only: no enum multi-select. |

Accepted findings (fixed in draft):

- Enum lists are stated as not working.
- Verification uses a new session per row and names the right agent.

## Known gaps

- Suspected bugs: two enum choices cannot be collected; inline quoted options keep quotes; `type: enum` without options or a misspelled type accepts anything.
