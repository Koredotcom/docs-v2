# How to transfer control permanently to another agent

Use this pattern when a specialist must own the rest of the conversation and the calling agent has no more work to do.

## Concept

A permanent handoff sets `RETURN: false` on a `HANDOFF` route. `RETURN: false` is the default. A route with no `RETURN` line is permanent. `EXPECT_RETURN: false` is the same setting.

When the route fires, ownership moves in four steps.

1. The calling agent thread ends.
2. The target becomes the active agent.
3. The target answers this turn and every later turn.
4. No value returns to the caller, and `ON_RETURN` never runs.

The calling agent does not see later messages. The target keeps the conversation until it completes, escalates, or hands off again. Give the target its own `HANDOFF` entries when it must switch again.

| Question | Permanent (`RETURN: false`) | Returnable (`RETURN: true`) |
| -------- | --------------------------- | --------------------------- |
| Who owns the next turns? | The target, for good. | The child, until it returns. |
| What happens to the caller? | Its thread ends. | It waits. |
| Do values come back? | No. | Yes, through `ON_RETURN` `MAP`. |

See [Switch the active agent](/agent-platform/abl/how-to/switch-active-agent) for how `HANDOFF` changes the active agent. See [Returnable handoff](/agent-platform/abl/how-to/returnable-agent-handoff) when the caller must continue. See [Use handoff instead of delegate](/agent-platform/abl/how-to/use-handoff-instead-of-delegate) to choose between `HANDOFF` and `DELEGATE`.

### Route settings

| Setting | Default | Effect |
| ------- | ------- | ------ |
| `TO` | None | The target agent. It is an agent in the project, or an [external agent](/agent-platform/abl/how-to/build-external-agent-collaboration). |
| `WHEN` | None | The condition that selects the route. Use a deterministic expression or quoted natural language. |
| `ENABLED_WHEN` | Always on | Switches the route on or off for the session. |
| `PRIORITY` | None | Lower values run first when the runtime picks the route. It does not override the route the model picks. |
| `PASS` | Nothing | Parent variables the target receives. |
| `SUMMARY` | Empty | The reason for the handoff. The target sees it. |
| `HISTORY` | `full` | How much conversation the target receives. |
| `ON_FAILURE` | `continue` | What happens when the handoff fails before the target accepts. |
| `RETURN` | `false` | Whether control comes back. |

`HISTORY` accepts `full`, `auto`, `none`, `summary_only`, and a `last_n` block. `auto` uses `summary_only` when `SUMMARY` has text. Otherwise it passes the last five messages. A project default can change the `full` default.

`ON_FAILURE` accepts `continue`, `ESCALATE`, and `RESPOND "message"`. It runs when the runtime cannot start the handoff. It does not run when the target later fails on its own.

### Hand-back to the supervisor

A permanent specialist can send the conversation back. Add a `HANDOFF` to the supervisor in the specialist. The usual `WHEN` and `ENABLED_WHEN` rules apply.

| When the specialist hands off | Targets it can reach |
| ----------------------------- | -------------------- |
| On a later turn | Any agent in its `HANDOFF` section, including the supervisor. |
| In the same turn that it received the conversation | Of the agents that already ran in this turn, only the one that handed off to it. |

A refused attempt shows `handoff_completed` with `outcome: rejected` and `code: cycle` or `recursion`. For example, a `FLOW` specialist that reaches `COMPLETE` in its first turn cannot hand back in that turn.

### Handoff to a human agent

A `HANDOFF` target is always an agent. It is never a person. To reach a human, use one of these paths.

| Path | Use when |
| ---- | -------- |
| Hand off permanently to an agent that has an `ESCALATE` section | A route such as "customer asks for a person" owns the transfer. |
| Add `ESCALATE` to the permanent specialist | The specialist decides when to transfer. |

`ON_FAILURE: ESCALATE` does not reach a person. It marks the session escalated, with no transfer and no task. Use `RESPOND` on the route to a person, so the customer can ask again.

See [Escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human) for triggers and routing. See [Package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context) for what the human agent receives.

## Minimal working example

The supervisor sends disputes to `Disputes_Agent` and requests for a person to `Live_Agent`. Both routes are permanent. `Disputes_Agent` can hand back to the supervisor.

Create each of the three definitions as its own agent in the same project.

`customer_id` is a project-local assumption. Your channel or an earlier gate sets it before the handoff. `Live_Agent` is a short stand-in. Its `WHEN: true` trigger escalates as soon as the handoff arrives. `context_for_human` lists the session variables for the human agent. To reach a live person, add `routing` with a `connection`, or set a project default connection.

```abl
SUPERVISOR: Card_Supervisor
GOAL: "Send each card request to the specialist who owns it"

INTENTS:
  dispute: "The customer disputes a card charge."
  human_request: "The customer asks for a person."

HANDOFF:
  - TO: Disputes_Agent
    WHEN: intent.category == "dispute"
    ENABLED_WHEN: _metadata.disputes_paused != true
    CONTEXT:
      pass: [customer_id]
      summary: "The customer disputes a card charge."
      history: full
    RETURN: false
    ON_FAILURE: RESPOND "Dispute handling is not available right now."
    PRIORITY: 2

  - TO: Live_Agent
    WHEN: intent.category == "human_request"
    PASS: [customer_id]
    SUMMARY: "The customer asks for a person."
    HISTORY: summary_only
    RETURN: false
    ON_FAILURE: RESPOND "I could not reach a person right now. Please ask again in a moment."
    PRIORITY: 1

AGENT: Disputes_Agent
GOAL: "Collect the disputed charge details and resolve the dispute"

GATHER:
  charge_id:
    PROMPT: "Which charge do you dispute? Give the charge ID."
    TYPE: string
    REQUIRED: true

HANDOFF:
  - TO: Card_Supervisor
    WHEN: "the request is not about a card dispute"
    SUMMARY: "Customer needs a different specialist."
    RETURN: false

COMPLETE:
  - WHEN: charge_id IS SET
    RESPOND: "I have logged the dispute for charge {{charge_id}}."

AGENT: Live_Agent
GOAL: "Transfer the customer to a human agent with the conversation context"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Customer asks for a person"
      PRIORITY: medium
  context_for_human:
    - customer_id
```

## How it works

1. The customer reports a charge problem. The supervisor classifies the intent as `dispute`.
2. `ENABLED_WHEN` is true unless the caller sets `_metadata.disputes_paused` to true. The route is on.
3. The route fires. The supervisor thread ends. `Disputes_Agent` receives `customer_id`, the summary, and the full history.
4. `Disputes_Agent` asks for the charge ID. Later messages go to it and not to the supervisor.
5. The `COMPLETE` condition is true when `charge_id` is set. The agent confirms the dispute, and the conversation ends.
6. If the customer asks about something else, the model can use the route back to `Card_Supervisor`. The quoted `WHEN` is guidance. The model decides.

The `WHEN` and `ENABLED_WHEN` rules apply to a permanent route like any other route. `ENABLED_WHEN` decides whether the route exists. `WHEN` decides which available route a turn takes.

An `intent.category` condition does not stop the model from choosing a route. When the model states no category, the runtime takes it from the condition. A different stated category blocks the route.

A `//` outside quotes in a `WHEN` starts a comment. Use `IS SET` and `IS NOT SET` for empty variables. The check `!= ""` is true when the value is missing.

A route written without `WHEN` compiles without a warning. Write a `WHEN` on every route so the selection stays predictable.

## Common variations

### Write the context as shorthand

`PASS`, `SUMMARY`, and `HISTORY` can sit directly on the route, as the `Live_Agent` route shows. The `CONTEXT:` block groups the same values. Keys inside `CONTEXT:` must be lowercase. Uppercase keys inside `CONTEXT:` are ignored.

Write a `last_n` history as an indented block.

```abl
HANDOFF:
  - TO: Disputes_Agent
    WHEN: intent.category == "dispute"
    PASS: [customer_id]
    SUMMARY: "The customer disputes a card charge."
    HISTORY:
      mode: last_n
      count: 6
    RETURN: false
```

A one-line `{ mode: last_n, count: 6 }` and a misspelled value such as `recent` are ignored. The history falls back to the project default, or `full`.

### Turn a route off for some sessions

`ENABLED_WHEN` reads only data known before the turn, such as `_metadata.*`. It cannot read `intent`. A condition that reads a missing value turns the route off, unless it uses `!= true` or `== null`. A check such as `!= false` or `_metadata.flag IS NOT SET` turns the route off when the value is missing.

When the route is off, the model does not see it. If the model still calls it, the route is refused and its `ON_FAILURE` does not run. When your ABL starts the handoff, such as from `ON_START`, `ON_FAILURE` does run.

Do not use `ENABLED_WHEN` as a security boundary. The caller supplies `_metadata`.

### Hand back from the specialist

The `Disputes_Agent` entry in the minimal example is the hand-back. It targets the supervisor. Add `ENABLED_WHEN` to that route to switch it off for some sessions. If every route in the specialist has `ENABLED_WHEN`, the compiler warns `ENABLED_WHEN_ALL_DISABLED_RISK`. The specialist then answers directly when all conditions are false.

## Verification

1. Validate the project. Every local `TO` target must exist.
2. Start a new session and send "I want to dispute a charge". Expect a `handoff` event to `Disputes_Agent` with `returnExpected: false` and `reasonCode: handoff_permanent`.
3. Expect a `handoff_completed` event with `outcome: success` and `durationMs`.
4. Send another message without a charge ID. Expect `Disputes_Agent` to answer. The supervisor does not run.
5. Send "I want to talk to a person" in a new session. Expect a handoff to `Live_Agent`, then an `escalation` event.
6. In the session from step 2, send an unrelated request. Expect a handoff to `Card_Supervisor` with `returnExpected: false`.
7. Start a session with `"sessionMetadata": {"disputes_paused": true}` in the chat API request. Expect the supervisor not to offer the route. If the model still calls it, expect `outcome: blocked`.

| `outcome` | Meaning |
| --------- | ------- |
| `success` | The target accepted and ran. |
| `rejected` | The runtime refused the route, for example a cycle. |
| `blocked` | A `WHEN` was false, `ENABLED_WHEN` switched the target off, or authentication was required. |
| `error` | Setup or dispatch failed, or an error was thrown. |
| `timeout` | The runtime stopped waiting for the target. |

The event also has `cause` and `code` on a failure, and `siblingIntentMs` when a queued sibling request ran inside the attempt.

## Production readiness checklist

- Every `TO` target exists. Replace the stand-in agents with real agents.
- The target has its own exit: a `COMPLETE` condition, an `ESCALATE` section, or a `HANDOFF`. A permanent target without an exit keeps the conversation.
- Variables in `PASS` have a source. `customer_id` here comes from your channel or an earlier gate.
- Each route sets `ON_FAILURE` on purpose.
- A human path exists, and the human agent receives the context it needs.
- Tests cover each route, a route that is switched off, a hand-back, and a message that matches no route.
- Trace checks cover `handoff` and `handoff_completed`.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting the supervisor to see later messages | The thread looks shared. | After `RETURN: false`, only the target answers. |
| Relying on the default `RETURN: false` for a gate | `RETURN: true` is missing. | Write `RETURN: true` for gates. See [Returnable handoff](/agent-platform/abl/how-to/returnable-agent-handoff). |
| Writing `RETURN: True` or `RETURN: "true"` | Only lowercase `true` reads as true. | Write `RETURN: true`. |
| Adding `ON_RETURN` to a permanent route | The returnable pattern is copied. | Remove it. The compiler warns `HANDOFF_ON_RETURN_WITHOUT_RETURN`. |
| Handing off to an earlier agent in the same turn | The runtime blocks loops within a turn. | Hand back to the direct caller, or switch on a later turn. |
| Treating `ENABLED_WHEN` as access control | The caller supplies `_metadata`. | Enforce access in tools and data. |
| Gating with `!= ""` | It reads like an empty check. | Use `IS NOT SET`. |
| Handing off to a person by name | `TO` accepts agents only. | Hand off to an agent with `ESCALATE`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The route never fires | The `WHEN` is false, or the route is off. | `handoff_condition_check` and the `ENABLED_WHEN` condition. |
| The wrong specialist answers | Two routes match, and the model picks one. | Make the `WHEN` conditions and agent goals distinct. |
| `handoff_completed` shows `blocked` | The `WHEN` is false, `ENABLED_WHEN` switched the target off, or authentication is required. | The trace `cause` and `code`, and the auth profile. |
| `handoff_completed` shows `rejected` | The target already ran in this turn. | `code`, and the order of handoffs in the turn. |
| The specialist cannot hand back | The specialist has no `HANDOFF` to the supervisor. | The specialist `HANDOFF` section. |
| The conversation never ends | The target has no exit. | `COMPLETE`, `ESCALATE`, and `HANDOFF` in the target. |
| The target asks for what the customer already said | The route passes no field, or the history is limited. | `PASS`, `HISTORY`, and the target `GATHER`. |
| The human agent gets no context | `context_for_human` is missing, or names a variable the session does not have. | The `ESCALATE` section and `PASS`. Look for `escalation_context_missing`. |

## Related HowTos

- [Switch the active agent during a conversation](/agent-platform/abl/how-to/switch-active-agent)
- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [Use handoff instead of delegate](/agent-platform/abl/how-to/use-handoff-instead-of-delegate)
- [Escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [End a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete)
- [Design a supervisor routing agent](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces)
