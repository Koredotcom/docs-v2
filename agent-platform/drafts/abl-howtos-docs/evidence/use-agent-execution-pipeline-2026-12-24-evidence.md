# Evidence: use-agent-execution-pipeline

**Date:** 2026-12-24
**Topic:** 1.10 - How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/use-agent-execution-pipeline-2026-12-24-review.md`
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-agent-execution-pipeline.md`, `agent-platform/abl/how-to/use-agent-execution-pipeline.mdx`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, branch head `db320f30555`)
**Workflow:** Refresh of an existing article. Prior evidence: `evidence/use-agent-execution-pipeline-2026-11-01-evidence.md`.

## Validation harness

The real `RuntimeExecutor` and reasoning pipeline ran in vitest with scripted models: a `MockLanguageModelV3` for the classifier and tool filter, and a scripted client for reasoning. Project settings entered through `resolveProjectRuntimeConfigResult`. One service was stubbed: `isProjectModelAccessEnforced` (it needs a database). Circuit breakers were cleared between scenarios. ABL blocks were extracted from the article by script and compiled with `validateABL` (`zz_ev/compile.test.ts`). The build ran in a scratch copy of the repository. No live model, database, channel, or Studio session. The temporary test files were removed after publishing.

Command, from `apps/runtime`: `NO_COLOR=1 ../../node_modules/.bin/vitest run <folder> --retry=0 --testTimeout=300000 --no-file-parallelism`.

Results: `zz_probe` q1-q7 22/22; `zz_rev3` r1-r6 16/16 (independent reviewer, re-run by the author); existing circuit breaker, config, tool filter, tiered resolver, parent return (ABLP-6547, ABLP-6699), and pipeline contract tests 191/191. A probe pass means the probe ran. Findings are in the output.

Test IDs in the tables: `qN` = `zz_probe/qN.test.ts`, `rN` = `zz_rev3/rN.test.ts`, `p13` = `zz_ev/ret.test.ts`, `inv` = `zz_ev/invalid.test.ts`, `fld` = `zz_ev/fields.test.ts`.

## Source files inspected

Line ranges were generated from the files at `db320f30555` by symbol or pattern match.

| File | Purpose |
| ---- | ---- |
| `packages/core/src/parser/agent-based-parser.ts (12390-12453)` | `EXECUTION.pipeline` keys read from agent files: `enabled`, `mode`, `model`, `shortCircuit`, `toolFilter`, `keywordVeto`, `intentBridge`, `parentReturn`. Only `parentReturn.minConfidence` is range-checked (`EXECUTION_PIPELINE_PARENT_RETURN_CONFIDENCE_RANGE`). |
| `packages/core/src/parser/yaml-parser.ts (3285-3347)` | YAML form of the same block, with snake_case aliases. Code reading only. |
| `packages/compiler/src/platform/ir/compiler.ts (1996)` | Pipeline block passes to the IR unchanged. No validation here. |
| `apps/runtime/src/services/pipeline/config.ts (46-131)` | Project master switch, agent opt-out, field precedence agent > project > default. |
| `apps/runtime/src/services/pipeline/config.ts (147-176)` | Return settings precedence; seeded `answerFirst` ignored when the project pipeline is off. |
| `apps/runtime/src/services/pipeline/types.ts (101-136)` | All defaults. |
| `apps/runtime/src/services/pipeline/runtime-contract.ts (466-486)` | Run conditions: categories, then routing rules or intent bridge. |
| `apps/runtime/src/services/pipeline/runtime-contract.ts (96-170)` | Route rules built from `HANDOFF` and `DELEGATE`. |
| `apps/runtime/src/services/pipeline/classifier.ts (289-405)` | Prompt content: categories, scope, recent conversation, output schema. |
| `apps/runtime/src/services/pipeline/classifier.ts (421-481)` | Unknown categories dropped; parse failure sentinel. |
| `apps/runtime/src/services/pipeline/classifier.ts (482-514)` | Relationship dropped below two intents (limits `ignoreAmbiguous`). |
| `apps/runtime/src/services/pipeline/classifier.ts (914-942)` | Whole-word veto from configured words and tool-name parts of three or more characters. |
| `apps/runtime/src/services/pipeline/classifier.ts (1157-1189)` | One intent, category, threshold, veto. |
| `apps/runtime/src/services/pipeline/routing-resolver.ts (146-271)` | Category to target resolution; emits `pipeline_routing_resolve`. |
| `apps/runtime/src/services/pipeline/tiered-resolver.ts (40-141)` | Programmatic, guided, autonomous tiers. |
| `apps/runtime/src/services/pipeline/tiered-resolver.ts (194-238)` | Handoff tools hidden in guided tier. |
| `apps/runtime/src/services/pipeline/tiered-resolver.ts (239-242)` | Name pattern that protects escalation targets. |
| `apps/runtime/src/services/pipeline/intent-bridge.ts (52-95)` | Writes classified intents to session state. |
| `apps/runtime/src/services/pipeline/tool-filter.ts (265-316)` | Expected `{"tools":[...]}`; fallbacks to the full set. |
| `apps/runtime/src/services/pipeline/tool-filter.ts (329-628)` | Domain tools only; budget and failure fallbacks; emits `pipeline_filter`. |
| `apps/runtime/src/services/pipeline/circuit-breaker.ts (30-33)` | Three failures, 60 seconds. |
| `apps/runtime/src/services/pipeline/classifier-unavailable.ts (77-111)` | Failure trace event. |
| `apps/runtime/src/services/pipeline/model-resolver.ts (291-374)` | `default` uses the project tool_selection model; workspace model fallback. Code reading only. |
| `apps/runtime/src/services/execution/reasoning-executor.ts (14115)` | Reasoning turn: config resolution before the classifier gate. |
| `apps/runtime/src/services/execution/reasoning-executor.ts (15463; 15482)` | Redaction of classifier input; breaker ignored for multi-intent supervisors. |
| `apps/runtime/src/services/execution/reasoning-executor.ts (15508)` | Failure event gated on Decision Models. |
| `apps/runtime/src/services/execution/flow-step-executor.ts (6956)` | `ignoreAmbiguous` applied on return. |
| `apps/runtime/src/services/execution/flow-step-executor.ts (27543-27630)` | Answer-first: reasoning specialist skips the check; flow specialist keeps only a valid answer. Read by reviewer, behavior run in r2 and r5. |
| `apps/runtime/src/services/execution/pii-llm-redaction.ts (138)` | Redaction applies only when project input redaction is on. |
| `packages/shared/src/validation/project-runtime-config.ts (735-773)` | Project limits: thresholds 0-1, `maxTools` 1-100, 500 keywords of 200 characters. |
| `packages/shared/src/validation/project-runtime-config.ts (2566)` | New-project seed for answer-first. |
| `apps/studio/src/components/settings/RuntimeConfigTab.tsx (7912-8207)` | Studio controls and labels; `Max Tools` maximum 50. |
| `packages/i18n/locales/en/studio.json (15195-15204)` | Section title, experimental warning, breaker statement shown to users. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ---- | ---- | ---- | ---- |
| Project master switch off | yes | config.ts 52; q1 `off` | covered |
| Agent `enabled: false` opt-out | yes | config.ts 53; q1 `optout` | covered |
| Project on, agent block absent | yes | q4 `filter two` (agent without block) | covered |
| Supervisor with `INTENTS` and `intent.category` routes | yes | q1 `sc` | covered |
| `intent.category` routes, no `INTENTS` | yes | r1 `agent-delegate-category-nointents` | covered |
| Supervisor with `INTENTS`, no routes | yes, classifier runs | r1 `sup-intents-noroutes` | covered by proposed wording |
| Plain agent with `INTENTS`, no routes | no, classifier skipped | q5 `intents no routes`; r1 | covered (changed) |
| Agent with no categories | no, classifier skipped | q1 `nocat` | covered |
| Quoted plain-language `WHEN`, confident match | fails: error reply | q1 `quoted-when`; q3; q4 `allquoted`; q6 `second` | covered as a warning (changed) |
| Quoted `WHEN`, low or middle confidence | reply asks for detail | q6 `low`, `mid` | not described |
| Single-intent short-circuit to handoff | yes | classifier.ts 1157; q1 `sc` | covered |
| Short-circuit to delegate (parent then reasons) | yes | r6 `delegate` | covered (changed) |
| Confidence below threshold | yes, guided | q1 `below` | covered |
| Below `guidedThreshold` | yes, autonomous | q1 `low` | covered |
| `shortCircuit.enabled: false` | yes | q1 `sc-disabled` | covered |
| Agent threshold over project threshold | yes | q4 `agent-wins` | covered |
| Project threshold when agent unset | yes | q4 `project-used` | covered |
| Default threshold 0.85 | yes | types.ts 107; q4 `default-0.85` | covered |
| Veto: configured word, whole word only | yes | q1 `veto-config`, `veto-substring` | covered |
| Veto: tool-name part (`get_order` blocks "get") | yes | q4 `veto "get it done"` | covered |
| Unknown category from classifier | dropped | classifier.ts 439; q1 `unknown-cat` | covered |
| Unparseable classifier reply | autonomous | q1 `garbage` | covered |
| Classifier call throws | turn continues; reply was replaced | q1 `fail0` | covered in part; replacement untraced |
| Out-of-scope decline | yes | q1 `oos` | covered |
| Decline below `programmaticThreshold` | no decline | q1 `oos-low` | covered |
| Decline without `LIMITATIONS` | no decline | q1 `oos-nolim` | covered |
| `outOfScopeDecline: false` | no decline | q1 `oos-offflag` | covered |
| Decline in an agent reached by handoff | skipped | q5 `decline child` | covered |
| Guided tier hides unmatched handoffs | yes | q1 `guided-tools` | covered |
| Escalation target kept by name | yes, separate word only | tiered-resolver.ts 240; q1 `guided-esc-tools` | covered (changed) |
| Two intents, default `MULTI_INTENT` | queued | q5 `multi def-high` | covered (changed) |
| Two intents, `strategy: parallel` | run together | q5 `multi both-high`, `one-low` | covered (changed) |
| Dependent requests run in sequence | gap | not run | sentence removed |
| Three failures, multi-intent supervisor | classifier still called | q2; r1 `brk-default` | covered (changed) |
| Three failures, other agents | classifier skipped | r1 `brk-mi-off`, `brk-one-route`, `brk-plain` | covered (changed) |
| Breaker reset after 60 seconds | yes | circuit-breaker.ts 33; existing test | covered |
| `pipeline_classifier_unavailable` event | only with Decision Models | reasoning-executor.ts 15508; q1 `fail0` | covered (changed) |
| Trace `pipeline_classify`: `intents`, `categoryCount`, `toolContextCount`, `model`, `latencyMs` | yes | fld | event name covered |
| Trace `pipeline_routing_resolve`: `intentCount`, `classifierMode`, `matches` | yes | fld | event name covered |
| Trace `pipeline_intent_bridge`: `tier`, `matched`, `targetAgent`, `intentState` | yes | fld | not named |
| Trace `pipeline_tiered_action`: `tier`, `action`, `details` | yes | fld | covered |
| Trace `digression`: `action`, `classifierConfidence`, `classifierThreshold`, `classifierThresholdSource` | yes | fld; q5 | covered |
| Return needs `RETURN: true` | yes | r5 `noRETURN-off`, `RETURN-off`; p13 | covered (changed) |
| Specialist with nothing to wait for | returns at once | p13 before `GATHER` was added | covered (changed, 1.11) |
| Return threshold default 0.5 | yes | q5 `return default`, `below-default` | covered |
| Return threshold set by supervisor | yes | q5 `agent-0.9-low`, `-high` | covered |
| Return threshold set by project | yes | q5 `project-0.9` | covered |
| `ignoreAmbiguous`, two or more intents | keeps specialist | q5 `amb2-ignore` | covered |
| `ignoreAmbiguous`, one intent | no effect | q5 `amb-ignore` | covered (changed) |
| `answerFirst` on, reasoning specialist | no topic check | r5 `RETURN-seeded` | covered (changed) |
| `answerFirst` on, flow specialist, non-answer | still returns | r2 `flow-RETURN-seeded-nonanswer` | covered (changed) |
| `answerFirst: false` in ABL over project true | yes | q5 `af-abl-off`; r5 | covered (changed) |
| `answerFirst` seeded for new projects | yes (code) | project-runtime-config.ts 2566 | covered, not run |
| Supervisor opted out: no return check | yes | q5 `sup-optout` | covered |
| Decision scores settings (`decisionScoresToLlm`, `decisionScoresTopK`) | gap | RuntimeConfigTab.tsx 7989 | out of scope: needs a routing provider |
| PII redaction of classifier input | yes (code) | pii-llm-redaction.ts 138 | covered (changed), not run |
| Keyword check on return; `LEXICAL_FALLBACK` | yes | agent-based-parser.ts 16204-16218; routing-resolver.ts 30-45; flow-step-executor.ts 6315, 6927; lexical-reroute tests run with the project pipeline off | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ---- | ---- | ---- | ---- |
| Runtime behavior verified | q1-q7, r1-r6, p13, inv | covered | Capture a trace from a real project with a real classifier model. |
| Required companion resources identified | Example blocks compile as a set; project switch and pipeline model named | covered | none |
| Referenced variables have sources | `intent.category` comes from the classifier; `claim_number` from the new `GATHER` (1.11) | covered | none |
| Fallback/failure/ambiguity behavior verified | q1, q2, q4, q5, r1 | covered | Reply replacement after a classifier failure is untraced. |
| Customer verification path defined | Article Verification section; event names confirmed in fld | covered | Failure event needs Decision Models. |
| Production readiness checklist included | In both articles | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ---- | ---- | ---- | ---- | ---- | ---- |
| Block 1 `SUPERVISOR: Support_Router` | full-document | `validateABL` | pass | none | kept |
| Block 2 `AGENT: Billing_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 3 `AGENT: Technical_Support_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 4 `AGENT: General_Fallback_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 5 `AGENT: Account_Assistant` | full-document | `validateABL` | pass | none | kept |
| Block 6 `AGENT: Fee_Lookup_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 7 `MULTI_INTENT:` | section-snippet (harness) | `validateABL` | pass | none | kept |
| Block 8 `EXECUTION:` | section-snippet (harness) | `validateABL` | pass | none | kept |
| Block 9 `AGENT: Billing_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 10 `HANDOFF:` | section-snippet (harness) | `validateABL` | pass | none | kept |

All blocks of the proposed draft: 0 errors, 0 warnings. Delegate, parallel and answer-first examples also run (q8, q10).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| ---- | ---- | ---- | ---- |
| Grounding in the code | 2 | Corrected the keyword-check and hint claims; completed the return example; added delegate and parallel examples. | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 3 | Corrected the keyword-check and hint claims; completed the return example; added delegate and parallel examples. | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 3 | Corrected the keyword-check and hint claims; completed the return example; added delegate and parallel examples. | 4 |
| Customer/partner self-service readiness | 4 | none | 4 |
| Scenario comprehensiveness | 3 | Corrected the keyword-check and hint claims; completed the return example; added delegate and parallel examples. | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass. Scored by an independent reviewer (no live run).

## Red-team coverage pass

| Question | Result | Evidence or correction |
| ---- | ---- | ---- |
| Inspected parser, type, compiler, runtime, tests, examples? | pass | Source and scenario tables |
| Searched synonyms and neighboring constructs? | pass | `delegate`, `digression`, lexical fallback |
| Every authoring style, alias, default, fallback? | pass | Keyword fallback covered |
| Optional distinct from required? | pass | Project switch, opt-out, `RETURN` |
| Reasoning use of free-form guidance explained? | pass | Plain-language `WHEN`; warning under the pipeline |
| No preferred pattern presented as the only one? | pass | Handoff, delegate, module |
| Another supported way omitted? | pass | None found |
| What evidence answers "all scenarios?" | pass | Scenario and variant map |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ---- | ---- | ---- | ---- |
| Senior platform architect | ready | Short-circuit conditions and tiers are testable. | None blocking. Gap: No live-model run; quoted-`WHEN` failure rests on a scripted probe. |
| Senior content writer | ready | Clear concept, then example, then behavior. | None blocking. Gap: Three "See How to ..." mentions are plain text. |
| Product manager/customer enablement | ready | Verification steps name the trace events. | None blocking. Gap: The warning says a plain-language route can fail, with no fix date. |

## Known gaps and notes

- All routing runs use a scripted classifier. No live model, Studio or database.
- Product bugs for engineering: quoted `WHEN` can end in an error reply; the circuit breaker does not skip the classifier for multi-intent supervisors; the routing hint is never used.
- 1.10 and 1.11 still overlap.

## Impact analysis: proposed changes with proof

20 changes against the current article.

### Change 1: Opening, line 4

Now:

> (nothing)

Proposed:

> > **Warning:** With the pipeline on, route with `intent.category` conditions only. A quoted plain-language `WHEN` can end in the reply "I was unable to complete the response. Please try again."

- **Proof:** Run (quoted WHEN probe).

### Change 2: Requirements, line 26

Now:

> - The agent has route conditions that use `intent.category`, or the agent declares `INTENTS`. Without categories, the classifier does not run.

Proposed:

> - The agent has categories. A supervisor gets them from `INTENTS` or from `intent.category` conditions. A plain agent also needs `HANDOFF` or `DELEGATE` routes.

- **Proof:** Run + code.

### Change 3: Minimal working example, line 95

Now:

> The pipeline resolves routes with the `intent.category` condition. A quoted plain-language `WHEN` sentence does not select a route in the pipeline. Use `intent.category` conditions for any route you want the pipeline to choose.

Proposed:

> (nothing)

- **Proof:** Replaced by the warning.

### Change 4: How it works, line 101

Now:

> For each user message, the runtime follows this order:

Proposed:

> Each user message goes through four steps:

- **Proof:** Editorial.

### Change 5: How it works, line 103

Now:

> 1. The classifier assigns each intent a category and a confidence score. The classifier sees the current message and the last four conversation messages. The runtime redacts PII before it sends them.
> 2. The runtime resolves each category to a route. The first matching `WHEN` condition, in priority order, selects the target.
> 3. The runtime checks whether to short-circuit.
> 4. If the runtime does not short-circuit, the intent bridge picks a tier.

Proposed:

> 1. The classifier gives each request a category and a confidence score.
> 2. The first matching `WHEN` condition, in priority order, selects the target.
> 3. The runtime short-circuits if the request is clear enough.
> 4. Otherwise the intent bridge picks how much help reasoning gets.
> 
> The classifier sees the current message and the last four conversation messages. If the project redacts PII on input, customer messages are redacted first.

- **Proof:** Run (PII redaction, q9).

### Change 6: Short-circuit, line 118

Now:

> When these conditions hold, the runtime hands off to the target (or runs the delegate) without a reasoning turn.

Proposed:

> When these conditions hold, the runtime hands off to the target without a reasoning turn, or runs the delegate before the agent reasons.

- **Proof:** Run (delegate).

### Change 7: Intent bridge tiers, line 136

Now:

> | Guided | Confidence is at or above `guidedThreshold`. | Reasoning runs with hints. The runtime hides handoff tools for unmatched targets and (superseded: the hint is never used). Escalation targets are never hidden. |

Proposed:

> | Guided | Confidence is at or above `guidedThreshold`. | Reasoning runs. The runtime hides handoff tools for unmatched targets. It never hides a target with `escalate` or `escalation` as a separate word in its name, such as `Escalation_Agent`. |

- **Proof:** tiered-resolver.ts: routingHint is never read; name rule for escalation.

### Change 8: Multiple intents, line 143

Now:

> When the classifier finds two or more requests, no single-route short-circuit happens. With `multiIntentSignal` on, the guided tier adds a multi-intent hint. When `MULTI_INTENT` and `intentBridge` are enabled, every request resolves to a target, and every confidence is at or above the short-circuit threshold, the runtime runs a multi-intent plan. Independent requests run in parallel. Dependent requests run in sequence. See How to handle multiple intents in one user message.

Proposed:

> When the classifier finds two or more requests, no single-route short-circuit happens. With `multiIntentSignal` on, and every request at or above `guidedThreshold`, the guided tier plans the requests or asks the customer to clarify. The `MULTI_INTENT` settings decide how the requests run. By default, the runtime queues them. With `strategy: parallel`, it can run them at the same time. See How to handle multiple intents in one user message.

- **Proof:** Run (multi-intent); tiered-resolver.ts.

### Change 9: Failure behavior, line 147

Now:

> - If the classifier call fails or returns no usable result, the turn continues in autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event.
> - After three consecutive pipeline failures for a tenant, a circuit breaker bypasses the pipeline for 60 seconds.

Proposed:

> - If the classifier call fails or returns no usable result, the turn continues in autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event only when the Decision Models feature is on.
> - After three failures in a row for a tenant, a circuit breaker opens for 60 seconds. A supervisor with two or more routes and multi-intent detection on (the default) still calls the classifier. Other agents skip it.

- **Proof:** Run + code.

### Change 10: Sensitive keyword veto, line 161

Now:

> Add words to `keywordVeto.keywords` when they must never short-circuit. A vetoed message goes to the guided tier, where the supervisor reasons about the route.

Proposed:

> Add words to `keywordVeto.keywords` when they must never short-circuit. A vetoed message goes to reasoning, where the supervisor chooses the route.

- **Proof:** Code: low confidence lands in the autonomous tier.

### Change 11: Return from a specialist to the supervisor, line 175

Now:

> (nothing)

Proposed:

> ### Delegate instead of hand off
> 
> Use `DELEGATE` when the agent must stay in charge and only needs a result. A confident match runs the delegate before the agent reasons.
> 
> ```abl
> AGENT: Account_Assistant
> GOAL: "Answer account questions and check fees"
> PERSONA: "Concise account assistant"
> 
> INTENTS:
>   fee_lookup: "Questions about account fees and charges."
> 
> EXECUTION:
>   pipeline:
>     enabled: true
>     mode: sequential
> 
> DELEGATE:
>   - AGENT: Fee_Lookup_Agent
>     WHEN: intent.category == "fee_lookup"
>     PURPOSE: "Look up the fees that apply"
>     INPUT: {}
>     RETURNS: {}
> ```
> 
> ```abl
> AGENT: Fee_Lookup_Agent
> GOAL: "Explain account fees"
> PERSONA: "Fee specialist"
> ```
> 
> ### Run several requests together
> 
> Add this block to the supervisor to let the requests run at the same time. Without it, the runtime queues them.
> 
> ```abl
> MULTI_INTENT:
>   strategy: parallel
> ```

- **Proof:** Run + compile (delegate, parallel).

### Change 12: Return from a specialist to the supervisor, line 177

Now:

> The classifier also runs while a specialist is active. It checks each reply against the routes of the supervisor. The runtime returns the caller to the supervisor when the reply matches another route with enough confidence. The pipeline must be enabled for the supervisor.

Proposed:

> A specialist returns the caller only when the handoff declares `RETURN: true`. With the pipeline off for the supervisor, a keyword check can still return the caller.

- **Proof:** Existing lexical-reroute tests with the project pipeline off; run.

### Change 13: Return from a specialist to the supervisor, line 179

Now:

> The `parentReturn` block in the `EXECUTION.pipeline` block of the supervisor sets two controls:

Proposed:

> New projects also have **Answer Pending Question First** on. A reasoning specialist then gets each reply and hands it back itself. To have the supervisor's classifier check replies instead, turn it off for the supervisor:

- **Proof:** Run (answerFirst).

### Change 14: Return from a specialist to the supervisor, line 181

Now:

> | Setting | Effect |
> | ------- | ------ |
> | `minConfidence` | Sets the confidence the classifier needs to return the caller. When unset, the runtime uses the intent threshold of the supervisor, which is `0.5` by default. |
> | `ignoreAmbiguous` | When `true`, the specialist keeps a reply that the classifier marks as ambiguous. The default is `false`. |

Proposed:

> ```abl
> EXECUTION:
>   pipeline:
>     enabled: true
>     parentReturn:
>       answerFirst: false
>       minConfidence: 0.9
> ```

- **Proof:** Compile; run.

### Change 15: Return from a specialist to the supervisor, line 186

Now:

> A reply below the threshold stays with the specialist, unless the lexical fallback policy of the supervisor allows a keyword match. See How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks for the project-level settings.

Proposed:

> Then add `RETURN: true` to the `Billing_Agent` entry. The specialist must still wait for a reply, such as an answer to a `GATHER` question:
> 
> ```abl
> AGENT: Billing_Agent
> GOAL: "Resolve billing, invoice, refund, and payment questions"
> PERSONA: "Billing specialist"
> GATHER:
>   invoice_number:
>     prompt: "Which invoice is this about?"
>     type: string
>     required: true
> COMPLETE:
>   - WHEN: invoice_number IS SET
>     RESPOND: "I have your invoice number."
> ```
> 
> ```abl
> HANDOFF:
>   - TO: Billing_Agent
>     WHEN: intent.category == "billing"
>     SUMMARY: "User needs billing support"
>     RETURN: true
> ```
> 
> See How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks for who decides the return and for every return setting.

- **Proof:** Compile; run (return).

### Change 16: Verification, line 196

Now:

> - While a specialist is active, ask for another specialist's topic. Confirm a `digression` event with the `return_to_parent` action, `classifierConfidence`, and `classifierThreshold`.

Proposed:

> - With **Answer Pending Question First** off and `RETURN: true` on the handoff, ask for another specialist's topic while a specialist waits for a reply. Confirm a `digression` event with the `return_to_parent` action, `classifierConfidence`, and `classifierThreshold`.

- **Proof:** Run.

### Change 17: Troubleshooting, line 229

Now:

> | No `pipeline_classify` event | The agent has no categories or routes, or the circuit breaker is open | Check `INTENTS`, route conditions, and recent classifier failures. |

Proposed:

> | No `pipeline_classify` event | The agent has no routes or categories, or the circuit breaker is open | Check `INTENTS`, route conditions, and recent classifier failures. |

- **Proof:** Run.

### Change 18: Troubleshooting, line 231

Now:

> | Common word blocks short-circuiting | A tool name contains the word | Rename the tool or accept the veto. |
> | Every request goes to the first route | The route `WHEN` uses plain-language text | Switch to `intent.category` conditions. |

Proposed:

> | Common word blocks short-circuiting | A tool name contains the word, such as `get` in `get_order` | Rename the tool or accept the veto. |
> | The customer gets "I was unable to complete the response" on a clear request | The route `WHEN` uses quoted plain-language text | Switch to `intent.category` conditions. |

- **Proof:** Run.

### Change 19: Troubleshooting, line 235

Now:

> | The caller stays with a specialist after asking for another topic | The reply scores below the return threshold, the classifier marks it ambiguous with `ignoreAmbiguous` on, or the pipeline is off for the supervisor | Check `classifierConfidence`, `classifierThreshold`, and `classifierThresholdSource` in the `digression` event. |

Proposed:

> | The caller stays with a specialist after asking for another topic | The reply scores below the return threshold, the classifier marks it ambiguous with `ignoreAmbiguous` on, **Answer Pending Question First** is on, the handoff has no `RETURN: true`, or, with the pipeline off, the reply matched no keyword | Check `classifierConfidence`, `classifierThreshold`, and `classifierThresholdSource` in the `digression` event. |

- **Proof:** Run + code.

### Change 20: Related HowTos, line 240

Now:

> - How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks
> - How to design a supervisor that routes users to specialist agents
> - How to route users by intent
> - How to handle multiple intents in one user message
> - How to debug routing with traces
> ````

Proposed:

> - [How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline)
> - [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
> - [How to route users by intent](/agent-platform/abl/how-to/route-by-user-intent)
> - [How to handle multiple intents in one user message](/agent-platform/abl/how-to/handle-multiple-intents)
> - [How to debug routing with traces](/agent-platform/abl/how-to/debug-routing-traces)

- **Proof:** Link targets exist.
