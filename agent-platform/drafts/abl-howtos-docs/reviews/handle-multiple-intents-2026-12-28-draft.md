# How to handle messages that contain multiple user intents

Use this pattern when customers bundle several tasks in one message, such as "check my balance, pay my bill, and update my address". The `MULTI_INTENT:` section tells the agent how to detect those requests and in what order to handle them, so it does not drop the secondary ones.

## Concept

`MULTI_INTENT:` is a top-level section on an `AGENT:` or a `SUPERVISOR:`. The settings default to on. When the pipeline classifier is on, it can detect several requests without any `MULTI_INTENT:` section. It is on when the project enables the pipeline and the agent's `EXECUTION.pipeline` does not turn it off. See [configure the pipeline](configure-agent-execution-pipeline.md). Without the pipeline classifier, a supervisor can still use a classifier on the customer's first message. This needs `MULTI_INTENT` to be enabled, which the project setting does by default. You add the section to change how the requests are handled. See [Detect multiple intents in one user message](/agent-platform/abl/how-to/detect-multiple-intents) for how detection works.

Three layers set the values. The agent section wins over the project runtime configuration, and the project configuration wins over the platform defaults. The agent section holds the routing settings. Settings for offers, goodbyes, and cancellations exist only in the project runtime configuration. See [Project-level settings](#project-level-settings).

Three sources can find several requests in one message.

| Source | Applies to | Notes |
| ------ | ---------- | ----- |
| Several routing calls in one model turn | A supervisor with no `BEHAVIOR` block, or with `ROLE: orchestrator` | The supervisor model calls more than one `handoff_to_` or `delegate_to_` action. With the project setting `list_other_requests` on, one call can also list the customer's other requests. `max_intents` and `confidence_threshold` do not filter these calls. Each call must still pass its route `WHEN` and `ENABLED_WHEN`. |
| The classifier in the execution pipeline | Agents with the pipeline classifier on | A request below `confidence_threshold` goes to the supervisor, which plans the turn. So does an unrouted request, except with `primary_queue` (the default), which can drop it. `max_intents` limits classifier plans, not a `parallel` plan or the tasks of a `sequential` plan. The classifier also rates how the requests relate. |
| Two or more `ON_INPUT` branches that match one message | Flow agents with `on_input_overlap: queue` | Without that setting, only the first matching branch runs. With it, the branch conditions decide and `max_intents` keeps the first matches. See [Flow agent with two matching branches](#flow-agent-with-two-matching-branches). |

A supervisor with `ROLE: router` makes one routing call at a time. A classifier plan can still hold several requests.

The platform rates how the requests relate as `independent`, `dependent`, or `ambiguous`. The `auto` strategy and the `parallel` strategy use this rating.

## Minimal working example

This supervisor uses the default strategy, `primary_queue`. It handles the first request now and queues the others. The specialists are short stand-ins.

```abl
SUPERVISOR: Multi_Intent_Service_Supervisor
GOAL: "Handle messages that contain more than one customer request"

MULTI_INTENT:
  enabled: true
  strategy: primary_queue
  max_intents: 3
  confidence_threshold: 0.6
  queue_max_age_ms: 600000

INTENTS:
  check_balance: "Customer wants the account balance."
  pay_bill: "Customer wants to pay a bill."
  update_address: "Customer wants to change the address."

HANDOFF:
  - TO: Balance_Agent
    WHEN: intent.category == "check_balance"
    RETURN: true
    SUMMARY: "Customer wants to check the balance."

  - TO: Bill_Payment_Agent
    WHEN: intent.category == "pay_bill"
    RETURN: true
    SUMMARY: "Customer wants to pay a bill."

  - TO: Address_Update_Agent
    WHEN: intent.category == "update_address"
    RETURN: true
    SUMMARY: "Customer wants to update the address."
```

```abl
AGENT: Balance_Agent
GOAL: "Answer balance requests"
```

```abl
AGENT: Bill_Payment_Agent
GOAL: "Handle bill payments"
```

```abl
AGENT: Address_Update_Agent
GOAL: "Handle address changes"
```

Every property in `MULTI_INTENT:` is optional. The values above are the defaults.

Send "Check my balance and pay my bill." The supervisor routes to `Balance_Agent` first. What happens next depends on the project setting `offer_decision`:

- **`producer` (projects created before 1.11):** When the first specialist finishes, the same reply ends with an offer for the second request, such as "Next: pay my bill. Would you like me to help with that?". The customer accepts or declines.
- **`facts` (projects created in 1.11 or later):** The second request runs without an offer. The platform asks only when the customer must choose or agree, or when the automatic run fails. A run can fail if only a routing call queued the request and its route `WHEN` reads `intent.category`.

See [Project-level settings](#project-level-settings).

## How it works

1. A source in the table above finds two or more requests.
2. For flow branches, the platform drops matches below `confidence_threshold`, and `max_intents` keeps the first matches. A classifier request below the threshold goes to the supervisor. `max_intents` does not cap a `parallel` or `sequential` plan from the classifier.
3. The platform picks a strategy. The `auto` and `parallel` strategies adjust it by the relationship rating. The table below shows the result.
4. The platform dispatches the requests with that strategy.

A `HANDOFF` entry without `HISTORY` gives each specialist the full conversation history.

The platform also handles these cases without extra authoring:

- **Cancellation.** When the customer cancels a request that a specialist is serving, such as "cancel the payment", the platform closes that request everywhere: the queue, an open offer, and a sequential step. It is not offered or re-asked later.
- **Side question.** When a specialist that waits for an answer hands back a side question, the platform keeps the paused request. After the side answer, the platform asks the open question again and routes the reply to the paused specialist.
- **Goodbye.** By default, waiting requests close when the customer says goodbye. See `on_goodbye` in [Project-level settings](#project-level-settings). The platform detects a goodbye from a `farewell` route or a closing agent, not from the words.
- **Courtesy line.** When the platform appends the next request to a finished answer, it removes a closing line such as "Is there anything else I can help with?". The match covers English wording only.

## MULTI_INTENT properties

| Property | Type | Default | Valid range | Description |
| -------- | ---- | ------- | ----------- | ----------- |
| `enabled` | boolean | `true` | `true`, `false` | Turns multi-intent handling on or off. When it is off, a supervisor makes one routing call per turn. The customer must ask again for a second request. |
| `strategy` | string | `primary_queue` | `primary_queue`, `sequential`, `parallel`, `disambiguate`, `auto` | How the requests are handled. |
| `unknown_relationship_strategy` | string | `parallel` | `sequential`, `parallel`, `disambiguate` | The relationship to assume for several routing calls in one turn. `parallel` means independent, `sequential` means dependent, and `disambiguate` means ambiguous. |
| `max_intents` | integer | `3` | 1 to 10 | The most requests in a `primary_queue` queue, a `disambiguate` menu, or a flow match, including the first. It does not limit routing calls, or `parallel` and `sequential` plans from the classifier. |
| `confidence_threshold` | number | `0.6` | 0.0 to 1.0 | The lowest confidence for a request to count. |
| `queue_max_age_ms` | integer | `600000` | 0 to 3600000 | How long a queued request waits before the platform drops it. Use a positive value. |
| `advance_on_primary_response` | boolean | `true` | `true`, `false` | Counts the first finished answer from the primary specialist as its completion, so the next offer appears in the same reply. Set `false` to wait for a completion condition or a return. |
| `on_input_overlap` | string | `first_match` | `first_match`, `queue` | Flow agents only. What a `FLOW` step does when one message matches two or more conditional `ON_INPUT` branches. `first_match` runs the first matching branch. `queue` queues the other matches as further requests. |

An invalid value fails compilation. For example, `strategy: fanout` reports `MULTI_INTENT_INVALID_STRATEGY`, `max_intents: 11` reports `MULTI_INTENT_INVALID_MAX_INTENTS`, and `on_input_overlap: fanout` reports `MULTI_INTENT_INVALID_ON_INPUT_OVERLAP`. The compiler ignores an unknown key without a message.

### Project-level settings

These settings exist only in the project runtime configuration. Set them in the **Multi-Intent Recognition** section of the project's general settings. See [Multi-intent recognition](/agent-platform/administration/general-settings#multi-intent-recognition) for each field. You can also use the runtime configuration API. The table lists the API key behind each field and the defaults that affect the examples in this article.

| Key | Field in general settings | Default |
| --- | ------------------------- | ------- |
| `list_other_requests` | Capture every request in one routing decision. No effect on realtime voice | `false`. New projects: `true`. |
| `offer_decision` | When a waiting request runs | `producer` (**As the request was detected**). New projects: `facts` (**Offer only when the customer must choose or agree**). |
| `completion_signal` | When is a request finished? | `delivered_response` |
| `on_goodbye` | When the customer says goodbye | `close` (**End the conversation**). Other value: `offer_once` (**Offer the next waiting request once**). |
| `closing_agents` | Closing agents | None |
| `review_missed_requests` | Check handoff for missed requests | `false` |
| `review_repeated_requests` | Show finished requests and check for repeats | `false` |
| `refuse_cancelled_requests` | Refuse actions for cancelled requests | `false` |
| `hold_replies_during_sign_in` | Keep replies with the agent during sign-in | `false` |

Two values change the result of the minimal example. `offer_decision: producer` offers requests queued from the supervisor's routing calls. With `offer_decision: facts`, the platform offers a queued request when the customer must choose or agree, or when the automatic run fails. `on_goodbye: close` ends waiting requests at a goodbye.

The governed engine is an opt-in, off by default. Its keys are `governed_tasks`, `offer_policy`, `offer_buttons`, `child_task_view`, `manage_safeguard`, and `offer_resolver`. This article does not cover them.

Do not write project-level keys in an agent `MULTI_INTENT:` section. The six governed keys fail with error `E465`. The compiler ignores every other project-level key in an agent section without a message.

## Strategy reference

### primary_queue (default)

The platform handles the first request now and queues the rest. After the primary specialist gives a finished answer, the platform either offers the next queued request or runs it. `offer_decision` decides which. With `producer`, the reply ends with an offer for requests queued from routing calls. After a `DELEGATE`, or a handoff with `ON_RETURN`, the request runs without an offer. With `facts`, the offer appears when the customer must choose or agree, or when the automatic run fails. The platform drops a queued request after `queue_max_age_ms`.

### sequential

The platform runs the requests one at a time, in order. Each request gets the earlier results as context. Use it when a later request depends on an earlier one, such as confirming identity before paying a bill. The supervisor leads each request with one line of its own, so the customer knows which request runs now.

```abl
SUPERVISOR: Sequential_Service_Supervisor
GOAL: "Handle dependent requests in order"

MULTI_INTENT:
  strategy: sequential
  max_intents: 4
  confidence_threshold: 0.7

INTENTS:
  verify_identity: "Customer must confirm who they are."
  pay_bill: "Customer wants to pay a bill."

HANDOFF:
  - TO: Verification_Agent
    WHEN: intent.category == "verify_identity"
    RETURN: true
    SUMMARY: "Confirm the customer identity."

  - TO: Bill_Payment_Agent
    WHEN: intent.category == "pay_bill"
    RETURN: true
    SUMMARY: "Pay the bill after identity is confirmed."
```

```abl
AGENT: Verification_Agent
GOAL: "Confirm customer identity"
```

```abl
AGENT: Bill_Payment_Agent
GOAL: "Handle bill payments"
```

- The first request starts with the words the supervisor wrote beside its routing calls, when it wrote some that the customer has not already seen. Otherwise it starts with the `multi_intent_sequential_start` message. The default is "Let's take your requests one at a time, starting with: " followed by the request.
- Each later request starts with the `multi_intent_sequential_transition` message. The default is "Next, your other request: " followed by the request. The line never says that the previous request is finished.
- The platform tells each line once, just before the first visible output of that request. A request that pauses for the customer gets its line with its question.
- A reply that the execution pipeline composes with a model carries no lead lines. If lead lines never appear, ask your platform administrator.
- A specialist that needs an answer from the customer pauses the plan. The customer's reply goes to that specialist, and the plan resumes after it.
- A failed request does not stop the plan. The reply reports the failure.
- If every request fails, the customer sees a fixed message asking to try again or to ask for one request at a time.

### parallel

The platform sends the requests to specialists at the same time and merges the answers into one reply. Use it only for a supervisor whose specialists answer without asking the customer questions. A specialist that must ask a question loses its branch in a fan-out. A `DELEGATE` child cannot wait for customer input at all, so use a `RETURN: true` handoff for a specialist that needs answers from the customer.

```abl
SUPERVISOR: Parallel_Service_Supervisor
GOAL: "Handle independent customer requests at the same time"

MULTI_INTENT:
  enabled: true
  strategy: parallel
  unknown_relationship_strategy: parallel

INTENTS:
  billing: "Billing and invoice questions."
  shipping: "Order delivery and tracking questions."

HANDOFF:
  - TO: Billing_Specialist
    WHEN: intent.category == "billing"
    RETURN: true
    SUMMARY: "Customer has a billing question."

  - TO: Shipping_Specialist
    WHEN: intent.category == "shipping"
    RETURN: true
    SUMMARY: "Customer has a shipping question."
```

```abl
AGENT: Billing_Specialist
GOAL: "Answer billing questions"
```

```abl
AGENT: Shipping_Specialist
GOAL: "Answer shipping questions"
```

The platform lowers `parallel` to a safer strategy when the requests are dependent or ambiguous. It also runs them in order when a route has a prerequisite step, such as a sign-in agent that runs first and returns with `resume_intent`. See [What the platform runs](#what-the-platform-runs).

### disambiguate

The platform lists the requests and asks which to handle first. The customer replies with the option number, the exact option text, a button, or a plain-language answer. The customer can also reply "pause", "resume", or "cancel". The other options stay in the queue as offers. The platform asks before it runs any of them.

### auto

The platform decides from the relationship rating. `auto` never fans out. Write `strategy: parallel` when you want fan-out.

```abl
SUPERVISOR: Auto_Router
GOAL: "Route requests by how the customer's requests relate"

MULTI_INTENT:
  strategy: auto
  unknown_relationship_strategy: disambiguate
  max_intents: 5

INTENTS:
  billing: "Billing and payment questions."
  technical: "Technical support and troubleshooting."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    RETURN: true
    SUMMARY: "Billing question."

  - TO: Technical_Agent
    WHEN: intent.category == "technical"
    RETURN: true
    SUMMARY: "Technical question."
```

```abl
AGENT: Billing_Agent
GOAL: "Handle billing questions"
```

```abl
AGENT: Technical_Agent
GOAL: "Handle technical questions"
```

### What the platform runs

| Declared strategy | Independent | Dependent | Ambiguous |
| ----------------- | ----------- | --------- | --------- |
| `primary_queue`, `sequential`, `disambiguate` | As declared. | As declared. | As declared. |
| `parallel` on a supervisor | `parallel` | `sequential` | `disambiguate` |
| `parallel` on any other agent | `sequential` | `sequential` | `disambiguate` |
| `auto` | `sequential` | `sequential` | `disambiguate` |

For several routing calls in one turn, the rating comes from `unknown_relationship_strategy`. The default `parallel` rates them independent. So `strategy: auto` with the default runs `sequential`, and `strategy: auto` with `unknown_relationship_strategy: disambiguate` asks the customer. With the pipeline off, an `ambiguous` result from the first-message classifier does not force a menu. The supervisor model handles it.

## Common variations

### Flow agent with two matching branches

By default, a flow agent runs only the first `ON_INPUT` branch that matches a message. It does not detect a second request. This applies to a `FLOW` step with two or more conditional branches that each have a `THEN` step other than `COMPLETE`. Detection works only on a message that arrives before the step waits for input. A reply to the step's own prompt is never split.

To detect both matches and handle them with a strategy, add `on_input_overlap: queue` to `MULTI_INTENT:`. Add `SET` with `handled_intent` to each branch. Its value is the label the customer sees. Without it, the menu and offers say "your other request" because the platform never shows a step name.

```abl
AGENT: Support_Scripted_Agent
GOAL: "Handle billing and shipping requests in a scripted flow"

MULTI_INTENT:
  on_input_overlap: queue
  strategy: disambiguate
  max_intents: 2

FLOW:
  entry_point: detect
  steps:
    - detect
    - billing
    - shipping

detect:
  REASONING: false
  ON_INPUT:
    - IF: input contains "bill"
      SET:
        handled_intent = "fix the bill"
      THEN: billing
    - IF: input contains "ship"
      SET:
        handled_intent = "check the shipment"
      THEN: shipping
    - ELSE:
      RESPOND: "Please ask me about billing or shipping."
      THEN: COMPLETE

billing:
  REASONING: false
  RESPOND: "The billing team corrected the invoice."
  THEN: COMPLETE

shipping:
  REASONING: false
  RESPOND: "The shipping team confirmed the package is on schedule."
  THEN: COMPLETE
```

Send "Please fix my bill and also check the shipment." The agent lists "1. fix the bill" and "2. check the shipment". Reply "2" to run the shipping step.

- Compiling a flow agent that has overlapping branches and no `on_input_overlap` gives the warning `SCRIPTED_ON_INPUT_FIRST_MATCH`. Add `on_input_overlap: queue` to keep queueing, or ignore the warning to run the first match.
- A version published before 1.11 keeps queueing until you publish the agent again.
- `enabled: false` turns off co-match handling. It wins over `on_input_overlap: queue`.
- With `primary_queue`, when a message matches more branches than `max_intents`, the queued-request notice adds a line such as "Additional requests detected: check the shipment." Change it with the `multi_intent_additional_requests` message key. With `max_intents: 1`, extra matches are dropped without a message.
- Flow matches have a fixed confidence of 0.8. Keep `confidence_threshold` at 0.8 or lower for flow agents, or queueing stops.
- Do not hand off to this agent with `RETURN: true`. The second request is lost when the agent returns.

### Customize the prompts

Set the prompts in the `MESSAGES:` block. Add this block to a supervisor that uses `disambiguate`. The `queued` keys cover the options that wait after the customer chooses.

```abl
MESSAGES:
  multi_intent_disambiguate_header: "I see more than one request. Which should I handle first?"
  multi_intent_disambiguate_option: "Option {{index}}: {{choice}}"
  multi_intent_disambiguation_reprompt: "Reply with an option number, or say pause or cancel."
  multi_intent_disambiguation_paused: "I paused this choice. Tell me when to continue."
  multi_intent_disambiguation_cancelled: "I cancelled this choice."
  multi_intent_queued_notice: "I will handle your other requests after this one."
  multi_intent_queued_follow_up: "Next: {{next_intent}}. Should I continue?"
  multi_intent_queue_declined_ack: "Understood. What else can I help with?"
```

A supervisor that uses `sequential` can set two more keys. Add them to its own `MESSAGES:` block.

```abl
MESSAGES:
  multi_intent_sequential_start: "I will take your requests one at a time. First: {{request}}"
  multi_intent_sequential_transition: "Now: {{request}}"
```

| Key | Variables |
| --- | --------- |
| `multi_intent_disambiguate_option` | `index`, `choice` (the customer's own words for the request), `label`, `intent`, `target`, `category`, `summary`, `confidence` (a whole-number percentage). |
| `multi_intent_queued_follow_up` | `next_intent`. |
| `multi_intent_queued_notice` | `next_intent`. If the notice uses the variable, it replaces the follow-up text. |
| `multi_intent_sequential_start`, `multi_intent_sequential_transition` | `request` (the request in the plan's words). |
| `multi_intent_additional_requests` | `requests`. Default: `Additional requests detected: {{requests}}.` Used when a flow message matches more branches than `max_intents`. |
| `multi_intent_label_other_request` | None. Default: "your other request". Shown when no safe request text exists, such as a flow branch without `handled_intent`. |

The platform default for `multi_intent_disambiguate_option` is `{{index}}. {{choice}}`. The text `{{index}}. {{intent}} (confidence: {{confidence}})` was the earlier default. The platform treats that exact text as unset and uses the current default. Write a different option text to override the default.

## Verification

1. In Studio, save the supervisor and every target agent in one project, and fix any compile errors. Send the messages below in the test chat.
2. Send "Check my balance and pay my bill." Expect the first specialist to answer. With `offer_decision: producer`, expect an offer for the second request in the same reply. With `facts`, expect the second specialist to answer without an offer.
3. If the platform made an offer, accept it. Expect the second specialist to answer.
4. Send one request. Expect normal routing with no offer.
5. Set `strategy: disambiguate`, start a new session, and send the two requests. Expect a numbered list. Reply with a number and expect that request to run.
6. Set `strategy: sequential`, start a new session, and send the two requests. Expect both answers, in order, in one reply. Expect a lead line before each answer, unless a model composes the reply.
7. Ask for two requests, then cancel one while its specialist serves it. Expect no later offer for the cancelled request.
8. Ask for two requests, then say goodbye. With `on_goodbye: close`, expect no offer after the farewell.
9. For a flow agent, send one message that matches two branches. Expect the first branch only, or both branches queued when `on_input_overlap: queue` is set.

Open the session's **Traces** tab and check these events.

- `multi_intent_plan_built` is a `decision` event. It shows `strategy`, `declaredStrategy`, `relationship`, and `targets`.
- `multi_intent_queued` and `multi_intent_queue_seeded` show the queued requests for `primary_queue`.
- `multi_intent_queue_surfaced` shows the offer. `multi_intent_queue_accepted` and `multi_intent_queue_declined` show the reply.
- `multi_intent_queue_dispatch_decided` shows whether a queued request is offered or runs by itself.
- `multi_intent_queue_retired` with `reasonCode` `queued_intent_expired` shows a dropped request.
- `multi_intent_pipeline_plan_deferred_unrouted_request` shows a classifier request that the supervisor plans itself. Its `reason` is `below_threshold` or `untargeted`.
- `multi_intent_request_cancelled` shows a cancelled request. `multi_intent_cancelled_request_dispatch_refused` shows a tool refused after a cancel.
- `multi_intent_waiting_requests_closed_on_goodbye` shows waiting requests closed at a goodbye.
- `multi_intent_interrupted_task_kept` and `multi_intent_interrupted_task_resumed` show a paused request kept and resumed after a side question.
- `multi_intent_disambiguate_choice` shows the option the customer chose.
- `multi_intent_sequential_executed` and `multi_intent_parallel_executed` are `decision` events for those strategies.
- `multi_intent_sequential_task_failed` shows a failed request in a `sequential` plan. It carries `failedCount`.

## Production readiness checklist

- Every route has an owner, a distinct condition, and a short `SUMMARY`.
- A `RETURN: true` specialist finishes its task, so the next request can start.
- Every route used in a multi-request plan passes its `WHEN` and `ENABLED_WHEN`. The platform drops a route that fails.
- `queue_max_age_ms` fits the length of a normal session.
- For `parallel`, every specialist answers without asking the customer a question.
- For `sequential`, a specialist that needs input can pause the plan, and your test covers it.
- For `auto`, tests cover the independent, dependent, and ambiguous cases.
- `MESSAGES:` text matches your brand voice.
- Tests cover a single request, a message below `confidence_threshold`, a declined offer, and an expired offer.
- You chose `offer_decision` on purpose. Projects created before 1.11 keep `producer`. New projects run the next request without an offer.
- You chose `on_goodbye`, and tests cover a goodbye with waiting requests.
- Tests cover a cancelled request and a side question while a specialist waits for an answer.
- Every flow agent with overlapping `ON_INPUT` branches states `on_input_overlap`, and each branch sets `handled_intent`.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting `auto` to fan out | The name suggests a smart choice. | Write `strategy: parallel`. `auto` never fans out. |
| Using `parallel` on a flow agent or a specialist that asks questions | Fan-out looks faster. | Use `sequential` or `primary_queue`. |
| Setting `strategy: parallel` and expecting it to hold | The rating is dependent or ambiguous. | Check the `strategy` in `multi_intent_plan_built`. |
| Writing the old default option text | It was copied from an older example. | Use a different text. The platform replaces the exact old default. |
| Writing `governed_tasks`, `offer_policy`, or `offer_buttons` in the agent section | They look like agent settings. | Set them in the project runtime configuration. The compiler reports `E465`. |
| Expecting `max_intents` to cap routing calls, the classifier, or a parallel plan | The name suggests a hard limit. | It limits the queue, the menu, and flow matches. It does not limit routing calls, or `parallel` and `sequential` plans from the classifier. |
| Setting `ROLE: router` and expecting several routing calls per turn | A router makes one routing call at a time. | Remove `BEHAVIOR`, or use `ROLE: orchestrator`. |
| Expecting a flow agent to queue a second matching `ON_INPUT` branch | Earlier versions queued it. | Add `on_input_overlap: queue` and republish. |
| Leaving out `handled_intent` on flow branches | The branch name looks like a good label. | Set `handled_intent`. Otherwise the customer sees "your other request". |
| Putting `on_goodbye`, `offer_decision`, or `list_other_requests` in the agent section | They look like agent settings. | Set them in the project runtime configuration. The compiler ignores them in an agent section. |
| Expecting an offer before every queued request | Earlier versions always offered. | Accept that `facts` runs the request when no consent is needed. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| A second request is never offered | The primary specialist asked a question, `advance_on_primary_response` is `false`, or `offer_decision` is `facts` and the request ran without an offer. | `multi_intent_delivered_turn_outcome`, `multi_intent_queue_dispatch_decided`, and the specialist's `COMPLETE` condition. |
| The second request ran without asking | `offer_decision` is `facts`, the default for new projects. | `multi_intent_queue_dispatch_decided`. `producer` offers requests queued from routing calls. |
| A flow agent ignores the second matching branch | `on_input_overlap` is `first_match`, the default. | The compile warning `SCRIPTED_ON_INPUT_FIRST_MATCH`. Add `on_input_overlap: queue`, and publish again. Also check that the message is not a reply to the step's prompt. |
| A flow menu shows "your other request" | The branch has no `handled_intent`. | The `SET` lines in each `ON_INPUT` branch. |
| Waiting requests vanish after the customer says goodbye | `on_goodbye` is `close`. | `multi_intent_waiting_requests_closed_on_goodbye`. Set `on_goodbye: offer_once` to offer one request. |
| A cancelled request still runs a tool | `refuse_cancelled_requests` is off. | `multi_intent_request_cancelled`. Turn the setting on. |
| Requests run one after another when you set `parallel` | The agent is not a supervisor, or the rating is dependent or ambiguous. | `declaredStrategy` and `strategy` in `multi_intent_plan_built`. |
| No menu appears for `disambiguate` | The message produced one request. | `multi_intent_plan_built` and the number of `targets`. |
| A queued request disappears | It was older than `queue_max_age_ms`. | `multi_intent_queue_retired`. |
| Secondary requests are dropped | `confidence_threshold` is high for a flow agent, or `max_intents` is low. With `primary_queue`, a request with no route can be lost. A flow agent reached by `RETURN: true` loses its queued request. | `targets` in `multi_intent_plan_built`, `multi_intent_pipeline_plan_deferred_unrouted_request`, and the intents in `pipeline_classify`. |
| The customer sees different option text | The `MESSAGES:` block is missing or used the old default. | The `MESSAGES:` block and the variables. |
| Compile error `MULTI_INTENT_INVALID_STRATEGY` | The strategy is not one of the five values. | The spelling of `strategy`. |
| Compile error `MULTI_INTENT_INVALID_ON_INPUT_OVERLAP` | The value is not `first_match` or `queue`. | The spelling of `on_input_overlap`. |
| Error `E465` | A project-only key is in the agent section. | Move the key to the project runtime configuration. |
| A supervisor never makes several routing calls | `ROLE: router`, or `enabled: false`. | The `BEHAVIOR` block and `enabled`. |
| A `sequential` reply has no line before each answer | A model composed the reply, the supervisor already streamed its own words, or lead lines are off for your deployment. | The `MESSAGES:` block. Then ask your platform administrator. |

{{related}}

- [Detect multiple intents in one user message](/agent-platform/abl/how-to/detect-multiple-intents)
- [Run multiple agents in parallel with multi-intent fan-out](/agent-platform/abl/how-to/parallel-multi-intent-fan-out)
- [Design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Route users by detected intent](/agent-platform/abl/how-to/route-by-user-intent)
- [Clarify before routing to a specialist agent](/agent-platform/abl/how-to/clarify-before-routing)
- [Route unclear or unsupported requests to a fallback agent](/agent-platform/abl/how-to/route-to-fallback-agent)
- [Debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
