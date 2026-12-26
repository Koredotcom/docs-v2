# Evidence: delegate-and-map-result (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with one limit: scripted model only. All 9 scores are 4 or higher and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/delegate-and-map-result-2026-12-26-draft.md`. Repo tests were not audited or run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools. No deployed project.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Refund_Checker + Order_Desk | Passes once. **After a tool failure, the next message shows empty values.** | pass: success, ineligible, failure, timeout, next message |
| Order_Advisor | **Failed** on tool failure: escalated, internal error text shown. | pass: authored failure text |
| Start_Desk | **Failed:** `How can I help?` ends the conversation. | pass: success, failure, no metadata |
| Map_Desk | **Failed:** empty summary, old prompt repeats. | pass: replies with the sub-agent text |
| Schema `RETURNS`, `ENABLED_WHEN` | pass | pass, unchanged |

## Open items for the reviewer

- **The published article has broken examples.** This draft fixes four of them (code changed in blocks 1-4; block 5 now works because of block 1).
- **Map_Desk** has no `CHECK`. After a delegate failure, the next message could show an empty summary. Inferred, not run. The failure section warns about it.
- Long article (about 3,770 words). Use accordions if you want less scrolling.
- Code reading only: depth 10, 64 calls a turn, authorization challenge, attachment and action waits, remote target, delegate after a returning handoff.
- **Engineering:** a flow resumes after a failed `DELEGATE`, so later replies render empty values.
- **Engineering:** `THEN: IF` after `DELEGATE` does not see returned values.
- **Engineering:** a model-selected delegate can show the customer `Delegate timeout` or internal text.
- **Engineering:** a misspelled `ON_FAIL:` on a `DELEGATE` entry is silently ignored.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Fixed which values pass automatically; removed a false error claim | 4 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | Value passing corrected | 5 | pass | Model, order of steps and three starters precede examples. |
| Readability and usability | 3 | Caveat paragraphs became lists; internal wording removed | 4 | pass | Scannable. |
| Coverage of examples | 3 | Added a `CHECK` to the minimal example | 4 | pass | Every example runs. |
| Search and discovery quality | 4 | Sharpened troubleshooting rows | 4 | pass | Error codes and symptoms searchable. |
| Completeness of workflow and failure modes | 3 | Fixed blank reply; missing-input rule | 4 | pass | Failure paths end in a clear reply. |
| Customer/partner self-service readiness | 3 | Copy-paste path fixed; `ON_FAIL` warning scoped | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 4 | None needed | 4 | pass | All starters, both `RETURNS` forms, all failure actions. |
| Article completeness | 4 | None needed | 4 | pass | All template sections present. |

**Gate result:** pass. No automatic-fail condition found.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | routing-executor.ts, reasoning-executor.ts, flow-step-executor.ts, delegate-result-contract.ts, agent-lookup.ts; parser and compiler run. Tests and repo examples checked only lightly. |
| Synonyms and neighboring constructs searched? | pass | INPUT/PASS, USE_RESULT, ON_RETURN, HANDOFF, returning-handoff continuation, MEMORY_GRANTS, remote, ON_START. |
| Every authoring style, alias, default, fallback identified? | pass | Three starters, map and schema RETURNS, default result name, timeout chain, CONTINUE default. |
| Optional helpers separated from required configuration? | pass | WHEN, ENABLED_WHEN, RETURNS, USE_RESULT shown as optional. |
| Free-form reasoning guidance explained where supported? | pass | Plain-language WHEN: passes a model call, blocks a flow step, skips ON_START (run). |
| Preferred pattern not presented as the only one? | pass | Flow, model and session-start paths; handoff links. |
| Another code-supported way left unmentioned? | pass | Returning-handoff continuation mentioned. The legacy `__delegate__` tool is internal and omitted. |
| Evidence for "are all scenarios considered"? | pass | Variant map and example validation below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples run; failure and timeout paths verified. | none blocking (see Map_Desk item) |
| Senior content writer | ready | Task-first, clear headings, lists for caveats. | none blocking (length) |
| Product manager/customer enablement | ready | Verification, checklist and troubleshooting support self-service. | none |

## Scenario and variant map

"run" = executed in the harness. "code" = read only.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Model-selected delegate | yes | run | covered |
| Flow `DO:` delegate | yes | run | covered |
| `ON_START` delegate: met, unmet, failed | yes | run | covered |
| `DELEGATE` in an `ON_START` `DO:` list | no | compiles; runtime not rerun | covered as unsupported |
| Delegate after a returning handoff | yes | code | covered |
| `INPUT` / `PASS` pairs; list form | pairs yes, list ignored | compile | covered |
| `RETURNS` map and schema forms | yes | run | covered |
| `USE_RESULT` and default | yes | run, code | covered |
| `ON_RETURN` `MAP`, `RETURN: true` | yes | run | covered |
| `WHEN`: expression, plain language, `//` comment | yes | run | covered |
| `ENABLED_WHEN` | yes | compile, run | covered |
| `TIMEOUT` | yes | compile, run | covered |
| `ON_FAILURE` continue / respond / escalate | yes | run | covered |
| `MEMORY_GRANTS` | yes | compile | covered |
| Remote `LOCATION` | parses, not runnable | compile, code | covered as unsupported |
| Self and missing target; cycle, depth 10, 64 a turn | yes | compile; code | covered |
| Sub-agent asks or waits | waits fail | run, code | covered |
| Tool authorization challenge | yes | code | covered |
| Fan-out | out of scope | n/a | linked |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model run |
| Companion resources identified | `check_refund_policy` marked project-local; both agents given | covered | none |
| Variables have sources | "Variable sources" list | covered | none |
| Failure behavior verified | Failure and timeout runs, flow and model | covered | Map_Desk item |
| Customer verification path | Verification section | covered | Events not checked in Studio UI |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Refund_Checker (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 2: Order_Desk (changed) | full-document | parse + compile + run | pass | alone: INVALID_DELEGATE_TARGET, as stated | kept |
| Block 3: Order_Advisor (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 4: Start_Desk (changed) | full-document | parse + compile + run | pass | none | kept |
| Block 5: Map_Desk | full-document | parse + compile + run | pass | none | kept |
| Block 6: schema RETURNS | section-snippet | parse + compile in wrapper + run | pass | none | kept |
| Block 7: ENABLED_WHEN | section-snippet | parse + compile in wrapper | pass | behavior run with same condition | kept |
