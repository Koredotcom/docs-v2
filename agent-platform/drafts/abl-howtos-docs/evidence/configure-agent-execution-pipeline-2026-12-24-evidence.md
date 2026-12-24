# Evidence: configure-agent-execution-pipeline

**Date:** 2026-12-24
**Topic:** 1.11 - How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/configure-agent-execution-pipeline-2026-12-24-review.md`
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/configure-agent-execution-pipeline.md`, `agent-platform/abl/how-to/configure-agent-execution-pipeline.mdx`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, branch head `db320f30555`)
**Workflow:** Refresh of an existing article. Prior evidence: `evidence/configure-agent-execution-pipeline-2026-11-01-evidence.md`.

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
| `mode: parallel` (default) | yes | q4 `mode parallel` | covered |
| `mode: sequential` | yes | q4 `mode sequential` | covered |
| Invalid `mode` in agent file | accepted silently | inv `mode: bogus` | covered (changed) |
| Threshold or `maxTools` out of range in agent file | accepted silently | inv | covered (changed) |
| Misspelled or snake_case key in `.agent.abl` | dropped silently | inv `short_circuit` | covered (changed) |
| `parentReturn.minConfidence` out of range | compile error | inv; agent-based-parser.ts 12405 | covered (changed) |
| Project values out of range | rejected | inv `project *` | covered |
| `model` in agent block | ignored | q7 `model-field` | covered |
| Workspace pipeline model and fallback | yes (code) | model-resolver.ts 291-374 | covered, not run |
| No pipeline model available | pipeline skipped (code; Studio warning) | studio.json 15198 | covered, not run |
| Tool filter keeps selected tools | yes | q4 `filter two` | covered |
| Fewer than two selected | full set | q4 `filter one` | covered |
| Empty selection | full set, `no_domain_tool_selected` | q4 `filter empty` | covered |
| Unreadable reply | full set | q4 `filter bad` | covered |
| Filter call fails | full set, `model_call_failed` | q4 `filter throw` | covered |
| Filter timeout 10 seconds | yes (code) | tool-filter.ts 36 | covered, not timed |
| More than `maxTools` returned | not trimmed | q4 `filter max2` | covered (changed) |
| No domain tools: filter call skipped | yes (code) | tool-filter.ts 329-628 | covered, not run |
| Trace `pipeline_filter`: `originalToolCount`, `filteredTools`, `fellBack`, `reason` | yes | fld; q4 | covered |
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
| Block 1 `SUPERVISOR: Order_Router` | full-document | `validateABL` | pass | none | kept |
| Block 2 `AGENT: Order_Status_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 3 `AGENT: Order_Returns_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 4 `SUPERVISOR: Insurance_Router` | full-document | `validateABL` | pass | none | kept |
| Block 5 `AGENT: Claims_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 6 `AGENT: Benefits_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 7 `AGENT: Escalation_Agent` | full-document | `validateABL` | pass | none | kept |

All blocks of the proposed draft: 0 errors, 0 warnings. Delegate, parallel and answer-first examples also run (q8, q10).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| ---- | ---- | ---- | ---- |
| Grounding in the code | 2 | Corrected return, hint and model-fallback claims; removed inert settings; added `LEXICAL_FALLBACK`; moved defaults below the examples. | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 3 | Corrected return, hint and model-fallback claims; removed inert settings; added `LEXICAL_FALLBACK`; moved defaults below the examples. | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 3 | Corrected return, hint and model-fallback claims; removed inert settings; added `LEXICAL_FALLBACK`; moved defaults below the examples. | 4 |
| Customer/partner self-service readiness | 3 | Corrected return, hint and model-fallback claims; removed inert settings; added `LEXICAL_FALLBACK`; moved defaults below the examples. | 4 |
| Scenario comprehensiveness | 3 | Corrected return, hint and model-fallback claims; removed inert settings; added `LEXICAL_FALLBACK`; moved defaults below the examples. | 4 |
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
| Senior platform architect | ready | Precedence, defaults and return rules are explicit. | None blocking. Gap: Tool filter has no runnable example. |
| Senior content writer | ready | Example comes early; reference tables follow. | None blocking. Gap: Dense return section. |
| Product manager/customer enablement | ready | Variation table and checklist support rollout. | None blocking. Gap: Opt-out and tool-filter-only setups have no snippet. |

## Known gaps and notes

- All routing runs use a scripted classifier. No live model, Studio or database.
- Product bugs for engineering: quoted `WHEN` can end in an error reply; the circuit breaker does not skip the classifier for multi-intent supervisors; the routing hint is never used.
- 1.10 and 1.11 still overlap.
- Invalid agent pipeline values raise no message (product gap).

## Impact analysis: proposed changes with proof

26 changes against the current article.

### Change 1: Concept, line 15

Now:

> (nothing)

Proposed:

> In agent files, the compiler checks only the `parentReturn.minConfidence` range. Other bad values and misspelled keys raise no message, so use the exact camelCase names.

- **Proof:** Run (invalid values).

### Change 2: Defaults, line 19

Now:

> ### Defaults
> 
> | Setting | Default |
> | ------- | ------- |
> | `enabled` | `false` (project master switch) |
> | `mode` | `parallel` |
> | `shortCircuit.enabled` | `true` |
> | `shortCircuit.confidenceThreshold` | `0.85` |
> | `toolFilter.enabled` | `true` |
> | `toolFilter.maxTools` | `6` |
> | `keywordVeto.enabled` | `true` |
> | `keywordVeto.keywords` | empty list |
> | `intentBridge.enabled` | `true` |
> | `intentBridge.programmaticThreshold` | `0.85` |
> | `intentBridge.guidedThreshold` | `0.5` |
> | `intentBridge.outOfScopeDecline` | `true` |
> | `intentBridge.multiIntentSignal` | `true` |
> | `parentReturn.minConfidence` | Not set. The runtime uses the intent threshold of the supervisor, `0.5` by default. |
> | `parentReturn.ignoreAmbiguous` | `false` |
> 
> The project Runtime Config accepts thresholds from `0` to `1`, `maxTools` from `1` to `100`, and up to 500 veto keywords of 200 characters each. The Studio **Max Tools** field accepts values up to `50`.
> 
> ### Pipeline model
> 
> The classifier and the tool filter use the pipeline model. Set it in the project Runtime Config under **Pipeline Model**:
> 
> - **Default** uses the `tool_selection` model of the project.
> - A workspace model uses that model, and its connection when the model has several.
> 
> The `model` field in `EXECUTION.pipeline` has no effect. Remove it from existing agents. If a selected workspace model fails, the runtime falls back to the default model. When model access is enforced for the project, there is no fallback and the pipeline step is skipped for that turn.

Proposed:

> (nothing)

- **Proof:** Moved below the examples.

### Change 3: Minimal working example, line 52

Now:

> Use this example to enable the pipeline and keep the first deployment conservative. The supervisor needs categories and routes. Without them the classifier does not run.

Proposed:

> Use this example to enable the pipeline and keep the first deployment conservative. The supervisor needs categories, and routes that use them. Without categories the classifier does not run.

- **Proof:** Run.

### Change 4: Full configuration example, line 96

Now:

> This separate supervisor tunes every setting.

Proposed:

> This separate supervisor shows the tuning settings. `toolFilter` takes effect only on an agent with its own tools.

- **Proof:** tool-filter.ts returns early with no tools.

### Change 5: Full configuration example, line 102

Now:

> (nothing)

Proposed:

> LIMITATIONS:
>   - "Cannot answer questions unrelated to insurance claims or benefits"

- **Proof:** Compile.

### Change 6: Full configuration example, line 125

Now:

>       outOfScopeDecline: false

Proposed:

>       outOfScopeDecline: true

- **Proof:** tiered-resolver.ts: threshold is inert when off.

### Change 7: Full configuration example, line 128

Now:

> (nothing)

Proposed:

>       answerFirst: false

- **Proof:** Run (seeded new-project config).

### Change 8: Full configuration example, line 135

Now:

> (nothing)

Proposed:

>     RETURN: true

- **Proof:** Run.

### Change 9: Full configuration example, line 138

Now:

> (nothing)

Proposed:

>     RETURN: true

- **Proof:** Run.

### Change 10: Full configuration example, line 147

Now:

> (nothing)

Proposed:

> GATHER:
>   claim_number:
>     prompt: "What is the claim number?"
>     type: string
>     required: true
> COMPLETE:
>   - WHEN: claim_number IS SET
>     RESPOND: "I have your claim number."

- **Proof:** Run; compile.

### Change 11: Full configuration example, line 161

Now:

> The `parentReturn` block makes the supervisor return the caller from an active specialist only at confidence `0.9` or higher. It also keeps ambiguous replies with the specialist.

Proposed:

> The `parentReturn` block makes the supervisor return the caller at confidence `0.9` or higher when the classifier decides. The [keyword check](#keyword-check) ignores this threshold. The `parentReturn` block also keeps ambiguous replies with the specialist. `answerFirst: false` makes these settings apply even when the project has **Answer Pending Question First** on.

- **Proof:** Run; lexical-reroute tests.

### Change 12: Full configuration example, line 163

Now:

> The veto words `appeal`, `fraud`, and `legal` stop short-circuiting to `Escalation_Agent`. Those messages go to guided reasoning. The runtime never hides escalation handoff tools in guided mode, so the supervisor can still choose the escalation route.

Proposed:

> The veto words `appeal`, `fraud`, and `legal` stop short-circuiting for every route. Those messages go to reasoning. The runtime never hides escalation handoff tools in guided mode, so the supervisor can still choose the escalation route.

- **Proof:** Code.

### Change 13: How it works, line 166

Now:

> (nothing)

Proposed:

> ### Defaults
> 
> A new project starts with the pipeline off and **Answer Pending Question First** on.
> 
> | Setting | Default |
> | ------- | ------- |
> | `enabled` | `false` (project master switch) |
> | `mode` | `parallel` |
> | `shortCircuit.enabled` | `true` |
> | `shortCircuit.confidenceThreshold` | `0.85` |
> | `toolFilter.enabled` | `true` |
> | `toolFilter.maxTools` | `6` |
> | `keywordVeto.enabled` | `true` |
> | `keywordVeto.keywords` | empty list |
> | `intentBridge.enabled` | `true` |
> | `intentBridge.programmaticThreshold` | `0.85` |
> | `intentBridge.guidedThreshold` | `0.5` |
> | `intentBridge.outOfScopeDecline` | `true` |
> | `intentBridge.multiIntentSignal` | `true` |
> | `parentReturn.minConfidence` | Not set. The runtime uses the intent threshold of the supervisor, `0.5` by default. |
> | `parentReturn.ignoreAmbiguous` | `false` |
> | `parentReturn.answerFirst` | `false`. New projects set it to `true`, and it applies while the project pipeline is on. |
> 
> The project Runtime Config accepts thresholds from `0` to `1`, `maxTools` from `1` to `100`, and up to 500 veto keywords of 200 characters each. The Studio **Max Tools** field accepts values up to `50`.
> 
> ### Pipeline model
> 
> The classifier and the tool filter use the pipeline model. Set it in the project Runtime Config under **Pipeline Model**:
> 
> - **Default** uses the `tool_selection` model of the project.
> - A workspace model uses that model, and its connection when the model has several.
> 
> The `model` field in `EXECUTION.pipeline` has no effect. Remove it from existing agents. If the runtime cannot load the selected workspace model (not found, inactive, or no credential), it uses the default model. When model access is enforced for the project, there is no fallback and the pipeline step is skipped for that turn.

- **Proof:** Moved; newProjectPipelineSeed().

### Change 14: Intent bridge thresholds, line 179

Now:

> - `guidedThreshold` is the floor for guided reasoning. At or above it, reasoning runs with routing hints and hidden handoff tools. Below it, the turn is autonomous.

Proposed:

> - `guidedThreshold` is the floor for guided reasoning. At or above it, reasoning runs with unmatched handoff tools hidden. Below it, the turn is autonomous.

- **Proof:** tiered-resolver.ts: hint never read.

### Change 15: Return threshold, line 186

Now:

> ### Return threshold

Proposed:

> ### Return to the supervisor

- **Proof:** Heading.

### Change 16: Return threshold, line 188

Now:

> The `parentReturn` block applies while a specialist is active. The classifier of the supervisor checks each reply. The runtime returns the caller to the supervisor when the reply matches another route at or above the return threshold.

Proposed:

> Return needs `RETURN: true` on the handoff and a specialist that still waits for a reply, for example to a `GATHER` question. With the pipeline on for the supervisor, the table applies.

- **Proof:** Run + code.

### Change 17: Return threshold, line 190

Now:

> - `parentReturn.minConfidence` sets that threshold. The order is the `parentReturn` value in the `EXECUTION.pipeline` block of the supervisor, then the project value, then the intent threshold of the supervisor.
> - `parentReturn.ignoreAmbiguous: true` keeps the specialist in charge when the classifier marks the result as ambiguous.
> - The pipeline must be enabled for the supervisor. Without it, this threshold does not apply.

Proposed:

> | **Answer Pending Question First** | Specialist | Who decides the return | Return thresholds apply |
> | ---- | ---- | ---- | ---- |
> | On | Reasoning | The specialist hands the reply back. | No |
> | On | Flow | The supervisor's classifier, for replies that do not answer the pending question. | Yes |
> | Off | Any | The supervisor's classifier, for each reply. | Yes |

- **Proof:** Run (flow and reasoning specialists).

### Change 18: Return threshold, line 194

Now:

> Set the project values in Studio under the project Runtime Config, in the Reasoning Pipeline section. Select **Custom Return Threshold** to set the confidence. Select **Keep Ambiguous Replies With Specialist** for `ignoreAmbiguous`. A lower threshold returns callers more often. A higher threshold keeps them with the specialist longer.

Proposed:

> Where thresholds apply:
> 
> - The caller returns when the reply matches another route at or above `parentReturn.minConfidence`.
> - The threshold comes from the supervisor's agent value, then the project value, then the supervisor's intent threshold.
> - `parentReturn.ignoreAmbiguous: true` keeps the specialist when the classifier finds two or more requests and marks them as ambiguous.
> 
> Set project values in Studio under the project Runtime Config, in the Reasoning Pipeline section. Select **Custom Return Threshold** for the confidence. Select **Keep Ambiguous Replies With Specialist** for `ignoreAmbiguous`.
> 
> #### Keyword check
> 
> With the pipeline off for the supervisor, or when the classifier is unavailable, a keyword check can still return the caller. Return thresholds do not apply to it. Set `LEXICAL_FALLBACK: never`, `when_unavailable` (default), or `always` inside the supervisor's `INTENTS` to control it. `always` also runs the check when the classifier finds no route or scores below the threshold. `never` turns it off.

- **Proof:** Run; routing-resolver.ts:30-45; lexical-reroute tests.

### Change 19: Tool filter, line 198

Now:

> The tool filter asks the pipeline model for the two to `maxTools` most relevant tools for the message.

Proposed:

> The tool filter asks the pipeline model for the two to `maxTools` most relevant tools for the message. The runtime does not trim a longer answer.

- **Proof:** Code (tool-filter.ts).

### Change 20: Fallbacks, line 207

Now:

> - A failed classifier call or an empty result leads to autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event.
> - After three consecutive pipeline failures for a tenant, a circuit breaker bypasses the pipeline for 60 seconds. One probe then runs.

Proposed:

> - A failed classifier call or an empty result leads to autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event only when the Decision Models feature is on.
> - After three failures in a row for a tenant, a circuit breaker opens for 60 seconds. A supervisor with two or more routes and multi-intent detection on (the default) still calls the classifier. Other agents skip it. After the 60 seconds, one probe runs.

- **Proof:** Run + code; model-resolver.ts.

### Change 21: Common variations, line 223

Now:

> | Control digressions from a specialist | Callers leave specialists too often or too rarely. | `parentReturn.minConfidence` and `parentReturn.ignoreAmbiguous` on the supervisor. |

Proposed:

> | Control digressions from a specialist | Callers leave specialists too often or too rarely. | `parentReturn.answerFirst`, `minConfidence`, and `ignoreAmbiguous` on the supervisor. |

- **Proof:** Editorial.

### Change 22: Verification, line 244

Now:

> (nothing)

Proposed:

> - Deactivate the selected workspace model, without enforced model access. Confirm classification still runs on the default model.

- **Proof:** Run (model fallback, q8).

### Change 23: Verification, line 246

Now:

> - While a specialist is active, send a reply for another route. Confirm that a `digression` event with the `return_to_parent` action appears only at or above the return threshold. Check `classifierThreshold` and `classifierThresholdSource` in the event.
> - Check `pipeline_classify` for the model, categories, and confidence. Check `pipeline_filter` for the filtered tools and the `fellBack` value.

Proposed:

> - With `answerFirst` off and `RETURN: true` on the handoff, send a reply for another route while a specialist is active. Confirm that a `digression` event with the `return_to_parent` action appears only at or above the return threshold. Check `classifierThreshold` and `classifierThresholdSource` in the event.
> - Check `pipeline_classify` for the model, categories, and confidence. On an agent with tools, check `pipeline_filter` for the filtered tools and the `fellBack` value.

- **Proof:** Run.

### Change 24: Common mistakes, line 267

Now:

> (nothing)

Proposed:

> | Tuning return thresholds without `RETURN: true` | The settings look active | Add `RETURN: true` to the handoff. |
> | Tuning return thresholds while `answerFirst` is on | The settings look active | Set `answerFirst: false` first. |

- **Proof:** Run.

### Change 25: Troubleshooting, line 283

Now:

> | Callers return to the supervisor too often or too rarely | The return threshold does not fit the route mix | Check `parentReturn.minConfidence` and the `digression` event. |

Proposed:

> | Callers return to the supervisor too often or too rarely | The return threshold does not fit the route mix | Check `parentReturn.answerFirst`, `parentReturn.minConfidence`, and the `digression` event. |

- **Proof:** Editorial.

### Change 26: Related HowTos, line 288

Now:

> - How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting
> - How to design a supervisor that routes users to specialist agents
> - How to debug routing with traces
> ````

Proposed:

> - [How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting](/agent-platform/abl/how-to/use-agent-execution-pipeline)
> - [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
> - [How to debug routing with traces](/agent-platform/abl/how-to/debug-routing-traces)

- **Proof:** Link targets exist.
