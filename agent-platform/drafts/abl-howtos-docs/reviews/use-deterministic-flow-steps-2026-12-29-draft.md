---
title: How to use REASONING false for predictable steps
sidebarTitle: Deterministic FLOW steps
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Set `REASONING: false` on a `FLOW` step to run exactly what you write, in a fixed order. No model writes the reply or picks the tool. A model can still [read the user's input](#where-a-model-is-still-called), for example to fill a field or match a digression.

To choose between scripted and model-led design, see [Choose a reasoning agent or FLOW](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow).

## Set REASONING

| You write | Result |
| --------- | ------ |
| `REASONING: false` | The step is deterministic. |
| `REASONING: true` | A model runs the step. See [Combine reasoning steps with FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps). |
| No `REASONING` line | Error `E200`. A step with `PARALLEL` is the exception: it is deterministic. |
| No `REASONING` line, YAML format (`flow:`, `respond:`) | No error. The step is deterministic. |
| Any other value, such as `yes`, `"true"`, or `true # note` | No error. The step is deterministic. |

Write `true` or `false` only, with nothing after it. An agent with no `FLOW` is a reasoning agent.

## What a deterministic step can do

| Need | Use |
| ---- | --- |
| Remove or assign session values | `CLEAR`, `SET` |
| Run a list of actions | `DO`: `SET`, `CLEAR`, `RESPOND`, `CALL`, `HANDOFF`, `DELEGATE`, `GOTO`, `COMPLETE`, and others |
| Stop unless a condition is true | `CHECK` with `ON_FAIL` |
| Ask for values | `GATHER`. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather). |
| Call a tool | `CALL` with `WITH` and `AS`. `PARALLEL` for several read-only calls. |
| Handle the call outcome | `SUCCESS_WHEN`, `ON_SUCCESS`, `ON_FAILURE`, `ON_RESULT` |
| Filter, sort, or limit a list | `TRANSFORM` |
| Send text | `RESPOND` |
| Branch on the reply | `ON_INPUT` |
| Catch a change of topic | `DIGRESSIONS`. See [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions). |
| Move on | `THEN`: a step name, `COMPLETE`, or `ESCALATE` |

`GOAL` and `AVAILABLE_TOOLS` have no effect here (warnings `W200`, `W201`). A step-level `WHEN` also has no effect (warning `FLOW_STEP_WHEN_IGNORED`). Use `CHECK` or branch from the step before.

## Execution order inside a step

The order is fixed. The order of lines in your file does not change it.

| Order | What runs | Note |
| ----- | --------- | ---- |
| 1 | `CLEAR`, then `SET`, then `DO` | Only when the flow enters the step, not on each reply. |
| 2 | Escalation triggers and agent constraints | Either can redirect the conversation. |
| 3 | `CHECK` | Fails to `ON_FAIL`. |
| 4 | `DIGRESSIONS` | Tested against the reply. |
| 5 | `GATHER` | The step waits until required values are filled. |
| 6 | `RESPOND` with `ON_INPUT` (no `GATHER`) | Sends the text, waits, then branches on the reply. |
| 7 | `CALL` or `PARALLEL` | |
| 8 | `ON_RESULT` | A matched branch ends the step. |
| 9 | `TRANSFORM` | Can use the call result. |
| 10 | `ON_SUCCESS` or `ON_FAILURE`, else `RESPOND` and `THEN` | |

This order causes three common mistakes:

- **`CHECK` cannot test what the same step collects or calls.** It runs first, sees no value, and takes `ON_FAIL`. The compiler warns `FLOW_CHECK_READS_STEP_OUTPUT`.
- **`SET` cannot read the result of a `CALL` in the same step.** Use the result in `RESPOND`, a result branch, or a later step.
- **`RESPOND` on a `GATHER` step is also sent on entry,** with empty variables. Put the result text in the same step only if it has no `GATHER`.

A step waits for the user when `GATHER` misses a required value, or when it has `RESPOND` with `ON_INPUT`. Otherwise, `THEN` runs the next step in the same turn. A step with no next step stays active and repeats on each reply.

## Example: cancel an order

The agent collects an order number, looks it up, confirms, and cancels.

Before you run it, add `lookup_order` and `cancel_order` as project tools, such as HTTP tools. The `TOOLS` section declares only their inputs and outputs. `confirm: never` is safe here because the `confirm` step asks the user.

```abl
AGENT: Order_Cancel
GOAL: "Cancel an order after the customer confirms."

PERSONA: |
  Concise order assistant.

TOOLS:
  lookup_order(order_id: string) -> {status: string, total: number}
    description: "Looks up an order"
    confirm: never

  cancel_order(order_id: string) -> {cancel_id: string}
    description: "Cancels an order"
    confirm: never

FLOW:
  entry_point: collect_order

  steps:
    - collect_order
    - find_order
    - check_status
    - confirm
    - cancel
    - cannot_cancel
    - kept
    - give_up
    - failed

  collect_order:
    REASONING: false
    GATHER:
      - order_id: required
        prompt: "What is your order number? It has 6 digits."
        validate: "^[0-9]{6}$"
        retry_prompt: "Enter the 6 digits of your order number."
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    THEN: find_order

  find_order:
    REASONING: false
    CALL: lookup_order
      WITH:
        order_id: order_id
      AS: order
    SUCCESS_WHEN: IS_STRING(order.status)
    ON_SUCCESS:
      THEN: check_status
    ON_FAILURE:
      THEN: failed

  check_status:
    REASONING: false
    CHECK: order.status == "open"
    ON_FAIL: cannot_cancel
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Order {{order_id}} totals {{order.total}} dollars. Say yes to cancel it. Any other reply keeps it."
    ON_INPUT:
      - IF: input == "yes"
        THEN: cancel
      - ELSE:
        THEN: kept

  cancel:
    REASONING: false
    CALL: cancel_order
      WITH:
        order_id: order_id
      AS: cancellation
    SUCCESS_WHEN: IS_STRING(cancellation.cancel_id)
    ON_SUCCESS:
      RESPOND: "Cancelled. Your reference is {{cancellation.cancel_id}}."
      THEN: COMPLETE
    ON_FAILURE:
      THEN: failed

  cannot_cancel:
    REASONING: false
    RESPOND: "Order {{order_id}} is {{order.status}}, so I cannot cancel it."
    THEN: COMPLETE

  kept:
    REASONING: false
    RESPOND: "Your order stays active."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I could not read the order number. Please contact support."
    THEN: COMPLETE

  failed:
    REASONING: false
    RESPOND: "I could not complete the request. Please try again later."
    THEN: COMPLETE
```

`SUCCESS_WHEN` prevents a false success. A tool reply with no status or no reference goes to `failed`.

`input == "yes"` ignores case but not punctuation or extra words. `Yes` cancels. `Yes.` and `yes please` keep the order. Make the safe action the `ELSE` branch.

## Where a model is still called

In the example, the only model call reads the order number.

| Situation | Model call |
| --------- | ---------- |
| `GATHER` field with no `strategy` | Only when built-in recognizers do not find the value. A typed email address needs no call. |
| `GATHER` field with `strategy: pattern` | None for extraction. |
| `GATHER` field with `strategy: llm` | On each reply that the step reads. |
| `GATHER` field with `infer: true` | Can use a model. |
| Digressions and intent matching | Can use a classifier model, based on your pipeline settings. |
| Model-based guardrails | Yes. |
| `HANDOFF` or `DELEGATE` | The target agent can use a model. |

To reduce model calls, use typed fields such as `email` with `strategy: pattern`. See [Extract pattern-based values](/agent-platform/abl/how-to/extract-pattern-based-values).

On realtime (speech-to-speech) voice, a voice model speaks your text. For word-for-word delivery, see [Guard realtime delivery](/agent-platform/abl/how-to/configure-voice-speaking-style#guard-realtime-delivery).

## Variation: branch and filter without a model

`ON_RESULT` routes on a tool result or a session value. `TRANSFORM` filters a list. This agent needs a `list_orders` project tool.

```abl
AGENT: Order_List
GOAL: "List open orders."

TOOLS:
  list_orders(customer_id: string) -> {orders: object[]}
    description: "Lists orders"
    confirm: never

FLOW:
  entry_point: fetch

  steps:
    - fetch
    - filter
    - report
    - vip
    - failed

  fetch:
    REASONING: false
    SET:
      customer_id = "C-100"
      tier = "standard"
    CALL: list_orders
      WITH:
        customer_id: customer_id
      AS: result
    ON_FAILURE:
      THEN: failed
    ON_RESULT:
      - IF: tier == "vip"
        THEN: vip
      - ELSE:
        THEN: filter

  filter:
    REASONING: false
    SET:
      orders = result.orders
    TRANSFORM: orders AS o INTO open_orders
      FILTER: o.status == "open"
    THEN: report

  report:
    REASONING: false
    SET:
      open_count = LENGTH(open_orders)
    RESPOND: "You have {{open_count}} open orders."
    THEN: COMPLETE

  vip:
    REASONING: false
    RESPOND: "A specialist will help you."
    THEN: COMPLETE

  failed:
    REASONING: false
    RESPOND: "I could not get your orders. Please try again later."
    THEN: COMPLETE
```

The customer ID and tier are fixed to keep the example short. Use your own session values.

- Write `TRANSFORM: source AS item INTO target` on one line.
- Use a plain variable as the source. Copy a nested list with `SET` first.
- Count the list in a later step, because `SET` runs before `TRANSFORM`.
- You can add `SORT_BY` and `LIMIT`. The count of a limited list is not the total.

## Tool retries

By default, a failed `CALL` with a retryable error, such as an HTTP 500, runs once more before `ON_FAILURE`. Make tools that change data safe to repeat. To set your own policy, see [Step-level error handling](/agent-platform/abl/reference/flow#step-level-error-handling).

## Verification

1. Validate the project. Expect no errors.
2. Enter `123456` for an open order. Expect the total and the confirmation question.
3. Reply `yes`. Expect one `cancel_order` call and the reference.
4. Repeat and reply `no`. Expect no `cancel_order` call.
5. Enter `12` three times. Expect the `give_up` text.
6. Test a shipped order. Expect the cannot-cancel text.
7. Make `lookup_order` fail. Expect the failure text.
8. Return no `cancel_id` from `cancel_order`. Expect the failure text.
9. In the trace, check the tool calls and the step order.

## Production readiness checklist

- Each step declares `REASONING: true` or `false`.
- Each step has a next step, or ends on purpose.
- Each `CALL` has a failure path.
- A tool reply without the needed data counts as a failure.
- Each collection step has `MAX_ATTEMPTS` and `ON_EXHAUSTED`.
- Irreversible actions need an exact confirmation.
- Tools that change data are safe to repeat.
- Tests cover success, refusal, bad input, and tool failure.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| `E200` | A step has no `REASONING`. | Add `true` or `false`. |
| `Flow step not found`, or an entry point error | A step name has a hyphen. | Use letters, digits, and `_`. |
| A reasoning step runs as scripted | The value is not a plain `true`. | Remove quotes and comments. |
| The step takes `ON_FAIL` before it asks | `CHECK` reads a value the step collects. | Move `CHECK` to the next step. |
| Reply text has blank values on entry | `RESPOND` is on a `GATHER` step. | Move it to the next step. |
| Text shows `{{...}}` from a saved value | `SET` read a `CALL` result in the same step. | Set it in a later step. |
| `TRANSFORM` produces nothing, or `E203` | The source is a nested path, or the parts are on separate lines. | Use the one-line form with a plain variable. |
| The same reply repeats | The step has no `THEN`. | Add `THEN`. |
| A tool runs twice | Default retry. | Make the tool safe to repeat. |

---

{{related}}

- [Choose a reasoning agent or FLOW](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Combine reasoning steps with FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions)
