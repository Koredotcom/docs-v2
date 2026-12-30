---
title: How to remember facts after a successful interaction
sidebarTitle: Remember facts after success
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Add a `remember` trigger under `MEMORY`, and make its `WHEN` test the tool result that proves success:

```yaml
MEMORY:
  persistent:
    - PATH: user.last_destination
      TYPE: string
  remember:
    - WHEN: booking.status == "confirmed"
      STORE: booking.destination -> user.last_destination
```

There is no built-in "success" event. The trigger checks its condition after a value changes, and writes when the condition is true.

User memory needs an identified caller, such as a contact or customer ID from your channel. For an anonymous caller, `user` values are not saved. `SCOPE: project` values still are.

## Working example

Add `book_trip` as a project tool. It must return `status`, `booking_id`, and `destination`.

```yaml expandable=true
AGENT: Trip_Booker
GOAL: "Book a trip."

MEMORY:
  persistent:
    - PATH: user.last_booking
      TYPE: object
    - PATH: user.visited
      TYPE: array
  remember:
    - WHEN: booking.status == "confirmed"
      STORE: {destination: booking.destination, reference: booking.booking_id} -> user.last_booking
      TTL: "90d"
    - WHEN: booking.status == "confirmed"
      STORE:
        value: booking.destination
        target: user.visited
        operation: append
        unique: true
        maxSize: 5

TOOLS:
  book_trip(destination: string) -> {status: string, booking_id: string, destination: string}
    description: "Books a trip"
    confirm: never

FLOW:
  entry_point: ask

  steps:
    - ask
    - book

  ask:
    REASONING: false
    GATHER:
      - destination: required
        prompt: "Where do you want to go?"
    THEN: book

  book:
    REASONING: false
    CALL: book_trip
      WITH:
        destination: destination
      AS: booking
    SUCCESS_WHEN: booking.status == "confirmed" AND IS_STRING(booking.booking_id)
    ON_SUCCESS:
      RESPOND: "Booked. Your reference is {{booking.booking_id}}."
      THEN: COMPLETE
    ON_FAILURE:
      RESPOND: "I could not confirm the booking."
      THEN: COMPLETE
```

A confirmed booking to Lisbon saves both facts. A declined booking saves nothing and keeps the old values.

`confirm: never` keeps the example short. Ask the user before a real booking.

## Choose what to test

| Success signal | `WHEN` | Result |
| -------------- | ------ | ------ |
| Tool result in a flow (`AS: booking`) | `booking.status == "confirmed"` | Saves after the call. |
| Tool result, reasoning agent | `last_book_trip_result.status == "confirmed"` | Saves after the call. |
| A value exists | `booking.booking_id IS SET` | Saves after the call. |
| Flag from an `ON_RESULT` or `ON_INPUT` branch, or a step `SET` | `booked == true` | Saves when `SET` runs. |
| Collected answer | `destination IS SET` | Saves when gathered, before any success. |

<Warning>
A flag set in `ON_SUCCESS` does not run the trigger. Test the tool result instead, or set the flag in the next step.
</Warning>

## Write the condition

`WHEN` takes one test:

- `field IS SET` or `field IS NOT SET`.
- One comparison: `==`, `!=`, `>`, `<`, `>=`, or `<=`.
- A field name alone, which passes when the value is truthy.

Do not use `AND` or `OR`. No error appears. With `==`, the trigger never fires. With `!=`, it can fire on every check and save failed results.

`!=` also passes when the field is missing, so prefer `==`. To combine tests, set one flag in a step and test the flag.

## Choose what to store

| Goal | Syntax |
| ---- | ------ |
| One value | `STORE: booking.destination -> user.last_destination` |
| Several values in one object | `STORE: {destination: booking.destination, reference: booking.booking_id} -> user.last_booking` |
| A list that grows | The block form with `operation: append`. |
| A value that expires | Add `TTL: "90d"`. See [Expire stored facts with TTL](/agent-platform/abl/how-to/expire-memory-with-ttl). |

- Declare each target under `persistent`. An undeclared target is a compile error.
- `unique`, `maxSize`, and `append` work only in the block form. Each needs its own line under `STORE:`.
- `maxSize` keeps the newest items.
- An object write replaces the whole object. Unset fields are left out.
- `SCOPE: user` (default) saves for one caller. `SCOPE: project` shares the value with all callers. See [Memory scopes](/agent-platform/abl/how-to/use-memory-scopes).

## Read the value in the same conversation

A save does not update `{{user.last_booking}}` in the running conversation. It keeps the value loaded earlier.

Use the tool result, such as `{{booking.booking_id}}`, or reload with a `recall` rule: `ON: tool:book_trip:after`, `ACTION: inject_context`. See [recall actions](/agent-platform/abl/how-to/recall-memory-on-session-start#recall-actions).

## Triggers can run again

The condition is checked after later value changes too. While it stays true:

- The current value is written again if it changed. Store values from the tool result, not from user input that can change after success.
- `append` without `unique: true` can add the same item twice.
- An unchanged value is not rewritten, so its `TTL` does not restart.

A failed write is tried up to three times. The conversation continues.

## Verify

Use the same identified caller for each test.

1. Book a trip. In the trace, check that `memory_remember` lists both paths under `stored`.
2. Start a new session. Check that the values load. See [Recall memory on session start](/agent-platform/abl/how-to/recall-memory-on-session-start).
3. Make the tool return `status: "declined"`. Check that the old values stay.
4. Test an anonymous caller. Expect no user values.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| Nothing is saved | Anonymous caller. | Identify the caller in your channel. |
| Nothing is saved | The flag is set in `ON_SUCCESS`. | Test the tool result. |
| Nothing is saved, or failures are saved | `WHEN` uses `AND` or `OR`. | Use one test. |
| Reply shows the old value after a save | The conversation keeps the loaded value. | Use the tool result, or reload with `inject_context`. |
| Saved even when booking fails | `WHEN` tests input, such as `destination IS SET`. | Test the result status. |
| Duplicate list items | `append` without `unique`. | Add `unique: true`. |
| `REMEMBER store target references undeclared persistent memory path` | Target not declared. | Add it under `persistent`. |

---

{{related}}

- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Recall memory on session start](/agent-platform/abl/how-to/recall-memory-on-session-start)
- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Protect sensitive memory](/agent-platform/abl/how-to/protect-sensitive-memory)
