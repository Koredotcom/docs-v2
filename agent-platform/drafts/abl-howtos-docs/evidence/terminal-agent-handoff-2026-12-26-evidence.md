# Evidence: terminal-agent-handoff (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with one limit: scripted model only. All 9 scores are 4 or higher and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/terminal-agent-handoff-2026-12-26-draft.md`. Repo unit tests and `examples/` were not reviewed or run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model. No deployed project.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Dispute, no `_metadata` | **Failed.** Dispute route never offered. | pass: handoff, charge ID collected and confirmed |
| Person request | **Failed** unless the model chose to escalate; context field missing. | pass: escalates on the handoff turn |
| Hand-back | **Failed.** Never reached `Disputes_Agent`. | pass, including a second dispute |
| Paused route, forced call | pass | pass: `blocked` |
| No match | pass | pass: supervisor answers |
| `HANDOFF` with `last_n` | not run (block unchanged) | pass: child receives history and summary |

## Open items for the reviewer

- **The published example does not work.** This draft fixes it (block 1 code changed).
- Verification step 6 depends on the model choosing the hand-back route.
- Step 7 `sessionMetadata` checked against docs and code, not sent over HTTP.
- Not run: `timeout`, `error` and authentication outcomes; remote-target hand-back; session reload.
- Digression and `ON_ACTION` handoffs are not covered.
- Long article (about 2,280 words).
- **Engineering:** `_metadata.x IS NOT SET` is false when `x` is missing.
- **Engineering:** `ENABLED_WHEN ... != false` silently hides a route when the value is absent.
- **Engineering:** `context_for_human: conversation_history` compiles, then is dropped.
- **Engineering:** a same-turn refusal showed the customer "I was unable to complete the response."

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 2 | Fixed hand-back rules, refusal codes and target scope | 4 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | Hand-back table by turn | 4 | pass | Ownership model and comparison come first. |
| Readability and usability | 4 | Internal ideas removed | 4 | pass | Scannable. |
| Coverage of examples | 3 | Told reader to create each agent separately | 4 | pass | Example copies and runs. |
| Search and discovery quality | 4 | Added `rejected` symptom | 5 | pass | Titles and symptom tables searchable. |
| Completeness of workflow and failure modes | 3 | Refusal path and verification fixed | 4 | pass | Refused, blocked and failed paths stated. |
| Customer/partner self-service readiness | 3 | Removed internal event; said how to set metadata | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 3 | Added remote targets and later-turn re-routing | 4 | pass | Supported and unsupported variants named. |
| Article completeness | 4 | None needed | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, with limit | Parser, compiler, runtime inspected and run. Unit tests and examples not reviewed. |
| Synonyms and neighboring constructs searched? | pass | HANDOFF, ON_START, ON_FAIL, digressions, FLOW, ENABLED_WHEN, ESCALATE, remote config. |
| Every authoring style, alias, default, fallback identified? | pass | Flat and CONTEXT forms, EXPECT_RETURN, HISTORY forms and defaults. |
| Optional helpers separated from required configuration? | pass | Settings table with defaults. |
| Free-form reasoning guidance explained where supported? | pass | Quoted WHEN is guidance. |
| Preferred pattern not presented as the only one? | pass | Two human paths, shorthand and block forms. |
| Another code-supported way left unmentioned? | pass | Remote target added. Digression and ON_ACTION forms not shown. |
| Evidence for "are all scenarios considered"? | pass | Variant map and runs below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Checkable events and outcomes. | none blocking (confirm with a real model) |
| Senior content writer | ready | Answer first, tables. | none blocking (length) |
| Product manager/customer enablement | ready | Human paths, escalate warning, checklist. | none blocking |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `RETURN: false`, omitted, `EXPECT_RETURN: false` | yes | parse, compile | covered |
| Flat vs `CONTEXT:`; `last_n`, `auto`, `none`, `summary_only` | yes | run, code | covered |
| One-line `last_n`, unknown value, uppercase keys | no, ignored | parser warnings | covered |
| `RETURN: True` or `"true"` | no, reads false | parse | covered |
| `WHEN`: expression, quoted, omitted, intent | yes | run, compile | covered |
| `ENABLED_WHEN`: on, off, missing value | yes | run | covered |
| `ON_FAILURE` continue / ESCALATE / RESPOND | yes | ON_START runs, code | covered |
| Later-turn hand-back and re-route | yes | run | covered |
| Same-turn hand-back | direct parent only | run | covered |
| Human through `ESCALATE` | yes | run | covered |
| Person as `TO` | no | compile error | covered |
| Remote (A2A) target | yes | compiler.ts ~4729 | linked |
| `ON_START` handoff | yes | run | covered |
| Constraint `ON_FAIL: HANDOFF` to a gated route | no | compile error | out of scope |
| Digression / `ON_ACTION` handoff | parser yes; runtime not confirmed | parser ~4749 | gap, not claimed |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model run |
| Companion resources identified | Three agents defined; `Live_Agent` marked stand-in | covered | Connection not included |
| Variables have sources | `customer_id`, `charge_id`, `sessionMetadata` | covered | none |
| Failure behavior verified | Refused, blocked, failed | covered | timeout and error read only |
| Customer verification path | 7 steps | covered | Step 7 not sent over HTTP |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: three agents (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 2: `HANDOFF` with `last_n` | section-snippet | parse + compile in supervisor + run | pass | none | kept |

## Follow-up correction, 2026-12-28

- `ON_FAILURE: ESCALATE` reaches no person (runtime tests with mocks). Page corrected, approved, and published. Not re-scored.
