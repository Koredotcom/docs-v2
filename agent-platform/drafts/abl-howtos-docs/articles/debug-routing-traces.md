# How to debug routing decisions in traces

Use this when support, QA, or partners must learn why a customer reached one specialist, or why a route did not fire.

## Open a trace

1. In Studio, open your project, then **Operate** > **Sessions**.
2. Select the session. Search by session ID, or [filter the list](/agent-platform/sessions) by **Channel UID**.
3. Open the **Traces** tab. In a test chat, use the **Traces** tab in the debug panel.

Some events have no step of their own, such as `handoff_completed`. Click the **N events** button on a neighboring step to see them. To download everything, click **Export trace**.

## Concept

A supervisor routes in layers. Each layer leaves its own trace events. A condition check is the record of one route `WHEN` evaluation.

| Layer | When it runs | What it uses | Events |
| ----- | ------------ | ------------ | ------ |
| Before the model | At the start of a turn | `WHEN` expressions on session values, such as `customer_id IS SET`. | `deterministic_routing`, `deterministic_handoff` |
| Model choice | The model calls `handoff_to_<Target>` | The route text, `INTENTS:`, and the conversation. The runtime then checks the route `WHEN`. | `tool_call`, `decision`, and the condition check |
| After a turn or flow step | The runtime checks each `HANDOFF` in authored order | The same `WHEN` conditions, without the model. | Condition checks |
| Return | A child agent finishes, or the user changes topic | `ON_RETURN`, or the supervisor route for the new topic | `handoff_return_handler`, `resume_intent`, `digression` |

A quoted plain-language `WHEN` matches only in the model choice layer, when the model picks that route. The pre-model layer skips it. The authored-order check shows `whenOutcome: semantic_deferred` and `result: false`. That result does not mean the route is broken.

The runtime sets the trace level when it creates a session. Most sessions record at `standard`. Some Studio test chats record at `verbose`. This changes where you find a condition check. If you see no `handoff_condition_check` event, open the `decision` event.

| Level | Where the condition check is |
| ----- | ---------------------------- |
| `verbose` | Its own `handoff_condition_check` event. |
| `standard` | Inside the `decision` event, marked `mergedCheckType: handoff_condition_check`. The reason is in `checkReasonCode`. |

Skipped-route checks keep their own event at both levels.

## Minimal working example

This supervisor sets two trace dimensions at session start and routes three ways. The specialists are short stand-ins for your real agents.

```abl
SUPERVISOR: Traceable_Routing_Supervisor
GOAL: "Make routing decisions easy to inspect in traces"

ON_START:
  SET:
    _meta.entry_channel = session.channel
    _meta.routing_version = "support-router-v3"

INTENTS:
  billing: "Billing and payment requests."
  technical_support: "Product troubleshooting requests."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    RETURN: false
    SUMMARY: "Traceable billing route."

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical_support"
    RETURN: false
    SUMMARY: "Traceable technical support route."

  - TO: Fallback_Triage_Agent
    WHEN: "the request does not clearly match billing or technical support"
    RETURN: false
    SUMMARY: "Traceable fallback route."

AGENT: Billing_Agent
GOAL: "Resolve billing requests"

AGENT: Technical_Support_Agent
GOAL: "Resolve technical support requests"

AGENT: Fallback_Triage_Agent
GOAL: "Clarify unclear requests"
```

## Read a routing decision

Start with the events for one turn. Match each need to an event.

| Need | Event | What to read |
| -------- | ----- | ------------ |
| Route the model chose | `tool_call` with `toolName: handoff_to_Billing_Agent` | The tool name is the target. |
| Route accepted by the runtime | Condition check | `result`, `whenOutcome`, `reasonCode`, `evaluatedContext`. |
| Route refused by the runtime | `decision` with `outcome: blocked:<Target>` | The tool result says `Handoff to <Target> blocked: WHEN condition not met`. |
| Variable that was missing | `route_condition_unresolved` | `unresolvedVariables`. |
| Route taken before the model ran | `deterministic_routing` or `deterministic_handoff` | `target` and `condition`. |
| Category the runtime picked | `pipeline_intent_bridge` | `intentState.category`. |
| Temporary or permanent route | `handoff` | `returnExpected` and `reasonCode`: `handoff_return_expected` or `handoff_permanent`. |
| Context the target received | `handoff` | `context`. |
| Passed fields the target treats as already collected | `handoff_context_seed` | `seededFields` and `remainingWaitingFields`. |
| Result and duration of a handoff attempt | `handoff_completed` | `outcome`, `durationMs`, `cause`, `code`. |
| Values written by `CONTEXT.set` | `handoff_context_set_applied` | `fields`. |
| Values that came back from a child | `handoff_return_handler` | `mappedFields`, `setFields`, `clearedFields`. |
| Replay of the original request | `resume_intent` | `resumeMessage` and `resumeMessageSource`. |
| Specialist handed the user back to the supervisor | `digression` | `action: return_to_parent`, `intent`, `target`. |
| Route hidden by a flow return | `handoff_condition_suppressed` | `reasonCode: flow_return_handoff_suppressed`. |
| Target refused at admission | `handoff_failure`, `handoff_authority_denied` | `reasonCode` or `reason`, and `error`. |

A model-selected check in a `verbose` session looks like this. Fields are trimmed.

```json
{
  "type": "handoff_condition_check",
  "data": {
    "sourceAgent": "Traceable_Routing_Supervisor",
    "target": "Billing_Agent",
    "condition": "intent.category == \"billing\"",
    "result": true,
    "whenOutcome": "deterministic_pass",
    "reasonCode": "handoff_condition_matched",
    "evaluatedContext": { "intent": { "category": "billing" } }
  }
}
```

`evaluatedContext` holds only the variables the condition names, plus `intent` when it is set. It does not hold the whole session.

### The `whenOutcome` values

| Value | Meaning |
| ----- | ------- |
| `deterministic_pass` | The condition is true. |
| `deterministic_fail` | The condition is false. A variable that is not set also gives this value. |
| `semantic_deferred` | The condition is plain language, or it reads `intent.category` before a category exists. |
| `missing_data` | The condition is incomplete, such as `a ==`, or the runtime cannot evaluate it. |

The `reasonCode` is `handoff_condition_matched` or `handoff_condition_blocked` for a model-selected route. For the authored-order check it is `handoff_condition_matched`, `handoff_condition_skipped`, or `flow_return_handoff_suppressed`.

A `//` comment at the end of an expression `WHEN` is ignored when the runtime evaluates the route. The trace `condition` keeps the authored text, including the comment. A `WHEN` that holds only a comment gives `missing_data`.

`handoff_context_pass_resolved` is narrow. It fires only when a `PASS` field named `request`, `user_request`, `customer_request`, `query`, `message`, `utterance`, or `latest_user_utterance` takes the customer's current message. It does not list other passed fields. Read the `handoff` event `context` for those.

## Common variations

### Read the result of a handoff attempt

Every handoff attempt ends with one `handoff_completed` event, whatever the result. It sits at the `standard` level. It carries identifiers and a short `detail` text. It never carries the user message or the handoff context.

| Field | What it tells you |
| ----- | ----------------- |
| `outcome` | `success`, `rejected`, `blocked`, `error`, or `timeout`. |
| `durationMs` | Time spent on this attempt. It excludes time spent on queued sibling requests, which `siblingIntentMs` reports. |
| `cause` and `code` | The reason behind a result that is not `success`. |
| `sourceAgent`, `targetAgent` | The caller and the target. |
| `handoffId`, `parentHandoffId`, `decisionId` | Link nested attempts and match the attempt to the `handoff` event. |

| `outcome` | Typical `cause` | What to do |
| --------- | --------------- | ---------- |
| `success` | None | Nothing. |
| `blocked` | `when_blocked` | Compare the route `WHEN` with `evaluatedContext`. |
| `blocked` | `availability_refused` | Meet the route `ENABLED_WHEN` condition. |
| `blocked` | `auth_required` | Complete the sign-in or connection the target requires. |
| `rejected` | `authority_denied` | Check that the caller's `HANDOFF` lists the target. |
| `rejected` | `rejected`, `invalid_input` | Read `detail`. For `invalid_input`, check the intent category against `INTENTS:`. |
| `error` | `setup_failed`, `dispatch_failed`, `thrown`, `unsuccessful` | Read `detail` and the `handoff_failure` event, then check the target agent. |
| `timeout` | `handoff_timeout` | Check why the target is slow. |

### Debug a route that is hidden by `ENABLED_WHEN`

A route with `ENABLED_WHEN` can be missing from the model's choices. Three events explain it.

| Event | What it tells you |
| ----- | ----------------- |
| `routing_surface` | The routes offered and withheld, with the reason. It appears only when the agent declares `ENABLED_WHEN`. It appears once, and again only when the set changes, so check earlier turns. |
| `handoff_condition_check` with `skipped: availability` | An authored-order check skipped the route. `reason` and `missing` name the cause. |
| `availability_refused` | The model or an authored step called a route that was switched off. `failurePolicy` shows what ran next. |

The events carry the condition text and the missing paths. They never carry values.

### Read traces through the API

The public Traces API returns only `llm`, `tool`, `decision`, and `error` events. Its `decision` rows omit the check reason and `evaluatedContext`. Use Studio to read those.

### Debug a plain-language condition

The fallback route above shows `whenOutcome: semantic_deferred` in the authored-order check. It matches only when the model calls `handoff_to_Fallback_Triage_Agent`. If the model picks another route, make the two `SUMMARY` and `WHEN` texts distinct, then test again.

### Debug a router that asked a question

A supervisor with `BEHAVIOR: ROLE: router` asks when no route fits. The trace shows a `tool_call` named `__clarify_routing__` and no handoff. If the question was unwanted, widen the `INTENTS:` descriptions. See [clarify before routing](/agent-platform/abl/how-to/clarify-before-routing).

### Debug a specialist that returned the user to the supervisor

This applies to a specialist that a `RETURN: true` route started. When the user asks for another specialist's topic, the runtime can return the user to the supervisor before the specialist answers. The `digression` event shows `action: return_to_parent`, the detected `intent`, and the `target` route. A `rerouteError` field appears when the route was blocked. To change when this happens, set these on the supervisor:

```yaml
EXECUTION:
  pipeline:
    parentReturn:
      minConfidence: 0.9
      ignoreAmbiguous: true
```

### Debug multiple requests in one message

Multi-intent plan events arrive as `decision` events. Read the `type` field inside `data`.

| `type` | Meaning |
| ------ | ------- |
| `multi_intent_target_resolved` | A request resolved to a target agent. |
| `multi_intent_plan_built` | The runtime built the plan. `strategy` and `declaredStrategy` show the choice. |
| `multi_intent_queued` | The `primary_queue` strategy queued the other requests. |
| `multi_intent_sequential`, `multi_intent_parallel` | The plan runs in sequence or in parallel. |
| `multi_intent_disambiguate`, `multi_intent_disambiguation_requested` | The runtime asked which request to handle first. |
| `multi_intent_sequential_task_start`, `multi_intent_sequential_task_complete`, `multi_intent_sequential_executed` | Progress through a sequential plan. |

When multi-intent handling is on, routes that read `intent.category` can defer to the model. The `decision` event then shows `decision: deterministic_intent_routing_deferred_to_reasoning` or `decision: deterministic_intent_handoff_deferred_to_reasoning`. This is expected, and the model then picks the route.

### Add `_meta` trace dimensions

`SET _meta.<name>` writes a custom trace dimension. It is for filtering and grouping in analytics. It does not affect routing. You can set it in `ON_START`, flow steps, lifecycle hooks, and `ON_ERROR` and `ESCALATE` triggers.

| Rule | Detail |
| ---- | ------ |
| Name | Starts with a letter. Letters, digits, and underscores only. Up to 256 characters. |
| Value | A text, number, or true or false value. Objects, lists, and null are rejected. The limit is 1024 bytes. |
| Count | A session holds at most 50 dimensions. |
| Personal data | A value that holds personal data is rejected by default. Your [PII protection settings](/agent-platform/pii-protection#custom-dimensions) can allow it. |

A rejected value does not stop the session, and the `SET` has no effect. To confirm a value was written, filter **Sessions** by **Metadata**, for example the key `entry_channel`. The **Export trace** file also holds a `session_updated` event with `target: custom_dimension`. Use stable, low-cardinality values. Do not write the customer's words.

## Verification

1. Create all four agents in one project. On the **Overview** page, click **Test your agents**.
2. Send "I was charged twice". Expect `Billing_Agent`. The trace shows a `tool_call` for `handoff_to_Billing_Agent` and a condition check with `result: true`. If the runtime routed before the model, it shows `deterministic_routing` instead.
3. Check the `handoff` event. Expect `returnExpected: false` and `reasonCode: handoff_permanent`. Then check `handoff_completed`. Expect `outcome: success` and a `durationMs` value.
4. Send "My router keeps dropping the connection". Expect `Technical_Support_Agent`.
5. Send "Tell me about your company". Expect `Fallback_Triage_Agent`. If another route runs, make its `SUMMARY` narrower.
6. In **Sessions**, filter by **Metadata** with the key `routing_version`. Expect your session.
7. To see a refused route, change the billing `WHEN` to `intent.category == "billing" AND customer_tier == "gold"`. In a new session, send "I was charged twice". Expect no handoff to `Billing_Agent`, and `customer_tier` in a `route_condition_unresolved` event. Then restore the condition.

## Production readiness checklist

- Every route has a distinct `SUMMARY` and condition.
- Test sessions cover a match, a non-match, a missing variable, and a fallback.
- Each deterministic condition reads a variable with a known source.
- The team knows which layer owns each route: before the model, model choice, or authored-order check.
- `_meta` values are stable and low in cardinality, and they never hold customer text.
- Support staff can find condition checks, `route_condition_unresolved`, `handoff`, and `handoff_completed` in the **Traces** tab.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Reading only the matched route | The matched check is the first one you find. | Read every condition check in the turn. |
| Treating `semantic_deferred` as a failure | The result is `false`. | Check whether the model chose the route. |
| Searching only for `handoff_condition_check` | `standard` sessions record the check inside `decision`. | Search `decision` events too. |
| Expecting `handoff_context_pass_resolved` for every `PASS` field | The name suggests it. | Read the `handoff` event `context`. |
| Putting a `//` comment inside a plain-language `WHEN` | A comment seems safe in any condition. | Keep the note outside the condition. Only expression conditions drop the comment. |
| Writing the customer's words to `_meta` | It helps one debug session. | Write stable codes. |
| Expecting a `_meta` value to persist after a rejection | The `SET` fails silently for the customer. | Check the value rules, then filter **Sessions** by **Metadata**. |

## Troubleshooting

| Symptom | Likely cause | What to check | Fix |
| ------- | ------------ | ------------- | --- |
| A route never fires and no condition check names it | The route is hidden, or the model never called it. | `routing_surface`, `handoff_condition_check` with `skipped: availability`, and the `tool_call` list. | Meet the `ENABLED_WHEN` condition, or make the route `SUMMARY` distinct. |
| A condition shows `deterministic_fail` though the variable looks set | The variable is unset at that moment, or the path differs. | `route_condition_unresolved` and `evaluatedContext`. | Set the variable before the route reads it. |
| The tool result says `blocked: WHEN condition not met` | The route `WHEN` is false when the model calls it. | The condition check `evaluatedContext` and the condition text. | Correct the condition, or collect the value first. |
| A plain-language route shows `result: false` | The check ran outside the model choice layer. | Whether a `tool_call` for the route exists in the turn. | Nothing, if the turn has a `tool_call`. If not, make the route text distinct. |
| The handoff did not complete, or took too long | The target refused, timed out, or failed. | `handoff_completed` `outcome`, `cause`, and `durationMs`. | See [the actions for each cause](#read-the-result-of-a-handoff-attempt). |
| The target asks again for a field you passed | The field is not a declared `GATHER` field of the target, or its source is not allowed. | `handoff_context_seed` `seededFields` and `remainingWaitingFields`. | Declare the field in the target `GATHER` with the passed name. |
| The user left a specialist without a handoff from it | The runtime returned the user to the supervisor. | `digression` with `action: return_to_parent`. | Expected for a topic change. Tune `parentReturn` if not. |
| A child's fields never reach the supervisor | `MAP` names a field the child does not set. | `handoff_return_handler` `mappedFields`. | Match the `MAP` name to a field the child sets. |
| The supervisor does not replay after a return | `ON_RETURN` has no `resume_intent`, the depth limit was reached, or `RESUME_INTENT_WHEN` was false. | `resume_intent`, and `resumeCondition` on `handoff_return_handler`. | Set `action: resume_intent`, or fix `RESUME_INTENT_WHEN`. |
| `_meta` dimensions are missing from analytics | The value was rejected, or the session holds 50 dimensions. | The value rules above, and `session_updated` in the **Export trace** file. | Fix the name or value, or remove unused dimensions. |

## Related HowTos

- How to design a supervisor that routes users to specialist agents
- How to route users by detected intent
- How to handle messages that contain multiple user intents
- How to switch the active agent during a conversation
