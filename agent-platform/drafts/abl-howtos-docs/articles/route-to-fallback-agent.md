# How to route unclear or unsupported requests to a fallback agent

Use this pattern when the supervisor cannot choose a specialist, or when the customer asks for something outside the supported intents. A fallback agent clarifies the request or explains the limit. It does not absorb every request.

## Concept

Write the clear routes first, such as intent categories or data conditions. Write one quoted plain-language route last for requests that are vague, unsupported, or in conflict.

The fallback agent can end in one of three ways.

| Outcome | Settings | Use when |
| ------- | -------- | -------- |
| Clarify, then route again | `RETURN: true` with `ON_RETURN` set to `resume_intent` | A short question lets a specialist take the request. |
| Explain the limit, then keep routing | `RETURN: true` | The request is out of scope, but the customer may ask something else. |
| End or hand over | `RETURN: false` | The conversation ends, or a person takes it. |

A plain-language `WHEN` is guidance for the model. Quote it. The model chooses the fallback route when the request fits that text. Outside quotes, `//` starts a comment, and a `WHEN` that holds only a comment fails to compile. Use this pattern with a `SUPERVISOR`. A supervisor without a `BEHAVIOR` block can also answer directly instead of choosing any route. Set `BEHAVIOR` with `ROLE: router` when every message must reach a route. A router can also ask the customer one question when no route fits.

## Minimal working example

This supervisor sends billing and technical requests to specialists. It sends everything else to a triage agent. The triage agent asks one question, then returns control. The supervisor then routes the customer's answer.

```abl
SUPERVISOR: Fallback_Routing_Supervisor
GOAL: "Send clear requests to specialists and unclear requests to a fallback agent"

BEHAVIOR:
  ROLE: router

INTENTS:
  billing: "Billing and payment requests."
  technical_support: "Product troubleshooting requests."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    RETURN: false
    SUMMARY: "Customer needs billing help."

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical_support"
    RETURN: false
    SUMMARY: "Customer needs technical support."

  - TO: Fallback_Triage_Agent
    WHEN: "the request is vague, unsupported, conflicting, or missing enough information to choose a specialist"
    RETURN: true
    SUMMARY: "Ask which area the customer needs, then return so routing can resume."
    ON_RETURN:
      ACTION: resume_intent
      RESUME_WITH: latest_child_user_utterance
```

```abl
AGENT: Fallback_Triage_Agent
GOAL: "Find out whether the customer needs billing help or technical support"

GATHER:
  clarified_request:
    TYPE: string
    PROMPT: "Is this about billing or about a technical problem? Tell me a little more."
    REQUIRED: true

COMPLETE:
  - WHEN: clarified_request IS SET
    RESPOND: "Thanks. I am sending you to the right team."
```

These two stand-in specialists let the project compile. Replace them with your real agents.

```abl
AGENT: Billing_Agent
GOAL: "Resolve billing requests"
```

```abl
AGENT: Technical_Support_Agent
GOAL: "Resolve technical support requests"
```

## How it works

1. The two specialist routes use `intent.category`. When neither fits, the model chooses the fallback route.
2. The fallback agent asks its `GATHER` question.
3. When `clarified_request` is set, `COMPLETE` fires and control returns to the supervisor (`RETURN: true`).
4. `ACTION: resume_intent` routes again. `RESUME_WITH: latest_child_user_utterance` uses the customer's answer. Without it, the supervisor replays the first, vague message.

| Case during the second routing | What happens |
| ------------------------------ | ------------ |
| The fallback returns again in the same turn. | No second replay. |
| The fallback returns control with its own message. | The supervisor replays that message. |
| The fallback finished with `COMPLETE`. | It stays offered, so a vague answer can reach it again. |
| The fallback returned without finishing. | The supervisor hides it. |
| A route condition reads a `MEMORY` value and is false. | The supervisor hides that route. A route that reads `intent` stays offered. |

The platform runs no expression routing during the replay. The model chooses.

A `HANDOFF` entry without `HISTORY` gives the specialist the full conversation history. A project default can change this. `ON_RETURN: "resume_intent"` is the short form, and replays the first message.

## Common variations

### Map a returned value to the supervisor

Use `MAP` when a route condition must read what the fallback learned. `MAP` copies a child field to a parent variable. The left side is the child field. The right side is the parent variable.

```abl
SUPERVISOR: Mapped_Fallback_Supervisor
GOAL: "Route by a value the fallback agent returns"

MEMORY:
  SESSION:
    - clarified_area

INTENTS:
  billing: "Billing and payment requests."
  technical_support: "Product troubleshooting requests."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing" OR clarified_area == "billing"
    RETURN: false
    SUMMARY: "Customer needs billing help."

  - TO: Technical_Support_Agent
    WHEN: intent.category == "technical_support" OR clarified_area == "technical_support"
    RETURN: false
    SUMMARY: "Customer needs technical support."

  - TO: Fallback_Triage_Agent
    WHEN: "the request is vague, unsupported, conflicting, or missing enough information to choose a specialist"
    RETURN: true
    SUMMARY: "Ask which area the customer needs, then return so routing can resume."
    ON_RETURN:
      ACTION: resume_intent
      RESUME_WITH: latest_child_user_utterance
      MAP:
        area: clarified_area
```

```abl
AGENT: Fallback_Triage_Agent
GOAL: "Find out whether the customer needs billing help or technical support"

GATHER:
  area:
    TYPE: enum
    OPTIONS: [billing, technical_support]
    PROMPT: "Is this about billing or a technical problem?"
    REQUIRED: true

COMPLETE:
  - WHEN: area IS SET
    RESPOND: "Thanks. I am sending you to the right team."
```

A mapped value does not force a route during the replay. The model chooses, so keep `RESUME_WITH` to give it the customer's answer.

The supervisor declares `clarified_area` in its own `MEMORY`. The mapped value stays in the session. A route that reads it keeps matching while the supervisor owns the conversation, so use it with specialists that keep the conversation (`RETURN: false`). If the child returns an empty value, the parent keeps its existing value.

### Always-available default route

Use `WHEN: true` on the last route when one agent can take every leftover request. Write `true` in lowercase, without quotes. Do not use `always` or `*`.

```abl
HANDOFF:
  - TO: Fallback_Triage_Agent
    WHEN: true
    RETURN: true
    SUMMARY: "Handle any request that no other route fits."
```

How a `true` route behaves depends on the agent and the pipeline.

| Setup | Behavior |
| ----- | -------- |
| `SUPERVISOR`, pipeline off | The model chooses the route. |
| Pipeline classifier on | The route matches every intent. The platform can hide the other routes, or hand off without the model. |
| `AGENT` without a flow | The route runs before the model. It takes every message that no earlier data condition matches. |

On an `AGENT`, or with the classifier on, use the quoted text route instead. The classifier is on when **Enable Pipeline** is set in Runtime Config.

### Explain the limit

For a request you do not support, add a route to an agent that explains the limit and returns. Put it before the triage route.

```abl
HANDOFF:
  - TO: Out_Of_Scope_Agent
    WHEN: "the request is outside billing and support, such as travel or weather"
    RETURN: true
```

```abl
AGENT: Out_Of_Scope_Agent
GOAL: "Explain what this service can help with"

COMPLETE:
  - WHEN: true
    RESPOND: "I can help with billing and technical support only."
```

The customer sees the message, and the next request routes as usual. Do not use `RETURN: false` here. A completed agent then ends the conversation, and the customer gets "This conversation has been completed."

### Hand the customer to a person

Route to an agent that declares `ESCALATE`. Escalation reaches a person only when the project has a human-agent connection and the `ESCALATE` block has a `routing` block with `connection`, `queue`, or `skills`. See the [ESCALATE reference](/agent-platform/abl/reference/multi-agent-and-supervisor#escalate).

## Verification

1. In Studio, save all the agents in one project and fix any compile errors.
2. In the Studio test chat, send a clear billing message. Expect `Billing_Agent`.
3. Send a clear technical message. Expect `Technical_Support_Agent`.
4. Send a vague message, such as "I need help with my account." Expect `Fallback_Triage_Agent` and its question.
5. Answer the question. Expect a `resume_intent` trace event, and then the matching specialist.
6. With the out-of-scope route added, send "Can you book me a flight?", then a billing question. Expect the limit message, then `Billing_Agent`. Without that route, send the same message. Expect the fallback route. With **Enable Pipeline** on in Runtime Config and `LIMITATIONS` on the supervisor, the supervisor can send its own out-of-scope message instead.

Open the session's **Traces** tab and check these events.

- `handoff_condition_check` for each route the model chose. Read `result` and `evaluatedContext`.
- `handoff_completed` for each handoff attempt. Read `outcome` (`success`, `rejected`, `blocked`, `error`, or `timeout`), `cause`, and `durationMs`.
- `resume_intent`. Check `resumeWith`, `resumeMessageSource`, and `resumeMessage` to see which text the supervisor replayed. A `reasonCode` of `resume_intent_depth_limit` means the platform skipped a second replay.
- For the `MAP` variation, a `memory_error` event means the value was not written. Check that the parent variable is declared in `MEMORY`.

## Production readiness checklist

- Every specialist route has an owner and a short `SUMMARY`.
- A failed handoff does not go to the fallback agent. Add `ON_FAILURE: RESPOND "I could not connect you. Please try again."` to each route that needs a reply.
- The fallback route is last, and its text is plain lowercase words.
- A returning fallback has `RESUME_WITH: latest_child_user_utterance`.
- Every `MAP` target is declared in the supervisor's `MEMORY`.
- A non-returning fallback hands over to a person, or ending the conversation is intended.
- A human handoff has a human-agent connection and a `routing` block.
- Review sessions that reached the fallback on a schedule. Add a real route for any request type that keeps landing there.
- Tests cover a clear request, a vague request, an out-of-scope request, and an answer to the triage question.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Replaying the original vague message | `ON_RETURN` is set without `RESUME_WITH`. | Set `RESUME_WITH: latest_child_user_utterance`. |
| Mapping a field the child never sets | The `MAP` key does not match a child field. | Use the exact child field name on the left side of `MAP`. |
| Mapping to an undeclared parent variable | The parent never declares it. | Declare the target in the supervisor's `MEMORY`. |
| Writing `AND` or `OR` in the quoted fallback text | The phrase reads like plain language. | Use lowercase words. The platform evaluates uppercase `AND`, `OR`, and `NOT` as an expression. |
| Letting the fallback hide missing coverage | The fallback always answers, so gaps go unnoticed. | Review fallback traces and add routes for recurring requests. |
| Using `RETURN: false` for an out-of-scope reply | A completed agent ends the conversation. | Use `RETURN: true` to keep routing. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The supervisor answers instead of using the fallback | The supervisor has no `BEHAVIOR` block, so it can answer directly. | Set `ROLE: router`, or make the fallback text match the request more closely, for example add "or asks about their account in general". |
| After the triage question, the customer reaches the wrong specialist | The supervisor replayed the original vague message. | `resumeMessageSource` in the `resume_intent` event. Set `RESUME_WITH`. |
| The customer reaches the triage agent twice in a row | The fallback finished with `COMPLETE`, so the replay offers it again and the model chose it. | The reply to the triage question. Add a route for that answer, or tighten the fallback `WHEN`. |
| The parent variable never changes | The `MAP` key does not match, or the child returned an empty value. | The child field name, and `memory_error` events. |
| Routing does not resume after the return | The route has `RETURN: false`, or `ON_RETURN` has no `ACTION: resume_intent`. | The route settings and the `resume_intent` event. |
| A specialist route falls through to the fallback | The intent category is not set, or the condition is false. | `handoff_condition_check` and `evaluatedContext`. |
| `handoff_completed` shows `rejected`, `blocked`, `error`, or `timeout` | The handoff did not complete. | `cause` in that event. Add `ON_FAILURE` to the route. |
| Warning `UNDECLARED_INTENT_CATEGORY` | A `WHEN` uses a category that `INTENTS:` does not list. | The spelling in `WHEN` and the `INTENTS:` list. |
| The specialist has more or less history than expected | `HISTORY` is omitted, so the default (`full`) applies. | Set an explicit `HISTORY` value. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](design-supervisor-routing-agent.md)
- [How to route users by detected intent](route-by-user-intent.md)
- [How to clarify before routing to a specialist agent](clarify-before-routing.md)
- [How to handle messages that contain multiple user intents](handle-multiple-intents.md)
- [How to debug routing decisions in traces](debug-routing-traces.md)
