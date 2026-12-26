# Minimize context for privacy and compliance

Use this pattern when a target agent must receive only the data its job requires, for example because of a privacy, payment, or regulatory rule.

To minimize a handoff: set `HISTORY: none`, `PASS` only what the target needs, keep personal data out of `SUMMARY`, and turn on [PII protection](/agent-platform/pii-protection).

`SENSITIVE: true` does not mask a value you pass. `HISTORY: none` does not stop the routing model from repeating earlier messages. Check [what still crosses](#data-that-still-crosses).

## Concept

A handoff is a data boundary. The target agent can receive five things. Each has its own control.

| What can cross | Default | Control |
| -------------- | ------- | ------- |
| Earlier messages | The whole conversation (`full`), unless your project sets another default. | `HISTORY: none` or `HISTORY: summary_only`. |
| The current request | Always sent: the customer's message, or text the routing model writes. | [PII protection](/agent-platform/pii-protection). |
| Field values | `PASS` and `SET` fields, plus [values that travel on their own](#data-that-still-crosses). | Name the fewest fields. |
| The summary | Nothing. | Write fixed text or non-personal values. |
| Stored memory | Nothing through grants. | [Grant only the paths needed](/agent-platform/abl/how-to/grant-memory-access-to-agent), read-only. |

## Minimal working example

A payments router sends a card dispute to a specialist. The route passes the case number, sends no earlier messages, and states the reason in a summary. The router also holds a risk score that the specialist does not need.

Both values are fixed in `ON_START` as stand-ins. In your project, set them from your case and risk tools.

`agents/payments-hub.agent.abl`

```yaml
SUPERVISOR: Payments_Hub
GOAL: "Route payment requests and share the minimum context with each specialist"

BEHAVIOR:
  role: router

INTENTS:
  card_dispute: "The customer disputes a card transaction."

MEMORY:
  session:
    - dispute_id
      TYPE: string
      DESCRIPTION: "Case number of the card dispute."
    - internal_risk_score
      TYPE: number
      DESCRIPTION: "Internal fraud risk score. Never shown to the customer or a specialist model."
      MODEL_VISIBLE: false

ON_START:
  - SET: dispute_id = "D-1001"
  - SET: internal_risk_score = 12

HANDOFF:
  - TO: Card_Dispute_Agent
    WHEN: intent.category == "card_dispute" AND dispute_id IS SET
    PASS: [dispute_id]
    SUMMARY: "Customer wants to add details to dispute {{dispute_id}}."
    HISTORY: none
    RETURN: false
```

`agents/card-dispute-agent.agent.abl`

```yaml
AGENT: Card_Dispute_Agent
GOAL: "Add details to an existing card dispute"

GATHER:
  dispute_id:
    PROMPT: "What is your dispute case number?"
    TYPE: string
    REQUIRED: true
  card_last4:
    PROMPT: "What are the last four digits of the card?"
    TYPE: string
    REQUIRED: true
    SENSITIVE: true
  details:
    PROMPT: "What details do you want to add?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: details IS SET AND card_last4 IS SET
    RESPOND: "I added your details to dispute {{dispute_id}}."
```

## How it works

The specialist's model receives:

- The customer message that triggered the route, or request text the routing model writes.
- `dispute_id` and the summary.
- Its own conversation from then on. Because it gathers a sensitive field, earlier customer messages can show as `[redacted]`.

Its model does not receive the router's earlier messages or `internal_risk_score`. The routing model's request text can still repeat what those messages said.

Its model does see `card_last4` when the customer types it. `SENSITIVE: true` does not hide a value from the agent that collects it.

## Data that still crosses

Check each of these before you treat a route as minimal.

| Data | What happens | What to do |
| ---- | ------------ | ---------- |
| Other caller session values, including `MODEL_VISIBLE: false` ones | The target holds a copy. If any target text names one, such as `{{internal_risk_score}}`, the target model sees it. | Never name it in target agents. |
| `user`, `gender`, `location`, `conversationSummary` | Reach the target model without `PASS`. | Do not store sensitive data under these names. |
| `SENSITIVE` field in `PASS`, `CONTEXT.set`, or `SUMMARY`, local or remote target | The target receives the **real value**. | Do not use sensitive fields there. |
| Request text the routing model writes | It can repeat earlier messages, even with `HISTORY: none`. | Turn on PII protection. Check the specialist call. |
| Replies from a specialist that gathers a sensitive field | The router and later agents can receive them, including any value the reply repeats. The specialist's customer messages are held back. | Tell the specialist not to repeat sensitive values. |

## What `SENSITIVE` and PII protection do

| Control | Protects | Does not protect |
| ------- | -------- | ---------------- |
| `SENSITIVE: true` on a `GATHER` field | Redacts earlier customer messages in the history sent to the target. | `PASS`, `CONTEXT.set`, `SUMMARY`, the current message, replies that repeat the value, the collecting agent's own model. |
| `MODEL_VISIBLE: false` on session memory | Hides the value from the owning agent's model. | A target that names the value. |
| [PII protection](/agent-platform/pii-protection) | Replaces detected values, such as card numbers, emails, and phone numbers, with tokens in messages and context. | Values it does not detect. Names and short digit strings can stay readable. |

Fields of `TYPE: password` or `passcode` also count as sensitive.

Some secret-like field names, such as `password`, `pin`, or `cvv`, show as `[REDACTED]` in the target prompt. This depends on the name, not on `SENSITIVE`. Do not rely on it.

## Common variations

### Use `summary_only`

This is a section snippet. Replace the router's `HANDOFF` section with it.

```yaml
HANDOFF:
  - TO: Card_Dispute_Agent
    WHEN: intent.category == "card_dispute" AND dispute_id IS SET
    PASS: [dispute_id]
    SUMMARY: "Customer wants to add details to dispute {{dispute_id}}."
    HISTORY: summary_only
    RETURN: false
```

In this route, `summary_only` and `none` give the same result: no earlier messages, and the summary reaches the target. `summary_only` states your intent. See [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff).

### Delegate instead of handoff

A `DELEGATE` has no `HISTORY` setting and sends no earlier messages. The sub-agent still receives:

- The `INPUT` values.
- A request text. The model writes it, or a flow sends the current customer message.
- `user`, `gender`, `location`, and `conversationSummary`, which reach its prompt.
- Other caller session values, which its model sees only if the sub-agent names them.

See [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result).

### Hand off to a remote agent

A remote agent receives the authorized fields, the current request text, and the history you select. Use `none` or a small window. See [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

## Verification

1. Validate both files. Expect no errors and no warnings.
2. In a test conversation, type: `My card is 4111 1111 1111 1111.`
3. Then type: `I want to dispute a charge.`
4. In the trace, find the specialist's two `llm_call` events: value extraction and reply. Read `systemPrompt` in both and `messages` in the reply call. The trace masks `messages` in the extraction call.
5. Expect `dispute_id` and the summary. Expect no card number and no risk score. The routing model's request text can differ between runs, so repeat the test.
6. Change the route to `HISTORY: full` and repeat in a new session. Expect the card number, or its token with PII protection on. Revert the change.
7. With PII protection on, type an email address in the dispute message. Expect the specialist call not to contain the address.

Do not rely on the `handoff` trace event alone. It does not list the `PASS` values.

## Production readiness checklist

- Each route sets `HISTORY` on purpose. Routes for regulated data use `none` or `summary_only`.
- Each `PASS` list holds only fields the target needs, and no sensitive field.
- No `SUMMARY` or `CONTEXT.set` uses a personal or sensitive value.
- No target agent names a caller value it must not see.
- PII protection is on, and tested with your own data types.
- Each specialist model call was checked in a trace.
- Memory grants are read-only unless the target must write.
- A reviewer approved each route that sends `full`.
- Trace retention follows your data policy.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Leaving `HISTORY` unset | The default is usually `full`. | Set `HISTORY` on each route. |
| Expecting `HISTORY: none` to send nothing the customer typed | The current message still goes. | Turn on PII protection. |
| Trusting `SENSITIVE: true` to mask a handoff | `PASS`, `CONTEXT.set`, and `SUMMARY` send the real value. | Keep sensitive fields out of all three. |
| Trusting `MODEL_VISIBLE: false` across a handoff | It applies to the owning agent. | Do not name the value in the target. |
| Waiting on a `GATHER` field of a `SUPERVISOR` | The value is not collected, so the route never fires. | Set the value before routing, or gather it in an `AGENT` that hands off. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The route never fires | `WHEN` waits for a value the router does not have. | The trace shows the handoff blocked with `condition_false`. |
| The target knows earlier messages | The route uses `full` or has no `HISTORY`. | The `HISTORY` line. |
| The target prompt shows a field you did not pass | It travels on its own, or a target text names it. | The target's `GOAL` and other text. |
| A sensitive value appears in the target prompt | It is in `PASS`, `CONTEXT.set`, or `SUMMARY`, or the request text or a reply repeats it. | Those lines and the model calls. |
| A secret appears in a trace | Traces include model calls. | PII protection and trace retention. |

## Related HowTos

- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff)
- [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Package context for a human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
