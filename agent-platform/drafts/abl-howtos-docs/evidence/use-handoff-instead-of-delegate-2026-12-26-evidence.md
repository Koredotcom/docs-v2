# Evidence: use-handoff-instead-of-delegate (2026-12-26)

**Status:** approved and published 2026-12-26.

**Decision:** Ready to approve, with one limit: runs used a scripted model, not a live LLM. All 9 scores are 4 and all personas are ready.

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/use-handoff-instead-of-delegate-2026-12-26-draft.md`. Repo tests were found by search and not run.

## Example runs

Current runtime source, `RuntimeExecutor`, scripted model. Pipeline classifier off.

| Example | Result |
| --- | --- |
| Claims, as published | **Failed.** Route blocked on every turn; `policy_number` never collected. |
| Claims, fixed: auto | pass: handoff, policy number, incident date, completion |
| Claims, fixed: home | pass: handoff to `Home_Claims_Agent` |
| Minimal: billing | pass: permanent handoff |
| Refill gate | pass: returns with `mappedFields: ["date_of_birth"]`; no `delegate_start` |

## Open items for the reviewer

- **The published article has the broken claims example.** This draft fixes it.
- The fix removes the only `PASS` example. `PASS` is now explained in text only.
- The `HISTORY` effect was not checked in the runs.
- The refill example says "recorded", but nothing records it.
- The article does not say a specialist needs a `HANDOFF` entry back to the supervisor.
- Other published how-tos pair `role: router` with `GATHER`. They are not checked.

## Quality scorecard

Pass mark is 4. Scored by an independent AI reviewer with code access. Initial = first full review; final = after fixes.

| Criterion | Initial score | Improvements made | Final score | Result | Reason |
| --- | --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Added child session values and silent mode | 4 | pass | Claims trace to code; runtime outcomes not run. |
| Depth of conceptual explanation | 4 | No change | 4 | pass | Decision model and data flow come before examples. |
| Readability and usability | 4 | No change | 4 | pass | Answer first and scannable. |
| Coverage of examples | 3 | Scope line with reason | 4 | pass | 8 blocks compile; omitted variants are named. |
| Search and discovery quality | 4 | No change | 4 | pass | Title, headings and error codes are searchable. |
| Completeness of workflow and failure modes | 3 | Claims check step, router outcome | 4 | pass | Verification and troubleshooting present. Silent-customer behavior not stated. |
| Customer/partner self-service readiness | 3 | Privacy note | 4 | pass | No internal paths; stand-ins labelled. |
| Scenario comprehensiveness | 3 | All known variants covered or scoped out | 4 | pass | Every known variant is covered or scoped out. |
| Article completeness | 4 | No change | 4 | pass | All template sections present. |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | agent-based-parser.ts:9443-9900; compiler.ts:1766-1784, 2210-2225; validate-cross-agent.ts:400-520; routing-executor.ts; examples/. Limit: tests found by search, not run; type files not read directly. |
| Synonyms and neighboring constructs searched? | pass | EXPERIENCE_MODE, silent_delegate, HAND_BACK, EXPECT_RETURN, flow-step HANDOFF, DELEGATE. |
| Every authoring style, alias, default, fallback identified? | pass | Variant map below. |
| Optional helpers separated from required configuration? | pass | PASS, SUMMARY, HISTORY shown as optional. |
| Free-form reasoning guidance explained where supported? | pass | Natural-language WHEN is scoped out in the article. |
| Preferred pattern not presented as the only one? | pass | "By default" wording; hidden handoff named. |
| Another code-supported way left unmentioned? | pass | Hidden and flow-step handoffs named as out of scope. |
| Evidence for "are all scenarios considered"? | pass | Variant map and test paths below. |

**Coverage verdict:** pass

## Persona simulation review

AI simulation by a reviewer that had read the code, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Examples run with a scripted model; data flow is accurate. | Run limits recorded above. |
| Senior content writer | ready | Decision table and lists scan well. | none |
| Product manager/customer enablement | ready | Clear choice rules and privacy warning. | none |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Permanent handoff | yes | routing-executor.ts:14994; apps/runtime/src/__tests__/route-admission/golden/handoff-terminal-record.ablp-6764.test.ts | covered |
| Returnable handoff with MAP | yes | apps/runtime/src/__tests__/execution/handoff-return-propagation-regression.test.ts | covered |
| PASS, SUMMARY | yes | apps/runtime/src/__tests__/execution/reasoning-gather-handoff.test.ts:3314 | covered |
| HISTORY | yes | apps/runtime/src/__tests__/routing/routing-executor-helpers.test.ts | covered |
| EXPECT_RETURN | yes | packages/core/src/__tests__/parser-expect-return-alias.test.ts | covered |
| Delegate child rejections | yes | packages/compiler/src/__tests__/validate-cross-agent.test.ts:728 | covered |
| Role rules | yes | packages/compiler/src/__tests__/agent-execution-policy.test.ts | covered |
| Hidden handoff (EXPERIENCE_MODE) | yes | apps/runtime/src/__tests__/execution/ablp-6953-silent-hook-lines.test.ts | scoped out: tunes a handoff |
| HAND_BACK | yes | apps/runtime/src/__tests__/e2e/ablp-3378-specialist-followup.e2e.test.ts | scoped out: tunes a handoff |
| Flow-step HANDOFF | yes | agent-based-parser.ts:4749 | scoped out: tunes a handoff |
| Natural-language WHEN | yes | parser | scoped out: tunes a handoff |
| last_N, other ON_RETURN options | yes | parser:1558 | scoped out: tunes a handoff |
| Remote, timeout, ON_FAILURE | yes | parser:1569 | scoped out: tunes a handoff |
| Router GATHER used in route WHEN | no | reasoning-executor.ts:1096-1111, 4237-4257; scripted run | covered as a mistake |
| Claims flow (route on intent, specialist gathers) | yes | scripted run; no repo test found | covered |
| Router clarifying question | yes | prompt-builder.ts:5996; no test found | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Scripted-model runs | covered | No live LLM |
| Companion resources identified | Every TO target is defined | covered | none |
| Variables have sources | INTENTS, GATHER+PASS, MEMORY+MAP | covered | none |
| Failure behavior verified | Source reading | covered | Silent customer not stated |
| Customer verification path | Verification section | covered | Run with a scripted model |
| Production checklist | Article | covered | none |

## Example validation

`parseAgentBasedABL` + `compileABLtoIR`, project agents compiled together. Built packages of 2026-12-20; some source files are newer.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Support_Hub | full-document | parse + compile | pass | none | kept |
| Block 2: Billing_Agent | full-document | parse + compile | pass | none | kept |
| Block 3: Account_Agent | full-document | parse + compile | pass | none | kept |
| Block 4: Refill_Request_Agent | full-document | parse + compile | pass | none | kept |
| Block 5: Identity_Agent | full-document | parse + compile | pass | none | kept |
| Block 6: Claims_Hub (changed) | full-document | parse + compile | pass | none | kept |
| Block 7: Auto_Claims_Agent | full-document | parse + compile | pass | none | kept |
| Block 8: Home_Claims_Agent | full-document | parse + compile | pass | none | kept |
