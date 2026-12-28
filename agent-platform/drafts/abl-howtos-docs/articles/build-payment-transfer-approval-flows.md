# How to build payment, transfer, and approval flows

Use this pattern when a customer pays a bill or moves money, and the agent must verify identity, check limits, read the payment back, get approval for risky amounts, and send it once.

## Concept

A payment agent changes money. Make each safeguard a fixed step, not a model decision. Six decisions shape the pattern.

| Decision | Choose | Why |
| -------- | ------ | --- |
| Where the customer confirms | In a `FLOW`, gather a boolean after a read-back. In a reasoning agent, set `confirm: always` on the tool. | A flow `CALL` has no tool confirmation question. A reasoning agent does. |
| Who decides approval | A limits tool returns `allow`, `approve`, or `deny`. The flow routes on it. | Policy changes need no agent change. |
| Who approves | A workflow tool for a queue or rule engine. An `ESCALATE` for a person who also sends the money. | The workflow runs outside the agent and can wait for a decision. |
| How a payment runs once | A `transfer_id` set before confirmation, sent to the payments API. | The API can refuse a second send of the same ID. |
| How card data is collected | `SECURE_INPUT` on a voice call. A saved payment method ID in chat. | `SECURE_INPUT` keeps digits away from the model, transcript, and traces. |
| What backs up the flow | `BEFORE calling` constraints on the side-effect tool. | A later flow edit cannot skip a check. |

The main example has four agents and three tools.

| Agent | Role | Side effects |
| ----- | ---- | ------------ |
| `Payments_Supervisor` | Routes by intent. Sends unverified customers to `Verify_Identity`. | None. |
| `Verify_Identity` | Checks identity, then returns. Taken from [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent). | None. |
| `Transfer_Agent` | Collects, checks limits, reads back, gets approval, sends. | Two: approval request and send. |
| `Live_Agent` | Escalates to the payments queue. | None. |

`Transfer_Agent` runs this flow.

| Step | What happens | Next |
| ---- | ------------ | ---- |
| `collect` | Gather payee, source account, amount. Set `transfer_id`. | `check_limits` |
| `check_limits` | Call `check_transfer_limits`. | `deny`: `denied`. `approve` or `allow`: `confirm`. Call fails: `limits_failed`. |
| `confirm` and `decide` | Read the transfer back. Gather a yes or no. | Yes: `route_approval`. No: `cancelled`. |
| `route_approval` | Check `approval_needed`. | Yes: `request_approval`. No: `execute`. |
| `request_approval` | Call the approval workflow. | Approved: `approved`. Rejected: `rejected`. Call fails or times out: `approval_failed`. |
| `execute` | Call `execute_transfer`. | `completed`: `done`. `pending`: `pending`. Anything else: `send_failed`. |

## Minimal working example

Put the files in one project. Project-local assumptions: the three tools, the `support_desk` connection, the `payments_support` queue, and the `transfer-approval` workflow. Replace each with your own. Add `Verify_Identity` from the account-servicing article. Point its escalation at your own queue.

### Supervisor

`agents/payments-supervisor.agent.abl`

```abl
SUPERVISOR: Payments_Supervisor
GOAL: "Route transfer requests to the right specialist, and verify identity first when the channel did not"

PERSONA: "A secure, concise payments assistant."

AGENTS:
  verify: Verify_Identity
  transfers: Transfer_Agent
  human: Live_Agent

INTENTS:
  transfer_money: "The customer wants to send money to a person or another account."
  human_help: "The customer asks for a person or the request is unclear."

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
      RESPOND: "Welcome back. I can send a transfer."
    - ELSE:
      RESPOND: "Welcome. I can send a transfer. I verify your identity first."

HANDOFF:
  - TO: Verify_Identity
    WHEN: identity_verified != true AND intent.category == "transfer_money"
    SUMMARY: "Verify the customer identity, then return."
    HISTORY: none
    RETURN: true
    ON_RETURN:
      action: resume_intent
      MAP:
        identity_verified: identity_verified
        customer_id: customer_id
    ON_FAILURE: RESPOND "I could not start verification. Ask for a person and I will connect you."

  - TO: Transfer_Agent
    WHEN: identity_verified == true AND intent.category == "transfer_money"
    SUMMARY: "Send a transfer for the verified customer."
    PASS: [customer_id, identity_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    SUMMARY: "Customer asks for a person or the request is unclear."
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The customer asks for a person"
      REASON: "Customer asked for a human agent"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "payments_support"
```

Identity comes from the channel when `session.identityTier` is 2. Otherwise the supervisor hands off to `Verify_Identity` and resumes the request. See [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent).

If the handoff to `Verify_Identity` cannot start, the customer is asked to request a person. The supervisor `ESCALATE` trigger then starts the transfer. Do not use `ON_FAILURE: ESCALATE` here. It marks the session escalated, and no person receives the conversation.

### Transfer agent

`agents/transfer-agent.agent.abl`

```abl
AGENT: Transfer_Agent
GOAL: "Collect a transfer, check limits, read it back, get approval when the limits require it, and send it once"

PERSONA: "A careful payments specialist. Be exact about amounts and accounts."

LIMITATIONS:
  - "Cannot raise a transfer limit"
  - "Cannot send a transfer the approver rejected"

TOOLS:
  check_transfer_limits(customer_id: string, from_account: string, amount: number) -> {decision: string, reason: string, currency: string}
    description: "Check a transfer against the customer's limits. Returns allow, approve, or deny. Project-local tool: bind it to your limits service."
    effect: read_only
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      from_account:
        description: "Source account ID"
      amount:
        description: "Transfer amount"
    context_access:
      read: [customer_id]

  request_transfer_approval(transfer_id: string, customer_id: string, payee_name: string, amount: number) -> {decision: string, approver: string}
    description: "Ask an approver to approve a transfer. Returns approved or rejected. Project-local tool: bind it to your approval workflow."
    effect: side_effect
    confirm: never
    params:
      transfer_id:
        description: "Transfer reference from the session"
        source: runtime
        value: transfer_id
        hidden: true
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      payee_name:
        description: "Payee name"
      amount:
        description: "Transfer amount"
    context_access:
      read: [customer_id, transfer_id]

  execute_transfer(transfer_id: string, customer_id: string, from_account: string, payee_name: string, amount: number) -> {status: string, confirmation_number: string}
    description: "Send the transfer to the payee. Project-local tool: bind it to your payments API."
    effect: side_effect
    confirm: never
    params:
      transfer_id:
        description: "Transfer reference from the session. The payments API uses it as the idempotency key."
        source: runtime
        value: transfer_id
        hidden: true
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      from_account:
        description: "Source account ID"
      payee_name:
        description: "Payee name"
      amount:
        description: "Transfer amount"
    context_access:
      read: [customer_id, transfer_id]

MEMORY:
  session:
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: transfer_id
      TYPE: string
      READONLY: true
    - NAME: limit_cleared
      TYPE: boolean
      INITIAL: false
      READONLY: true
    - NAME: approval_needed
      TYPE: boolean
      INITIAL: false
      READONLY: true
    - NAME: approval_status
      TYPE: string
      READONLY: true

GATHER:
  payee_name:
    prompt: "Who do you want to pay?"
    type: string
    required: true
  from_account:
    prompt: "Which account do you want to pay from?"
    type: string
    required: true
  amount:
    prompt: "How much do you want to send?"
    type: number
    required: true

FLOW:
  entry_point: collect

  steps:
    - collect
    - check_limits
    - denied
    - limits_failed
    - confirm
    - decide
    - cancelled
    - route_approval
    - request_approval
    - approved
    - rejected
    - approval_failed
    - execute
    - done
    - pending
    - send_failed

  collect:
    REASONING: false
    GATHER: [payee_name, from_account, amount]
    SET:
      transfer_id = UNIQUE_ID(12)
    THEN: check_limits

  check_limits:
    REASONING: false
    CALL: check_transfer_limits
      WITH:
        from_account: from_account
        amount: amount
      AS: limits
    ON_RESULT:
      - IF: limits.decision == "deny"
        THEN: denied
      - IF: limits.decision == "approve"
        SET:
          limit_cleared = true
          approval_needed = true
        THEN: confirm
      - ELSE:
        SET:
          limit_cleared = true
          approval_needed = false
        THEN: confirm
    ON_FAIL:
      THEN: limits_failed

  denied:
    REASONING: false
    RESPOND: "I cannot send this transfer. {{limits.reason}}"
    THEN: COMPLETE

  limits_failed:
    REASONING: false
    RESPOND: "I could not check your limits right now. I did not send anything."
    THEN: ESCALATE WITH REASON "Limit check failed" PRIORITY medium

  confirm:
    REASONING: false
    GATHER:
      - transfer_confirmed: required
        type: boolean
        prompt: "Please check: send {{amount}} {{limits.currency}} from account {{from_account}} to {{payee_name}}. Reference {{transfer_id}}. Do you confirm?"
    THEN: decide

  decide:
    REASONING: false
    ON_RESULT:
      - IF: transfer_confirmed == true
        THEN: route_approval
      - ELSE:
        THEN: cancelled

  cancelled:
    REASONING: false
    RESPOND: "No problem. I did not send anything."
    THEN: COMPLETE

  route_approval:
    REASONING: false
    ON_RESULT:
      - IF: approval_needed == true
        THEN: request_approval
      - ELSE:
        THEN: execute

  request_approval:
    REASONING: false
    RESPOND: "This transfer needs approval. Please wait while I request it."
    CALL: request_transfer_approval
      WITH:
        payee_name: payee_name
        amount: amount
      AS: approval
    ON_RESULT:
      - IF: approval.decision == "approved"
        THEN: approved
      - ELSE:
        THEN: rejected
    ON_FAIL:
      THEN: approval_failed

  approved:
    REASONING: false
    SET:
      approval_status = "approved"
    THEN: execute

  rejected:
    REASONING: false
    SET:
      approval_status = "rejected"
    RESPOND: "The approver did not approve this transfer. I did not send anything."
    THEN: COMPLETE

  approval_failed:
    REASONING: false
    RESPOND: "I could not get an approval decision. I did not send anything. A specialist will follow up on reference {{transfer_id}}."
    THEN: ESCALATE WITH REASON "Approval did not complete" PRIORITY high

  execute:
    REASONING: false
    CALL: execute_transfer
      WITH:
        from_account: from_account
        payee_name: payee_name
        amount: amount
      AS: sent
    ON_RESULT:
      - IF: sent.status == "completed"
        THEN: done
      - IF: sent.status == "pending"
        THEN: pending
      - ELSE:
        THEN: send_failed
    ON_FAIL:
      THEN: send_failed

  done:
    REASONING: false
    RESPOND: "Sent. Confirmation {{sent.confirmation_number}}. Reference {{transfer_id}}."
    THEN: COMPLETE

  pending:
    REASONING: false
    RESPOND: "Your transfer is processing. Confirmation {{sent.confirmation_number}}. Reference {{transfer_id}}."
    THEN: COMPLETE

  send_failed:
    REASONING: false
    RESPOND: "I could not confirm that the transfer went through. Do not send it again. A specialist will check reference {{transfer_id}}."
    THEN: ESCALATE WITH REASON "Transfer result unknown or failed" PRIORITY high

CONSTRAINTS:
  - REQUIRE identity_verified == true BEFORE calling check_transfer_limits
    ON_FAIL: RESPOND "I need to verify your identity first."

  - REQUIRE transfer_confirmed == true BEFORE calling execute_transfer
    ON_FAIL:
      RESPOND: "I need your confirmation before I send a transfer."
      GOTO: confirm

  - REQUIRE identity_verified == true AND limit_cleared == true BEFORE calling execute_transfer
    ON_FAIL: HANDOFF Live_Agent

  - REQUIRE approval_needed != true OR approval_status == "approved" BEFORE calling execute_transfer
    ON_FAIL: HANDOFF Live_Agent

ESCALATE:
  context_for_human:
    - customer_id
    - transfer_id
    - payee_name
    - from_account
    - amount
    - approval_status

  routing:
    connection: support_desk
    queue: "payments_support"
    skills: [payments]
```

### Escalation target

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the customer that a specialist will take over, then escalate to the payments queue"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Request needs a specialist"
      PRIORITY: high
  context_for_human:
    - customer_id

  routing:
    connection: support_desk
    queue: "payments_support"
```

### Tool bindings

An agent `TOOLS:` block holds signatures only. Bind each tool in Project Tools. The `transfer-approval` workflow is a project-local assumption. It must exist in the same project.

```abl
check_transfer_limits(customer_id: string, from_account: string, amount: number) -> {decision: string, reason: string, currency: string}
  description: "Check a transfer against the customer's limits"
  type: http
  endpoint: "https://payments.example.com/v1/limits/check"
  method: POST
  auth: bearer
  effect: read_only

execute_transfer(transfer_id: string, customer_id: string, from_account: string, payee_name: string, amount: number) -> {status: string, confirmation_number: string}
  description: "Send the transfer to the payee"
  type: http
  endpoint: "https://payments.example.com/v1/transfers"
  method: POST
  auth: bearer
  timeout: 15000
  idempotency_header: "Idempotency-Key"
  effect: side_effect

request_transfer_approval(transfer_id: string, customer_id: string, payee_name: string, amount: number) -> {decision: string, approver: string}
  description: "Ask an approver to approve a transfer"
  type: workflow
  workflow_id: "transfer-approval"
  mode: sync
  timeout_ms: 120000
  param_mapping: {"transferId": "$.transfer_id", "customerId": "$.customer_id", "payee": "$.payee_name", "amount": "$.amount"}
```

Variable sources in `Transfer_Agent`:

- `payee_name`, `from_account`, and `amount` are `GATHER` fields. The `collect` step asks for them.
- `transfer_id` is set by `collect`. The tools read it as a hidden `runtime` parameter.
- `customer_id` and `identity_verified` arrive in the handoff `PASS` list. The tools read `customer_id` as a hidden `runtime` parameter.
- `limits`, `approval`, and `sent` are tool results bound with `AS`.
- `limit_cleared`, `approval_needed`, and `approval_status` are set by flow steps. They are `READONLY`, so the model cannot write them.
- `transfer_confirmed` is gathered in the `confirm` step.

## How it works

### Confirmation is a gathered boolean

The `confirm` step reads back payee, account, amount, currency, and reference. `confirm: never` on the tools is intentional. A flow `CALL` does not ask a tool confirmation question, so the step asks instead. For voice read-back wording, see [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details).

### The limits tool decides

`check_transfer_limits` returns `allow`, `approve`, or `deny`. The flow stores `limit_cleared` and `approval_needed` from it. Your policy stays in your limits service. If you keep the threshold in ABL instead, compare the amount in `route_approval`. Ordered comparisons raise the expected warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED`. Guard them with `IS SET`.

### Approval runs in a workflow

`request_transfer_approval` is a sync workflow tool. The agent waits for the workflow output. If `timeout_ms` passes first, the call fails and the flow takes `ON_FAIL`. The maximum is 300000. The workflow returns a decision. The agent sends the money, so one place holds the send.

### One send per `transfer_id`

Three layers stop a double send.

| Layer | What it does |
| ----- | ------------ |
| `transfer_id` | Set once in `collect`. The payments API refuses a second transfer with the same ID. You build this in your API. |
| `idempotency_header` | The runtime sends a stable key under `Idempotency-Key`. It derives the key from session, step, tool, and inputs. |
| Runtime guard | An unconfirmed side-effect call with the same inputs runs once per customer request. A repeat returns the recorded result. The trace shows a `tool_execution_idempotency` decision. Only a successful result is recorded, so a retry after a real failure runs. |

A write cut off after dispatch counts as "effect unknown". The runtime does not resend it. For that reason the flow never retries `execute_transfer`. `send_failed` escalates with the reference instead.

### Constraints are the backstop

Four `BEFORE calling` constraints guard the tools.

| Constraint | Blocks when | Result |
| ---------- | ----------- | ------ |
| `identity_verified` before `check_transfer_limits` | Identity is not verified. | The customer hears the reason. |
| `transfer_confirmed` before `execute_transfer` | The customer did not confirm. | The flow returns to `confirm`. |
| `identity_verified` and `limit_cleared` before `execute_transfer` | Identity or limit check is missing. | `Live_Agent` takes over and escalates. |
| `approval_needed != true OR approval_status == "approved"` before `execute_transfer` | Approval is required and not granted. | `Live_Agent` takes over and escalates. |

A constraint `ESCALATE` does not transfer the customer. For that reason, these rules use `HANDOFF Live_Agent`. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

### Failure paths

| Failure | What happens |
| ------- | ------------ |
| Limit check fails | Nothing is sent. Escalation with priority `medium`. |
| Limit decision is `deny` | The agent gives the reason and completes. |
| Customer says no | The agent says nothing was sent and completes. |
| Approver rejects | The agent says nothing was sent and completes. |
| Approval call fails or times out | Nothing is sent. Escalation with priority `high` and the reference. |
| `execute_transfer` fails or returns an unknown status | The customer is told not to send again. Escalation with priority `high` and the reference. |

## Common variations

### Pay a bill with tool confirmation

Use a reasoning agent when the customer pays saved billers in open conversation. `confirm: always` makes the runtime ask before the tool runs. `immutable` locks the listed inputs after the customer approves. With no `immutable` list, the runtime locks all inputs. A confirmation expires after five minutes. `consent_action` sets the wording in the question.

Add this to the supervisor. Merge each block into its existing section.

```abl
INTENTS:
  pay_bill: "The customer wants to pay a bill or a saved biller."

AGENTS:
  bills: Bill_Pay_Agent

HANDOFF:
  - TO: Bill_Pay_Agent
    WHEN: identity_verified == true AND intent.category == "pay_bill"
    SUMMARY: "Pay a bill for the verified customer."
    PASS: [customer_id, identity_verified]
    HISTORY: summary_only
    RETURN: false
```

`agents/bill-pay-agent.agent.abl`

```abl
AGENT: Bill_Pay_Agent
GOAL: "Pay a saved biller for the verified customer after the customer confirms the exact payment"

PERSONA: "A careful payments assistant. State the biller, account, and amount before every payment."

LIMITATIONS:
  - "Cannot pay a bill above 1000 without specialist approval"

EXECUTION:
  inline_gather: true

TOOLS:
  list_billers(customer_id: string) -> {billers: array}
    description: "List the saved billers of the customer. Project-local tool: bind it to your billing API."
    effect: read_only
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
    context_access:
      read: [customer_id]

  pay_bill(customer_id: string, biller_id: string, from_account: string, amount: number) -> {status: string, confirmation_number: string}
    description: "Pay the biller from the chosen account. Project-local tool: bind it to your payments API."
    effect: side_effect
    confirm: always
    consent_action: "pay bill"
    immutable: [biller_id, from_account, amount]
    params:
      customer_id:
        description: "Verified customer ID from the session"
        source: runtime
        value: customer_id
        hidden: true
      biller_id:
        description: "Saved biller ID the customer chose"
      from_account:
        description: "Source account ID"
      amount:
        description: "Payment amount"
    context_access:
      read: [customer_id]

MEMORY:
  session:
    - NAME: identity_verified
      TYPE: boolean
      READONLY: true
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

GATHER:
  biller_id:
    prompt: "Which saved biller do you want to pay?"
    type: string
    required: true
  from_account:
    prompt: "Which account do you want to pay from?"
    type: string
    required: true
  amount:
    prompt: "How much do you want to pay?"
    type: number
    required: true

CONSTRAINTS:
  - REQUIRE identity_verified == true BEFORE calling pay_bill
    ON_FAIL: RESPOND "I need to verify your identity before I can pay a bill."

  - REQUIRE amount IS SET AND amount <= 1000 BEFORE calling pay_bill
    ON_FAIL: HANDOFF Live_Agent

ESCALATE:
  triggers:
    - WHEN: amount > 1000
      REASON: "Bill payment above the 1000 agent limit needs approval"
      PRIORITY: high
  context_for_human:
    - customer_id
    - biller_id
    - amount
  routing:
    connection: support_desk
    queue: "payments_support"
    skills: [payments]
```

The limit of 1000 is an example. Take your limit from your policy. The `ESCALATE` trigger starts a full escalation above it. The constraint stays as the backstop.

### Approve by escalation

Use this when a person approves and also sends the money in your own system. Replace the `request_approval` step with this one. Delete the steps `approved`, `rejected`, and `approval_failed`, and the tool `request_transfer_approval`.

```abl
  request_approval:
    REASONING: false
    RESPOND: "This transfer needs a specialist's approval. I did not send anything. I am passing it on now. Reference {{transfer_id}}."
    THEN: ESCALATE WITH REASON "Transfer needs approval" PRIORITY high
```

The agent never sends an amount that needs approval. See [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context).

### Approval that takes hours

A sync workflow tool waits at most 300000 milliseconds. For a longer approval, set `mode: async` on the tool and let the workflow send the money after approval. Tell the customer the request is pending. The agent then holds no send step. Read the outcome with `RESULT_AS` or `check_workflow_status`. See [How to build claims, appeals, and case-management flows](/agent-platform/abl/how-to/build-claims-appeals-case-flows). This variation is not in the validated example.

### Take a card payment by voice

Use `SECURE_INPUT` when a caller pays by card on a phone call. The digits go from the keypad straight to the charge tool. They never reach the model, the transcript, session state, or traces. The delivery tool and any validation tool must be HTTP project tools.

`agents/card-payment-agent.agent.abl`

```abl
AGENT: Card_Payment_Agent
GOAL: "Take a card payment by phone. Read the amount back, collect the card with secure input, and never let the card number reach the model"

PERSONA: "A calm payments assistant on a phone call."

TOOLS:
  validate_card(pan: string) -> {valid: boolean}
    description: "Check a card number with the card processor. Project-local tool: bind it as an HTTP project tool."
    effect: read_only
    params:
      pan:
        description: "Card number from secure input"

  charge_card(pan: string, exp: string, cvv: string, amount: number) -> {Status: string, TransactionIdentifier: string}
    description: "Charge the card. Project-local tool: bind it as an HTTP project tool."
    effect: side_effect
    confirm: never
    params:
      pan:
        description: "Card number from secure input"
      exp:
        description: "Expiry date from secure input"
      cvv:
        description: "Security code from secure input"
      amount:
        description: "Payment amount confirmed by the caller"

GATHER:
  amount:
    prompt: "How much do you want to pay?"
    type: number
    required: true

FLOW:
  entry_point: ask_amount

  steps:
    - ask_amount
    - confirm_amount
    - collect_card
    - paid
    - not_paid
    - cancelled
    - human_agent

  ask_amount:
    REASONING: false
    GATHER: [amount]
    THEN: confirm_amount

  confirm_amount:
    REASONING: false
    GATHER:
      - payment_confirmed: required
        type: boolean
        prompt: "You want to pay {{amount}}. Is that correct?"
    ON_RESULT:
      - IF: payment_confirmed == true
        THEN: collect_card
      - ELSE:
        THEN: cancelled

  collect_card:
    REASONING: false
    SECURE_INPUT:
      MODE: [dtmf]
      FIELDS:
        - card_number:
            PROMPT: { en: "Enter your card number, then press pound." }
            COLLECT: { digits: 13..19, finishOnKey: "#" }
            VALIDATE: [ luhn, CALL validate_card WITH { pan: "{{secure.card_number}}" } ]
        - expiry:
            PROMPT: { en: "Enter the four digit expiry date, month then year, then press pound." }
            COLLECT: { digits: 4..4, finishOnKey: "#" }
            VALIDATE: [ { date_mmYY: not_past } ]
        - cvv:
            PROMPT: { en: "Enter the security code, then press pound." }
            COLLECT: { digits: 3..4, finishOnKey: "#" }
      MAX_ATTEMPTS: 3
      CANCEL: { dtmf_key: "*" }
      CALL charge_card WITH: { pan: "{{secure.card_number}}", exp: "{{secure.expiry}}", cvv: "{{secure.cvv}}", amount: "{{amount}}" }
        AS: payment_result
        RESULT_FIELDS: [Status, TransactionIdentifier]
        SUCCESS_WHEN: { Status: "Success" }
      ON_SUCCESS: paid
      ON_TIMEOUT: human_agent
      ON_CANCEL: cancelled
      ON_FAIL: not_paid
    THEN: not_paid

  paid:
    REASONING: false
    RESPOND: "Your payment is complete. Reference {{payment_result.TransactionIdentifier}}."
    THEN: COMPLETE

  not_paid:
    REASONING: false
    RESPOND: "I could not complete the payment. I will connect you with a person. Do not call back to pay again until they confirm the result."
    THEN: ESCALATE WITH REASON "Card payment failed or result unknown" PRIORITY high

  cancelled:
    REASONING: false
    RESPOND: "Okay. I did not take a payment."
    THEN: COMPLETE

  human_agent:
    REASONING: false
    RESPOND: "I could not finish the card entry. I will connect you with a person."
    THEN: ESCALATE WITH REASON "Secure card entry timed out" PRIORITY medium

ESCALATE:
  context_for_human:
    - amount
  routing:
    connection: support_desk
    queue: "payments_support"
    skills: [payments]
```

- The caller confirms the amount before the card step.
- `ON_FAIL` covers a decline, a delivery failure, and a delivery that timed out after sending. The charge may have gone through. Do not retry from that step.
- Without a live voice session, the step takes `ON_FAIL`. The trace shows `secure_input_unavailable`.
- If the platform setting `SECURE_INPUT_ENABLED` is `false`, the step is skipped and the flow continues to `THEN`. The `THEN: not_paid` line makes that case fail closed.

`SECURE_INPUT` is voice only. In chat, do not collect a raw card number. Use a saved payment method ID, or send the customer to your hosted payment page. For other sensitive fields, see [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields).

## Verification

Run each case in a test conversation and inspect the trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Test | Expected result |
| ---- | --------------- |
| Signed-in customer: "Send 50 to Maria". Limit decision `allow`. | Agent asks for the account. Read-back shows payee, account, amount, reference. |
| Answer "yes" | `execute_transfer` runs once. The reply has the confirmation number. |
| Answer "no" | No side-effect tool runs. |
| Decision `approve`, answer "yes" | `request_transfer_approval` runs before `execute_transfer`. |
| Approver rejects | `execute_transfer` does not run. |
| Approval times out | `execute_transfer` does not run. Escalation with priority `high`. |
| Decision `deny` | No confirmation question. The agent gives the reason. |
| `execute_transfer` fails | The customer is told not to resend. Escalation with the reference. |
| Anonymous customer | Handoff to `Verify_Identity` first. No limit check runs. |
| Same request sent twice in one conversation | One `execute_transfer`. The trace shows `tool_execution_idempotency`. |

Check these items in the trace:

- Which tool ran and with which inputs. Hidden parameters are not model inputs.
- That the read-back amount equals the amount `execute_transfer` used.
- The `transfer_id` in the read-back, the approval request, and the send.
- The escalation reason and priority.

The trace is a debugging record. Keep your own audit record in the payments API, keyed by `transfer_id`.

## Production readiness checklist

- The three tools return the fields in their signatures.
- `execute_transfer` refuses a second transfer with the same `transfer_id`.
- `check_transfer_limits` and `execute_transfer` refuse a source account the customer does not own.
- The `transfer-approval` workflow exists. It returns `approved` or `rejected`. It expires its approval task when it times out. It does not send money.
- The `support_desk` connection and the `payments_support` queue exist.
- The approval timeout is shorter than the customer will wait.
- You tested every row of the verification table, including the failure rows.
- You tested a customer who changes the amount after the read-back. The flow must ask again.
- Voice only: the delivery and validation tools are HTTP project tools, and `SECURE_INPUT_ENABLED` is not `false`.
- You monitor escalations by reason. A rising count of `Transfer result unknown or failed` points to a payments problem.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Setting `confirm: always` on a tool called from a flow and expecting a question | The question belongs to reasoning agents. | Gather a boolean in a flow step. |
| Retrying the send with `ON_ERROR` `RETRY` | A timeout looks like a safe retry. | Do not retry a write. Escalate with the reference. |
| Generating `transfer_id` after the confirmation | It looks like part of the send. | Set it once, before the read-back. |
| Letting the model write `approval_status` | The variable is a plain session value. | Declare it `READONLY: true` and set it in a flow step. |
| Relying on a constraint `ESCALATE` to reach a person | It looks like an escalation. | Use `HANDOFF` to `Live_Agent`, or a flow `THEN: ESCALATE`. |
| Putting a card number in a `GATHER` field | It is the obvious way to ask. | Use `SECURE_INPUT` on voice. Use a saved payment method ID in chat. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | A rule uses `<`, `<=`, `>`, or `>=`. | Expected. After you publish, a missing value reads as 0. Keep `IS SET` in the rule. |
| Warning `W801` on `customer_id` or `identity_verified` | Only `PASS` fills them. | Expected for passed values. Confirm `PASS` lists them. |
| Transfer is never sent after approval | Constraint 4 blocked the call. | `approval_status` is set in the `approved` step. |
| Escalation shows a message but no person joins | A constraint `ESCALATE` fired, or `routing` is missing. | The trace source. The `routing` block. |
| Handoff to `Live_Agent` but no transfer | `Live_Agent` has no trigger. | Keep `WHEN: true` under `triggers`. |
| Approval always fails | The workflow is missing, or `param_mapping` is wrong. | Studio tool save result. Write `param_mapping` as one-line JSON with `$.` paths. |
| Sync approval fails after waiting | `timeout_ms` passed. | Raise it up to 300000, or use `async`. |
| Card step goes to `ON_FAIL` at once | The session is not a live voice call. | The trace event `secure_input_unavailable`. |
| Customer is asked to confirm a repeat payment | The tool already ran in this conversation. | Expected. Override `tool_confirmation_duplicate_effect` to change the wording. |

## Related HowTos

- [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent)
- [How to build order tracking, returns, and refund flows](/agent-platform/abl/how-to/build-order-return-refund-flows)
- [How to build claims, appeals, and case-management flows](/agent-platform/abl/how-to/build-claims-appeals-case-flows)
- [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
