---
title: How to create a deterministic conversation with FLOW
sidebarTitle: Create a deterministic flow
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Add a `FLOW:` block to the agent, set `REASONING: false` on every step, and give every step a way out. The agent then asks your questions, sends your text, and follows your routes.

## Concept

A flow is a set of named steps. Each step does its work, then names the next step.

| Part | What it does |
| ---- | ------------ |
| `entry_point` | Names the first step. |
| `steps` | Lists the step names. |
| `REASONING: false` | Runs the step as written. |
| `GATHER` | Asks for values and waits for the customer. |
| `RESPOND` | Sends your text. |
| `ON_INPUT` | Picks the next step from the customer's reply. |
| `THEN` | Names the next step. `COMPLETE` ends the conversation. |

The flow does not follow the order of the `steps` list. It follows `THEN` and branch targets.

### What stays fixed and what uses a model

| Fixed by your flow | Uses a model |
| ------------------ | ------------ |
| Step order and routes. | Reading `GATHER` values, such as a name, from the customer's message. |
| `RESPOND` and prompt text. | |
| `ON_INPUT` conditions such as `input == "yes"`. | |

A flow that collects values with `GATHER` needs a model, even when every step is `REASONING: false`.

### When to use FLOW

| Situation | Use |
| --------- | --- |
| Required questions, fixed wording, or a process you must audit. | `FLOW` with `REASONING: false`. |
| A fixed process with one step that needs judgment. | [Combine reasoning and FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps). |
| Open questions with no required path. | A reasoning agent. See [Reasoning or FLOW](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow). |

## Minimal working example

This agent takes a callback request. It needs no tools. It collects the request but does not save or send it.

`agents/callback-request.agent.abl`

```abl expandable=true
AGENT: Callback_Request
GOAL: "Take a callback request in a fixed order"

FLOW:
  entry_point: greet
  steps:
    - greet
    - collect_details
    - confirm
    - finish
    - give_up

  greet:
    REASONING: false
    RESPOND: "Hello. I can take a callback request."
    THEN: collect_details

  collect_details:
    REASONING: false
    GATHER:
      - caller_name: required
        prompt: "What is your name?"
      - call_window: required
        type: enum
        options: [morning, afternoon]
        prompt: "Should we call in the morning or the afternoon?"
    THEN: confirm

  confirm:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    RESPOND: "{{caller_name}}, you want a call in the {{call_window}}. Is that right? Reply yes or no."
    ON_INPUT:
      - IF: input == "yes"
        THEN: finish
      - IF: input == "no"
        CLEAR: [caller_name, call_window]
        THEN: collect_details
      - ELSE:
        RESPOND: "Please reply yes or no."
        THEN: confirm

  finish:
    REASONING: false
    RESPOND: "Thanks, {{caller_name}}. I noted your request."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I did not get a yes or no, so I did not take your request."
    THEN: COMPLETE
```

The compiler warns `SCRIPTED_ON_INPUT_FIRST_MATCH` on `confirm`. You can ignore it here: one reply cannot equal both `yes` and `no`.

## How it works

| Turn | Customer says | Agent does |
| ---- | ------------- | ---------- |
| Start | Nothing. | Sends the greeting, then asks both questions. |
| 1 | "Sam" | Stores `caller_name`. Asks for the time. |
| 2 | "morning" | Stores `call_window`. Asks to confirm. |
| 3 | "yes" | Sends the thank-you and ends. |

- A step with no `GATHER` or `ON_INPUT` runs and moves on in the same turn.
- A customer can give both values in one message. The step then moves straight to `confirm`.
- "no" clears both values, so the step asks again. Without `CLEAR`, the filled step passes straight through.
- A value outside `options`, such as "evening", is rejected.
- Any other reply at `confirm`, such as "cancel", counts as an attempt. The third one goes to `give_up`.
- `collect_details` has no limit. To add one, see [Limit attempts](/agent-platform/abl/how-to/collect-with-flow-gather#limit-attempts). A reply that fills only one field also counts.
- An off-topic question gets the same prompt again. To answer it, see [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions).
- `input == "yes"` ignores letter case. It does not match "yes." or "yes please". Voice transcripts can include punctuation, so test on your channel.

## Add a real action

To book the callback, call a tool after the customer confirms. First create a tool named `book_callback` in your project, for example an HTTP tool that calls your booking system. It takes `caller_name` and `call_window` and returns `booked` and `reference`.

Make these changes to the minimal example:

1. Add the `TOOLS` block above `FLOW`.
2. In `steps`, replace `finish` with `book`, `booked`, and `not_booked`.
3. In `confirm`, change `THEN: finish` to `THEN: book`.
4. Replace the `finish` step with the three new steps.
5. Change "take a callback request" in the greeting to "book a callback".

This is a section snippet.

```abl expandable=true
TOOLS:
  book_callback(caller_name: string, call_window: string) -> {booked: boolean, reference: string}
    description: "Create a callback booking"
    confirm: never
    parameters:
      caller_name:
        description: "Name of the caller"
      call_window:
        description: "morning or afternoon"

FLOW:
  book:
    REASONING: false
    CALL: book_callback
      WITH:
        caller_name: caller_name
        call_window: call_window
      AS: booking
    ON_RESULT:
      - IF: booking.booked == true
        THEN: booked
      - ELSE:
        THEN: not_booked
    ON_FAIL:
      RESPOND: "The booking system is unavailable. Please try again later."
      THEN: COMPLETE

  booked:
    REASONING: false
    RESPOND: "Booked. Your reference is {{booking.reference}}."
    THEN: COMPLETE

  not_booked:
    REASONING: false
    RESPOND: "I could not book that time. Please call us."
    THEN: COMPLETE
```

`confirm: never` stops a compiler warning. The flow already confirms in the `confirm` step.

The agent now handles three results:

| Result | Route |
| ------ | ----- |
| Booked. | `booked` sends the reference. |
| Not booked. | `ON_RESULT` goes to `not_booked`. |
| The tool call fails or returns `success: false`. | `ON_FAIL` sends the fallback message and ends. |

## Build the rest of your flow

| Task | Where to read |
| ---- | ------------- |
| Collect several fields, limit attempts. | [Collect inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather) |
| Add a step where the model reasons. | [Combine reasoning and FLOW](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps) |
| Branch on replies. | [`ON_INPUT` reference](/agent-platform/abl/reference/flow#on_input) |
| Branch on tool results. | [`ON_RESULT` reference](/agent-platform/abl/reference/flow#on_result) |
| Cap retries. | [Attempt limiting reference](/agent-platform/abl/reference/flow#attempt-limiting) |
| Hand off to a person. | [Escalate to a human](/agent-platform/abl/how-to/escalate-to-human) |

## Verification

1. Validate the agent. Expect no errors.
2. Start a session. Expect the greeting and both questions before you type.
3. Send "Sam", "morning", and "yes". Expect the thank-you message.
4. In a new session, answer "no" at the confirmation. Expect both questions again.
5. Answer "maybe" three times at the confirmation. Expect "Please reply yes or no.", then the `give_up` message.
6. Answer "evening" for the time. Expect the agent to reject it and ask again.
7. With the tool added, test a booking, a refused booking, and a stopped booking system.

In the trace, check `dsl_collect` events for the stored values.

## Production readiness checklist

- Every step sets `REASONING: false`.
- Every step has `THEN`, or branches that lead out.
- Every `ON_INPUT` has an `ELSE`.
- Loops have a limit: `MAX_ATTEMPTS` with `ON_EXHAUSTED`.
- Every `CALL` has `ON_FAIL`.
- No message says an action happened unless a tool did it.
- You tested on each channel you deploy to.

## Common mistakes

| Mistake | Result | Fix |
| ------- | ------ | --- |
| A step has no `THEN` and no branches. | The step repeats on every message. | Add `THEN`. Use `THEN: COMPLETE` on the last step. |
| Expecting the `steps` list to move the flow. | The flow stays on the step. | Set `THEN` on each step. |
| A step has no `REASONING` line. | The agent does not compile (`E200`). | Add `REASONING: false`. |
| `THEN` names a step that does not exist. | The agent does not compile (`DANGLING_STEP_REF`). | Fix the step name. |
| Looping back to a filled `GATHER` without `CLEAR`. | The step does not ask again. | Clear the fields first. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| "Sorry, I couldn't process that just now." after a reply | No model is available to read the value. | The project's model configuration. |
| The same message repeats | The step has no `THEN`, or no branch matches. | `THEN` and the `ON_INPUT` conditions. |
| "yes" works but "yes." does not | `==` matches the whole reply. | Add a condition for each form you accept. |
| Warning `ORPHANED_STEP` | No route reaches the step. | `THEN` and branch targets. |
| `not_booked` runs, but the booking exists | `booked` is missing or is not a boolean, for example `"true"`. | The tool response. |
| "This conversation has been completed." | The flow already reached `COMPLETE`. | Start a new session. |

---

{{related}}

- [Choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Combine reasoning steps with FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions)
- [End a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete)
