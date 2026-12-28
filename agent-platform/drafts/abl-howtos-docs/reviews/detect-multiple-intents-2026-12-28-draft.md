# Detect multiple intents in one user message

Use this pattern when you must understand why the platform treats a message as one request or as several, and tune that decision.

## Concept

This article covers detection: how the platform decides that a message holds more than one intent. To choose what happens next, such as queueing, running in sequence, or running in parallel, see [Handle messages that contain multiple user intents](/agent-platform/abl/how-to/handle-multiple-intents) and [Run multiple agents in parallel with multi-intent fan-out](/agent-platform/abl/how-to/parallel-multi-intent-fan-out).

Detection has one main path and three narrower paths.

| Path | When it runs |
| ---- | ------------ |
| Pipeline classifier | The project enables the reasoning pipeline. One model call returns a list of intents. This is the main path. |
| Supervisor routing calls | The routing model makes several routing calls in one turn. See the handling article. |
| Classifier fallback with the pipeline off | A router or orchestrator supervisor, on the first customer request only, with two or more targets and `MULTI_INTENT` enabled in the agent or project. An explicit `pipeline` `enabled: false` turns it off. |
| Flow `ON_INPUT` branches | Two or more `ON_INPUT` branches match the same message, and the agent sets `on_input_overlap: queue` in `MULTI_INTENT`. Without that setting, only the first matching branch runs. |

The platform does not detect intents with embeddings in production. You cannot set the detection prompt, the classifier timeout, or a classifier cap in ABL.

## Minimal working example

A service desk supervisor lets the classifier detect billing and shipping intents in one message. It sets both thresholds and a minimum confidence for each detected request.

The specialists are short stand-ins in the same project. Replace them with your real agents.

`agents/service-desk.agent.abl`

```yaml
SUPERVISOR: Service_Desk
GOAL: "Route billing and shipping requests, including messages that contain both."

MULTI_INTENT:
  enabled: true
  strategy: auto
  max_intents: 3
  confidence_threshold: 0.7

INTENTS:
  billing_help: "Invoices, charges, refunds, or payment methods."
  shipping_help: "Delivery dates, tracking, or address changes for a parcel."

EXECUTION:
  pipeline:
    enabled: true
    mode: parallel
    shortCircuit:
      enabled: true
      confidenceThreshold: 0.9
    intentBridge:
      enabled: true
      guidedThreshold: 0.6

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing_help"
    RETURN: true
    SUMMARY: "Customer needs billing help."
  - TO: Shipping_Agent
    WHEN: intent.category == "shipping_help"
    RETURN: true
    SUMMARY: "Customer needs shipping help."
```

`agents/billing-agent.agent.abl`

```yaml
AGENT: Billing_Agent
GOAL: "Answer billing questions."
COMPLETE:
  - WHEN: true
    RESPOND: "Billing handled."
```

`agents/shipping-agent.agent.abl`

```yaml
AGENT: Shipping_Agent
GOAL: "Answer shipping questions."
COMPLETE:
  - WHEN: true
    RESPOND: "Shipping handled."
```

## How it works

### What the classifier sees and returns

The classifier reads:

- The current message and the last 4 earlier messages.
- Each intent category and its description from `INTENTS:`.
- The names and descriptions of the agent's domain tools.
- The agent goal and limitations, when set.

It returns a list of intents. Each entry has a category, a confidence from 0 to 1, and a short summary of that request. It also returns a relationship: `independent`, `dependent`, or `ambiguous`.

What the platform does with the answer:

- A category that is not in your list is dropped.
- A reply that cannot be read, a reply cut off by the output limit, or an empty list becomes one intent with no category and confidence 0.
- Fewer than two intents means the multi-intent path does not run.
- If the relationship is missing, the platform sets it. An intent without a route makes it `ambiguous`. All intents on one agent make it `dependent`. Otherwise it is `ambiguous`.

You cannot change the classifier timeout, its output size, or its prompt in ABL. It uses the project pipeline model.

### Two thresholds in sequence

Two pipeline thresholds and the `MULTI_INTENT` filter decide whether the platform builds a plan.

| Step | Setting | Default | Effect |
| ---- | ------- | ------- | ------ |
| 1. High-confidence mode | `shortCircuit.confidenceThreshold` | 0.85 | Needs `shortCircuit.enabled`, two or more matching routes, a target for every intent, and every intent at or above the threshold. Plans an `independent` or `dependent` result at once. `ambiguous` moves to step 2. |
| 2. Guided mode | `intentBridge.guidedThreshold` | 0.5 | Needs every intent at or above the threshold, and `intentBridge.multiIntentSignal` on. The plan uses your declared strategy. |
| Alternative filter | `MULTI_INTENT` `confidence_threshold` | 0.6 | Applies before steps 1 and 2. If a second or later request is below the value, the supervisor plans the turn. The first request of a `dependent` result is not checked. See [When a request is below the threshold](#when-a-request-is-below-the-threshold). |

Your `strategy` decides how the plan runs. With the pipeline on and `auto`, `independent` and `dependent` requests run in sequence, and `ambiguous` ones get a menu. For parallel runs, set `strategy: parallel`.

Example: intents at 0.9 and 0.7 do not pass step 1 at 0.85, because 0.7 is below it. They pass step 2 at 0.5, and the 0.6 filter keeps both.

`max_intents` applies after detection, and only to some plans. It limits the queue, which holds the requests that wait their turn, and the menu choices of the `disambiguate` strategy. It is not part of the classifier prompt. It does not cap a `parallel` plan, and it does not cap the tasks that a `sequential` plan runs after a classifier detection. No setting limits how many of them run. The classifier output limit is the practical bound on how many intents it returns.

### When a request is below the threshold

A detected request is not dropped when it falls below `confidence_threshold`. The same applies to a request the classifier cannot route when the strategy is not `primary_queue`. The platform builds no plan from the classifier result. The supervisor plans the turn itself, so it can route or ask about every request. The trace shows `multi_intent_pipeline_plan_deferred_unrouted_request` with a `reason` of `below_threshold` or `untargeted`.

The pipeline settings in an agent file must use camelCase keys: `shortCircuit`, `confidenceThreshold`, `intentBridge`, `guidedThreshold`. Snake_case keys are dropped without a message. The agent setting `EXECUTION` `pipeline` `enabled: true` has no effect unless the project runtime configuration also enables the pipeline.

### Detection in a flow

A `FLOW` step detects several requests only when the agent sets `on_input_overlap: queue` in `MULTI_INTENT`. By default, the step runs the first `ON_INPUT` branch that matches and detects nothing else. A flow agent published before 1.11 keeps the queueing until you publish it again.

Detection works only on a message that reaches the step before the step waits for input, such as the message a supervisor hands off. A reply to the step's own prompt is never split.

With `on_input_overlap: queue`, the step checks each `ON_INPUT` branch alone. A branch with no condition, or a branch that ends in `COMPLETE`, is skipped. Two or more matches make a multi-intent message. No model reads the message, and the platform does not read its wording:

- **Confidence:** Every match has confidence 0.8. A `confidence_threshold` above 0.8 drops every flow detection.
- **Relationship:** The relationship comes from `unknown_relationship_strategy`. `parallel`, the default, means `independent`. `sequential` means `dependent`. `disambiguate` means `ambiguous`.
- **Order:** Matches keep the order of the branches in the file. The first match is the primary request.
- **Label:** The customer sees the value of `SET handled_intent` or `SET intent` on the branch. Without one, the customer sees "your other request".
- **Limit:** `max_intents` keeps the first matches, counting the first request. An "Additional requests detected" line lists the others only when a request is queued. With `max_intents: 1`, the customer sees nothing.

See [Handle messages that contain multiple user intents](/agent-platform/abl/how-to/handle-multiple-intents#flow-agent-with-two-matching-branches) for an example.

### When the classifier fails

If the project has a model failover policy, the classifier call can be served by an approved backup model first. When the call fails, the supervisor routes with its normal model-driven path. The trace shows an `llm_call` for `pipeline_classify` with `success: false`.

Three failures in a row open a circuit breaker for the tenant for 60 seconds. The breaker does not apply to a supervisor with `MULTI_INTENT` enabled and two or more targets. That supervisor keeps calling the classifier.

### What a route can read

A route `WHEN` can read `intent.category` and `intent.confidence`. A condition on `intent.intent_count` compiles but is not available to routes. Do not use it.

## Common variations

### Tighten detection

Raise `MULTI_INTENT` `confidence_threshold` to send weak second requests to the supervisor instead of an automatic plan. Raise `shortCircuit.confidenceThreshold` to send fewer messages to the fast path.

### Loosen detection

Lower `intentBridge.guidedThreshold` and `confidence_threshold`. Expect more false multi-intent plans.

### Turn detection off

Set `MULTI_INTENT` `enabled: false`. The platform builds no plan, and the supervisor makes one routing call per turn. The customer must ask again for a second request. The pipeline classifier still runs.

## Verification

1. Run the validator on all three files. Expect no errors and no warnings.
2. Start a session and say "I was charged twice and where is my parcel". Expect a `sequential` plan and both specialists' replies.
3. In the trace, open the `pipeline_classify` event. Check the intents, their confidence, and their summaries.
4. Open `pipeline_routing_resolve` for the matching routes. `pipeline_tiered_action` appears only when high-confidence mode did not plan the turn.
5. Open `multi_intent_plan_built` for the strategy, the relationship, and the targets.
6. If there is no plan, look for `multi_intent_pipeline_plan_deferred_unrouted_request`. A request was below the threshold or had no route, and the supervisor plans the turn.
7. Say "I was charged twice". Expect a single intent and the normal route.

## Production readiness checklist

- The project enables the reasoning pipeline. Without it the agent setting does nothing.
- Pipeline keys in the agent file are camelCase.
- Every intent has a description that separates it from the others.
- Both thresholds are tested with confidences on each side.
- `confidence_threshold` is at most 0.8 if you use flow detection with `on_input_overlap: queue`.
- Tests cover a compound message, a single message, a message with an unknown request, and two intents for one agent.
- Test traces show no failed `pipeline_classify` calls.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `maxIntents` or `confidenceThreshold` in `MULTI_INTENT` | The pipeline uses camelCase. | `MULTI_INTENT` keys are snake_case. A camelCase key is ignored without a message. |
| Writing `short_circuit` in the pipeline | Other sections use snake_case. | Write `shortCircuit`. A snake_case key is dropped. |
| Setting `pipeline.enabled: true` in the agent only | The agent file looks complete. | Enable the pipeline in the project runtime configuration. |
| Expecting `max_intents` to limit the classifier or a parallel plan | The name suggests it. | It limits the queue and the menu. No setting caps a `parallel` plan. |
| Expecting the platform to queue a request below the threshold | Earlier versions dropped it. | The supervisor plans the turn. Check `multi_intent_pipeline_plan_deferred_unrouted_request`. |
| Expecting a flow agent to detect two matching branches | Earlier versions queued the second match. | Add `on_input_overlap: queue` to `MULTI_INTENT` and publish again. |
| Expecting embeddings or a detection model setting | Other tools offer them. | They are not available in ABL. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| A compound message routes as one intent | The classifier returned one category, or dropped one as unknown. | `pipeline_classify` and the category names. |
| No plan for a compound message | A request is below `confidence_threshold` or has no route, so the supervisor plans the turn. | The confidence in `pipeline_classify` and `multi_intent_pipeline_plan_deferred_unrouted_request`. |
| A flow agent never detects a second request | `on_input_overlap` is `first_match`, the default, or the message answers the step's prompt. | The compile warning `SCRIPTED_ON_INPUT_FIRST_MATCH`, and when the message arrives. |
| The customer gets a menu of requests | The relationship is `ambiguous` or missing. | The relationship in `multi_intent_plan_built`. |
| Detection stops after errors | The classifier call fails, or the circuit breaker is open. | The `llm_call` traces for `pipeline_classify`. An open breaker makes none. |
| Independent requests run one after another | `strategy: auto` never runs them in parallel. | Set `strategy: parallel`. |
| The compile fails with `MULTI_INTENT_INVALID_CONFIDENCE_THRESHOLD` | The value is outside 0 to 1. | The value. |

{{related}}

- [Handle messages that contain multiple user intents](/agent-platform/abl/how-to/handle-multiple-intents)
- [Run multiple agents in parallel with multi-intent fan-out](/agent-platform/abl/how-to/parallel-multi-intent-fan-out)
- [Configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline)
- [Define intents with examples and keyword patterns](/agent-platform/abl/how-to/define-intents-with-examples)
- [Improve intent matching with domain glossary and embeddings](/agent-platform/abl/how-to/improve-intent-matching)
