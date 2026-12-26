# How to run multiple agents in parallel with multi-intent fan-out

Use this pattern when one customer message needs answers from two or more independent specialists, and you want them to run at the same time.

## Concept

ABL has no `PARALLEL` setting. A single `DELEGATE` call runs one sub-agent to completion before the caller continues. See [Call a sub-agent and map its result back](/agent-platform/abl/how-to/delegate-and-map-result).

Parallel work comes from multi-intent fan-out. When a supervisor receives several independent requests in one turn, the platform can start one branch per request, run the branches at the same time, and merge the answers into one reply. Use `HANDOFF:` entries with `RETURN: true` as the targets. The `MULTI_INTENT:` section decides how the platform runs them.

Do not use `DELEGATE:` entries as fan-out targets when a specialist needs a value you collected. A fan-out branch ignores `INPUT` and `RETURNS`, so an order number from your `GATHER` does not reach the sub-agent.

Choose parallel only when all of these are true:

- The requests are independent. One answer does not need another.
- Each specialist answers without asking the customer a question. See [Specialists that ask questions](#specialists-that-ask-questions).
- You accept one merged reply and not per-specialist control of the result.

If a later request depends on an earlier one, use the `sequential` strategy. The [Handle multiple intents](/agent-platform/abl/how-to/handle-multiple-intents) article covers every strategy. This article covers what is specific to specialist targets.

A branch differs from a single delegate:

| Behavior | Single `DELEGATE` call | Parallel fan-out branch |
| -------- | ---------------------- | ----------------------- |
| Values sent to the specialist | `INPUT` | `CONTEXT.pass` on the `HANDOFF` entry. `INPUT` is not applied. |
| Result into caller variables | `RETURNS` and `USE_RESULT` apply | Not applied. The model reads each reply. |
| Failure policy | `ON_FAILURE` runs | The branch is marked failed. The other branches continue. |
| Timeout | `TIMEOUT` on the entry | One runtime timeout for every branch |

## Minimal working example

A supervisor checks refund eligibility and shipping status for one order at the same time. The `check_refund_policy` and `get_shipping_status` tools are project-local assumptions: bind them in Project Tools. `Refund_Checker` is the same agent as in [Call a sub-agent and map its result back](/agent-platform/abl/how-to/delegate-and-map-result). Each specialist sends its result with `RESPOND`, which the supervisor model reads.

```abl
SUPERVISOR: Care_Supervisor
GOAL: "Answer account questions that need a refund check and a shipping check"
PERSONA: "Concise care supervisor"

MULTI_INTENT:
  enabled: true
  strategy: parallel
  unknown_relationship_strategy: parallel

INSTRUCTIONS: |
  When the customer gives a different order number, save it to order_id before you route.

MEMORY:
  session:
    - order_id

GATHER:
  order_id:
    prompt: "What is your order number?"
    type: string
    required: true

HANDOFF:
  - TO: Refund_Checker
    WHEN: "The customer asks about a refund"
    ENABLED_WHEN: order_id IS SET
    RETURN: true
    CONTEXT:
      pass: [order_id]
      summary: "Check refund eligibility for the order"
  - TO: Shipping_Checker
    WHEN: "The customer asks where the order is"
    ENABLED_WHEN: order_id IS SET
    RETURN: true
    CONTEXT:
      pass: [order_id]
      summary: "Check shipping status for the order"
```

```abl
AGENT: Refund_Checker
GOAL: "Decide refund eligibility for one order and return the decision"
PERSONA: "Precise refund policy checker"

TOOLS:
  check_refund_policy(order_id: string) -> {eligible: boolean, reason: string}
    description: "Look up the refund policy decision for an order"
    parameters:
      order_id:
        type: string
        description: "Order number to check"
        required: true
    confirm: never

GATHER:
  order_id:
    prompt: "Order number"
    type: string
    required: true

MEMORY:
  session:
    - eligible
    - reason

FLOW:
  entry_point: check_policy

  check_policy:
    REASONING: false
    CALL: check_refund_policy
      WITH:
        order_id: "{{order_id}}"
      AS: policy
    ON_SUCCESS:
      - ELSE:
        SET:
          eligible = policy.eligible
          reason = policy.reason
        RESPOND: "{{policy.reason}}"
        THEN: COMPLETE
    ON_FAIL:
      RESPOND: "The refund policy service is unavailable."
      THEN: COMPLETE
```

```abl
AGENT: Shipping_Checker
GOAL: "Return the shipping status of one order"
PERSONA: "Precise shipping status checker"

TOOLS:
  get_shipping_status(order_id: string) -> {status: string}
    description: "Look up the shipping status of an order"
    parameters:
      order_id:
        type: string
        description: "Order number to check"
        required: true
    confirm: never

GATHER:
  order_id:
    prompt: "Order number"
    type: string
    required: true

MEMORY:
  session:
    - status

FLOW:
  entry_point: look_up

  look_up:
    REASONING: false
    CALL: get_shipping_status
      WITH:
        order_id: "{{order_id}}"
      AS: ship
    ON_SUCCESS:
      - ELSE:
        SET:
          status = ship.status
        RESPOND: "Shipping status: {{ship.status}}."
        THEN: COMPLETE
    ON_FAIL:
      RESPOND: "Shipping data is unavailable."
      THEN: COMPLETE
```

Variable sources: the supervisor `GATHER` takes `order_id` from the customer message. `CONTEXT.pass` copies it to each specialist. Validate the three files together.

Four settings matter:

- `required: true`, together with `ENABLED_WHEN`, makes the platform extract the order number before the model routes.
- `ENABLED_WHEN` hides both targets until the order number is known. Without it, a branch can call its tool with the text `{{order_id}}`.
- `MEMORY` and `INSTRUCTIONS` let the model replace the order number. `GATHER` does not read a second order number by itself.
- A text `WHEN` leaves the choice to the model. An expression such as `order_id IS SET` routes again on later turns without the model.

Send "Is order 1042 refundable, and where is it?". The supervisor model calls `handoff_to_Refund_Checker` and `handoff_to_Shipping_Checker` in one turn. The platform runs both specialists at the same time and the model writes one answer from both replies.

## How it works

1. The supervisor model makes two or more routing calls in one turn. Each call is a `handoff_to_<Agent>` or `delegate_to_<Agent>` tool. Each call must pass its own `WHEN` and `ENABLED_WHEN`.
2. The platform does not judge whether the model's calls depend on each other. `unknown_relationship_strategy` decides. `parallel` (default) fans out, `sequential` runs them in order, and `disambiguate` asks the customer to choose. An intent classifier can also rate requests as dependent (they run in order) or ambiguous (the customer chooses).
3. The platform starts one isolated branch for each target. The branch receives the customer message, the part the model forwarded, parent session values that were not gathered, and the `CONTEXT.pass` values.
4. The branches run at the same time, up to the concurrency limit.
5. The platform waits for all branches and returns each result to the supervisor model. The model writes one reply.
6. The platform removes the finished branch threads and returns to the supervisor.

When the model makes only one call, no fan-out happens. It is an ordinary handoff, and the customer sees the specialist reply.

A supervisor with `BEHAVIOR` role `router` makes one routing call per turn and does not fan out. Remove the role, or use `orchestrator`.

### Concurrency, size, and timeouts

- Each branch has the general runtime timeout, 30 seconds by default. `TIMEOUT` on an entry does not apply to a fan-out branch.
- The whole fan-out has twice that limit. A branch that runs out of time is marked failed.
- Up to 10 branches run at the same time on one runtime instance, across all sessions. Other branches wait.
- Duplicate targets in one fan-out merge into one branch.
- A fan-out cannot start inside another fan-out branch. A second fan-out in the same session while one runs fails with "Fan-out already in progress for this session".
- When an intent classifier detects the requests, it drops requests below `confidence_threshold` (default 0.6). `max_intents` (default 3, range 1 to 10) limits the queue and the `disambiguate` menu. It does not cap a `parallel` plan or a `sequential` plan from the classifier, so every request above the threshold runs. Routing calls from the supervisor model do not pass through this filter.

### Merge and order

The platform does not merge fields. It returns the reply of each branch to the model, which writes the answer. A specialist that sends no `RESPOND` returns no text, so the model has nothing to report. Do not depend on result order.

The raw branch results stay in session data under `_last_fan_out` and `_fan_out_result_<Agent>`. Use them for diagnosis, not for flow logic.

### Partial failure

One failed branch does not stop the others. A branch fails when it times out, errors, or is refused. If every target is invalid or refused, the fan-out fails and the supervisor gets the errors. If a branch escalates to a human, the whole conversation is escalated and the reply shows the branch answers.

A tool failure that the specialist handles is not a failed branch. In the example, `ON_FAIL` sends "Shipping data is unavailable.", and the branch completes with that text. Without `ON_FAIL`, the branch completes with no text. Always add `ON_FAIL` with a `RESPOND`.

A branch that is refused by `WHEN` or `ENABLED_WHEN` is not started. It appears as a failed target with the reason.

## Common variations

### Sequential requests in one turn

To run requests one at a time, use the sequential strategy. The platform runs them in order and returns both replies in one message. Keep the `HANDOFF` entries. `INPUT` and `RETURNS` on a `DELEGATE` entry do not apply here either. A value that one specialist sets with `SET` does not reach the next one. `max_intents` and `confidence_threshold` apply only to classifier detection.

```abl
MULTI_INTENT:
  strategy: sequential
  max_intents: 4
  confidence_threshold: 0.7
```

### Specialists that ask questions

The other branches finish first. What happens next depends on how the specialist asks:

| Specialist asks with | In a parallel branch |
| -------------------- | -------------------- |
| A `GATHER` step in its `FLOW` | The branch waits. The customer's next reply goes to it. |
| Free text from a reasoning specialist, with no `FLOW` | The branch closes. The reply does not return to that specialist. |

Prefer specialists that need no more input. For a specialist that must ask questions, use `sequential`.

### Flow-driven fan-out

A flow step cannot start parallel delegates. Flow mode is single-threaded, and a `DO:` list runs one `DELEGATE` at a time. Use two flow steps for two calls, or move the parallel work to a supervisor.

### Remote targets

Remote targets in a fan-out need the platform asynchronous infrastructure. Without it, the remote task fails with "Async infrastructure unavailable for remote fan-out target". With it, the fan-out runs through a barrier and the parent waits for the remote branches. Remote delegation is configured with a `HANDOFF` entry. See [Handle multiple intents](/agent-platform/abl/how-to/handle-multiple-intents).

## Verification

- Validate the supervisor and every specialist together. Compilation warns with `ENABLED_WHEN_ALL_DISABLED_RISK`. This is expected: the targets stay hidden until the order number is known.
- Send "Is order 1042 refundable, and where is it?". Confirm one reply that covers both.
- In the trace, check that both tool calls receive `1042`, not `{{order_id}}`.
- Find the decision event `parallel_handoffs_to_fan_out`.
- Find `fan_out_start`. It lists the task count and targets.
- Find `fan_out_child_created` and `fan_out_task_complete` for each branch.
- Find `fan_out_complete`. It shows `completedCount`, `failedCount`, and `totalDurationMs`. The duration is close to the slowest branch, not the sum.
- Make one tool fail. Confirm the reply covers the other result and explains the gap.
- Ask about only one topic. Confirm one handoff and no `fan_out_start`.
- Ask without an order number. Confirm no specialist runs.
- Ask about a second order in the same conversation. Confirm the tools receive the new number.
- For trace reading, see [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces).

## Production readiness checklist

- Each target is independent. Any question it asks comes from a `FLOW` `GATHER` step.
- Each specialist sends its result with `RESPOND`, including on tool failure.
- Each value a specialist needs is in `CONTEXT.pass`.
- Each target has an `ENABLED_WHEN` guard for the values it needs.
- Each specialist tool answers inside the runtime timeout.
- The supervisor has no `router` role.
- Tests cover all branches succeed, one tool fails, one branch times out, one request only, a missing order number, and a second order number.
- Peak load fits the limit of 10 concurrent branches per runtime instance.
- Monitoring watches `fan_out_complete` events with `failedCount` above zero.
- No flow logic reads `RETURNS` values from a parallel branch.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Looking for a `PARALLEL` key | Other tools have one | Set `strategy: parallel` in `MULTI_INTENT:`. |
| Using `DELEGATE` entries as targets | A single delegate passes `INPUT` | Use `HANDOFF` with `RETURN: true` and `CONTEXT.pass`. |
| Expecting `RETURNS` in a parallel branch | `RETURNS` works for a single delegate | Read the merged reply. |
| Setting only `SET` in a specialist | The value looks like the result | Add `RESPOND` with the value. |
| Using an expression in the handoff `WHEN` | It looks like a guard | Put the guard in `ENABLED_WHEN`. |
| Setting a long `TIMEOUT` on the entry | It works for one delegate | Branch time is set by the runtime timeout. |
| Using parallel for dependent requests | The platform does not detect the dependency in model calls | Use `sequential`. |
| Setting `strategy: auto` and expecting fan-out | The name suggests it | `auto` never fans out. Use `parallel`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Requests run one after another | Strategy is `sequential` or `auto`, or `unknown_relationship_strategy` is `sequential` | Set both to `parallel`. |
| Only the first request is answered, and the reply offers the next | Strategy is `primary_queue` (default) | Set `strategy: parallel`. |
| No fan-out event appears | The model made one routing call, or the role is `router` | Check the supervisor role and the tool calls in the trace. |
| A tool receives `{{order_id}}` | The value did not reach the branch | Add it to `CONTEXT.pass`. Do not rely on `INPUT`. |
| The tools receive the previous order number | The supervisor kept the first value | Declare it in `MEMORY:` and tell the model to save the new one. |
| A request is answered again on every later turn | The handoff `WHEN` is an expression | Use a text `WHEN`, and move the guard to `ENABLED_WHEN`. |
| A target is missing from the reply | `WHEN` or `ENABLED_WHEN` refused it, or the specialist sent no `RESPOND` | Check the target list and the branch results. |
| One part of the reply says it could not finish | A branch failed or timed out | Check `fan_out_task_complete` status and error. |
| "Fan-out already in progress for this session" | A second fan-out started during one | Reduce overlapping turns for the session. |
| Remote branch fails | Asynchronous infrastructure is off | Ask the platform operator to enable it. |

## Related HowTos

- [Call a sub-agent and map its result back](/agent-platform/abl/how-to/delegate-and-map-result)
- [Hand off to an agent and get control back](/agent-platform/abl/how-to/returnable-agent-handoff)
- [Use delegate instead of handoff](/agent-platform/abl/how-to/use-delegate-instead-of-handoff)
- [Resume after a child or human agent](/agent-platform/abl/how-to/resume-after-child-or-human-agent)
- [Handle multiple intents](/agent-platform/abl/how-to/handle-multiple-intents)
- [Design a supervisor routing agent](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Route with supervisor priority](/agent-platform/abl/how-to/route-with-supervisor-priority)
- [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces)
