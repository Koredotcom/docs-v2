# How to build claims, appeals, and case-management flows

Use this pattern when customers file a claim, check where it stands, appeal a decision, or reach an adjuster, and the case ID must follow them across agents.

The pattern has four agents, one case system, and one long-running workflow:

- A supervisor routes each request and keeps the claim ID in shared memory.
- An intake agent collects the claim, opens a case, and starts a review workflow.
- A status agent and an appeal agent read the case record.
- A human adjuster takes over when a rule says a person must decide.

## Concept

A claims conversation has a durable object: the case. The case lives in your case system, not in the conversation. The agents create it, read it, and change it through tools. This gives you the decision points below.

| Decision | Choose | Why |
| -------- | ------ | --- |
| How to collect the claim | A `GATHER` in a flow step | The order and the fields are fixed. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather). |
| How to open the case | An HTTP tool called from a flow step | A flow `CALL` always runs, in order. The model cannot skip it. |
| How to run long work, such as adjudication | A workflow tool in `async` mode | The agent starts the run and answers at once. The run can last hours. |
| How to run short work the customer waits for | A workflow tool in `sync` mode | The agent gets the output in the same turn. |
| How to answer "where is my claim" | A read-only lookup tool on the case record | The case record outlives the session. A workflow result does not. |
| How to keep the case ID | Execution-tree memory with a grant | Every agent in the conversation tree reads the same value. See [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent). |
| How to appeal | A flow that checks the decision, then files | The check is a rule, not a model judgment. |
| When a person decides | `THEN: ESCALATE` in a flow step | The reason, priority, and queue are authored. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human). |

Use a flow for intake and appeals because the steps and the rules are fixed. Use a reasoning agent when the customer asks open questions. See [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow).

### Where each part lives

- Agent files declare each tool as a contract: name, parameters, `effect`, and `confirm`. They do not hold the endpoint or the workflow ID.
- Project Tools hold the binding: the endpoint of an HTTP tool, or the `workflow_id` and `mode` of a workflow tool. An `endpoint` or `method` line in an agent file is a warning (`E720`), and the tool fails to compile (`TOOL_SCHEMA_HTTP_BINDING_MISSING`).
- The `FROM "./tools/..." USE:` form is removed. It is error `E720`.

### Sync or async workflow tool

| Mode | The agent gets | Use for |
| ---- | -------------- | ------- |
| `sync` (default) | The workflow output in the same turn. The call fails if `timeout_ms` passes first. | A check the customer waits for. |
| `async` | `{executionId, status: "running"}` at once. | Review or adjudication that takes long. |

With `async`, the output does not come back to the flow. Write the outcome to the case system from the workflow. Read it with the status tool. Two other ways to read it are in [Common variations](#common-variations).

## Working example: a claims project

The project has five agent files and four Project Tools. The case system and the `claim-review` workflow are project-local assumptions. The connection `claims_desk` and its queues are also project-local. Create them before you test.

### Supervisor

`agents/claims-supervisor.agent.abl`

```abl
SUPERVISOR: Claims_Supervisor
GOAL: "Route insurance claim requests to intake, status, appeal, or an adjuster, and keep the claim ID for the whole conversation"

BEHAVIOR:
  role: router

INTENTS:
  file_claim: "Customer wants to file a new claim"
  claim_status: "Customer asks where a claim stands"
  appeal: "Customer disagrees with a claim decision and wants to appeal"
  adjuster: "Customer asks for a person, an adjuster, or the request is unclear"

MEMORY:
  persistent:
    - PATH: workflow.claim_id
      SCOPE: execution_tree
      ACCESS: readwrite
      TYPE: string

HANDOFF:
  - TO: Claim_Intake_Agent
    WHEN: intent.category == "file_claim"
    SUMMARY: "Customer wants to file a new claim"
    HISTORY: none
    CONTEXT:
      memory_grants:
        - path: workflow.claim_id
          access: readwrite
    EXPECT_RETURN: false

  - TO: Claim_Status_Agent
    WHEN: intent.category == "claim_status"
    SUMMARY: "Customer asks about the status of a claim"
    HISTORY: none
    CONTEXT:
      memory_grants:
        - path: workflow.claim_id
          access: read
    EXPECT_RETURN: false

  - TO: Claim_Appeal_Agent
    WHEN: intent.category == "appeal"
    SUMMARY: "Customer wants to appeal a claim decision"
    HISTORY: none
    CONTEXT:
      memory_grants:
        - path: workflow.claim_id
          access: read
    EXPECT_RETURN: false

  - TO: Adjuster_Desk_Agent
    WHEN: intent.category == "adjuster"
    SUMMARY: "Customer asks for an adjuster or the request is unclear"
    HISTORY: summary_only
    CONTEXT:
      memory_grants:
        - path: workflow.claim_id
          access: read
    EXPECT_RETURN: false
```

The supervisor declares the case ID path `workflow.claim_id` as execution-tree memory. It grants the path `readwrite` to intake and `read` to the other agents. Each route uses `HISTORY: none` except the adjuster route, which sends a summary.

### Intake agent

`agents/claim-intake-agent.agent.abl`

```abl
AGENT: Claim_Intake_Agent
GOAL: "Collect the claim details, open a case, start the review, and give the customer the claim ID"

TOOLS:
  create_claim(policy_number: string, loss_date: string, loss_description: string, claim_amount: number) -> {claim_id: string, status: string}
    description: "Open a claim case. Project-local tool: bind it to your case system API."
    effect: side_effect
    confirm: never
    params:
      policy_number:
        description: "Policy number of the customer"
      loss_date:
        description: "Date of the loss"
      loss_description:
        description: "What happened, in the customer's words"
      claim_amount:
        description: "Estimated claim amount in dollars"

  start_claim_review(claim_id: string) -> {executionId: string, status: string}
    description: "Start the long-running claim review. Project-local tool: bind it to your claim-review workflow."
    effect: side_effect
    confirm: never
    context_access:
      read: [opened_claim_id]
    params:
      claim_id:
        description: "The claim ID returned by create_claim"
        default_source: runtime
        value: opened_claim_id
        visibility_model: false

MEMORY:
  session:
    - NAME: opened_claim_id
      TYPE: string
      READONLY: true

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  loss_date:
    PROMPT: "On what date did the loss happen?"
    TYPE: string
    REQUIRED: true
  loss_description:
    PROMPT: "Briefly describe what happened."
    TYPE: string
    REQUIRED: true
  claim_amount:
    PROMPT: "What is the estimated amount of the claim, in dollars?"
    TYPE: number
    REQUIRED: true

ESCALATE:
  context_for_human:
    - policy_number
    - loss_description
    - claim_amount
    - opened_claim_id
  routing:
    connection: claims_desk
    queue: claims_adjusters
    skills: [claims]

FLOW:
  entry_point: collect
  steps:
    - collect
    - open_case
    - start_review
    - confirm

collect:
  REASONING: false
  GATHER:
    - policy_number: required
    - loss_date: required
    - loss_description: required
    - claim_amount: required
  THEN: open_case

open_case:
  REASONING: false
  CALL: create_claim
    WITH:
      policy_number: policy_number
      loss_date: loss_date
      loss_description: loss_description
      claim_amount: claim_amount
    AS: claim
  ON_ERROR:
    tool_error:
      RESPOND: "I could not open the claim. I am connecting you to an adjuster."
      THEN: ESCALATE
  ON_RESULT:
    - IF: has(claim.claim_id)
      SET:
        granted_memory.workflow.claim_id = claim.claim_id
        opened_claim_id = claim.claim_id
      THEN: start_review
    - ELSE:
      RESPOND: "The case system did not return a claim ID. I am connecting you to an adjuster."
      THEN: ESCALATE WITH REASON: "Claim creation returned no claim ID" PRIORITY: high

start_review:
  REASONING: false
  CALL: start_claim_review
    WITH:
      claim_id: opened_claim_id
    AS: review_job
  ON_ERROR:
    tool_error:
      RESPOND: "Your claim is open, but the review did not start. I am connecting you to an adjuster."
      THEN: ESCALATE
  ON_RESULT:
    - IF: claim_amount > 50000
      RESPOND: "Your claim {{opened_claim_id}} is open. An adjuster will review it because of the amount."
      THEN: ESCALATE WITH REASON: "High-value claim needs an adjuster" PRIORITY: high
    - ELSE:
      THEN: confirm

confirm:
  REASONING: false
  RESPOND: "Your claim {{opened_claim_id}} is open and under review. Keep this ID to check status or appeal a decision."
  THEN: COMPLETE
```

Intake runs five steps in order:

1. `collect` gathers four fields.
2. `open_case` calls `create_claim`. On success, it writes the claim ID to the shared memory path and to a read-only session variable.
3. `start_review` starts the async `claim-review` workflow.
4. A claim above 50000 goes to an adjuster after the review starts. The adjuster receives the claim ID.
5. `confirm` gives the customer the claim ID.

`opened_claim_id` is `READONLY: true`. The model cannot overwrite it. The flow `SET` still can.

### Status agent

`agents/claim-status-agent.agent.abl`

```abl
AGENT: Claim_Status_Agent
GOAL: "Tell the customer the current status of a claim. Use the claim ID kept in memory, or ask for it."

TOOLS:
  get_claim(claim_id: string) -> {claim_id: string, status: string, decision: string, last_update: string}
    description: "Look up a claim case. Project-local tool: bind it to your case system API."
    effect: read_only
    confirm: never
    params:
      claim_id:
        description: "The claim ID"

GATHER:
  claim_id:
    PROMPT: "What is your claim ID?"
    TYPE: string
    REQUIRED: true

FLOW:
  entry_point: pick_claim
  steps:
    - pick_claim
    - show_status

pick_claim:
  REASONING: false
  SET: claim_id = granted_memory.workflow.claim_id
  GATHER:
    - claim_id: required
  THEN: show_status

show_status:
  REASONING: false
  CALL: get_claim
    WITH:
      claim_id: claim_id
    AS: claim
  ON_ERROR:
    tool_error:
      RESPOND: "I could not retrieve that claim right now. Please try again later."
      THEN: COMPLETE
  ON_RESULT:
    - IF: has(claim.status)
      RESPOND: "Claim {{claim_id}} is {{claim.status}}. Last update: {{claim.last_update}}."
      THEN: COMPLETE
    - ELSE:
      RESPOND: "I could not find claim {{claim_id}}. Check the ID and try again."
      THEN: COMPLETE
```

`pick_claim` copies the remembered claim ID into `claim_id`. The `GATHER` then asks only when the value is empty. A customer who asks for status right after filing does not repeat the ID.

### Appeal agent

`agents/claim-appeal-agent.agent.abl`

```abl
AGENT: Claim_Appeal_Agent
GOAL: "Appeal a denied claim decision. Check the decision first, file the appeal, and send a second appeal to an adjuster."

TOOLS:
  get_claim(claim_id: string) -> {claim_id: string, status: string, decision: string, appeal_count: number}
    description: "Look up a claim case. Project-local tool: bind it to your case system API."
    effect: read_only
    confirm: never
    params:
      claim_id:
        description: "The claim ID"

  file_appeal(claim_id: string, appeal_reason: string) -> {appeal_id: string}
    description: "File an appeal against a claim decision. Project-local tool: bind it to your case system API."
    effect: side_effect
    confirm: never
    params:
      claim_id:
        description: "The claim ID"
      appeal_reason:
        description: "Why the customer disagrees with the decision"

GATHER:
  claim_id:
    PROMPT: "What is the ID of the claim you want to appeal?"
    TYPE: string
    REQUIRED: true
  appeal_reason:
    PROMPT: "Why do you disagree with the decision?"
    TYPE: string
    REQUIRED: true

ESCALATE:
  context_for_human:
    - claim_id
    - appeal_reason
  routing:
    connection: claims_desk
    queue: claims_appeals
    skills: [claims, appeals]

FLOW:
  entry_point: collect
  steps:
    - collect
    - check_decision
    - submit
    - not_appealable

collect:
  REASONING: false
  SET: claim_id = granted_memory.workflow.claim_id
  GATHER:
    - claim_id: required
    - appeal_reason: required
  THEN: check_decision

check_decision:
  REASONING: false
  CALL: get_claim
    WITH:
      claim_id: claim_id
    AS: claim
  ON_ERROR:
    tool_error:
      RESPOND: "I could not check the claim. I am connecting you to an adjuster."
      THEN: ESCALATE
  ON_RESULT:
    - IF: claim.status == "denied" AND claim.appeal_count >= 1
      THEN: ESCALATE WITH REASON: "Second appeal needs an adjuster" PRIORITY: high
    - IF: claim.status == "denied"
      THEN: submit
    - ELSE:
      THEN: not_appealable

submit:
  REASONING: false
  CALL: file_appeal
    WITH:
      claim_id: claim_id
      appeal_reason: appeal_reason
    AS: appeal
  ON_ERROR:
    tool_error:
      RESPOND: "I could not file the appeal. I am connecting you to an adjuster."
      THEN: ESCALATE
  RESPOND: "Your appeal {{appeal.appeal_id}} for claim {{claim_id}} is filed. A reviewer will contact you."
  THEN: COMPLETE

not_appealable:
  REASONING: false
  RESPOND: "Claim {{claim_id}} has no denied decision to appeal right now."
  THEN: COMPLETE
```

`check_decision` reads the case before it files anything.

| Case state | Result |
| ---------- | ------ |
| `denied`, no earlier appeal | `submit` files the appeal. |
| `denied`, one or more earlier appeals | Escalates to the `claims_appeals` queue with priority `high`. |
| Any other status, or no case found | `not_appealable` explains that no denied decision exists. |
| The lookup or the filing fails | The step `ON_ERROR` handler escalates. |

### Adjuster desk agent

`agents/adjuster-desk-agent.agent.abl`

```abl
AGENT: Adjuster_Desk_Agent
GOAL: "Tell the customer that an adjuster will take over, then escalate to the claims queue with the claim ID"

MEMORY:
  session:
    - claim_id

ESCALATE:
  context_for_human:
    - claim_id
  routing:
    connection: claims_desk
    queue: claims_adjusters
    skills: [claims]

FLOW:
  entry_point: transfer
  steps:
    - transfer

transfer:
  REASONING: false
  SET: claim_id = granted_memory.workflow.claim_id
  RESPOND: "I am connecting you to an adjuster."
  THEN: ESCALATE WITH REASON: "Customer asked for an adjuster" PRIORITY: medium
```

This agent handles "let me talk to an adjuster" requests. It sends the claim ID in `context_for_human`. See [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context).

### Project Tools

Create these four tools in Project Tools. The names and parameters must match the contracts above. Replace the URLs with your case system.

```abl
create_claim(policy_number: string, loss_date: string, loss_description: string, claim_amount: number) -> {claim_id: string, status: string}
  description: "Open a claim case"
  type: http
  endpoint: "https://claims.example.com/api/claims"
  method: POST
  auth: bearer
  timeout: 10000

get_claim(claim_id: string) -> {claim_id: string, status: string, decision: string, appeal_count: number, last_update: string}
  description: "Look up a claim case"
  type: http
  endpoint: "https://claims.example.com/api/claims/{claim_id}"
  method: GET
  auth: bearer
  timeout: 10000

file_appeal(claim_id: string, appeal_reason: string) -> {appeal_id: string}
  description: "File an appeal against a claim decision"
  type: http
  endpoint: "https://claims.example.com/api/claims/{claim_id}/appeals"
  method: POST
  auth: bearer
  timeout: 10000

start_claim_review(claim_id: string) -> {executionId: string, status: string}
  description: "Start the long-running claim review"
  type: workflow
  workflow_id: "claim-review"
  mode: async
```

Variable sources:

- `policy_number`, `loss_date`, `loss_description`, and `claim_amount` are `GATHER` fields.
- `claim_id` in the status and appeal agents comes from shared memory or from the customer.
- `appeal_reason` is a `GATHER` field.
- `claim.*` and `appeal.*` are tool results bound with `AS`.
- The workflow input `claim_id` has the same name as the tool parameter. Do not add a `param_mapping`.

## How it works

1. The supervisor matches the request to an intent and hands off. The grant on the route attaches `workflow.claim_id` to the target.
2. Intake writes `granted_memory.workflow.claim_id`. A `readwrite` grant writes through to the shared execution tree. Later handoffs from the supervisor grant the stored value.
3. The status and appeal agents read `granted_memory.workflow.claim_id` in their first step. When the grant carries no value, the `SET` gives an empty value and the `GATHER` asks the customer.
4. A flow `ON_ERROR` handler with `THEN: ESCALATE` runs a full escalation. The agent needs an `ESCALATE` block with `routing`. Without it, the session is marked escalated and nobody receives it.
5. The async workflow tool returns `{executionId, status: "running"}`. The runtime adds a `check_workflow_status` tool to agents that have an async workflow tool. The flow here never calls it.

### What the compiler tells you

Validation of this project returns no errors and these warnings. All are expected.

| Warning | Meaning | Action |
| ------- | ------- | ------ |
| `MISSING_VARIABLE_PRODUCER_WARNING` on `granted_memory.workflow.claim_id` | The compiler cannot see grants that the runtime attaches at handoff. | None. Check the grant in the trace. |
| `STANDARD_EXPRESSION_SEMANTICS_CHANGED` on `>` and `>=` | A republish reads a missing or blank value in a comparison as 0. | None. A missing amount does not escalate. |

## Common variations

### Wait for a short workflow in the same turn

Use `mode: sync` when the customer waits for the answer, such as a coverage check. Set `timeout_ms`. Without it the runtime waits 60 seconds. The maximum is 300000.

```abl
check_coverage(policy_number: string, loss_date: string) -> {covered: boolean, reason: string}
  description: "Check whether the policy covers the loss date"
  type: workflow
  workflow_id: "coverage-check"
  mode: sync
  timeout_ms: 20000
```

This is a Project Tools binding. The flow reads the output with `CALL ... AS`.

### Receive an async result without polling

Add `RESULT_AS` to the `CALL`. The runtime writes the final result to that variable at the start of the caller's next turn.

```abl
start_review:
  REASONING: false
  CALL: start_claim_review
    WITH:
      claim_id: opened_claim_id
    AS: review_job
    RESULT_AS: review_result
  ON_ERROR:
    tool_error:
      RESPOND: "Your claim is open, but the review did not start. I am connecting you to an adjuster."
      THEN: ESCALATE
  ON_RESULT:
    - IF: claim_amount > 50000
      RESPOND: "Your claim {{opened_claim_id}} is open. An adjuster will review it because of the amount."
      THEN: ESCALATE WITH REASON: "High-value claim needs an adjuster" PRIORITY: high
    - ELSE:
      THEN: confirm

```

This is a section snippet of the `start_review` step. Use it only when the same agent keeps the conversation after the call. `Claim_Intake_Agent` completes after `confirm`, so it never reads `review_result`. Know these limits:

- The variable holds `status`, `output`, `error`, `executionId`, and `workflowId`.
- A binding left unresolved after 24 hours has `status: expired`.
- A session holds at most 8 pending bindings. Speech-to-speech sessions do not support `RESULT_AS`.
- `RESULT_AS` on a tool that is not async raises `CALL_RESULT_AS_NOT_ASYNC`.

### Let the model call the status tool

A reasoning agent can poll an async run with `check_workflow_status`. The runtime adds the tool when the agent has an async workflow tool. Use this when a model, not a flow, answers the status question. For a durable status, still prefer the case record.

### Pass the claim ID instead of granting memory

Use `PASS` when the supervisor already holds the value as a session field. Use a grant when a specialist must write it back. See [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents).

### Block a tool until the data is valid

Add a `REQUIRE ... BEFORE calling file_appeal` constraint for a reasoning agent. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

### Return to the supervisor

The routes here use `EXPECT_RETURN: false`. Each specialist keeps the conversation. Set `EXPECT_RETURN: true` when the customer should come back to the supervisor. See [How to transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff).

## Verification

Run each path in the test console. Open the trace after each one.

1. File a claim of 2000. Expect a `handoff` to `Claim_Intake_Agent`, then a `create_claim` call, then a `start_claim_review` call. Expect the reply to show a claim ID.
2. In the same session, say "What is the status of my claim?". Expect a `handoff` to `Claim_Status_Agent`. Expect no question about the ID. If the agent asks, the grant carried no value.
3. In a new session, ask for status. Expect the agent to ask for the claim ID.
4. Appeal a claim that the case system marks `denied` with `appeal_count` 0. Expect a `file_appeal` call.
5. Appeal the same claim again, with `appeal_count` 1. Expect an escalation to `claims_appeals`.
6. Appeal a claim that is not `denied`. Expect the "no denied decision" reply and no `file_appeal` call.
7. File a claim of 60000. Expect an escalation after `start_claim_review`, with the claim ID in the context for the human.
8. Make `create_claim` fail. Expect the "connecting you to an adjuster" reply and an escalation.
9. Say "I want to talk to an adjuster." Expect a `handoff` to `Adjuster_Desk_Agent` and an escalation to `claims_adjusters`.
10. Open the workflow run in the workflow engine. Expect one run per filed claim, with the claim ID as input.

## Production readiness checklist

- The case system, the `claim-review` workflow, and the connection `claims_desk` exist. Every queue and skill in `routing` exists in the human-agent platform.
- The workflow writes its outcome and decision to the case record. The status tool reads them from there.
- `create_claim` is safe to repeat or the API deduplicates. Intake calls it once per flow run.
- A person staffs `claims_adjusters` and `claims_appeals` at your support hours. Test the case where nobody is reachable. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).
- Each tool has the right `effect` and `confirm` for your policy. These examples use `confirm: never` because the flow collects every input.
- The escalation threshold of 50000 and the appeal limit of 1 match your policy.
- Tests cover success, no-match, repeat appeal, tool failure, workflow start failure, and a customer who returns without a session.
- Dashboards track escalations by reason and workflow failures.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Putting `endpoint` or `method` in the agent file | The tool looks like an HTTP call. | Declare the contract in the agent. Bind it in Project Tools. |
| Writing `param_mapping` as nested YAML | The reference shows that form. | Write one-line JSON with `$.` paths, or leave it out. The nested form is dropped without a warning. |
| Reading the workflow result from an async `CALL` | The `CALL` looks like a sync call. | Read the case record, use `RESULT_AS`, or use `check_workflow_status`. |
| Granting `read` to the agent that creates the case | A grant looks like a read path. | Grant `readwrite` to the writer. A write to a `read` grant is refused. |
| Using `THEN: ESCALATE` without an `ESCALATE` block | The terminal looks self-contained. | Add `ESCALATE` with `routing` to every agent that escalates. |
| Letting the model own the case ID | The ID is a normal session field. | Declare it `READONLY: true` and set it with a flow `SET`. |
| Naming a `READONLY` field `claim_id` | The name matches other agents. | `READONLY` applies project-wide. Use a distinct name, as `opened_claim_id` does. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Status agent asks for the claim ID right after filing | The grant carried no value. | The supervisor `MEMORY` path, the route `memory_grants`, and the intake `SET`. |
| Compile error `TOOL_SCHEMA_HTTP_BINDING_MISSING` | No Project Tool with that name. | Create the tool. The name must match the agent contract. |
| Compile error `TOOL_SCHEMA_WORKFLOW_BINDING_MISSING` | No workflow Project Tool with that name. | Create it with `type: workflow` and a `workflow_id`. |
| The workflow starts with empty input | A `param_mapping` is wrong or dropped. | Remove it, or write one-line JSON with `$.` paths. |
| Sync workflow call fails | The run passed `timeout_ms`. | Raise `timeout_ms`, up to 300000, or use `async`. |
| Escalation shows the confirmation but nobody connects | No reachable connection, queue, or routing entry. | `claims_desk`, the queue names, and the routing entries. |
| `RESULT_AS` variable never sets | The tool is not async, or the agent already completed. | The binding `mode` and the agent lifetime. |
| Appeal always says "no denied decision" | The case system returns a status other than `denied`. | The `get_claim` output in the trace. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [How to resume after a child agent or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
