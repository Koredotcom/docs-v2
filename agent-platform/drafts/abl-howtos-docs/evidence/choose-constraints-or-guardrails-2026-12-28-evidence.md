# Evidence: choose-constraints-or-guardrails

**Date:** 2026-12-28
**Topic:** 8.10 - How to choose between constraints and guardrails
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/choose-constraints-or-guardrails-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** high: the main example declared no tool and could confirm a refund that never ran.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `BEFORE calling` with `ESCALATE` | yes | Runtime: 900 escalated, tool not run | covered |
| Tool declared as a YAML map | no | Compiled output has no tool | covered |
| `RESTRICT` with `WHEN` | yes | Runtime | covered |
| Constraint `REDACT` | notice only | Runtime | covered |
| Unset field skips constraint | yes | Trace | covered |
| Input, output, `tool_input` `block` | yes | Runtime, streaming too | covered |
| `redact`, `redact_pii` | only with PII protection | Runtime and pipeline | covered |
| `fix` without strategy | no effect | Runtime | covered |
| `filter` with local check | no effect | Pipeline | covered |
| `escalate` | needs `ESCALATE` section | Runtime | covered |
| `llm_check` with `reask` | non-streaming only | Runtime | covered |
| Open or closed fail mode | yes | Pipeline | covered |
| `tool_output`, `handoff`, `BEFORE returning results` | yes per code | Not run live | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock model and tool | covered | No live model. |
| Required companion resources identified | `issue_refund` tool | covered | none |
| Referenced variables have sources | Tool result and gathered fields | covered | none |
| Fallback/failure/ambiguity behavior verified | Fail-open and blocked runs | covered | none |
| Customer verification path defined | Verification section | covered | New session per row. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 3 article blocks | full-document and labeled snippets | compile and runtime | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | tool declaration and completion fixed |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 4 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 1 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 2 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 3 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, compiler, runtime, tests inspected? | pass | Code, runs, repo tests. |
| Does the example run as written? | pass | Fixed: the tool is now declared. |
| Can the agent claim a refund that did not run? | pass | Fixed: completion reads the tool result. |
| Actions that silently do nothing? | pass | Now stated. |
| Another way to solve it? | pass | `ESCALATE` triggers are still not compared. |

**Coverage verdict:** pass

## Tests and examples

- Compiler: 70 files, 1,335 passed. Runtime: 10 files, 134 passed.
- All 5 Verification rows behave as written, one session each.
- Not run: real models or providers, Studio, real project policy or PII settings, `tool_output` and `handoff` guardrails, transfer after `escalate`.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Example runs and blocks. | Test redaction and transfer in a real project. |
| Senior content writer | ready | Clear. | The "How it works" list is long. |
| Product manager/customer enablement | ready | Test rows run as written. | Confirm tool binding with a real service. |

Accepted findings (fixed in draft):

- The example now declares a tool and completes only after it succeeds.
- Actions that silently do nothing are stated.

## Known gaps

- The code block changes need user approval. The example sets `confirm: never`.
- `agent-platform/safety-and-guardrails.mdx` may conflict on whether `escalate` transfers.
- Suspected bugs: a YAML-map tool is dropped silently; `fix` without a strategy delivers the text; `redact` does nothing without PII protection; `ESCALATE "reason"` keeps a quote.

## Follow-up correction, 2026-12-28

- 8.10: stated that constraint `ESCALATE` creates no transfer, and when guardrail `escalate` transfers. Approved and published.

## Follow-up correction, 2026-12-28

- A constraint `ESCALATE` creates no task or transfer (runtime test, mocks). Examples that need a person now use `HANDOFF` to an agent with a `WHEN: true` trigger. Approved and published. Not re-scored.
