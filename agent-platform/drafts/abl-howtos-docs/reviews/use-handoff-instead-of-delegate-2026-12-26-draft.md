# When to use HANDOFF instead of DELEGATE

Use this pattern when a request needs another agent and you must choose between `HANDOFF` and `DELEGATE`. Choose `HANDOFF` when the other agent must talk to the customer.

## Concept

Both constructs call another agent. They differ in who speaks to the customer and who owns the next turn.

A `HANDOFF` moves the conversation. By default, the target agent talks to the customer, asks questions, and answers. With `EXPERIENCE_MODE: silent_delegate`, the platform hides the target output.

| Question | `HANDOFF` | `DELEGATE` |
| -------- | --------- | ---------- |
| Who speaks to the customer? | The target agent, by default. | The calling agent only. The platform hides the target output. |
| Who owns the next turn? | The target, or the caller after a returnable handoff ends. | The caller, always. |
| Can the target ask the customer a question? | Yes. | No. The compiler or the runtime rejects it. |
| What does the target receive? | `PASS` fields, `SUMMARY`, history, and some caller session values. History defaults to `full`. | The `INPUT` fields and some caller session values. No history. |
| What comes back? | With `RETURN: true`, the fields in `ON_RETURN` `MAP`. | The fields in `RETURNS`. |
| Which agents can declare it? | Any agent or supervisor. | An agent or supervisor with `role: orchestrator`, or with no explicit role. |
| Which trace events show it? | `handoff`, `handoff_completed`. | `delegate_start`, `delegate_complete`. |

Choose `HANDOFF` when one of these is true:

- The target must ask the customer for information.
- The target must own the rest of the conversation.
- The target needs the conversation history.
- The calling agent is a router. A router cannot declare `DELEGATE`.
- A different team owns the outcome and its policies.

Choose `DELEGATE` when the caller keeps the conversation and needs only a result. See [When to use DELEGATE instead of HANDOFF](/agent-platform/abl/how-to/use-delegate-instead-of-handoff).

A `HANDOFF` has two modes. `RETURN: false` is permanent and is the default. `RETURN: true` makes the target a child that returns control. See [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff) and [Transfer control permanently to another agent](/agent-platform/abl/how-to/terminal-agent-handoff).

This article covers only the choice between the two constructs, for local agents. It leaves out options that tune a handoff: hidden handoffs (`silent_delegate`), `HAND_BACK`, flow-step `HANDOFF` actions, natural-language `WHEN`, other `ON_RETURN` options, the `last_N` shorthand, remote agents, timeouts, and `ON_FAILURE`.

## Minimal working example

A router sends billing and account requests to specialists. Each specialist asks the customer questions, so each route is a `HANDOFF`.

The specialists are short stand-ins in the same project. Replace them with your real agents.

`agents/support-hub.agent.abl`

```abl
SUPERVISOR: Support_Hub
GOAL: "Send each request to the specialist who owns it"

BEHAVIOR:
  role: router

INTENTS:
  billing: "Charges, invoices, refunds, or payment methods."
  account: "Profile, address, or password changes."

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing"
    SUMMARY: "Billing agent now owns the conversation."
    RETURN: false

  - TO: Account_Agent
    WHEN: intent.category == "account"
    SUMMARY: "Account agent now owns the conversation."
    RETURN: false
```

`agents/billing-agent.agent.abl`

```abl
AGENT: Billing_Agent
GOAL: "Resolve billing requests"

GATHER:
  invoice_id:
    PROMPT: "Which invoice is this about?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: invoice_id IS SET
    RESPOND: "I have noted invoice {{invoice_id}}."
```

`agents/account-agent.agent.abl`

```abl
AGENT: Account_Agent
GOAL: "Resolve profile, address, and password requests"

GATHER:
  change_request:
    PROMPT: "What do you want to change on your account?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: change_request IS SET
    RESPOND: "I have logged your request: {{change_request}}."
```

## How it works

1. The router classifies the customer message into an intent category.
2. The route whose `WHEN` matches takes the turn.
3. `RETURN: false` ends the router thread. The specialist becomes the active agent.
4. The specialist asks its own questions. The router does not see later messages.
5. The specialist keeps the conversation until it completes, escalates, or hands off.

A router must declare at least one `HANDOFF`. The compiler reports `AGENT_ROUTER_REQUIRES_HANDOFF` otherwise.

A permanent specialist can hand back to the supervisor that started it. Only the direct parent qualifies. See [Switch the active agent during a conversation](/agent-platform/abl/how-to/switch-active-agent).

## Common variations

### Return after a customer-facing sub-task

Use `RETURN: true` when a child must talk to the customer for one bounded job and the caller must then continue. The child collects the date of birth. The parent then confirms the request.

`agents/refill-request-agent.agent.abl`

```abl
AGENT: Refill_Request_Agent
GOAL: "Record a prescription refill request after the customer date of birth is collected"

MEMORY:
  session:
    - date_of_birth
      TYPE: string
      DESCRIPTION: "Date of birth collected by Identity_Agent."

HANDOFF:
  - TO: Identity_Agent
    WHEN: date_of_birth IS NOT SET
    SUMMARY: "Collect the date of birth before the refill request."
    RETURN: true
    ON_RETURN:
      action: continue
      MAP:
        date_of_birth: date_of_birth

COMPLETE:
  - WHEN: date_of_birth IS SET
    RESPOND: "Thanks. Your refill request is recorded."
```

`agents/identity-agent.agent.abl`

```abl
AGENT: Identity_Agent
GOAL: "Collect the customer date of birth and hand control back"

GATHER:
  date_of_birth:
    PROMPT: "What is your date of birth?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: date_of_birth IS SET
    RESPOND: "Thanks. I have your date of birth."
```

A `DELEGATE` cannot replace this route. The child asks the customer a question. See [Troubleshooting](#troubleshooting).

### Control what the target sees

Some caller session values reach the target without `PASS`. Do not treat `PASS` as a privacy boundary.

`PASS` sends named fields. `SUMMARY` states why the handoff happens. `HISTORY` sets how much conversation the target receives.

| `HISTORY` value | What the target receives |
| --------------- | ------------------------ |
| `full` | The whole conversation. This is the default. A project default can change it. |
| `auto` | The summary when present, otherwise the last messages. |
| `summary_only` | The summary text only. |
| `none` | No history. |
| `mode: last_n` with `count` | The last N messages. |

The supervisor routes on intent only. Each specialist collects `policy_number`. The auto claim route sends the summary only. The home claim route sends the last six messages.

`agents/claims-hub.agent.abl`

```abl
SUPERVISOR: Claims_Hub
GOAL: "Send each claim request to the owner and control what the owner sees"

BEHAVIOR:
  role: router

INTENTS:
  auto_claim: "Vehicle damage, theft, or collision claims."
  home_claim: "Property damage or loss claims."

HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: intent.category == "auto_claim"
    SUMMARY: "Customer reports an auto claim."
    HISTORY: summary_only
    RETURN: false

  - TO: Home_Claims_Agent
    WHEN: intent.category == "home_claim"
    SUMMARY: "Customer reports a home claim."
    HISTORY:
      mode: last_n
      count: 6
    RETURN: false
```

`agents/auto-claims-agent.agent.abl`

```abl
AGENT: Auto_Claims_Agent
GOAL: "Open an auto claim"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  incident_date:
    PROMPT: "When did the incident happen?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: incident_date IS SET
    RESPOND: "I opened an auto claim on policy {{policy_number}} for {{incident_date}}."
```

`agents/home-claims-agent.agent.abl`

```abl
AGENT: Home_Claims_Agent
GOAL: "Open a home claim"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  loss_date:
    PROMPT: "When did the loss happen?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: loss_date IS SET
    RESPOND: "I opened a home claim on policy {{policy_number}} for {{loss_date}}."
```

Do not make a router's route `WHEN` depend on a field that the router `GATHER` collects. On a turn that offers routes, the runtime can skip that `GATHER`, and the route stays blocked. Collect the field in the specialist.

### Combine a hidden check with a handoff

An orchestrator can delegate a hidden check, then hand off on the result. See [When to use DELEGATE instead of HANDOFF](/agent-platform/abl/how-to/use-delegate-instead-of-handoff) for the full example.

## Verification

1. Send "I have a question about my invoice" to the router. Expect a `handoff` event to `Billing_Agent` with `returnExpected: false`.
2. Expect `Billing_Agent` to ask for the invoice. The customer talks to the specialist, not the router.
3. Send a second message. Expect the specialist to answer. The router does not run.
4. Check the `handoff_completed` event. Expect `outcome: success` and a `durationMs` value.
5. For `RETURN: true`, start the refill example. Expect `Identity_Agent` to ask for the date of birth. Then expect a `handoff_return_handler` event with `mappedFields` that lists `date_of_birth`.
6. For the claims example, ask for a car claim. Expect a `handoff` to `Auto_Claims_Agent`, not `Home_Claims_Agent`. Then give the policy number. Expect `Auto_Claims_Agent` to ask for the incident date.
7. Expect no `delegate_start` event in any of these runs.

## Production readiness checklist

- Every `TO` target exists in the project.
- Each route sets `RETURN` on purpose.
- Each `PASS` list holds only fields the target needs. The target declares each one.
- Unmatched requests have a planned outcome. By default a router asks a clarifying question and does not answer directly. Add a catch-all route when a specialist must take them.
- Each `RETURN` value is exactly `true` or `false`, in lowercase, with no trailing comment. Any other value means `false`, and the compiler does not warn.
- Each `PASS` name is spelled correctly. The compiler does not check `PASS` names.
- Each specialist has a way to finish or escalate. See [Escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).
- Tests cover a matching request, an unmatched request, and a customer who stops answering the specialist.
- Trace checks confirm `outcome: success` on `handoff_completed` events.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Using `DELEGATE` for a child that asks the customer a question | A delegate looks like a temporary call. | Use `HANDOFF` with `RETURN: true`. |
| Using `RETURN: true` for a specialist that owns the conversation | The gate pattern is copied. | Use `RETURN: false`. |
| Declaring `DELEGATE` on a router | Routers and orchestrators look alike. | Hand off from a router. Set `role: orchestrator` to delegate. |
| Passing a field the target never declares | One `PASS` list is reused. | Declare each passed field in the target `GATHER` or `MEMORY`. |
| Writing `HISTORY` in uppercase inside a `CONTEXT:` block on a `HANDOFF` entry | Entry keys are uppercase. | Write keys inside `CONTEXT` in lowercase. |
| Writing `RETURN: True` or `RETURN: yes` | The value looks boolean. | Write `true` in lowercase. Otherwise the handoff is permanent. `EXPECT_RETURN` is an accepted alias. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The compile fails with `DELEGATE_CHILD_GATHER_INPUT_UNMAPPED` | A `DELEGATE` child has a required `GATHER` field and no `INPUT` for it. | Map the field in `INPUT`, or change the route to `HANDOFF` with `RETURN: true`. |
| The compile fails with `DELEGATE_CHILD_HANDOFF_UNSUPPORTED` | A `DELEGATE` child declares a permanent `HANDOFF`. | Move the permanent transfer to the caller. |
| The compile fails with `AGENT_RETURNED_WORK_REQUIRES_ORCHESTRATOR` | An agent with a non-orchestrator role declares `DELEGATE`. | Set `role: orchestrator` or use `HANDOFF`. |
| The specialist asks for what the customer already said | The route passes no field, or the history is limited. | `PASS`, `HISTORY`, and the specialist `GATHER`. |
| The conversation never leaves the child | The child never completes, or `MAP` writes the wrong variable. | The child `COMPLETE` condition and the `handoff_return_handler` event. |
| A route on a router stays blocked | Its `WHEN` reads a field that the router `GATHER` collects. | `handoff_completed` with `outcome: blocked`. Collect the field in the specialist. |
| No route runs | No `WHEN` matches. | The intent category and the handoff decision events. A `handoff_condition_check` event appears only when a route was evaluated. |

## Related HowTos

- [Switch the active agent during a conversation](/agent-platform/abl/how-to/switch-active-agent)
- [When to use DELEGATE instead of HANDOFF](/agent-platform/abl/how-to/use-delegate-instead-of-handoff)
- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [Transfer control permanently to another agent](/agent-platform/abl/how-to/terminal-agent-handoff)
- [Escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [Route by user intent](/agent-platform/abl/how-to/route-by-user-intent)
- [Design a supervisor routing agent](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Choose one agent or specialists](/agent-platform/abl/how-to/choose-single-agent-or-specialists)
- [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces)
