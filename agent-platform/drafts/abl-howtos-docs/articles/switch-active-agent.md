# How to switch the active agent during a conversation

Use this when a supervisor should stop answering and let a specialist own the next turn, or when a temporary gate must run first.

## Concept

The active agent is the agent that answers the customer. `HANDOFF` changes it. Each route sets how long the change lasts.

| Setting | What happens | Use when |
| ------- | ------------ | -------- |
| `RETURN: false` (default) | The specialist becomes the active agent. The supervisor thread ends. No automatic return happens. | The specialist owns the rest of the conversation. |
| `RETURN: true` | The specialist runs as a child. The supervisor waits for control to come back. | The child does one bounded job, such as collecting a value. |

`DELEGATE` does not switch the active agent. It runs a sub-task and the calling agent stays active. A delegate child cannot wait for customer input, so a gate that asks the customer a question needs `RETURN: true`.

Control comes back from a `RETURN: true` child when any of these happens:

- The child completes.
- The child has no `COMPLETE`, and it sends its first reply. A required `GATHER`, a required action, or its own `HANDOFF` or `DELEGATE` keeps control with the child. To stop this early return, set `HAND_BACK: when_finished` on the route. See [Keep control with the child](#keep-control-with-the-child). See [resume after a child agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent).
- The customer changes to a topic that another route owns.

A permanent specialist keeps the conversation until it completes, escalates, or hands off. Give it its own `HANDOFF` entries when it must switch again. A specialist can also hand the conversation back to the supervisor that started it. See [Let a permanent specialist hand back](#let-a-permanent-specialist-hand-back).

## Minimal working example: a gate, then a permanent switch

The supervisor sends every request to `Customer_Lookup_Agent` until `customer_id` is set. The gate returns the ID and replays the original request. The supervisor then hands off for good.

Create each `SUPERVISOR:` and `AGENT:` block below as a separate agent in one project. `Account_Service_Agent` and `Billing_Agent` are short stand-ins for your real specialists.

```abl
SUPERVISOR: Account_Supervisor
GOAL: "Identify the customer first, then pass the conversation to the specialist who owns the request"

MEMORY:
  session:
    - customer_id
      TYPE: string
      DESCRIPTION: "Customer identifier collected by the lookup agent."

INTENTS:
  account_service: "Profile, address, or password changes."
  billing: "Charges, invoices, refunds, or payment methods."

HANDOFF:
  - TO: Customer_Lookup_Agent
    WHEN: customer_id IS NOT SET
    SUMMARY: "Collect the customer ID before any account work."
    RETURN: true
    ON_RETURN:
      action: resume_intent
      MAP:
        customer_id: customer_id

  - TO: Account_Service_Agent
    WHEN: intent.category == "account_service" AND customer_id IS SET
    PASS: [customer_id]
    SUMMARY: "Account service agent now owns the conversation."
    RETURN: false

  - TO: Billing_Agent
    WHEN: intent.category == "billing" AND customer_id IS SET
    PASS: [customer_id]
    SUMMARY: "Billing agent now owns the conversation."
    RETURN: false

AGENT: Customer_Lookup_Agent
GOAL: "Collect the customer ID and return it to the supervisor"

GATHER:
  customer_id:
    PROMPT: "What is your customer ID?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: customer_id IS SET
    RESPOND: "Thanks. I have your customer ID."

AGENT: Account_Service_Agent
GOAL: "Resolve profile, address, and password requests"

AGENT: Billing_Agent
GOAL: "Resolve billing requests"
```

## How it works

1. `customer_id IS NOT SET` is true until the ID exists. The runtime checks this condition before the model runs, so the first message goes to the gate.
2. The gate is a child (`RETURN: true`). The supervisor waits and the child talks to the customer.
3. When `customer_id IS SET`, the child completes and returns. `MAP` copies the child field on the left into the supervisor variable on the right.
4. `ON_RETURN` with `action: resume_intent` replays the message that caused the handoff. The supervisor routes it again. The replay depth limit is one.
5. `customer_id IS SET` is now true. The supervisor picks the account or billing route. `RETURN: false` ends the supervisor thread, and the specialist answers from then on.

`IS SET` and `IS NOT SET` handle an empty variable. Do not compare an empty variable with `!= ""`. That comparison is true when the value is missing.

A route without `HISTORY` passes the full conversation history. To limit it, set a [history strategy](/agent-platform/abl/reference/multi-agent-and-supervisor#history-strategies) on the route.

A route to a child that is still waiting resumes that child. A route to a child that completed starts it fresh.

## Common variations

### Gate on a verified flag

An authentication gate follows the same shape. In `Account_Supervisor`, replace the `MEMORY` and `HANDOFF` blocks with these:

```abl
MEMORY:
  session:
    - is_authenticated
      TYPE: boolean

HANDOFF:
  - TO: Authentication_Agent
    WHEN: is_authenticated != true
    SUMMARY: "Verify the customer before account work."
    RETURN: true
    ON_RETURN:
      action: resume_intent
      MAP:
        is_authenticated: is_authenticated

  - TO: Account_Service_Agent
    WHEN: intent.category == "account_service" AND is_authenticated == true
    SUMMARY: "Account service agent now owns the conversation."
    RETURN: false

  - TO: Billing_Agent
    WHEN: intent.category == "billing" AND is_authenticated == true
    SUMMARY: "Billing agent now owns the conversation."
    RETURN: false
```

Use `Authentication_Agent` in place of `Customer_Lookup_Agent`. It completes only after your tool confirms the code:

```abl
AGENT: Authentication_Agent
GOAL: "Verify the customer with a one-time code"

TOOLS:
  verify_code(code: string) -> {verified: boolean}
    description: "Check the one-time code."
    side_effects: false
    confirm: never
    params:
      code:
        description: "Code the customer received."

MEMORY:
  session:
    - is_authenticated
      TYPE: boolean

FLOW:
  entry_point: ask_code
  steps:
    - ask_code
    - verify

ask_code:
  REASONING: false
  GATHER:
    code:
      PROMPT: "Enter the code we sent you."
      TYPE: string
      REQUIRED: true
  THEN: verify

verify:
  REASONING: false
  CALL: verify_code
    WITH:
      code: code
    AS: result
  ON_RESULT:
    - IF: result.verified == true
      SET:
        is_authenticated = true
      THEN: COMPLETE
    - ELSE:
      RESPOND: "That code does not match."
      CLEAR: code
      THEN: ask_code
```

Before you test, bind `verify_code` to your verification service in the project. Without `MEMORY` for the flag, the compiler reports `UNKNOWN_HANDOFF_RETURN_FIELD`. Never set the flag from what the customer says about themselves. To lock out after repeated failures, see [build an account servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent).

### Choose which message the supervisor replays

Add `resume_with` to `ON_RETURN`, at the same level as `action`:

```yaml
ON_RETURN:
  action: resume_intent
  resume_with: latest_child_user_utterance
```

| Value | Replays | Use when |
| ----- | ------- | -------- |
| `original_handoff_utterance` (default) | The message that started the handoff. | The child only collected a value. |
| `latest_child_user_utterance` | The last message the child received. | The request changed while with the child. |
| `latest_session_user_utterance` | The last message in the session. | The newest message holds the request. |
| `forwarded_return_message` | The message the child passed back. | The child hands back a new request. |

Without `resume_with`, a message that the child passed back wins over the default.

### Keep control with the child

Add `HAND_BACK` to a `RETURN: true` route when the child has no `COMPLETE` and needs more than one turn:

```yaml
- TO: Drafting_Agent
  RETURN: true
  HAND_BACK: when_finished
```

### Return on a topic change

The customer of a `RETURN: true` specialist can ask for another route's topic. The runtime can then return them to the supervisor before the specialist answers. This does not apply to a `RETURN: false` specialist.

To return the customer only on a confident match, set this on the supervisor:

```yaml
EXECUTION:
  pipeline:
    parentReturn:
      minConfidence: 0.9
      ignoreAmbiguous: true
```

See [debug routing traces](/agent-platform/abl/how-to/debug-routing-traces#debug-a-specialist-that-returned-the-user-to-the-supervisor).

### Temporary child that does not replay

Use `action: continue` when the supervisor should carry on without routing again. The child still returns its mapped fields. An `action` other than `continue` or `resume_intent` compiles with the warning `UNSUPPORTED_HANDOFF_ON_RETURN_ACTION` and runs as `continue`.

### Let a permanent specialist hand back

A specialist that a `RETURN: false` route started can hand the conversation back to the supervisor. Add a `HANDOFF` to the supervisor in the specialist. Add it to `Account_Service_Agent` in the example.

```abl
HANDOFF:
  - TO: Account_Supervisor
    WHEN: "the request is not about account changes"
    RETURN: false
    SUMMARY: "Customer needs a different specialist."
```

Only the supervisor that handed off directly to the specialist qualifies. An older ancestor does not. An `ENABLED_WHEN` on the specialist's route back still applies. The model must pick the route, because the quoted `WHEN` is guidance and not an exact check.

## Verification

Go to **Build** > **Agents** and set **Start Agent** to `Account_Supervisor`. On the **Overview** page, click **Test your agents**. To read events, [open the trace](/agent-platform/abl/how-to/debug-routing-traces#open-a-trace).

1. Start a new session and send "I want to change my address". Expect `Customer_Lookup_Agent` to ask for the ID. The `handoff` event shows `returnExpected: true` and `reasonCode: handoff_return_expected`.
2. Send an ID. Expect `handoff_return_handler` with `mappedFields: ["customer_id"]`, then a `resume_intent` event.
3. Expect a second `handoff` event to `Account_Service_Agent` with `returnExpected: false` and `reasonCode: handoff_permanent`. A `handoff_completed` event follows each handoff. It shows `outcome: success` and `durationMs`.
4. Send a billing request in a new session and give an ID. Expect `Billing_Agent`.
5. Send another billing message. Expect `Billing_Agent` to answer, with no new `handoff` event.

## When the gate does not pass

| Case | What happens | What to do |
| ---- | ------------ | ---------- |
| The customer does not give the value | The child asks again. No specialist route runs. | [Limit the attempts](/agent-platform/abl/how-to/clarify-before-routing#limit-the-attempts) in a `FLOW` step. |
| The value is wrong | A `string` field accepts any text. | Check it with a tool, as `Authentication_Agent` does. |
| The request matches no route | No specialist takes it. | Add a [fallback route](/agent-platform/abl/how-to/route-to-fallback-agent). |

## Production readiness checklist

- Every `TO` target exists. Replace the stand-in specialists with real agents.
- `MAP` names a child field that the child sets, and a supervisor variable that the routes read.
- A route or a direct answer covers requests that match neither category.
- Flags that gate access come from a tool result or an identity service.
- Each route sets `RETURN` on purpose.
- Each `PASS` list holds only what the target needs.
- Tests cover a new session, a returning customer with the ID set, an unknown request, and a customer who leaves the gate unanswered.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Switching the active agent by setting a variable | Session state and ownership look alike. | Change the active agent with `HANDOFF`. |
| Using `RETURN: true` for a specialist that should own the conversation | The gate pattern is copied. | Use `RETURN: false` for permanent ownership. |
| Using `DELEGATE` for a gate that asks the customer | A delegate looks like a temporary call. | Use `RETURN: true`. The compiler reports `DELEGATE_CHILD_GATHER_INPUT_UNMAPPED`. |
| Mapping to a name the supervisor never reads | The `MAP` sides are reversed or misspelled. | Write `child_field: supervisor_variable`. |
| Setting a gate flag from the customer's own words | A gather field is the easy source. | Set the flag from a verification result. |
| Passing every field to every specialist | One `PASS` list is reused. | Pass only what each target needs. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The conversation never leaves `Customer_Lookup_Agent` | The child never completes, or `MAP` writes the wrong variable. | The child `COMPLETE` condition and `handoff_return_handler` `mappedFields`. |
| Every turn returns to the gate | The supervisor variable stays empty. | The right side of `MAP` and the `WHEN` variable. |
| No second route after the gate returns | The replay found no matching category, or a route is switched off. | `resume_intent`, `handoff_condition_check`, and `ENABLED_WHEN` on the routes. |
| The replay does not happen | `action` is `continue`, or the replay depth limit of one was reached. | `ON_RETURN` and the `resume_intent` event `reasonCode`. |
| The compile fails with `DELEGATE_CHILD_GATHER_INPUT_UNMAPPED` | A `DELEGATE` child has a required `GATHER` field. | Change the route to `HANDOFF` with `RETURN: true`. |
| A specialist cannot hand back to the supervisor | The specialist has no `HANDOFF` to it, the supervisor is not the direct parent, or the route's `ENABLED_WHEN` is false. | The specialist `HANDOFF`, its `ENABLED_WHEN`, and the `handoff_completed` `outcome`. |
| The child returns before it finishes | The child has no `COMPLETE` condition. | Set `HAND_BACK: when_finished` on the route. |
| The specialist asks for what the customer already said | The route passes no field, or the history is limited. | `PASS`, `HISTORY`, and the specialist `GATHER`. |

## Related HowTos

- How to design a supervisor that routes users to specialist agents
- How to route unclear or unsupported requests to a fallback agent
- How to debug routing decisions in traces
