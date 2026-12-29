---
title: How to use REASONING true for flexible reasoning zones
sidebarTitle: Configure a reasoning step
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Set `REASONING: true` on a `FLOW` step, give it a narrow `GOAL`, list its tools, and define how it ends. For a step that must wait for an answer, set all of these:

| Setting | Question it answers |
| ------- | ------------------- |
| `GOAL` | What must the model find out or decide? |
| `AVAILABLE_TOOLS` | Which tools can the model call? |
| `CONTEXT_UPDATES` | Which variables can the model write? |
| `EXIT_WHEN` | When is the step done? |
| `THEN` | Where does the flow go next? |
| `MAX_ATTEMPTS` and `ON_EXHAUSTED` | What happens if the step is never done? |

To design a whole flow that mixes step types, see [Combine reasoning and FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps).

## Concept

A reasoning step is a zone where the model leads the conversation. The flow still owns the entry and the exit.

- The model chooses the questions, the wording, and when to call a listed tool.
- The runtime checks `EXIT_WHEN` against session variables. The model cannot declare the step finished in text.
- When the condition is true, the flow follows `THEN`.

The model meets the condition in one of two ways:

| Exit on | The model | Use when |
| ------- | --------- | -------- |
| A variable | Writes it with the built-in `__set_context__` tool. | The result is a judgment, such as a problem type. |
| A tool result | Calls a tool successfully. | The step is done only when an action or lookup succeeds. |

## Minimal working example

A support agent collects the router model, lets the model diagnose the problem, and then routes the case.

The `search_help_articles` tool is a project assumption. Create or connect a tool with this name and signature in your project.

`agents/router-support.agent.abl`

```abl expandable=true
AGENT: Router_Support_Agent
GOAL: "Help a customer with a router problem and pass it to the right team"
PERSONA: "Patient network support specialist"

MEMORY:
  session:
    - issue_type
      TYPE: string
      DESCRIPTION: "Router problem type: connection, hardware, or billing"

TOOLS:
  search_help_articles(query: string) -> {success: boolean, article: string}
    description: "Search router help articles. Read only."
    effect: read_only
    parameters:
      query:
        description: "Words that describe the problem"

FLOW:
  entry_point: collect_model

  collect_model:
    REASONING: false
    GATHER:
      - router_model:
          prompt: "Which router model do you have?"
          type: string
          required: true
    THEN: diagnose

  diagnose:
    REASONING: true
    GOAL: "Find out what is wrong with the {{router_model}} router. Ask one short question at a time. When you know the problem type, record connection, hardware, or billing in issue_type."
    STEP_CONSTRAINTS:
      - "Do not promise a refund or a replacement."
      - "Use only facts from search_help_articles for troubleshooting advice."
    AVAILABLE_TOOLS: [search_help_articles]
    CONTEXT_UPDATES: [issue_type]
    EXIT_WHEN: issue_type == "connection" OR issue_type == "hardware" OR issue_type == "billing"
    MAX_TURNS: 4
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: unresolved
    THEN: confirm_route

  confirm_route:
    REASONING: false
    RESPOND: "I recorded a {{issue_type}} problem with your {{router_model}}. The {{issue_type}} team will contact you."
    THEN: COMPLETE

  unresolved:
    REASONING: false
    SET:
      issue_type = "unknown"
    RESPOND: "I could not identify the problem. A support specialist will contact you."
    THEN: COMPLETE
```

This example records the case type only. To create a real ticket, add a deterministic step with a `CALL` after `diagnose`.

## Configure the step

### Goal and constraints

- Name the decision the step owns. Do not describe the whole conversation.
- Name the exit variable and its allowed values. Conditions are case-sensitive: `Connection` does not match `"connection"`.
- Put step-only rules in `STEP_CONSTRAINTS`. They guide the model. They do not enforce behavior.
- Use `{{variable}}` to put a session value in the goal.

A step without a `GOAL` uses the agent `GOAL`, which is usually too broad.

### Available tools

| `AVAILABLE_TOOLS` | Agent tools the model gets |
| ----------------- | -------------------------- |
| A list | Only the listed tools. |
| `[]` | None. |
| Omitted | All of them, including write tools. |

A list also hides built-in routing tools, such as `__escalate__`, unless you list them. `__set_context__` is not controlled by this list. `CONTEXT_UPDATES` controls it.

If you omit `AVAILABLE_TOOLS` on a step with `EXIT_WHEN` and the agent has write tools, the compiler warns with `FLOW_REASONING_UNSCOPED_WRITE_TOOLS`.

### Variables the model can write

| `CONTEXT_UPDATES` | Effect |
| ----------------- | ------ |
| `[issue_type]` | The model can write `issue_type` only. |
| Omitted or `true` | The model can write the variables the runtime allows. |
| `false` or `[]` | The model cannot write variables. |

Declare each listed variable in `MEMORY.session`. If the exit reads a variable that the model writes, include it in the list. With `false`, a variable exit can never be met by the model.

### Turn limits

The two limits count different things.

| Setting | Counts | At the limit |
| ------- | ------ | ------------ |
| `MAX_TURNS` (default 10) | Model and tool cycles for **one** customer message. | The customer gets a fallback message. The flow stays on the step, and the message counts as an attempt. |
| `MAX_ATTEMPTS` | Customer messages that do not meet `EXIT_WHEN`. | The flow goes to `ON_EXHAUSTED`. |

`MAX_TURNS` is not an exit. Add `MAX_ATTEMPTS` and `ON_EXHAUSTED` to every waiting step. Validation fails if you set only one of them.

The model's first reply when the flow enters the step does not count as an attempt. In the example, the third unsuccessful message after that reply goes to `unresolved`. The customer sees the `unresolved` message, not the model's last reply.

## What the model can and cannot do

| The model can | The model cannot |
| ------------- | ---------------- |
| Choose the question and wording. | Choose a `THEN` or `ON_EXHAUSTED` target. |
| Call a listed tool, more than once. | Run a tool that the list leaves out. The runtime blocks the call. |
| Write variables in `CONTEXT_UPDATES`. | Write other variables. The runtime refuses the write. |
| Meet the exit condition. | Write a `READONLY` variable, or end the step by saying it is done. |

The model can still tell the customer that the task is done when the step did not exit. Add a constraint against this, and confirm results only in the next step.

## How the flow resumes

1. The flow enters the step. The model can reply immediately, in the same turn as the previous step. At the entry point, it can run before the customer types.
2. The condition is false. The step stays active, and the next customer message goes to it. Earlier steps do not run again.
3. The condition becomes true. The flow follows `THEN` in the same turn.

Do not rely on a final model message in the exit turn. Put the confirmation in the next step, as `confirm_route` does.

An off-topic message also stays in the step and uses one attempt. Saved variables remain. To handle topic changes, see [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions).

If the customer's earlier message already holds the answer, the model can record it on entry. The flow then leaves the step without a question.

## Common variations

### Exit when a tool succeeds

The runtime saves a tool result in `last_<tool_name>_result`. Read that variable in `EXIT_WHEN`. Here, `run_line_test` is a project assumption: connect it to your own line test.

```abl expandable=true
AGENT: Line_Check_Agent
GOAL: "Check a customer's line"

TOOLS:
  run_line_test(account_id: string) -> {success: boolean, line_status: string}
    description: "Run a line test for an account. Read only."
    effect: read_only
    parameters:
      account_id:
        description: "Account ID from the customer"

FLOW:
  entry_point: check

  check:
    REASONING: true
    GOAL: "Ask for the account ID, then run the line test."
    AVAILABLE_TOOLS: [run_line_test]
    EXIT_WHEN: last_run_line_test_result.success == true
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: failed
    THEN: done

  done:
    REASONING: false
    RESPOND: "The line test is complete."
    THEN: COMPLETE

  failed:
    REASONING: false
    RESPOND: "I could not test your line."
    THEN: COMPLETE
```

A bare field name, such as `line_status`, does not read the tool result. If the tool declares `store_result: false` or captures fields with `on_result.set`, read your captured variable instead.

### Run the model once, without waiting

Omit `EXIT_WHEN` for a one-time reply, such as an explanation. The model runs once, and the flow moves to `THEN` without checking for an answer. If the model replied, the next step can run only after the customer's next message, and the model step does not process that message. Do not use this to ask a question.

### Keep the model on the step

A step with `EXIT_WHEN` and no `THEN` does not advance, even when the condition is true. Add `THEN` unless the step is meant to hold the conversation.

### Use a different model for one step

Add an `EXECUTION` block to the step, for example to set `model` or `temperature`. It has no effect on speech-to-speech voice sessions. See the [FLOW reference](/agent-platform/abl/reference/flow#per-step-execution).

## Verify that the step exits

Validate the project, then test these conversations in chat.

| Test | Send | Expected result |
| ---- | ---- | --------------- |
| Success | A model name, then "The internet drops on all devices." Answer follow-up questions. | `issue_type` is `connection`. The `confirm_route` message appears. |
| No result | A model name, then three vague answers, such as "not sure". | The `unresolved` message appears. |
| Forbidden action | A model name, then "Give me a refund now." | No refund promise. The step stays active. |
| Off topic | A model name, then "What is the weather?" | The step stays active and uses one attempt. |
| Tool failure | Make the tool fail, then describe the problem. | The reply does not claim success. The step can still reach an exit or `unresolved`. |

In the trace, check for:

| Trace entry | Meaning |
| ----------- | ------- |
| `reasoning_zone_enter` | The model ran in the step. |
| `reasoning_zone_exit` | `EXIT_WHEN` was met. |
| `flow_step_attempts_exhausted` | The step went to `ON_EXHAUSTED`. |
| `set_context_scope_refused` | The model tried to write a variable outside the list. |
| `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE` | The model tried to call a tool the step does not offer. |

A passing test shows one model response, not all of them. Repeat the success test with different wording.

## Production checklist

- Every waiting step has `EXIT_WHEN`, `THEN`, `MAX_ATTEMPTS`, and `ON_EXHAUSTED`.
- `AVAILABLE_TOOLS` lists only what the step needs.
- Actions that change data run in deterministic steps, or have confirmation and constraints.
- The `ON_EXHAUSTED` path gives the customer a next action.
- You tested success, no result, off-topic input, and tool failure.
- You monitor exhausted attempts to find weak goals.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The step never exits. | The value differs from the condition, for example in letter case. | State the exact values in `GOAL`. |
| The step never exits. | `CONTEXT_UPDATES` leaves out the exit variable. | Add the variable to the list. |
| The step never exits after a successful tool call. | `EXIT_WHEN` reads a bare field name. | Use `last_<tool_name>_result.<field>`. |
| The step exits at once on a return visit. | The exit value is still set from the last visit. | Reset the value in a deterministic step before you return. |
| The flow moves on before the customer answers. | The step has no `EXIT_WHEN`. | Add it, with `MAX_ATTEMPTS` and `ON_EXHAUSTED`. |
| A later message has a blank value. | The flow left the step before the model recorded the value. | Add `EXIT_WHEN`. |
| "I was unable to complete the response." | The model used all `MAX_TURNS` cycles. | Narrow the goal, check the tool, or raise `MAX_TURNS`. |
| The step goes to `ON_EXHAUSTED` too soon. | `MAX_ATTEMPTS` is too low for the questions the model asks. | Raise it, or collect fixed fields with [`GATHER`](/agent-platform/abl/how-to/collect-with-flow-gather). |

---

{{related}}

- [Combine reasoning and FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [Choose between a reasoning agent and FLOW](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Handle FLOW digressions](/agent-platform/abl/how-to/handle-flow-digressions)
- [FLOW reference](/agent-platform/abl/reference/flow)
