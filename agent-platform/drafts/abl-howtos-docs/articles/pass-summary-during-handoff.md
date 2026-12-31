# Pass a conversation summary during handoff

Add `SUMMARY` to a `HANDOFF` route to brief the target agent. Add `HISTORY: summary_only` to send no earlier messages.

```yaml
SUMMARY: "Customer on account {{account_id}} disputes a charge of {{disputed_amount}}."
HISTORY: summary_only
```

## Concept

You write the summary. The platform does not generate it. At handoff, the runtime fills the `{{variables}}` with the calling agent's values. The target model reads the result as `_handoff_summary`.

| You write | The target receives |
| --------- | ------------------- |
| `SUMMARY` and `HISTORY: summary_only` or `none` | The summary. No earlier messages. |
| `SUMMARY` and no `HISTORY` | The summary and the whole conversation. `full` is the default unless your project sets another. |
| `SUMMARY` and `HISTORY: auto` | The summary only, if the target uses a model. Otherwise the summary and the last 5 messages (default; your project can set another number). |
| `HISTORY: summary_only` and no `SUMMARY` | No summary and no earlier messages. The compiler warns. |

The target also gets the `PASS` fields and the request the router forwards. The router model can reword or shorten that request.

With `summary_only`, the forwarded request can be only the last answer, such as "$42". Put the customer's goal in the summary. State who the customer is, what they want and what is done.

To choose a history setting, see [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy).

## Minimal working example

A billing router collects the account number and the disputed amount. It sends a one-line brief.

The router is an `AGENT`, not a `SUPERVISOR`. A `SUPERVISOR` does not collect `GATHER` fields by default, so these routes never run.

`agents/billing-hub.agent.abl`

```yaml
AGENT: Billing_Hub
GOAL: "Route billing requests and brief the specialist with a short summary. For a dispute, ask for the disputed amount before you route."

INTENTS:
  dispute: "The customer disputes a charge."
  payment_plan: "The customer wants to split a balance into payments."

GATHER:
  account_id:
    PROMPT: "What is your account number?"
    TYPE: string
    REQUIRED: true
  disputed_amount:
    PROMPT: "How much is the disputed charge?"
    TYPE: string
    REQUIRED: false

HANDOFF:
  - TO: Dispute_Agent
    WHEN: intent.category == "dispute" AND account_id IS SET AND disputed_amount IS SET
    PASS: [account_id, disputed_amount]
    SUMMARY: "Customer on account {{account_id}} disputes a charge of {{disputed_amount}}."
    HISTORY: summary_only
    RETURN: false

  - TO: Payment_Plan_Agent
    WHEN: intent.category == "payment_plan" AND account_id IS SET
    CONTEXT:
      pass: [account_id]
      summary: |
        Customer on account {{account_id}} asks for a payment plan.
        Identity is already verified in this session.
      history: auto
    RETURN: false
```

`disputed_amount` is optional so that payment-plan customers do not need it. The dispute route still requires it in `WHEN`.

The two specialists are short stand-ins. Replace them with your agents.

`agents/dispute-agent.agent.abl`

```yaml
AGENT: Dispute_Agent
GOAL: "Open a billing dispute using the context from the router"

GATHER:
  account_id:
    PROMPT: "What is your account number?"
    TYPE: string
    REQUIRED: true
  disputed_amount:
    PROMPT: "How much is the disputed charge?"
    TYPE: string
    REQUIRED: true
  dispute_reason:
    PROMPT: "Why do you dispute this charge?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: dispute_reason IS SET
    RESPOND: "I opened a dispute for {{disputed_amount}} on account {{account_id}}."
```

`agents/payment-plan-agent.agent.abl`

```yaml
AGENT: Payment_Plan_Agent
GOAL: "Set up a payment plan"

GATHER:
  account_id:
    PROMPT: "What is your account number?"
    TYPE: string
    REQUIRED: true
  installments:
    PROMPT: "How many monthly payments do you want?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: installments IS SET
    RESPOND: "I set up {{installments}} payments for account {{account_id}}."
```

The router collects `account_id` and `disputed_amount`. `PASS` copies them. The specialists collect `dispute_reason` and `installments`.

## How it works

1. The router model picks a route and sets `intent.category` to a name from `INTENTS`. The runtime checks `WHEN`.
2. The runtime fills each `{{variable}}` with the router's value. A missing value becomes empty text, with no error.
3. The runtime adds the result to the target's context as `_handoff_summary`.
4. The runtime applies `HISTORY`.

When things fail:

| Case | Result |
| ---- | ------ |
| A `WHEN` value is missing | No handoff. The router stays active. |
| No route matches | The router keeps the conversation. |
| The specialist errors after the handoff (`RETURN: false`) | The customer gets an error message. The conversation does not go back to the router. |

For requests that need a person, add an escalation path. See [Package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context).

Rules for the summary:

- Only the route sets `_handoff_summary`. The routing model cannot.
- Guard every variable in `WHEN`. Without `disputed_amount IS SET`, the target reads "disputes a charge of ."
- Write multi-line text as `summary: |` inside `CONTEXT:`. `SUMMARY: |` on the route sends only the `|` character, and the compiler does not warn.
- Variables can also use values from `set` inside `CONTEXT:`.
- On a `DELEGATE`, `SUMMARY` means `PURPOSE`. It does not send `_handoff_summary`.

A target "uses a model" if it has no `FLOW`, or its `FLOW` has a reasoning step or model-based extraction. `auto` also sends recent messages (5 by default) when a pipeline short-circuit triggers the handoff.

A scripted `FLOW` target can show the text with `RESPOND: "{{_handoff_summary}}"`. The validator warns that nothing produces this variable. It still resolves at runtime.

## Common variations

### Summary with recent messages

Add recent messages when the target needs the customer's exact words. `last_5` includes the current message. It equals `mode: last_n` with `count: 5` in a `history` block inside `CONTEXT:`.

```yaml
HANDOFF:
  - TO: Dispute_Agent
    WHEN: intent.category == "dispute" AND account_id IS SET AND disputed_amount IS SET
    PASS: [account_id, disputed_amount]
    SUMMARY: "Customer on account {{account_id}} disputes a charge of {{disputed_amount}}."
    HISTORY: last_5
    RETURN: false
```

Use it with the router `GATHER` fields from the minimal example.

### Summary on a returnable handoff

A child that returns control also gets the summary. State the one job it must finish. See [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff).

### Fixed text

A summary can state a fact with no variables, such as "Identity is already verified in this session." Do not use it to grant permissions or skip checks. The target must verify any fact that affects authorization.

## Verification

1. Validate the project. Expect no errors or warnings.
2. Send "I want to dispute a charge". Give the account number and amount when asked.
3. Expect a `handoff` trace event with `to: Dispute_Agent`.
4. In the target's model call trace, find `_handoff_summary` with both values filled.
5. Expect `Dispute_Agent` to ask only for the dispute reason. Answer it. Expect "I opened a dispute for … on account …".
6. In a new session, ask for a payment plan. Expect the summary and no earlier messages.

Both routes use `RETURN: false`, so the conversation ends when the specialist completes.

## Production readiness checklist

- Each `summary_only` or `auto` route has a `SUMMARY`.
- Each summary variable is collected or set by the calling agent and guarded in `WHEN`.
- No summary or `PASS` list holds a `SENSITIVE` field. Its value can reach the target model unmasked. See [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).
- The target does not depend on facts that only the raw conversation holds.
- Tests cover a filled summary, a missing value, a request that matches no route and a specialist error.
- Trace checks confirm the summary text on each handoff.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| `GATHER` on a `SUPERVISOR` router | Supervisors also route with `HANDOFF`. | Use an `AGENT` router. |
| `summary_only` with no `SUMMARY` | The route looks complete. | Add `SUMMARY`. |
| Expecting a generated summary | The word "summary" suggests it. | Write the text yourself. |
| Wrong variable name | It differs from the router field. | Use the exact field name. |
| `SUMMARY: \|` on the route | It looks like `summary: \|`. | Put multi-line text inside `CONTEXT:`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Handoff never happens, router repeats its question | The router is a `SUPERVISOR`, or a `WHEN` value is missing. | Router type and collected values. |
| Summary has gaps, such as "a charge of ." | Wrong variable name or unguarded value. | Field names and `WHEN`. |
| Summary is only `\|` | `SUMMARY: \|` on the route. | Use `summary: \|` inside `CONTEXT:`. |
| Target gets the whole conversation | No `HISTORY` on the route. | The `HISTORY` line. |
| Target asks again for what the customer said | The summary omits it. | Summary text and `PASS`. |
| `auto` sends recent messages | No `SUMMARY`, a scripted target or a pipeline short-circuit. | Route and target. Use `summary_only` to send only the summary. |
| `HANDOFF_SUMMARY_ONLY_WITHOUT_SUMMARY` | `summary_only` without `SUMMARY`. | Add `SUMMARY`. |

## Related HowTos

- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
- [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
