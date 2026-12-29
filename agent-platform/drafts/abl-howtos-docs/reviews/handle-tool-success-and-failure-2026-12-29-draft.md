---
title: How to handle tool success and failure with ON_SUCCESS and ON_FAILURE
sidebarTitle: Tool success and failure
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

After a `CALL` in a `FLOW` step, put the success path in `ON_SUCCESS` and the failure path in `ON_FAILURE`. Add `SUCCESS_WHEN` to say what success means.

The platform marks each call as success or failure, then runs one block. Write both blocks, and end each with `THEN`. Without `ON_FAILURE`, a [failed call can follow your success path](#why-both-blocks-matter).

For a failed tool call, the keyword is `ON_FAILURE`, not `ON_FAIL`. `ON_FAIL` belongs to `CHECK`.

## Minimal example

Before you run it, add `refund_order` as a project tool, such as an HTTP tool. The `TOOLS` section declares only its input and output. `confirm: never` keeps the example short. Ask the user before a real refund, as in the [booking example](#example-book-a-room).

```yaml
AGENT: Refund_Request
GOAL: "Refund an order."

TOOLS:
  refund_order(order_id: string) -> {status: string, refund_id: string}
    description: "Refunds an order"
    confirm: never

FLOW:
  entry_point: refund

  steps:
    - refund
    - failed

  refund:
    REASONING: false
    CALL: refund_order
      WITH:
        order_id: "A100"
      AS: refund_result
    SUCCESS_WHEN: refund_result.status == "approved" AND IS_STRING(refund_result.refund_id)
    ON_SUCCESS:
      RESPOND: "Refund approved. Your reference is {{refund_result.refund_id}}."
      THEN: COMPLETE
    ON_FAILURE:
      THEN: failed

  failed:
    REASONING: false
    RESPOND: "I could not confirm the refund. Please contact support."
    THEN: COMPLETE
```

Only `status: "approved"` with a `refund_id` reports a refund. A declined reply, an HTTP error, a timeout, or an empty reply goes to `failed`.

## What counts as failure

| The tool call | Result without `SUCCESS_WHEN` | Result with `SUCCESS_WHEN` |
| ------------- | ----------------------------- | -------------------------- |
| Throws an error, such as a timeout or lost connection | Failure | Failure. The condition is not read. |
| Returns an HTTP 4xx or 5xx from an HTTP tool | Failure | Failure |
| Returns a non-empty `error` or `_error` field, or `is_error: true` | Failure | Failure |
| Returns `success: false` or `ok: false` | Failure | The condition decides |
| Returns a business refusal, such as `status: "declined"` | **Success** | The condition decides |
| Returns an empty object | **Success** | The condition decides |

The platform does not know what `declined` means. Use `SUCCESS_WHEN` for every call that can refuse.

By default, an HTTP tool returns a 4xx or 5xx reply as data: `statusCode`, `body`, and `is_error: true`. The call counts as failed, and `ON_FAILURE` can read `refund_result.statusCode`.

## Write SUCCESS_WHEN

`SUCCESS_WHEN` is a condition on the call result. Name the result with `AS`, then test its fields.

| Goal | Condition |
| ---- | --------- |
| A status value | `refund_result.status == "approved"` |
| A reference exists | `IS_STRING(refund_result.refund_id)` |
| A number exists | `IS_NUMBER(rate.price)` |
| Two tests | `booking.status == "confirmed" AND IS_STRING(booking.booking_id)` |

- State what success looks like. Do not list failures, such as `status != "declined"`. An unexpected value would pass.
- `SUCCESS_WHEN` replaces the `success` and `ok` check. A reply with `success: false` that meets your condition counts as success.
- A condition that cannot be evaluated counts as failure.

## Write ON_SUCCESS and ON_FAILURE

Each block takes `RESPOND`, `SET`, `CLEAR`, `LOG`, and `THEN`, or a list of `- IF:` and `- ELSE:` branches. A branch can also `CALL` another tool.

- End every block and branch with `THEN`. Without it, the step can wait and run the call again on the next message.
- Write the lines under `ON_FAILURE:`. The platform ignores `ON_FAILURE: step_name`, with no warning.

To tell a refusal from an unknown outcome, branch inside `ON_FAILURE`:

```yaml
ON_FAILURE:
  - IF: booking.status == "declined"
    RESPOND: "The hotel declined the booking. Nothing is booked."
    THEN: COMPLETE
  - ELSE:
    RESPOND: "I cannot confirm the booking. Ask support to check it first."
    THEN: COMPLETE
```

Make `ELSE` the safe answer. After a timeout, the action may have happened. Do not tell the user that nothing changed.

### Why both blocks matter

| You write | A failed call does this |
| --------- | ----------------------- |
| `ON_SUCCESS` and `ON_FAILURE` | Runs `ON_FAILURE`. |
| `ON_SUCCESS` only | Skips its text and assignments, but still follows its `THEN`. |
| Only `RESPOND` and `THEN` on the step | Sends the text and follows `THEN`, as if the call worked. |
| `ON_FAIL: step_name`, or `ON_FAIL` with `GOTO`, `RETRY`, `CLEAR`, or `COLLECT` | Ignores it and continues as above. No compiler warning. |
| `ON_FAILURE` without `THEN`, and no step `THEN` | Sends the text and waits. The next message runs the call again. |

An `ON_FAIL` block that holds only `RESPOND` and `THEN`, written after `CALL`, works like `ON_FAILURE`. Use `ON_FAILURE` to avoid the traps in the last row.

## Example: book a room

The agent gets a rate, asks the user to confirm, and books. The rate lookup retries thrown errors. The booking does not retry.

Before you run it, add `get_rate` and `book_room` as project tools.

```yaml
AGENT: Room_Booking
GOAL: "Book a room for one night."

PERSONA: |
  Concise booking assistant.

TOOLS:
  get_rate(night: string) -> {price: number}
    description: "Gets the price for one night"
    confirm: never

  book_room(night: string) -> {status: string, booking_id: string, reason: string}
    description: "Books a room"
    confirm: never

FLOW:
  entry_point: ask_night

  steps:
    - ask_night
    - find_rate
    - confirm
    - book
    - kept
    - no_rate

  ask_night:
    REASONING: false
    GATHER:
      - night: required
        prompt: "Which night? Use the format YYYY-MM-DD."
        validate: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$"
        retry_prompt: "Enter the date as YYYY-MM-DD."
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: no_rate
    THEN: find_rate

  find_rate:
    REASONING: false
    CALL: get_rate
      WITH:
        night: night
      AS: rate
    ON_ERROR:
      tool_error:
        RETRY: 2
        RETRY_DELAY: 1000
        THEN: CONTINUE
    SUCCESS_WHEN: IS_NUMBER(rate.price)
    ON_SUCCESS:
      THEN: confirm
    ON_FAILURE:
      THEN: no_rate

  confirm:
    REASONING: false
    RESPOND: "The room costs {{rate.price}} dollars. Say yes to book it. Any other reply cancels."
    ON_INPUT:
      - IF: input == "yes"
        THEN: book
      - ELSE:
        THEN: kept

  book:
    REASONING: false
    CALL: book_room
      WITH:
        night: night
      AS: booking
    ON_ERROR:
      tool_error:
        THEN: CONTINUE
    SUCCESS_WHEN: booking.status == "confirmed" AND IS_STRING(booking.booking_id)
    ON_SUCCESS:
      RESPOND: "Booked. Your reference is {{booking.booking_id}}."
      THEN: COMPLETE
    ON_FAILURE:
      - IF: booking.status == "declined"
        RESPOND: "The hotel declined the booking. Nothing is booked."
        THEN: COMPLETE
      - ELSE:
        RESPOND: "I cannot confirm the booking. Do not book again. Ask support to check it first."
        THEN: COMPLETE

  kept:
    REASONING: false
    RESPOND: "I did not book anything."
    THEN: COMPLETE

  no_rate:
    REASONING: false
    RESPOND: "I cannot get a rate now. Nothing is booked."
    THEN: COMPLETE
```

| Outcome | Reply |
| ------- | ----- |
| `status: "confirmed"` with a `booking_id` | The booking reference. |
| `status: "declined"` | Nothing is booked. |
| `pending`, no `booking_id`, HTTP error, or timeout | The booking is not confirmed. Check before you book again. |
| Rate lookup fails | Nothing is booked. |

Only `yes`, in any case, books. `Yes.` or `yes please` cancels.

## Retries

Two settings retry a call. They cover different failures.

| Setting | Where | Retries |
| ------- | ----- | ------- |
| `retry` or `retry_policy` | HTTP tool definition | HTTP 429 and 5xx, and connection errors that are safe to repeat. |
| `RETRY` in `ON_ERROR` | `FLOW` step or agent | Errors the call throws. |

An HTTP 500 returned as data does not reach `ON_ERROR`. To retry it, set `retry` on the tool.

If no handler of yours matches, the built-in handler runs a retryable thrown error **one more time**, after 1 second. This also applies to tools that change data.

## Keep side effects safe

- Do not set `retry` or `RETRY` on a tool that creates, charges, sends, or deletes, unless the provider drops duplicates.
- To stop the built-in retry, add a handler without `RETRY`, as in the `book` step:

```yaml
ON_ERROR:
  tool_error:
    THEN: CONTINUE
```

- For providers that accept one, set [`idempotency_header`](/agent-platform/abl/reference/tools#idempotency-header) on the HTTP tool.
- A timeout or lost reply after an HTTP write request leaves the outcome unknown. The platform does not retry it. Check the record before you try again.
- Ask for confirmation before an action you cannot undo.

## Use ON_ERROR with ON_FAILURE

`ON_ERROR` reacts to a thrown error. `ON_FAILURE` routes any failed call. A refusal such as `success: false` does not run `ON_ERROR`.

The order is: the call, then the `ON_ERROR` retries and action, then `ON_RESULT` or `ON_FAILURE`.

| Handler `THEN` on a `CALL` step | What happens |
| ------------------------------- | ------------ |
| `CONTINUE` | `ON_FAILURE` runs. The handler `RESPOND` is not shown to the user. |
| `COMPLETE` | The handler `RESPOND` is sent, then the `ON_FAILURE` text if set. The conversation ends. |
| `ESCALATE` | The handler `RESPOND` is sent and the conversation escalates. `ON_FAILURE` does not run. Add an [`ESCALATE` section](/agent-platform/abl/how-to/escalate-to-human). |
| `RETRY_STEP` | The call does not run again. The handler `RESPOND` is sent, then `ON_FAILURE` runs. Use `RETRY` instead. |

For all handler types and properties, see [ON_ERROR handlers](/agent-platform/abl/reference/lifecycle-and-hooks#on_error-handlers).

## Use ON_RESULT with ON_FAILURE

`ON_RESULT` runs first. When one of its branches matches, `ON_SUCCESS` and `ON_FAILURE` do not run.

| The call | With `ON_FAILURE` present |
| -------- | ------------------------- |
| Error, timeout, HTTP error, or `error` field | `ON_RESULT` skips `ELSE`. A branch with a matching `IF` still runs. |
| `success: false`, a refusal, or `SUCCESS_WHEN` false | `ON_RESULT` `ELSE` still catches it. |

Without `ON_FAILURE`, `ELSE` also catches errors. Never report success in `ELSE`.

## Which steps support these blocks

Use them on `REASONING: false` steps. See [Use REASONING false for predictable steps](/agent-platform/abl/how-to/use-deterministic-flow-steps).

| Step | Success and failure syntax |
| ---- | -------------------------- |
| `CALL` | `SUCCESS_WHEN`, `ON_SUCCESS`, `ON_FAILURE` |
| `PARALLEL` | `ON_SUCCESS`, `ON_PARTIAL`, `ON_FAILURE` |
| `RESOLVE_SIP_DESTINATION` (voice transfer) | `ON_SUCCESS`, `ON_FAILURE` |
| `SECURE_INPUT` (voice payment) | Its own `ON_SUCCESS` and `ON_FAIL` step names, and a different `SUCCESS_WHEN` form |
| `CHECK` | `ON_FAIL` only |
| Step with no call | `ON_SUCCESS` and `ON_FAILURE` are ignored |

`HANDOFF` and `DELEGATE` have a separate `ON_FAILURE` with different values.

## Verification

Point the tools at a test endpoint that you control.

| Test | Expected |
| ---- | -------- |
| Confirmed booking | The reference. One `book_room` call. |
| `status: "declined"` | The declined text. |
| `status: "pending"`, no `booking_id`, or an empty object | The not-confirmed text. |
| HTTP 500 from `book_room` | The not-confirmed text. |
| Timeout from `book_room` | The not-confirmed text. One request at the provider. |
| Timeout from a `GET` `get_rate` tool | Up to three calls, then the no-rate text. |
| Reply `no` at confirmation | No `book_room` call. |

In the trace, check the number of tool calls and the step that runs after each call.

## Production readiness checklist

- Every `CALL` has `ON_SUCCESS` and `ON_FAILURE`, or `ON_RESULT` with `ON_FAILURE`.
- Every call that can refuse has a `SUCCESS_WHEN`.
- Every `ON_FAILURE` block and branch has a `THEN`.
- No failure path or `ELSE` branch reports success.
- Write tools have no retry, or the provider drops duplicates.
- Unknown outcomes tell the user to check before they retry.
- Tests cover refusal, HTTP error, timeout, and empty reply.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The agent reports success after a failure | No `ON_FAILURE`, or `ON_FAIL: step_name`. | Add an `ON_FAILURE` block. |
| The tool runs again on each message | `ON_FAILURE: step_name`, or a block or branch without `THEN`. | Put `THEN` inside the block. |
| A declined request counts as success | No `SUCCESS_WHEN`. | Test the success value. |
| A write runs twice | Built-in retry, tool `retry`, or handler `RETRY`. | See [Keep side effects safe](#keep-side-effects-safe). |
| `RETRY` does nothing on HTTP 500 | The tool returns the error as data. | Set tool `retry`, only if a repeat is safe. |
| The handler message never shows | `THEN: CONTINUE`. | Put the text in `ON_FAILURE`. |
| `ON_FAILURE` never runs | An `ON_RESULT` branch matched first. | Narrow the branches. |

---

{{related}}

- [Use REASONING false for predictable steps](/agent-platform/abl/how-to/use-deterministic-flow-steps)
- [Define step order and entry points](/agent-platform/abl/how-to/define-flow-steps-and-entry)
- [Create a deterministic conversation with FLOW](/agent-platform/abl/how-to/create-deterministic-flow)
- [Escalate to a human](/agent-platform/abl/how-to/escalate-to-human)
