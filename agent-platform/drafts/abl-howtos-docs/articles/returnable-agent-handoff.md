# How to transfer control to another agent and return later

Use this pattern when a specialist must do one bounded job, such as collecting a value, and the calling agent must then continue.

## Concept

A returnable handoff sets `RETURN: true` on a `HANDOFF` route. The target agent becomes the child. The calling agent becomes the parent and waits. The child talks to the customer until it returns control.

`RETURN: false` is the default. A route with no `RETURN` line is permanent. Write `RETURN: true` in lowercase. Values such as `True` or `"true"` read as false. `EXPECT_RETURN` is an alias for `RETURN`.

| Question | Returnable (`RETURN: true`) | Permanent (`RETURN: false`) |
| -------- | --------------------------- | --------------------------- |
| Who owns the next turns? | The child, until it returns. | The target, for good. |
| What happens to the caller? | It waits. | Its thread ends. |
| Do values come back? | Yes. `ON_RETURN` `MAP` selects them. | No. |

Use a returnable handoff for a gate or a short job. See [Switch the active agent](/agent-platform/abl/how-to/switch-active-agent) for how `HANDOFF` changes the active agent. See [Permanent handoff](/agent-platform/abl/how-to/terminal-agent-handoff) when the target keeps the conversation. See [Use handoff instead of delegate](/agent-platform/abl/how-to/use-handoff-instead-of-delegate) to choose between `HANDOFF` and `DELEGATE`.

This article covers agents in the same project. It does not cover remote agents or route timeouts.

### How the child returns

The child returns in one of four ways.

| Return path | When it applies |
| ----------- | --------------- |
| The child completes | A `COMPLETE` condition is true. Control goes back to the parent. |
| The child uses the built-in return action | A reasoning child decides the customer asks for something outside its scope. The action forwards the customer message to the parent. |
| The child hands off to the waiting parent | The child has its own `HANDOFF` to the parent. The parent resumes. |
| The child replies once | A reasoning child has no `COMPLETE` condition and no `GATHER` field. It returns after its first reply, even if that reply asks a question. |

A child with `GATHER` but no `COMPLETE` keeps the conversation. For a child with neither, `HAND_BACK: when_finished` on the route asks the runtime to keep it while its reply waits for the customer. If the runtime cannot judge the reply, the child returns.

### What the parent does after the return

`ON_RETURN` sets the parent behavior. It has these keys.

| Key | Meaning |
| --- | ------- |
| `action: continue` | The parent runs again at once without a replay. It checks its `WHEN` routes. |
| `action: resume_intent` | The parent replays one message. The model chooses the route. The runtime skips `WHEN` checks. |
| `resume_with` | The message to replay. Default is `original_handoff_utterance`, or the message the child forwards when it uses the return action. Other values are `latest_child_user_utterance`, `latest_session_user_utterance`, and `forwarded_return_message`. |
| `MAP` | Copies child fields into parent variables. Write `child_field: parent_variable`. |
| `SET` | Sets parent variables after `MAP` runs. It also runs when the child hands back without finishing. |
| `CALL` | Runs a parent tool on return, after `MAP` and `SET`. List its inputs under `WITH`. |
| `child_history: full` | Copies the customer's messages to the child into the parent history. |
| `handler` | Names an entry in `RETURN_HANDLERS`. |

Rules for returned values:

- With `MAP`, only mapped fields come back.
- Without `MAP`, gathered values reach the parent under the child's field names.
- A child field with no value is skipped.
- Never `MAP` to a reserved name, such as `session_id`. If the child completes, other `MAP` lines still copy, but `SET` does not run. If the child hands back early, nothing applies. A reserved `SET` target fails to compile.

Without `ON_RETURN`, a forwarded customer message is replayed. Otherwise the parent routes on the next customer message. See [Resume after a child or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent).

## Minimal working example

The supervisor sends every request to `Income_Capture_Agent` until `annual_income` is set. The child gathers the value and completes. `MAP` copies the value to the supervisor. The supervisor then hands off for good.

`annual_income` has one source: the `GATHER` field in the child. `Offer_Agent` is a short stand-in for your real specialist.

```abl
SUPERVISOR: Loan_Supervisor
GOAL: "Collect the applicant's income before any loan offer discussion"

MEMORY:
  session:
    - annual_income
      TYPE: number
      DESCRIPTION: "Annual income in whole currency units, collected by the income agent."

HANDOFF:
  - TO: Income_Capture_Agent
    WHEN: annual_income IS NOT SET
    SUMMARY: "Collect the applicant's annual income, then return."
    HISTORY: summary_only
    RETURN: true
    ON_RETURN:
      action: resume_intent
      MAP:
        annual_income: annual_income
    ON_FAILURE: RESPOND "I cannot collect your income details right now. Please try again later."

  - TO: Offer_Agent
    WHEN: annual_income IS SET
    PASS: [annual_income]
    SUMMARY: "The offer agent now owns the conversation."
    RETURN: false

AGENT: Income_Capture_Agent
GOAL: "Collect the annual income and return it to the supervisor"

GATHER:
  annual_income:
    PROMPT: "What is your annual income?"
    TYPE: number
    REQUIRED: true

COMPLETE:
  - WHEN: annual_income IS SET
    RESPOND: "Thanks. I have your income."

AGENT: Offer_Agent
GOAL: "Explain loan offers based on the applicant's annual income"
```

## How it works

1. `annual_income IS NOT SET` is true. The runtime checks this condition before the model runs. The supervisor hands off to the child.
2. The supervisor waits. The child asks for the income and the customer answers.
3. `COMPLETE` fires. The child returns. `MAP` copies `annual_income` to the supervisor.
4. `resume_intent` replays the original customer message. The model chooses a route, because the runtime skips `WHEN` checks on a replay. The depth limit is one level.
5. The model can route to `Offer_Agent` on the replay. If it does not, the second route fires on the next customer message, because `annual_income IS SET` is true. That route is permanent.

To start `Offer_Agent` in the same turn without relying on the model, use [`action: continue`](#continue-without-a-replay).

`ON_FAILURE` runs when the handoff fails before the child accepts it. The options are `continue`, `ESCALATE`, and `RESPOND "message"`. The default is `continue`, and the customer can see a generic error reply. `ESCALATE` reaches no person: it marks the session escalated, with no task and no transfer. It does not run when the child later fails on its own.

`HISTORY` sets how much conversation the child receives. The default is `full`, unless the project sets another default. Other values are `auto`, `none`, `summary_only`, `last_n` written as `last_4`, and a `last_n` block. `auto` uses `summary_only` when `SUMMARY` has text. Otherwise it passes the last five messages.

`PASS` lists the parent variables the child receives. `SUMMARY` states the reason for the handoff.

Use `IS SET` and `IS NOT SET` for empty variables. The check `!= ""` is true when the value is missing. A `//` in a `WHEN` outside quotes starts a comment.

## Common variations

### Continue without a replay

Use `action: continue` when the parent must not replay the customer message. The parent checks its `WHEN` routes at once, so `Offer_Agent` starts in the same turn. If no route matches after the child completes, the customer can get only the child's reply. `SET` adds a parent assignment after `MAP`. `income_note` is a parent `MEMORY` variable. Replace the first `HANDOFF` entry with this entry.

```abl
HANDOFF:
  - TO: Income_Capture_Agent
    WHEN: annual_income IS NOT SET
    SUMMARY: "Collect the applicant income, then return."
    EXPECT_RETURN: true
    ON_RETURN:
      action: continue
      MAP:
        annual_income: annual_income
      SET:
        income_note: "Income collected by the income agent."
```

Declare `income_note` in the supervisor `MEMORY`. Without the `SET` line, the compiler reports `W801` for `income_note`.

### Choose the replay message and use the `CONTEXT` block

`CONTEXT` groups `pass`, `summary`, and `history`. Keys inside `CONTEXT` must be lowercase. Uppercase keys inside `CONTEXT` are ignored. Write a `last_n` history as an indented block. A one-line `{ mode: last_n }` is ignored and falls back to `full`.

```abl
HANDOFF:
  - TO: Income_Capture_Agent
    WHEN: annual_income IS NOT SET
    CONTEXT:
      pass: []
      summary: "Collect the applicant income, then return."
      history:
        mode: last_n
        count: 4
    RETURN: true
    ON_RETURN:
      action: resume_intent
      RESUME_WITH: latest_child_user_utterance
      MAP: {annual_income: annual_income}
```

### Name a return handler

A handler reuses return behavior across routes. A handler cannot combine `RESPOND` with `RESUME_INTENT`. The compiler reports `HANDOFF_ON_RETURN_ACTION_AND_HANDLER`. Add `MAP` on the route to select the values that return.

```abl
HANDOFF:
  - TO: Income_Capture_Agent
    WHEN: annual_income IS NOT SET
    SUMMARY: "Collect the applicant income, then return."
    RETURN: true
    ON_RETURN:
      handler: income_done
      MAP:
        annual_income: annual_income

RETURN_HANDLERS:
  income_done:
    RESUME_INTENT: true
```

### Let the child hand back to the waiting parent

A child that cannot serve a request hands off to its waiting parent. Add a `HANDOFF` to the parent in the child. Add it to `Income_Capture_Agent` in the minimal example.

The parent then checks its `WHEN` routes. In the minimal example, `annual_income` is still unset, so the gate sends the customer back to the child. If the parent must answer first, rely on the built-in return action instead.

```abl
HANDOFF:
  - TO: Loan_Supervisor
    WHEN: "the customer asks about something other than income"
    SUMMARY: "Customer needs a different specialist."
    RETURN: false
```

A route to an agent that is already active is a cycle. The runtime refuses it with the code `recursion`. A route to a waiting parent is allowed.

### Let the supervisor answer another topic mid-collection

By default, the child gets each reply. To let the supervisor check the topic first, turn on the pipeline check.

Before you start, turn on the project pipeline. In Studio, open **Runtime Configuration**, then **Reasoning Pipeline**, and turn on **Enable Pipeline**. Studio marks this feature as experimental.

Make three changes to the minimal example.

1. Add these blocks to `Loan_Supervisor`.

   ```abl
   INTENTS:
     - loan_offer
     - branch_hours

   EXECUTION:
     pipeline:
       parentReturn:
         minConfidence: 0.8
         ignoreAmbiguous: true
         answerFirst: false
   ```

2. Add this route as the first `HANDOFF` entry. The income gate matches any message, so a route below it never wins.

   ```abl
   HANDOFF:
     - TO: Hours_Agent
       WHEN: intent.category == "branch_hours"
       SUMMARY: "Answer the branch hours question."
       RETURN: true
   ```

3. Add the new agent.

   ```abl
   AGENT: Hours_Agent
   GOAL: "Answer branch hours questions"
   ```

To test, send "I want a loan offer", then "What are your branch hours?". Expect a `pipeline_classify` event, then a `digression` event with target `Hours_Agent`. `Hours_Agent` answers. Then send your income to finish the collection.

| `parentReturn` key | Effect | Default |
| ------------------ | ------ | ------- |
| `minConfidence` | Confidence needed to leave the child, from 0 to 1. | The supervisor's intent threshold. |
| `ignoreAmbiguous` | The child keeps a reply that the classifier marks ambiguous. | `false` |
| `answerFirst` | Skips the check. The child gets the reply and hands it back itself. | `false`. New projects start with it on while the pipeline is on. |

A supervisor setting overrides the project setting.

## Verification

1. Validate the project. Every `TO` target must exist. A `MAP` source that the child does not declare gives `UNKNOWN_HANDOFF_RETURN_FIELD`.
2. Start a new session and send "I want a loan offer". Expect `Income_Capture_Agent` to ask for the income. The `handoff` event shows `returnExpected: true` and `reasonCode: handoff_return_expected`.
3. Send an income. Expect a `handoff_return_handler` event with `mappedFields: ["annual_income"]`. Expect a `resume_intent` event next.
4. Expect a second `handoff` event to `Offer_Agent`, in the same turn or after your next message, with `returnExpected: false` and `reasonCode: handoff_permanent`.
5. Read each `handoff_completed` event. It has `outcome`, `durationMs`, and, on a failure, `cause` and `code`.

| `outcome` | Meaning |
| --------- | ------- |
| `success` | The target accepted and ran. |
| `rejected` | The runtime refused the route, for example a cycle or a target waiting for input. |
| `blocked` | A `WHEN` was false, the target was disabled by `ENABLED_WHEN`, or authentication was required. |
| `error` | Setup or dispatch failed, or an error was thrown. |
| `timeout` | The runtime stopped waiting for the child. |

## Production readiness checklist

- Every `TO` target exists. Replace the stand-in agents with real agents.
- Every `MAP` names a child field that the child sets and a parent variable the routes read.
- Each child with `GATHER` has a `COMPLETE` condition. The built-in return action covers only requests outside the child's scope.
- Each route sets `ON_FAILURE` on purpose.
- Each `PASS` list holds only what the child needs.
- Tests cover a new session, a returning customer with the value set, an unanswered gate, a child that hands back, and a refused route.
- Trace checks cover `handoff`, `handoff_return_handler`, `resume_intent`, and `handoff_completed`.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Omitting `RETURN: true` | The default is permanent. | Write `RETURN: true` on every gate. |
| Writing `RETURN: True` or `RETURN: "true"` | Only lowercase `true` reads as true. | Write `RETURN: true`. The compiler warns `HANDOFF_ON_RETURN_WITHOUT_RETURN` when `ON_RETURN` is present. |
| Using `ON_RETURN` on a `RETURN: false` route | The gate pattern is copied. | Remove `ON_RETURN`. It never runs. |
| Omitting `MAP` when the names differ | Values arrive under the child's field names. | Add `child_field: parent_variable` for each value. |
| Expecting `action: continue` to stop routing | It skips only the replay. | Set each `WHEN` so that only the intended route matches. |
| Expecting a child without `GATHER` or `COMPLETE` to stay | It returns after one reply. | Add `GATHER` and `COMPLETE`, or set `HAND_BACK: when_finished`. |
| Writing `child: parent` in the wrong order | The sides look alike. | Write `child_field: parent_variable`. |
| Writing an unknown `action` | A name such as `restart` looks valid. | Use `continue` or `resume_intent`. An unknown action gives `UNSUPPORTED_HANDOFF_ON_RETURN_ACTION` and runs `continue`. |
| Combining `RESPOND` with `RESUME_INTENT` in a handler | Both look useful. | Pick one. The compiler reports an error. |
| Gating with `!= ""` | It reads like an empty check. | Use `IS NOT SET`. |
| Listing an intent route below the gate | The gate matches every message first. | List intent routes above the gate. |
| Expecting a replay to chain | The parent routes again, so it looks recursive. | Replay runs one level only. The trace shows `resume_intent_depth_limit`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The conversation never leaves the child | The child never completes, or the gate `WHEN` stays true after the return. | The child `COMPLETE` condition and `mappedFields` in `handoff_return_handler`. |
| The parent does not route after the return | The model chose no route on the replay, the depth limit was reached, or no `ON_RETURN` is set. | `ON_RETURN` and the `resume_intent` `reasonCode`. Send another message. |
| The child keeps a reply about another topic | The pipeline is off, `answerFirst` is on, confidence is low, or the gate is listed first. | `pipeline_classify`, `parentReturn`, and route order. |
| `handoff_completed` shows `rejected` with `recursion` | The target is already active. | The route chain. Only a waiting parent can receive a hand-back. |
| `handoff_completed` shows `rejected` with `target_waiting_for_input` | The target already waits for the customer. | Reply to the customer. Do not route again. |
| `handoff_completed` shows `blocked` | The `WHEN` is false, `ENABLED_WHEN` switched the target off, or authentication is required. A skipped condition route shows only `handoff_condition_check`. | `handoff_condition_check`, the `ENABLED_WHEN` condition, and the auth profile. |
| `handoff_completed` shows `error` | Setup or dispatch failed. | `cause`, `code`, and the `ON_FAILURE` policy. |
| No values appear in the parent | `MAP` names another variable, or the child field has no value. | `ON_RETURN` and the child field. |
| `SET` values, or all return values, are missing | A `MAP` target is reserved. | `memory_error` events. |
| The return applies no effects | A `CLEAR` target is not writable by the parent. | `memory_error` events. |
| The child asks for what the customer already said | The route passes no field, or the history is limited. | `PASS`, `HISTORY`, and the child `GATHER`. |

## Related HowTos

- [Switch the active agent during a conversation](/agent-platform/abl/how-to/switch-active-agent)
- [Transfer control permanently to another agent](/agent-platform/abl/how-to/terminal-agent-handoff)
- [Resume after a child or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent)
- [Use handoff instead of delegate](/agent-platform/abl/how-to/use-handoff-instead-of-delegate)
- [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces)
- [Route to a fallback agent](/agent-platform/abl/how-to/route-to-fallback-agent)
