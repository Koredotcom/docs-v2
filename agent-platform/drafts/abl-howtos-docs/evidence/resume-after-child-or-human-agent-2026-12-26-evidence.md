# Evidence: resume-after-child-or-human-agent (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with one limit: scripted model and no live desk. All 9 scores are 4 or higher and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/resume-after-child-or-human-agent-2026-12-26-draft.md`.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools, in-memory task and pause stores.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Supervisor and verification | pass | pass |
| Loan and income, `continue` | **Wrote a false "Income collected" note.** | pass, note reworded |
| Delegate refund | **Failed every time.** | pass: true, false, tool failure |
| `post_agent: return` | **Failed.** Escalated again after the desk ended. | pass: one task |
| `post_agent: end` | pass | pass |
| Claims review, `on_human_complete` | **Failed.** Second task after an inbox answer. | inbox pass; resolve API stays stuck, documented |
| Settings hand-back | pass | pass |

## Open items for the reviewer

- **Product gap:** after a resolve API call the chat stays escalated. Only an Amazon Connect resume or a history reset clears it.
- **Also affects `escalate-to-human` (published today):** a deterministic trigger escalates again after the human finishes.
- Not rechecked: PIN not forwarded, survey window, wrap-up timing, remote `TIMEOUT`, voice resume.
- Secure-link resolve and voice resume are not named in the article.
- Long article (about 640 lines).
- **Engineering:** `SET` directly after `CALL` produces nothing, with no warning.
- **Engineering:** ABL escalation tasks never expire because no team is set.
- **Engineering:** `ON_FAILURE: ESCALATE` shows internal error text to the customer.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed reserved-name rule; added Connect exception | 5 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | None | 4 | pass | Four paths come before examples. |
| Readability and usability | 3 | Removed a contradiction and unnamed references | 4 | pass | Scannable; long. |
| Coverage of examples | 3 | Stated assumptions; added HTTP request | 4 | pass | Every example runs. |
| Search and discovery quality | 4 | None | 4 | pass | Error codes and symptoms searchable. |
| Completeness of workflow and failure modes | 4 | Action casing; one-approval limit | 5 | pass | Failure paths stated. |
| Customer/partner self-service readiness | 3 | Listed warnings; full API path | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 4 | Connect exception | 4 | pass | All mapped variants covered. |
| Article completeness | 4 | None | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, partial | Compiler and runtime inspected and run. Parser, tests and examples not reviewed separately. |
| Synonyms and neighboring constructs searched? | pass | Every escalated-flag writer, resolveEscalation, handleResolution, transfer end, resume, reset. |
| Every authoring style, alias, default, fallback identified? | pass | ON_FAIL on DELEGATE, human.* conditions, omitted map and resume_with. |
| Optional helpers separated from required configuration? | pass | map, ON_RETURN, post_agent defaults stated. |
| Free-form reasoning guidance explained where supported? | pass | Quoted WHEN hand-back example run. |
| Preferred pattern not presented as the only one? | pass | Four paths, two actions. |
| Another code-supported way left unmentioned? | pass after fix | Amazon Connect resume added. |
| Evidence for "are all scenarios considered"? | pass | Variant map and runs below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Stuck-session and re-fire traps stated. | none blocking (no live desk) |
| Senior content writer | ready | Answer-first tables. | none blocking (length) |
| Product manager/customer enablement | ready | Inbox or API decision is clear. | none blocking (API gap is a product fix) |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Returnable handoff, `resume_intent` / `continue` | yes | run | covered |
| No `ON_RETURN` or no `map` | yes | run | covered |
| `resume_with` values | yes | two run, two read | covered |
| Child hands back unfinished | yes | run | covered |
| Delegate with `RETURNS`, `TIMEOUT`, `ON_FAILURE` | yes | run | covered |
| One-way child hands back to direct parent | yes | run | covered |
| Desk `return` / `end` | yes | run | covered |
| Inbox resolve; secure-link resolve | yes | run; code | inbox covered |
| Resolve API | yes | run | covered |
| Amazon Connect re-hand-off | yes | run | covered |
| `on_human_complete` non-`decision` conditions | no | code, run | covered |
| Remote async `TIMEOUT` | yes | not rerun | covered |
| Voice-engine resume | yes | code | not covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No live desk, Redis or Mongo |
| Companion resources identified | Agents defined; tool and desk connection declared | covered | none |
| Variables have sources | GATHER, ON_RETURN, RETURNS, trigger SET | covered | none |
| Failure behavior verified | Delegate failure, ESCALATE, replay depth, expired task | covered | none |
| Customer verification path | 11 steps | covered | none |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Blocks 1-3: supervisor, identity, order status | full-document | compile + run | pass | none | kept |
| Blocks 4-5: loan, income | full-document | compile + run | pass | none | kept |
| Blocks 6-7: order desk, refund checker | full-document | compile + run | pass | none | kept |
| Block 8: refund approval | full-document | compile + run | pass | missing-value notices, W801 | explained |
| Block 9: fraud desk | full-document | compile + run | pass | none | kept |
| Block 10: claims review | full-document | compile + run | pass | W801 | explained |
| Blocks 11-12: hub, settings | full-document | compile + run | pass | none | kept |
| HTTP resolve request (new) | request sample | checked against route schema, not sent | pass | n/a | added |

## Addendum 2026-12-26: fixes published after approval

Scripted-model runtime harness. No independent review or rescore of these edits.

Reserved `MAP` target (`session_id`), `action: continue`, local agents. Child completes: other `MAP` lines copy, `SET` skipped. Early hand-back: nothing applies. `SET session_id` fails to compile. `RESPOND` not verified.
