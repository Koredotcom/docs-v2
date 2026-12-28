# How to build order tracking, returns, and refund flows

Use this pattern when customers ask where an order is, return an item, or want money back. Order tracking only reads data. A refund moves money. Build them as separate agents with different safeguards.

## Concept

Three decisions shape this pattern.

| Decision | Choose | Why |
| -------- | ------ | --- |
| Read or write | Keep order lookup in a read-only agent. Keep returns and refunds in a second agent. | A lookup agent with no write tool cannot refund by mistake. |
| Who decides eligibility | A tool returns the answer from your policy system. The agent routes on it. | The agent never guesses a return window or a final-sale rule. |
| Who approves the money | The agent refunds up to a limit. A person approves above it. | A fixed limit in a `FLOW` is predictable and testable. |

The pattern has four agents.

| Agent | Role | Tools | Side effects |
| ----- | ---- | ----- | ------------ |
| `Commerce_Supervisor` | Routes by intent. | None. | None. |
| `Order_Tracking_Agent` | Reads order status. | `lookup_order` (`read_only`). | None. |
| `Returns_Agent` | Checks eligibility, confirms, creates the return, refunds. | `check_return_eligibility` (`read_only`), `create_return`, `issue_refund`. | Two. Both need the customer's confirmation. |
| `Live_Agent` | Escalates to the support queue. | None. | None. |

`Returns_Agent` runs a `FLOW`. Money movement is a fixed sequence, so a model should not decide the order of steps.

| Step | What happens | Next |
| ---- | ------------ | ---- |
| `collect` | Gather customer, order, item, and reason. | `check` |
| `check` | Call `check_return_eligibility`. | Eligible: `route_by_amount`. Not eligible: `not_eligible`. Call fails: `check_failed`. |
| `route_by_amount` | Compare the refund with the limit of 200. | Above: `review` (escalate). At or below: `confirm`. |
| `confirm` and `decide` | Ask the customer to confirm the amount. | Yes: `start_return`. No: `declined`. |
| `start_return` and `refund` | Call `create_return`, then `issue_refund`. | Success: `done`. Failure: escalate. |

## Minimal working example

Put all four files in one project. The tools are project-local assumptions. Replace each with your order, returns, and payments APIs. The project also needs a human-agent connection named `support_desk`.

### Supervisor

`agents/commerce-supervisor.agent.abl`

```abl
SUPERVISOR: Commerce_Supervisor
GOAL: "Route order and return requests to the right specialist"

AGENTS:
  tracking: Order_Tracking_Agent
  returns: Returns_Agent
  human: Live_Agent

INTENTS:
  order_status: "Where is my order, delivery date, tracking number"
  return_refund: "Return an item, get a refund, or exchange an item"
  human_help: "User asks for a person or the request is unclear"

HANDOFF:
  - TO: Order_Tracking_Agent
    WHEN: intent.category == "order_status"
    PASS: [customer_id]
    SUMMARY: "Customer wants the status of an order"
    RETURN: false
  - TO: Returns_Agent
    WHEN: intent.category == "return_refund"
    PASS: [customer_id]
    SUMMARY: "Customer wants to return an item or get a refund"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    PASS: [customer_id]
    SUMMARY: "Customer asks for a person or the request is unclear"
    RETURN: false
```

`customer_id` is a `PASS` field. Each specialist also gathers it, so a missing value is requested again. In production, read the customer ID from the authenticated session instead of asking. See [How to run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start).

### Read-only order tracking

`agents/order-tracking-agent.agent.abl`

```abl
AGENT: Order_Tracking_Agent
GOAL: "Tell the customer the status and delivery estimate of an order. Never change an order."

PERSONA: "You are a clear, factual order assistant."

LIMITATIONS:
  - "Cannot change, cancel, or refund an order"

EXECUTION:
  inline_gather: true

TOOLS:
  lookup_order(order_id: string, customer_id: string) -> {found: boolean, status: string, carrier: string, tracking_number: string, estimated_delivery: string}
    description: "Look up an order that belongs to the customer. Project-local tool: replace with your order API."
    effect: read_only
    params:
      order_id:
        description: "The order number the customer gave"
      customer_id:
        description: "The signed-in customer ID"

GATHER:
  customer_id:
    prompt: "What is your customer ID?"
    type: string
    required: true
  order_id:
    prompt: "What is your order number?"
    type: string
    required: true

CONSTRAINTS:
  - REQUIRE customer_id IS SET AND order_id IS SET BEFORE calling lookup_order
    ON_FAIL: RESPOND "I need your customer ID and order number to look up the order."

HANDOFF:
  - TO: Returns_Agent
    WHEN: intent.category == "return_refund"
    PASS: [customer_id, order_id]
    SUMMARY: "Customer wants to return an item or get a refund on this order"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    PASS: [customer_id, order_id]
    SUMMARY: "Customer asks for a person"
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The customer asks for a person, or the order cannot be found after two tries"
      REASON: "Customer needs help with an order the agent cannot resolve"
      PRIORITY: medium
  context_for_human:
    - customer_id
    - order_id

  routing:
    connection: support_desk
    queue: "order_support"
    skills: [orders]
```

The agent has one tool, and it is `effect: read_only`. `lookup_order` takes `customer_id` so your API can refuse an order that belongs to someone else. The `LIMITATIONS` line and the handoff to `Returns_Agent` keep refund requests out of this agent.

### Returns and refunds

`agents/returns-agent.agent.abl`

```abl
AGENT: Returns_Agent
GOAL: "Check return eligibility, confirm the refund with the customer, start the return, and send refunds above the limit to a specialist"

PERSONA: "You are a fair, transparent returns specialist."

LIMITATIONS:
  - "Cannot override the return policy"
  - "Cannot issue a refund above 200 without specialist approval"

TOOLS:
  check_return_eligibility(order_id: string, item_id: string, customer_id: string) -> {eligible: boolean, reason: string, refund_amount: number, currency: string}
    description: "Check the return policy for one item. Project-local tool: replace with your returns API."
    effect: read_only
    params:
      order_id:
        description: "Order that contains the item"
      item_id:
        description: "Item to return"
      customer_id:
        description: "Customer who owns the order"

  create_return(order_id: string, item_id: string, return_reason: string) -> {return_id: string, label_url: string}
    description: "Create a return and a prepaid label. Project-local tool: replace with your returns API."
    effect: side_effect
    confirm: never
    params:
      order_id:
        description: "Order that contains the item"
      item_id:
        description: "Item to return"
      return_reason:
        description: "Return reason the customer chose"

  issue_refund(return_id: string, refund_amount: number) -> {refund_id: string, status: string}
    description: "Refund the original payment method. Project-local tool: replace with your payments API."
    effect: side_effect
    confirm: never
    params:
      return_id:
        description: "Return that the refund belongs to"
        default_source: runtime
        hidden: true
      refund_amount:
        description: "Refund amount in the order currency"
        default_source: runtime
        hidden: true
    context_access:
      read: [return_id, refund_amount]

MEMORY:
  session:
    - refund_amount
      TYPE: number
      READONLY: true
      DESCRIPTION: "Refund amount from the eligibility check. Set by the check step."
    - return_id
      TYPE: string
      READONLY: true
      DESCRIPTION: "Return reference from create_return. Set by the start_return step."

GATHER:
  customer_id:
    prompt: "What is your customer ID?"
    type: string
    required: true
  order_id:
    prompt: "What is your order number?"
    type: string
    required: true
  item_id:
    prompt: "Which item do you want to return?"
    type: string
    required: true
  return_reason:
    prompt: "Why are you returning it?"
    type: string
    required: true

FLOW:
  entry_point: collect

  steps:
    - collect
    - check
    - not_eligible
    - check_failed
    - route_by_amount
    - confirm
    - decide
    - start_return
    - refund
    - done
    - declined
    - review

  collect:
    REASONING: false
    GATHER: [customer_id, order_id, item_id, return_reason]
    THEN: check

  check:
    REASONING: false
    CALL: check_return_eligibility
      WITH:
        order_id: "{{order_id}}"
        item_id: "{{item_id}}"
        customer_id: "{{customer_id}}"
      AS: eligibility
    ON_RESULT:
      - IF: eligibility.eligible == true
        SET: refund_amount = eligibility.refund_amount
        THEN: route_by_amount
      - ELSE:
        THEN: not_eligible
    ON_FAIL:
      THEN: check_failed

  not_eligible:
    REASONING: false
    RESPOND: "This item cannot be returned. {{eligibility.reason}}"
    THEN: COMPLETE

  check_failed:
    REASONING: false
    RESPOND: "I could not check the return policy right now. A specialist will follow up."
    THEN: ESCALATE WITH REASON "Return eligibility check failed" PRIORITY medium

  route_by_amount:
    REASONING: false
    ON_RESULT:
      - IF: refund_amount IS SET AND refund_amount > 200
        THEN: review
      - ELSE:
        THEN: confirm

  review:
    REASONING: false
    RESPOND: "A refund of {{refund_amount}} {{eligibility.currency}} needs specialist approval. I am passing your request to a specialist."
    THEN: ESCALATE WITH REASON "Refund above the 200 agent limit needs approval" PRIORITY high

  confirm:
    REASONING: false
    GATHER:
      - return_confirmed: required
        type: boolean
        prompt: "I will start the return and refund {{refund_amount}} {{eligibility.currency}} to your original payment method. Do you confirm?"
    THEN: decide

  decide:
    REASONING: false
    ON_RESULT:
      - IF: return_confirmed == true
        THEN: start_return
      - ELSE:
        THEN: declined

  declined:
    REASONING: false
    RESPOND: "No problem. I did not start a return."
    THEN: COMPLETE

  start_return:
    REASONING: false
    CALL: create_return
      WITH:
        order_id: "{{order_id}}"
        item_id: "{{item_id}}"
        return_reason: "{{return_reason}}"
      AS: return_result
    ON_SUCCESS:
      SET: return_id = return_result.return_id
      THEN: refund
    ON_FAIL:
      RESPOND: "I could not start the return. Nothing was refunded."
      THEN: ESCALATE WITH REASON "Return creation failed after customer confirmation" PRIORITY high

  refund:
    REASONING: false
    CALL: issue_refund
      AS: refund_result
    ON_SUCCESS:
      THEN: done
    ON_FAIL:
      RESPOND: "Your return {{return_result.return_id}} is created, but the refund failed. A specialist will finish it."
      THEN: ESCALATE WITH REASON "Refund failed after return was created" PRIORITY high

  done:
    REASONING: false
    RESPOND: "Your return {{return_result.return_id}} is created. Print the label at {{return_result.label_url}}. Refund {{refund_result.refund_id}} is {{refund_result.status}}."
    THEN: COMPLETE

CONSTRAINTS:
  - REQUIRE return_confirmed == true BEFORE calling create_return
    ON_FAIL:
      RESPOND: "I need your confirmation before I start a return."
      GOTO: confirm

  - REQUIRE return_confirmed == true AND refund_amount IS SET AND refund_amount <= 200 BEFORE calling issue_refund
    ON_FAIL: HANDOFF Live_Agent

ESCALATE:
  context_for_human:
    - customer_id
    - order_id
    - item_id
    - return_reason
    - refund_amount

  routing:
    connection: support_desk
    queue: "refund_approvals"
    skills: [returns]
    metadata:
      order_id: "{{order_id}}"
      refund_amount: "{{refund_amount}}"
```

### Escalation target

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the customer that a specialist will take over, then escalate to the support queue"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Request needs a specialist"
      PRIORITY: high
  context_for_human:
    - customer_id

  routing:
    connection: support_desk
    queue: "general_support"
```

Variable sources in `Returns_Agent`:

- `customer_id`, `order_id`, `item_id`, and `return_reason` are `GATHER` fields. The `collect` step asks for them.
- `eligibility` is the output of `check_return_eligibility`. The `check` step copies `refund_amount` from it.
- `return_confirmed` is gathered in the `confirm` step.
- `return_result` and `refund_result` are the outputs of the two side-effect calls. The `start_return` step copies `return_id` from `return_result`.
- `issue_refund` reads `return_id` and `refund_amount` from the session. The model never supplies them.

## How it works

### Eligibility comes from a tool

The `check` step calls `check_return_eligibility` and routes on `eligibility.eligible`. If the call itself fails, `ON_FAIL` escalates. The agent never infers eligibility from conversation text.

### The limit is a flow branch

`route_by_amount` sends refunds above 200 to `review`. That step tells the customer and ends with `THEN: ESCALATE`. A flow `ESCALATE` terminal starts a full escalation. The desk receives the reason, the priority, the `context_for_human` fields, and the `routing` queue. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).

### Confirmation is a gathered boolean

A reasoning agent asks a tool confirmation question when a tool sets `confirm`. A `FLOW` `CALL` does not ask it. So `confirm: never` on these tools is intentional. The `confirm` step asks the customer with the exact amount. The `decide` step reads the answer.

### Constraints are the backstop

Two `BEFORE calling` constraints guard the side effects.

| Constraint | Blocks the call when | Result |
| ---------- | -------------------- | ------ |
| `return_confirmed == true` before `create_return` | The customer has not confirmed. | The flow returns to `confirm`. |
| `return_confirmed == true AND refund_amount IS SET AND refund_amount <= 200` before `issue_refund` | Not confirmed, amount missing, or amount above 200. | `Live_Agent` takes over and escalates. |

The flow branches already prevent both cases. The constraints run at every call, so a later edit to the flow cannot skip the guard. A constraint `ESCALATE` does not transfer the customer to a person. For that reason, the refund rule uses `HANDOFF Live_Agent`. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

Keep `IS SET` in the amount rule. After you publish, a missing value in an ordered comparison reads as 0. Without `IS SET`, a missing amount would pass `refund_amount <= 200`.

### The model cannot change the refund

`return_id` and `refund_amount` are `READONLY: true` session fields. `issue_refund` reads them as hidden `runtime` parameters through `context_access`. The model cannot write them and does not see them as tool inputs.

### Failure paths

| Failure | What happens |
| ------- | ------------ |
| Item not eligible | The agent says the `reason` from the tool and completes. |
| Eligibility check fails | Escalation with priority `medium`. |
| Customer says no | The agent says it did not start a return and completes. |
| `create_return` fails | The customer hears that nothing was refunded. Escalation with priority `high`. |
| `create_return` works, `issue_refund` fails | The customer hears that the return exists. Escalation with priority `high`. |

The last row leaves a return without a refund. The flow does not retry the refund. Make `issue_refund` safe to run twice for one `return_id`, so a specialist can finish it.

## Common variations

### Let a reasoning agent run the refund

Use a reasoning agent when the refund conversation is open-ended and the customer already has an approved amount. Set `confirm: when_side_effects` so the runtime asks the customer before the tool runs. `immutable` locks the inputs after the customer approves. A deterministic `ESCALATE` trigger starts a full escalation when the amount passes the limit. The constraint stays as the backstop at the tool call.

`agents/refund-assistant-agent.agent.abl`

```abl
AGENT: Refund_Assistant_Agent
GOAL: "Refund a returned order after the customer confirms. Send refunds above 200 to a specialist."

PERSONA: "You are a careful refund assistant."

EXECUTION:
  inline_gather: true

TOOLS:
  issue_refund(order_id: string, refund_amount: number) -> {refund_id: string, status: string}
    description: "Refund the order to the original payment method. Project-local tool: replace with your payments API."
    effect: side_effect
    confirm: when_side_effects
    immutable: [order_id, refund_amount]
    params:
      order_id:
        description: "Order to refund"
      refund_amount:
        description: "Refund amount in the order currency"

GATHER:
  order_id:
    prompt: "What is the order number?"
    type: string
    required: true
  refund_amount:
    prompt: "What is the refund amount from your return approval?"
    type: currency
    required: true

CONSTRAINTS:
  - REQUIRE refund_amount IS SET AND refund_amount <= 200 BEFORE calling issue_refund
    ON_FAIL: HANDOFF Live_Agent

ESCALATE:
  triggers:
    - WHEN: refund_amount > 200
      REASON: "Refund above the 200 agent limit needs approval"
      PRIORITY: high
  context_for_human:
    - order_id
    - refund_amount
  routing:
    connection: support_desk
    queue: "refund_approvals"
    skills: [returns]
```

Variable sources: `order_id` and `refund_amount` are `GATHER` fields. In a real project, take the amount from your returns system, not from the customer. See [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow).

### Let the backend decide approval

The example keeps the limit in ABL. If your policy has many rules, return a boolean such as `needs_approval` from `check_return_eligibility` and route on it in `route_by_amount`. Policy changes then need no agent change.

### Refund after the item arrives

The example refunds when the return is created. Many policies refund after the warehouse receives the item. In that case, end the flow after `create_return` and run `issue_refund` from your receiving process. Apply the same confirmation and limit rules there.

### Track orders with a flow

`Order_Tracking_Agent` lets the model word each status. If you need exact wording per status, move the lookup into a `FLOW` step with `CALL: lookup_order` and one `RESPOND` per status. See [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps).

## Verification

Run each case in a test conversation and inspect the trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Test | Expected result |
| ---- | --------------- |
| "Where is order A1001?" | Handoff to `Order_Tracking_Agent`. `lookup_order` runs. No other tool runs. |
| "Where is my order?" with no order number | The agent asks for the order number. `lookup_order` does not run. |
| "I want to return the blue jacket from A1001." Eligible, amount 80. | Handoff to `Returns_Agent`. The agent asks "refund 80 ... Do you confirm?". |
| Answer "yes" | `create_return`, then `issue_refund`. The final message has the return ID and refund ID. |
| Answer "no" | No side-effect tool runs. The agent says it did not start a return. |
| Eligible, amount 250 | Escalation with priority `high`. No confirmation question. `create_return` does not run. |
| Not eligible | The agent says the reason. No side-effect tool runs. |
| `check_return_eligibility` fails | Escalation with priority `medium`. |
| `issue_refund` fails | The customer hears that the return exists. Escalation with priority `high`. |
| "Refund my order" during order tracking | Handoff to `Returns_Agent` with `customer_id` and `order_id`. |
| "I want to talk to a person" | Handoff to `Live_Agent` and an escalation. |

Check these items in the trace:

- Which agent owns each turn.
- Which tool ran, and with which inputs.
- That the amount in the confirmation prompt matches the amount `issue_refund` used.
- The escalation reason and priority.

## Production readiness checklist

- The three tools exist and return the fields named in their signatures.
- `lookup_order` and `check_return_eligibility` refuse an order that does not belong to the customer.
- `issue_refund` is idempotent for one `return_id`.
- The project has the `support_desk` connection and the queues `order_support`, `refund_approvals`, and `general_support`.
- The limit of 200 matches your policy and your currency.
- You tested every row of the verification table, including the failure rows.
- You tested a customer who changes the item after seeing the amount. The flow must ask again.
- You monitor escalations by reason. A rising count of `Refund failed after return was created` points to a payments problem.
- The customer ID comes from an authenticated session.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Giving the order tracking agent a refund tool | One agent feels simpler. | Keep reads and writes in separate agents. |
| Letting the model pass the refund amount | The tool parameter is model-visible. | Use `READONLY` memory and a hidden `runtime` parameter. |
| Setting `confirm: when_side_effects` in a flow and expecting a question | The tool confirmation question belongs to reasoning agents. | Gather a boolean in a flow step. |
| Relying on a constraint `ESCALATE` to reach a person | It looks like an escalation. | Use `HANDOFF` to `Live_Agent`, a flow `THEN: ESCALATE`, or an `ESCALATE` trigger. |
| Skipping `routing` on `ESCALATE` | The block exists, so it seems complete. | Add `routing` with `connection`, `queue`, or `skills`. |
| Two intents that overlap | Descriptions share words such as "order". | Keep `INTENTS` descriptions distinct and test borderline phrases. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Refund request goes to order tracking | Two intents overlap. | The `INTENTS` descriptions. Test the utterance. |
| Customer is asked for the customer ID again | Each specialist gathers it. | Read it from the session, or pass it in the handoff. |
| Escalation shows a message but no person joins | A constraint `ESCALATE` fired, or `routing` is missing. | The trace source. The `routing` block. |
| Handoff to `Live_Agent` but no transfer | `Live_Agent` has no trigger. | Keep `WHEN: true` under `triggers`. |
| Refund above 200 is not escalated | `refund_amount` is not set. | The `check` step output and its `SET`. |
| `issue_refund` is blocked | `return_confirmed` is not true, or the amount is above 200. | The blocked-call trace and the constraint text. |
| Warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | The rule uses `<`, `<=`, `>`, or `>=`. | Expected. After you publish, a missing value in an ordered comparison reads as 0 instead of failing. The `IS SET` check covers it. |
| Warning `RUNTIME_PRIVATE_KEY_MODEL_WRITABLE` | A hidden runtime parameter reads a writable field. | Add `READONLY: true` to the memory field. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
