---
title: How to use session memory during a conversation
sidebarTitle: Use session memory
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Declare a variable under `MEMORY.session` to hold a value for one conversation. Set it with `SET` or let the model write it, then read it as `{{name}}`.

A new conversation starts fresh. To keep a value longer, use [persistent memory](/agent-platform/abl/how-to/use-persistent-memory).

## Working example

The agent logs problems and counts them.

`agents/ticket-intake.agent.abl`

```yaml expandable=true
AGENT: Ticket_Intake
GOAL: "Log problems and count them during the conversation."

MEMORY:
  session:
    - issue_count
      TYPE: number
      INITIAL: 0
    - last_issue
      TYPE: string

FLOW:
  entry_point: ask

  steps:
    - ask
    - record

  ask:
    REASONING: false
    GATHER:
      - issue:
          type: string
          prompt: "What is the problem?"
    THEN: record

  record:
    REASONING: false
    SET:
      issue_count = issue_count + 1
      last_issue = issue
    RESPOND: "Issue {{issue_count}} logged: {{last_issue}}. Say 'another' or 'done'."
    ON_INPUT:
      - IF: input contains "another"
        CLEAR: [issue]
        THEN: ask
      - ELSE:
        RESPOND: "You logged {{issue_count}}. Goodbye."
        THEN: COMPLETE
```

Test it with these messages:

| You send | The agent replies |
| -------- | ----------------- |
| (start) | What is the problem? |
| `printer jam` | Issue 1 logged: printer jam. Say 'another' or 'done'. |
| `another` | What is the problem? |
| `wifi down` | Issue 2 logged: wifi down. Say 'another' or 'done'. |
| `done` | You logged 2. Goodbye. |

A new conversation counts from 1 again.

## Write and read values

| Writer | Needs a declaration |
| ------ | ------------------- |
| `SET` in a flow step, hook, or `ON_START`. | No. |
| `GATHER`, which stores the field under its name. | No. |
| Tool results, such as `CALL ... AS: result`. | No. |
| The model, in reasoning turns. | Yes. |

Read a value as `{{name}}` in messages, or as `name` in conditions, expressions, and tool inputs.

Declare a variable when you need any of these:

| Property | Effect |
| -------- | ------ |
| `DESCRIPTION` | Says what the variable is for. |
| `TYPE` | Documents the value type. It does not reject a wrong value. |
| `INITIAL` | Sets the starting value. See [Initialize and reset variables](/agent-platform/abl/how-to/initialize-and-reset-memory). |
| `RESET` | Resets the value per step or per activation. |
| `READONLY: true` | Stops the model from writing it. `SET` still works. |
| `MODEL_VISIBLE: false` | Hides it from this agent's automatic context. |

For `MODEL_WRITERS` and `EMIT_ON_END`, see [session variables](/agent-platform/abl/reference/memory-and-constraints#session-variables).

## Let the model save a value

In a reasoning agent, the model writes declared variables with a built-in context tool. You do not add the tool.

```yaml
AGENT: Trip_Helper
GOAL: "Help the customer plan a trip. Save the destination when the customer names it."

MEMORY:
  session:
    - destination
      TYPE: string
      DESCRIPTION: "City the customer wants to visit"
    - loyalty_id
      READONLY: true
      INITIAL: "L-1"
```

- The model sees each value that is set under Session Memory in its prompt.
- It can write `destination`. It cannot write `loyalty_id`.
- It cannot create a variable you did not declare.
- The model decides when to save. Use `GATHER` or `SET` when the value must be saved.

## Session memory and other agents

A handoff can copy the caller's values to the target, even without a declaration. Do not depend on it: [pass each field you need](/agent-platform/abl/how-to/pass-fields-between-agents).

A handed-off agent that completed starts with fresh session values on its next handoff. Keep a running total in the calling agent.

## Check your agent

1. Run the messages in the table. Then start a new conversation and expect `Issue 1`.
2. For model writes, say "I want to visit Lisbon". Check that `destination` holds `Lisbon` in the session context.
3. Test a message that gives no value.

Before production, test conditions that read a variable with no value. Do not put secrets in variables that the model can see.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| The model does not save a value. | The variable is not declared, or is `READONLY`. | Declare it, or set it with `SET`. |
| A number variable holds text. | `TYPE` does not check values. | Validate with `GATHER` `TYPE` before you use it. |
| `MEMORY_GATHER_TYPE_CONFLICT` | A `GATHER` field has the same name and another type. No `TYPE` counts as `string`. | Match the types, or rename one. |
| Warning `W801` | No `SET`, `GATHER`, or result fills a declared variable. `INITIAL` and model writes do not count. | Ignore it if you rely on those, as `Trip_Helper` does. |
| A property is ignored. | An unknown line, such as `DEFAULT_VALUE`, drops the lines under it. | Use only the properties above. |

---

{{related}}

- [Initialize and reset memory variables](/agent-platform/abl/how-to/initialize-and-reset-memory)
- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Set, clear, and transform session variables in a flow](/agent-platform/abl/how-to/manage-flow-variables)
- [Session variables reference](/agent-platform/abl/reference/memory-and-constraints#session-variables)
