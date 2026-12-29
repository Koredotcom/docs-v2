---
title: How to branch on user input with ON_INPUT
sidebarTitle: Branch with ON_INPUT
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Ask a question with `RESPOND`, then list your answers under `ON_INPUT`. The first true `IF` wins. End the list with `ELSE`, and set `MAX_ATTEMPTS` so the customer cannot loop forever.

## Concept

A step with `RESPOND` and `ON_INPUT` sends the text and waits. Your conditions, not a model, choose the next step.

| Rule | Detail |
| ---- | ------ |
| Order | Branches run top to bottom. Only the first match runs. |
| `ELSE` | Matches any reply. Put it last. |
| Exit | Every branch needs `THEN`: a step name or `COMPLETE`. |
| `input` | The customer's reply. Conditions read it trimmed and in lowercase. |

Write the text in your conditions in lowercase. `input == "Yes"` never matches.

To branch on a tool result, use [`ON_RESULT`](/agent-platform/abl/reference/flow#on_result).

## Minimal working example

This agent asks for a delivery day and confirms it. It handles "yes", "no", "cancel", and anything else. It needs no tools, and it does not save the day. The `GATHER` step needs a model in your project to read the day.

`agents/delivery-change.agent.abl`

```yaml expandable=true
AGENT: Delivery_Change
GOAL: "Change a delivery day after the customer confirms."

FLOW:
  entry_point: ask_day
  steps:
    - ask_day
    - confirm
    - finish
    - stopped
    - give_up

  ask_day:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    GATHER:
      - delivery_day: required
        type: enum
        options: [monday, friday]
        prompt: "Which day should we deliver, Monday or Friday?"
    THEN: confirm

  confirm:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    RESPOND: "Deliver on {{delivery_day}}? Reply yes, no, or cancel."
    ON_INPUT:
      - IF: input matches "^(cancel|stop|quit)( it| that)?[.!]*$"
        THEN: stopped
      - IF: input matches "^(yes|yeah|yep)(,? please)?[.!]*$"
        THEN: finish
      - IF: input matches "^(no|nope)(,? thanks|,? thank you)?[.!]*$"
        CLEAR: [delivery_day]
        THEN: ask_day
      - ELSE:
        RESPOND: "Please reply yes, no, or cancel."
        THEN: confirm

  finish:
    REASONING: false
    RESPOND: "I noted {{delivery_day}}."
    THEN: COMPLETE

  stopped:
    REASONING: false
    RESPOND: "OK. I did not change your delivery."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I could not confirm a day, so I did not change your delivery."
    THEN: COMPLETE
```

The compiler warns `SCRIPTED_ON_INPUT_FIRST_MATCH` on `confirm`. These patterns do not overlap, so you can ignore it. If you published this agent before, the warning also explains a change: earlier versions queued other matching branches.

| Reply at `confirm` | Result |
| ------------------ | ------ |
| "yes", "Yes.", "Yeah!", "yes, please" | `finish` |
| "no", "no thanks", "No, thank you." | Clears the day and asks again. |
| "cancel", "Stop.", "cancel it" | `stopped` |
| "maybe", "yes but change it" | Sends the help text and asks again. The third such reply goes to `give_up`. |

`ask_day` has no cancel branch. In a mock-model test, "cancel" was rejected as a day, and the third rejection went to `give_up`. Test this with your model. To let customers leave from any step, see [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions).

## Write conditions

| You want | Condition | Watch out |
| -------- | --------- | --------- |
| One exact reply | `input == "yes"` | Misses "yes." and "yes please". |
| Any other reply | `input != "no"` | "No." also passes. |
| A short list | `input IN ["yes", "y"]` | Exact values only. |
| A word anywhere | `input contains "no"` | Also matches "know", "nope", and "not yes". |
| A prefix | `input.startsWith("no")` | Also matches "nope". |
| A pattern | `input matches "^no( thanks)?[.!]*$"` | Keep `^` and `$` to match the whole reply. |
| A whole word | `input matches "\bcancel\b"` | Also matches "don't cancel". |
| A stored value too | `color == "Red" AND input == "yes"` | Stored values keep their case. |

- Join conditions with `AND` and `OR`. Use parentheses to group them.
- `starts_with` is not an operator. The compiler warns, and the branch does not match.

## Order your branches

1. Put exits, such as cancel, first.
2. Put narrow conditions before broad ones. A `contains "no"` branch above a cancel branch takes "cancel now".
3. Put `ELSE` last. `ELSE` above an `IF` is a compile error (`UNREACHABLE_BRANCH_ORDER`).

A matching [digression](/agent-platform/abl/how-to/handle-flow-digressions) runs before `ON_INPUT`.

<Warning>If a digression ends with `RESUME`, the branches then run on an empty `input`. `ELSE` runs and uses one attempt. A condition such as `input != "no"` also matches. To only answer and wait, omit `RESUME`.</Warning>

## Typed and spoken replies

Chat and voice use the same conditions. Conditions ignore letter case and outer spaces, but not punctuation or extra words. A voice transcript can add a period or a comma.

| Reply | `== "yes"` | `matches "^yes(,? please)?[.!]*$"` |
| ----- | ---------- | ---------------------------------- |
| "Yes" | Matches. | Matches. |
| "Yes." | No match. | Matches. |
| "Yes, please." | No match. | Matches. |

List the forms you accept, and name them in the question. Test with real transcripts from your voice channel.

## Handle replies that match nothing

| The step has | What happens |
| ------------ | ------------ |
| `ELSE` | The `ELSE` branch runs. |
| `RESPOND`, no `ELSE` | The question repeats. The step `THEN` and `MAX_ATTEMPTS` do not apply. |

<Warning>Without `ELSE`, "cancel" or "stop" can repeat the question forever. A limit needs both an `ELSE` that returns to the step and `MAX_ATTEMPTS` with `ON_EXHAUSTED`.</Warning>

- In the example, `MAX_ATTEMPTS: 3` allows three unmatched replies. The third sends the `ELSE` text, then runs `give_up`.
- The count clears when another branch leaves the step.
- The limit does not cap the "no" loop through `ask_day`. The customer can change the day many times.

## Add actions to a branch

A branch can use these properties. They run in this order.

| Order | Property | Use |
| ----- | -------- | --- |
| 1 | `CLEAR` | Remove stored values. |
| 2 | `SET` | Store values. |
| 3 | `LOG` | Write a log entry. |
| 4 | `CALL` | Call a tool. |
| 5 | `RESPOND` or `MESSAGE_KEY` | Send text. |
| 6 | `THEN` | Move to the next step. |

Other properties, such as `HANDOFF`, are ignored with warning `W206`. Do that work in the step that `THEN` names.

<Warning>Do not `CALL` a tool in a branch if the result matters. A failed tool does not stop the branch. It still sends its text and runs `THEN`. Route to a step that has `CALL` and `ON_FAIL`. See [Add a real action](/agent-platform/abl/how-to/create-deterministic-flow#add-a-real-action).</Warning>

## Extract a value from the reply

Capture part of the reply with `matches`, then store it with `match[1]`.

`agents/box-order.agent.abl`

```yaml expandable=true
AGENT: Box_Order
GOAL: "Take a box count."

FLOW:
  entry_point: ask_count
  steps:
    - ask_count
    - finish
    - stopped
    - give_up

  ask_count:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    RESPOND: "How many boxes?"
    ON_INPUT:
      - IF: input matches "^(cancel|stop)[.!]*$"
        THEN: stopped
      - IF: input matches "^(\d+)( boxes| box)?[.!]*$"
        SET:
          box_count = match[1]
        THEN: finish
      - ELSE:
        RESPOND: "Please send a number, such as 3."
        THEN: ask_count

  finish:
    REASONING: false
    RESPOND: "You want {{box_count}} boxes."
    THEN: COMPLETE

  stopped:
    REASONING: false
    RESPOND: "OK. I did not take an order."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I could not read a number. Please call us."
    THEN: COMPLETE
```

"3 boxes." stores `3`. "three" goes to `ELSE`. "cancel" stops.

The compiler warns `SCRIPTED_ON_INPUT_FIRST_MATCH`, and that `match` has no producer. You can ignore both: the patterns do not overlap, and `matches` provides `match`.

| In a branch | You get |
| ----------- | ------- |
| `SET: v = input` | The reply with its original case. |
| `match[1]` | The captured text in lowercase. |
| A quoted value, such as `v = "called"` | The text, unless a variable has that name. Then you get the variable's value. |

For names, dates, and free-form values, use `GATHER` in its own step. Then branch in the next step. See [Collect inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather).

## Ask before you branch

Give each `ON_INPUT` step its own `RESPOND`. A step that has `ON_INPUT` but no `RESPOND`, reached after the last reply was used, does not read that reply. The turn ends with no answer. The compiler warns `FLOW_ON_INPUT_GATE_AFTER_CONSUMED_INPUT`.

Do not put `GATHER` and `ON_INPUT` in one step. The compiler warns `FLOW_ON_INPUT_GATHER_ORDER_AMBIGUITY`.

## Verification

1. Validate `Delivery_Change`. Expect no errors and the `SCRIPTED_ON_INPUT_FIRST_MATCH` warning.
2. Send "friday", then "Yes.". Expect "I noted friday."
3. In new sessions, answer the confirmation with "no thanks", "cancel", and "stop".
4. Answer "maybe" three times. Expect the `give_up` text.
5. Repeat on each channel you deploy to.

In the trace, `dsl_on_input` events show each condition, whether it matched, and the target step.

## Production readiness checklist

- Every `ON_INPUT` has a cancel branch.
- Every `ON_INPUT` ends with `ELSE`.
- Every retry loop has `MAX_ATTEMPTS` and `ON_EXHAUSTED`.
- Irreversible actions need a whole-reply match, not `contains`.
- Tool calls run in their own steps with `ON_FAIL`.
- You tested typed and spoken forms.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The question repeats | No branch matched. | Add `ELSE`. Check the trace. |
| "yes" works, "Yes." does not | `==` matches the whole reply. | Use `matches`. |
| A branch never matches | Uppercase text in the condition. | Write it in lowercase. |
| The wrong branch runs | A broad condition is higher up. | Reorder, or anchor with `^` and `$`. |
| Error `E204` | A branch has no `THEN`. | Add `THEN`. Fix it before you publish: the branch is dropped. |
| No reply after a step change | The `ON_INPUT` step has no `RESPOND`. | Ask a question in that step. |

---

{{related}}

- [Create a deterministic conversation with FLOW](/agent-platform/abl/how-to/create-deterministic-flow)
- [Define step order and entry points](/agent-platform/abl/how-to/define-flow-steps-and-entry)
- [Use REASONING false for predictable steps](/agent-platform/abl/how-to/use-deterministic-flow-steps)
- [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions)
- [`ON_INPUT` reference](/agent-platform/abl/reference/flow#on_input)
