# How to clarify before routing to a specialist agent

Use this when a request is short, vague, or missing the one detail that decides which specialist owns it.

## Concept

Clarifying means the customer answers one question before a route is chosen. ABL has three ways to ask. Pick by who controls the question.

| Approach | Who asks | Use when |
| -------- | -------- | -------- |
| Router supervisor | The model, through a built-in clarification action | Any wording is acceptable and the categories are easy to describe in plain language. |
| Entry agent with an enum `GATHER` in a `FLOW` step | The runtime, as a scripted step | You need a fixed list of answers and a fixed route check. |
| Fallback specialist | A specialist agent | Clarification needs several questions. See [route to a fallback agent](/agent-platform/abl/how-to/route-to-fallback-agent). |

A supervisor `GATHER` does not ask the customer a question. Use one of the approaches in the table.

## Minimal working example: router supervisor

A `router` supervisor cannot answer in text. When no route fits the request, the model calls a built-in clarification action with one question. The runtime sends that question to the customer and ends the turn. The next message goes through routing again.

Create each `SUPERVISOR:` and `AGENT:` block below as a separate agent in one project. The two specialists are short stand-ins for your real agents.

```abl
SUPERVISOR: Support_Router
GOAL: "Route each request to billing or technical support, and ask one question when the request does not say which"
PERSONA: "Brief and polite. Ask only for the detail that decides the specialist."

BEHAVIOR:
  ROLE: router

INTENTS:
  billing: "Charges, invoices, refunds, or payment methods."
  technical_support: "Errors, outages, or product setup problems."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    RETURN: false
    SUMMARY: "Customer needs help with a billing question."

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical_support"
    RETURN: false
    SUMMARY: "Customer needs help with a technical problem."

AGENT: Billing_Agent
GOAL: "Resolve billing questions"

AGENT: Technical_Support_Agent
GOAL: "Resolve technical problems"
```

## How the router asks

- `INTENTS:` lists the categories. A `WHEN` that reads `intent.category` makes the model state a category when it calls the route.
- The model sees the clarification action next to the routes. It uses the action only when no route fits. The action takes one `message`, which is the question.
- The `PERSONA` text shapes how the question reads. The action has no other settings.
- If the model answers in plain text instead and the runtime cannot correct it, the customer gets a default line. Set `routing_clarification` to change it. See [Change the wording](#change-the-wording).
- The runtime offers the action only to supervisors with `BEHAVIOR: ROLE: router` and at least one route. A supervisor with no `BEHAVIOR` block can answer in text, so it asks in plain words and has no action.
- A route with no `HISTORY` passes the full conversation history. The specialist sees the question and the answer. To limit it, set a [history strategy](/agent-platform/abl/reference/multi-agent-and-supervisor#history-strategies) on the route.
- The question does not set any variable. The customer's answer is a normal message.
- With `RETURN: false`, the conversation ends when the specialist completes. Use `RETURN: true` if the customer may then need another specialist.

## Ask with a fixed list of answers

Use an entry agent when the answer must be one of a known set. Create this example in a new project, as an alternative to the router example. The runtime asks the prompt and waits. The model maps the customer's words to one of the `OPTIONS`, so "I was charged twice" can become `billing`. When the step ends, the runtime checks each route `WHEN` in order. The first true route runs.

```abl
AGENT: Support_Entry_Agent
GOAL: "Ask which kind of help the customer needs, then send them to the matching specialist"
PERSONA: "Brief and polite"

HANDOFF:
  - TO: Billing_Agent
    WHEN: route_topic == "billing"
    PASS: [route_topic]
    SUMMARY: "Customer chose billing."
    RETURN: false
  - TO: Technical_Support_Agent
    WHEN: route_topic == "technical_support"
    PASS: [route_topic]
    SUMMARY: "Customer chose technical support."
    RETURN: false
  - TO: General_Service_Agent
    WHEN: route_topic == "other"
    PASS: [route_topic]
    SUMMARY: "Customer chose something else and needs triage."
    RETURN: false

FLOW:
  entry_point: ask_topic
  steps:
    - ask_topic

ask_topic:
  REASONING: false
  GATHER:
    route_topic:
      PROMPT: "What do you need help with: billing, technical_support, or other?"
      TYPE: enum
      OPTIONS: [billing, technical_support, other]
      REQUIRED: true
  THEN: COMPLETE

AGENT: Billing_Agent
GOAL: "Resolve billing questions"

AGENT: Technical_Support_Agent
GOAL: "Resolve technical problems"

AGENT: General_Service_Agent
GOAL: "Ask follow-up questions and route unsupported requests"
```

- `route_topic` comes from the `GATHER` field. Each route reads it and passes it on.
- If the model cannot map the answer to an option, the step asks again and no route runs.
- Give every option a route. A valid value with no matching route reaches `THEN: COMPLETE` and the session ends.
- The `other` option is the way out for unsupported requests. Point it at an agent that can triage.
- A quoted plain-language `WHEN` never matches in this scripted check. Use exact values here.

### Limit the attempts

The step asks until it gets a valid answer. To stop after three tries, replace the `ask_topic` step with these two steps. Set both `MAX_ATTEMPTS` and `ON_EXHAUSTED`. One without the other has no effect.

```abl
ask_topic:
  REASONING: false
  MAX_ATTEMPTS: 3
  ON_EXHAUSTED: use_other
  GATHER:
    route_topic:
      PROMPT: "What do you need help with: billing, technical_support, or other?"
      TYPE: enum
      OPTIONS: [billing, technical_support, other]
      REQUIRED: true
  THEN: COMPLETE

use_other:
  REASONING: false
  SET:
    route_topic = "other"
  THEN: COMPLETE
```

Add `use_other` to the `steps` list.

## Ask which of several requests to handle first

A message can hold more than one request. The default `primary_queue` strategy serves the main request and queues the others. To ask the customer instead, set the strategy on the router supervisor. Add this block before the first `AGENT:` line of the router example.

```abl
MULTI_INTENT:
  enabled: true
  strategy: disambiguate
  max_intents: 2
```

The runtime shows the choices and waits for the customer to pick one. This applies to the first message when each request matches a different route. For later messages, also turn on the [pipeline classifier](/agent-platform/abl/how-to/configure-agent-execution-pipeline) on the supervisor:

```yaml
EXECUTION:
  pipeline:
    enabled: true
```

See [handle multiple intents](/agent-platform/abl/how-to/handle-multiple-intents) for the other strategies.

With another strategy, the runtime can ask one scope question about the first message instead of routing. This happens when the pipeline is off, and one of several requests matches no `INTENTS` category well enough. The trace shows a `decision` event with `multi_intent_scope_clarification_required`. To avoid the question, give each request type a category and a route. You can also adjust `confidence_threshold` (default 0.6) in `MULTI_INTENT`.

## Change the wording

Add the messages you want to change to the supervisor:

```yaml
MESSAGES:
  routing_clarification: "Is this about billing or a technical problem?"
  multi_intent_disambiguate_header: "I see more than one request. Which should I handle first?"
  multi_intent_disambiguate_option: "Option {{index}}: {{choice}}"
```

## Write quoted fallback text carefully

A quoted `WHEN` such as `WHEN: "the request does not fit any listed category"` is guidance for the model. It works when the model picks that route. It never routes on its own.

The runtime reads a quoted phrase as an expression when it has an uppercase `AND`, `OR`, or `NOT`. The same happens with a comparison symbol, or with `contains`, `matches`, `startsWith`, `endsWith`, or `is set` in any letter case. In fallback text, do not use `AND`, `OR`, or `NOT` in capitals, comparison symbols, or those words.

A `//` outside quotes starts a comment in a route `WHEN` or `ENABLED_WHEN`. A condition that holds only a comment fails to compile with `WHEN is required`. Put notes on their own line above the route.

## Verification

Create the agents in your project. Go to **Build** > **Agents** and set **Start Agent** to `Support_Router`, or to `Support_Entry_Agent` for the entry agent example. On the **Overview** page, click **Test your agents**. To read events, [open the trace](/agent-platform/abl/how-to/debug-routing-traces#open-a-trace).

Router supervisor:

1. Send "I need help". Expect one question and no handoff. The trace shows a `tool_call` named `__clarify_routing__`.
2. Answer "I was charged twice". Expect a handoff to `Billing_Agent`. The trace shows `handoff_condition_check` with `result: true`.
3. In a new session, send "My app shows error 500". Expect `Technical_Support_Agent` with no question.
4. With the `MULTI_INTENT` block added, start a new session and send "Refund my last invoice and fix error 500". Expect a numbered choice before any handoff.

Entry agent:

1. Start a session. Expect the `route_topic` prompt.
2. Answer "pizza". Expect the prompt again, or a handoff to `General_Service_Agent` if the model reads it as `other`.
3. Answer "billing". Expect a `handoff` event to `Billing_Agent` with `reasonCode: handoff_permanent`. The preceding `handoff_condition_check` shows `source: flow_transition` and `currentStep: ask_topic`.
4. Repeat with `technical_support` and `other`.
5. With the attempt limit added, answer "pizza" three times. Expect a handoff to `General_Service_Agent`, or an earlier handoff if the model reads an answer as `other`.

## Production readiness checklist

- Every route target exists and has a clear owner.
- The router supervisor has `BEHAVIOR: ROLE: router`. Without it, no clarification action exists.
- Every category in a `WHEN` is declared in `INTENTS:`.
- Every `OPTIONS` value in the entry agent has a route.
- One route leads to an agent that handles unsupported requests.
- Tests cover a clear request, a vague request, an invalid answer, and a message with two requests.
- Quoted fallback text has no capital `AND`, `OR`, `NOT`, no comparison symbols, and none of the listed words.
- The trace shows the question before the handoff.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Putting the clarification `GATHER` on a supervisor | The field looks like a question step. | Use a router supervisor or an entry agent with a `FLOW` step. |
| Routing on a supervisor `GATHER` field | The field stays empty unless it sets `infer: true`. While empty, `==` is false, but `!=` is true and the route runs. | Route on `intent.category`, or gather the field in an entry agent. |
| Expecting a router with no `BEHAVIOR` block to use the action | The action needs the `router` role. | Set `BEHAVIOR: ROLE: router`. |
| Leaving an `OPTIONS` value with no route | The list and the routes drift apart. | Compare the two lists on every change. |
| Asking a long form | Extra fields feel safe. | Ask for the one value that decides ownership. |
| Writing `AND`, `OR`, or words such as `contains` in quoted text | The phrase reads like plain language. | Rephrase without them. |
| Writing only a comment after `WHEN:` | A placeholder comment stands in for the condition. | Write a condition. A comment-only `WHEN` fails to compile. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The supervisor never asks a question | The supervisor is not a `router`, or a route always fits. | The `BEHAVIOR` block, `INTENTS:` text, and route wording. |
| The supervisor routes with no question for a vague request | The category descriptions are broad. | Narrow the `INTENTS:` descriptions. |
| The trace says `Handoff to X blocked: WHEN condition not met` | The route reads a field that is not set. | A `route_condition_unresolved` event lists the missing field. Gather it first, or route on `intent.category`. |
| The entry agent asks again after a valid answer | The model could not map the answer to an option. | The `OPTIONS` list and the prompt wording. |
| The session ends after the answer | No route matches the value. | Add a route for every `OPTIONS` value. |
| The specialist asks for what the customer already said | The route passes no field, or the history is limited. | `PASS`, `HISTORY`, and the specialist `GATHER`. |
| A fallback route behaves unpredictably | The quoted text reads as an expression. | Remove capital `AND`, `OR`, `NOT`, symbols, and the listed words. |

## Related HowTos

- How to design a supervisor that routes users to specialist agents
- How to route unclear or unsupported requests to a fallback agent
- How to handle messages that contain multiple user intents
- How to debug routing decisions in traces
