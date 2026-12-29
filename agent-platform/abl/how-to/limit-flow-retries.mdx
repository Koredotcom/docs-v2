---
title: "How to limit retries and recover from exhausted attempts"
sidebarTitle: "Limit retries"
description: "Limit failed attempts in an ABL flow with MAX_ATTEMPTS and ON_EXHAUSTED, count other loops with SET, and give the customer a safe way out."
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Set `MAX_ATTEMPTS` and `ON_EXHAUSTED` on every step that waits for the customer. For a loop that moves between steps, keep your own counter with `SET` and test it with `CHECK`. Send every exhausted path to a recovery step that tells the customer what happens next.

## Pick the limit

Each limit counts a different thing.

| To limit | Use | When it runs out |
| -------- | --- | ---------------- |
| Failed replies on one step | `MAX_ATTEMPTS` with `ON_EXHAUSTED` | The flow goes to the target. |
| Rounds through several steps | A counter with `SET` and `CHECK` | The flow goes to the `ON_FAIL` step. |
| Failed values for one field | [`max_retries` with `ON_ERROR`](/agent-platform/abl/how-to/recover-from-validation-failures) | Your handler runs. |
| Model and tool cycles for one message | `MAX_TURNS` | The turn ends with a fallback message. The flow does not move. |
| Repeat calls to a tool | `retry` on the tool, `RETRY` in `ON_ERROR` | The call fails. |
| Total step transitions in a session | `max_flow_iterations` under `EXECUTION` | Every later transition fails. Use it only as a safety net. |

## Minimal working example

The agent asks for an order number. The third failed reply ends the loop.

```yaml
AGENT: Order_Lookup

GOAL: "Collect a valid order number."

FLOW:
  entry_point: ask_order
  steps:
    - ask_order
    - found
    - give_up

  ask_order:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    GATHER:
      - order_id:
          type: string
          prompt: "What is your order number? It looks like AB-1234."
          validate: "^[A-Z]{2}-[0-9]{4}$"
          validation_process: REGEX
    THEN: found

  found:
    REASONING: false
    RESPOND: "I have order {{order_id}}."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I could not read your order number. Please contact support."
    THEN: COMPLETE
```

| Customer replies | Result |
| ---------------- | ------ |
| "not sure", "1234", "nope" | The third reply goes to `give_up`. |
| "not sure", "AB", "AB-1234" | "I have order AB-1234." |

Set both settings. With only one, the compiler reports `INVALID_FLOW_STEP_ATTEMPT_CONTRACT`. `MAX_ATTEMPTS` must be a whole number of 1 or more.

## What MAX_ATTEMPTS counts

| Event | Counts? |
| ----- | ------- |
| A reply leaves a required `GATHER` field missing or invalid | Yes. |
| An `ON_INPUT` branch returns to the same step, directly or through steps that do not wait for input | Yes. |
| A reply to a `REASONING: true` step does not meet `EXIT_WHEN` | Yes. |
| The first prompt of the step | No. |
| A successful reply | No. The step's count resets. |
| An empty message | No. |
| A loop that passes through a step that waits for input | No. Leaving the step resets the count. |

- The count belongs to one step. It carries across messages.
- `MAX_ATTEMPTS: 3` allows three failed replies. The third one exits. In an `ON_INPUT` step, the `ELSE` text is sent first, then the recovery step runs.
- An `ON_INPUT` step needs an `ELSE` that returns to the step. Without `ELSE`, the limit does not apply. See [Branch on user input](/agent-platform/abl/how-to/branch-with-on-input).
- Silent turns on a voice call have a separate limit. See [voice fallbacks](/agent-platform/abl/how-to/define-voice-fallbacks).

## Choose the ON_EXHAUSTED target

| Target | What the customer gets |
| ------ | ---------------------- |
| A recovery step (recommended) | Your message, then your next action. |
| `ESCALATE` | A system escalation line. The reason reads "Escalated via flow step transition". |
| `COMPLETE` | No recovery message. The conversation ends. A `GATHER` step sends nothing; an `ON_INPUT` step sends only its `ELSE` text. |
| The same step | The count restarts and the loop never ends. Do not do this. |

A good recovery step:

1. Says what did not work, without blaming the customer.
2. Says what happens next.
3. Ends the flow with `THEN: COMPLETE` or `THEN: ESCALATE`. Do not send the customer back into the exhausted loop.

To reach a person, `ESCALATE` needs an `ESCALATE` block with `routing`, or a default project connection. Without one, the customer can see a confirmation that no person receives. See [Escalate to a human](/agent-platform/abl/how-to/escalate-to-human).

## Example: limit two loops

The agent offers a visit time. It has two loops:

- **Same step.** An unclear reply repeats `offer`. `MAX_ATTEMPTS` limits it.
- **Across steps.** "no", or a failed lookup, returns to `ask_day`. `MAX_ATTEMPTS` cannot count this, so `searches` does.

Before you run it:

- Add `get_slot` as an HTTP project tool that uses `GET`. It returns `time`.
- In `ESCALATE`, set your own agent desktop connection and queue.

```yaml expandable=true
AGENT: Slot_Finder

GOAL: "Find a visit time the customer accepts."

TOOLS:
  get_slot(day: string) -> {time: string}
    description: "Return one free visit time for a day"
    confirm: never

ESCALATE:
  routing:
    connection: genesys
    queue: visits

FLOW:
  entry_point: start
  steps:
    - start
    - ask_day
    - find_slot
    - offer
    - new_search
    - chosen
    - give_up

  start:
    REASONING: false
    SET:
      searches = 0
    THEN: ask_day

  ask_day:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    GATHER:
      - day:
          type: string
          prompt: "Which weekday suits you?"
          validate: "^([Mm]on|[Tt]ues|[Ww]ednes|[Tt]hurs|[Ff]ri)day$"
          validation_process: REGEX
    THEN: find_slot

  find_slot:
    REASONING: false
    CALL: get_slot
      WITH:
        day: day
      AS: slot
    ON_ERROR:
      tool_error:
        THEN: CONTINUE
    SUCCESS_WHEN: IS_STRING(slot.time) AND slot.time != ""
    ON_SUCCESS:
      THEN: offer
    ON_FAILURE:
      RESPOND: "I have no time for that day."
      THEN: new_search

  offer:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: give_up
    RESPOND: "{{slot.time}} on {{day}} is free. Say yes to take it, or no for another day."
    ON_INPUT:
      - IF: input == "yes"
        THEN: chosen
      - IF: input == "no"
        THEN: new_search
      - ELSE:
        RESPOND: "Please answer yes or no."
        THEN: offer

  new_search:
    REASONING: false
    CLEAR: [day, slot]
    SET:
      searches = ADD(searches, 1)
    CHECK: searches < 3
    ON_FAIL: give_up
    THEN: ask_day

  chosen:
    REASONING: false
    RESPOND: "You chose {{slot.time}} on {{day}}."
    THEN: COMPLETE

  give_up:
    REASONING: false
    RESPOND: "I could not find a time for you. I am connecting you to a person."
    THEN: ESCALATE with REASON: "No visit time agreed"
```

How the counter works:

1. `start` sets `searches` to 0. Set it outside the loop, or every round resets it.
2. `new_search` adds 1, then `CHECK` tests the result. `SET` runs before `CHECK`.
3. `searches < 3` allows three searches in total. The third rejection goes to `give_up`.
4. `CLEAR: [day, slot]` removes the old values, so `ask_day` asks again. Use this one-line list form.

| Customer replies | Result |
| ---------------- | ------ |
| "Friday", "yes" | "You chose 10:00 on Friday." |
| "Friday", then "maybe" three times | `give_up` on the third "maybe". |
| Three rounds of a weekday, then "no" | `give_up` on the third "no". |
| Three lookups that fail | `give_up` after the third. |
| "Sunday" three times | `give_up` on the third. |
| "Friday", "maybe", "maybe", "no", "Monday", "maybe", "maybe", "yes" | "You chose 10:00 on Monday." The `offer` count reset. |

The example stops at the choice. To book safely, see [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure).

`input == "yes"` matches the whole reply, in any case. "Yes." and "yes please" go to `ELSE`.

## MAX_TURNS in reasoning steps

`MAX_TURNS` (default 10) limits the model and tool cycles for **one** customer message. It is not a retry limit and not an exit.

When a step uses all its turns:

- By default, the customer gets "I was unable to complete the response. Please try again."
- The flow stays on the same step.
- The message counts toward `MAX_ATTEMPTS`.

```yaml
REASONING: true
EXIT_WHEN: answer IS SET
MAX_TURNS: 4
MAX_ATTEMPTS: 3
ON_EXHAUSTED: give_up
THEN: next_step
```

This is a step fragment. For a full agent, see [Use reasoning zones in a flow](/agent-platform/abl/how-to/use-reasoning-zones-in-flow).

## Tool retries

Tool retries repeat a call inside one turn. They do not use `MAX_ATTEMPTS`.

| Setting | Where | Retries |
| ------- | ----- | ------- |
| `retry` or `retry_policy` | HTTP tool definition | HTTP 429 and 5xx, and connection errors that are safe to repeat. |
| `RETRY` in `ON_ERROR` | Step or agent | Errors that the call throws. |
| Built-in handler | Applies when no handler of yours matches | A retryable thrown error, once. |

- By default, an HTTP tool returns a 4xx or 5xx reply as data. `RETRY` and the built-in handler do not see it. Only a tool `retry` repeats a 429 or 5xx.
- For a thrown error, the layers multiply. `retry: 2` with `RETRY: 1` can send six requests.
- A handler without `RETRY`, as in `find_slot`, turns off the built-in retry.
- On a tool that creates, charges, or sends, do not set `retry` or `RETRY` unless the provider drops duplicates. A tool `retry` repeats HTTP 429 and 5xx, even for `POST`.

See [Keep side effects safe](/agent-platform/abl/how-to/handle-tool-success-and-failure#keep-side-effects-safe).

## Verify

Start a new session for each row in the example tables. Then check the trace.

| Trace event | Meaning |
| ----------- | ------- |
| `flow_step_attempts_exhausted` | A step reached `MAX_ATTEMPTS`. It shows the step, the count, and the target. |
| `flow_transition` | The step the flow moved to. |
| `tool_call_retry` | An `ON_ERROR` retry ran. |
| `flow_iteration_limit_exhausted` | The session hit `max_flow_iterations`. Fix the loop. |

## Before production

- Every step that waits for input has `MAX_ATTEMPTS` and `ON_EXHAUSTED`.
- Every loop across steps has a counter.
- Every exit sends a message and offers a next action.
- Test the exit of each loop, and a success after one failure.
- Test that a person receives each escalation.
- Track `flow_step_attempts_exhausted`. A high count points to an unclear question or a strict rule.

## Common mistakes

| Symptom | Cause | Fix |
| ------- | ----- | --- |
| The limit never fires | The loop passes through a step that waits for input. | Add a counter. |
| The limit never fires | `ON_INPUT` has no `ELSE`. | Add `ELSE` that returns to the step. |
| The conversation ends with no next step | `ON_EXHAUSTED: COMPLETE`. | Use a recovery step. |
| The same question repeats forever | `ON_EXHAUSTED` names its own step. | Name a different step. |
| The old value is used again | `CLEAR` written as a `- item` list on separate lines. The step clears nothing and no warning appears. | Write `CLEAR: [day, slot]`. |
| "I was unable to complete the response." | `MAX_TURNS` or `max_flow_iterations` ran out. | Check the trace to tell which. |

---

{{related}}

- [Branch on user input with ON_INPUT](/agent-platform/abl/how-to/branch-with-on-input)
- [Show recovery prompts when validation fails](/agent-platform/abl/how-to/recover-from-validation-failures)
- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Use reasoning zones in a flow](/agent-platform/abl/how-to/use-reasoning-zones-in-flow)
- [Define step order and entry points in a flow](/agent-platform/abl/how-to/define-flow-steps-and-entry)
