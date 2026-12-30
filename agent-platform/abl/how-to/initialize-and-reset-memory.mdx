---
title: How to initialize and reset memory variables
sidebarTitle: Initialize and reset memory
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Use `INITIAL` to give a session variable a starting value. Use `RESET` or `CLEAR` to put it back.

| To | Use |
| -- | --- |
| Start a session variable with a value | `INITIAL` |
| Give a persistent path a fallback | `DEFAULT_VALUE` |
| Reset on each flow step | `RESET: per_step` |
| Reset each time the agent is activated | `RESET: per_activation` |
| Reset at a chosen point | `CLEAR` |

## Working example

A shopping list keeps a total, and counts work inside each step.

`agents/cart-helper.agent.abl`

```yaml expandable=true
AGENT: Cart_Helper
GOAL: "Build a short shopping list."

MEMORY:
  session:
    - item_count
      TYPE: number
      INITIAL: 0
    - step_actions
      TYPE: number
      INITIAL: 0
      RESET: per_step
    - currency
      INITIAL: "EUR"

FLOW:
  entry_point: ask

  steps:
    - ask
    - add

  ask:
    REASONING: false
    SET:
      step_actions = step_actions + 1
    GATHER:
      - item:
          type: string
          prompt: "Which item?"
    THEN: add

  add:
    REASONING: false
    SET:
      step_actions = step_actions + 1
      item_count = item_count + 1
    RESPOND: "Items: {{item_count}}. Actions in this step: {{step_actions}}. Say 'more', 'empty', or 'done'."
    ON_INPUT:
      - IF: input contains "more"
        CLEAR: [item]
        THEN: ask
      - IF: input contains "empty"
        CLEAR: [item, item_count]
        THEN: ask
      - ELSE:
        RESPOND: "Done with {{item_count}} items in {{currency}}."
        THEN: COMPLETE
```

Send `apple`, `more`, `pear`, `empty`, `fig`:

| After | Items | Actions in this step |
| ----- | ----- | -------------------- |
| `apple` | 1 | 1 |
| `pear` | 2 | 1 |
| `fig` | 1 | 1 |

`step_actions` stays 1 because each new step resets it. `empty` returns `item_count` to 0.

## INITIAL

| You write | Starting value |
| --------- | -------------- |
| `INITIAL: 0` | The number 0. |
| `INITIAL: "0"` | The text `0`. |
| `INITIAL: []` or `INITIAL: {"a": 1}` | A list or object. Keep it on one line. |
| `INITIAL: null`, or no line | No value. |

`initial_value` also works. A value already in the session, such as test context, wins over `INITIAL`.

## RESET

| Value | Behavior |
| ----- | -------- |
| `per_session` (default) | Keeps the value until the conversation ends or is reset. |
| `per_step` | Restores `INITIAL` on each entry to a flow step, including a loop to the same step. |
| `per_activation` | Restores `INITIAL` when the agent is activated again. |
| `never` | Same as `per_session`. It does not survive a reset. |

A handoff agent that completed starts from `INITIAL` on its next handoff, whatever `RESET` says.

A reset with no `INITIAL` removes the value. A wrong spelling, such as `per_stepp`, gives no error and acts as `per_session`.

To restart a count each time an agent that has not completed takes over again:

```yaml
MEMORY:
  session:
    - questions_this_visit
      TYPE: number
      INITIAL: 0
      RESET: per_activation
```

## CLEAR

```yaml
CLEAR: [item, item_count]
```

| Target | Result |
| ------ | ------ |
| Variable with `INITIAL` | Returns to `INITIAL`. |
| Variable without `INITIAL` | Removed. |
| Persistent path | Removed from this conversation only. The stored value and `DEFAULT_VALUE` are not reapplied. |

Use `CLEAR` in a flow step or a branch such as `ON_INPUT`. Inside a constraint or step `CHECK` `ON_FAIL`, `CLEAR` removes the variable and `INITIAL` does **not** return.

## DEFAULT_VALUE for persistent paths

```yaml
MEMORY:
  persistent:
    - PATH: user.tier
      DEFAULT_VALUE: "basic"
```

The default applies when nothing is stored. It is not saved. To have no default, leave the line out: `DEFAULT_VALUE: null` gives the text `null`.

## When a session is reset

A reset is the session reset API call. A new chat starts a new session instead.

- Session values are removed, then `INITIAL` values return.
- Persistent values load again from storage.
- Execution-tree values are removed.

## Check your agent

The validator warns about `currency` (`W801`), `item`, and the two `ON_INPUT` branches. The example still runs.

1. Run the messages above.
2. Start a new conversation and expect `Items: 1` after the first item.
3. Test each step that reads a cleared value.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| The value is text such as `3 # three`. | A comment follows the value. | Put comments on their own line. |
| An extra variable appears. | A list was written on several lines under `INITIAL`. | Write `INITIAL: ["x"]`. |
| `INITIAL` or `RESET` is ignored. | An unknown line above it, such as `DEFAULT_VALUE` on a session variable. | Use `INITIAL` for session and `DEFAULT_VALUE` for persistent. |
| `per_step` never resets. | The agent has no flow, or the reply stays on the same step. | Use `CLEAR` or `SET`. |

---

{{related}}

- [Use session memory during a conversation](/agent-platform/abl/how-to/use-session-memory)
- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Set, clear, and transform session variables in a flow](/agent-platform/abl/how-to/manage-flow-variables)
- [Reset behavior reference](/agent-platform/abl/reference/memory-and-constraints#reset-behavior)
