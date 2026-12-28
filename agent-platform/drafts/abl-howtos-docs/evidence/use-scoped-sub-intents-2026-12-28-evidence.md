# Evidence: use-scoped-sub-intents

**Date:** 2026-12-28
**Topic:** 7.7 - How to use scoped sub-intents inside a flow step
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/use-scoped-sub-intents-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: the example and several behavior claims changed.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Step `SUB_INTENTS` list with `INTENT` | yes | Parser, compiler, run | covered |
| `RESPOND` ends the turn and stays in the step | yes | Run | covered |
| No `RESPOND`: pending question repeats | yes | Run | covered |
| `MESSAGE_KEY` | yes | code read, not run | covered |
| `CLEAR` re-asks only fields the step gathers | yes | Run | covered |
| `SET` | yes | Run | covered |
| `CALL` with a reply from the result | yes | Run | covered |
| Order `CLEAR`, `SET`, `CALL` | yes | code read, not run | covered |
| `LOG` | no: parsed, never run | No runtime reader; run | covered |
| `RESUME` | no: parsed, ignored | code read, not run | covered |
| `WITH`, `AS` | no: `E203` | Run | covered |
| Unknown key ends the sub-intent | yes (defect) | Parse and runtime runs | covered |
| Scope is the current step only | yes | Run | covered |
| Sub-intent before digression while `GATHER` waits | yes | Run, classifier off and on | covered |
| Digression first when no answer is pending | yes | code read, not run | covered |
| Parent supervisor takes the message back | yes | code read, not run | covered |
| Skipped when intent pinned or secure entry | yes | code read, not run | covered |
| Decision-model check | yes | code read, not run | covered |
| Classifier match | yes | Run (mock) | covered |
| Keyword fallback for quoted multi-word `INTENT` only | yes | Run | covered |
| Plain name matches by classifier only | yes | Run | covered |
| Duplicate label warning | yes | Run | covered |
| `CORRECTIONS: true` to change an earlier answer | gap | Seen in `hotel_booking`, not verified | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Runtime runs with a mock model | covered | No live model. |
| Required companion resources identified | One agent, no tools | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Runs with the classifier off and on | covered | none |
| Customer verification path defined | Verification section | covered | Runtime-run with a mock model, not live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agent YAML | full-document | compile and runtime run | pass | none | `order_id` added to `collect_reason` |
| `SET` snippet | fragment, labeled | compile probe and run | pass | none | kept |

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
- Verification steps 2-6 and the `SET` snippet pass with the classifier off and on, before the final step-order edits.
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

- `collect_reason` now gathers `order_id`, so `CLEAR` re-asks it.
- An unknown key ends the sub-intent and later ones.
- Corrected evaluation order and `LOG` behavior.
- Verification steps run in sequence.

## Known gaps

- Scores: final includes the reviewer's four last fixes, applied by the author and not rescored.
- The code block change needs user approval.
- `CORRECTIONS` is not covered.
- Suspected bugs: unknown `SUB_INTENTS` key is silent and moves properties to the step; a quoted `INTENT` keeps its quotes as the classifier category; `LOG` and `RESUME` are ignored.
