# Evidence: handle-multiple-intents

**Date:** 2026-12-28
**Topic:** 3.6 - How to handle messages that contain multiple user intents
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/handle-multiple-intents-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: lost-request behavior was wrong or missing.

## Method

Independent reviewer compiled the examples and ran scenarios through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `primary_queue` offer, accept, decline, goodbye | yes | Runtime | covered |
| `facts` runs without offer | yes | Runtime, pipeline on and off | covered |
| `facts` with a routing-call-only queue | gap: auto-run fails, offers | Runtime | covered |
| `sequential`, lead lines, custom messages | yes | Runtime | covered (hedged) |
| `parallel` fan-out | yes | Runtime | covered |
| `auto` independent and ambiguous | yes | Runtime | covered |
| `disambiguate`: number, text, plain language | yes | Runtime, pipeline off and on | covered |
| Custom menu messages | yes | Runtime | covered |
| Threshold deferral | yes | Runtime | covered |
| Unrouted request under `primary_queue` | gap: dropped | Runtime | covered |
| Router role | yes | Runtime | covered |
| `enabled: false` | yes | Runtime | covered |
| `queue_max_age_ms` expiry | yes | Runtime with `0` | covered |
| Flow queue, menu, offer, overflow | yes | Runtime | covered |
| Flow reply to a prompt | no split | Runtime | covered |
| Flow agent under `RETURN: true` handoff | gap: second request lost | Runtime | covered |
| Cancellation | yes | Repo tests only | covered |
| Governed engine | yes | Not run | scoped out |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | About 40 runtime scenarios with mock models | covered | No live model. |
| Required companion resources identified | Article examples | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Unrouted, threshold, ambiguous, and lost-request runs | covered | none |
| Customer verification path defined | Verification section | covered | Steps 7 and 8 not run end to end. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 16 YAML blocks | full-document and labeled snippets | compiled, grouped as projects | pass | none | unchanged |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 4 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 3 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Code, compile checks, mock-model runs, 15 test files. |
| Searched synonyms and neighboring constructs? | pass | Queue, offer, overlap, router, classifier, handoff. |
| Every authoring style, alias, default, and fallback? | pass | Strategy table and variant map. |
| Optional helpers separated from required configuration? | pass | `MULTI_INTENT` is shown as optional. |
| Reasoning-layer behavior explained? | pass | Routing calls, classifier, and deferral. |
| Preferred pattern not presented as the only one? | pass | Four strategies and the flow path. |
| Another code-supported way not mentioned? | pass | Flow prompt replies, overflow, and returning handoff are now stated. |
| Evidence for "all scenarios considered"? | pass | Variant map. |

**Coverage verdict:** pass

## Tests and examples

- 15 repo test files: 278 passed, 0 failed.
- 16 YAML blocks compile with 0 errors and 0 warnings. The fixes changed no code block.
- Verification steps 2-6 and 9 behave as written, after fixing step 5.
- Not run: live model, Studio save and Traces tab, verification steps 7 and 8 end to end, side-question resume, sign-in ordering, voice, governed engine.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Strategy table is correct. | none |
| Senior content writer | ready | Scannable; symptom-led tables. | Long page; accordions optional. |
| Product manager/customer enablement | ready | Examples compile and run. | none |

Accepted findings (fixed in draft):

- An unrouted request can be dropped with `primary_queue`.
- Flow prompt replies are never split; `max_intents: 1` drops matches silently.
- A returning handoff to a flow agent loses the second request.
- Corrected `max_intents` scope, `facts` offers, and router wording.

## Known gaps

- Related links added at publishing.
- Suspected bugs stated as current behavior: returning handoff loses the queued request; unrouted request dropped under `primary_queue`; `facts` auto-run blocked when the route reads `intent.category`; flow `max_intents: 1` drops silently.
