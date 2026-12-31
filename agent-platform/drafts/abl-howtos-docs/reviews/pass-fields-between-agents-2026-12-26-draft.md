# Pass specific fields between agents

Name the fields in `PASS` on the `HANDOFF` route, and declare the same names in the target agent's `GATHER`. The target then does not ask the customer for them again. This is a section snippet:

```yaml
HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: claim_type == "auto" AND policy_number IS SET
    PASS: [policy_number]
    RETURN: false
```

## Concept

A handoff runs the target agent in its own thread. The target does not read the caller's variables. It receives the values that the handoff sends.

| Setting in the `HANDOFF` route | What it sends |
| ------------------------------ | ------------- |
| `PASS` | Copies named caller values to the target. |
| `HISTORY` | Sets how much of the conversation the target reads. The default is all of it. |
| `SET` (inside `CONTEXT`) | Assigns values at routing time. |
| `SUMMARY` | Sends a text summary. See [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff). |
| `MEMORY_GRANTS` (inside `CONTEXT`) | Shares stored memory. See [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent). |

`PASS` does not limit the conversation. By default (`full`, unless the project sets another default), the target also reads the earlier messages. To send no earlier messages, add `HISTORY: summary_only` to the route. See [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy).

Choose the setting by where the value comes from.

| Situation | Use |
| --------- | --- |
| The calling agent already holds the value. | `PASS` |
| A supervisor routes on the first message and the customer may have stated the value. | [`PASS` from a supervisor](#pass-a-value-from-a-supervisor) |
| The route must fix or compute the value. | `SET` |
| The caller keeps the conversation. | [`DELEGATE` `INPUT`](#pass-values-to-a-delegate) |

## Minimal working example

An intake agent collects the policy number and claim type. It then hands off to the right specialist with the policy number.

The specialists are short stand-ins in the same project. Replace them with your real agents.

`agents/claims-intake.agent.abl`

```yaml
AGENT: Claims_Intake
GOAL: "Collect the policy number and claim type, then hand off"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  claim_type:
    PROMPT: "Is this an auto or a home claim?"
    TYPE: enum
    OPTIONS: [auto, home]
    REQUIRED: true

HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: claim_type == "auto" AND policy_number IS SET
    PASS: [policy_number]
    SUMMARY: "Auto claim on policy {{policy_number}}."
    HISTORY: summary_only
    RETURN: false

  - TO: Home_Claims_Agent
    WHEN: claim_type == "home" AND policy_number IS SET
    CONTEXT:
      pass: [policy_number]
      set:
        claim_source: "web_chat"
      summary: "Home claim on policy {{policy_number}}."
      history:
        mode: last_n
        count: 6
    RETURN: false
```

`agents/auto-claims-agent.agent.abl`

```yaml
AGENT: Auto_Claims_Agent
GOAL: "Open an auto claim"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  incident_date:
    PROMPT: "When did the incident happen?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: incident_date IS SET
    RESPOND: "I opened an auto claim on policy {{policy_number}} for {{incident_date}}."
```

`agents/home-claims-agent.agent.abl`

```yaml
AGENT: Home_Claims_Agent
GOAL: "Open a home claim"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  claim_source:
    PROMPT: "How are you contacting us today?"
    TYPE: string
    REQUIRED: true
  loss_date:
    PROMPT: "When did the loss happen?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: loss_date IS SET
    RESPOND: "I opened a home claim on policy {{policy_number}} for {{loss_date}}, from {{claim_source}}."
```

Where the values come from:

- `policy_number` and `claim_type` are `GATHER` fields of the intake agent.
- `claim_source` is a fixed value that the home route assigns with `set`.
- Each specialist declares the passed field in its own `GATHER`. This stops it from asking again.
- `claim_type` is not in `PASS`, so the specialist gets no `claim_type` value.
- `TYPE: enum` turns an answer such as "Auto" into `auto`, which the route condition matches.

Without a matching `claim_type`, no route matches and the intake agent keeps the conversation.

## Pass a value from a supervisor

A supervisor that routes with handoff tools does not collect its own `GATHER` fields. A route condition such as `policy_number IS SET` then blocks every handoff. The compiler does not report this.

Instead, declare the field under `MEMORY.session` and name it in `PASS`. The field becomes an argument of the handoff tool, and the routing model fills it from the customer's message.

`agents/claims-hub.agent.abl`

```yaml
SUPERVISOR: Claims_Hub
GOAL: "Send each claim request to the owner and pass only the fields the owner needs"

BEHAVIOR:
  role: router

INTENTS:
  auto_claim: "Vehicle damage, theft, or collision claims."
  home_claim: "Property damage or loss claims."

MEMORY:
  session:
    - policy_number
      TYPE: string
      DESCRIPTION: "Customer policy number, for example POL-48213."

HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: intent.category == "auto_claim"
    PASS: [policy_number]
    SUMMARY: "Customer reports an auto claim."
    HISTORY: summary_only
    RETURN: false

  - TO: Home_Claims_Agent
    WHEN: intent.category == "home_claim"
    CONTEXT:
      pass: [policy_number]
      set:
        claim_source: "web_chat"
      summary: "Customer reports a home claim."
      history: summary_only
    RETURN: false
```

Use it with the two specialists from the [minimal example](#minimal-working-example).

- If the customer states the number, the specialist receives it and does not ask.
- If not, the handoff still happens and the specialist asks.
- The routing model supplies the value, so verify it before you act on it.
- Do not write `{{policy_number}}` in the supervisor's `SUMMARY`. The summary reads the supervisor's own values, which do not include the tool argument.
- The compiler warns (`W801`) that `policy_number` has no population source. This is expected here.

Declare `TYPE` and `DESCRIPTION`. Without them, the argument is a `string` described as `Context: policy_number`.

## How it works

The runtime builds the target context in this order. A later step overrides an earlier one.

1. `handoff_from`, the calling agent's name.
2. Session values that the runtime copies automatically.
3. Values that the routing model supplied in the handoff tool call.
4. `PASS` fields, read from the calling agent.
5. `SET` assignments.
6. The `SUMMARY` text.
7. Memory grants.

Rules for `PASS`:

- The runtime reads the exact name from the caller. A dotted name can also read a nested value.
- A missing or blank value is skipped, with no error or compile warning. A value from the routing model then stays.
- `request`, `user_request`, `customer_request`, `query`, `message`, `utterance`, and `latest_user_utterance` take the customer's current message when the caller holds no value.

Rules for the target:

- A passed value fills the `GATHER` field of the same name, at agent level or in a `FLOW` step.
- `SATISFIED_BY` accepts `user_input`, `authoritative_tool`, and `system`. Other values are ignored without a message.
- A value that an agent read from chat text usually counts as none of these. Do not set `SATISFIED_BY` on a field that `PASS` must fill from chat. The value stays visible, but the field stays unfilled.
- A passed field that the target does not declare in `GATHER` is still sent, but fills nothing.
- To limit what the target sees, see [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

Rules for `SET`:

- The runtime evaluates each assignment against the caller's values and skips one with no result.
- The assigned value is also stored on the caller.
- `set` and `memory_grants` work only inside `CONTEXT:`. `PASS`, `SUMMARY`, and `HISTORY` also work directly on the route.

### What the target receives without PASS

The runtime copies other non-empty caller values automatically, except gathered fields and names that start with an underscore. The target model sees the copied `conversationSummary`, `user`, `gender`, and `location` values.

Do not depend on this for business data. Name every needed field in `PASS`.

## Common variations

### Write PASS as a block list

This snippet replaces the auto route in the minimal example.

```yaml
HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: claim_type == "auto" AND policy_number IS SET
    PASS:
      - policy_number
      - claim_type
    SUMMARY: "{{claim_type}} claim on policy {{policy_number}}."
    HISTORY: summary_only
    RETURN: false
```

`Auto_Claims_Agent` does not declare `claim_type`, so the value is context only.

### Pass the customer's own words

In the supervisor example, add `request` to the auto route so the specialist starts from what the customer said.

```yaml
HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: intent.category == "auto_claim"
    PASS: [policy_number, request]
    SUMMARY: "Customer reports an auto claim."
    HISTORY: summary_only
    RETURN: false
```

Add this field under `GATHER` in `Auto_Claims_Agent`. The runtime fills it from the current message, and the specialist's model reads it as context.

```yaml
GATHER:
  request:
    PROMPT: "How can I help with your claim?"
    TYPE: string
    REQUIRED: false
```

### Pass values to a delegate

A `DELEGATE` has no `HISTORY` setting. It uses `INPUT`. Write it as a map: the key is the target field, and the value is the caller variable or dotted path.

```yaml
DELEGATE:
  - TO: Refund_Checker
    WHEN: order_id IS SET
    PURPOSE: "Check whether the order qualifies for a refund"
    INPUT:
      order_id: order_id
    RETURNS:
      eligible: refund_eligible
```

This is a section snippet. `Refund_Checker` is your agent. It must declare `order_id` and set `eligible`.

`INPUT` does not evaluate expressions. Compute a derived value first, then map it. See [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result).

## Verification

1. Validate the agents. The minimal example has no errors or warnings.
2. Send "I need an auto claim on policy POL-48213" to `Claims_Intake`.
3. Expect a `handoff` trace event with `to: Auto_Claims_Agent`.
4. Expect a `handoff_context_seed` event. `seededFields` lists `policy_number`, and `remainingWaitingFields` does not.
5. Expect `Auto_Claims_Agent` to ask only for the incident date. Answer it, and check that the reply shows the policy number. The conversation then ends.
6. In a new session, send "I need a home claim on policy POL-48213". Expect a `handoff_context_set_applied` event that lists `claim_source`.
7. For the supervisor, report a car accident without a policy number. Expect the specialist to ask for it.

## Production readiness checklist

- Every `PASS` name matches a value that the caller holds, or a supervisor `MEMORY.session` field.
- Every field that must skip a question is declared in the target `GATHER`.
- Each `PASS` list holds only what the target needs.
- Each route sets `HISTORY` to what the target may read.
- `seededFields` is confirmed for every handoff that must skip a question.
- Supervisor routes do not require a value that the supervisor never stores.
- The target verifies identity and other sensitive values before it acts.
- Tests cover each route with the value present and missing.

## Common mistakes

| Mistake | How to avoid it |
| ------- | --------------- |
| Requiring a supervisor's `GATHER` field in `WHEN` | Remove the condition and follow [Pass a value from a supervisor](#pass-a-value-from-a-supervisor). |
| Expecting a gathered field to arrive without `PASS` | Name it in `PASS`. |
| Misspelling a `PASS` name | Match the caller's name exactly. No warning appears. |
| Writing `SET` or `MEMORY_GRANTS` directly on the route | Move them into `CONTEXT:`. `MEMORY_GRANTS` on the route is ignored without a message. |
| Writing keys in uppercase inside `CONTEXT` | Use `pass`, `set`, `summary`, `history`, and `memory_grants`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The handoff never happens, and `handoff_condition_check` shows `result: false` | The condition needs a value that the caller does not store. | The `WHEN` fields. For a supervisor, remove the `IS SET` condition. |
| The specialist asks for a value you passed | The names differ, or the caller value is blank. | `seededFields` in `handoff_context_seed`, and the target `GATHER`. |
| The specialist asks although the value arrived | `SATISFIED_BY` does not allow the value's source. | `remainingWaitingFields` and the field's `SATISFIED_BY`. |
| The handoff fails with `SYSTEM_TOOL_INPUT_INVALID` | The routing model sent a value of the wrong type. | The field's `TYPE` and `DESCRIPTION`. |
| `Delegate to Refund_Checker completed without required return values` | The sub-agent did not set a `RETURNS` field. | That `Refund_Checker` sets `eligible`. |
| `SET is only valid inside an ON_RETURN block for HANDOFF` | `SET` is directly on the route. | Move it to `set` inside `CONTEXT:`. |
| A `CONTEXT` key is reported as ignored | The key is in uppercase. | Write it in lowercase. |

## Related HowTos

- [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff)
- [Choose the right history strategy for handoff](/agent-platform/abl/how-to/choose-handoff-history-strategy)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
- [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result)
