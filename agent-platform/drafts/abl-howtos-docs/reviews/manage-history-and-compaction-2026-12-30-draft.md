---
title: How to manage conversation history windows and context compaction
sidebarTitle: Manage history and compaction
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Control old content with `EXECUTION.compaction`. `conversation_history_window` does **not** shorten what the agent's model reads. It only affects field extraction.

| To control | Use |
| ---------- | --- |
| Earlier turns that extraction and `INFER` read | `conversation_history_window` |
| Older replies and tool results | `compaction.prior_turns` |
| Large tool results | `compaction.tool_results` |
| Summaries of long conversations | Auto-compaction and `compaction_threshold` |
| History sent to another agent | [Handoff history](/agent-platform/abl/how-to/choose-handoff-history-strategy) |

## What happens by default

- The model gets the conversation's messages. There is no window setting for this.
- Tool results from earlier turns are replaced by a short marker, unless the tool sets [`MODEL_CONTEXT`](/agent-platform/abl/reference/tools#model_context-on-a-tool-result).
- Older replies that followed a tool call are cut to a 200-character preview.
- The latest reply stays whole.
- Summaries are off.

## Working example

An order agent that keeps older replies whole and trims large tool results.

`get_orders` needs a tool binding in your project, such as an HTTP tool.

`agents/order-help.agent.abl`

```yaml expandable=true
AGENT: Order_Help
GOAL: "Answer questions about the customer's orders."

EXECUTION:
  conversation_history_window: 4
  compaction:
    tool_results:
      strategy: truncate
      max_chars: 4000
    prior_turns:
      strategy: none

TOOLS:
  get_orders(customer: string) -> {orders: object[]}
    description: "List the customer's orders"
    confirm: never
```

| Setting | Effect |
| ------- | ------ |
| `conversation_history_window: 4` | Extraction and `INFER` read the last 4 earlier messages. |
| `strategy: truncate` | A result longer than 4,000 characters is cut to 4,000. |
| `strategy: none` | Older replies are not cut. Old tool results are still not sent again. |

## Set the extraction window

Use a whole number from `0` to `10`. It counts messages, not turns. The default is `2`.

- `4` is about two earlier exchanges.
- `0` turns off earlier context for extraction, and turns `INFER` off.
- For `INFER`, the count includes the latest message.
- A value such as `20` shows warning `CONFIGURATION_INVALID_VALUE`. The default applies.

See [Infer values from context](/agent-platform/abl/how-to/infer-values-from-context).

## Shape older turns

| `prior_turns.strategy` | Older tool results | Older replies after a tool call |
| ---------------------- | ------------------ | ------------------------------- |
| `compact` (default) | Marker | Preview |
| `summarize` | Marker | Preview. No model summary is made. |
| `placeholder` | Marker | Whole |
| `none` | Marker | Whole |

Change the preview size with `assistant_preview_chars`.

## Limit tool results

| `tool_results.strategy` | Effect on a large result |
| ----------------------- | ------------------------ |
| `summarize` (default) | Shortens the result. It acts above 10,000 characters by default. |
| `structured` | Drops less important fields, then cuts. |
| `truncate` | Cuts to `max_chars`. |
| `none` | Sends the result as is. |

To keep named fields of one tool, set `essential_fields`. See [Result compaction](/agent-platform/abl/reference/tools#result-compaction).

<Warning>
A misspelled strategy gives no error or warning. Copy the names from these tables.
</Warning>

## Summarize long conversations

Auto-compaction is a platform setting, off by default. Ask your platform admin to turn it on.

When on, it summarizes older messages once history fills 80% of the model's context window. It keeps at least the 10 newest messages.

To act earlier, set a ratio from `0` to `1`:

```yaml
EXECUTION:
  compaction_threshold: 0.6
```

The setting has no effect while auto-compaction is off.

Do not use `80` for 80%. It shows a warning, and summaries never start.

## Keep facts that must survive

History can be cut or summarized. Do not rely on it for important values.

- Collect them with `GATHER`, or set a [session variable](/agent-platform/abl/how-to/use-session-memory).
- Use [persistent memory](/agent-platform/abl/how-to/use-persistent-memory) for later conversations.
- To keep chosen fields of a tool result, set [`MODEL_CONTEXT`](/agent-platform/abl/reference/tools#model_context-on-a-tool-result) on the tool.

## Check it

1. Ask for orders. Then ask two more questions.
2. Ask about a detail only the old tool result had. Expect the agent to call the tool again or say it does not know.
3. In the trace, open the latest model call and review the messages sent.
4. If auto-compaction is on, look for an `auto_compact` event in a long test.

## Before production

1. Test a long conversation, not only three turns.
2. Test your largest tool result.
3. Watch token use and latency after you set `strategy: none`.
4. Keep required values in variables.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| A small window does not reduce tokens. | The window only affects extraction. | Use `compaction`. |
| The agent forgets an old tool detail. | Old tool results are not sent again. | Set `MODEL_CONTEXT`, or store the value. |
| An older reply looks cut. | The default preview. | Use `prior_turns.strategy: none`. |
| `compaction_threshold` does nothing. | Auto-compaction is off. | Ask your platform admin. |
| `DEPRECATED_COMPACTION_MODEL` | `compaction.model` is set. | Use `EXECUTION.models.summarization`. |

---

{{related}}

- [Choose handoff history](/agent-platform/abl/how-to/choose-handoff-history-strategy)
- [Infer values from context](/agent-platform/abl/how-to/infer-values-from-context)
- [Use session memory](/agent-platform/abl/how-to/use-session-memory)
- [Context compaction reference](/agent-platform/abl/reference/agent-declaration#context-compaction)
