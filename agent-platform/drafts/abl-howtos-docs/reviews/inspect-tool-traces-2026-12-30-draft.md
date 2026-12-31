---
title: How to inspect tool calls in traces
sidebarTitle: Tool call traces
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Open the session, find the tool step in the trace, and read its input, output, and error.

## Open a tool call

1. Go to **Operate** > **Sessions** and select the session.
2. On the **Timeline** tab, expand the turn.
3. Select the tool step and press **Enter**.
4. Read **Summary**, then **Payload**. Use **Raw** for every recorded field.

In a test chat, use the **Traces** tab in the debug panel.

To narrow a long trace:

| Goal | Use |
| ---- | --- |
| Show only tool steps | **Filter**, then **Tools**. |
| Jump to a failure | Press **N**. |
| Find a step or value | The trace search box. |
| Find slow calls | The **Latency** view. |
| Share the evidence | **Export JSON**. |

## Events to look for

| Event | Meaning |
| ----- | ------- |
| `dsl_call` | A `FLOW` step or hook asked for a tool. |
| `tool_call_start` | The call began. |
| `tool_call` | The call ended. It has the result. |
| `tool_call_retry` | A handler retried the call. |
| `tool_call_retry_skipped` | A retry was not allowed. See `reason`. |
| `error_handler_resolved` | An `ON_ERROR` handler matched. |
| `tool_auth_resolved` | An auth profile was applied. `applied: false` means it was not. |
| `tool_precondition_failed` | A `FLOW` call did not run: a required input is missing. |

## Read the tool_call event

| Field | Tells you |
| ----- | --------- |
| `toolName`, `toolType` | Which tool ran. |
| `input` | The arguments. Compare them with what you expected. |
| `output` | The result. |
| `success` | Whether the platform counts the call as successful. |
| `error` | Why it failed. |
| `errorCode` | The code of a thrown error, such as `TOOL_TIMEOUT`. |
| `httpStatus` | The 4xx or 5xx status that the API returned. |
| `latencyMs` | Total time, including retries. |
| `method`, `endpoint` | The request. The endpoint shows the host only. |

An HTTP tool with `retry` shows **one** `tool_call`, however many requests it sent. Count requests in your API logs.

## Diagnose a call

| What you see | Cause | Fix |
| ------------ | ----- | --- |
| No `tool_call_start` or `tool_precondition_failed` | The model or flow did not call the tool. | Check the tool description, or the step and its conditions. |
| `tool_precondition_failed`, or `missing required input` in `error` | The call lacked an argument. | Check the parameter source. See [Tool parameters](/agent-platform/abl/how-to/design-tool-parameters-and-returns). |
| `output.is_error: true` with `httpStatus` | The API returned 4xx or 5xx. | Read `output.body`. |
| `TOOL_TIMEOUT` | No reply in time. | See [timeouts](/agent-platform/abl/how-to/handle-tool-failures#set-the-timeout). |
| `TOOL_CIRCUIT_OPEN` | The circuit breaker blocked the call. | Fix the API, then wait for the reset time. |
| `output.code: AUTH_PROFILE_NOT_FOUND` | Wrong profile name. | See [Tool auth profiles](/agent-platform/abl/how-to/use-tool-auth-profiles). |
| `success: true` but the reply is wrong | The result is not what the agent expects. | Check `output` against your [result mapping](/agent-platform/abl/how-to/map-tool-results). |

For a timeout on a write, the action may have happened. Check the record before you run it again.

## Keep a value out of tool events

The platform redacts some values by name, such as `pin`, but do not depend on it. To hide a parameter from tool events, set `visibility_trace: false` on the project tool. The API still receives the value.

`tools/accounts.tools.abl`

```yaml
TOOLS:
  get_account(account_id: string, date_of_birth: string) -> {status: string}
    description: "Gets the account status"
    type: http
    endpoint: "https://api.example.com/accounts/status"
    method: POST
    params:
      date_of_birth:
        visibility_trace: false
```

This does not hide every copy. The value can still appear in conversation and model steps, or in an `output` or `error` that your API returns. See [PII protection](/agent-platform/pii-protection).

## Verification

Run one successful call, one HTTP error, and one timeout. For each, check that:

- `input` holds the expected arguments.
- `success`, `errorCode`, and `httpStatus` match the outcome.
- Hidden parameters do not appear in the tool events.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| A parameter is missing from `input` | It is hidden with `visibility_trace: false`. | Check your API logs. |
| A value shows as `[REDACTED]` | The platform redacts it by name. | Check your API logs. |
| The URL path is missing | Traces show the host only. | Use `toolName` and `method`. |
| A step is not visible | A filter hides it, or an older range is not loaded. | Clear the filter, or load the **Older range**. |

---

{{related}}

- [Handle tool retries, timeouts, and failures](/agent-platform/abl/how-to/handle-tool-failures)
- [Debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
- [Investigate a session](/agent-platform/sessions#investigate-a-session)
