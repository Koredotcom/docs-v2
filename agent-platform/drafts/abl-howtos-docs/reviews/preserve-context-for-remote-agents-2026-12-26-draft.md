# Preserve context when calling remote agents

Use a `HANDOFF` with `LOCATION: remote`. Name the values in `PASS`, write a `SUMMARY`, set `HISTORY`, and guard the route against repeat calls. The remote agent receives an A2A message.

## Concept

A remote agent runs outside your project. It cannot read your memory, and the platform cannot fill its `GATHER` fields. It gets only what you send. Treat every value as data that leaves your platform.

| The remote agent receives | What controls it |
| ------------------------- | ---------------- |
| A message | See [When the call happens](#when-the-call-happens). |
| Earlier messages | `HISTORY`: `full` (default, unless the project sets another), `last_n`, `auto`, `summary_only`, or `none`. |
| Field values and summary | `PASS`, `SET`, and `SUMMARY`. A model-picked route can also add values, for example inferred `GATHER` fields. |
| Stored memory | `memory_grants`. |
| Added automatically | The calling agent's name, the detected intent, session and trace IDs, and any channel message metadata. |
| Added automatically, if present | `conversationSummary`, `user`, `gender`, and `location`. |

Use `HANDOFF`, not `DELEGATE`. A `DELEGATE` to a remote agent fails with `Agent not found`.

## Minimal working example

An intake agent collects a transaction ID and sends it to a partner fraud service.

Replace the endpoint with your partner's. Register `Partner_Fraud_Service` as an external agent to add credentials. The registered endpoint replaces `ENDPOINT`.

```yaml
AGENT: Fraud_Intake
GOAL: "Collect the disputed transaction and get a partner fraud review"

MEMORY:
  session:
    - review_done

GATHER:
  transaction_id:
    PROMPT: "Which transaction do you not recognize?"
    TYPE: string
    REQUIRED: true

HANDOFF:
  - TO: Partner_Fraud_Service
    WHEN: transaction_id IS SET AND review_done IS NOT SET
    PASS: [transaction_id]
    SUMMARY: "Customer disputes transaction {{transaction_id}}."
    HISTORY:
      mode: last_n
      count: 4
    LOCATION: remote
    ENDPOINT: "https://fraud.partner.example.com/a2a"
    PROTOCOL: a2a
    RETURN: true
    ON_RETURN:
      SET:
        review_done: "yes"
    ON_FAILURE: RESPOND "The fraud service is unavailable. Send another message to try again."
```

Keep the `review_done` guard. Without it, every later customer message calls the partner again.

## How it works

### When the call happens

1. `GATHER` collects `transaction_id`.
2. The model can call the route on that turn and write the message.
3. If it does not, the rule fires on the next customer message and sends that message, even an unrelated one.
4. The remote reply goes to the customer. `ON_RETURN` sets `review_done`.

To send values from a routing agent, use `AGENT`, not `SUPERVISOR`. A `SUPERVISOR` ignores `GATHER`, so a route that waits for a gathered value never fires.

### What happens on failure

| Call mode | When it applies | If the call fails |
| --------- | --------------- | ----------------- |
| Waiting | The default. The turn waits for the reply, up to 30 seconds. | `ON_FAILURE` replies. |
| Streaming | The partner advertises streaming and your channel streams. | `ON_FAILURE` does not run. The customer sees `I was unable to complete the response. Please try again.` Partner text can appear first. |
| Async | `ASYNC: true`. | See [Run the remote agent asynchronously](#run-the-remote-agent-asynchronously). |

A failed waiting or streaming call leaves `review_done` empty, so a later message calls the partner again. With `ON_FAILURE`, the agent can add its own reply after yours.

### What history carries

History is sent as stored, including personal data in messages. `SENSITIVE: true` does not mask a collected value: it still goes in `PASS` and in history. Only some earlier replies to a sensitive field appear as `[redacted]`.

`last_n` counts the current message, so `count: 4` sends three earlier ones.

`HISTORY: none` removes earlier messages. The message and summary can still carry earlier content.

### When the remote agent asks a question

If the remote task returns `input-required`, the customer's next message goes to the remote agent. It carries the same context and no history.

### Handoff guardrails

In testing, a `kind: handoff` guardrail with `action: block` stopped the call and ran `ON_FAILURE`. A plain `action: redact` guardrail did not change what was sent. A check that failed to evaluate let the call through. Do not rely on a handoff guardrail to protect data.

## Common variations

### Send no history

In the minimal example, replace the `HISTORY` block with this line:

```yaml
    HISTORY: none
```

`summary_only` also sends no messages. `auto` sends none when the route has a summary, and the last 5 messages otherwise. Routes picked directly by the execution pipeline send the last 5 even with a summary.

### Map values from the remote reply

The remote agent returns a `returnValues` object in an A2A `data` part. It can sit in the reply message, the task status message, or an artifact:

```json
{ "kind": "data", "data": { "returnValues": { "verdict": "confirmed_fraud" } } }
```

Add `fraud_verdict` to `MEMORY`, then map it. This is a section snippet:

```yaml
    ON_RETURN:
      MAP:
        verdict: fraud_verdict
      SET:
        review_done: "yes"
```

- The left side of `MAP` is the remote key. The right side is your variable.
- `SET` can also read `result.verdict`.
- A text-only reply fills nothing, with no error.
- The compiler cannot check remote key names. Agree on them with the partner.
- Send text with the data. A data-only reply shows `The remote agent completed without returning a response.`

### Hand off permanently

Set `RETURN: false` when the remote agent owns the rest of the conversation. After it completes, the conversation ends.

### Run the remote agent asynchronously

Use this for tasks longer than 30 seconds, the waiting-call limit. `TIMEOUT` does not extend that limit. Add these lines to the route:

```yaml
    ASYNC: true
    TIMEOUT: 3600
```

This is an illustrative fragment.

- The remote agent must advertise push notifications, and your platform must have async processing enabled. Otherwise `ON_FAILURE` runs.
- The customer first sees a message that the request was submitted.
- `TIMEOUT` is in seconds, default 300, capped at a platform maximum. Do not write `ASYNC_TIMEOUT`: it is ignored.
- If the submission fails, the customer sees the generic error and `ON_FAILURE` does not run.
- A failed or timed-out task still runs `ON_RETURN`, not `ON_FAILURE`. The guard is set and nothing retries. The customer can see `Remote handoff failed.` or `Remote handoff timed out.`
- The result carries text only. Do not use `MAP` with an async route.

### Share a stored value

See [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent). Grant only what the partner needs.

## Verification

1. Validate the agent. Expect no errors.
2. Say you see an unknown charge, then give the transaction ID.
3. In the trace, find `a2a_invocation_envelope`. If it is missing, send one more message.
4. Check `contextKeys`: `transaction_id`, `_handoff_summary`, and `handoff_from`. It can also list `_handoff_route_message` and `_handoff_route_source`.
5. Check `a2a_mode_resolved` for the call mode. In the partner's logs, check the message text and history.
6. After the reply, send another message. Expect no new `a2a_invocation_envelope` event.
7. In a new session, make the endpoint unreachable. Expect the `ON_FAILURE` reply and a `handoff_failure` event.
8. If the partner streams, make it return an error. Expect the generic error, not your `ON_FAILURE` text.

## Production readiness checklist

- The endpoint uses HTTPS and is registered with credentials.
- A data-sharing agreement covers messages, history, and context.
- Every remote route sets `HISTORY`.
- Every returning route has a guard against repeat calls.
- `PASS` holds only what the partner needs.
- `SUMMARY` names the case, not the person.
- `ON_FAILURE` gives the customer a next step. The generic error is acceptable if the partner streams.
- Repeat calls are safe for the partner.
- Tests cover success, an unreachable partner, a slow partner, a rejected task, and a follow-up message.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| No repeat guard | The `WHEN` rule stays true after the reply. | Set a flag in `ON_RETURN`. |
| Using `SUPERVISOR` with `GATHER` | It looks like a router. | Use `AGENT`. |
| Leaving `HISTORY` unset | The default is `full`. | Set `HISTORY`. |
| Treating `SENSITIVE` as a send filter | It does not mask passed values. | Do not pass the value. Use `HISTORY: none`. |
| Using `DELEGATE` | It looks like a service call. | Use `HANDOFF`. |
| Expecting `TIMEOUT` to extend a waiting call | It applies to `ASYNC: true`. | Use `ASYNC: true`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The route never fires | `SUPERVISOR` with `GATHER`, or a missing value. | The `handoff_condition_check` event. |
| The partner is called again and again | No repeat guard, or each call fails. | `WHEN`, `ON_RETURN`, and `handoff_failure`. |
| `remote_target_unsafe` | The endpoint failed the safety check. | The endpoint URL. |
| `remote_task_failed` | The partner rejected or failed the task. | The partner's logs. |
| `remote_exception` | Unreachable, or slower than 30 seconds. | The endpoint. |
| `remote_exception` with `A2A_HTTP_401` | The partner rejected the credentials. | The external agent registration. |
| Generic error instead of your `ON_FAILURE` text | Streaming partner, or a failed async submission. | `a2a_mode_resolved`, and `handoff_progress` with `failed`. |
| `remote_mode_unavailable` | `ASYNC: true` without push notifications or async processing. | The `a2a_mode_resolution_failed` event. |
| Mapped values stay empty | No `returnValues`, different key names, or an async route. | `mappedFields` in `handoff_return_handler`. |
| The partner gets too much history | `full` or no `HISTORY`. | The `HISTORY` setting. |

## Related HowTos

- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Transfer control permanently to another agent](/agent-platform/abl/how-to/terminal-agent-handoff)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
