# Evidence: package-human-escalation-context (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with limits: scripted model and no real desk. Raise the connection override with engineering. All 9 scores are 4 or higher and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/package-human-escalation-context-2026-12-26-draft.md`.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools and desk adapter.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Billing dispute | **Failed.** `support_desk` starts no transfer; patient customer gives no `case_id`. | pass |
| Channel routing | pass only if the names were connectors | pass: web and WhatsApp |
| SmartAssist `user_info` | **Failed** for a patient customer: `claim_id` missing. | pass |
| Flow step | runs; bad connection name | pass |
| Model-started | can miss `policy_id` | same, now stated |
| Ticket | **Failed.** `CONNECTOR_ACTION` cannot work. | pass with a project tool (mocked) |

## Open items for the reviewer

- **New content:** the ticket example now calls a project tool, then `ESCALATE`.
- **Product bug to confirm:** a project default connection overrides `routing.connection`. The draft documents it. `escalate-to-human` does not.
- The per-desk table comes from reading each adapter, not running a real desk.
- Verification step 6 needs a real desk.
- PII behavior checked in code only.
- Long article (about 3,800 words).
- **Engineering:** an unknown connection shows the success message and leaves the chat stuck.
- **Engineering:** most connectors drop the escalation reason.
- **Engineering:** `CONNECTOR_ACTION` sends parameters no catalog ticket action accepts.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 2 | Fixed connection precedence and desk cells | 4 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | Precedence added | 4 | pass | Sources and destinations clear. |
| Readability and usability | 4 | Desk detail moved to the table | 4 | pass | Scannable; long. |
| Coverage of examples | 4 | Assumption for channel example | 4 | pass | Six examples behave as described. |
| Search and discovery quality | 4 | "Wrong desk" troubleshooting row | 5 | pass | Searchable headings and symptoms. |
| Completeness of workflow and failure modes | 3 | Default override, history loss | 4 | pass | Failure paths stated. |
| Customer/partner self-service readiness | 3 | Desk, reason and history predictable | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 3 | Salesforce and history variants | 4 | pass | Variants named. |
| Article completeness | 4 | None | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Compile runs; routing-executor.ts; all seven adapters. Parser and type source checked by compile only. |
| Synonyms and neighboring constructs searched? | pass | context_for_human, CONNECTOR_ACTION, flow ESCALATE, __escalate__, project default routing. |
| Every authoring style, alias, default, fallback identified? | pass | Default override was missing; added. |
| Optional helpers separated from required configuration? | pass | Routing and default combinations run. |
| Free-form reasoning guidance explained where supported? | pass | Model sees REASON and PRIORITY, not WHEN. |
| Preferred pattern not presented as the only one? | pass | Triggers, flow, model, list, ticket tool, connector action. |
| Another code-supported way left unmentioned? | pass, with gap | `genesys_open_messaging_handoff` and `transfer_to_agent` not covered. |
| Evidence for "are all scenarios considered"? | pass | Variant map below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples run; failure paths explicit. | none in the article (product fix needed) |
| Senior content writer | ready | Source-to-destination table first. | none blocking (dense desk table, length) |
| Product manager/customer enablement | ready | Verification and checklist support go-live. | none |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Deterministic trigger, with `IS SET` guard | yes | run | covered |
| Model-started (quoted `WHEN`) | yes | run | covered |
| Flow `THEN: ESCALATE`; without `ESCALATE` block | yes / flag only | run | covered |
| Numeric priority | yes | run | covered |
| `context_for_human`, including empty | yes | run | covered |
| Single mapping; connector name or ID | yes | code | covered |
| Project default, with and without `connection` | yes (override bug) | run | covered |
| Routing list; no match | yes | run | covered |
| Routing compile errors | yes | compile | covered |
| SmartAssist `user_info` | yes | run | covered |
| `CONNECTOR_ACTION` | limited | run fails on `create_record` | covered |
| Ticket through project tool | yes | run | covered |
| Voice | yes | run | scoped out, linked |
| Genesys Open Messaging hand-off connector | yes | adapter code | gap |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs, adapter code | covered | No real desk |
| Companion resources identified | Connection, queue, skill, tool assumptions | covered | none |
| Variables have sources | GATHER, MEMORY, tool output | covered | none |
| Failure behavior verified | Rejected desk, bad name, no match, tool failure | covered | Override bug |
| Customer verification path | Steps 1-9 | covered | Step 9 needs no default |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Billing dispute | full-document | parse + compile + run | pass | STANDARD_EXPRESSION_SEMANTICS_CHANGED | kept |
| Block 2: Channel routing | full-document | parse + compile + run | pass | same | assumption added |
| Block 3: `user_info` | full-document | parse + compile + run | pass | none | kept |
| Block 4: Flow step | full-document | parse + compile + run | pass | none | kept |
| Block 5: Model-started | full-document | parse + compile + run | pass | none | kept |
| Block 6: Ticket (replaced) | full-document | parse + compile + run, tool mocked | pass | none | binding note added |

## Follow-up fix (2026-12-26): approved and published

**Decision:** Ready to approve. All 9 scores are 4 and all personas are ready. Limits: scripted model, stubbed desk and tool.

Drafts: `reviews/package-human-escalation-context-2026-12-26-followup-draft.md` and `reviews/resume-after-child-or-human-agent-2026-12-26-followup-draft.md`. Scored by an independent AI reviewer with code access.

### Example validation

All full-document: parse, compile and run, 0 errors. Count = tasks after escalate, person finishes (inbox and desk return), two messages.

| Block | As published | Fixed | Warnings |
| --- | --- | --- | --- |
| 1 Billing | 2 | 1 | STANDARD_EXPRESSION_SEMANTICS_CHANGED, W801 |
| 2 Channel list | 2 | 1 | same |
| 3 `user_info` | 2 | 1 | W801 |
| 4 Fraud flow | 2 | 1; "no" path 0 | W801 |
| 5 Model-started | 1 | unchanged; 2 only with an eager model and desk return | none |
| 6 Ticket flow | 2 | 1 (tool success and failure) | W801 |

### Changes

- Guard on triggers. One escalation per session.
- Flow examples use a flag and a guarded trigger, then a follow-up step.
- Flow escalation reason changed to readable text. The customer sees it.
- Model-started case: keep `post_agent: end`.
- Resume article: one sentence on flow escalation.

### Quality scorecard

| Criterion | Initial score | Improvements made | Final score | Result |
| --- | --- | --- | --- | --- |
| Grounding in the code | 4 | None | 4 | pass |
| Depth of conceptual explanation | 4 | None | 4 | pass |
| Readability and usability | 4 | None; long | 4 | pass |
| Coverage of examples | 4 | Two flow examples simplified | 4 | pass |
| Search and discovery quality | 4 | None | 4 | pass |
| Completeness of workflow and failure modes | 3 | Action for model-started case | 4 | pass |
| Customer/partner self-service readiness | 3 | Stated customer-visible reason | 4 | pass |
| Scenario comprehensiveness | 4 | None | 4 | pass |
| Article completeness | 4 | None | 4 | pass |

### Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, partial | Compile and runs; parser and types by compile; tests not reread. |
| Synonyms and neighbors searched? | pass | Trigger, flow, model call, templates, resume paths. |
| All styles, aliases, defaults, fallbacks? | pass | Priority, default reason, default connection, routing list. |
| Optional separated from required? | pass | routing, triggers, default connection. |
| Free-form guidance explained? | pass | Quoted WHEN. |
| No pattern presented as the only one? | pass | Four ways to escalate. |
| Another code-supported way unmentioned? | pass, with gap | genesys_open_messaging_handoff, transfer_to_agent. |
| Evidence for "all scenarios"? | pass | Table above and earlier variant map. |

### Persona simulation review

AI simulation, not people.

| Persona | Verdict | Required improvements |
| --- | --- | --- |
| Senior platform architect | ready | none blocking (product fixes) |
| Senior content writer | ready | none blocking (length) |
| Product manager/customer enablement | ready | none blocking |

Scenario and operational maps above still apply; runtime verification now covers the hand-back paths.

### Open items

- After a flow example resumes, a later request for a person does not escalate.
- `escalate-to-human` still says a flow `ESCALATE` is safe with `post_agent: end`. An inbox answer still repeats.
- **Engineering:** after an inbox answer, the session still shows a transfer as started.
