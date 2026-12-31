# HowTo Review: configure-agent-execution-pipeline

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/configure-agent-execution-pipeline.md`
**Topic:** 1.11 - How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks
**Verdict:** update-needed

## Proposed changes

- Fix the full example so return works: `RETURN: true`, `answerFirst: false`, `GATHER`, `LIMITATIONS`, `outOfScopeDecline: true` (code change).
- Add the return decision table and the keyword check.
- Fix breaker, model fallback, hint and invalid-value claims.
- Move defaults and model selection below the examples.

## Deletions

- "Routing hints": the model never gets them.
- "If a selected workspace model fails": narrowed to "cannot load".
- Defaults and pipeline model sections: moved below the examples, not deleted.

## Evidence

Before and after text for each change: "Impact analysis" in `../evidence/configure-agent-execution-pipeline-2026-12-24-evidence.md`.

| Claim | Current evidence | Impact |
| ---- | ---- | ---- |
| Concept (line 15) | Run (invalid values) | Change 1 |
| Defaults (line 19) | Moved below the examples | Change 2 |
| Minimal working example (line 52) | Run | Change 3 |
| Full configuration example (line 96) | tool-filter.ts returns early with no tools | Change 4 |
| Full configuration example (line 102) | Compile | Change 5 |
| Full configuration example (line 125) | tiered-resolver.ts: threshold is inert when off | Change 6 |
| Full configuration example (line 128) | Run (seeded new-project config) | Change 7 |
| Full configuration example (line 135) | Run | Change 8 |
| Full configuration example (line 138) | Run | Change 9 |
| Full configuration example (line 147) | Run; compile | Change 10 |
| Full configuration example (line 161) | Run; lexical-reroute tests | Change 11 |
| Full configuration example (line 163) | Code | Change 12 |
| How it works (line 166) | Moved; newProjectPipelineSeed() | Change 13 |
| Intent bridge thresholds (line 179) | tiered-resolver.ts: hint never read | Change 14 |
| Return threshold (line 186) | Heading | Change 15 |
| Return threshold (line 188) | Run + code | Change 16 |
| Return threshold (line 190) | Run (flow and reasoning specialists) | Change 17 |
| Return threshold (line 194) | Run; routing-resolver.ts:30-45; lexical-reroute tests | Change 18 |
| Tool filter (line 198) | Code (tool-filter.ts) | Change 19 |
| Fallbacks (line 207) | Run + code; model-resolver.ts | Change 20 |
| Common variations (line 223) | Editorial | Change 21 |
| Verification (line 244) | Run (model fallback, q8) | Change 22 |
| Verification (line 246) | Run | Change 23 |
| Common mistakes (line 267) | Run | Change 24 |
| Troubleshooting (line 283) | Editorial | Change 25 |
| Related HowTos (line 288) | Link targets exist | Change 26 |

## Quality scores (final)

Grounding 4, Depth 4, Readability 4, Coverage 4, Search 4, Completeness 4, Self-service 4, Scenario 4, Article 4. Gate: pass. Red-team: pass. Personas: all ready. Scored by an independent reviewer.

## Example validation

All `abl` blocks: 0 errors, 0 warnings. Not tested: live model, Studio, database.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/configure-agent-execution-pipeline.md`
- `agent-platform/abl/how-to/configure-agent-execution-pipeline.mdx`

## Proposed article text

`````markdown
# How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks

Use this guide to tune the agent execution pipeline: the classifier model, the execution mode, confidence thresholds, tool filtering, keyword veto, intent bridging, and fallback behavior.

## Concept

`EXECUTION.pipeline` settings are routing controls. They do not replace the handoff rules of the supervisor. They decide how much the runtime relies on a classification pass before the normal reasoning path.

The runtime resolves the effective configuration in this order:

1. The project enables the pipeline. If the project does not enable it, the agent settings have no effect.
2. The agent can opt out with `enabled: false`. An agent opt-out wins over a project that enables the pipeline.
3. For each field, the agent value wins, then the project value, then the default.

In agent files, the compiler checks only the `parentReturn.minConfidence` range. Other bad values and misspelled keys raise no message, so use the exact camelCase names.

The `parentReturn` settings follow the same order. The runtime reads the agent value from the supervisor, not from the specialist.

Two settings exist only at the project level: the pipeline model and the master switch. Set them in Studio under the project Runtime Config, in the Reasoning Pipeline section.

## Minimal working example

Use this example to enable the pipeline and keep the first deployment conservative. The supervisor needs categories, and routes that use them. Without categories the classifier does not run.

```abl
SUPERVISOR: Order_Router
GOAL: "Route order questions with a conservative execution pipeline"
PERSONA: "Concise order routing supervisor"

INTENTS:
  order_status: "Questions about where an order is or when it arrives."
  returns: "Requests to return or exchange an item."

EXECUTION:
  pipeline:
    enabled: true
    mode: sequential
    shortCircuit:
      enabled: true
      confidenceThreshold: 0.9

HANDOFF:
  - TO: Order_Status_Agent
    WHEN: intent.category == "order_status"
    SUMMARY: "User needs order status"
  - TO: Order_Returns_Agent
    WHEN: intent.category == "returns"
    SUMMARY: "User needs a return or exchange"
```

```abl
AGENT: Order_Status_Agent
GOAL: "Answer order status and delivery date questions"
PERSONA: "Order status specialist"
```

```abl
AGENT: Order_Returns_Agent
GOAL: "Guide customers through returns and exchanges"
PERSONA: "Returns specialist"
```

This example uses `sequential` mode and allows short-circuiting only at confidence `0.9` or higher. The project must also enable the pipeline.

## Full configuration example

This separate supervisor shows the tuning settings. `toolFilter` takes effect only on an agent with its own tools.

```abl
SUPERVISOR: Insurance_Router
GOAL: "Route insurance requests with tuned classifier thresholds and fallbacks"
PERSONA: "Careful insurance routing supervisor"

LIMITATIONS:
  - "Cannot answer questions unrelated to insurance claims or benefits"

INTENTS:
  claims: "Requests to file, check, or update a claim."
  benefits: "Questions about coverage, eligibility, benefits, or plan rules."
  escalation: "Appeals, fraud, legal risk, or complaints."

EXECUTION:
  pipeline:
    enabled: true
    mode: parallel
    shortCircuit:
      enabled: true
      confidenceThreshold: 0.92
    toolFilter:
      enabled: true
      maxTools: 3
    keywordVeto:
      enabled: true
      keywords: ["appeal", "fraud", "legal"]
    intentBridge:
      enabled: true
      programmaticThreshold: 0.88
      guidedThreshold: 0.6
      outOfScopeDecline: true
      multiIntentSignal: true
    parentReturn:
      answerFirst: false
      minConfidence: 0.9
      ignoreAmbiguous: true

HANDOFF:
  - TO: Claims_Agent
    WHEN: intent.category == "claims"
    SUMMARY: "User needs claims support"
    RETURN: true
  - TO: Benefits_Agent
    WHEN: intent.category == "benefits"
    SUMMARY: "User needs benefits support"
    RETURN: true
  - TO: Escalation_Agent
    WHEN: intent.category == "escalation"
    SUMMARY: "User may need escalation review"
```

```abl
AGENT: Claims_Agent
GOAL: "Help members with claim filing and claim status"
PERSONA: "Claims support specialist"
GATHER:
  claim_number:
    prompt: "What is the claim number?"
    type: string
    required: true
COMPLETE:
  - WHEN: claim_number IS SET
    RESPOND: "I have your claim number."
```

```abl
AGENT: Benefits_Agent
GOAL: "Explain plan benefits, coverage, and eligibility"
PERSONA: "Benefits specialist"
```

```abl
AGENT: Escalation_Agent
GOAL: "Handle escalations, complaints, appeals, and risk-sensitive requests"
PERSONA: "Escalation specialist"
```

The `parentReturn` block makes the supervisor return the caller at confidence `0.9` or higher when the classifier decides. The [keyword check](#keyword-check) ignores this threshold. The `parentReturn` block also keeps ambiguous replies with the specialist. `answerFirst: false` makes these settings apply even when the project has **Answer Pending Question First** on.

The veto words `appeal`, `fraud`, and `legal` stop short-circuiting for every route. Those messages go to reasoning. The runtime never hides escalation handoff tools in guided mode, so the supervisor can still choose the escalation route.

## How it works

### Defaults

A new project starts with the pipeline off and **Answer Pending Question First** on.

| Setting | Default |
| ------- | ------- |
| `enabled` | `false` (project master switch) |
| `mode` | `parallel` |
| `shortCircuit.enabled` | `true` |
| `shortCircuit.confidenceThreshold` | `0.85` |
| `toolFilter.enabled` | `true` |
| `toolFilter.maxTools` | `6` |
| `keywordVeto.enabled` | `true` |
| `keywordVeto.keywords` | empty list |
| `intentBridge.enabled` | `true` |
| `intentBridge.programmaticThreshold` | `0.85` |
| `intentBridge.guidedThreshold` | `0.5` |
| `intentBridge.outOfScopeDecline` | `true` |
| `intentBridge.multiIntentSignal` | `true` |
| `parentReturn.minConfidence` | Not set. The runtime uses the intent threshold of the supervisor, `0.5` by default. |
| `parentReturn.ignoreAmbiguous` | `false` |
| `parentReturn.answerFirst` | `false`. New projects set it to `true`, and it applies while the project pipeline is on. |

The project Runtime Config accepts thresholds from `0` to `1`, `maxTools` from `1` to `100`, and up to 500 veto keywords of 200 characters each. The Studio **Max Tools** field accepts values up to `50`.

### Pipeline model

The classifier and the tool filter use the pipeline model. Set it in the project Runtime Config under **Pipeline Model**:

- **Default** uses the `tool_selection` model of the project.
- A workspace model uses that model, and its connection when the model has several.

The `model` field in `EXECUTION.pipeline` has no effect. Remove it from existing agents. If the runtime cannot load the selected workspace model (not found, inactive, or no credential), it uses the default model. When model access is enforced for the project, there is no fallback and the pipeline step is skipped for that turn.

### Mode

- `parallel` runs the classifier and the tool filter at the same time. It is faster, but the tool filter call runs even when the classifier short-circuits.
- `sequential` runs the classifier first. If the turn short-circuits, the tool filter does not run. This costs less and adds latency when the turn does not short-circuit.

### Short-circuit threshold

`shortCircuit.confidenceThreshold` is the only threshold that controls direct routing. A single intent with a category, a confidence at or above the threshold, one resolved target, and no veto match routes without a reasoning turn. Higher values reduce misroutes and send more traffic to guided reasoning.

### Intent bridge thresholds

- `programmaticThreshold` applies only to out-of-scope decline. The agent declines when every intent is out of scope, confidence is at or above this value, `outOfScopeDecline` is `true`, and the agent declares `LIMITATIONS`.
- `guidedThreshold` is the floor for guided reasoning. At or above it, reasoning runs with unmatched handoff tools hidden. Below it, the turn is autonomous.
- Set `guidedThreshold` below `programmaticThreshold` and below `shortCircuit.confidenceThreshold`.

### Keyword veto

`keywordVeto.keywords` stops short-circuiting when a word appears in the message. The match is by whole word and ignores case. The runtime also adds the words from the names of the agent tools, split on underscores. Words shorter than three characters are ignored. Handoff and delegate tools add no words.

### Return to the supervisor

Return needs `RETURN: true` on the handoff and a specialist that still waits for a reply, for example to a `GATHER` question. With the pipeline on for the supervisor, the table applies.

| **Answer Pending Question First** | Specialist | Who decides the return | Return thresholds apply |
| ---- | ---- | ---- | ---- |
| On | Reasoning | The specialist hands the reply back. | No |
| On | Flow | The supervisor's classifier, for replies that do not answer the pending question. | Yes |
| Off | Any | The supervisor's classifier, for each reply. | Yes |

Where thresholds apply:

- The caller returns when the reply matches another route at or above `parentReturn.minConfidence`.
- The threshold comes from the supervisor's agent value, then the project value, then the supervisor's intent threshold.
- `parentReturn.ignoreAmbiguous: true` keeps the specialist when the classifier finds two or more requests and marks them as ambiguous.

Set project values in Studio under the project Runtime Config, in the Reasoning Pipeline section. Select **Custom Return Threshold** for the confidence. Select **Keep Ambiguous Replies With Specialist** for `ignoreAmbiguous`.

#### Keyword check

With the pipeline off for the supervisor, or when the classifier is unavailable, a keyword check can still return the caller. Return thresholds do not apply to it. Set `LEXICAL_FALLBACK: never`, `when_unavailable` (default), or `always` inside the supervisor's `INTENTS` to control it. `always` also runs the check when the classifier finds no route or scores below the threshold. `never` turns it off.

### Tool filter

The tool filter asks the pipeline model for the two to `maxTools` most relevant tools for the message. The runtime does not trim a longer answer.

- It filters only the domain tools of the agent. System, handoff, and delegate tools always stay available.
- It skips the model call when the agent has no domain tools.
- It keeps the full tool set when the model call fails, times out after 10 seconds, returns an unreadable answer, selects fewer than two tools, or the prompt exceeds its size budget.
- It also keeps the full domain tool set when the selection is empty or holds no domain tool. A message such as "yes" can read as needing no tools, so the runtime does not remove the data tools of the agent. The `pipeline_filter` event shows `fellBack` as `true` and the reason `no_domain_tool_selected`.

### Fallbacks

- A failed classifier call or an empty result leads to autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event only when the Decision Models feature is on.
- After three failures in a row for a tenant, a circuit breaker opens for 60 seconds. A supervisor with two or more routes and multi-intent detection on (the default) still calls the classifier. Other agents skip it. After the 60 seconds, one probe runs.
- Classified categories that match no route leave the decision to the supervisor.

Since none of the `HANDOFF` entries in the full configuration example declare `HISTORY`, each specialist receives the full conversation history by default (the current platform default when `HISTORY` is omitted).

## Common variations

| Variation | Use when | Configuration focus |
| --------- | -------- | ------------------- |
| Conservative launch | Misroutes are expensive or the category set is new. | `mode: sequential`, high `confidenceThreshold`, keyword veto enabled. |
| Low-latency routing | You have a measured latency budget and strong monitoring. | `mode: parallel`, small `maxTools`, tuned thresholds. |
| Classifier-assisted but not autonomous | The classifier should guide reasoning but not route alone. | `shortCircuit.enabled: false`, tuned `guidedThreshold`. |
| Sensitive-topic routing | Legal, fraud, cancellation, refund, or complaint paths need extra review. | `keywordVeto.keywords` and an escalation route. |
| Out-of-scope decline | The agent must refuse unrelated requests without a reasoning turn. | `outOfScopeDecline: true`, `LIMITATIONS`, tuned `programmaticThreshold`. |
| Agent opt-out | The project enables the pipeline but one agent is not ready. | `enabled: false` in the agent `pipeline` block. |
| Control digressions from a specialist | Callers leave specialists too often or too rarely. | `parentReturn.answerFirst`, `minConfidence`, and `ignoreAmbiguous` on the supervisor. |
| Tool filter only | The agent has many tools and no routes. | `toolFilter.enabled: true`, tuned `maxTools`. The classifier does not run without categories. |

## Configuration checklist

| Setting | Start with | Tighten when |
| ------- | ---------- | ------------ |
| `mode` | `sequential` | You have latency evidence and monitoring for `parallel`. |
| `shortCircuit.confidenceThreshold` | `0.9` or higher | Misroutes cost more than slower routing. |
| `programmaticThreshold` | `0.85` or higher | Declines must be conservative. |
| `guidedThreshold` | Middle confidence range | You want classifier help without full automation. |
| `keywordVeto.keywords` | Sensitive and side-effect terms | Compliance, refund, legal, fraud, or cancellation risk grows. |
| `toolFilter.maxTools` | Small enough to reduce noise | Tool lists become large or overlapping. |
| `parentReturn.minConfidence` | The default of the supervisor | Callers leave specialists on weak matches, or stay when they ask for another topic. |

## Verification

- Validate the ABL and confirm the project Runtime Config enables the pipeline.
- Compare behavior with the project enabled and the agent opted out.
- Send a message just below and just above `shortCircuit.confidenceThreshold`. Confirm the handoff happens only above it.
- Send a message that scores between `guidedThreshold` and the short-circuit threshold. Confirm a guided `pipeline_tiered_action` event.
- Deactivate the selected workspace model, without enforced model access. Confirm classification still runs on the default model.
- Send a message with each veto word. Confirm there is no short-circuit.
- Send an unrelated message with `outOfScopeDecline` on. Confirm the `decline_out_of_scope` action.
- With `answerFirst` off and `RETURN: true` on the handoff, send a reply for another route while a specialist is active. Confirm that a `digression` event with the `return_to_parent` action appears only at or above the return threshold. Check `classifierThreshold` and `classifierThresholdSource` in the event.
- Check `pipeline_classify` for the model, categories, and confidence. On an agent with tools, check `pipeline_filter` for the filtered tools and the `fellBack` value.

## Production readiness checklist

- The project enables the pipeline and selects a pipeline model.
- Project-level and agent-level pipeline settings are documented together.
- Thresholds come from real utterance samples and are reviewed after launch.
- Escalation or fallback routes exist for sensitive and ambiguous categories.
- Veto words are reviewed for false positives and false negatives.
- Tool names do not contain common words that veto short-circuiting.
- Tool filtering does not hide tools needed for safe recovery.
- Dashboards track tier distribution, short-circuit rate, guided rate, autonomous rate, and fallback rate.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Setting `model` in `EXECUTION.pipeline` | The field parses without error | Select the pipeline model in the project Runtime Config. |
| Tuning `programmaticThreshold` to change routing | The name suggests direct routing | Tune `shortCircuit.confidenceThreshold`. `programmaticThreshold` only controls decline. |
| Using keyword veto as a routing rule | Veto only blocks short-circuiting | Keep routing logic in `HANDOFF` conditions and categories. |
| Tuning return thresholds without `RETURN: true` | The settings look active | Add `RETURN: true` to the handoff. |
| Tuning return thresholds while `answerFirst` is on | The settings look active | Set `answerFirst: false` first. |
| Assuming agent opt-in is enough | The project gate decides | Verify that the project enables the pipeline. |
| Routing with quoted plain-language `WHEN` text | The text reads like a rule | Use `INTENTS` and `intent.category` conditions for pipeline routes. |
| Setting `parentReturn` on a specialist | The block looks like a specialist setting | Set `parentReturn` on the supervisor. The runtime reads the supervisor block. |
| Filtering tools too aggressively | Smaller tool lists look cleaner | Test recovery paths and edge cases. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Agent config is ignored | The project pipeline is off | Check the project Runtime Config and the agent `enabled` value. |
| Classifier never runs | The agent has no categories or routes, or the circuit breaker is open | Check `INTENTS`, route conditions, and recent failures. |
| Guided behavior happens too often | `shortCircuit.confidenceThreshold` is high or categories overlap | Review confidence values and category descriptions. |
| Direct routing happens too often | The short-circuit threshold is low or veto words are missing | Raise `shortCircuit.confidenceThreshold` and add sensitive veto words. |
| Common word blocks short-circuiting | A tool name contains the word | Rename the tool or accept the veto. |
| Tool choice gets worse | `maxTools` is too small | Increase `maxTools` or improve tool descriptions. |
| Tool filter keeps every tool | The filter fell back to the full set, or it selected no domain tool | Check the `fellBack` value and the `reason` in `pipeline_filter`. |
| Callers return to the supervisor too often or too rarely | The return threshold does not fit the route mix | Check `parentReturn.answerFirst`, `parentReturn.minConfidence`, and the `digression` event. |
| Pipeline model does not apply | The project selects a model that is not available to it | Check the project Runtime Config and model access. |

## Related HowTos

- [How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting](/agent-platform/abl/how-to/use-agent-execution-pipeline)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to debug routing with traces](/agent-platform/abl/how-to/debug-routing-traces)
`````
