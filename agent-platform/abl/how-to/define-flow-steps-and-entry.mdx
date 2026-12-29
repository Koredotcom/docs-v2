---
title: How to define step order and entry points in a flow
sidebarTitle: Step order and entry points
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Set the first step with `entry_point`. Move between steps with `THEN`. End with `THEN: COMPLETE`.

The `steps` list does not link steps. A step with no transition does not fall through to the next item in the list.

## Concept

A `FLOW` has three parts that control order:

| Part | What it does |
| ---- | ------------ |
| `entry_point` | Names the step where the flow starts. |
| `steps` | Lists the steps. The first item is the start when you omit `entry_point`. |
| `THEN` | Names the next step, or ends the flow. |

In one turn, the flow runs step after step until a step waits or the agent ends. The next customer message resumes at the current step, not at the entry step.

A step waits when:

- A `GATHER` field it requires is empty.
- It has `ON_INPUT` and needs a reply.
- It is a reasoning step that has not finished.
- It has no transition.

## Minimal working example

The agent greets, asks for a day, and confirms.

`agents/store-visit.agent.abl`

```abl
AGENT: Store_Visit
GOAL: "Book a store visit."

FLOW:
  entry_point: welcome

  steps:
    - welcome
    - choose_day
    - confirm

  welcome:
    REASONING: false
    RESPOND: "I can book your store visit."
    THEN: choose_day

  choose_day:
    REASONING: false
    GATHER:
      - visit_day: required
        prompt: "Which day do you want to visit?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Your visit is booked for {{visit_day}}."
    THEN: COMPLETE
```

| Turn | Customer | Steps that run | Agent |
| ---- | -------- | -------------- | ----- |
| Start | None | `welcome`, `choose_day` | Greets, then asks for the day. |
| 1 | "Friday" | `choose_day`, `confirm` | Confirms Friday and ends. |

The `GATHER` step needs a model to read the day from the reply. Configure a model for the agent in your project.

## Define the steps

Write each step as a `name:` block under `FLOW`. Every step must set `REASONING: true` or `REASONING: false`. A step without it is a compile error (`E200`).

### Name and indent step headers

- Use only letters, digits, and underscores.
- Indent the header two spaces under `FLOW`. Column 0 also works.
- Put nothing after the colon. A comment there merges the step into the step above, with warning [`W217`](/agent-platform/abl/reference/errors-and-warnings#w217).
- Define each name once. For a duplicate, only one definition runs, with warning `W209`.
- Do not name a step `complete` or `escalate`. A `THEN` to that name ends or escalates instead of running the step.

### Choose how to declare order

| Form | Example | Sets the start | Links steps |
| ---- | ------- | -------------- | ----------- |
| `entry_point` and `steps` list | As above | Yes | No |
| `steps` list only | `steps:` then `- welcome` | First item | No |
| Step blocks only | No list | First block | No |
| Arrow line | `welcome -> choose_day` | First name | No |

Use `entry_point` and a `steps` list. Readers then see the start and the path in one place.

- Write `entry_point` above the first step block. Below a step block, it is ignored. No diagnostic says so.
- `entry_point` wins over the list order.
- A step block that the list omits still runs when a transition names it.
- A list item with no step block is ignored without a warning, unless it is the start.

## Set the next step

### Use THEN

| Value | Result |
| ----- | ------ |
| `THEN: confirm` | Runs `confirm`. Step names are case-sensitive. |
| `THEN: COMPLETE` | Ends the agent. The word is not case-sensitive. |
| `THEN: ESCALATE` | Escalates. See [Escalate to a human](/agent-platform/abl/how-to/escalate-to-human). |
| No `THEN` or other transition | The step stays current. |

Branches can also name the next step:

- `ON_INPUT`, for customer replies.
- `ON_SUCCESS`, `ON_FAILURE`, and `ON_FAIL`, for tool calls and checks.
- `ON_RESULT`, for values and tool results.
- `ON_EXHAUSTED`, for attempt limits.
- [Digressions](/agent-platform/abl/how-to/handle-flow-digressions), for side requests.

### What a step without THEN does

| Step | What the customer sees on later messages |
| ---- | ---------------------------------------- |
| `RESPOND` only | The same text again. |
| `GATHER`, after the fields are filled | No reply. |

`COMPLETE:` conditions are still checked, and can end the agent. See [End a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete).

Give every step a transition. Do not rely on the validator: a missing `THEN` on the last step compiles without a warning.

## Loop back to an earlier step

A `THEN` can point backward. Clear the collected value first. A `GATHER` step with filled fields passes straight through.

`agents/store-visit-loop.agent.abl`

```abl
AGENT: Store_Visit_Loop
GOAL: "Book a store visit."

FLOW:
  entry_point: choose_day

  steps:
    - choose_day
    - confirm
    - change_day
    - book

  choose_day:
    REASONING: false
    GATHER:
      - visit_day: required
        prompt: "Which day do you want to visit?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Visit on {{visit_day}}. Say yes to book, or anything else to change the day."
    ON_INPUT:
      - IF: input == "yes"
        THEN: book
      - ELSE:
        THEN: change_day

  change_day:
    REASONING: false
    CLEAR: [visit_day]
    THEN: choose_day

  book:
    REASONING: false
    RESPOND: "Booked for {{visit_day}}."
    THEN: COMPLETE
```

Without `CLEAR`, "no" shows the same confirmation again.

The match ignores letter case but not punctuation. "Yes" books. "Yes." changes the day. Test voice agents with real transcripts.

## Limit loops

### Limit retries on one step

Set `MAX_ATTEMPTS` and `ON_EXHAUSTED` together. One without the other is a compile error.

To allow three replies at the confirmation, replace `confirm` and `change_day` with these steps. In the `steps` list, replace `change_day` with `give_up`.

```abl
FLOW:
  confirm:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    RESPOND: "Visit on {{visit_day}}. Say yes to book."
    ON_INPUT:
      - IF: input == "yes"
        THEN: book
      - ELSE:
        THEN: confirm

  give_up:
    REASONING: false
    RESPOND: "I could not confirm the visit. Please call the store."
    THEN: COMPLETE
```

The third reply that is not "yes" moves to `give_up`.

<Warning>`MAX_ATTEMPTS` does not count every visit to a step. A loop that passes through a `GATHER` step, such as the `change_day` loop, never reaches the limit on `confirm`.</Warning>

### Limit a loop that collects again

Count the passes in a variable. To stop at the third "no", change the loop example:

1. Add `start`, and replace `change_day`, with the steps below.
2. Copy `give_up` from the retry version.
3. Set `entry_point: start`, and add `start` and `give_up` to the `steps` list.

```abl
FLOW:
  start:
    REASONING: false
    SET:
      changes = 0
    THEN: choose_day

  change_day:
    REASONING: false
    CLEAR: [visit_day]
    SET:
      changes = changes + 1
    ON_RESULT:
      - IF: changes == 3
        THEN: give_up
      - ELSE:
        THEN: choose_day
```

### Know the runtime stops

The runtime also stops runaway flows. These stops protect the service. They are not a conversation design.

| Stop | When | What happens |
| ---- | ---- | ------------ |
| No progress | A cycle repeats twice in one turn with nothing changed. | The customer gets an error message. Trace: `flow_no_progress`. |
| Steps per turn | One turn chains 500 steps. | The turn ends, possibly with no reply. The trace records an error. |
| Total transitions | The agent passes 1,500 step transitions across the conversation. | The customer gets an error message. Trace: `flow_iteration_limit_exhausted`. |

Change the last two limits in `EXECUTION`:

```abl
EXECUTION:
  max_flow_steps_per_turn: 50
  max_flow_iterations: 200
```

A loop that changes a value on each pass, such as a counter, is not stopped as "no progress". It runs to a step limit.

See [Agent declaration](/agent-platform/abl/reference/agent-declaration#execution-configuration).

## Fix order errors

| Code | Severity | Cause | Fix |
| ---- | -------- | ----- | --- |
| `MISSING_ENTRY_POINT` | Error | `entry_point`, or the first list item, names no step. | Correct the name or add the step. |
| `DANGLING_STEP_REF` | Error | A transition names no step. | Check spelling and case. |
| `INVALID_FLOW_STEP_ATTEMPT_CONTRACT` | Error | `MAX_ATTEMPTS` or `ON_EXHAUSTED` is missing or invalid. | Set both. Use a positive whole number. |
| `ORPHANED_STEP` | Warning | No path from the entry step reaches this step. | Add a transition to it, or delete it. |

Treat `ORPHANED_STEP` as an error. It often means a `THEN` is missing.

## Verification

1. Run the validator. Expect no errors and no warnings.
2. Start the `Store_Visit` conversation. Expect the greeting and the day question.
3. Reply "Friday". Expect the confirmation, then the end of the conversation.
4. In the trace, check the order of the `flow_step_enter` events.
5. In the loop example, give a day, then reply "no". Expect the day question.
6. In the retry version, give a day, then send three unrelated replies. Expect the `give_up` message.

## Production readiness checklist

- `entry_point` is set above the first step.
- The `steps` list matches the step blocks.
- Every step has a transition.
- Every path reaches `COMPLETE`, `ESCALATE`, or a step that waits for a reply.
- Each loop back to a `GATHER` step clears its values.
- Each retry step has `MAX_ATTEMPTS` and `ON_EXHAUSTED`.
- Each loop through a `GATHER` step has its own counter.
- The validator reports no `ORPHANED_STEP`.

## Common mistakes

| Mistake | Symptom | Fix |
| ------- | ------- | --- |
| Relying on list order to move forward | The first step repeats. | Add `THEN`. |
| Relying on `->` to link steps | The first step repeats. | Add `THEN`. |
| Naming a step `complete` | `THEN: complete` ends the agent, and the step is skipped. | Rename it, for example `wrap_up`. |
| Looping back without `CLEAR` | The question is not asked again. | Clear the field first. |

---

{{related}}

- [Choose between a reasoning agent and a FLOW](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Combine reasoning steps with FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Handle digressions in a FLOW](/agent-platform/abl/how-to/handle-flow-digressions)
- [End a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete)
