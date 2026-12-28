# Evidence: use-fuzzy-matching

**Date:** 2026-12-28
**Topic:** 8.5 - How to use fuzzy matching for misspelled user input
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/use-fuzzy-matching-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: the main path cannot be completed on default settings.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Exact match, case fix | yes | Runtime | covered |
| `FLOW` confirm, default settings | no | Runtime: repeats | stated |
| `FLOW` confirm, pipeline on | yes | Runtime, classifier mocked | covered |
| "no, Gatwick" without a pattern | no | Runtime | covered |
| Unconfirmed text held in field | yes | Runtime | covered |
| Model corrects spelling first | yes, no question | Runtime, mock | covered |
| Top-level near match, "yes" | not applied | Runtime | covered |
| Top-level near match, exact name | yes | Runtime | covered |
| Sensitive near match | treated as miss | Runtime | covered |
| Missing table | silent accept | Runtime | covered |
| `case_sensitive` with fuzzy | case difference accepted | Run | covered |
| Caller check, retry, no profile | yes, fails closed | Runtime | covered |
| `collection`, `api` sources | yes | Code and repo tests | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | Reasoning Pipeline for `FLOW` confirmation | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Miss, confirmation, ordering runs | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agents and `LOOKUP_TABLES` snippet | full-document and labeled snippet | compile and runtime | pass | experimental-table warning | none |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 3 | 4 |
| Depth of conceptual explanation | 4 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 4 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 2 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Does the main path work on default settings? | pass | Fixed: warning added. |
| Do Verification steps work in order? | pass | Fixed: new session per reply. |
| Can the model change the outcome? | pass | Stated: it can correct the spelling. |
| Silent failures? | pass | Missing table stated. |
| Other authoring style covered? | pass | Top-level behavior corrected. |

**Coverage verdict:** pass

## Tests and examples

- Runtime: 5 files, 95 passed; 11 files, 100 passed, 6 skipped, 1 file skipped. Compiler: 8 files, 1,296 passed (shared by 8.5 and 8.6).
- `ablp-6872-correction-ack.e2e.test.ts` failed to load.
- All full agents compile clean.
- Not run: real model, Studio UI, `collection` and `api` sources at runtime, Decision Models.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Limits are stated. | The main `FLOW` example depends on an experimental feature. |
| Senior content writer | ready | Warning is up front. | none |
| Product manager/customer enablement | needs product decision | Says what to turn on. | Confirmation is off by default. |

Accepted findings (fixed in draft):

- `FLOW` "Did you mean" needs the Reasoning Pipeline.
- Top-level `GATHER` does not apply "yes".
- Verification uses new sessions.

## Known gaps

- Studio labels (Debug context, experimental) were not clicked through.
- Suspected bugs: confirmation has no exit with the pipeline off; `case_sensitive` has no effect with `fuzzy_match`.
