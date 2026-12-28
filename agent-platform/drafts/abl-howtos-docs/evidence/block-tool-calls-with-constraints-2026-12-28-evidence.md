# Evidence: block-tool-calls-with-constraints

**Date:** 2026-12-28
**Topic:** 8.8 - How to block tool calls when required data is missing
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/block-tool-calls-with-constraints-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: tools ran with values the customer never gave.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Rule on gathered field versus call argument | only `tool_args` checks the argument | Adversarial runs | covered |
| Plain "yes" fills an optional boolean | yes; `strategy: llm` stops it | Run | covered |
| Customer claims an override | still passes | Run | stated |
| Reasoning agent, empty tool input | no guard | Tool ran with `{}` | covered |
| `FLOW` empty input | blocked and asked | Run | covered |
| Model calls before any data, rules present | blocked | Run | covered |
| `process.before` actions | yes | Runs | covered |
| `fallback(...)` | not tested |  | covered, unverified |
| `inline_gather: true` | holds back domain tools | Run | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock models | covered | No live model. |
| Required companion resources identified | Refund and account tools | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Adversarial tool calls and blocked runs | covered | none |
| Customer verification path defined | Verification section | covered | Confirmations accepted by action event, not typed. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agents | full-document | compile and runtime | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | rules added to two examples |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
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
| Model calls the tool with other values? | pass | Fixed: rules compare `tool_args`. |
| Model calls before any data? | pass | Rules block it. |
| Customer text defeats a rule? | pass | Plain "yes" fixed. An explicit claim still passes and is stated. |
| Verification works in order? | pass | Rerun. |
| Other ways to build it covered? | pass | Confirmation, `FLOW` guard, `inline_gather`. |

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

- Rules compare call inputs with gathered values.
- `vip_override` uses `strategy: llm`.
- Reasoning agents have no empty-input guard.

## Known gaps

- The code block changes need user approval.
- Suspected bugs: a plain "yes" sets unrelated booleans; no input guard for reasoning tool calls.

## Follow-up correction, 2026-12-28

- A constraint `ESCALATE` creates no task or transfer (runtime test, mocks). Examples that need a person now use `HANDOFF` to an agent with a `WHEN: true` trigger. Approved and published. Not re-scored.
