# Evidence: validate-with-external-lookup-api

**Date:** 2026-12-28
**Topic:** 8.4 - How to validate values using an external lookup API
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/validate-with-external-lookup-api-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: an example could accept a rejected value.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Project `api` table: hit, miss, case | yes | Local mock API | covered |
| Error, timeout, wrong JSON shape | rejected as a miss | Run | covered |
| Breaker after 3 failures | yes | Run | covered |
| Private address in production mode | blocked | Run | covered |
| Unknown table name | silent accept | Run | covered |
| Duplicate table name | `FLOW` errors; top-level silent | Run | covered |
| Miss in top-level `GATHER` | model-worded | Run | covered |
| Miss vs `retry_prompt`/`max_retries` in `FLOW` | not used | Run | covered |
| Fuzzy in top-level `GATHER` | model asks | Run | covered |
| Fuzzy in `FLOW`, pipeline off | loops | Run | covered |
| Tool found, not found, failure | yes, one retry | Run | covered |
| `LLM` validation invalid, error, unreadable | rejects, accepts, accepts | Run | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock model, tools, and local API | covered | No live model. |
| Required companion resources identified | Public lookup endpoint and a bound tool | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Rejection, outage, retry runs | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 4 full agents and the `LLM` snippet | full-document and labeled snippet | compile and runtime | pass | experimental-table warning | reasoning agent example replaced |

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
| Customer/partner self-service readiness | 2 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Does each example enforce its goal? | pass | Fixed: the reasoning example quotes the checked number. |
| Does the retry advice work? | pass | `CLEAR` and return to `ask_order`. |
| Is outage behavior right? | pass | All failures reject. |
| Does fuzzy confirmation finish? | pass | Stated: it loops with the pipeline off. |

**Coverage verdict:** pass

## Tests and examples

- Runtime: 8 repo test files, 147 passed. Compiler: 5 files, 68 passed (shared by 8.3 and 8.4). Run with a source-alias config.
- Draft examples compile with no errors. One expected experimental-table warning.
- Verification rows behave as written.
- Not run: live model, Studio, real `collection` data, fuzzy "yes" with the pipeline on, agent-local `headers`, tool timeout, voice.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | needs-improvement | Gates are accurate. | Product fix needed for the fuzzy loop. |
| Senior content writer | ready | Small edits only. | none |
| Product manager/customer enablement | ready, with caveat | Test paths are clear. | Test fuzzy with the pipeline on. |

Accepted findings (fixed in draft):

- Replaced the reasoning agent example; it has no `GATHER` now.
- Retry needs `CLEAR`.
- Fuzzy "yes" needs the project pipeline in `FLOW`.
- Failure messages are model-worded in top-level `GATHER`.

## Known gaps

- The code block change needs user approval.
- The last fix from the reviewer was applied after the final scoring run; the reviewer scored it as passing with that exact text.
- `https://stores.example.com/lookup` is a placeholder URL to review.
- Suspected bugs: a re-entry did not replace a filled field; fuzzy confirmation loops with the pipeline off; duplicate table error swallowed; unknown lookup name accepts anything; project `api` tables drop `headers`.
