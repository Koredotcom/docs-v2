---
title: How to expire stored facts with TTL
sidebarTitle: Expire memory with TTL
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Add `TTL` to a `REMEMBER` trigger. Without a valid `TTL`, the stored value expires after 90 days.

`user` values are saved only for an identified caller. See [Know who gets memory](/agent-platform/abl/how-to/use-persistent-memory#know-who-gets-memory). In an anonymous test, the example below always shows "Last city: none."

```yaml
MEMORY:
  remember:
    - WHEN: city IS SET
      STORE: city -> user.last_city
      TTL: "7d"
```

## Working example

The agent remembers the last search city for 7 days.

`agents/hotel-search.agent.abl`

```yaml expandable=true
AGENT: Hotel_Search
GOAL: "Search hotels and remember the last city for a week."

MEMORY:
  persistent:
    - PATH: user.last_city
      TYPE: string
      DEFAULT_VALUE: "none"
  remember:
    - WHEN: city IS SET
      STORE: city -> user.last_city
      TTL: "7d"

FLOW:
  entry_point: recap

  steps:
    - recap
    - ask_city
    - done

  recap:
    REASONING: false
    SET:
      previous = COALESCE(user.last_city, "none")
    RESPOND: "Last city: {{previous}}."
    THEN: ask_city

  ask_city:
    REASONING: false
    GATHER:
      - city:
          type: string
          prompt: "Which city?"
    THEN: done

  done:
    REASONING: false
    RESPOND: "Searching in {{city}}."
    THEN: COMPLETE
```

## Write the value

Use a whole number and one unit. Quotes are optional.

| Unit | Meaning | Example |
| ---- | ------- | ------- |
| `s` | Seconds | `"45s"` |
| `m` | Minutes | `"90m"` |
| `h` | Hours | `"24h"` |
| `d` | Days | `"30d"` |

<Warning>
A wrong value gives no error. The value is kept for 90 days.
</Warning>

These all fall back to 90 days:

- Other units, such as `1w` or `1y`.
- A space or capital, such as `30 d` or `30D`.
- A number with no unit, or `0s`.
- A comment on the same line, such as `TTL: 7d # one week`.

Two more traps:

- `ttl:` in lowercase is ignored, with warning `W561`.
- `TTL` under a `persistent` path does nothing and shows no message. Put it on the trigger.

## When the clock starts

| Event | Result |
| ----- | ------ |
| First save | The clock starts. |
| The same value is saved again | Nothing is written. The clock does **not** restart. |
| A different value is saved | The clock restarts. |

So a `30d` value expires 30 days after its last change, not after the user's last visit.

## After it expires

- A new conversation gets `DEFAULT_VALUE`, or nothing.
- A running conversation keeps the value it already loaded.
- A later `REMEMBER` can save the value again, with a new clock.

Expiry hides the value from reads. Do not count on it to delete the data.

## Use different lifetimes

Use one trigger and one path for each lifetime.

```yaml
MEMORY:
  persistent:
    - user.seat
    - user.trip_city
  remember:
    - WHEN: seat IS SET
      STORE: seat -> user.seat
      TTL: "365d"
    - WHEN: city IS SET
      STORE: city -> user.trip_city
      TTL: "24h"
```

Add this to an agent that collects `seat` and `city`.

## Where TTL applies

| Value | Lifetime |
| ----- | -------- |
| `user` and `project` paths saved by `REMEMBER` | Your `TTL`, or 90 days. |
| `execution_tree` paths | `TTL` has no effect. See [memory scopes](/agent-platform/abl/how-to/use-memory-scopes). |
| Session variables | The conversation only. See [session memory](/agent-platform/abl/how-to/use-session-memory). |
| Workflow Function node writes | `memory.user.set("user.last_city", value, "7d")`. Longer than `365d` is cut to `365d`. An invalid value raises an error. |

## Check it

1. Set `TTL: "60s"` in a test project.
2. Send a city. Start a new conversation. Expect the city.
3. Wait 2 minutes. Start another conversation. Expect "Last city: none."
4. Restore the real `TTL`.

## Before production

1. Check every `TTL` uses `s`, `m`, `h`, or `d`.
2. Decide the lifetime of each path. Do not rely on the 90-day default.
3. Test a returning user after expiry.
4. Plan a separate way to delete data when a user asks.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| The value is still there after the `TTL`. | The `TTL` format is wrong, so 90 days applies. | Use a format from the table. |
| The value is still there in one conversation. | It loaded before expiry. | Start a new conversation. |
| A new conversation always shows "Last city: none." | The caller is anonymous, so nothing is saved. | Test as an identified caller. |
| The value expires while the user is active. | An unchanged value does not restart the clock. | Set a longer `TTL`. |
| The value is gone after about 90 days. | No `TTL` on the trigger. | Add one. |

---

{{related}}

- [Remember facts after a successful interaction](/agent-platform/abl/how-to/remember-facts-after-success)
- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Protect sensitive memory](/agent-platform/abl/how-to/protect-sensitive-memory)
- [TTL format reference](/agent-platform/abl/reference/memory-and-constraints#ttl-format)
