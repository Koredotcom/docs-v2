---
title: How to handle digressions and resume the original flow
sidebarTitle: Resume after a digression
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

End a digression with `- RESUME` on a step that collects with `GATHER`. On an `ON_INPUT` step with `ELSE`, leave `RESUME` out and repeat the question in the digression reply.

For digression syntax, detection, and compiler rules, see [Handle digressions without losing the current flow](/agent-platform/abl/how-to/handle-flow-digressions).

## What resume does

`RESUME` does not continue from a saved line. The current step runs again in the same turn, with an empty input. The customer's message is used up by the digression.

| Kept | Changed only by your actions |
| ---- | ---------------------------- |
| The current step. | Variables that you `SET` in the digression. |
| Filled `GATHER` fields. | Fields that you `CLEAR` in the digression. |
| Session variables. | The step, if you use `GOTO`. |

What runs again depends on how the step waits:

| Step waits with | After `RESUME` | Counts toward `MAX_ATTEMPTS` |
| --------------- | -------------- | ---------------------------- |
| `GATHER` | The runtime asks for the missing fields with their `prompt` text. The step `RESPOND` is not sent. | No. |
| `ON_INPUT` with `ELSE` | The branches test the empty input. `ELSE` runs its `RESPOND` and `THEN`. If `THEN` names another step, the flow moves there. | Yes, if `THEN` names the same step. |
| `ON_INPUT` without `ELSE` | The step `RESPOND` is sent again. | No. |

If `ELSE` returns to the same step, a side question gets your "please try again" text. Enough side questions use up the attempts.

On an `ON_INPUT` step, a message such as "yes, what is the fee" runs only the digression. The customer must answer again.

## Choose the ending

| You want | End the digression with |
| -------- | ----------------------- |
| Answer, then ask the `GATHER` question again. | `- RESUME` |
| Answer at an `ON_INPUT` step. | `- RESPOND` with the answer and the question. No `RESUME`. |
| Let the customer change an earlier answer. | `- CLEAR`, then `- GOTO` to the step that collects it. |
| Leave the flow for a person or another agent. | `- HANDOFF`. See [Escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human). |

A digression without `RESUME` or `GOTO` sends its reply and keeps the step current. The customer's next message goes to that step.

## Example

A delivery agent collects an order number and a day, then asks for confirmation. The customer can ask about the fee at both steps, and can correct the order number at confirmation.

`get_delivery_fee` is a tool that you provide. Add a tool with this name in **Project Tools** and connect it to your pricing service. It returns `fee_text`.

`agents/delivery-change.agent.abl`

```yaml expandable=true
AGENT: Delivery_Change
GOAL: "Move a delivery to a new day."

TOOLS:
  get_delivery_fee() -> {fee_text: string}
    description: "Return the current delivery change fee as a sentence"
    effect: read_only

FLOW:
  entry_point: collect
  steps:
    - collect
    - confirm
    - finish
    - stopped

  collect:
    REASONING: false
    GATHER:
      - order_id: required
        prompt: "What is your order number?"
      - new_day: required
        type: enum
        options: [monday, friday]
        prompt: "Which day do you want, Monday or Friday?"
    DIGRESSIONS:
      - INTENT: fee_while_collecting
        KEYWORDS: [fee]
        DO:
          - CALL: get_delivery_fee()
          - RESPOND: "{{fee_text}}"
          - RESUME
    THEN: confirm

  confirm:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: stopped
    RESPOND: "Move order {{order_id}} to {{new_day}}? Reply yes or no."
    ON_INPUT:
      - IF: input matches "^yes[.!]*$"
        THEN: finish
      - IF: input matches "^no[.!]*$"
        THEN: stopped
      - ELSE:
        RESPOND: "Please reply yes or no."
        THEN: confirm
    DIGRESSIONS:
      - INTENT: fee_while_confirming
        KEYWORDS: [fee]
        DO:
          - CALL: get_delivery_fee()
          - RESPOND: "{{fee_text}} Move order {{order_id}} to {{new_day}}? Reply yes or no."
      - INTENT: change_order
        KEYWORDS: [wrong order]
        DO:
          - CLEAR: [order_id]
          - GOTO: collect

  finish:
    REASONING: false
    RESPOND: "I noted {{new_day}} for order {{order_id}}."
    THEN: COMPLETE

  stopped:
    REASONING: false
    RESPOND: "I did not change your delivery."
    THEN: COMPLETE
```

The compiler reports the warning `SCRIPTED_ON_INPUT_FIRST_MATCH` for `confirm`. The two patterns cannot match the same message, so no change is needed. See [Branch on user input with ON_INPUT](/agent-platform/abl/how-to/branch-with-on-input).

This agent uses step digressions, not `global_digressions`, because each step needs a different ending. The two fee digressions need different `INTENT` names.

### Sample conversation

`order_id` and `new_day` come from the customer. `fee_text` comes from the tool. Here it is "Delivery changes are free."

| Customer says | Agent replies | State |
| ------------- | ------------- | ----- |
| (start) | What is your order number? Which day do you want, Monday or Friday? | Step `collect`. |
| A100 | Which day do you want, Monday or Friday? | `order_id` filled. |
| What is the fee? | Delivery changes are free. Which day do you want, Monday or Friday? | `order_id` kept. |
| Friday | Move order A100 to friday? Reply yes or no. | Step `confirm`. |
| What is the fee? | Delivery changes are free. Move order A100 to friday? Reply yes or no. | No attempt used. |
| Wrong order | What is your order number? | `order_id` cleared, `new_day` kept. |
| A200 | Move order A200 to friday? Reply yes or no. | Step `confirm`. |
| Yes | I noted friday for order A200. | Conversation ends. |

## What runs again after GOTO

`GOTO` enters the target step. It is not a resume.

- Filled fields are not asked again. Use `CLEAR` to ask one again.
- A step with no missing fields is passed through. Its `CALL` and `RESPOND` run again on the way.
- A step `RESPOND` on a `GATHER` step is also sent again when the `GATHER` fills.

So protect actions that must run once, such as a payment or a booking. Do not put them on a step that a `GOTO` can walk through again. Put that `CALL` after the final confirmation.

A `RESPOND` before a `GOTO` can be missing from the final reply. In tests, the runtime streamed it but did not add it to the final reply when the target only asked a question. Put text that the customer must see in the target step's prompt.

To go to another step, use `GOTO`. To stay on the current step, use `RESUME` or no ending.

When one message both answers the question and triggers a `GOTO`, the jump is queued until the flow ends. See [What happens to a queued digression](/agent-platform/abl/how-to/handle-flow-digressions#what-happens-to-a-queued-digression).

## Verification

1. Run the validator. Expect one `SCRIPTED_ON_INPUT_FIRST_MATCH` warning.
2. Follow the [sample conversation](#sample-conversation). Compare each reply.
3. At `confirm`, ask for the fee four times. Expect the flow to stay on `confirm`.
4. Start again. At `confirm`, send three replies that are not yes or no. Expect "I did not change your delivery."
5. In the trace, open the `digression` events. Check `stepName`, `intent`, and `detectionMode`. Attempt limits show as `flow_step_attempts_exhausted`.

## Production checklist

- Test each digression at each step where it can fire.
- On `ON_INPUT` steps, no digression ends with `RESUME` if the step has `ELSE`.
- Global digressions with `RESUME` also fire on `ON_INPUT` steps. Check those steps.
- Every step that a `GOTO` can pass through is safe to run twice.
- Tools that a digression calls are `read_only`.
- Test a tool failure. In tests, the tool value was empty and the customer got only the question, with no error text.
- Test with your production intent classifier settings, not only with `KEYWORDS`.

## Common mistakes

| Mistake | Result | Fix |
| ------- | ------ | --- |
| `RESUME` on an `ON_INPUT` step with `ELSE`. | The customer sees the `ELSE` text and loses an attempt. | Remove `RESUME`. Repeat the question in the reply. |
| An `ON_INPUT` condition that is true for empty input, such as `input != "yes"`. | `RESUME` takes that branch. | Test positive matches. |
| `GOTO` to the current step to ask again. | The digression reply can be lost. | Use `RESUME`. |
| `GOTO` without `CLEAR` to correct an answer. | The old value stays and is not asked. | `CLEAR` the field first. |
| A step `RESPOND` that holds the question on a `GATHER` step. | `RESUME` does not send it. | Put the question in the field `prompt`. |

## Troubleshooting

| Symptom | Check |
| ------- | ----- |
| "Please try again" text after a side question. | The step has `ON_INPUT`, and the digression ends with `RESUME`. |
| The flow reaches `ON_EXHAUSTED` too soon. | `flow_step_attempts_exhausted` in the trace, and `RESUME` on `ON_INPUT` steps. |
| A tool runs twice. | A `GOTO` passed through the step that calls it. |
| A field is not asked again. | No `CLEAR` for that field. |
| The digression reply is missing. | An `ELSE` with no `RESPOND` after `RESUME`, or a `GOTO` to a step that only asks a question. |
| The digression does not fire. | See [troubleshooting for digressions](/agent-platform/abl/how-to/handle-flow-digressions#troubleshooting). |

---

{{related}}

- [Handle digressions without losing the current flow](/agent-platform/abl/how-to/handle-flow-digressions)
- [Branch on user input with ON_INPUT](/agent-platform/abl/how-to/branch-with-on-input)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Define step order and entry points in a flow](/agent-platform/abl/how-to/define-flow-steps-and-entry)
