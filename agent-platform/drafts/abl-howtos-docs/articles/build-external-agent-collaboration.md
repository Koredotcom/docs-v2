# How to build external-agent collaboration workflows

Use this pattern when your agent must work with an agent that runs outside your project, such as a partner, a vendor, or a service that speaks the A2A protocol. Your agent sends the external agent a small, bounded request. It maps the result back, checks it, and falls back to an internal agent or a person when the external agent fails or does not clear the case.

## Concept

An external agent is a black box. You do not control its prompts, its tools, or what it does with your data. Design the connection as a controlled export, and treat what comes back as untrusted input.

### Choose the right building block

| Need | Use | Why |
| ---- | --- | --- |
| A partner or vendor runs its own agent. You send a task and get an answer. | A remote `HANDOFF` to an external agent | The platform speaks A2A for you. Credentials stay in the project registry. |
| One call that returns structured data from a system you own. | A tool | No agent runs on the other side. See [Validate values using an external lookup API](/agent-platform/abl/how-to/validate-with-external-lookup-api). |
| Durable, multi-step work that can run for hours. | An `async` workflow tool | The workflow engine owns retries and state. See [How to build loan, application, or intake workflows](/agent-platform/abl/how-to/build-application-intake-workflows). |
| An agent you own, in your project. | A local `HANDOFF` or `DELEGATE` | See [When to use HANDOFF instead of DELEGATE](/agent-platform/abl/how-to/use-handoff-instead-of-delegate). |

Use `HANDOFF` for an external agent. A `DELEGATE` to a remote name compiles but fails at run time with `Agent not found`.

### What the pattern builds

| Piece | Role |
| ----- | ---- |
| `Vendor_Desk` agent | Routes the request, sends the minimum context, maps and checks the result. |
| `Partner_Fraud_Service` | The external agent. It has no file in your project. The registry defines it. |
| `Internal_Review_Agent` | Your own agent. It reviews any case the partner does not clear. It escalates to a person. |

### What leaves the platform

| Sent to the external agent | How you control it |
| -------------------------- | ------------------ |
| One message: the customer's latest message, or the text your agent writes for the route. | Keep the route `SUMMARY` and the intent narrow. |
| Fields you list | `PASS` and `SET`. |
| Earlier messages | `HISTORY`. Use `none` or a small `last_n`. |
| Stored memory values | `memory_grants`. |
| Your session ID, as `contextId`. | None. The platform always sends it. |
| A `traceparent` and an `X-Trace-Id` header. | None. They link the two traces. |

The history leaves as stored. Redaction that protects model calls does not apply to it. See [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents) and [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

## Register the external agent

Register the agent once per project. The registry name is the `TO:` name in `HANDOFF`.

1. Open **External Agents** in Studio and click **Register Agent**.
2. Enter the agent's endpoint URL. Studio fetches the agent card and shows its skills when discovery works.
3. Enter a registry name, for example `Partner_Fraud_Service`. It must start with a letter and use letters, numbers, and underscores.
4. Select the authentication. See the table below. Select A2A. The registry also lists REST, but a handoff always sends A2A requests.
5. Click **Register**, then click **Test Connection**.

| Authentication | Use when |
| -------------- | -------- |
| Auth Profile | The partner uses OAuth, a header API key, basic auth, or AWS signing. Rotate the credential in the profile. |
| Bearer Token or API Key | One static credential. |
| Headers | The partner needs custom headers. |
| None | A public agent. |

Rules that apply:

- The registry record wins. Its endpoint, protocol, and credentials replace the `ENDPOINT` in the route.
- The ABL file never holds credentials. A route with `ENDPOINT` and no registry record calls the endpoint with no authentication.
- Auth profiles for mTLS, query-parameter API keys, AWS credential pairs, and personal profiles are rejected at save time.
- A record with protocol REST does not change the call. The runtime has no REST dispatch and sends A2A requests to the record's endpoint.
- The platform checks the target URL before each call. An unsafe or empty target fails with `remote_target_unsafe`.
- Hosted agent export reports `BUNDLE_EXTERNAL_AGENT_UNSUPPORTED` for a project with a synchronous external handoff.

## Minimal working example

A customer reports a transaction they do not recognize. Your agent sends the transaction ID to the partner. Only a `low` result ends the case. Any other result goes to your own review agent, which escalates a rule match to a person.

These are project-local assumptions:

- `Partner_Fraud_Service` is registered under that name and speaks A2A.
- The tool `check_internal_rules` is bound in Project Tools to your rules service.
- A human-agent connection named `fraud_desk` has a queue named `fraud_intake`.

### Parent agent

Use `AGENT`, not `SUPERVISOR`. A `SUPERVISOR` does not collect its own `GATHER` fields, so the partner route never fires.

`agents/vendor-desk.agent.abl`

```abl
AGENT: Vendor_Desk
GOAL: "Screen a disputed transaction with the partner fraud service and keep a person in charge of every risky result"

INTENTS:
  screen_transaction: "The customer reports a transaction they do not recognize."

MEMORY:
  session:
    - transaction_id
      TYPE: string
      DESCRIPTION: "Identifier of the disputed transaction."
    - risk_level
      TYPE: string
      DESCRIPTION: "Risk level returned by the partner. Only low, medium, or high is expected."
    - partner_screened
      TYPE: boolean
      DESCRIPTION: "True after the partner returned a screening result."

GATHER:
  transaction_id:
    PROMPT: "Which transaction do you not recognize?"
    TYPE: string
    REQUIRED: true

HANDOFF:
  - TO: Partner_Fraud_Service
    WHEN: intent.category == "screen_transaction" AND transaction_id IS SET AND partner_screened IS NOT SET
    PASS: [transaction_id]
    SUMMARY: "Screen transaction {{transaction_id}} for fraud."
    HISTORY: none
    LOCATION: remote
    PROTOCOL: a2a
    RETURN: true
    ON_RETURN:
      ACTION: continue
      MAP:
        risk_level: risk_level
      SET:
        partner_screened = true
    ON_FAILURE: RESPOND "The partner fraud service is unavailable. Send your message again to retry."

  - TO: Internal_Review_Agent
    WHEN: partner_screened IS SET AND risk_level != "low"
    PASS: [transaction_id]
    SUMMARY: "The partner did not clear transaction {{transaction_id}}. Review it with internal rules."
    HISTORY: none
    RETURN: false

COMPLETE:
  - WHEN: risk_level == "low"
    RESPOND: "The partner screening found no risk for transaction {{transaction_id}}. No further action is needed."
```

Variable sources:

- `transaction_id` is a `GATHER` field of `Vendor_Desk`. `PASS` copies it to the partner and to the review agent.
- `risk_level` comes from the partner through `MAP`.
- `partner_screened` comes from the `SET` line after `MAP` runs.

The route has no `ENDPOINT`. The registry supplies it, so a missing registration fails visibly instead of calling an unauthenticated URL.

### Internal fallback agent

`agents/internal-review.agent.abl`

```abl
AGENT: Internal_Review_Agent
GOAL: "Review a transaction with internal rules when the partner result is missing or not low risk"

PERSONA: "You are a precise, neutral reviewer. You report facts from tools."

LIMITATIONS:
  - "Cannot block or refund a transaction"

TOOLS:
  check_internal_rules(transaction_id: string) -> {flagged: boolean, rule: string}
    description: "Run the internal fraud rules on a transaction. Project-local tool: replace with your rules service."
    effect: read_only
    params:
      transaction_id:
        description: "The transaction to check"

GATHER:
  transaction_id:
    PROMPT: "Which transaction do you not recognize?"
    TYPE: string
    REQUIRED: true

FLOW:
  entry_point: check

  steps:
    - check
    - flagged
    - clear
    - rules_failed

  check:
    REASONING: false
    CALL: check_internal_rules
      WITH:
        transaction_id: "{{transaction_id}}"
      AS: rules
    ON_RESULT:
      - IF: rules.flagged == true
        THEN: flagged
      - ELSE:
        THEN: clear
    ON_FAIL:
      THEN: rules_failed

  flagged:
    REASONING: false
    RESPOND: "Transaction {{transaction_id}} matched rule {{rules.rule}}. I am passing it to a specialist."
    THEN: ESCALATE WITH REASON "Internal rule match on disputed transaction" PRIORITY high

  clear:
    REASONING: false
    RESPOND: "The internal check found no rule match for transaction {{transaction_id}}. No further action is needed."
    THEN: COMPLETE

  rules_failed:
    REASONING: false
    RESPOND: "I could not check transaction {{transaction_id}}. A specialist will take it from here."
    THEN: ESCALATE WITH REASON "Internal rules check failed" PRIORITY medium

ESCALATE:
  context_for_human:
    - transaction_id

  routing:
    connection: fraud_desk
    queue: "fraud_intake"
    metadata:
      transaction_id: "{{transaction_id}}"
```

`transaction_id` arrives by `PASS`, so the `GATHER` prompt does not run.

### What the partner returns

The partner answers with an A2A task. `MAP` reads values from a `data` part with a `returnValues` object. Text parts become the customer reply.

This is an illustrative fragment of the partner's response.

```json
{
  "kind": "task",
  "id": "task-1",
  "status": {
    "state": "completed",
    "message": {
      "kind": "message",
      "messageId": "msg-1",
      "role": "agent",
      "parts": [{ "kind": "text", "text": "Screening complete." }]
    }
  },
  "artifacts": [
    {
      "artifactId": "return-values",
      "parts": [{ "kind": "data", "data": { "returnValues": { "risk_level": "low" } } }]
    }
  ]
}
```

## How it works

1. `Vendor_Desk` selects the route. The runtime builds the bounded context from `PASS`, `SET`, and the summary.
2. The runtime looks up `Partner_Fraud_Service` in the project registry. It takes the endpoint and the credentials from the record.
3. The runtime checks the URL, then sends one A2A message. The history is empty because of `HISTORY: none`.
4. The partner replies. The runtime reads the text and the `returnValues` object.
5. `MAP` copies `risk_level` to `Vendor_Desk`. A key the partner does not return is skipped without an error. `SET` marks the case as screened.
6. `continue` checks the routes again at once. The first route no longer matches. A `low` result completes the case. Any other value, including a missing or unexpected one, matches the review route.

### Dispatch modes

The runtime picks the mode for each call.

| Mode | When | Result mapping |
| ---- | ---- | -------------- |
| Async | `ASYNC: true`. Needs the platform's async infrastructure and an agent card with `pushNotifications`. Otherwise the handoff fails and `ON_FAILURE` runs. | None. `MAP` gets no values. See [Run a long task asynchronously](#run-a-long-task-asynchronously). |
| Streaming | The customer is connected and the agent card says `streaming`. | `MAP` works. |
| Sync | Everything else. | `MAP` works. The call times out after 30 seconds. The limit is fixed. ABL, the registry record, and project settings cannot change it. |

A sync or streaming call that times out is canceled on a best-effort basis, and the route's `ON_FAILURE` runs.

### Failure behavior

| Event | What happens |
| ----- | ------------ |
| Timeout, network error, or a task state other than `completed` or `input-required` | The parent resumes. `ON_FAILURE` runs: `CONTINUE` (default), `RESPOND`, or `ESCALATE`. |
| Credential lookup fails | The setup fails with a sanitized message. `ON_FAILURE` runs. |
| An auth profile needs the customer to sign in | The platform requests authorization and waits. The call does not start until the customer authorizes. |
| The partner asks a question (`input-required`) | The remote thread stays active. The next customer message continues the same remote task. |
| Async submit fails after the mode check | The handoff fails. `ON_FAILURE` does not run, so no `RESPOND` message appears. |
| Async timeout | The platform resumes the session with the text `Remote handoff timed out after` and the elapsed milliseconds. `ON_RETURN` runs. `ON_FAILURE` does not. |
| Async push reports a failed task | The runtime does not read the task state. It treats the push as a completed return. `ON_RETURN` runs. |
| The partner returns no text | The customer sees `The remote agent completed without returning a response.` |

`ON_FAILURE: ESCALATE` only marks the session escalated. It does not transfer to a person. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).

### Trust the result only after you check it

The partner is outside your control. Apply these rules:

- Map only the fields you need. Unmapped fields stay out of your session.
- Test for the value you accept, not the values you reject. The example completes on `low` only.
- Do not let the partner's text trigger a side effect. Route to your own agent, which uses your own tools.
- Reply text from the partner passes your output protections before the customer sees it.
- Ask the partner for a short, closed set of values. The compiler cannot check `MAP` fields for a remote target.

## Common variations

### Fall back to the internal agent when the partner fails

The main example is deterministic: a failure gives a fixed reply, and the next message retries. No ABL setting routes a failure to another agent. `ON_FAILURE` accepts only `CONTINUE`, `ESCALATE`, and `RESPOND`. Use this variation only if a model-chosen fallback is acceptable.

Set `ON_FAILURE: CONTINUE` and give the review route a quoted `WHEN` that covers failure. When the model called the route, it receives the failure result and may call the review route. When a deterministic route fired the handoff, the turn ends with a failure reply and no other route runs. The result is not guaranteed, so test it.

```abl
HANDOFF:
  - TO: Partner_Fraud_Service
    WHEN: intent.category == "screen_transaction" AND transaction_id IS SET AND partner_screened IS NOT SET
    PASS: [transaction_id]
    SUMMARY: "Screen transaction {{transaction_id}} for fraud."
    HISTORY: none
    LOCATION: remote
    PROTOCOL: a2a
    RETURN: true
    ON_RETURN:
      ACTION: continue
      MAP:
        risk_level: risk_level
      SET:
        partner_screened = true
    ON_FAILURE: CONTINUE

  - TO: Internal_Review_Agent
    WHEN: "the partner fraud service failed or timed out, or its risk level is anything other than low"
    PASS: [transaction_id]
    SUMMARY: "The partner did not clear transaction {{transaction_id}}. Review it with internal rules."
    HISTORY: none
    RETURN: false
```

This is a section snippet. Replace the `HANDOFF` section of `Vendor_Desk`. Use one route per target.

### Escalate when the partner fails

`ON_FAILURE: ESCALATE` marks the session escalated. For a person to receive the conversation, add an `ESCALATE:` block with a deterministic trigger, or send the failure to an agent that escalates, as `Internal_Review_Agent` does.

### Run a long task asynchronously

Use async only when the partner needs minutes or more and the customer needs a text notification, not mapped values. The call returns at once. The session suspends, and the customer sees that the request is submitted. `TIMEOUT` is in seconds. The default is 300. The platform caps it at a configured maximum. Write the key as `TIMEOUT`. `ASYNC_TIMEOUT` is ignored.

```abl
HANDOFF:
  - TO: Partner_Fraud_Service
    WHEN: intent.category == "screen_transaction" AND transaction_id IS SET
    PASS: [transaction_id]
    SUMMARY: "Screen transaction {{transaction_id}} for fraud."
    HISTORY: none
    LOCATION: remote
    PROTOCOL: a2a
    ASYNC: true
    TIMEOUT: 600
    RETURN: true
    ON_RETURN:
      ACTION: continue
```

This is a section snippet. It needs the `INTENTS`, `GATHER`, and agent header from `Vendor_Desk`.

What the push must look like:

- The platform passes the push body to `Vendor_Desk` as received. It reads a top-level `response` string first. Otherwise it reads `message`: a string is used as is, and an object is shown as its JSON text.
- It does not read `status`, `status.message`, `artifacts`, or `returnValues` from a push. A standard task body shows the text `Remote agent completed`. A `failed` task state is not detected.
- `ON_RETURN` runs on every return, including a timeout. `SET` runs. `MAP` gets no values, so do not use `SET` to record success.

Use sync or streaming when you need mapped values, the partner's task state, or `ON_FAILURE`.

### Declare the endpoint in ABL

For a public agent, add `ENDPOINT: "https://fraud.partner.example.com/a2a"` to the route. `{{config.KEY}}` also works and resolves at compile time. A registry record with the same name still overrides it. A route without a record sends no credentials.

### Call a platform agent from the external agent

The external agent can call back into your project through a platform A2A channel connection. Keep callback requests on a separate route, so they do not go back out to the partner.

## Verification

1. Click **Test Connection** on the registry record. The status must be Connected.
2. Send: "I do not recognize a transaction." Give `T-1001` when asked. Expected: `Vendor_Desk` calls the partner. It replies from the `COMPLETE` rule when the partner returns `low`.
3. Open the trace. Check `a2a_mode_resolved` for the mode and `a2a_invocation_envelope` for `contextKeys`. The keys must be `transaction_id` plus platform control keys.
4. Make the partner return `medium`. Expected: the review agent runs `check_internal_rules`.
5. Make the partner return no `returnValues`. Expected: `risk_level` stays unset and the review route runs.
6. Stop the partner. Expected: a `handoff_failure` event and the `ON_FAILURE` behavior you chose.
7. Remove the registry record. Expected: the call fails. It does not run unauthenticated.
8. Open the partner's own trace with the `X-Trace-Id` from your trace.

## Production readiness checklist

- The registry record exists in every environment. Credentials use an auth profile you can rotate.
- Test Connection passes. The agent card lists the skills you use.
- Every `PASS`, `SET`, summary, and `HISTORY` value is on your data-sharing list for the partner.
- The partner contract names the allowed `returnValues` keys and values.
- Your routes accept only the values you expect, and unexpected values reach a person.
- A fallback exists for timeout, auth failure, and a failed task.
- For async: the async infrastructure is on, the card advertises `pushNotifications`, the push body carries `response` or `message`, and you tested a timeout.
- The escalation connection and queue exist.
- You monitor `handoff_failure` events and partner latency.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Using `DELEGATE` for an external agent | `DELEGATE` accepts a remote block and compiles | Use `HANDOFF`. |
| Putting credentials or `auth` in ABL | Older notes show it | Store credentials in the registry or an auth profile. |
| Writing `ENDPOINT` and skipping registration | The call seems to work in a test | Register the agent. A route without a record calls with no authentication. |
| Relying on `MAP`, a failed state, or `ON_FAILURE` with `ASYNC: true` | The sync example works | Use sync or streaming for these. |
| Treating `ON_FAILURE: ESCALATE` as a transfer | The name suggests a person joins | Add an `ESCALATE:` block with a trigger, or route to an escalating agent. |
| Accepting any `risk_level` that is not `high` | A deny-list feels natural | Accept only the allowed value. |
| Sending full history | The default is `full` | Set `HISTORY: none` or a small `last_n`. |
| Expecting a longer sync timeout | The reference lists a remote `timeout` | A sync call times out after 30 seconds. ABL cannot change it. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| `Agent not found` | `DELEGATE` to a remote name, or a misspelled `TO:` | Use `HANDOFF`. Match the registry name exactly. |
| `remote_target_unsafe` | No registry record and no `ENDPOINT`, or a blocked URL | Register the agent. Check the endpoint. |
| Partner receives no credentials | No registry record, or auth type `None` | Check the record in External Agents. |
| `Remote agent authorization is unavailable` | The auth profile cannot resolve a credential | Check the profile and its connection in the profile settings. |
| Handoff fails with an async message | `ASYNC: true` without async infrastructure or `pushNotifications` | Check `a2a_mode_resolved` and the agent card. |
| `risk_level` is empty | The call ran in async mode, the partner sent no `data` part with `returnValues`, or the key differs | Check `a2a_mode_resolved`. Compare the key names. |
| Sync call fails after 30 seconds | The fixed sync timeout | Speed up the partner, or use async if text notification is enough. |
| The same partner call repeats each turn | The route `WHEN` stays true after a failure | Add a state field, or accept the retry as designed. |
| Partner cannot see earlier messages | `HISTORY: none` | Change `HISTORY` only if the partner needs it and the data may leave. |

## Related HowTos

- [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents)
- [How to call a sub-agent and map its result back](/agent-platform/abl/how-to/delegate-and-map-result)
- [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [When to use HANDOFF instead of DELEGATE](/agent-platform/abl/how-to/use-handoff-instead-of-delegate)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
- [How to build compliance, fraud, and risk review agents](/agent-platform/abl/how-to/build-compliance-risk-review-agents)
- [How to build payment, transfer, and approval flows](/agent-platform/abl/how-to/build-payment-transfer-approval-flows)
