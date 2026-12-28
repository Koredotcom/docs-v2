# Evidence: recover-from-validation-failures

**Date:** 2026-12-28
**Topic:** 8.9 - How to show recovery prompts when validation fails
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/recover-from-validation-failures-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: the published main example rejects every valid email.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `retry_prompt` replaces the re-ask in `FLOW` steps | yes | Runtime | covered |
| `retry_prompt` reaches the model, top-level `GATHER` | no, default chat | Runtime | stated |
| Model extracts nothing | not counted | Runtime | covered |
| Lookup or `strategy: pattern` miss | not counted | Runtime | covered |
| Rejected value counts toward `MAX_ATTEMPTS` | yes | Runtime | covered |
| Handler `ESCALATE`, `COMPLETE` | yes | Runtime | covered |
| `ESCALATE` without the block | closes, no receiver | Runtime | covered |
| `RETRY_STEP`, `CONTINUE` | yes | Runtime | covered |
| `BACKTRACK`, `HANDOFF` | no effect | Runtime | covered |
| Handler with no `SUBTYPE` | matches | Runtime | not covered (optional) |
| Step-level `ON_ERROR` for this error | no | Code and `flow.mdx` | not covered (optional) |
| Top-level handler | `SET` only | Runtime | covered |
| `CONVERSATION` limits | yes | Runtime, agent level only | covered |
| French caller with `MESSAGES` text | hears the English text | Runtime | covered |
| Sensitive field not in trace events | yes | Runtime | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | Default human-agent connection | covered | Routing depends on the project. |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Rejections, empty turns, escalation | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Work_Email_Verifier` published | full-document | compile and runtime | fail | valid email rejected | fixed |
| `Work_Email_Verifier` fixed | full-document | compile and runtime | pass | none | single backslashes and `handover` step |
| Other agents | full-document and labeled snippet | compile and runtime | pass | one wrapper warning | none |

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
| Parser, compiler, runtime, tests, examples inspected? | pass | Compiled output and runtime. |
| Neighbors searched? | pass | `CONVERSATION` limits, lookup and pattern misses added. |
| Styles, defaults, fallbacks covered? | pass | Handler actions corrected. |
| Optional versus required clear? | pass | Pairing rule is a compile error. |
| Another way to build it? | pass | Constraints and guardrails are topics 8.7 and 8.10. |
| Evidence for "all scenarios"? | pass | Variant map. |

**Coverage verdict:** pass

## Tests and examples

- 10 repo test files: 660 tests, 653 passed, 7 failed. All 7 are in `runtime-flow-semantics-matrix.test.ts` (reasoning, voice, result branches). Cause not confirmed; run with a scratch config only.
- All article agents compile and run.
- Not run: live model, Studio trace view, voice, real routing, project message catalog.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Example runs and has an exit. | Run once with a live model. |
| Senior content writer | ready | Claims match behavior. | Troubleshooting is long. |
| Product manager/customer enablement | ready | Copy and paste works. | Routing depends on the project. |

Accepted findings (fixed in draft):

- Fixed the email pattern and added an exit to the main example.
- `retry_prompt` is not passed to the model in top-level `GATHER`.
- Corrected handler action behavior.
- Added a frontmatter description.

## Known gaps

- The code block changes need user approval.
- `abl/reference/gather.mdx` says the model receives `retry_prompt`; not edited.
- `escalate-to-human` has no row for a `validation_error` handler.
- Suspected bugs: `retry_prompt` not passed to the model; `BACKTRACK` and `HANDOFF` silently do nothing; `ESCALATE` without the block has no receiver; double backslash compiles with no warning.
