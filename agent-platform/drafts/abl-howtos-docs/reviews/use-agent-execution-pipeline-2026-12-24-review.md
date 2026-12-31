# HowTo Review: use-agent-execution-pipeline

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-agent-execution-pipeline.md`
**Topic:** 1.10 - How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting
**Verdict:** update-needed

## Proposed changes

- Add a warning: use `intent.category` routes when the pipeline is on.
- Fix return (`RETURN: true`, answer-first, keyword check), breaker, multi-intent, hint and escalation claims.
- Add delegate, parallel and return examples.
- Add one sentence to published topic 1.3: "If the project turns on the Reasoning Pipeline, use `intent.category` conditions instead. A confident message can otherwise end in an error reply."

## Deletions

- Quoted-`WHEN` paragraph under the example: replaced by the warning at the top.
- Return settings table: moved to the configure article.
- "Dependent requests run in sequence": not supported by the runs.
- "Adds a routing hint" and "Reasoning runs with hints": the model never gets the hint.

## Evidence

Before and after text for each change: "Impact analysis" in `../evidence/use-agent-execution-pipeline-2026-12-24-evidence.md`.

| Claim | Current evidence | Impact |
| ---- | ---- | ---- |
| Opening (line 4) | Run (quoted WHEN probe) | Change 1 |
| Requirements (line 26) | Run + code | Change 2 |
| Minimal working example (line 95) | Replaced by the warning | Change 3 |
| How it works (line 101) | Editorial | Change 4 |
| How it works (line 103) | Run (PII redaction, q9) | Change 5 |
| Short-circuit (line 118) | Run (delegate) | Change 6 |
| Intent bridge tiers (line 136) | tiered-resolver.ts: routingHint is never read; name rule for escalation | Change 7 |
| Multiple intents (line 143) | Run (multi-intent); tiered-resolver.ts | Change 8 |
| Failure behavior (line 147) | Run + code | Change 9 |
| Sensitive keyword veto (line 161) | Code: low confidence lands in the autonomous tier | Change 10 |
| Return from a specialist to the supervisor (line 175) | Run + compile (delegate, parallel) | Change 11 |
| Return from a specialist to the supervisor (line 177) | Existing lexical-reroute tests with the project pipeline off; run | Change 12 |
| Return from a specialist to the supervisor (line 179) | Run (answerFirst) | Change 13 |
| Return from a specialist to the supervisor (line 181) | Compile; run | Change 14 |
| Return from a specialist to the supervisor (line 186) | Compile; run (return) | Change 15 |
| Verification (line 196) | Run | Change 16 |
| Troubleshooting (line 229) | Run | Change 17 |
| Troubleshooting (line 231) | Run | Change 18 |
| Troubleshooting (line 235) | Run + code | Change 19 |
| Related HowTos (line 240) | Link targets exist | Change 20 |

## Quality scores (final)

Grounding 4, Depth 4, Readability 4, Coverage 4, Search 4, Completeness 4, Self-service 4, Scenario 4, Article 4. Gate: pass. Red-team: pass. Personas: all ready. Scored by an independent reviewer.

## Example validation

All `abl` blocks: 0 errors, 0 warnings. Not tested: live model, Studio, database.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/use-agent-execution-pipeline.md`
- `agent-platform/abl/how-to/use-agent-execution-pipeline.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/design-supervisor-routing-agent.md`
- `agent-platform/abl/how-to/design-supervisor-routing-agent.mdx`

## Proposed article text

`````markdown
# How to use EXECUTION.pipeline for agent routing, classification, and short-circuiting

Use `EXECUTION.pipeline` when a supervisor or routing agent needs a fast classification pass that can route obvious single-intent requests before the normal reasoning path runs.

> **Warning:** With the pipeline on, route with `intent.category` conditions only. A quoted plain-language `WHEN` can end in the reply "I was unable to complete the response. Please try again."

## Concept

`EXECUTION.pipeline` is the agent execution pipeline. It is not a Knowledge Base ingestion pipeline, a custom operational pipeline, or a workflow. It runs before the reasoning loop. A classifier model reads the user message and assigns one or more intent categories. The runtime then resolves each category to a route with your `HANDOFF` or `DELEGATE` conditions.

The pipeline has four parts:

| Part | What it does |
| ---- | ------------ |
| Classifier | Assigns an intent category and a confidence score to the message. |
| Short-circuit | Routes a confident single-intent request without a reasoning turn. |
| Keyword veto | Blocks short-circuiting when the message contains a sensitive word. |
| Intent bridge | Guides reasoning when the classifier is not confident enough to route. |

Use the pipeline when routing quality or latency depends on a fast classification pass. Do not use it for durable waits, approvals, schedules, or long-running work. Use workflows for those.

### Requirements

The pipeline runs only when all of these are true:

- The project enables it. In Studio, open the project Runtime Config and turn on **Enable Pipeline** in the Reasoning Pipeline section. Studio labels this feature experimental.
- The agent does not opt out. `enabled: false` in the agent `EXECUTION.pipeline` block turns it off for that agent even when the project enables it.
- The agent has categories. A supervisor gets them from `INTENTS` or from `intent.category` conditions. A plain agent also needs `HANDOFF` or `DELEGATE` routes.
- A pipeline model is available. The default model source uses the `tool_selection` model of the project. Without a model, the pipeline skips the classifier.

`enabled: true` in ABL does not enable the pipeline when the project setting is off.

## Minimal working example

The supervisor declares its categories in `INTENTS` and routes each category with `intent.category`. The classifier chooses from the `INTENTS` list.

```abl
SUPERVISOR: Support_Router
GOAL: "Route support requests using classifier-assisted pipeline decisions"
PERSONA: "Concise support routing supervisor"

LIMITATIONS:
  - "Cannot answer questions unrelated to billing or technical support"

INTENTS:
  billing: "Questions about invoices, balances, billing errors, refunds, or payments."
  technical_support: "Problems with device setup, errors, troubleshooting, or service outage."
  general: "Requests that are unclear or do not fit billing or technical support."

EXECUTION:
  pipeline:
    enabled: true
    mode: sequential
    shortCircuit:
      enabled: true
      confidenceThreshold: 0.9
    keywordVeto:
      enabled: true
      keywords: ["refund", "cancel", "fraud"]
    intentBridge:
      enabled: true
      programmaticThreshold: 0.85
      guidedThreshold: 0.5
      outOfScopeDecline: true
      multiIntentSignal: true

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    SUMMARY: "User needs billing support"
  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical_support"
    SUMMARY: "User needs technical support"
  - TO: General_Fallback_Agent
    WHEN: intent.category == "general"
    SUMMARY: "User needs clarification or general support"
```

```abl
AGENT: Billing_Agent
GOAL: "Resolve billing, invoice, refund, and payment questions"
PERSONA: "Billing specialist"
```

```abl
AGENT: Technical_Support_Agent
GOAL: "Troubleshoot device, software, and service issues"
PERSONA: "Technical support specialist"
```

```abl
AGENT: General_Fallback_Agent
GOAL: "Clarify unclear support requests and route users to the right next step"
PERSONA: "General support specialist"
```

The classifier model is not set in ABL. Select it in the project Runtime Config under **Pipeline Model**. The `model` field in `EXECUTION.pipeline` has no effect.

## How it works

Each user message goes through four steps:

1. The classifier gives each request a category and a confidence score.
2. The first matching `WHEN` condition, in priority order, selects the target.
3. The runtime short-circuits if the request is clear enough.
4. Otherwise the intent bridge picks how much help reasoning gets.

The classifier sees the current message and the last four conversation messages. If the project redacts PII on input, customer messages are redacted first.

### Short-circuit

A single-route short-circuit happens only when all of these are true:

- `shortCircuit.enabled` is `true`. This is the default.
- The classifier returns one intent with a category.
- The confidence is at or above `shortCircuit.confidenceThreshold`. The default is `0.85`.
- The category resolves to exactly one route target.
- No veto word appears in the message.

When these conditions hold, the runtime hands off to the target without a reasoning turn, or runs the delegate before the agent reasons.

### Keyword veto

Keyword veto matches whole words, ignoring case. The veto list has two sources:

- The words in `keywordVeto.keywords`.
- The words in the names of the agent tools, split on underscores. Parts shorter than three characters are ignored. A tool named `process_refund` vetoes the words `process` and `refund`.

Handoff and delegate tools do not add veto words. Review tool names when short-circuiting stops working for common words.

### Intent bridge tiers

The intent bridge acts when the runtime does not short-circuit.

| Tier | Condition | Behavior |
| ---- | --------- | -------- |
| Programmatic | Every intent is out of scope, confidence is at or above `programmaticThreshold`, `outOfScopeDecline` is `true`, and the agent declares `LIMITATIONS`. | The agent declines with the `out_of_scope` message. Agents reached by a handoff skip the decline. |
| Guided | Confidence is at or above `guidedThreshold`. | Reasoning runs. The runtime hides handoff tools for unmatched targets. It never hides a target with `escalate` or `escalation` as a separate word in its name, such as `Escalation_Agent`. |
| Autonomous | No result, no intents, or confidence below `guidedThreshold`. | Normal reasoning decides. |

`programmaticThreshold` controls only the out-of-scope decline. Route short-circuiting uses `shortCircuit.confidenceThreshold`.

### Multiple intents

When the classifier finds two or more requests, no single-route short-circuit happens. With `multiIntentSignal` on, and every request at or above `guidedThreshold`, the guided tier plans the requests or asks the customer to clarify. The `MULTI_INTENT` settings decide how the requests run. By default, the runtime queues them. With `strategy: parallel`, it can run them at the same time. See How to handle multiple intents in one user message.

### Failure behavior

- If the classifier call fails or returns no usable result, the turn continues in autonomous reasoning. The runtime records a `pipeline_classifier_unavailable` trace event only when the Decision Models feature is on.
- After three failures in a row for a tenant, a circuit breaker opens for 60 seconds. A supervisor with two or more routes and multi-intent detection on (the default) still calls the classifier. Other agents skip it.
- If no category resolves to a route, the supervisor reasons normally.

Since none of the `HANDOFF` entries above declare `HISTORY`, each specialist receives the full conversation history by default (the current platform default when `HISTORY` is omitted).

## Common variations

### Fast single-intent routing

Enable `shortCircuit` for high-volume routers where users usually ask one clear thing, such as "What is my balance?" or "My device will not start."

### Sensitive keyword veto

Add words to `keywordVeto.keywords` when they must never short-circuit. A vetoed message goes to reasoning, where the supervisor chooses the route.

### Multi-intent detection

Enable `multiIntentSignal` when users often ask for more than one thing, such as "Cancel my subscription and refund my last payment."

### Out-of-scope decline

Set `outOfScopeDecline: true` and declare `LIMITATIONS` when the agent must decline requests outside its scope without a reasoning turn.

### Classifier without short-circuit

Set `shortCircuit.enabled: false` to keep the classifier and intent bridge but let the model make every routing decision.

### Delegate instead of hand off

Use `DELEGATE` when the agent must stay in charge and only needs a result. A confident match runs the delegate before the agent reasons.

```abl
AGENT: Account_Assistant
GOAL: "Answer account questions and check fees"
PERSONA: "Concise account assistant"

INTENTS:
  fee_lookup: "Questions about account fees and charges."

EXECUTION:
  pipeline:
    enabled: true
    mode: sequential

DELEGATE:
  - AGENT: Fee_Lookup_Agent
    WHEN: intent.category == "fee_lookup"
    PURPOSE: "Look up the fees that apply"
    INPUT: {}
    RETURNS: {}
```

```abl
AGENT: Fee_Lookup_Agent
GOAL: "Explain account fees"
PERSONA: "Fee specialist"
```

### Run several requests together

Add this block to the supervisor to let the requests run at the same time. Without it, the runtime queues them.

```abl
MULTI_INTENT:
  strategy: parallel
```

### Return from a specialist to the supervisor

A specialist returns the caller only when the handoff declares `RETURN: true`. With the pipeline off for the supervisor, a keyword check can still return the caller.

New projects also have **Answer Pending Question First** on. A reasoning specialist then gets each reply and hands it back itself. To have the supervisor's classifier check replies instead, turn it off for the supervisor:

```abl
EXECUTION:
  pipeline:
    enabled: true
    parentReturn:
      answerFirst: false
      minConfidence: 0.9
```

Then add `RETURN: true` to the `Billing_Agent` entry. The specialist must still wait for a reply, such as an answer to a `GATHER` question:

```abl
AGENT: Billing_Agent
GOAL: "Resolve billing, invoice, refund, and payment questions"
PERSONA: "Billing specialist"
GATHER:
  invoice_number:
    prompt: "Which invoice is this about?"
    type: string
    required: true
COMPLETE:
  - WHEN: invoice_number IS SET
    RESPOND: "I have your invoice number."
```

```abl
HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    SUMMARY: "User needs billing support"
    RETURN: true
```

See How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks for who decides the return and for every return setting.

## Verification

- Send a clear single-intent message, such as "Where is my invoice?". Confirm a `pipeline_classify` event with the `billing` category and a handoff to `Billing_Agent` without a reasoning turn.
- Send a vague message. Confirm a `pipeline_tiered_action` event with the guided or autonomous tier and no short-circuit.
- Send a message with two requests. Confirm two intents in `pipeline_classify` and no single-route short-circuit.
- Send a message with a veto word, such as "I want a refund". Confirm a confident `pipeline_classify` result and no short-circuit.
- Send an unrelated message. Confirm a `pipeline_tiered_action` event with the `decline_out_of_scope` action.
- Check `pipeline_routing_resolve` to confirm each category resolved to the expected target.
- With **Answer Pending Question First** off and `RETURN: true` on the handoff, ask for another specialist's topic while a specialist waits for a reply. Confirm a `digression` event with the `return_to_parent` action, `classifierConfidence`, and `classifierThreshold`.
- Confirm the specialist receives the expected summary and conversation history.

See How to debug routing with traces for how to read routing traces.

## Production readiness checklist

- Enable the pipeline in the project Runtime Config and select a pipeline model.
- Categories are distinct, and every category maps to one route.
- A fallback category and target exist for unclear and unsupported requests.
- The agent declares `LIMITATIONS` if you rely on out-of-scope decline.
- Thresholds are tested against real utterances.
- Product, support, and compliance owners review the veto words.
- Tool names do not contain common words that veto short-circuiting.
- Dashboards track classifier confidence, short-circuit rate, veto rate, fallback rate, and misroutes.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Treating `EXECUTION.pipeline` as a workflow | Both use the word pipeline | Use workflows for durable orchestration. Use `EXECUTION.pipeline` for agent routing. |
| Routing with quoted plain-language `WHEN` text | The text reads like a rule | Use `INTENTS` and `intent.category` conditions for pipeline routes. |
| Setting `model` in `EXECUTION.pipeline` | The field parses without error | Select the pipeline model in the project Runtime Config. |
| Expecting `enabled: true` to turn the pipeline on | Agent config looks complete | Enable the pipeline in the project Runtime Config. |
| Setting `programmaticThreshold` to tune routing | The name suggests direct routing | Tune `shortCircuit.confidenceThreshold` for routing. |
| Expecting a decline without `LIMITATIONS` | `outOfScopeDecline` is on | Declare `LIMITATIONS` on the agent. |
| Missing fallback route | The classifier cannot always match | Add a fallback category and target. Test no-match requests. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Pipeline config compiles but nothing runs | The project setting is off, the agent opts out, or no pipeline model exists | Check the project Runtime Config and the agent `enabled` value. |
| No `pipeline_classify` event | The agent has no routes or categories, or the circuit breaker is open | Check `INTENTS`, route conditions, and recent classifier failures. |
| Obvious request does not short-circuit | Confidence is below the threshold, there are several intents, the category is null, a veto word matched, or the category matches no route | Inspect the `pipeline_classify` and `pipeline_routing_resolve` events. |
| Common word blocks short-circuiting | A tool name contains the word, such as `get` in `get_order` | Rename the tool or accept the veto. |
| The customer gets "I was unable to complete the response" on a clear request | The route `WHEN` uses quoted plain-language text | Switch to `intent.category` conditions. |
| Sensitive request routes too fast | Keyword veto is off or the word is missing | Add the word to `keywordVeto.keywords`. |
| Classifier returns a category you did not define | The classifier drifts | The runtime drops unknown categories. Confirm `INTENTS` and the fallback route. |
| The caller stays with a specialist after asking for another topic | The reply scores below the return threshold, the classifier marks it ambiguous with `ignoreAmbiguous` on, **Answer Pending Question First** is on, the handoff has no `RETURN: true`, or, with the pipeline off, the reply matched no keyword | Check `classifierConfidence`, `classifierThreshold`, and `classifierThresholdSource` in the `digression` event. |
| Decline never happens | The agent has no `LIMITATIONS`, confidence is below `programmaticThreshold`, or a handoff reached the agent | Check `LIMITATIONS` and the `pipeline_tiered_action` event. |

## Related HowTos

- [How to configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to route users by intent](/agent-platform/abl/how-to/route-by-user-intent)
- [How to handle multiple intents in one user message](/agent-platform/abl/how-to/handle-multiple-intents)
- [How to debug routing with traces](/agent-platform/abl/how-to/debug-routing-traces)
`````
