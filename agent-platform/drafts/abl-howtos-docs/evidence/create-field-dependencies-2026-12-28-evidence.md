# Evidence: create-field-dependencies

**Date:** 2026-12-28
**Topic:** 8.6 - How to make one field depend on another field
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/create-field-dependencies-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: the verification script fails and top-level order is not enforced.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Chain, one level per turn | yes | Runtime | covered |
| All levels in one reply | only the open level | Runtime | covered |
| `when:` with empty field | active at turn 1 | Runtime | covered |
| "United States" against `US` | counts as not US | Runtime | covered |
| Change mid-chain | dependents clear | Runtime | covered |
| Several corrections in one reply | yes | Runtime | covered |
| Change after completion | no | Runtime | covered |
| Top-level dependent before parent | stored | Runtime | covered |
| Top-level changed answer | not stored | Runtime | covered |
| `FLOW` refund with `satisfied_by` | yes | Runtime | covered |
| Multi-line `depends_on` | silently broken | Compiled output | covered |
| Cross-block, cycle | compile error | Compile and repo tests | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | None | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Miss, confirmation, ordering runs | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agents | full-document | compile and runtime | pass | none | one condition changed; refund example is now a `FLOW` |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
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
| Does the main path work on default settings? | pass | Fixed: `city IS SET` added. |
| Do Verification steps work in order? | pass | Fixed: steps 2 to 8. |
| Can the model change the outcome? | pass | Exact-text comparison stated. |
| Silent failures? | pass | Multi-line `depends_on` stated. |
| Other authoring style covered? | pass | Top-level limits stated. |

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
| Senior platform architect | ready | Top-level order gap stated. | none |
| Senior content writer | ready | Short and clear. | none |
| Product manager/customer enablement | ready | Script runs as written. | none |

Accepted findings (fixed in draft):

- Customs ID is asked last.
- Top-level `GATHER` does not enforce `depends_on`.
- The refund example is a `FLOW`.

## Known gaps

- The code block changes need user approval.
- Suspected bugs: multi-line `depends_on` corrupts fields; top-level `GATHER` ignores `depends_on` and drops changed answers; the correction notice names only the direct child.

## Follow-up correction, 2026-12-28

- 8.6: corrected the top-level `depends_on` paragraph and mistakes row (runtime test, seven variants). Approved and published.
