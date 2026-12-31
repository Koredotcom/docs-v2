---
title: How to branch on tool results with ON_RESULT
sidebarTitle: Branch on tool results
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Add `ON_RESULT` to a `FLOW` step to pick the next step from a tool result. Name the result with `AS`, write one `IF` for each case, and end with `ELSE`. The first true branch wins.

```yaml
CALL: get_order
  WITH:
    order_id: order_id
  AS: order
ON_RESULT:
  - IF: order.status == "shipped"
    THEN: in_transit
  - ELSE:
    THEN: review
```

To branch on the customer's reply, use `ON_INPUT`. To split only success from failure, use `ON_SUCCESS` and `ON_FAILURE`.

## Branch rules

| Rule | Detail |
| ---- | ------ |
| Result name | `AS: order` gives `order.status`. Without `AS`, write the field name alone: `status`. Use `AS`, so a result field cannot be mistaken for a session variable. |
| Order | Branches run top to bottom. Only the first true one runs. |
| `THEN` | Required in every branch: a step name, `COMPLETE`, or `ESCALATE`. A missing `THEN` is error `E204`. |
| `ELSE` | Matches all other results. Put it last. A branch after it is error `UNREACHABLE_BRANCH_ORDER`. |
| Branch actions | `RESPOND` (with voice and rich content), `SET`, `CLEAR`, `LOG`, and `CALL`. Other actions, such as `HANDOFF`, are ignored (warning `W206`). Write `CALL` arguments inline, such as `CALL: log_order(order_id)`. `WITH` or `AS` in a branch is error `E203`. |
| After a match | The step's own `RESPOND`, `THEN`, `ON_SUCCESS`, `ON_FAILURE`, and `TRANSFORM` do not run. |

For operators and functions, see [Expressions and functions](/agent-platform/abl/reference/expressions-and-functions).

## Example: route a refund request

The agent looks up an order. It says if a small refund qualifies, explains a shipment, or sends the customer to support. It does not issue the refund.

Before you run it, add `get_order` as a project tool, such as an HTTP tool. It takes `order_id` and returns `found` (boolean), `status` (text), and `total` (number).

```yaml expandable=true
AGENT: Refund_Check
GOAL: "Tell the customer what happens to a refund request."

PERSONA: |
  Concise refund assistant.

TOOLS:
  get_order(order_id: string) -> {found: boolean, status: string, total: number}
    description: "Looks up an order"
    confirm: never

FLOW:
  entry_point: collect_order

  steps:
    - collect_order
    - find_order
    - auto_refund
    - review
    - in_transit
    - not_found
    - failed

  collect_order:
    REASONING: false
    GATHER:
      - order_id: required
        prompt: "What is your order number? It has 6 digits."
        validate: "^[0-9]{6}$"
        retry_prompt: "Enter the 6 digits of your order number."
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: failed
    THEN: find_order

  find_order:
    REASONING: false
    CALL: get_order
      WITH:
        order_id: order_id
      AS: order
    ON_RESULT:
      - IF: order.found == false
        THEN: not_found
      - IF: order.status == "shipped"
        THEN: in_transit
      - IF: order.status == "delivered" AND IS_NUMBER(order.total) AND order.total >= 0 AND order.total <= 100
        SET:
          refund_amount = order.total
        THEN: auto_refund
      - ELSE:
        THEN: review
    ON_FAILURE:
      THEN: failed

  auto_refund:
    REASONING: false
    RESPOND: "Your order qualifies for a refund of {{refund_amount}} dollars."
    THEN: COMPLETE

  review:
    REASONING: false
    RESPOND: "I cannot approve this automatically. Please contact support."
    THEN: COMPLETE

  in_transit:
    REASONING: false
    RESPOND: "Your order is still on the way. Ask again after it arrives."
    THEN: COMPLETE

  not_found:
    REASONING: false
    RESPOND: "I cannot find order {{order_id}}."
    THEN: COMPLETE

  failed:
    REASONING: false
    RESPOND: "I cannot check your order now. Please contact support."
    THEN: COMPLETE
```

Why the branches are in this order:

1. `found == false` goes first. The other fields mean nothing without an order.
2. Exact cases follow.
3. `ELSE` is the safe path. A large, unknown, or incomplete result does not qualify.

Keep `IS_NUMBER` on amounts. Without it, `true`, `false`, or `[]` passes `order.total <= 100`.

The `review` step only sends a message. To hand off to a person, see [Escalate to a human](/agent-platform/abl/how-to/escalate-to-human).

The validator warns `STANDARD_EXPRESSION_SEMANTICS_CHANGED` for the `total` comparisons. This is expected for a new agent. A missing total makes the comparison false.

## When nothing matches

Without `ELSE`, a result can match no branch. The step then continues as if `ON_RESULT` were not there:

| The step has | What happens |
| ------------ | ------------ |
| `ON_SUCCESS` or `ON_FAILURE` for the call outcome | That block runs. |
| `THEN`, but no block for this outcome, such as `ON_SUCCESS` only after a failed call | The flow follows `THEN`. |
| Only `ON_FAILURE`, and the call succeeds | The agent sends no reply and stays on the step. The next message calls the tool again. |
| Only `THEN` | The flow moves on, **even after a failed call**. |
| Neither | The agent sends no reply and stays on the step. The next message calls the tool again. |

The compiler does not warn about a missing `ELSE`. Add one to every `ON_RESULT`.

## When the call fails

Add `ON_FAILURE` to any step with `CALL` and `ON_RESULT`. Do not use `ON_FAIL`, which belongs to `CHECK`. It does not protect `ELSE` when written on one line, before `CALL`, or with `GOTO` or `CLEAR`.

| Result | Without `ON_FAILURE` | With `ON_FAILURE` |
| ------ | -------------------- | ----------------- |
| The call fails: exception, timeout, `is_error: true`, or a non-empty `error` field | Any branch can match, including `ELSE`. | `IF` branches run first. `ELSE` is skipped. If no `IF` matches, `ON_FAILURE` runs. |
| The tool returns `success: false` with no error | Any branch can match. | Any branch can match. `ELSE` **takes it**, not `ON_FAILURE`. |

Cautions:

- A negative test such as `order.status != "open"` is true after a failed call. Use `==` tests.
- A failed response that also has data, such as `error` plus `status`, can match an `IF`.
- If your tool reports refusal with `success: false`, add `IF: order.success == false` as the first branch.

`SUCCESS_WHEN` does not change which `ON_RESULT` branch matches.

## Missing, null, and wrong-type values

A condition on a bad value does not stop the flow. It is true or false, as follows.

| Condition | Field is missing | Field is `null` |
| --------- | ---------------- | --------------- |
| `r.x == "a"` | False | False |
| `r.x != "a"` | **True** | **True** |
| `r.x == null` | True | True |
| `r.x != null` | False | False |
| `r.x < 100`, `>`, `<=`, `>=` | False | False |
| `r.x IS SET` | False | **True** |

To test that a value is there, use `r.x != null`. `IS SET` accepts a `null` field in a path such as `r.x`. `LENGTH(r.items) == 0` is true when `items` is missing, so test `r.items != null` first if that matters.

| The tool returns | Condition | Result |
| ---------------- | --------- | ------ |
| `"40"` (text) | `r.total <= 100` | True. Ordered comparisons read numeric text as a number. |
| `"40"` (text) | `r.total == 40` | False |
| `"40"` (text) | `IS_NUMBER(r.total)` | False |
| `"$40"` or `"abc"` | `r.total <= 100` | False |
| `true`, `false`, or `[]` | `r.total <= 100` | **True**. Add `IS_NUMBER(r.total)`. |
| `"true"` or `"false"` (text) | `r.ok == true` or `== false` | False |
| `"Delivered"` | `r.status == "delivered"` | False. Text is case-sensitive. |

<Warning>An agent published before Artemis 1.11.0 reads a missing number as `0` in `<`, `<=`, `>`, and `>=`. There, a missing `total` passes `total <= 100`. Publish the agent again, or test `order.total != null` in the same condition.</Warning>

## Use ON_RESULT without CALL

A step with no `CALL` can use `ON_RESULT` as a decision point on session values. Here the amount comes from the customer.

```yaml expandable=true
AGENT: Expense_Gate
GOAL: "Route an expense by its amount."

FLOW:
  entry_point: collect_amount

  steps:
    - collect_amount
    - route_amount
    - approval
    - auto_approve

  collect_amount:
    REASONING: false
    GATHER:
      - amount: required
        type: number
        prompt: "What is the amount?"
    THEN: route_amount

  route_amount:
    REASONING: false
    ON_RESULT:
      - IF: amount > 500
        THEN: approval
      - ELSE:
        THEN: auto_approve

  approval:
    REASONING: false
    RESPOND: "A manager must approve {{amount}}."
    THEN: COMPLETE

  auto_approve:
    REASONING: false
    RESPOND: "{{amount}} is approved."
    THEN: COMPLETE
```

- `ON_RESULT` on a `GATHER` step runs after the values are collected.
- To read the customer's message, use `turn_input` and lowercase text: `turn_input contains "urgent"`. `input` is empty when the step is reached by `THEN`.
- Always add `ELSE`. A decision step with no match and no `THEN` sends no reply and waits.

## Verification

1. Validate the project. Expect no errors.
2. Return a delivered order with `total: 40`. Expect the refund to qualify.
3. Return `total: 400`, `true`, and no `total`. Expect the contact-support message each time.
4. Return `status: "shipped"`. Expect the shipment message.
5. Return `found: false`. Expect the cannot-find message.
6. Make `get_order` fail. Expect the failure message. A retryable error can call the tool twice.
7. In the trace, open the `dsl_on_input` event. Despite its name, it lists each `ON_RESULT` condition and whether it matched.

## Production readiness checklist

- Every `ON_RESULT` ends with `ELSE`, and `ELSE` is the safe path.
- Every `CALL` step has `ON_FAILURE`.
- No branch that approves or changes data uses `!=`.
- Every amount test starts with `IS_NUMBER`.
- Tools return numbers and booleans as numbers and booleans, not text.
- Tests cover each branch, a missing field, a `null` field, and a failed call.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| `ELSE` runs for a good result | Wrong case, a text value, or a wrong field path. | Compare the tool response with the condition. |
| `ON_FAILURE` never runs | `ELSE` took a `success: false` result, or you wrote `ON_FAIL`. | Add an explicit branch, or use `ON_FAILURE`. |
| The flow moves on after a failed call | No branch matched, and the step has `THEN` but no `ON_FAILURE`. | Add `ON_FAILURE`. |
| The agent sends no reply | No branch matched, and the step has no `THEN`. | Add `ELSE`. |
| `input` condition never matches | `input` is empty on a `CALL` step (warning `FLOW_ON_RESULT_CONSUMED_INPUT_REFERENCE`). | Use `turn_input`. |
| Trace warning `condition_limit_reached` | A condition can have read a missing or mistyped value. | Check the tool response. |

---

{{related}}

- [Create a deterministic conversation with FLOW](/agent-platform/abl/how-to/create-deterministic-flow)
- [Define step order and entry points in a flow](/agent-platform/abl/how-to/define-flow-steps-and-entry)
- [Use REASONING false for predictable steps](/agent-platform/abl/how-to/use-deterministic-flow-steps)
- [Use REASONING true for flexible reasoning zones](/agent-platform/abl/how-to/use-reasoning-zones-in-flow)
