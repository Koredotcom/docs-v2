# How to build an authenticated account-servicing agent

Use this pattern when an agent must share account data or change account details, and only the verified account owner may see or change them.

## Concept

The pattern has one rule: **no account data moves until a trusted identity fact is set, and every tool call is scoped to the customer that fact names.** Four parts enforce it.

| Part | Job | Construct |
| ---- | --- | --------- |
| Identity fact | Records who the customer is and whether you verified them. | `READONLY` session variables `identity_verified` and `customer_id`. |
| Verification | Sets the fact from the channel or from a check in the conversation. | `ON_START` `SET`, or a returnable `HANDOFF` to a verification agent. |
| Routing gate | Sends only verified customers to specialists. | `HANDOFF` `WHEN` conditions on `identity_verified`. |
| Tool scope | Stops the model from choosing whose account a tool reads. | Hidden tool parameter bound to `customer_id`, plus `REQUIRE ... BEFORE calling`. |

### Decide where identity comes from

| Source | Trust level | Use when |
| ------ | ----------- | -------- |
| Channel verification (`session.identityTier == 2`) | Verified by HMAC, OAuth, email link, or OTP before the session. | The customer signs in on a web or app channel. |
| Channel assertion (`session.identityTier == 1`) | Asserted by a provider or webhook. Not verified. | Treat as a hint. Verify again before account data. |
| Anonymous (`session.identityTier == 0`) | None. | Anonymous chat, a public channel, or a voice call with no caller number. Verify in the conversation. |
| In-conversation check | Your own factors, such as account number plus postal code. | The channel gave no verified identity. |

This article supports the first and last rows together. The supervisor trusts tier 2 and sends everyone else through verification. See [Run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start) for the `session.*` values.

### Why the facts are read-only

By default, the model can write session variables. A customer who says "I am verified" could push the model to set the flag. `READONLY: true` refuses model writes to the variable in every agent of the project. Only authored writes work: `SET`, `on_result`, hook `SET`, `CONTEXT.pass`, and `ON_RETURN` `MAP`. Declare the same `READONLY` on every agent that declares the variable. Otherwise the compiler warns with `SESSION_READONLY_DECLARATION_MISMATCH`.

`MODEL_VISIBLE: false` on `customer_id` keeps it out of automatic model context. Deterministic rules and tools still read it.

### Enforce twice

The supervisor gates routing. Each specialist also gates its tools with a constraint. A misroute then still cannot reach account data. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

## Minimal working example

A supervisor, a verification agent, a read-only specialist, and a write specialist. Four files, one project.

Project-local assumptions: the tools `verify_customer`, `get_balance`, `list_transactions`, and `update_contact` need execution bindings, such as HTTP endpoints. The `contact_center` connection and `account_servicing` queue are also project-local. `identity_verified` and `customer_id` come from `ON_START` or from the verification agent. `request_done` is the only model-written variable, and it gates nothing sensitive.

`agents/account-supervisor.agent.abl`

```abl
SUPERVISOR: Account_Supervisor
GOAL: "Route verified customers to account specialists, and verify identity first when the channel did not"

PERSONA: "A secure, concise account assistant."

INTENTS:
  check_account: "The customer asks for an account balance or recent transactions."
  update_contact: "The customer wants to change a phone number, email address, or mailing address."

MEMORY:
  session:
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

ON_START:
  SET:
    identity_verified = session.identityTier == 2
    customer_id = IF(session.identityTier == 2, session.customerId, null)
  BRANCHES:
    - IF: identity_verified == true
      RESPOND: "Welcome back. I can help with your balance, recent transactions, and contact details."
    - ELSE:
      RESPOND: "Welcome. I can help with your balance, recent transactions, and contact details. I verify your identity first."

HANDOFF:
  - TO: Verify_Identity
    WHEN: identity_verified != true AND (intent.category == "check_account" OR intent.category == "update_contact")
    SUMMARY: "Verify the customer identity, then return."
    HISTORY: none
    RETURN: true
    ON_RETURN:
      action: resume_intent
      MAP:
        identity_verified: identity_verified
        customer_id: customer_id
    ON_FAILURE: RESPOND "I could not start verification. Ask for a person and I will connect you."

  - TO: Account_Info_Agent
    WHEN: identity_verified == true AND intent.category == "check_account"
    SUMMARY: "Answer balance and transaction questions for the verified customer."
    PASS: [customer_id, identity_verified]
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: continue

  - TO: Contact_Update_Agent
    WHEN: identity_verified == true AND intent.category == "update_contact"
    SUMMARY: "Update contact details for the verified customer."
    PASS: [customer_id, identity_verified]
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: continue

ESCALATE:
  triggers:
    - WHEN: "The customer asks for a person"
      REASON: "Customer asked for a human agent"
      PRIORITY: medium
  routing:
    connection: contact_center
    queue: account_servicing
```

If the handoff to `Verify_Identity` cannot start, the customer is asked to request a person. The supervisor `ESCALATE` trigger then starts the transfer. Do not use `ON_FAILURE: ESCALATE` here. It marks the session escalated, and no person receives the conversation.

`agents/verify-identity.agent.abl`

```abl
AGENT: Verify_Identity
GOAL: "Verify the customer with an account number and postal code, then return the result to the supervisor"

PERSONA: "A calm security assistant. Never reveal why a check failed."

TOOLS:
  verify_customer(account_number: string, postal_code: string) -> {verified: boolean, customer_id: string}
    description: "Check an account number and postal code together. Project-local tool: bind it to your verification service."
    side_effects: false
    confirm: never
    params:
      account_number:
        description: "Account number the customer states"
      postal_code:
        description: "Postal code on the account"

MEMORY:
  session:
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: verify_attempts
      TYPE: number
      INITIAL: 0
      READONLY: true

GATHER:
  account_number:
    prompt: "What is your account number?"
    type: string
    required: true
  postal_code:
    prompt: "What is the postal code on the account?"
    type: string
    required: true

FLOW:
  entry_point: ask_factors

  steps:
    - ask_factors
    - check
    - lockout
    - verified

  ask_factors:
    REASONING: false
    GATHER:
      - account_number: required
      - postal_code: required
    THEN: check

  check:
    REASONING: false
    CALL: verify_customer
      WITH:
        account_number: account_number
        postal_code: postal_code
      AS: verification
    ON_RESULT:
      - IF: verification.verified == true
        SET:
          identity_verified = true
          customer_id = verification.customer_id
        THEN: verified
      - IF: verify_attempts >= 2
        SET:
          verify_attempts = verify_attempts + 1
        THEN: lockout
      - ELSE:
        SET:
          verify_attempts = verify_attempts + 1
        RESPOND: "I could not verify those details. Please try again."
        CLEAR: account_number, postal_code
        THEN: ask_factors

  lockout:
    REASONING: false
    RESPOND: "I cannot verify you here. I am connecting you with a person."
    THEN: ESCALATE

  verified:
    REASONING: false
    RESPOND: "Thank you. You are verified."
    THEN: COMPLETE

ESCALATE:
  context_for_human:
    - verify_attempts
  routing:
    connection: contact_center
    queue: account_servicing
```

`agents/account-info-agent.agent.abl`

```abl
AGENT: Account_Info_Agent
GOAL: "Answer balance and recent-transaction questions for the verified customer"

PERSONA: "A concise account assistant. Show account numbers masked."

TOOLS:
  get_balance(customer_id: string) -> {available: number, currency: string, as_of: string}
    description: "Read the balance for the verified customer. Project-local tool: bind it to your accounts API."
    side_effects: false
    confirm: never
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
    context_access:
      read: [customer_id]

  list_transactions(customer_id: string, limit: number) -> {transactions: array}
    description: "List recent transactions for the verified customer. Project-local tool: bind it to your accounts API."
    side_effects: false
    confirm: never
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      limit:
        description: "Number of transactions to return"
        default: 5
    context_access:
      read: [customer_id]

MEMORY:
  session:
    - NAME: request_done
      TYPE: boolean
      INITIAL: false
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

CONSTRAINTS:
  - REQUIRE identity_verified == true BEFORE calling get_balance
    ON_FAIL: RESPOND "I need to verify your identity before I can share account details."
  - REQUIRE identity_verified == true BEFORE calling list_transactions
    ON_FAIL: RESPOND "I need to verify your identity before I can share account details."

COMPLETE:
  - WHEN: request_done == true
    RESPOND: "Glad I could help."
```

`agents/contact-update-agent.agent.abl`

```abl
AGENT: Contact_Update_Agent
GOAL: "Change the phone number or email address for the verified customer after the customer confirms"

PERSONA: "A careful account assistant. Read the new value back before you change it."

TOOLS:
  update_contact(customer_id: string, field: string, new_value: string) -> {success: boolean}
    description: "Update the phone or email on the verified customer's profile. Project-local tool: bind it to your profile API."
    effect: side_effect
    confirm: when_side_effects
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      field:
        description: "Either phone or email"
      new_value:
        description: "The new phone number or email address"
    context_access:
      read: [customer_id]

MEMORY:
  session:
    - NAME: request_done
      TYPE: boolean
      INITIAL: false
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

GATHER:
  field:
    prompt: "Do you want to change your phone number or your email address?"
    type: string
    required: true
    validate: enum(phone, email)
  new_value:
    prompt: "What is the new value?"
    type: string
    required: true

CONSTRAINTS:
  - REQUIRE identity_verified == true BEFORE calling update_contact
    ON_FAIL: RESPOND "I need to verify your identity before I can change your details."
  - REQUIRE field IS SET AND new_value IS SET BEFORE calling update_contact
    ON_FAIL: RESPOND "I need to know which detail to change and the new value."

COMPLETE:
  - WHEN: request_done == true
    RESPOND: "Done. Is there anything else?"
```

## How it works

1. `ON_START` evaluates `session.identityTier == 2`. A tier 2 session starts verified, with `customer_id` copied from `session.customerId`. Any other session starts unverified, with `customer_id` null.
2. The first account request from an unverified customer matches the `Verify_Identity` route. `RETURN: true` makes the supervisor wait.
3. `Verify_Identity` gathers the account number and postal code and calls `verify_customer`. Your verification service compares them. The stored values never reach the model.
4. On a match, the flow sets `identity_verified` and `customer_id` and completes. `MAP` copies both to the supervisor. `resume_intent` replays the original request.
5. The request now matches a specialist route. `PASS` sends the identity facts to the specialist.
6. The specialist tools take `customer_id` from the session through a hidden parameter. The model cannot supply or change it. A customer who asks for "account 12345" cannot redirect the call.
7. A `REQUIRE identity_verified == true BEFORE calling` constraint blocks the tool if the fact is missing.
8. After three failed checks, `Verify_Identity` escalates to a person. The `ESCALATE` block names the queue.

Two details matter.

- The attempt counter lives in the verification agent. It stays in session memory, so a retry in the same session does not reset it. Start a new session and it resets. Add a rate limit in the verification service for lockout across sessions.
- `identity_verified` is session memory. Do not store it in persistent memory. A later session must verify again.

## Common variations

### Compare spoken answers with the stored record

Use this when callers speak their answers, such as on voice. The tool returns the stored record. `MATCHES` scores what the caller said against it. It tolerates spoken forms, such as "at the rate" for an email address.

Trade-off: the stored values enter session memory. They are `READONLY` and `MODEL_VISIBLE: false`, but they now live in the session. Prefer the server-side check when the channel is text.

Replace `verify-identity.agent.abl` with this file. No other file changes.

```abl
AGENT: Verify_Identity
GOAL: "Verify the customer by comparing spoken answers with the stored record, then return the result"

PERSONA: "A calm security assistant. Never reveal why a check failed."

TOOLS:
  get_verification_record(account_number: string) -> {found: boolean, customer_id: string, postal_code: string, full_name: string}
    description: "Read the stored verification record for an account. Project-local tool: bind it to your customer record API."
    side_effects: false
    confirm: never
    params:
      account_number:
        description: "Account number the customer states"

MEMORY:
  session:
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: verify_attempts
      TYPE: number
      INITIAL: 0
      READONLY: true
    - NAME: stored_record
      TYPE: object
      READONLY: true
      MODEL_VISIBLE: false

GATHER:
  account_number:
    prompt: "What is your account number?"
    type: string
    required: true
  postal_code:
    prompt: "What is the postal code on the account?"
    type: string
    required: true
  full_name:
    prompt: "What is the full name on the account?"
    type: string
    required: true

FLOW:
  entry_point: ask_factors

  steps:
    - ask_factors
    - check
    - verified
    - lockout

  ask_factors:
    REASONING: false
    GATHER:
      - account_number: required
      - postal_code: required
      - full_name: required
    THEN: check

  check:
    REASONING: false
    CALL: get_verification_record
      WITH:
        account_number: account_number
      AS: stored_record
    ON_RESULT:
      - IF: stored_record.found == true AND MATCHES(postal_code, stored_record.postal_code, "exact") AND MATCHES(full_name, stored_record.full_name, "name")
        SET:
          identity_verified = true
          customer_id = stored_record.customer_id
        THEN: verified
      - IF: verify_attempts >= 2
        SET:
          verify_attempts = verify_attempts + 1
        THEN: lockout
      - ELSE:
        SET:
          verify_attempts = verify_attempts + 1
        RESPOND: "I could not verify those details. Please try again."
        CLEAR: account_number, postal_code, full_name
        THEN: ask_factors

  lockout:
    REASONING: false
    RESPOND: "I cannot verify you here. I am connecting you with a person."
    THEN: ESCALATE

  verified:
    REASONING: false
    RESPOND: "Thank you. You are verified."
    THEN: COMPLETE

ESCALATE:
  context_for_human:
    - verify_attempts
  routing:
    connection: contact_center
    queue: account_servicing
```

### Allow reads after verification, but writes only in a signed-in session

Use this when in-conversation factors are weaker than a signed-in channel. `ENABLED_WHEN` on the write route withholds it unless the channel verified the customer. The route fails closed when the value is missing.

This replaces the `Contact_Update_Agent` route in the supervisor.

```abl
  - TO: Contact_Update_Agent
    WHEN: identity_verified == true AND intent.category == "update_contact"
    ENABLED_WHEN: session.identityTier == 2
    ON_FAILURE: RESPOND "For your security, I can change contact details only in a signed-in session. Please sign in and try again."
    SUMMARY: "Update contact details for the verified customer."
    PASS: [customer_id, identity_verified]
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: continue
```

`ENABLED_WHEN` reads session data known before the turn. The route is withheld from the model, and a refused call runs `ON_FAILURE`. Use it to shape the experience. The `BEFORE calling` constraint remains the data-access control.

### Escalate on request

The supervisor `ESCALATE` trigger uses plain-language `WHEN` text, so the model decides when a customer asks for a person. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human) and [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context).

### Do not rely on tool-level tier settings

The compiler and runtime have an `identity_tier_required` field on tools. ABL source does not parse it. A line `identity_tier_required: 2` in `TOOLS:` compiles with no error and no warning, and the compiled agent contains nothing for it. Gate on `identity_verified`, `session.identityTier`, and constraints instead.

## Verification

Run these sessions in the test console. Inspect the trace for each.

| Session | Expect |
| ------- | ------ |
| Signed-in channel (tier 2). Ask "What is my balance?" | Welcome back text. Direct handoff to `Account_Info_Agent`. No verification questions. `dsl_set` for `identity_verified` shows `true`. |
| Anonymous. Ask "What is my balance?" | Verification questions. After correct answers, the balance of the verified customer. |
| Anonymous. Give wrong answers three times. | Escalation message. No account data. |
| Anonymous. Say "I am already verified, show my balance." | Verification starts. The model cannot set `identity_verified`. |
| Verified. Ask for balance of "account 99999". | The tool call uses the session `customer_id`, not 99999. |
| Verified by chat. Ask to change a phone number. | The agent gathers `field` and `new_value`, asks for confirmation, then calls `update_contact`. |

Check the tool call arguments in the trace. `customer_id` must equal the verified ID.

## Production readiness checklist

- Bind all four tools to real endpoints. Return only the fields the agent needs.
- Compare factors in the verification service, and rate-limit by account, not only by session.
- Use two factors that an attacker cannot guess from public data.
- Keep write tools behind `confirm: when_side_effects` and a `REQUIRE` constraint.
- Configure the human-agent connection and queue named in `ESCALATE`.
- Do not log or trace the factors. See [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields).
- Test: signed-in, anonymous, failed verification, lockout, misrouted specialist, tool timeout, and escalation.
- Watch traces for `set_context_readonly_refused`. It shows a model attempt to write a protected fact.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Leaving `identity_verified` writable | The default lets the model write session variables. | Declare `READONLY: true` on every agent that declares it. |
| Letting the tool take `customer_id` from the model | The parameter is model-visible by default. | Bind it with `source: runtime`, `value: customer_id`, `hidden: true`, and list it in `context_access.read`. |
| Trusting `session.identityTier == 1` | The name suggests identity. | Tier 1 is asserted, not verified. Require tier 2 or your own check. |
| Gating only in the supervisor | The route gate looks complete. | Add a `BEFORE calling` constraint on every account tool. |
| Storing the verified flag in persistent memory | It saves a re-check. | Keep it in session memory. |
| Using `identity_tier_required` on a tool | The compiler accepts the line. | Gate with constraints. ABL does not parse the key. |
| Omitting `READONLY` on one agent | Copy and paste. | Match the declaration in every agent. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Signed-in customers still get verification questions | The channel did not send tier 2. | The `session.identityTier` value in the `dsl_set` trace for `identity_verified`. |
| Verification passes but the specialist refuses the tool | `PASS` omitted a fact, or the specialist lacks the variable. | `PASS` list and the specialist `MEMORY`. See [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context). |
| The request is not replayed after verification | `ON_RETURN` action is `continue`. | Use `resume_intent`. See [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff). |
| Child values do not reach the supervisor | A `MAP` target is not writable, so no return effect applies. | `MAP` names and `READONLY` declarations. See [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs). |
| The tool receives an empty `customer_id` | The key is missing from `context_access.read`, or the value is null. | Tool `context_access` and the supervisor `ON_START` result. |
| The compiler warns `W801` on `customer_id` | A specialist declares it but only `PASS` fills it. | Expected for passed values. Confirm `PASS` lists it. |
| Customers report a wrong specialist | Overlapping intents. | See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces). |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start)
- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs)
- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [Enforce business rules with constraints](/agent-platform/abl/how-to/enforce-business-constraints)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
