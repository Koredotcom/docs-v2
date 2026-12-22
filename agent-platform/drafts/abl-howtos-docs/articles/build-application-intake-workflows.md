# How to build loan, application, or intake workflows

Use this pattern when a customer fills in a long application, such as a loan or an intake form, and the agent must collect it in sections, protect personal data, check eligibility, save progress, submit it to a back-office system, and hand off to a person when a rule says so.

The pattern has three agents, one origination system, one long-running workflow, and a human loan officer:

- A supervisor checks that the customer is signed in and routes the request.
- An application agent collects the sections, saves a draft, checks eligibility, confirms, submits, and starts underwriting.
- A status agent reads the application back.
- A loan officer takes over through an `ESCALATE` block when a rule or a failure requires a person.

## Concept

An application has two lives. During the conversation it is a draft that the customer can leave and resume. After submission it is a record in your origination system. The agents move data between the two through tools. They do not hold the application. This gives you the decision points below.

| Decision | Choose | Why |
| -------- | ------ | --- |
| How to collect a long form | A `FLOW` with one `GATHER` step per section | Section order, required fields, and the stop points are fixed. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather). |
| How to collect a short request | A reasoning agent with a top-level `GATHER` | The customer can answer in any order. See [Reasoning agent for a short request](#use-a-reasoning-agent-for-a-short-request). |
| How to protect personal data | `sensitive` fields, and keep them out of the draft | The draft is stored outside the session. See [What goes into the draft](#what-goes-into-the-draft). |
| How to check eligibility | A read-only tool that returns `eligible`, `refer`, or `decline` | Your decision engine owns the rules. The flow only routes on the answer. |
| How to enforce a hard rule | A `REQUIRE ... BEFORE calling` constraint | The tool call is refused if the rule fails. The model cannot skip it. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints). |
| How to confirm before submit | A gathered boolean in the flow | A flow `CALL` has no tool-level confirmation gate. |
| How to submit and start review | An HTTP tool, then an `async` workflow tool | Submission is fast and returns an ID. Underwriting can take hours. |
| How to resume | A saved draft, loaded on the first step | A new session starts at the first step. The draft fills the fields, and `GATHER` asks only for the rest. |
| When a person decides | `THEN: ESCALATE` in a flow step | The reason, priority, and queue are authored. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human). |

Use a flow for long, regulated intake because the steps and the stop points are fixed. See [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow).

### What goes into the draft

Save each section when it is complete. Decide per field what the draft may hold.

| Field type | In the draft? | Reason |
| ---------- | ------------- | ------ |
| Plain answers, such as amount, term, purpose | Yes | The customer should not repeat them. |
| Sensitive values, such as the national ID digits | No | The draft lives outside the session. Ask again on resume. |
| Consent | No | Consent applies to one session. Ask again before the credit check. |
| Uploaded documents | No | The upload is tied to the session. Ask again on resume. |
| Eligibility result | No | Inputs change. Run the check again before submit. |

In this example, the draft holds the seven plain answers. The flow asks for the national ID digits, the upload, and the consent on every pass.

### Sync or async submission

| Step | Tool type | Why |
| ---- | --------- | --- |
| Save and load the draft | HTTP, `read_only` for load | Fast. The customer waits for it. |
| Eligibility pre-check | HTTP | Fast. The answer decides the next step. |
| Submit the application | HTTP | Fast. It returns the application ID. |
| Underwriting | Workflow tool, `async` | The run can last hours. The agent gets `{executionId, status: "running"}` at once. |

With `async`, the output does not come back to the flow. The workflow writes the decision to the application record. The status agent reads it from there. See [How to build claims, appeals, and case-management flows](/agent-platform/abl/how-to/build-claims-appeals-case-flows) for the two other ways to read an async result.

### Where each part lives

- Agent files declare each tool as a contract: name, parameters, `effect`, and `confirm`. They do not hold the endpoint or the workflow ID.
- Project Tools hold the binding: the endpoint of an HTTP tool, or the `workflow_id` and `mode` of a workflow tool. An `endpoint` or `method` line in an agent file is a warning (`E720`), and the tool fails to compile (`TOOL_SCHEMA_HTTP_BINDING_MISSING`).

## Working example: a loan application project

The project has three agent files and one Project Tools file. The origination system, the `loan-underwriting` workflow, the connection `loan_desk`, and the queue `loan_officers` are project-local assumptions. Create them before you test. The URLs use the placeholder host `loans.example.com`.

### Supervisor

`agents/loan-supervisor.agent.abl`

```abl
SUPERVISOR: Loan_Supervisor
GOAL: "Route loan applicants to the application agent, the status agent, or a loan officer, and verify that the customer is signed in first"

BEHAVIOR:
  role: router

INTENTS:
  apply: "Customer wants to apply for a loan or continue a saved application"
  status: "Customer asks where a submitted application stands"
  officer: "Customer asks for a loan officer or a person"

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
      RESPOND: "Welcome back. I can start or continue a loan application, or check one you submitted."
    - ELSE:
      RESPOND: "Welcome. Please sign in to apply for a loan. I can also connect you to a loan officer."

HANDOFF:
  - TO: Loan_Application_Agent
    WHEN: identity_verified == true AND intent.category == "apply"
    SUMMARY: "Collect or continue the loan application for the signed-in customer"
    PASS: [customer_id]
    HISTORY: none
    EXPECT_RETURN: false

  - TO: Application_Status_Agent
    WHEN: identity_verified == true AND intent.category == "status"
    SUMMARY: "Tell the signed-in customer where the application stands"
    PASS: [customer_id]
    HISTORY: none
    EXPECT_RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The customer asks for a loan officer or a person, or wants to apply without being signed in"
      REASON: "Customer needs a loan officer"
      PRIORITY: medium
  routing:
    connection: loan_desk
    queue: loan_officers
    skills: [lending]
```

Only a customer with identity tier 2 gets routed. The supervisor sets `identity_verified` and `customer_id` in `ON_START`. Both are `READONLY`, so the model cannot write them. Anyone else hears a sign-in prompt, and the `ESCALATE` trigger covers "wants to apply without being signed in". For a full verification step, see [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent).

### Application agent

`agents/loan-application-agent.agent.abl`

```abl
AGENT: Loan_Application_Agent
GOAL: "Collect a loan application in sections, save progress, check eligibility, confirm it with the customer, submit it, and start underwriting"

LIMITATIONS:
  - "Cannot approve or decline a loan"
  - "Cannot submit an application the customer has not confirmed"

TOOLS:
  load_draft(customer_id: string) -> {found: boolean, full_name: string, date_of_birth: string, employment_status: string, annual_income: number, loan_purpose: string, loan_amount: number, term_months: number}
    description: "Load the saved draft of the customer's loan application. Project-local tool: bind it to your loan origination system."
    effect: read_only
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer"
        default_source: runtime
        hidden: true
    context_access:
      read: [customer_id]

  save_draft(customer_id: string, full_name: string = null, date_of_birth: string = null, employment_status: string = null, annual_income: number = null, loan_purpose: string = null, loan_amount: number = null, term_months: number = null) -> {saved: boolean}
    description: "Save the application fields that are set. Project-local tool: bind it to your loan origination system."
    effect: side_effect
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer"
        default_source: runtime
        hidden: true
    context_access:
      read: [customer_id]

  check_eligibility(customer_id: string, employment_status: string, annual_income: number, loan_amount: number, term_months: number) -> {decision: string, reason: string}
    description: "Pre-check eligibility. decision is eligible, refer, or decline. Project-local tool: bind it to your decision engine."
    effect: read_only
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer"
        default_source: runtime
        hidden: true
      employment_status:
        description: "Employment status the customer gave"
      annual_income:
        description: "Annual income before tax"
      loan_amount:
        description: "Requested loan amount"
      term_months:
        description: "Requested repayment term in months"
    context_access:
      read: [customer_id]

  submit_application(customer_id: string, full_name: string, date_of_birth: string, national_id_last4: string, employment_status: string, annual_income: number, loan_purpose: string, loan_amount: number, term_months: number, income_proof_id: string) -> {application_id: string, status: string}
    description: "Submit the confirmed application to the loan origination system. Project-local tool: bind it to your loan origination system."
    effect: side_effect
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer"
        default_source: runtime
        hidden: true
      full_name:
        description: "Legal name"
      date_of_birth:
        description: "Date of birth"
      national_id_last4:
        description: "Last four digits of the national ID"
      employment_status:
        description: "Employment status"
      annual_income:
        description: "Annual income before tax"
      loan_purpose:
        description: "Purpose of the loan"
      loan_amount:
        description: "Requested loan amount"
      term_months:
        description: "Repayment term in months"
      income_proof_id:
        description: "Attachment ID of the proof of income"
        default_source: runtime
        hidden: true
    context_access:
      read: [customer_id, income_proof_id]

  start_underwriting(application_id: string) -> {executionId: string, status: string}
    description: "Start the long-running underwriting review. Project-local tool: bind it to your underwriting workflow."
    effect: side_effect
    confirm: never
    params:
      application_id:
        description: "The application number returned by submit_application"
        default_source: runtime
        value: submitted_application_id
        hidden: true
    context_access:
      read: [submitted_application_id]

MEMORY:
  session:
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: income_proof_id
      TYPE: string
      READONLY: true
    - NAME: eligibility_passed
      TYPE: boolean
      READONLY: true
    - NAME: submitted_application_id
      TYPE: string
      READONLY: true

GATHER:
  full_name:
    PROMPT: "What is your full legal name?"
    TYPE: string
    REQUIRED: true
  date_of_birth:
    PROMPT: "What is your date of birth?"
    TYPE: date
    REQUIRED: true
  national_id_last4:
    PROMPT: "What are the last four digits of your national ID?"
    TYPE: string
    REQUIRED: true
    SENSITIVE: true
    SENSITIVE_DISPLAY: redact
    PII_TYPE: ssn
    TRANSIENT: true
    VALIDATE: "^[0-9]{4}$"
    RETRY_PROMPT: "Enter exactly four digits."
    MAX_RETRIES: 3
  employment_status:
    PROMPT: "What is your employment status?"
    TYPE: enum
    OPTIONS: [employed, self_employed, retired, unemployed]
    REQUIRED: true
  annual_income:
    PROMPT: "What is your annual income before tax?"
    TYPE: number
    REQUIRED: true
  loan_purpose:
    PROMPT: "What is the loan for?"
    TYPE: enum
    OPTIONS: [home_improvement, vehicle, debt_consolidation, other]
    REQUIRED: true
  loan_amount:
    PROMPT: "How much do you want to borrow?"
    TYPE: number
    REQUIRED: true
  term_months:
    PROMPT: "Over how many months do you want to repay it?"
    TYPE: number
    REQUIRED: true
  credit_check_consent:
    PROMPT: "To check your eligibility I need to run a credit check. Do you agree?"
    TYPE: boolean
    REQUIRED: true
  application_confirmed:
    PROMPT: "Do you confirm that these details are correct and that you want to submit the application?"
    TYPE: boolean
    REQUIRED: true

CONSTRAINTS:
  - REQUIRE credit_check_consent == true BEFORE calling check_eligibility
    ON_FAIL:
      RESPOND: "I need your consent before I run the credit check."
      GOTO: consent

  - REQUIRE eligibility_passed == true AND application_confirmed == true BEFORE calling submit_application
    ON_FAIL:
      RESPOND: "I need a passed eligibility check and your confirmation before I submit."
      GOTO: confirm

ESCALATE:
  context_for_human:
    - full_name
    - loan_purpose
    - loan_amount
    - term_months
    - submitted_application_id
  routing:
    connection: loan_desk
    queue: loan_officers
    skills: [lending]

FLOW:
  entry_point: resume_check

  steps:
    - resume_check
    - about_you
    - save_about_you
    - employment
    - save_employment
    - loan_details
    - save_loan_details
    - income_proof
    - proof_later
    - consent
    - check_consent
    - consent_declined
    - eligibility
    - not_eligible
    - refer
    - confirm
    - decide
    - declined
    - submit
    - start_review
    - done

  resume_check:
    REASONING: false
    CALL: load_draft
      AS: draft
    ON_ERROR:
      tool_error:
        RESPOND: "I could not load a saved application, so we start a new one."
        THEN: CONTINUE
    ON_RESULT:
      - IF: draft.found == true
        SET:
          full_name = draft.full_name
          date_of_birth = draft.date_of_birth
          employment_status = draft.employment_status
          annual_income = draft.annual_income
          loan_purpose = draft.loan_purpose
          loan_amount = draft.loan_amount
          term_months = draft.term_months
        RESPOND: "Welcome back. I found your saved application, so I only ask for what is missing."
        THEN: about_you
      - ELSE:
        THEN: about_you
    THEN: about_you

  about_you:
    REASONING: false
    GATHER:
      - full_name: required
      - date_of_birth: required
      - national_id_last4: required
    THEN: save_about_you

  save_about_you:
    REASONING: false
    CALL: save_draft
      WITH:
        full_name: full_name
        date_of_birth: date_of_birth
      AS: saved
    ON_ERROR:
      tool_error:
        THEN: CONTINUE
    THEN: employment

  employment:
    REASONING: false
    GATHER:
      - employment_status: required
      - annual_income: required
    THEN: save_employment

  save_employment:
    REASONING: false
    CALL: save_draft
      WITH:
        employment_status: employment_status
        annual_income: annual_income
      AS: saved
    ON_ERROR:
      tool_error:
        THEN: CONTINUE
    THEN: loan_details

  loan_details:
    REASONING: false
    GATHER:
      - loan_purpose: required
      - loan_amount: required
      - term_months: required
    THEN: save_loan_details

  save_loan_details:
    REASONING: false
    CALL: save_draft
      WITH:
        loan_purpose: loan_purpose
        loan_amount: loan_amount
        term_months: term_months
      AS: saved
    ON_ERROR:
      tool_error:
        THEN: CONTINUE
    THEN: income_proof

  income_proof:
    REASONING: false
    AWAIT_ATTACHMENT:
      NAME: income_proof_id
      PROMPT: "Upload proof of income, such as a recent payslip or tax return."
      CATEGORY: document
      REQUIRED: true
      TIMEOUT: 600
      ON_TIMEOUT: proof_later
    THEN: consent

  proof_later:
    REASONING: false
    RESPOND: "Your progress is saved. Come back when you have the document and we continue from here."
    THEN: COMPLETE

  consent:
    REASONING: false
    GATHER:
      - credit_check_consent: required
    THEN: check_consent

  check_consent:
    REASONING: false
    ON_RESULT:
      - IF: credit_check_consent == true
        THEN: eligibility
      - ELSE:
        THEN: consent_declined

  consent_declined:
    REASONING: false
    RESPOND: "Without a credit check I cannot continue. Your progress is saved."
    THEN: COMPLETE

  eligibility:
    REASONING: false
    CALL: check_eligibility
      WITH:
        employment_status: employment_status
        annual_income: annual_income
        loan_amount: loan_amount
        term_months: term_months
      AS: eligibility_result
    ON_ERROR:
      tool_error:
        RESPOND: "I could not check eligibility. I am connecting you to a loan officer."
        THEN: ESCALATE
    ON_RESULT:
      - IF: eligibility_result.decision == "eligible"
        SET:
          eligibility_passed = true
        THEN: confirm
      - IF: eligibility_result.decision == "decline"
        THEN: not_eligible
      - ELSE:
        THEN: refer

  not_eligible:
    REASONING: false
    RESPOND: "I cannot offer this loan. {{eligibility_result.reason}}"
    THEN: COMPLETE

  refer:
    REASONING: false
    RESPOND: "A loan officer needs to review this request. I am connecting you."
    THEN: ESCALATE WITH REASON: "Eligibility check needs a loan officer" PRIORITY: medium

  confirm:
    REASONING: false
    GATHER:
      - application_confirmed: required
        PROMPT: "You asked for {{loan_amount}} over {{term_months}} months for {{loan_purpose}}, with an income of {{annual_income}}. Do you confirm and want to submit?"
    THEN: decide

  decide:
    REASONING: false
    ON_RESULT:
      - IF: application_confirmed == true
        THEN: submit
      - ELSE:
        THEN: declined

  declined:
    REASONING: false
    RESPOND: "I did not submit anything. Your progress is saved."
    THEN: COMPLETE

  submit:
    REASONING: false
    CALL: submit_application
      WITH:
        full_name: full_name
        date_of_birth: date_of_birth
        national_id_last4: national_id_last4
        employment_status: employment_status
        annual_income: annual_income
        loan_purpose: loan_purpose
        loan_amount: loan_amount
        term_months: term_months
        income_proof_id: income_proof_id
      AS: application
    ON_ERROR:
      tool_error:
        RESPOND: "I could not submit the application. I am connecting you to a loan officer."
        THEN: ESCALATE
    ON_RESULT:
      - IF: has(application.application_id)
        SET:
          submitted_application_id = application.application_id
        THEN: start_review
      - ELSE:
        RESPOND: "The loan system did not return an application number. I am connecting you to a loan officer."
        THEN: ESCALATE WITH REASON: "Submission returned no application ID" PRIORITY: high

  start_review:
    REASONING: false
    CALL: start_underwriting
      WITH:
        application_id: submitted_application_id
      AS: review_job
    ON_ERROR:
      tool_error:
        RESPOND: "Your application {{submitted_application_id}} is submitted, but the review did not start. I am connecting you to a loan officer."
        THEN: ESCALATE
    THEN: done

  done:
    REASONING: false
    RESPOND: "Your application {{submitted_application_id}} is submitted and under review. Ask me for its status at any time."
    THEN: COMPLETE
```

The flow runs in this order:

| Step | What it does |
| ---- | ------------ |
| `resume_check` | Loads the saved draft. If one exists, it fills the plain fields. |
| `about_you`, `employment`, `loan_details` | One `GATHER` step per section. Fields already set are skipped. |
| `save_about_you`, `save_employment`, `save_loan_details` | Save the section. A failed save continues without blocking the customer. |
| `income_proof` | Waits for an upload. A timeout goes to `proof_later`. |
| `consent`, `check_consent` | Asks for credit-check consent. A "no" goes to `consent_declined`. |
| `eligibility` | Calls the decision tool. `eligible` continues, `decline` ends, anything else goes to a loan officer. |
| `confirm`, `decide` | Reads back the request. Submits only on "yes". |
| `submit`, `start_review` | Submits, stores the application ID, and starts underwriting. |

Variable sources:

- `full_name`, `date_of_birth`, `national_id_last4`, `employment_status`, `annual_income`, `loan_purpose`, `loan_amount`, `term_months`, `credit_check_consent`, and `application_confirmed` are `GATHER` fields.
- The same fields come from `draft.*` on a resumed session.
- `income_proof_id` is set by `AWAIT_ATTACHMENT`.
- `eligibility_passed` and `submitted_application_id` are set by the flow only. Both are `READONLY`.
- `customer_id` comes from the supervisor through `PASS`.

### Status agent

`agents/application-status-agent.agent.abl`

```abl
AGENT: Application_Status_Agent
GOAL: "Tell the signed-in customer the status and next step of the loan application"

TOOLS:
  get_application_status(customer_id: string) -> {found: boolean, status: string, next_step: string, last_update: string}
    description: "Look up the customer's submitted loan application. Project-local tool: bind it to your loan origination system."
    effect: read_only
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer"
        default_source: runtime
        hidden: true
    context_access:
      read: [customer_id]

MEMORY:
  session:
    - NAME: customer_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

ESCALATE:
  context_for_human:
    - customer_id
  routing:
    connection: loan_desk
    queue: loan_officers
    skills: [lending]

FLOW:
  entry_point: show_status

  steps:
    - show_status

  show_status:
    REASONING: false
    CALL: get_application_status
      AS: application
    ON_ERROR:
      tool_error:
        RESPOND: "I could not retrieve your application. I am connecting you to a loan officer."
        THEN: ESCALATE
    ON_RESULT:
      - IF: application.found == true
        RESPOND: "Your application is {{application.status}}. Next step: {{application.next_step}}. Last update: {{application.last_update}}."
        THEN: COMPLETE
      - ELSE:
        RESPOND: "I could not find a submitted application. You can start one now."
        THEN: COMPLETE
```

The tool takes the hidden `customer_id`, so the model cannot ask about another customer. The workflow or the origination system must write `status` and `next_step` to the application record.

### Project Tools

`tools/loan-tools.tools.abl`

Create these tools in Project Tools. The names and parameters must match the contracts above. Replace the URLs and the workflow ID with your own.

```abl
TOOLS:
  load_draft(customer_id: string) -> {found: boolean, full_name: string, date_of_birth: string, employment_status: string, annual_income: number, loan_purpose: string, loan_amount: number, term_months: number}
    description: "Load the saved draft of the customer's loan application"
    type: http
    endpoint: "https://loans.example.com/api/customers/{customer_id}/draft"
    method: GET
    auth: bearer
    timeout: 10000

  save_draft(customer_id: string, full_name: string = null, date_of_birth: string = null, employment_status: string = null, annual_income: number = null, loan_purpose: string = null, loan_amount: number = null, term_months: number = null) -> {saved: boolean}
    description: "Save the application fields that are set"
    type: http
    endpoint: "https://loans.example.com/api/customers/{customer_id}/draft"
    method: PUT
    auth: bearer
    timeout: 10000

  check_eligibility(customer_id: string, employment_status: string, annual_income: number, loan_amount: number, term_months: number) -> {decision: string, reason: string}
    description: "Pre-check eligibility"
    type: http
    endpoint: "https://loans.example.com/api/eligibility"
    method: POST
    auth: bearer
    timeout: 15000

  submit_application(customer_id: string, full_name: string, date_of_birth: string, national_id_last4: string, employment_status: string, annual_income: number, loan_purpose: string, loan_amount: number, term_months: number, income_proof_id: string) -> {application_id: string, status: string}
    description: "Submit the confirmed application"
    type: http
    endpoint: "https://loans.example.com/api/applications"
    method: POST
    auth: bearer
    timeout: 15000

  get_application_status(customer_id: string) -> {found: boolean, status: string, next_step: string, last_update: string}
    description: "Look up the customer's submitted loan application"
    type: http
    endpoint: "https://loans.example.com/api/customers/{customer_id}/application"
    method: GET
    auth: bearer
    timeout: 10000

  start_underwriting(application_id: string) -> {executionId: string, status: string}
    description: "Start the long-running underwriting review"
    type: workflow
    workflow_id: "loan-underwriting"
    mode: async
```

## How it works

1. The supervisor hands off with `PASS: [customer_id]`. `HISTORY: none` keeps the sign-in chat out of the application.
2. `resume_check` calls `load_draft`. `customer_id` is a hidden runtime parameter, so the model never supplies it. A found draft fills the plain fields through `SET`.
3. Each section `GATHER` asks only for fields that are still empty. A resumed customer sees only the missing questions.
4. `national_id_last4` is `SENSITIVE` with `TRANSIENT`. It is never in `save_draft`. The submit tool receives the real value. See [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields) for how masking depends on the project PII protection setting.
5. `AWAIT_ATTACHMENT` stores the attachment ID in `income_proof_id`. The timeout check runs only when the customer sends another message. No timer fires on its own.
6. `eligibility` runs only after consent. The first constraint refuses the call and goes back to `consent` otherwise.
7. `confirm` reads the request back. `decide` routes on the answer. The second constraint is the backstop: it refuses `submit_application` unless `eligibility_passed` and `application_confirmed` are both true.
8. `ON_ERROR` with `THEN: ESCALATE` runs a full escalation. The agent has an `ESCALATE` block with `routing`. Without it, the session is marked escalated and nobody receives it.
9. `submit` writes `submitted_application_id`. `start_review` starts the async workflow with that ID.

### What the compiler tells you

Validation of this project returns no errors and these warnings. All are expected.

| Warning | Meaning | Action |
| ------- | ------- | ------ |
| `W801` on `customer_id` | Only `PASS` fills it. | None. Confirm the supervisor passes it. |
| `W801` on `income_proof_id` | Only `AWAIT_ATTACHMENT` fills it. The compiler does not count that writer. | None. |

## Common variations

### Use a reasoning agent for a short request

Use a reasoning agent when the form is short and order does not matter. The model gathers the fields from conversation. The tool-level `confirm: always` asks the customer before the call, and `immutable` stops the model from changing the confirmed values.

```abl
AGENT: Loan_Intake_Reasoning_Agent
GOAL: "Collect a short loan request in natural conversation and submit it after the customer confirms"

PERSONA: "A calm lending assistant. Ask for what is missing. Never promise an approval."

TOOLS:
  submit_application(loan_purpose: string, loan_amount: number, term_months: number) -> {application_id: string, status: string}
    description: "Submit the loan request to the loan origination system. Project-local tool: bind it to your loan origination system."
    effect: side_effect
    confirm: always
    immutable: [loan_purpose, loan_amount, term_months]
    consent_action: "submit your loan application"
    params:
      loan_purpose:
        description: "Purpose of the loan"
      loan_amount:
        description: "Requested loan amount"
      term_months:
        description: "Repayment term in months"

GATHER:
  loan_purpose:
    PROMPT: "What is the loan for?"
    TYPE: string
    REQUIRED: true
  loan_amount:
    PROMPT: "How much do you want to borrow?"
    TYPE: number
    REQUIRED: true
  term_months:
    PROMPT: "Over how many months do you want to repay it?"
    TYPE: number
    REQUIRED: true

CONSTRAINTS:
  - REQUIRE loan_purpose IS SET AND loan_amount IS SET AND term_months IS SET BEFORE calling submit_application
    ON_FAIL: RESPOND "I still need the purpose, the amount, and the term before I can submit."
```

This agent has no draft, no consent step, and no eligibility check. Add them as a flow, as above, when the form grows or the rules matter.

### Run submission and underwriting as one workflow

Use one workflow tool when submission itself has several steps, such as document checks or a fraud screen. Bind it with `mode: async`. Replace the `submit` and `start_review` steps with one `CALL`.

```abl
TOOLS:
  submit_and_underwrite(application_id: string) -> {executionId: string, status: string}
    description: "Run the submission checks and underwriting as one long-running workflow"
    type: workflow
    workflow_id: "loan-submit-and-underwrite"
    mode: async
```

This is a Project Tools binding. The workflow input `application_id` has the same name as the tool parameter, so no `param_mapping` is needed. Pass the confirmed fields as workflow inputs, or let the workflow read them from the draft.

### Let customers correct earlier answers

Add `CORRECTIONS: true` to a section step, such as `about_you`. The customer can then change a value without restarting the step. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather).

### Skip questions that do not apply

Use `activation` and `depends_on` on a field to ask it only when an earlier answer needs it. See [Make one field depend on another field](/agent-platform/abl/how-to/create-field-dependencies).

### Keep the draft in persistent memory

Use user-scoped persistent memory when you have no origination API for drafts. The draft then lives in the platform fact store for the same user. It needs an identified user. A loan officer cannot read it from your origination system.

```abl
AGENT: Loan_Draft_Memory_Agent
GOAL: "Collect a loan request in two sections, keep a draft in user memory, and let the customer resume it in a later session"

MEMORY:
  persistent:
    - PATH: user.loan_draft
      SCOPE: user
      ACCESS: readwrite
      TYPE: object
      DESCRIPTION: "Plain answers of an unfinished loan request. Never store sensitive values here."
  remember:
    - WHEN: full_name IS SET
      STORE: {full_name: full_name, date_of_birth: date_of_birth, loan_purpose: loan_purpose, loan_amount: loan_amount, term_months: term_months} -> user.loan_draft
      TTL: "30d"

GATHER:
  full_name:
    PROMPT: "What is your full legal name?"
    TYPE: string
    REQUIRED: true
  date_of_birth:
    PROMPT: "What is your date of birth?"
    TYPE: date
    REQUIRED: true
  loan_purpose:
    PROMPT: "What is the loan for?"
    TYPE: string
    REQUIRED: true
  loan_amount:
    PROMPT: "How much do you want to borrow?"
    TYPE: number
    REQUIRED: true
  term_months:
    PROMPT: "Over how many months do you want to repay it?"
    TYPE: number
    REQUIRED: true

FLOW:
  entry_point: resume_check

  steps:
    - resume_check
    - about_you
    - loan_details
    - done

  resume_check:
    REASONING: false
    ON_RESULT:
      - IF: user.loan_draft IS SET
        SET:
          full_name = user.loan_draft.full_name
          date_of_birth = user.loan_draft.date_of_birth
          loan_purpose = user.loan_draft.loan_purpose
          loan_amount = user.loan_draft.loan_amount
          term_months = user.loan_draft.term_months
        RESPOND: "Welcome back. I found your saved request, so I only ask for what is missing."
        THEN: about_you
      - ELSE:
        THEN: about_you

  about_you:
    REASONING: false
    GATHER:
      - full_name: required
      - date_of_birth: required
    THEN: loan_details

  loan_details:
    REASONING: false
    GATHER:
      - loan_purpose: required
      - loan_amount: required
      - term_months: required
    THEN: done

  done:
    REASONING: false
    RESPOND: "Thanks, {{full_name}}. Your request for {{loan_amount}} is complete."
    THEN: COMPLETE
```

How it works:

- The `PATH: user.loan_draft` declaration loads the stored object into the session when the agent starts or is activated by a handoff. This happens before the first flow step. You do not need a `recall` block for this.
- `resume_check` reads the loaded object with `user.loan_draft.<field>`. Fields the object lacks stay empty, so `GATHER` asks for them.
- The `remember` rule writes one object. It skips fields that are not set. Each write replaces the whole object, and `TTL` expires it. The `WHEN` test takes one condition: `IS SET`, `IS NOT SET`, a single comparison, or a bare field. It does not take `AND` or `OR`.
- The draft holds plain answers only. Do not add sensitive values, consent, or upload IDs to the `STORE` object.

### Collect card or bank numbers by voice

A `GATHER` value passes through the session. For values that must never reach the model, use a `SECURE_INPUT` step on a voice call. It delivers the values directly to one tool. See the `SECURE_INPUT` section of the ABL flow reference.

## Verification

Run each path in the test console. Open the trace after each one.

1. Sign in as a verified customer and say "I want a loan". Expect a `handoff` to `Loan_Application_Agent`, then a `load_draft` call, then the first section question.
2. Finish the first section. Expect a `save_draft` call with only `full_name` and `date_of_birth`. Confirm the national ID digits are not in the call.
3. Stop after the second section. Start a new session and say "continue my application". Expect the welcome-back reply, no repeat of the saved answers, and a question for the national ID digits.
4. Reach the upload step and send no file. Send a message after the timeout. Expect the "progress is saved" reply and a completed agent.
5. Answer "no" to the credit check. Expect no `check_eligibility` call.
6. Make the decision tool return `decline`. Expect the reason in the reply and no submit.
7. Make it return `refer`. Expect an escalation to `loan_officers` with the amount and purpose in the context.
8. Answer "no" at the confirmation. Expect no `submit_application` call.
9. Confirm. Expect `submit_application`, then `start_underwriting`, then the application number in the reply.
10. Make `submit_application` fail. Expect the loan officer reply and an escalation.
11. Ask "where is my application" in a new session. Expect a `handoff` to `Application_Status_Agent` and a status from the tool.
12. Open the workflow engine. Expect one run per submitted application, with the application ID as input.
13. If you use the persistent-memory draft, finish one section, then start a new session. Open the trace. Expect a `memory_init` or recall event that lists `user.loan_draft`, then the `resume_check` step setting `full_name` from `user.loan_draft.full_name`. Expect no repeat question for saved fields. If the step sets nothing, check the `PATH` declaration and the user ID.

## Production readiness checklist

- The origination system, the `loan-underwriting` workflow, the connection `loan_desk`, and the queue `loan_officers` exist. Every skill in `routing` exists in the human-agent platform.
- Project PII protection is on in every environment with real customers. Without it, `sensitive: true` does not stop the raw value from being stored.
- `submit_application` is safe to repeat, or the API deduplicates. The flow calls it once per run, but a retry from the customer's side can repeat it.
- The workflow writes `status` and `next_step` to the application record.
- If you keep the draft in persistent memory, test the resume in a live project before release. The `user.loan_draft` load and the `SET` from it follow the documented memory rules but were not run against a live runtime for this article.
- The decision engine returns only `eligible`, `refer`, or `decline`. Any other value goes to a loan officer.
- The identity gate matches your policy. Replace the `session.identityTier == 2` check if you verify in the conversation.
- Drafts have a retention period that matches your policy.
- A person staffs `loan_officers` during support hours. Test the case where nobody is reachable. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).
- Tests cover success, resume, upload timeout, consent declined, decline, refer, a declined confirmation, tool failure, and a workflow start failure.
- Dashboards track escalations by reason, drop-off by step, and workflow failures.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Saving the national ID digits in the draft | The draft tool accepts every field. | Pass only plain fields in `save_draft`. Keep sensitive fields out of every tool that stores data. |
| Reusing a saved consent | A saved value looks complete. | Do not save consent. Ask in every session that reaches the credit check. |
| Writing `THEN: <step name>` in `ON_ERROR` | `THEN` elsewhere takes a step name. | Use an action: `CONTINUE`, `COMPLETE`, `ESCALATE`. A step name acts as `CONTINUE`. Set the next step on the step itself. |
| Expecting `ON_TIMEOUT` to fire by itself | It looks like a timer. | The timeout is checked when the customer sends the next message. |
| Putting `confirm: always` on a tool called from a flow | It works on a reasoning agent. | A flow `CALL` has no tool-level gate. Gather a boolean and add a constraint. |
| Using `THEN: ESCALATE` without an `ESCALATE` block | The terminal looks self-contained. | Add `ESCALATE` with `routing` to every agent that escalates. |
| Letting the model own the eligibility result | It is a normal session field. | Declare it `READONLY: true` and set it with a flow `SET`. |
| Putting `endpoint` or `method` in the agent file | The tool looks like an HTTP call. | Declare the contract in the agent. Bind it in Project Tools. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent asks every question after a resume | `load_draft` returned `found: false` or failed. | The `load_draft` output in the trace, and the `customer_id` value. |
| The agent asks again for a saved field | The draft field is null. | The `save_draft` request in the trace. A section saves only after it completes. |
| No `load_draft` call, or a blocked call | `customer_id` is empty. | The identity tier, the supervisor `PASS`, and `ON_START`. |
| Compile error `TOOL_SCHEMA_HTTP_BINDING_MISSING` | No Project Tool with that name. | Create the tool. The name must match the agent contract. |
| Compile error `TOOL_SCHEMA_WORKFLOW_BINDING_MISSING` | No workflow Project Tool with that name. | Create it with `type: workflow` and a `workflow_id`. |
| The consent step repeats | The constraint refused `check_eligibility`. | The value of `credit_check_consent` in the trace. |
| Submit never runs after "yes" | `eligibility_passed` is not true. | The `eligibility` step result. The decision must be exactly `eligible`. |
| The upload prompt repeats | The file category does not match `document`. | The file type. A rejected file is traced as `category_mismatch`. |
| Escalation shows the confirmation but nobody connects | No reachable connection, queue, or routing entry. | `loan_desk`, the queue name, and the routing entries. |
| Status agent says "could not find" | The origination system has no submitted application for this customer. | The `get_application_status` output in the trace. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent)
- [How to build claims, appeals, and case-management flows](/agent-platform/abl/how-to/build-claims-appeals-case-flows)
- [Make one field depend on another field](/agent-platform/abl/how-to/create-field-dependencies)
