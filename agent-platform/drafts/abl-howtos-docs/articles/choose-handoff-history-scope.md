# Pass full, recent, or no conversation history

Set `HISTORY` on each handoff route. It controls which earlier messages the target agent receives.

## Concept

| `HISTORY` value | Earlier messages the target receives |
| --------------- | ------------------------------------ |
| `full` | All of the calling agent's conversation. This is the default. |
| `last_5`, or `mode: last_n` with `count: 5` | The most recent 5 messages. |
| `none`, `last_0`, or `count: 0` | None. |

The target also gets the current request, even with `none`. The router's model can reword or shorten it. With `none`, that text is the only message the target gets, so details such as an order number can be lost.

`summary_only` and `auto` also exist. See [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy).

Set `HISTORY` on every route. If you omit it, the target gets `full`, or your project default if your deployment sets one.

`HISTORY` controls messages only. `PASS` and `SET` still send field values with `none`. See [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents).

## Minimal working example

A retail router has three specialists. Order status needs only the current request. Returns needs recent context. Complaints need the whole story.

The specialists are short stand-ins. Each one takes its fields from the current request, or asks for them. Do not count on earlier messages to fill a field. To send values collected earlier, use `PASS`. Replace the stand-ins with your agents.

`agents/retail-hub.agent.abl`

```yaml
SUPERVISOR: Retail_Hub
GOAL: "Route retail requests and give each specialist the amount of history it needs"

BEHAVIOR:
  role: router

INTENTS:
  order_status: "Where an order is, or when it arrives."
  return_item: "Returns, exchanges, or refunds."
  complaint: "A complaint about service, product quality, or a past experience."

HANDOFF:
  - TO: Order_Status_Agent
    WHEN: intent.category == "order_status"
    HISTORY: none
    RETURN: false

  - TO: Returns_Agent
    WHEN: intent.category == "return_item"
    HISTORY:
      mode: last_n
      count: 6
    RETURN: false

  - TO: Complaint_Agent
    WHEN: intent.category == "complaint"
    HISTORY: full
    RETURN: false
```

`agents/order-status-agent.agent.abl`

```yaml
AGENT: Order_Status_Agent
GOAL: "Report the status of one order"

GATHER:
  order_id:
    PROMPT: "What is your order number?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: order_id IS SET
    RESPOND: "Order {{order_id}} is on its way."
```

`agents/returns-agent.agent.abl`

```yaml
AGENT: Returns_Agent
GOAL: "Start a return for one order"

GATHER:
  order_id:
    PROMPT: "What is your order number?"
    TYPE: string
    REQUIRED: true
  return_reason:
    PROMPT: "Why do you want to return the item?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: order_id IS SET AND return_reason IS SET
    RESPOND: "I noted your return request for order {{order_id}}."
```

`agents/complaint-agent.agent.abl`

```yaml
AGENT: Complaint_Agent
GOAL: "Record a complaint using the customer's own account of events"

GATHER:
  order_id:
    PROMPT: "What is your order number?"
    TYPE: string
    REQUIRED: false
  desired_outcome:
    PROMPT: "What outcome do you want?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: desired_outcome IS SET
    RESPOND: "I noted your complaint and your requested outcome."
```

If no route matches, the router asks the customer for more detail. These routes use `RETURN: false`, so the conversation ends when the specialist completes. Later messages get "This conversation has been completed."

## How it works

- **The count is in messages, not customer turns.** A reply is one message. A tool call and its result are two. The customer's current message counts too.
- **Tool calls stay whole.** A tool call and its result are kept or dropped together. If they do not fit, the runtime skips them and can take older messages instead. If they are the newest messages and the count is 1, the target gets no earlier messages.
- **`full` includes more customer turns.** It adds messages that earlier child agents handled. It skips children that collect a sensitive field, such as a PIN.
- **Remote targets** get the same window. With `full`, they do not get the turns from earlier child agents. See [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

### Route back to a waiting agent

With `RETURN: true`, a target can still be waiting when the router selects it again. It keeps its own history, and:

| `HISTORY` value | What the runtime adds |
| --------------- | --------------------- |
| `full` | The caller's messages that the target missed. |
| `last_n` | The most recent of those missed messages, up to the count. |
| `none` | No missed messages. The target can still see the caller's reply to the target's last message. |

### What the caller keeps

`HISTORY` limits what the target receives. Do not use it to keep target replies out of the caller: replies can join the caller's conversation even with `none`. To copy the customer's messages to the target back to the caller, see [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff).

## Values that fail

Check compile warnings. Several mistakes do not stop the build, and the target gets the default, usually `full`.

| You write | Result |
| --------- | ------ |
| `HISTORY: recent` | Warning. Default applies. |
| `HISTORY: last_n` with no number | Warning. Default applies. |
| `HISTORY: { mode: last_n, count: 6 }` on one line | Warning. Default applies. Use the indented block. |
| `count: -2` | Warning. Default applies. |
| `HISTORY:` in uppercase inside `CONTEXT` | Warning. The key is ignored. Write `history:`. |
| Block with no `mode` | Error `E329`. |
| Block with `mode: recent` | Error `E330`. |
| `mode: last_n` with no `count` | Error `E331`. |
| Any other key in the block, such as `size` | Error `E328`. |
| `HISTORY:` inside `ON_RETURN` | Warning `W326`. It still sets what the target receives. |

Case and quotes in the value do not matter: `FULL` and `"none"` work.

## Common variations

### Write the window in a CONTEXT block

This snippet replaces the returns route in the router. Write `history` in lowercase.

```yaml
HANDOFF:
  - TO: Returns_Agent
    WHEN: intent.category == "return_item"
    CONTEXT:
      history: last_3
    RETURN: false
```

### Send no history but brief the target

Add a `SUMMARY` to a `none` route. See [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff).

### Send full history

Use `full` when the target needs the customer's exact words, such as for a dispute. First check [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

## Verification

1. Compile all four files. Expect no errors or warnings.
2. In a new conversation, send two unrelated messages, then "Where is order ORD-20931?". In the trace, open the model call whose system prompt starts with `You are Order_Status_Agent`. Expect one message: the request.
3. In a new conversation, send four messages, then ask for a return. Open the same kind of call for `Returns_Agent`. Expect the last 6 messages, ending with your return request. If the router reworded the request, you also see an internal boundary line and the new wording.
4. In a new conversation, send four messages, then complain. Expect `Complaint_Agent` to get the whole conversation.

An agent with fields first makes an extraction call. That call shows one message and does not show the window.

## Production readiness checklist

- Every route sets `HISTORY`.
- Requests that match no route have a fallback or escalation path.
- The build has no `HISTORY` warnings.
- Each target works with only the history its route sends.
- Each `none` or `last_n` target gets the facts it needs through `PASS`, `SUMMARY`, or its own questions.
- You reviewed every `full` route for personal data.
- Tests cover conversations longer and shorter than the window.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Omitting `HISTORY` and expecting a short window. | The default is `full`. | Set it on every route. |
| Ignoring a compile warning. | The build still succeeds. | Fix it. The route may be sending `full`. |
| Counting customer turns. | The count looks like turns. | Count messages, including replies and tool calls. |
| Expecting `none` to hide the current request. | `none` sounds like nothing. | The target always gets it. |
| Using `none` with no other context. | The target starts blind. | Add `PASS` fields or a `SUMMARY`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The target knows everything the customer said. | No `HISTORY`, or a value that falls back to the default. | `CONFIGURATION_INVALID_VALUE` or `CONFIGURATION_UNKNOWN_KEY` warnings. |
| The target knows nothing from earlier. | The route sends `none`, `last_0`, or `count: 0`. | The `HISTORY` value. |
| The target gets fewer messages than the count. | Short conversation, or a tool call was skipped with its result. | The caller's messages. |
| The target asks for a detail the customer just gave. | The route sends `none` and the router reworded the request. | The message the target received. |
| A waiting target did not get new messages. | The route sends `none`. | The `HISTORY` value. |
| Compile fails with `E328` to `E331`. | The `HISTORY` block is not valid. | [Values that fail](#values-that-fail). |

## Related HowTos

- [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy)
- [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff)
- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
