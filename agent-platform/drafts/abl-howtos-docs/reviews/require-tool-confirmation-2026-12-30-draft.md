---
title: How to require confirmation before side-effecting tools
sidebarTitle: Tool confirmation
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Add `confirm: always` to the tool. When the model calls it, the agent asks the user first.

<Warning>
`confirm` asks only when the model calls the tool. A `FLOW` `CALL`, an `ON_START` `CALL`, and a `HOOKS` `CALL` run without a question, even with `confirm: always`. In a flow, [ask in a step](#confirm-in-a-flow). Do not put a write tool in `ON_START` or `HOOKS`.

Do not use `confirm` as the only control for high-risk actions, such as payments or deletions. Enforce approval and limits in your API.
</Warning>

## Minimal example

Before you run it, add `refund_order` as a [project tool](/agent-platform/abl/how-to/define-shared-tool-files) with the description "Refund an order".

```yaml
AGENT: Refunds
GOAL: "Refund orders."

TOOLS:
  refund_order(order_id: string, amount: number) -> {status: string}
    description: "Refund an order"
    confirm: always
```

The user sees: "Shall I refund an order for A100, 50?" The tool runs only after a yes. The question comes from the project tool's description, so start it with a verb.

## Choose the setting

| Setting | Asks before the call |
| ------- | -------------------- |
| `confirm: always` | Every time. |
| `confirm: when_side_effects` | Only for a tool that changes something. |
| `confirm: never` | No. It can still ask before a [repeat](#repeats-and-other-calls). |
| Nothing | No. A side-effecting tool gets a compiler warning. |

For `when_side_effects`, `effect` decides: `read_only`, `state_write`, or `side_effect`. Without it, an HTTP `GET`, `HEAD`, or `OPTIONS` tool only reads, and other HTTP methods change data. Treat MCP, Lambda, and sandbox tools as writes unless they declare `effect: read_only`.

A `consent_` setting without `confirm` means `when_side_effects`. Only the three words above work. `confirm: yes`, `confirm: Always`, and a nested `confirmation:` block ask nothing.

## Where to set it

Set `confirm` in the agent's `TOOLS` entry, or in the project tool to cover every agent. The agent wins, so an agent's `confirm: never` turns off the tool's `confirm: always`.

A Studio form save can remove `confirm` from a project tool. See [shared tool files](/agent-platform/abl/how-to/define-shared-tool-files#change-one-tool-later).

## What the reply does

| Reply | Result |
| ----- | ------ |
| Approves | The tool runs. |
| Declines | No call. The tool's `on_error: set:` runs. |
| Unclear, or a new topic | No call. The agent asks again if it still wants to act. |
| Later than 5 minutes | No call. |

A model reads a typed reply, and only in the message right after the question.

## Lock the values

After approval, the call must use the values the user saw.

| Setting | Locked |
| ------- | ------ |
| No `immutable`, or `immutable: []` | All parameters. |
| `immutable: [order_id]` | Only `order_id`. The `amount` can change and the call still runs. |
| `consent_scope: [order_id]` | Only `order_id`, the same as `immutable`. |

`immutable` without `confirm` means `confirm: always`. For payments, omit both `immutable` and `consent_scope`.

## Change the question

```yaml
AGENT: Refunds
GOAL: "Refund orders."

TOOLS:
  refund_order(order_id: string, amount: number) -> {status: string}
    description: "Refund an order"
    confirm: always
    consent_action: "refund your order"

MESSAGES:
  tool_confirmation_request: "Check before I continue{{action_suffix}}:{{details}} Is this right?"
```

`{{action_suffix}}` is `consent_action` in parentheses. `{{details}}` is one line per parameter. Do not write `\n` in the message. It shows as text.

## Require an exact phrase

```yaml
TOOLS:
  refund_order(order_id: string, amount: number) -> {status: string}
    description: "Refund an order"
    confirm: always
    consent_required_in: conversation
    consent_action: "confirm refund"
```

The question ends with: To approve, reply "confirm refund". A sentence that contains the phrase does not count.

<Warning>
A message that is only the phrase counts as consent even before the agent asks. The tool then runs with values the user has not seen.
</Warning>

Add `consent_fallback: block` to refuse without asking. The call then runs only when the user's current message is the phrase.

## Confirm in a flow

Ask, check the answer, then call. Before you run it, add `book_room` as a project tool. Give it `confirm: always` too, to cover calls the model makes elsewhere.

```yaml
AGENT: Room_Booking
GOAL: "Book a room for one night."

TOOLS:
  book_room(night: string) -> {status: string}
    description: "Book a room"

FLOW:
  entry_point: ask_night

  steps:
    - ask_night
    - confirm
    - book
    - kept

  ask_night:
    REASONING: false
    GATHER:
      - night: required
        prompt: "Which night?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Book one room for {{night}}? Say yes to book. Any other reply cancels."
    ON_INPUT:
      - IF: input == "yes"
        THEN: book
      - ELSE:
        THEN: kept

  book:
    REASONING: false
    CALL: book_room
      WITH:
        night: night
      AS: booking
    ON_SUCCESS:
      RESPOND: "Booked."
      THEN: COMPLETE
    ON_FAILURE:
      RESPOND: "I cannot confirm the booking. Ask support to check it."
      THEN: COMPLETE

  kept:
    REASONING: false
    RESPOND: "I did not book anything."
    THEN: COMPLETE
```

Only `yes`, in any case, books. A `REASONING: true` step is different: the model calls the tool there, so `confirm` applies.

## Repeats and other calls

- If a write already ran with the same values and declares `effect`, the agent asks before it runs again, even with `confirm: never`.
- While a question is open, other write tools requested in the same step do not run. Reads do.
- On realtime speech-to-speech voice, the model provider handles approval. Test it there, and do not rely on `confirm` alone for money movement.

## Verification

| Test | Expected |
| ---- | -------- |
| Ask for a refund | A question. No tool call. |
| Say yes | One call with the shown values. |
| Say no | No call. |
| Change the amount while approving | No call with the new amount. |
| Each `FLOW` write step, reply "no" | No call. |
| Start a session and send one message | No write call. |

In the trace, look for `tool_confirmation_requested`, `tool_confirmation_approved`, and `tool_confirmation_rejected`.

## Production readiness checklist

- Every write tool has `confirm`.
- Every `FLOW` write has its own ask step.
- No write tool runs from `ON_START` or `HOOKS`.
- No agent sets `confirm: never` over a protected tool.
- For high-risk actions, your API enforces approval and limits without relying on `confirm`.
- Your API drops duplicate requests.
- You tested the channels you use, including voice.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The tool runs without a question | A `FLOW`, `ON_START`, or `HOOKS` `CALL`, a misspelled value, or an agent `confirm: never`. | Check all of these. |
| The question reads badly | The project tool's description does not start with a verb. | Rewrite it, or use `MESSAGES`. |
| `Parameter tampering detected` | The model changed a value after approval. | The user approves again. |
| The agent keeps asking | The reply was unclear, or the phrase did not match. | Answer yes or no, or send only the phrase. |

---

{{related}}

- [Block tool calls with constraints](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Define shared tools in tools.abl files](/agent-platform/abl/how-to/define-shared-tool-files)
- [Confirmation reference](/agent-platform/abl/reference/tools#confirmation)
