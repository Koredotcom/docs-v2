# How to build a customer support triage agent

Use this pattern when one entry point must identify a support request, route it to the right specialist, open a case or answer, and hand the conversation to a person when automation must stop.

## Concept

A triage agent is a supervisor plus specialists. The supervisor classifies each request and routes it. It does not solve problems. Each specialist owns one job, one set of tools, and one exit to a human.

| Part | Role | ABL construct |
| ---- | ---- | ------------- |
| Front door | Classifies the request and picks the route | `SUPERVISOR` with `BEHAVIOR: ROLE: router`, `INTENTS`, `HANDOFF` |
| Specialists | Collect data, call tools, finish the job | `AGENT` with `GATHER`, `TOOLS`, `CONSTRAINTS`, `COMPLETE` |
| Escape hatch | Sends the case and its context to the human desk | `AGENT` with `ESCALATE` |
| Tool bindings | Connect tool names to your APIs | `.tools.abl` file |

### Decision points

| Decision | Choose | Why |
| -------- | ------ | --- |
| One agent or several | Several when the categories need different tools or limits. See [How to decide whether to build one agent or multiple specialist agents](/agent-platform/abl/how-to/choose-single-agent-or-specialists). | Narrow specialists give narrow tool access and clear tests. |
| Supervisor role | `router` | A router only routes. It asks the customer one question when no route fits. It cannot use `DELEGATE`. |
| Route condition | `intent.category == "..."` | Stable labels for testing and traces. See [How to route users by intent](/agent-platform/abl/how-to/route-by-user-intent). |
| Who keeps the conversation | `RETURN: false` for owned work, `RETURN: true` for a short lookup | See [How to transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff). |
| How a person gets involved | One shared escalation agent | One place sets the queue, skills, and context. |
| Context passed | `PASS` plus `HISTORY: summary_only` | Specialists get the facts, not the whole transcript. See [How to choose the handoff history scope](/agent-platform/abl/how-to/choose-handoff-history-scope). |

The human escape hatch is a separate agent. Its `ESCALATE` trigger is `WHEN: true`, so the agent escalates on its first turn. Specialists and the supervisor route to it. See [How to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human) for escalation rules.

## Project layout

Put all files in one project. A project has one supervisor.

| File | Content |
| ---- | ------- |
| `agents/support-triage-supervisor.agent.abl` | Router |
| `agents/order-status-agent.agent.abl` | Order lookup specialist |
| `agents/billing-support-agent.agent.abl` | Billing case specialist |
| `agents/technical-support-agent.agent.abl` | Technical case specialist |
| `agents/human-escalation-agent.agent.abl` | Human handoff |
| `tools/support-tools.tools.abl` | HTTP tool bindings |

## Build the project

### 1. Write the supervisor

The supervisor declares four intent categories. The first route sends complaints and requests for a person to the escalation agent. `PASS` carries `email` and `summary`, which the model fills from what the customer said.

`agents/support-triage-supervisor.agent.abl`

```abl
SUPERVISOR: Support_Triage_Supervisor
GOAL: "Identify what the customer needs and route the request to the right support specialist"

BEHAVIOR:
  ROLE: router

INTENTS:
  order_status: "Order tracking, shipping, or delivery questions."
  billing: "Invoices, charges, refunds, or payment problems."
  technical: "Product faults, errors, setup, or troubleshooting."
  human_help: "The customer asks for a person, a manager, or files a complaint."

HANDOFF:
  - TO: Human_Escalation_Agent
    WHEN: intent.category == "human_help"
    PASS: [email, summary]
    SUMMARY: "Customer asks for a person or has a complaint."
    HISTORY: full
    RETURN: false
    ON_FAILURE: RESPOND "I cannot reach a support specialist right now. Please try again shortly."

  - TO: Order_Status_Agent
    WHEN: intent.category == "order_status"
    PASS: [email]
    SUMMARY: "Customer needs the status of an order."
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: continue
    ON_FAILURE: RESPOND "I cannot check orders right now. Please try again shortly."

  - TO: Billing_Support_Agent
    WHEN: intent.category == "billing"
    PASS: [email, summary]
    SUMMARY: "Customer has a billing or refund problem."
    HISTORY: summary_only
    RETURN: false

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical"
    PASS: [email, summary]
    SUMMARY: "Customer has a product problem."
    HISTORY: summary_only
    RETURN: false
```

Why each setting:

- `ROLE: router` blocks direct answers. When no category fits, the router asks one clarifying question.
- Route order is priority. The human route is first.
- `ON_RETURN: action: continue` lets the supervisor resume after the order lookup without replaying the request.
- `ON_FAILURE: RESPOND` gives the customer a message when a handoff fails before the target accepts it.

### 2. Write the order status specialist

This specialist gathers the order ID and email, calls a read-only tool, and completes only when the tool returns a status. The `on_result` block copies the tool result into session memory. `COMPLETE` reads that memory.

`agents/order-status-agent.agent.abl`

```abl
AGENT: Order_Status_Agent
GOAL: "Look up an order and tell the customer its status"

PERSONA: "You are a precise order-status specialist. You explain the result in plain language."

TOOLS:
  get_order_status(order_id: string, email: string) -> {success: boolean, status: string, carrier: string, eta: string}
    description: "Look up an order by order ID and the email on the order."
    effect: read_only
    params:
      order_id:
        description: "Order ID from the customer"
      email:
        description: "Email address on the order"
    on_result:
      SET:
        order_status = result.status
        carrier = result.carrier
        eta = result.eta

GATHER:
  order_id:
    prompt: "What is the order ID?"
    type: string
    required: true
  email:
    prompt: "What email address did you use for the order?"
    type: string
    required: true

MEMORY:
  session:
    - order_status
      TYPE: string
      DESCRIPTION: "Order status returned by get_order_status."
    - carrier
      TYPE: string
      DESCRIPTION: "Carrier returned by get_order_status."
    - eta
      TYPE: string
      DESCRIPTION: "Delivery estimate returned by get_order_status."

CONSTRAINTS:
  - REQUIRE order_id IS SET AND email IS SET BEFORE calling get_order_status
    ON_FAIL: RESPOND "I need the order ID and the email on the order before I can look it up."

INSTRUCTIONS:
  - text: |
      When order_id and email are set, call get_order_status.
      If the order is not found or the email does not match, ask the customer to check the details.

HANDOFF:
  - TO: Human_Escalation_Agent
    WHEN: "the customer asks for a person"
    PASS: [email]
    SUMMARY: "Order customer needs a person."
    RETURN: false

ON_ERROR:
  tool_error:
    RESPOND: "I could not look up the order right now."
    RETRY: 1
    THEN: HANDOFF Human_Escalation_Agent

COMPLETE:
  - WHEN: order_status IS SET
    RESPOND: "Your order is {{order_status}} with {{carrier}}. Estimated delivery: {{eta}}. Is there anything else I can help with?"
```

Variable sources:

- `order_id`: `GATHER` field.
- `email`: `PASS` from the supervisor, or the `GATHER` prompt when the customer did not state it.
- `order_status`, `carrier`, `eta`: set from the `get_order_status` result.

The `CONSTRAINTS` rule blocks the tool call until both inputs exist. See [How to block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

If the tool fails twice, `ON_ERROR` hands off to the escalation agent. If the order is not found, `order_status` stays empty. The agent stays in control and asks the customer to check the details.

### 3. Write the billing and technical specialists

Both open a case. The case tool has a side effect, so the tool declares `confirm: when_side_effects`. The customer confirms before the case opens.

`agents/billing-support-agent.agent.abl`

```abl
AGENT: Billing_Support_Agent
GOAL: "Open a billing support case with the details a billing specialist needs"

PERSONA: "You are a calm billing support specialist."

TOOLS:
  create_billing_case(summary: string, email: string) -> {success: boolean, case_id: string}
    description: "Open a billing support case."
    effect: side_effect
    confirm: when_side_effects
    params:
      summary:
        description: "Short description of the problem"
      email:
        description: "Customer follow-up email"
    on_result:
      SET:
        case_id = result.case_id

GATHER:
  summary:
    prompt: "Briefly, what is the billing problem?"
    type: string
    required: true
  email:
    prompt: "What email should the billing team use to follow up?"
    type: string
    required: true

MEMORY:
  session:
    - case_id
      TYPE: string
      DESCRIPTION: "Case reference returned by create_billing_case."

CONSTRAINTS:
  - REQUIRE summary IS SET AND email IS SET BEFORE calling create_billing_case
    ON_FAIL: RESPOND "I need a short description and your email before I can open a case."

INSTRUCTIONS:
  - text: |
      Call create_billing_case.
      Give the customer the case ID from the result.

HANDOFF:
  - TO: Human_Escalation_Agent
    WHEN: "the customer asks for a person or is unhappy with the answer"
    PASS: [email, summary]
    SUMMARY: "Billing customer needs a person."
    RETURN: false

ON_ERROR:
  tool_error:
    RESPOND: "I could not open the case right now."
    RETRY: 1
    THEN: HANDOFF Human_Escalation_Agent

COMPLETE:
  - WHEN: case_id IS SET
    RESPOND: "I opened case {{case_id}}. The billing team will email you at {{email}}."
```

`agents/technical-support-agent.agent.abl`

```abl
AGENT: Technical_Support_Agent
GOAL: "Troubleshoot a product problem and open a support case when it stays unresolved"

PERSONA: "You are a clear, patient technical support specialist."

TOOLS:
  create_technical_case(summary: string, email: string) -> {success: boolean, case_id: string}
    description: "Open a technical support case."
    effect: side_effect
    confirm: when_side_effects
    params:
      summary:
        description: "Short description of the problem"
      email:
        description: "Customer follow-up email"
    on_result:
      SET:
        case_id = result.case_id

GATHER:
  summary:
    prompt: "What is the problem, and what have you tried?"
    type: string
    required: true
  email:
    prompt: "What email should support use to follow up?"
    type: string
    required: true

MEMORY:
  session:
    - case_id
      TYPE: string
      DESCRIPTION: "Case reference returned by create_technical_case."

CONSTRAINTS:
  - REQUIRE summary IS SET AND email IS SET BEFORE calling create_technical_case
    ON_FAIL: RESPOND "I need a description and your email before I can open a case."

INSTRUCTIONS:
  - text: |
      Suggest troubleshooting steps first.
      If the problem stays unresolved, call create_technical_case.
      Give the customer the case ID from the result.

HANDOFF:
  - TO: Human_Escalation_Agent
    WHEN: "the customer asks for a person or reports a safety, data loss, or outage problem"
    PASS: [email, summary]
    SUMMARY: "Technical customer needs a person."
    RETURN: false

ON_ERROR:
  tool_error:
    RESPOND: "I could not open the case right now."
    RETRY: 1
    THEN: HANDOFF Human_Escalation_Agent

COMPLETE:
  - WHEN: case_id IS SET
    RESPOND: "I opened case {{case_id}}. Support will email you at {{email}}."
```

The two agents differ in their tool, their instructions, and their escalation condition. The technical agent also escalates on safety, data loss, or outage reports.

The `WHEN` text in each specialist `HANDOFF` is quoted plain language. The model decides when it applies.

### 4. Write the escalation agent

`ESCALATE` with `WHEN: true` fires before the model runs on the agent's first turn. The runtime creates a task, selects the routing entry, and starts the transfer. The human desk receives `email` and `summary`.

`agents/human-escalation-agent.agent.abl`

```abl
AGENT: Human_Escalation_Agent
GOAL: "Tell the customer a person will take over, and pass the case to the support desk"

GATHER:
  email:
    prompt: "What email should the support desk use to follow up?"
    type: string
    required: false
  summary:
    prompt: "Briefly, what do you need help with?"
    type: string
    required: false

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Customer needs a support specialist"
      PRIORITY: medium
      TAGS: [support, triage]

  context_for_human:
    - email
    - summary

  routing:
    connection: support_desk
    queue: "general_support"
    skills: [support]
```

The `GATHER` fields are optional. They exist so the values passed by `PASS` have a place to land. The agent does not ask for them.

`support_desk` is a project-local assumption. It names a human-agent connection in your project. The queue `general_support` and the skill `support` must exist on that desk. Without a working connection, the platform records the task and marks the session escalated, but no person connects. See [How to package human escalation context](/agent-platform/abl/how-to/package-human-escalation-context).

### 5. Bind the tools

The agents declare tool signatures. This file binds them to your API. Replace `https://support.example.com/api` with your service URL and configure its bearer credential.

`tools/support-tools.tools.abl`

```abl
TOOLS:
  base_url: "https://support.example.com/api"
  auth: bearer
  timeout: 8000

  get_order_status(order_id: string, email: string) -> {success: boolean, status: string, carrier: string, eta: string}
    description: "Look up an order by order ID and the email on the order."
    type: http
    endpoint: "/orders/status"
    method: POST
    effect: read_only

  create_billing_case(summary: string, email: string) -> {success: boolean, case_id: string}
    description: "Open a billing support case."
    type: http
    endpoint: "/cases/billing"
    method: POST
    effect: side_effect
    confirm: when_side_effects

  create_technical_case(summary: string, email: string) -> {success: boolean, case_id: string}
    description: "Open a technical support case."
    type: http
    endpoint: "/cases/technical"
    method: POST
    effect: side_effect
    confirm: when_side_effects
```

## How a request flows

| Customer says | Route | Result |
| ------------- | ----- | ------ |
| "Where is my order 1042?" | `Order_Status_Agent`, returnable | Tool call, status reply, control returns to the supervisor. |
| "I was charged twice." | `Billing_Support_Agent`, permanent | Gathers summary and email, confirms, opens a billing case. |
| "My device will not turn on." | `Technical_Support_Agent`, permanent | Troubleshoots, then opens a technical case if unresolved. |
| "Let me talk to a person." | `Human_Escalation_Agent`, permanent | Escalates on the first turn. |
| "Hello" | None | The router asks what the customer needs. |
| Case tool fails twice | Specialist `ON_ERROR` | Hands off to `Human_Escalation_Agent`. |

## Common variations

### Let customers raise a second topic

Set `RETURN: true` on the billing and technical routes. When a specialist finishes, the supervisor replays the customer's latest message and routes again. Replace the supervisor with this version. It is a full document. Keep the other agents.

```abl
SUPERVISOR: Support_Triage_Supervisor
GOAL: "Identify what the customer needs and route the request to the right support specialist"

BEHAVIOR:
  ROLE: router

INTENTS:
  billing: "Invoices, charges, refunds, or payment problems."
  technical: "Product faults, errors, setup, or troubleshooting."

HANDOFF:
  - TO: Billing_Support_Agent
    WHEN: intent.category == "billing"
    PASS: [email, summary]
    SUMMARY: "Customer has a billing or refund problem."
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: resume_intent
      resume_with: latest_session_user_utterance

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical"
    PASS: [email, summary]
    SUMMARY: "Customer has a product problem."
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: resume_intent
      resume_with: latest_session_user_utterance
```

This version drops the order and human routes to stay short. Keep them in your project. Add `INTENTS` and routes for every category you support. See [How to resume after a child or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent).

### Escalate from inside the specialist

Skip the shared escalation agent when a specialist must escalate to its own queue. Replace the technical agent with this version. The model starts the escalation when the customer reports a safety, data loss, or outage problem.

```abl
AGENT: Technical_Support_Agent
GOAL: "Troubleshoot a product problem and open a support case when it stays unresolved"

TOOLS:
  create_technical_case(summary: string, email: string) -> {success: boolean, case_id: string}
    description: "Open a technical support case."
    effect: side_effect
    confirm: when_side_effects
    params:
      summary:
        description: "Short description of the problem"
      email:
        description: "Customer follow-up email"
    on_result:
      SET:
        case_id = result.case_id

GATHER:
  summary:
    prompt: "What is the problem, and what have you tried?"
    type: string
    required: true
  email:
    prompt: "What email should support use to follow up?"
    type: string
    required: true

MEMORY:
  session:
    - case_id
      TYPE: string
      DESCRIPTION: "Case reference returned by create_technical_case."

ESCALATE:
  triggers:
    - WHEN: "the customer reports a safety, data loss, or outage problem"
      REASON: "Safety, data loss, or outage report"
      PRIORITY: critical
      TAGS: [technical, urgent]

  context_for_human:
    - email
    - summary

  routing:
    connection: support_desk
    queue: "technical_urgent"
    skills: [support]
    priority: 1

COMPLETE:
  - WHEN: case_id IS SET
    RESPOND: "I opened case {{case_id}}. Support will email you at {{email}}."
```

The platform shows the model an escalate action only when the block has a trigger. If the agent also has a deterministic trigger and none matches, the platform refuses the model's escalate action. Do not mix the two types.

### Handle unclear requests

A router asks one question when no route fits. To send vague requests to a dedicated agent, add a last route with a quoted `WHEN`. See [How to route unclear or unsupported requests to a fallback agent](/agent-platform/abl/how-to/route-to-fallback-agent) and [How to clarify before routing](/agent-platform/abl/how-to/clarify-before-routing).

### Customers who bundle requests

For messages such as "track my order and dispute a charge", see [How to handle messages that contain multiple user intents](/agent-platform/abl/how-to/handle-multiple-intents). A `router` routes one request at a time.

### Pass context to specialists

See [How to pass fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents) and [How to pass a summary during a handoff](/agent-platform/abl/how-to/pass-summary-during-handoff).

## Verification

Run these cases in a test session for the project.

| Utterance | Expected route | Expected state or reply |
| --------- | -------------- | ----------------------- |
| "Where is order 1042? My email is a@example.com." | `handoff_to_Order_Status_Agent` | Tool call with both inputs. Reply shows status, carrier, and ETA. |
| "Where is my order?" | `Order_Status_Agent` | The agent asks for the order ID and email. |
| "I was charged twice." | `Billing_Support_Agent` | Prompts for summary and email. Confirmation before the case. Reply names the case ID. |
| "My router keeps rebooting." | `Technical_Support_Agent` | Troubleshooting first. Case on request or when unresolved. |
| "I want to speak to a manager." | `Human_Escalation_Agent` | Escalation message. A task in the `general_support` queue. |
| "Hi" | No route | One clarifying question from the router. |
| Order tool returns an error twice | Specialist `ON_ERROR` | Handoff to `Human_Escalation_Agent`. |

Inspect the routing trace for each case. See [How to debug routing with traces](/agent-platform/abl/how-to/debug-routing-traces). Check the chosen route, the passed fields, and the escalation outcome.

## Production readiness checklist

- Every `TO:` target exists in the project. A missing target fails validation.
- The `support_desk` connection, queue, and skill exist, and an agent is online.
- The tool bindings point to a reachable API with working credentials.
- Test no-match, ambiguous, tool failure, tool timeout, and "customer refuses to give an email".
- Keep intent descriptions distinct. Two similar categories cause inconsistent routing.
- Check traces after each change to routes or intents.
- Define who owns the `general_support` queue and the target response time.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Adding a second supervisor | A new entry point seems natural | A project has one supervisor. A second fails with `E728`. |
| `RETURN: True` or `"true"` | Case differs from the parser | Write `RETURN: true` in lowercase. |
| Specialist completes before the tool runs | `COMPLETE` reads gathered fields only | Complete on a value the tool result sets, as the order agent does. |
| Tool parameter has no `GATHER` source | Compiler cannot find a structured source | Name a required `GATHER` field after each tool parameter, or pass it with `PASS`. |
| `ON_ERROR` handoff rejected | Target missing from the agent's `HANDOFF` | Declare a `HANDOFF` to the same target. |
| Escalation reaches no person | No connection or routing | Set `routing` and create the human-agent connection. |
| `ESCALATE` in `CONSTRAINTS` used as a transfer | `ON_FAIL: ESCALATE` only marks the session | Use an `ESCALATE:` block or an escalation agent. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Request goes to the wrong specialist | Overlapping intent descriptions | Rewrite the `INTENTS` descriptions. Read the routing trace. |
| The router never routes | No route matches the category | Check the `intent.category` values against `INTENTS`. |
| Warning `UNDECLARED_INTENT_CATEGORY` | Typo in a `WHEN` category | Match the `INTENTS` names exactly. |
| Specialist asks for an email the customer already gave | The model did not fill `PASS` | Ask for the value again or tighten the intent prompt. Check the trace. |
| Case created without confirmation | `confirm` missing on the tool | Set `confirm: when_side_effects`. |
| Customer sees the escalation message but no person joins | No working human-agent connection | Check the connection, queue, and skills. |
| Tool never runs | A `REQUIRE ... BEFORE calling` rule fails | Read the trace for the blocked call and the missing field. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to define clear responsibilities for each enterprise agent](/agent-platform/abl/how-to/define-agent-responsibilities)
- [How to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [How to block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
