# Evidence: parallel-multi-intent-fan-out (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve if you accept the redesign. Limit: scripted model only. All 9 scores are 4 and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/parallel-multi-intent-fan-out-2026-12-26-draft.md`. Repo tests were not reviewed or run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model, stubbed tools. No deployed project.

| Example | As published | Fixed draft |
| --- | --- | --- |
| Supervisor and two specialists | **Failed.** Tools received the text `{{order_id}}`. | pass: tools get `1042`, both complete |
| Second order number | n/a | pass only with the added `MEMORY` line and a scripted `__set_context__` call |
| Sequential `MULTI_INTENT` | **Failed** the same way | pass: both replies, in order |

## Open items for the reviewer

- **Design change:** targets are now returning `HANDOFF` routes, not `DELEGATE`. `DELEGATE` `INPUT` and `RETURNS` are not applied in a branch.
- **Second order number** depends on a real model calling `__set_context__`. Test with a live model.
- Narrow `DELEGATE` setups can fan out with values; the article leaves them out on purpose.
- Sibling draft `handle-multiple-intents-2026-12-25` says an asking branch is lost. True for free-text questions only. Not edited.
- Not run: remote targets, escalation from a branch, nested fan-out, classifier settings.
- Long article (about 2,500 words).
- **Engineering:** multi-intent silently ignores `DELEGATE` `INPUT` and `RETURNS`.
- **Engineering:** a flow specialist in a branch can send `{{order_id}}` to a tool.
- **Engineering:** an expression `WHEN` on a returning route re-routes every later turn.
- **Engineering:** a tool failure without `ON_FAIL` reports the branch as completed with no text.
- **Engineering:** the `router` role drops the second request without notice.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Narrowed three claims | 4 | pass | Claims match code and runs. |
| Depth of conceptual explanation | 4 | None | 4 | pass | Branch table and steps precede use. |
| Readability and usability | 4 | Question paragraph became a table | 4 | pass | Scannable; long. |
| Coverage of examples | 3 | Second-order case | 4 | pass | Examples run. |
| Search and discovery quality | 4 | Stale-number symptom | 4 | pass | Errors and symptoms searchable. |
| Completeness of workflow and failure modes | 3 | Stale value, lost question | 4 | pass | Both stated. |
| Customer/partner self-service readiness | 3 | Copied example no longer returns the wrong order | 4 | pass | Buildable as written. |
| Scenario comprehensiveness | 3 | Question variants, stale value | 4 | pass | Variants named. |
| Article completeness | 4 | None | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass, with limit | multi-intent-config.ts, routing-call-strategy.ts, routing-executor.ts:26641+, compile. Tests not reviewed. |
| Synonyms and neighboring constructs searched? | pass | DELEGATE, HANDOFF, fan-out, __set_context__, transient, sequential. |
| Every authoring style, alias, default, fallback identified? | pass after fix | Strategy defaults, threshold 0.6, max_intents 3. |
| Optional helpers separated from required configuration? | pass after fix | `required: true` plus `ENABLED_WHEN`. |
| Free-form reasoning guidance explained where supported? | pass | Text WHEN; INSTRUCTIONS added. |
| Preferred pattern not presented as the only one? | pass | Sequential, flow and remote variations. |
| Another code-supported way left unmentioned? | pass, with gap | Narrow DELEGATE setups. |
| Evidence for "are all scenarios considered"? | pass | Variant map below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Guards, timeouts, partial failure verified. | none blocking (test with a live model) |
| Senior content writer | ready | Answer first, clear tables. | none blocking (length) |
| Product manager/customer enablement | ready | Copyable example, symptom table. | none blocking (live smoke test) |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Parallel returning handoffs with `pass` | yes | run | main example |
| `DELEGATE` targets | partial | run | warning |
| Sequential | yes | run | variation |
| Sequential: `SET` value to the next specialist | no | run | stated |
| `unknown_relationship_strategy: sequential` | yes | run | troubleshooting |
| `auto`; default `primary_queue` | no fan-out | run | mistakes, troubleshooting |
| `router` role | no fan-out | run | stated |
| One request | ordinary handoff | run | stated |
| Missing order number | targets hidden | run | verification |
| Second order | stale without fix | run | fixed |
| Branch asks a question | two behaviors | run | table |
| Timeout; tool failure with and without `ON_FAIL` | yes | run | stated |
| Flow-driven, remote, escalation, nested | not run | code | stated |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | Scripted model |
| Companion resources identified | Three agents defined; tools project-local | covered | none |
| Variables have sources | GATHER, CONTEXT.pass, __set_context__ | covered | none |
| Failure behavior verified | Timeout, tool failure, refusal, questions | covered | Escalation and remote not run |
| Customer verification path | Trace events | covered | none |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: supervisor (changed) | full-document | parse + compile + run | pass | ENABLED_WHEN_ALL_DISABLED_RISK, stated | edited |
| Block 2: Refund_Checker | full-document | parse + compile + run | pass | none | kept |
| Block 3: Shipping_Checker | full-document | parse + compile + run | pass | none | kept |
| Block 4: sequential `MULTI_INTENT` | section-snippet | swapped into block 1, run | pass | same warning | kept |
