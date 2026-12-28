# Evidence: enforce-business-constraints

**Date:** 2026-12-28
**Topic:** 8.7 - How to enforce business rules with constraints
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/enforce-business-constraints-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: examples did not block what they claimed to block.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Rule on gathered field versus call argument | only `tool_args` checks the argument | Adversarial runs | covered |
| `COMPLETE` met while confirmation is pending | tool never runs | Run and trace | covered |
| Bare number fills an earlier integer field | yes; `strategy: llm` stops it | Run | covered |
| Violating value from the latest message | removed | Run and code | covered |
| Missing `ON_FAIL` | generic message | Run | covered |
| Completion released after 3 holds | yes | Code only | covered |
| Supervisor `CONSTRAINTS` | runs | Run | covered |
| `STEP_CONSTRAINTS` | not enforced | Run | covered |
| `ON_FAIL HANDOFF` | compile check only | Compile | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | `issue_refund` tool | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Adversarial tool calls and blocked runs | covered | none |
| Customer verification path defined | Verification section | covered | Confirmations accepted by action event, not typed. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agents | full-document | compile and runtime | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | two examples changed |
| Two section snippets | snippet | compile | do not compile alone | as expected | kept |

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
| Model calls the tool with other values? | pass | Fixed: rule compares `tool_args`. |
| Model calls before any data? | pass | Fixed: match rule. |
| Customer text defeats a rule? | pass | Fixed: `strategy: llm` on age. |
| Verification works in order? | pass | Fixed: `COMPLETE` removed. |
| Other ways to build it covered? | pass | Constraint forms covered. |

**Coverage verdict:** pass

## Tests and examples

- Repo tests (shared by 8.7 and 8.8): runtime 317 passed (20 files), compiler 203 passed (8 files), core 42 passed (2 files).
- All full-document examples compile without errors. Changed rows were rerun.
- Not run: real model, live Studio, voice, `fallback(...)`, 5-minute expiry, runtime `HANDOFF`, 3-hold release.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | needs-improvement | Examples now block adversarial calls. | Run one live session with a real model. |
| Senior content writer | ready | Short and clear. | none |
| Product manager/customer enablement | ready | Test rows run as written. | none |

Accepted findings (fixed in draft):

- The refund example checks the call amount and has no `COMPLETE`.
- The loan example cannot read an amount as an age.
- Corrected block, `ON_FAIL`, and stored-value behavior.

## Known gaps

- The code block changes need user approval.
- Suspected bugs: numbers fill the wrong field; `COMPLETE` overrides a pending confirmation; completion released after three holds; `ESCALATE "text"` keeps a stray quote; `STEP_CONSTRAINTS` ignored.

## Follow-up correction, 2026-12-28

- A constraint `ESCALATE` creates no task or transfer (runtime test, mocks). Examples that need a person now use `HANDOFF` to an agent with a `WHEN: true` trigger. Approved and published. Not re-scored.
