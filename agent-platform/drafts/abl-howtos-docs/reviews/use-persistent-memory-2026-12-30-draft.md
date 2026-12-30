---
title: How to use persistent memory across conversations
sidebarTitle: Use persistent memory
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Declare a path under `MEMORY.persistent` and save to it with `REMEMBER`. The next conversation loads it for you.

`SET` does not save. `SET: user.preferred_seat = "aisle"` changes only the current conversation.

## Working example

The agent remembers the last seat choice.

`agents/seat-booking.agent.abl`

```yaml expandable=true
AGENT: Seat_Booking
GOAL: "Book a seat and remember the seat choice."

MEMORY:
  persistent:
    - PATH: user.preferred_seat
      TYPE: string
  remember:
    - WHEN: seat IS SET
      STORE: seat -> user.preferred_seat

FLOW:
  entry_point: recap

  steps:
    - recap
    - ask_seat
    - confirm

  recap:
    REASONING: false
    SET:
      last_seat = COALESCE(user.preferred_seat, "none")
    RESPOND: "Last seat choice: {{last_seat}}."
    THEN: ask_seat

  ask_seat:
    REASONING: false
    GATHER:
      - seat:
          type: string
          prompt: "Window or aisle?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Booked: {{seat}} seat."
    THEN: COMPLETE
```

Test with the same signed-in user:

| Conversation | The agent shows | You send |
| ------------ | --------------- | -------- |
| 1 | Last seat choice: none. | `window` |
| 2 | Last seat choice: window. | `aisle` |
| 3 | Last seat choice: aisle. | |

## How it works

| Stage | What happens |
| ----- | ------------ |
| Start | The runtime loads each declared path. With no stored value, it uses `DEFAULT_VALUE`. |
| During | `REMEMBER` checks its `WHEN` condition and saves the value. |
| Later | The value expires 90 days after it last changed, unless you [set a TTL](/agent-platform/abl/how-to/expire-memory-with-ttl). |

You do not need `RECALL` to read a declared path at start.

## Know who gets memory

User memory needs a known user:

- A signed-in or linked contact or customer.
- A user ID on an API call.
- Your Studio test chat.

An anonymous visitor gets no user memory. The agent uses `DEFAULT_VALUE`, saves no `user` values, and shows no error. To share a value with all users, see [memory scopes](/agent-platform/abl/how-to/use-memory-scopes).

## Declare a path

```yaml
MEMORY:
  persistent:
    - user.nickname
    - PATH: user.tier
      TYPE: string
      DEFAULT_VALUE: "basic"
      ACCESS: read
```

| Property | Effect |
| -------- | ------ |
| `SCOPE` | `user` (default), `project`, or `execution_tree`. |
| `ACCESS` | `readwrite` (default), `read`, or `write`. A `write` path is not loaded. |
| `DEFAULT_VALUE` | Used when nothing is stored. It is not saved. |
| `SENSITIVE` | Marks personal data. See [Protect sensitive memory](/agent-platform/abl/how-to/protect-sensitive-memory). |

`TYPE` documents the value. It is not a check.

The shorthand `READS:` and `WRITES:` lists, placed under `MEMORY:`, declare user paths with `read` or `write` access.

## Ways to save

| Way | Use when |
| --- | -------- |
| `REMEMBER` | An agent saves a value from the conversation. See [Remember facts](/agent-platform/abl/how-to/remember-facts-after-success). |
| `memory.user.set("user.tier", "gold")` in a workflow Function node | A workflow that runs for a known user saves it. |
| Code Tool memory | Your deployment has turned it on. It is off by default. |

## Before production

1. Test with two users. Each must see only their own value.
2. Test an anonymous visitor.
3. In the trace, check `memory_remember` for `stored` and `failed`.
4. Plan how to remove data. `CLEAR` removes only the conversation's copy. A workflow that runs for that user can delete the stored value with `memory.user.delete("user.preferred_seat")`.
5. Do not store secrets or data you do not need.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| Nothing is there next time. | The value was only `SET`. | Add a `REMEMBER` trigger. |
| Nothing saves for a visitor. | The user is anonymous. The trace shows `memory_unavailable` with `no_fact_store`. | Identify the user first. |
| `INVALID_PERSISTENT_MEMORY_REF` | The `REMEMBER` target is not declared. | Add the path. |
| `INVALID_PERSISTENT_MEMORY_ACCESS` | The target is `ACCESS: read`. | Use `readwrite` or `write`. |
| Warning `INERT_PERSISTENT_MEMORY_DECLARATION` | No `RECALL`, `REMEMBER`, `SET`, or grant uses the path. | Ignore it if you only read a `read` path, which still loads. |

---

{{related}}

- [Store user-scoped and project-scoped memory](/agent-platform/abl/how-to/use-memory-scopes)
- [Remember facts after a successful interaction](/agent-platform/abl/how-to/remember-facts-after-success)
- [Recall memory when a new session starts](/agent-platform/abl/how-to/recall-memory-on-session-start)
- [Persistent variables reference](/agent-platform/abl/reference/memory-and-constraints#persistent-variables)
