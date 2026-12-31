# Evidence: handle-flow-digressions

**Date:** 2026-12-28
**Topic:** 7.8 - How to handle digressions without losing the current flow
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/handle-flow-digressions-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: the example and queue behavior claims changed.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Global digressions | yes | Run | covered |
| Step digressions, checked before global | yes | Run | covered |
| `DO`: `RESPOND`, `SET`, `CALL`, `HANDOFF` | yes | Run | covered |
| `DO`: `CLEAR` | yes | Run (sub-intent alternative) | covered |
| `DO`: `GOTO` | yes | Run | covered |
| `DO`: returning `DELEGATE`, then `RESUME` | yes | Run; return map code only | covered |
| `RESUME` repeats the pending question | yes | Run | covered |
| No terminal action: reply, stay, no repeat | yes | Run | covered |
| Terminal order, delegate, handoff, duplicate, dangling `GOTO` errors | yes | Parse and compile runs | covered |
| Unknown action or property, missing dash | yes | `E261`, `E268`, `E260` runs | covered |
| `GOTO: COMPLETE` ends the conversation | yes | Run | covered |
| Multi-line `KEYWORDS` read as empty | yes (defect) | Parse run | covered |
| Trailing comment on `KEYWORDS` or `INTENT` | yes (breaks value) | Parse run | covered |
| Classifier detection | yes | Run (mock) | covered |
| Keyword fallback | yes | Run | covered |
| No `KEYWORDS`: semantic only | yes | Run, classifier off and on | covered |
| `CONDITION` after a match | yes | code read, not run; repo tests | covered |
| Decision-model check | yes | code read, not run | covered |
| Answer and side question in one message | yes | Run | covered |
| Queue on answer plus `GOTO` | yes | Run | covered |
| Queue on answer plus returning `DELEGATE` | yes | code read, not run | covered |
| `GOTO` with no answer runs at once | yes | Run | covered |
| Queue offer and accept | yes | Run | covered |
| Queue decline | yes | Repo test | covered |
| Queue defaults: 3 requests, 600000 ms | yes | `multi-intent-config.ts` | covered |
| Queue expiry, switched-off target | yes | Code, from 2026-11-08; not rerun | covered |
| Suppressed by supervisor route, secure entry, pinned intent | yes | code read, not run | covered |
| Legacy flat form; mix error; `W261`; no `HANDOFF` | yes | Parse and runtime runs | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Runtime runs with a mock model | covered | No live model. |
| Required companion resources identified | Returns agent, `Human_Support` agent, one read-only tool | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Runs with the classifier off and on | covered | none |
| Customer verification path defined | Verification section | covered | Runtime-run with a mock model, not live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Two agent YAML blocks | full-document | compiled together; runtime run | pass | none | tool argument removed |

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
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Parse, compile, and runtime runs; repo tests. |
| Searched synonyms and neighboring constructs? | pass | Sub-intents, digressions, queue, and gather interrupts. `CORRECTIONS` is a gap. |
| Every authoring style, alias, default, and fallback? | pass | Variant map, including the legacy flat form and lexical fallback. |
| Optional helpers separated from required configuration? | pass | Property and action tables. |
| Reasoning-layer behavior explained? | pass | Not applicable: declarative `FLOW` handlers. |
| Preferred pattern not presented as the only one? | pass | Articles cross-link; the digression alternative is stated. |
| Another code-supported way not mentioned? | pass | Digression with `CLEAR` and `GOTO`. `CORRECTIONS` not verified. |
| Evidence for "all scenarios considered"? | pass | Variant map, with code-only rows marked. |

**Coverage verdict:** pass

## Tests and examples

- Runtime: 8 repo test files, 77 passed, 16 skipped. `gather-interrupt.e2e` could not load native bindings.
- Compiler 27 passed; core parser 62 passed.
- Draft examples compile with 0 errors and 0 warnings.
- Verification steps 2-6 pass with the classifier off and on. Step 5 needs a new conversation, now stated.
- Repo examples: `digression-certification` compiles; `flow-test`, `multilingual-retail-advisory`, `DisputeTransaction`, travel, and `multilingual-insurance-production` have errors (not triaged). Only `flow-test/hotel_booking` uses `SUB_INTENTS`.
- Not run: live model, decision models, parent-supervisor reroute, secure input, pinned intent.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples run; defects are warned about. | none |
| Senior content writer | ready | Answer first, scannable tables. | none |
| Product manager/customer enablement | ready | Clear choice of construct; copyable examples. | none |

Accepted findings (fixed in draft):

- The example tool takes no argument, so it no longer fails silently.
- Queueing needs an answer in the same message; otherwise `GOTO` runs at once.
- Corrected `GOTO: COMPLETE`, multi-line `KEYWORDS`, and trace fields.
- Verification steps 5 and 6 start new conversations.

## Known gaps

- Scores: final includes the reviewer's four last fixes, applied by the author and not rescored.
- The code block change needs user approval.
- Suspected bugs: multi-line `KEYWORDS` is read as empty with no warning; an unbound `CALL` argument in a digression fails silently.
