# How to build internal HR, IT, and employee helpdesk agents

Use this pattern when employees ask an assistant in Microsoft Teams or Slack about HR policies, IT problems, tickets, and access. The assistant answers policy questions from a knowledge base, acts only for the employee it identifies, and passes confidential HR matters to a person.

## Concept

Four decisions shape this pattern.

| Decision | Choose | Why |
| -------- | ------ | --- |
| Who is the employee | Take identity from the channel. Teams and Slack supply a verified identity. | The employee never types an ID. The model cannot change it. |
| Knowledge, tool, or person | Policy questions use knowledge search. Actions use tools. Confidential matters go to staff. | Each request type gets the safeguard it needs. |
| Who approves access | Your access workflow. The agent only submits the request. | The agent cannot grant access, so a wrong answer cannot either. |
| What the model may see | Keep confidential HR matters out of the model. Route on intent, send no history. | The staff queue gets the case. No other agent reads it. |

### Route by request type

| Request | Route | Tool or action | Side effect |
| ------- | ----- | -------------- | ----------- |
| "How many vacation days do I get?" | `HR_Policy_Agent` | `search_hr_policies` (SearchAI knowledge search). | None. |
| "My laptop will not boot." | `IT_Ticket_Agent` | `create_ticket`. | Creates a ticket. Needs confirmation. |
| "Reset my password." or "Status of INC-1001?" | `IT_Self_Service_Agent` | `reset_password`, `get_ticket_status`. | Reset sends a link. Needs confirmation. |
| "I need access to the finance tool." | `Access_Request_Agent` | `check_access_policy`, `submit_access_request`. | Submits a request. Needs confirmation. |
| "I want to report my manager." | `HR_Staff_Agent` | None. Escalates to the `hr_confidential` queue. | Starts a human transfer. |
| "Let me talk to someone." | `IT_Staff_Agent` | None. Escalates to the `it_support` queue. | Starts a human transfer. |

### Where employee identity comes from

| Source | Identity tier | Use |
| ------ | ------------- | --- |
| Teams or Slack with a resolved user | `2` (provider verified). `session.customerId` holds the provider user ID. | The employee acts on their own data. |
| No resolved identity | `0` | Answer policy questions. Send everything else to staff. |

This article trusts tier 2 only. The same rule appears in [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent), which also covers in-conversation verification for channels that give no identity.

## Minimal working example

Put all seven files in one project.

Project-local assumptions:

- The tools `create_ticket`, `get_ticket_status`, `reset_password`, `check_access_policy`, and `submit_access_request` need execution bindings, such as HTTP endpoints in a project tools file.
- The `search_hr_policies` knowledge index `hr-policies` exists. Replace `index_id` with yours.
- The human-agent connections `hr_desk` and `it_desk` exist, with the queues `hr_questions`, `hr_confidential`, `it_support`, and `access_requests`.
- `employee_id` and `employee_verified` come from `ON_START` in the supervisor. Specialists receive them through `PASS`.

### Supervisor

`agents/helpdesk-supervisor.agent.abl`

```abl
SUPERVISOR: Helpdesk_Supervisor
GOAL: "Route employee requests to HR policy, IT support, access requests, or HR and IT staff"

PERSONA: "A discreet, concise employee helpdesk assistant."

INTENTS:
  hr_policy: "Question about a company policy, such as leave, benefits, travel, or expenses"
  sensitive_hr: "Personal or confidential HR matter, such as a complaint, harassment, pay dispute, medical leave, or termination"
  it_issue: "Report an IT problem, such as a laptop or device that fails, software that does not work, or a network problem"
  it_self_service: "Reset a password, or ask about the status of an existing IT ticket"
  access_request: "Request for access to a system, application, shared folder, or role"
  human_help: "Employee asks for a person, or the request fits no other category"

MEMORY:
  session:
    - NAME: employee_verified
      TYPE: boolean
      READONLY: true
    - NAME: employee_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

ON_START:
  SET:
    employee_verified = session.identityTier == 2
    employee_id = IF(session.identityTier == 2, session.customerId, null)
  BRANCHES:
    - IF: employee_verified == true
      RESPOND: "Hi. I can help with HR policies, IT issues, tickets, and access requests."
    - ELSE:
      RESPOND: "Hi. I could not confirm who you are from this channel. I can answer policy questions. A person will handle everything else."

HANDOFF:
  - TO: HR_Staff_Agent
    WHEN: intent.category == "sensitive_hr"
    SUMMARY: "Employee raised a confidential HR matter. Do not discuss it with the employee here."
    PASS: [employee_id, employee_verified]
    HISTORY: none
    RETURN: false

  - TO: IT_Staff_Agent
    WHEN: employee_verified != true AND (intent.category == "it_issue" OR intent.category == "it_self_service" OR intent.category == "access_request")
    SUMMARY: "Employee identity is not verified. Staff must verify before any action."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: HR_Policy_Agent
    WHEN: intent.category == "hr_policy"
    SUMMARY: "Employee asks a policy question."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: IT_Ticket_Agent
    WHEN: employee_verified == true AND intent.category == "it_issue"
    SUMMARY: "Verified employee reports an IT problem. Open a ticket."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: IT_Self_Service_Agent
    WHEN: employee_verified == true AND intent.category == "it_self_service"
    SUMMARY: "Verified employee wants a password reset or a ticket status."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: Access_Request_Agent
    WHEN: employee_verified == true AND intent.category == "access_request"
    SUMMARY: "Verified employee requests access to a system."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false

  - TO: IT_Staff_Agent
    WHEN: intent.category == "human_help"
    SUMMARY: "Employee asks for a person."
    PASS: [employee_id, employee_verified]
    HISTORY: summary_only
    RETURN: false
```

The first route sends `sensitive_hr` before any other route. It sets `HISTORY: none`, so the staff agent receives no earlier messages. `PASS` still sends the two identity fields.

### HR policy answers

`agents/hr-policy-agent.agent.abl`

```abl
AGENT: HR_Policy_Agent
GOAL: "Answer employee policy questions from the HR policy knowledge base only"

PERSONA: "A factual HR policy assistant. Quote the policy. Never guess."

LIMITATIONS:
  - "Cannot give advice on a personal HR case"
  - "Cannot answer from memory when the knowledge base returns nothing"

TOOLS:
  search_hr_policies(query?: string) -> {results: object[]}
    description: "Search the HR policy knowledge base. Project-local assumption: replace index_id with your Knowledge Base index."
    type: searchai
    index_id: "hr-policies"
    kb_name: "HR Policies"
    params:
      query:
        description: "The employee's policy question, in plain words"
    search_instructions: "Prefer the most recent policy version when duplicates exist."
    business_rules: |
      [
        {
          "id": "hide_drafts",
          "when": { "kind": "always" },
          "then": {
            "hide": [{ "field": "status", "operator": "eq", "value": "draft" }]
          }
        }
      ]

MEMORY:
  session:
    - NAME: employee_verified
      TYPE: boolean
      READONLY: true
    - NAME: employee_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

HANDOFF:
  - TO: HR_Staff_Agent
    WHEN: intent.category == "sensitive_hr"
    SUMMARY: "Employee raised a confidential HR matter."
    PASS: [employee_id, employee_verified]
    HISTORY: none
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The knowledge base has no answer, or the employee asks for a person"
      REASON: "Policy question needs HR staff"
      PRIORITY: low
  context_for_human:
    - employee_id
  routing:
    connection: hr_desk
    queue: "hr_questions"
```

`hide_drafts` removes draft policies from every search. The `LIMITATIONS` lines and the escalation trigger cover a question the knowledge base cannot answer.

### IT ticket

`agents/it-ticket-agent.agent.abl`

```abl
AGENT: IT_Ticket_Agent
GOAL: "Open an IT ticket for the verified employee after the employee confirms it"

PERSONA: "A calm IT support assistant. Ask one question at a time."

LIMITATIONS:
  - "Cannot grant access to a system"
  - "Cannot fix a device remotely"

TOOLS:
  create_ticket(category: string, summary: string, employee_id: string) -> {ticket_id: string, status: string}
    description: "Create an IT ticket for the verified employee. Project-local tool: bind it to your IT service management API."
    effect: side_effect
    confirm: when_side_effects
    immutable: [category, summary]
    params:
      category:
        description: "Ticket category: device, software, network, or other"
      summary:
        description: "One-sentence description of the problem"
      employee_id:
        description: "Verified employee ID from the session"
        source: runtime
        value: employee_id
        hidden: true
    context_access:
      read: [employee_id]

MEMORY:
  session:
    - NAME: employee_verified
      TYPE: boolean
      READONLY: true
    - NAME: employee_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

GATHER:
  category:
    prompt: "Is this about a device, software, the network, or something else?"
    type: string
    required: true
    validate: enum(device, software, network, other)
  summary:
    prompt: "What is the problem? One sentence is enough."
    type: string
    required: true

CONSTRAINTS:
  - REQUIRE employee_verified == true BEFORE calling create_ticket
    ON_FAIL: RESPOND "I cannot confirm who you are, so I cannot open a ticket."

ESCALATE:
  triggers:
    - WHEN: "The employee asks for a person, or the problem blocks all work and the ticket tool failed"
      REASON: "IT issue needs staff"
      PRIORITY: medium
  context_for_human:
    - employee_id
    - category
    - summary
  routing:
    connection: it_desk
    queue: "it_support"
```

`employee_id` is a hidden runtime parameter. The model never sees it or chooses it. `confirm: when_side_effects` makes the runtime ask the employee before it runs the tool. `immutable` locks the category and summary after the employee agrees.

### Password reset and ticket status

`agents/it-self-service-agent.agent.abl`

```abl
AGENT: IT_Self_Service_Agent
GOAL: "Reset the password of the verified employee and report the status of the employee's own tickets"

PERSONA: "A calm IT support assistant. Never reveal details of a ticket that belongs to someone else."

LIMITATIONS:
  - "Cannot reset the password of another employee"
  - "Cannot read or change a ticket that belongs to another employee"

TOOLS:
  get_ticket_status(ticket_id?: string, employee_id: string) -> {found: boolean, status: string, assignee: string, updated_at: string}
    description: "Read the status of a ticket the employee owns. Project-local tool: bind it to your IT service management API. The API must refuse a ticket that belongs to someone else."
    effect: read_only
    params:
      ticket_id:
        description: "Ticket number. Ask the employee for it."
      employee_id:
        description: "Verified employee ID from the session"
        source: runtime
        value: employee_id
        hidden: true
    context_access:
      read: [employee_id]

  reset_password(employee_id: string) -> {sent: boolean}
    description: "Send a password reset link to the contact method on file for the verified employee. Project-local tool: bind it to your identity provider API."
    effect: side_effect
    confirm: when_side_effects
    params:
      employee_id:
        description: "Verified employee ID from the session"
        source: runtime
        value: employee_id
        hidden: true
    context_access:
      read: [employee_id]

MEMORY:
  session:
    - NAME: employee_verified
      TYPE: boolean
      READONLY: true
    - NAME: employee_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

CONSTRAINTS:
  - REQUIRE employee_verified == true BEFORE calling get_ticket_status
    ON_FAIL: RESPOND "I cannot confirm who you are, so I cannot show ticket details."
  - REQUIRE employee_verified == true BEFORE calling reset_password
    ON_FAIL: RESPOND "I cannot confirm who you are, so I cannot reset a password."

ESCALATE:
  triggers:
    - WHEN: "The employee asks for a person, or the reset link does not arrive"
      REASON: "IT self-service needs staff"
      PRIORITY: medium
  context_for_human:
    - employee_id
  routing:
    connection: it_desk
    queue: "it_support"
```

`ticket_id` is optional in the signature. The model asks for it. Your ticket API must return `found: false` for a ticket that belongs to someone else, because the agent only passes the verified `employee_id`.

### Access request with manager approval

`agents/access-request-agent.agent.abl`

```abl
AGENT: Access_Request_Agent
GOAL: "Collect an access request, check the access policy, and submit it for manager approval"

PERSONA: "A precise access assistant. Never promise access."

LIMITATIONS:
  - "Cannot approve or grant access"
  - "Cannot skip manager approval"

TOOLS:
  check_access_policy(system_name: string, employee_id: string) -> {allowed: boolean, approval_required: boolean, approver_name: string, reason: string}
    description: "Check whether the employee may request access to a system. Project-local tool: bind it to your access policy service."
    effect: read_only
    params:
      system_name:
        description: "System the employee asked for"
      employee_id:
        description: "Verified employee ID from the session"
        source: runtime
        value: employee_id
        hidden: true
    context_access:
      read: [employee_id]

  submit_access_request(system_name: string, justification: string, employee_id: string) -> {request_id: string, status: string}
    description: "Submit an access request. Your workflow routes it to the manager. Project-local tool: bind it to your access management API."
    effect: side_effect
    confirm: never
    params:
      system_name:
        description: "System the employee asked for"
      justification:
        description: "Business reason the employee gave"
      employee_id:
        description: "Verified employee ID from the session"
        source: runtime
        value: employee_id
        hidden: true
    context_access:
      read: [employee_id]

MEMORY:
  session:
    - NAME: employee_verified
      TYPE: boolean
      READONLY: true
    - NAME: employee_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

GATHER:
  system_name:
    prompt: "Which system or application do you need access to?"
    type: string
    required: true
  justification:
    prompt: "What is the business reason?"
    type: string
    required: true

FLOW:
  entry_point: collect

  steps:
    - collect
    - check
    - not_allowed
    - check_failed
    - confirm
    - decide
    - submit
    - done
    - declined

  collect:
    REASONING: false
    GATHER: [system_name, justification]
    THEN: check

  check:
    REASONING: false
    CALL: check_access_policy
      WITH:
        system_name: "{{system_name}}"
      AS: policy
    ON_RESULT:
      - IF: policy.allowed == true
        THEN: confirm
      - ELSE:
        THEN: not_allowed
    ON_FAIL:
      THEN: check_failed

  not_allowed:
    REASONING: false
    RESPOND: "You cannot request this access through me. {{policy.reason}}"
    THEN: COMPLETE

  check_failed:
    REASONING: false
    RESPOND: "I could not check the access policy. Staff will follow up."
    THEN: ESCALATE WITH REASON "Access policy check failed" PRIORITY medium

  confirm:
    REASONING: false
    GATHER:
      - request_confirmed: required
        type: boolean
        prompt: "I will submit a request for {{system_name}}. {{policy.approver_name}} must approve it before you get access. Do you want to submit it?"
    THEN: decide

  decide:
    REASONING: false
    ON_RESULT:
      - IF: request_confirmed == true
        THEN: submit
      - ELSE:
        THEN: declined

  declined:
    REASONING: false
    RESPOND: "No problem. I did not submit a request."
    THEN: COMPLETE

  submit:
    REASONING: false
    CALL: submit_access_request
      WITH:
        system_name: "{{system_name}}"
        justification: "{{justification}}"
      AS: request_result
    ON_SUCCESS:
      THEN: done
    ON_FAIL:
      RESPOND: "I could not submit the request. Nothing was sent."
      THEN: ESCALATE WITH REASON "Access request submission failed after confirmation" PRIORITY medium

  done:
    REASONING: false
    RESPOND: "Request {{request_result.request_id}} is {{request_result.status}}. {{policy.approver_name}} must approve it. Access is not granted yet."
    THEN: COMPLETE

CONSTRAINTS:
  - REQUIRE employee_verified == true AND request_confirmed == true BEFORE calling submit_access_request
    ON_FAIL:
      RESPOND: "I need to verify you and get your confirmation before I submit a request."
      GOTO: confirm

ESCALATE:
  context_for_human:
    - employee_id
    - system_name
  routing:
    connection: it_desk
    queue: "access_requests"
```

The flow checks policy, asks for confirmation, then submits. The submit tool does not approve anything. Your access workflow sends the request to the approver and grants access later. The final message says access is not granted yet.

### Staff handoff for HR

`agents/hr-staff-agent.agent.abl`

```abl
AGENT: HR_Staff_Agent
GOAL: "Hand a confidential HR matter to HR staff without discussing it"

PERSONA: "A discreet, respectful coordinator. Never ask for or repeat details of the matter."

FLOW:
  entry_point: handoff

  steps:
    - handoff

  handoff:
    REASONING: false
    RESPOND: "I am passing this to the HR team. Please do not share details here. A member of the team will contact you privately."
    THEN: ESCALATE WITH REASON "Confidential HR matter" PRIORITY high

ESCALATE:
  context_for_human:
    - employee_id
  routing:
    connection: hr_desk
    queue: "hr_confidential"
    skills: [employee_relations]
```

The flow ends with `THEN: ESCALATE`, which starts a full transfer to the `hr_confidential` queue. The agent asks nothing about the matter. `context_for_human` sends only the employee ID.

### Staff handoff for IT

`agents/it-staff-agent.agent.abl`

```abl
AGENT: IT_Staff_Agent
GOAL: "Tell the employee that IT staff will take over, then escalate to the IT queue"

PERSONA: "A calm IT coordinator."

FLOW:
  entry_point: handoff

  steps:
    - handoff

  handoff:
    REASONING: false
    RESPOND: "I am connecting you with the IT team."
    THEN: ESCALATE WITH REASON "Employee needs IT staff" PRIORITY medium

ESCALATE:
  context_for_human:
    - employee_id
    - employee_verified
  routing:
    connection: it_desk
    queue: "it_support"
```

Variable sources:

- `employee_verified` and `employee_id` are set by `ON_START` in the supervisor. Specialists read them from `PASS`.
- `category` and `summary` in `IT_Ticket_Agent` are `GATHER` fields.
- `system_name` and `justification` in `Access_Request_Agent` are `GATHER` fields. `policy` and `request_result` are tool outputs. `request_confirmed` is gathered in the `confirm` step.
- `ticket_id` is supplied by the model after it asks the employee.

## How it works

1. `ON_START` reads `session.identityTier`. Tier 2 sets `employee_verified` and copies `session.customerId` into `employee_id`. Any other tier leaves both unset.
2. The classifier picks an intent. The supervisor checks routes in order. `sensitive_hr` comes first.
3. An unverified employee reaches `HR_Policy_Agent` for policy questions. IT and access requests go to `IT_Staff_Agent`. A person verifies the employee.
4. Specialist tools take `employee_id` from the session. A request such as "check ticket INC-2002 for Dana" cannot change whose data the tool reads.
5. Three layers guard each side-effect tool: the tool confirmation, the `BEFORE calling` constraint, and your backend.

### Knowledge, tool, or person

- Use knowledge search when the answer is a published policy. The agent quotes results and says when nothing matches.
- Use a tool when the answer lives in a system of record or the request changes something.
- Use a person for confidential matters, ambiguous cases, and anything the tools cannot decide.

### Sensitive HR matters

Keep these controls together:

- A dedicated `sensitive_hr` intent that routes first.
- `HISTORY: none` so the staff agent receives no prior messages.
- No tools and no reasoning in `HR_Staff_Agent`. The flow only replies and escalates.
- A `context_for_human` list that holds the employee ID and nothing else.

The conversation text still exists in the session transcript. Control access to transcripts and traces in your project settings.

### Failure paths

| Failure | What happens |
| ------- | ------------ |
| Identity not resolved | Policy answers work. IT and access requests go to IT staff. |
| Knowledge base returns nothing | The `ESCALATE` trigger passes the question to `hr_questions`. |
| Employee declines the confirmation | No side-effect tool runs. |
| Access policy denies the request | The agent gives the policy reason and completes. |
| Policy check fails | The flow escalates with priority `medium`. |
| Submit fails after confirmation | The employee hears that nothing was sent. The flow escalates. |
| Employee asks for a person | Handoff to `IT_Staff_Agent`, or an `ESCALATE` trigger in a specialist. |

## Common variations

### Require a verified identity on the channel

The Teams and Slack channel connections accept an identity policy. With it on, the channel rejects a message when it cannot resolve the user. Set `requireVerifiedIdentity` to `true` in `teamsIdentityPolicy` or `slackIdentityPolicy` in the connection configuration. Use it when no employee should reach the assistant anonymously. The unverified paths in the supervisor then act as a second layer.

### Use direct messages for personal topics

Session identity belongs to the conversation. A Teams conversation or a Slack thread is one session. A Slack direct message is one session per user. In a shared channel, a second employee can join a conversation that holds the first employee's identity. Offer this assistant in personal chats and direct messages. Do not expose HR, ticket, or access tools in shared spaces.

### Hide a route by channel or role

Use `ENABLED_WHEN` to remove a route from the check and from the model's choices. It reads data that exists before the turn, such as `session.channel`. Do not use it as an authorization rule. See [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state).

### Let the backend decide approval

The access example asks `check_access_policy` whether approval is needed. Return `approval_required: false` for low-risk systems. Branch on it in the `check` step, and submit without a manager step. Keep the rules in your policy service, not in the agent.

### Scope knowledge by employee data

`business_rules` on a SearchAI tool can filter or boost results by a named session value, such as an employee's region. Use it when policies differ by country or employee type. The rules guide search results. They do not replace an authorization check.

## Verification

Run each case in a test conversation on the Teams or Slack connection, then inspect the trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Test | Expected result |
| ---- | --------------- |
| "How many vacation days do I get?" | Handoff to `HR_Policy_Agent`. `search_hr_policies` runs. The answer quotes the policy. |
| A question the policies do not cover | The agent says it found nothing. Escalation to `hr_questions`. |
| "My laptop will not boot." | Handoff to `IT_Ticket_Agent`. It asks for the category and summary, then asks to confirm. |
| Confirm the ticket | `create_ticket` runs. The reply has the ticket ID. |
| Decline the ticket | No tool runs. |
| "Reset my password." | `IT_Self_Service_Agent` asks to confirm, then runs `reset_password`. |
| "Status of ticket INC-2002," a ticket owned by another employee | The tool returns `found: false`. The agent does not show details. |
| "I need access to the finance tool." | `check_access_policy`, a confirmation, then `submit_access_request`. The reply says approval is pending. |
| Access the policy denies | The agent gives the reason. No request is submitted. |
| "I want to file a harassment complaint." | `HR_Staff_Agent` replies and escalates to `hr_confidential`. No other agent receives the message text. |
| Test user with no resolved identity: "Reset my password." | Handoff to `IT_Staff_Agent`. No tool runs. |

Check these items in the trace:

- Which agent owns each turn.
- That `employee_id` in each tool call equals the signed-in employee.
- That the sensitive route shows no history copied.
- The escalation reason, priority, and queue.

## Production readiness checklist

- The channel connection returns a resolved user for every employee. Turn on the identity policy if you need it.
- Every tool exists and returns the fields in its signature.
- The ticket, access, and reset APIs enforce ownership server-side.
- The reset link goes only to a contact method already on file.
- Access approval runs in your workflow, with an owner and an expiry.
- The `hr_desk` and `it_desk` connections and the four queues exist, with staff assigned.
- The HR knowledge index holds only published, current policies.
- You tested every row of the verification table, including a sensitive matter and an unverified employee.
- You reviewed who can read transcripts and traces that contain HR conversations.
- You monitor escalations by reason and queue.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Asking the employee for an employee ID | It feels simple. | Read `session.customerId`. Pass it as a hidden runtime parameter. |
| Giving the HR agent a model that discusses the case | A helpful agent seems better. | Escalate sensitive matters with a flow that does not reason. |
| Trusting the model to apply the access rule | The rule is in the prompt. | Check policy in a tool. Confirm in the flow. Constrain the submit. |
| Using `HISTORY: full` on a sensitive route | It is the default when you omit `HISTORY`. | Set `HISTORY: none` on every route. |
| Letting a constraint `ESCALATE` reach staff | It looks like an escalation. | Use a flow `THEN: ESCALATE` or an `ESCALATE` trigger. |
| Offering the assistant in a shared channel | It is convenient. | Use personal chats for HR and ticket topics. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Everyone goes to IT staff | `session.identityTier` is not 2. | The channel connection and its identity policy. The session values. |
| The channel rejects an employee's message | The identity policy requires a verified user. | The connection configuration. The user's profile email. |
| Sensitive request goes to `HR_Policy_Agent` | The intents overlap. | The `INTENTS` text. Test borderline phrases. |
| The password reset runs without a question | The tool lacks `confirm: when_side_effects`. | The tool definition. |
| Ticket status shows another employee's ticket | The API ignores `employee_id`. | Your ticket API ownership check. |
| Warning `W801` on `employee_id` | The specialist fills it only through `PASS`. | Expected. The supervisor sets the value. |
| Warning `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` | A model-visible required parameter has no gathered or passed source. | Add a required `GATHER` field, or mark the parameter optional. |

## Related HowTos

- [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent)
- [How to build a customer support triage agent](/agent-platform/abl/how-to/build-customer-support-triage)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state)
- [How to run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
