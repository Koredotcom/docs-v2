# Choose the right history strategy for handoff

Use this pattern when you must pick between `full`, `last_N`, `summary_only`, `auto`, and `none` for a handoff route.

## Concept

Give each target the least history that still lets it do its job. More history adds context, token cost, and data exposure.

| Choose | When | The target receives |
| ------ | ---- | ------------------- |
| `none` | `PASS` fields carry everything it needs. | No conversation history. |
| `summary_only` | It needs the reason, not the words. | Your `SUMMARY`. No conversation history. |
| `last_N` | It needs the recent exchange. | The last N messages. |
| `full` | It needs the customer's exact words. | The whole conversation. |
| `auto` | A summary is enough, and recent messages are an acceptable fallback. | The summary, or the last 5 messages. |

Three rules apply to every route:

- No setting means `full`. A misspelled value, such as `last5`, also means `full`.
- The target receives the current request, or a message the model writes in its place. That message can repeat earlier details, even with `none`.
- A `SUMMARY` reaches the target with every strategy. For `none`, leave `SUMMARY` out.

`last_N` counts messages: customer, agent, the current one, tool calls, and tool results. Without tool calls, `last_5` is the request plus two earlier exchanges.

For the syntax of each value, see [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope). For summaries, see [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff).

## Minimal working example

A care router has four specialists, each with its own strategy.

| Route | Strategy | Reason |
| ----- | -------- | ------ |
| Fraud | `summary_only` | The brief is enough. Earlier messages stay with the router. |
| Loan | `auto` | A summary is enough, and a short window is an acceptable fallback. |
| Complaint | `full` | The specialist must read the customer's exact words. |
| Address change | `none` | The customer reference is all it needs. |

The router is an `AGENT`, not a `SUPERVISOR`, because a `SUPERVISOR` does not collect `GATHER` fields.

`agents/care-hub.agent.abl`

```yaml
AGENT: Care_Hub
GOAL: "Route care requests and choose a history strategy for each specialist"

INTENTS:
  card_fraud: "Unrecognized card transactions or a lost card."
  loan_question: "Questions about a loan balance or terms."
  complaint: "A complaint about service or a past experience."
  address_change: "A change of postal address."

MEMORY:
  session:
    - customer_ref
      TYPE: string
      DESCRIPTION: "Customer reference number."

GATHER:
  customer_ref:
    PROMPT: "What is your customer reference number?"
    TYPE: string
    REQUIRED: true

HANDOFF:
  - TO: Fraud_Agent
    WHEN: intent.category == "card_fraud" AND customer_ref IS SET
    PASS: [customer_ref]
    SUMMARY: "Customer {{customer_ref}} reports card fraud."
    HISTORY: summary_only
    RETURN: false

  - TO: Loan_Agent
    WHEN: intent.category == "loan_question" AND customer_ref IS SET
    PASS: [customer_ref]
    SUMMARY: "Customer {{customer_ref}} has a loan question."
    HISTORY: auto
    RETURN: false

  - TO: Complaint_Agent
    WHEN: intent.category == "complaint"
    PASS: [customer_ref]
    HISTORY: full
    RETURN: false

  - TO: Address_Agent
    WHEN: intent.category == "address_change" AND customer_ref IS SET
    PASS: [customer_ref]
    HISTORY: none
    RETURN: false
```

`agents/fraud-agent.agent.abl`

```yaml
AGENT: Fraud_Agent
GOAL: "Handle card fraud reports"

GATHER:
  customer_ref:
    PROMPT: "What is your customer reference number?"
    TYPE: string
    REQUIRED: true
  detail:
    PROMPT: "Tell me more about the request."
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: detail IS SET
    RESPOND: "I recorded your request for customer {{customer_ref}}."
```

Create `Loan_Agent`, `Complaint_Agent`, and `Address_Agent` from the same file. Change the `AGENT` and `GOAL` lines.

Variable sources:

- The router gathers `customer_ref`, and each route passes it.
- Each specialist gathers `detail`.

## How it works

The runtime picks the strategy when it hands off:

1. It uses the route's `HISTORY`.
2. If the route has none, it uses `full`.

`auto` sends the summary only when both are true:

- The route has a non-empty `SUMMARY`.
- The target uses a model: a reasoning agent, or a flow with a reasoning step or a `GATHER` field that a model extracts.

Otherwise `auto` sends the last 5 messages. It also sends the last 5 when a pipeline short-circuit starts the handoff.

`HISTORY` controls conversation messages. `PASS` fields reach the target under every strategy.

With `RETURN: true`, the strategy also affects the return:

- `full` and `last_N` copy the specialist's replies to the router.
- `summary_only` returns only the final reply.
- `none` copies all replies from a reasoning specialist, but only the final reply from a `FLOW` specialist with no model.
- `auto` behaves as the value it resolved to (`summary_only` or `last_N`).
- A resumed specialist reads the messages it missed, under the same strategy.

For remote targets, see [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

## Common variations

### Pair a short window with a summary

Use `last_5` with a `SUMMARY` when the target needs the brief and the latest exchange.

```yaml
HANDOFF:
  - TO: Loan_Agent
    WHEN: intent.category == "loan_question" AND customer_ref IS SET
    PASS: [customer_ref]
    SUMMARY: "Customer {{customer_ref}} has a loan question."
    HISTORY: last_5
    RETURN: false
```

Section snippet. Replace only the `- TO: Loan_Agent` entry in the router.

### Raise the strictness for regulated data

Move a route from `full` to `summary_only` or `none` when earlier messages can hold personal or payment data. This does not protect the current request, or a message the model writes in its place. See [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

### Delegates have no history setting

A `DELEGATE` sub-agent receives no conversation history. It receives `INPUT` fields, fields the model adds, and some session values. Map what it needs in `INPUT`. See [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result).

## Verification

1. Validate all five files. Expect no errors and no warnings.
2. Start a new session for each route. Give your customer reference, send two unrelated messages, then send the request.
3. In the trace, check that the `handoff` event names the right `to` agent.
4. Open the specialist's reply `llm_call` event (`operationType` is `response_gen`), not the entity extraction call. If it has no messages or system prompt, your traces do not keep them.
   - Fraud, Loan, and Address change: expect one message, the request or the model's rewording of it.
   - Complaint: expect the earlier messages too.
   - In the system prompt, expect your reference number. For Fraud and Loan, also expect `_handoff_summary`.
5. Skip the customer reference. Expect no route that requires it, and a `handoff_condition_check` with a false result if the model tries one.

## Production readiness checklist

- Each route states `HISTORY`, spelled correctly.
- Your team reviewed why each route has its strategy.
- Each `summary_only` and `auto` route has a `SUMMARY`.
- Routes that handle personal or payment data do not use `full` without a documented reason.
- Each target passes its tests with exactly the history it receives.
- Tests cover a long conversation and a blocked route.
- You want the conversation to end when a specialist completes. With `RETURN: false`, later messages get "This conversation has been completed."

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Leaving every route on the default | The default works in a demo. | Choose a strategy per route. |
| Expecting `none` to hide the current request | "None" sounds like nothing. | Protect sensitive input separately. |
| Using `none` with a `SUMMARY` | The summary looks like history. | Remove the `SUMMARY`. It is still sent. |
| Using `auto` and assuming the summary always wins | `auto` can fall back to 5 messages. | Use `summary_only` when you need only the summary. |
| Using `summary_only` with no `SUMMARY` | The route looks complete. | Add a `SUMMARY`. The compiler warns you. |
| Using `none` with no `PASS` fields | History seems optional. | Pass the fields the target needs. |
| Using `full` to avoid design work | It never loses context. | Decide what the target needs. Send that. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The target sees the whole conversation | `HISTORY` is missing or misspelled. | The `HISTORY` value and the validation warnings. |
| The router never hands off | A `WHEN` field is empty. A `SUPERVISOR` does not collect `GATHER` fields. | The `handoff_condition_check` trace event. |
| The target repeats a question the customer answered | The strategy hides the answer, and `PASS` does not carry it. | The strategy and the `PASS` list. |
| The target knows data that you excluded | The data is in the current request, `SUMMARY`, or `PASS`. | All three. |
| `auto` behaves differently across routes | A route has no `SUMMARY`, or a target uses no model. | The route and the target. |
| Every message gets "This conversation has been completed." | A specialist completed on a `RETURN: false` route. | Use `RETURN: true` if the router must continue. |
| Token use is high on one route | The route sends `full` on a long conversation. | The strategy and the conversation length. |

## Related HowTos

- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
- [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff)
- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
