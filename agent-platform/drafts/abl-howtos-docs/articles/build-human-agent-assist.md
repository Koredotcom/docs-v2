# How to build human-agent assist experiences

Use this pattern when an AI assistant supports a live human agent instead of talking to the customer. The human agent asks, the assistant answers with a case brief, a draft reply, or a policy lookup, and the human decides what to send.

ABL has no assist mode and no `ASSIST` construct. The platform supports this pattern through one surface: the Kore Agent Assist channel connection. It exposes a project as the backend of Kore Agent Assist. The closest ABL pattern is an ordinary supervisor with read-only specialists, built so that every output is text for the human.

## Concept

### What the platform supports

| Need | Supported? | How |
| ---- | ---------- | --- |
| Serve a human agent from a project | Yes | A Kore Agent Assist connection. The human agent's tool sends each request to the project over an API. |
| Send the transcript or case context | Yes, in two ways | Put it in the request text, or send it as request metadata. See [What the assistant receives](#what-the-assistant-receives). |
| Suggest replies, summarize, find knowledge | Yes, as agents | Ordinary ABL agents, flows, and tools. No assist-specific syntax exists. |
| Keep the human in control | Yes, by design | The API returns text to the human agent's tool. The platform sends nothing to the customer. |
| Hand a customer conversation to a person | Yes | `ESCALATE`. See [When the assistant is the front line](#when-the-assistant-is-the-front-line). |
| Return control to the AI after the person finishes | Yes | `post_agent: return` in the `ESCALATE` routing block. The agent that escalated resumes. |

The two directions are different features. Assist serves a person who talks to the customer. Escalation moves the customer to a person. A project can use both, in different agents.

### Decisions

| Decision | Choose | Why |
| -------- | ------ | --- |
| How requests arrive | One Kore Agent Assist connection per environment. | The connection gives the App ID and API key that the human agent's tool needs. |
| How requests route | A supervisor with intents, one specialist per job. | Each job has its own tools and instructions. |
| How the specialist returns | `EXPECT_RETURN: true`. | The human agent asks again in the same session. The supervisor must own the next turn. |
| What the assistant may do | Read-only tools and text answers. | The human sends the reply. A wrong draft costs one edit, not a wrong action. |
| Where the case comes from | Ask the human agent, or read the metadata the tool sends. | Assist sessions have no customer identity. |
| What happens when the assistant has no answer | Say so and name the next step. | A person is already in the conversation. Do not escalate. |

### What the assistant receives

The human agent's tool calls `POST .../runs/execute` with the request. The platform maps it as follows.

| Request part | What the agent gets |
| ------------ | ------------------- |
| `input[]` text blocks | The user message of the turn. The platform joins all `text` blocks. Limit: 16,000 characters per block. |
| `sessionIdentity` | The conversation key. The same `sessionReference` always reaches the same session, so the assistant remembers earlier requests. |
| `metadata` | Session `_metadata`. Every key arrives under its own name. The platform removes `token`, `jToken`, `credentials`, `apiKey`, and `authorization`. |
| `metadata.aa_uamsgs` | The chat history from Agent Assist. The platform keeps the newest 50 entries. It stores them as `_metadata.aa_uamsgs` and as `_metadata.history`. |
| `metadata.allQueryParams.customdata` | A JSON string. The platform decodes it into `_metadata.customData`, unless the request already sends `customData`. |
| `input[]` blocks of type `object` or `tool_input` | Accepted and ignored. |

The platform merges metadata into the session on every turn. A new top-level key replaces the old value of the same key.

Use `_metadata` in two places only:

- A flow `RESPOND` prints a value with `{{_metadata.customData.case_id}}`. Nested keys resolve. A missing key prints empty text.
- `ENABLED_WHEN` on a route can test it. See [Limit a route by desk](#limit-a-route-by-desk).

The model does not see `_metadata`. The platform leaves keys that start with `_` out of the model context, so `aa_uamsgs` and `history` never reach it. This article does not rely on `_metadata` for tool parameters or for `GOAL` and `INSTRUCTIONS` text. To give the model the customer's words, put them in the request text. To give it a case reference, ask for it with `GATHER`.

### How the assistant answers

| Mode | Request | Response |
| ---- | ------- | -------- |
| Synchronous | Default. | A JSON envelope with `output[0].content` as the answer text. |
| Stream | `stream.enable: true`. | Server-sent events. The `streamMode` value does not change the output. |
| Asynchronous push | `isAsync: true` with a `callbackUrl`. | An immediate `202` with status `processing`. The platform then posts the final envelope to the callback URL. |

`isAsync: true` without a `callbackUrl` runs as a synchronous call. Streaming wins over `isAsync`.

## Minimal working example

The assistant serves a support desk. It briefs a case, drafts a reply, and looks up a policy. Put the four files in one project and set `Assist_Supervisor` as the entry agent.

Project-local assumptions:

- The project tool `get_case` is bound to your case system, for example an HTTP `GET`. It returns the five fields in the signature.
- The project tool `search_policies` is a SearchAI tool bound to your policy Knowledge Base. See [How to build policy Q&A over enterprise knowledge bases](/agent-platform/abl/how-to/build-policy-qa-agent).
- Both agents that use these tools declare only the signature. The binding lives in the project tool.

### Supervisor

`agents/assist-supervisor.agent.abl`

```abl
SUPERVISOR: Assist_Supervisor
GOAL: "Route requests from a human support agent to a case brief, a reply draft, or a policy lookup"

PERSONA: "A brief, neutral assistant that works for a human support agent and never speaks to the customer."

BEHAVIOR:
  role: router

INTENTS:
  case_brief: "The human agent asks for a summary, the status, or the next step of a case"
  draft_reply: "The human agent asks for a draft reply, or pastes a customer message and wants a response"
  policy_lookup: "The human agent asks what a policy or procedure says"

HANDOFF:
  - TO: Case_Brief_Agent
    WHEN: intent.category == "case_brief"
    SUMMARY: "The human agent wants a brief of one case"
    HISTORY: none
    EXPECT_RETURN: true
    ON_RETURN:
      action: continue

  - TO: Reply_Draft_Agent
    WHEN: intent.category == "draft_reply"
    SUMMARY: "The human agent wants a draft reply for the customer"
    HISTORY: last_5
    EXPECT_RETURN: true
    HAND_BACK: when_finished
    ON_RETURN:
      action: continue

  - TO: Policy_Lookup_Agent
    WHEN: intent.category == "policy_lookup"
    SUMMARY: "The human agent wants a policy answer"
    HISTORY: none
    EXPECT_RETURN: true
    ON_RETURN:
      action: continue
```

Each route returns control. The supervisor owns the next request. The drafter route sends the last five messages because the draft depends on what the human agent just pasted.

### Case brief

`agents/case-brief-agent.agent.abl`

```abl
AGENT: Case_Brief_Agent
GOAL: "Give a human agent a short brief of one support case from the case record"

TOOLS:
  get_case(case_id: string) -> {case_id: string, status: string, summary: string, last_action: string, next_step: string}
    description: "Read one support case. Project-local tool: bind it to your case system API."
    effect: read_only
    confirm: never
    params:
      case_id:
        description: "Case reference"

GATHER:
  case_id:
    prompt: "Which case should I brief you on? Give the case reference."
    type: string
    required: true

FLOW:
  entry_point: ask_case

  steps:
    - ask_case
    - read_case
    - show_brief
    - case_missing

  ask_case:
    REASONING: false
    GATHER: [case_id]
    THEN: read_case

  read_case:
    REASONING: false
    CALL: get_case
      WITH:
        case_id: "{{case_id}}"
      AS: rec
    ON_SUCCESS:
      THEN: show_brief
    ON_FAIL:
      THEN: case_missing

  show_brief:
    REASONING: false
    RESPOND: "Case {{rec.case_id}} is {{rec.status}}. Summary: {{rec.summary}} Last action: {{rec.last_action}} Suggested next step: {{rec.next_step}}"
    THEN: COMPLETE

  case_missing:
    REASONING: false
    RESPOND: "I could not read case {{case_id}}. Check the reference or open the case in the case system."
    THEN: COMPLETE
```

This agent has no model call. The brief and the next step come from the case record, so the same case gives the same brief. The `GATHER` prompt goes to the human agent, who answers it as a normal reply. `THEN: COMPLETE` returns control to the supervisor. It does not end the session.

### Reply drafter

`agents/reply-draft-agent.agent.abl`

```abl
AGENT: Reply_Draft_Agent
GOAL: "Draft a reply that a human support agent can review, edit, and send to a customer"

PERSONA: "A precise support writing assistant. The draft is for the human agent to review. It is never sent to the customer."

LIMITATIONS:
  - "Cannot send a message to the customer"
  - "Cannot promise refunds, credits, or exceptions"
  - "Cannot state a policy that the human agent did not give"

INSTRUCTIONS: |
  The message comes from a human support agent, not from the customer.
  Write the draft in the voice of the human agent, addressed to the customer.
  Start the answer with "Draft reply:" and keep the draft under 120 words.
  Use only facts from the conversation. Do not add a refund, a credit, or a deadline that the human agent did not state.
  If the customer message is missing, ask the human agent to paste it. Ask one question only.
  After the draft, add one line that starts with "Check before sending:" and names any fact you could not confirm.
```

This is the only agent that uses the model to write. It has no tools, no `COMPLETE`, and no required `GATHER`. The route sets `HAND_BACK: when_finished`. The drafter keeps control while it waits for the pasted message, and hands back after it writes the draft. See [How to resume after a child agent or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent).

### Policy lookup

`agents/policy-lookup-agent.agent.abl`

```abl
AGENT: Policy_Lookup_Agent
GOAL: "Give a human agent the text of a policy from the Knowledge Base, or say that the Knowledge Base has no answer"

TOOLS:
  search_policies(query: string) -> {results: object[]}
    description: "Search the Policies Knowledge Base."
    type: searchai
    params:
      query:
        description: "The policy question as a standalone search"

GATHER:
  query:
    prompt: "What policy question should I look up?"
    type: string
    required: true

FLOW:
  entry_point: ask
  steps:
    - ask
    - search
    - answer
    - no_answer
    - search_failed

  ask:
    REASONING: false
    GATHER: [query]
    THEN: search

  search:
    REASONING: false
    CALL: search_policies
      WITH:
        query: "{{query}}"
      AS: kb
    ON_RESULT:
      - IF: LENGTH(kb.results) == 0
        THEN: no_answer
      - ELSE:
        THEN: answer
    ON_FAIL:
      THEN: search_failed

  answer:
    REASONING: false
    RESPOND: "Policy match: {{kb.results.0.title}}. {{kb.results.0.content}}"
    THEN: COMPLETE

  no_answer:
    REASONING: false
    RESPOND: "The Policies Knowledge Base has no answer. Ask your team lead before you tell the customer anything."
    THEN: COMPLETE

  search_failed:
    REASONING: false
    RESPOND: "The policy search failed. Try again, or check the policy in the Knowledge Base directly."
    THEN: COMPLETE
```

The no-answer branch tells the human agent what to do. It does not escalate. The `GATHER` field is named `query` so the handoff target has a source for the tool parameter. Without it the compiler warns `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`.

### Connect Kore Agent Assist

1. In Studio, open the Channels catalog and create a **Kore Agent Assist** connection. Select the environment.
2. Copy the Domain URL, Environment, App ID, and API Key. The key shows once.
3. Paste the values into the Kore Agent AI product configuration.
4. To stop traffic, click **Pause**. A paused connection answers `404 APP_NOT_FOUND`. Click **Resume** to restart it.

An example request, for testing the connection outside Agent Assist. The customer message, case ID, and desk are sample values.

```json
{
  "sessionIdentity": [
    { "type": "sessionReference", "value": "conv-48213" },
    { "type": "userReference", "value": "agent-117" }
  ],
  "input": [
    { "type": "text", "content": "Draft a reply. Customer wrote: My refund has not arrived after 10 days." }
  ],
  "metadata": {
    "allQueryParams": { "customdata": "{\"case_id\":\"C-1001\",\"desk\":\"billing\"}" }
  },
  "debug": { "enable": true, "debugMode": "thoughts" }
}
```

Send it with the header `x-api-key` set to the connection key. `debug.enable` adds activity events to the response, up to 100 per turn.

## How it works

1. The human agent's tool posts a request. The platform resolves the connection from the App ID and environment, and checks that the key belongs to the same tenant and project. A mismatch returns `404`, never `403`.
2. The platform builds a deterministic session ID from the connection and the `sessionReference`. A first request creates the session. Later requests reuse it.
3. The platform runs `ON_START` once, for its side effects, and discards any welcome text. The welcome goes through the `POST .../sessions` call instead.
4. The supervisor classifies the request and hands off. The specialist runs, answers, and returns.
5. The platform stores the human agent's text and the assistant's reply in the session transcript, and returns the answer text.
6. `POST .../sessions/terminate` ends the session.

Assist sessions run as an API session with identity tier `0`. The API key authenticates the Agent Assist tool. It does not identify the customer or the human agent. Do not write routes or tools that need a verified customer. The platform tags the session with `_metadata._agentAssist.source` set to `agent_suggestions`, so you can filter assist traffic.

An environment that a hosted-agent front door routes, live or unavailable, refuses a new assist session with `422 HOSTED_FEATURE_UNSUPPORTED`.

## When the assistant is the front line

The other direction starts with the assistant talking to the customer and ends with a person. This is escalation, and it is a separate agent. Do not add `ESCALATE` to the assist agents above. The assist response has no field for a transfer, and the platform does not exempt assist sessions from agent transfer.

This agent collects two details and passes the customer to the desk.

`agents/support-front-agent.agent.abl`

```abl
AGENT: Support_Front_Agent
GOAL: "Collect the case reference and the issue, then pass the customer to a human agent with the details the person needs"

MEMORY:
  session:
    - case_id
      TYPE: string
      DESCRIPTION: "Case reference. Collected by this agent."
    - issue_summary
      TYPE: string
      DESCRIPTION: "The customer's issue in one sentence. Collected by this agent."

GATHER:
  case_id:
    prompt: "What is your case reference?"
    type: string
    required: true
  issue_summary:
    prompt: "Describe the issue in one sentence."
    type: string
    required: true

FLOW:
  entry_point: collect

  steps:
    - collect
    - pass_to_person

  collect:
    REASONING: false
    RESPOND: "I will connect you with a support agent. I need two details first."
    GATHER: [case_id, issue_summary]
    THEN: pass_to_person

  pass_to_person:
    REASONING: false
    RESPOND: "I am passing case {{case_id}} to a support agent with this issue: {{issue_summary}}"
    THEN: ESCALATE WITH REASON "Customer needs a person for case follow-up" PRIORITY medium

ESCALATE:
  context_for_human:
    - case_id
    - issue_summary

  routing:
    connection: support_desk
    queue: "case_followup"
    skills: [support]
    post_agent: return
    metadata:
      case_id: "{{case_id}}"
      issue_summary: "{{issue_summary}}"
```

`support_desk` and the queue `case_followup` are project-local assumptions. Create them in your human-agent platform first. The customer reads the details back before the transfer, so a wrong value is caught early.

### What the person sees

| Item | Reaches the person at the desk? |
| ---- | ------------------------------- |
| Reason and priority | Yes. |
| Conversation history | Yes. The platform sends it with every desk transfer. |
| `routing.metadata` values | Yes, as key-value pairs. |
| `context_for_human` values | No. They go to the escalation task, the trace, and any connector action. |
| Contact card and caller identity | Yes, from the caller context and session variables such as `email` and `phone`. |

To put a value in front of the person, put it in `routing.metadata`. This agent does both, so the task and the desk show the same case. The full list, limits, and masking rules are in [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context). The routing and trigger rules are in [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).

### How control returns

| `post_agent` | When the person disconnects |
| ------------ | --------------------------- |
| `return` | The escalated state clears and the agent resumes. A customer message such as `thanks` within 5 minutes completes the session. |
| `end` (default) | The session completes. |

While the person works, customer messages go to the person. The agent does not answer them. See [How to resume after a child agent or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent).

## Common variations

### Limit a route by desk

Use `ENABLED_WHEN` to offer a route only when the request metadata says so. This example offers the reply drafter only to the billing desk. The tool sends `{"desk":"billing"}` in `customdata`.

```abl
  - TO: Reply_Draft_Agent
    WHEN: intent.category == "draft_reply"
    ENABLED_WHEN: _metadata.customData.desk == "billing"
    SUMMARY: "The human agent wants a draft reply for the customer"
    HISTORY: last_5
    EXPECT_RETURN: true
    HAND_BACK: when_finished
    ON_RETURN:
      action: continue
```

This snippet replaces the second route in `Assist_Supervisor`. A missing `desk` value disables the route. The caller supplies `_metadata`, so use this to shape the experience, not to enforce access.

### Print request context

Read `customData` in a `RESPOND` to show which conversation the assistant serves.

```abl
AGENT: Assist_Banner_Agent
GOAL: "Show the human agent which conversation the assistant is attached to"

FLOW:
  entry_point: banner

  steps:
    - banner

  banner:
    REASONING: false
    RESPOND: "Assisting on case {{_metadata.customData.case_id}} for the {{_metadata.customData.desk}} desk."
    THEN: COMPLETE
```

A missing key prints empty text. Send the keys on every request.

### Stream or push the answer

Streaming and callbacks change the delivery, not the agents. The same agents serve all three modes. Set `stream.enable` for a stream. Set `isAsync: true` and a `callbackUrl` for a push. The platform validates the callback URL and rejects unsafe hosts with `INVALID_CALLBACK_URL`.

### Paste a transcript

For a transcript summary, send the transcript in the request text. A block holds up to 16,000 characters. Ask the drafter, or a new reasoning agent, to summarize it. The transcript in `aa_uamsgs` is not visible to the model.

## Verification

1. Open the connection in Studio and use the Testing tab. It simulates connect, send, stream, and terminate calls.
2. Send "Brief me on a case". Expect a question for the case reference, then the brief from your case system.
3. Send "What is the refund policy?". Expect either a policy match or the no-answer text.
4. Send "Draft a reply. Customer wrote: ...". Expect text that starts with `Draft reply:` and ends with a `Check before sending:` line.
5. Send a second request with the same `sessionReference`. Expect the supervisor to route it again, with no repeated welcome.
6. Set `debug.enable: true`. Check the events for the handoff and the return.
7. In the session trace, check the `handoff` and `handoff_completed` events for each specialist. Check that no `escalation` event appears.
8. For the front-line agent, run a chat to the `pass_to_person` step. Check the `escalation` trace event and the desk task for `case_id`.

## Production readiness checklist

- The `get_case` and `search_policies` project tools exist and return the fields the agents read.
- Every tool the assist agents declare has `effect: read_only`.
- No assist agent has an `ESCALATE` block.
- The connection is `active` in the target environment. The API key is stored in the Agent Assist product configuration.
- The human agents know that drafts need review. The drafter line `Check before sending:` is present in tests.
- Test cases cover a missing case, an empty Knowledge Base result, a failed search, and a missing pasted message.
- A transcript over 16,000 characters is split or shortened before it is sent.
- For the front-line agent, the connection `support_desk`, the queue, and the skill exist, and a test transfer reaches the desk.
- The team watches session traces for the `agent_suggestions` source.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting the model to read `_metadata.history`. | The platform stores it under that name. | Send the transcript in the request text. |
| Adding `ESCALATE` to an assist agent. | A "no answer" branch looks like an escalation. | Reply with the next step for the human agent. |
| Giving the drafter a write tool. | A draft feels close to an action. | Keep assist tools read-only. Let the human send and act. |
| Handing off with `EXPECT_RETURN: false`. | It is the default. | Set `EXPECT_RETURN: true` so the supervisor owns the next request. |
| Using `_metadata` to authorize. | The value looks trusted. | The caller supplies it. Use it to shape routes only. |
| Naming a `GATHER` field differently from the tool parameter, in an agent that is a handoff target. | The flow supplies the value in `WITH`, so the name looks free. | Name the field like the parameter. The compiler warns otherwise. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| `404 APP_NOT_FOUND` | The App ID or environment is wrong, the connection is paused, or the key belongs to another project. | The values shown at creation, and the connection status. |
| `401 API_KEY_REQUIRED` | The `x-api-key` header is missing. | The header on the request. |
| `400 INVALID_INPUT` | No non-empty `text` block, no session reference, or text over 16,000 characters. | The request body. |
| `422 HOSTED_FEATURE_UNSUPPORTED` | A hosted-agent front door routes the environment. | The environment routing. |
| The assistant answers the wrong job. | The intents overlap. | The intent text, and the routing trace. |
| The drafter asks for the customer message, then the next answer goes elsewhere. | The route has no `HAND_BACK: when_finished`. | The route in the supervisor. |
| `{{_metadata...}}` prints empty. | The request did not send the key. | `metadata` and `allQueryParams.customdata` in the request. |
| The policy lookup always says no answer. | The project tool has no index, or the index has no match. | The `search_policies` project tool. See [How to build policy Q&A over enterprise knowledge bases](/agent-platform/abl/how-to/build-policy-qa-agent). |
| The customer reaches no person after an escalation. | The agent has no routing, or the connection is missing. | [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context). |

## Related HowTos

- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to resume after a child agent or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent)
- [How to transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [How to build policy Q&A over enterprise knowledge bases](/agent-platform/abl/how-to/build-policy-qa-agent)
- [How to build a customer support triage agent](/agent-platform/abl/how-to/build-customer-support-triage)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
