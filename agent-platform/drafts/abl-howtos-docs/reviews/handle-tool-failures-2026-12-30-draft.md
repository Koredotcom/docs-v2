---
title: How to handle tool retries, timeouts, and failures
sidebarTitle: Retries and timeouts
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Set `timeout`, `retry`, and `circuit_breaker` on the project tool. In the agent, catch thrown errors with `ON_ERROR` and route failed calls with `ON_FAILURE`.

Do not retry a tool that creates, charges, sends, or deletes unless the API drops duplicates.

## Working example

The lookup waits 3 seconds, retries twice, and stops calling a failing API.

`tools/orders.tools.abl`

```yaml
TOOLS:
  get_order(order_id: string) -> {status: string}
    description: "Gets an order status"
    type: http
    endpoint: "https://api.example.com/orders/{order_id}"
    method: GET
    confirm: never
    timeout: 3000
    retry: 2
    retry_delay: 500
    circuit_breaker:
      threshold: 5
      resetMs: 30000
```

`agents/order-status.agent.abl`

```yaml expandable=true
AGENT: Order_Status
GOAL: "Report the status of an order."

TOOLS:
  get_order(order_id: string) -> {status: string}
    description: "Gets an order status"
    confirm: never

FLOW:
  entry_point: ask

  steps:
    - ask
    - lookup
    - failed

  ask:
    REASONING: false
    GATHER:
      - order_id: required
        prompt: "What is your order number?"
    THEN: lookup

  lookup:
    REASONING: false
    CALL: get_order
      WITH:
        order_id: order_id
      AS: order
    ON_ERROR:
      tool_error:
        SUBTYPE: tool_timeout
        THEN: CONTINUE
    SUCCESS_WHEN: IS_STRING(order.status)
    ON_SUCCESS:
      RESPOND: "Your order is {{order.status}}."
      THEN: COMPLETE
    ON_FAILURE:
      THEN: failed

  failed:
    REASONING: false
    RESPOND: "I cannot check the order now. Please try again later."
    THEN: COMPLETE
```

The handler has no `RETRY`, so the tool's `retry` is the only retry after a timeout.

## Set the timeout

The first value that exists applies:

1. `timeout` on the project tool.
2. `EXECUTION.tool_timeout` in the agent. A `REASONING: true` step can set its own, which replaces the agent value.
3. The platform default, 30 seconds.

Values are in milliseconds, up to 120,000, and apply to each attempt. A tool `timeout` can be longer than `tool_timeout`. `timeout` in the agent's `TOOLS` entry does **nothing**.

```yaml
EXECUTION:
  tool_timeout: 10000
```

## Retry an HTTP tool

Set `retry` or `retry_policy` on the project tool. In the agent's `TOOLS` entry, they do nothing.

| Failure | Retried on `GET` | Retried on `POST` |
| ------- | ---------------- | ----------------- |
| HTTP 429 or 5xx | Yes | **Yes** |
| Timeout | Yes | No |
| HTTP 4xx other than 429 | No | No |

- `retry` counts extra attempts, up to 10. `retry: 2` means up to three requests.
- The delay starts at `retry_delay` (default 1,000 ms), roughly doubles, and varies randomly.
- The platform does not wait for a `Retry-After` header.

For a fixed or capped delay, use `retry_policy`. `strategy` is required: without it, the platform ignores the whole block with no warning. `max_retries` replaces `retry`.

```yaml
retry_policy:
  strategy: exponential   # or fixed
  initial_delay_ms: 500
  multiplier: 2
  max_delay_ms: 5000
  max_retries: 3
  jitter: none            # or full (default)
```

## Stop calls to a failing API

Set both `threshold` and `resetMs` under `circuit_breaker`. After `threshold` failed requests, calls fail with `TOOL_CIRCUIT_OPEN` and nothing reaches the API. After `resetMs`, one test request goes through.

The breaker is off unless you set it. To limit request volume, set `rate_limit`. It counts requests **per minute**.

In development, each session has its own breaker and rate limit.

<Warning>
In staging and production, tools with the same name share one breaker and one rate limit across all projects in a workspace. A failing or busy tool in one project can block calls in another. Give each tool a name that is unique in the workspace.
</Warning>

## Handle thrown errors

`ON_ERROR` sees errors that the call **throws**: timeouts, lost connections, an open circuit. An HTTP 4xx or 5xx comes back as data, so use `ON_FAILURE`. To make HTTP errors throw, set `on_http_error: error` on the project tool.

| `SUBTYPE` | Cause |
| --------- | ----- |
| `tool_timeout` | No reply in time. |
| `network_error` | Connection failed, or the reply was not valid. A thrown HTTP 500, 502, or 503. |
| `rate_limit` | A rate limit, including a thrown HTTP 429. |
| `auth_failure` | Authentication failed, including a thrown HTTP 401 or 403. |

A thrown HTTP 404 matches only a handler with no `SUBTYPE`. Write subtypes in **lowercase**: `TOOL_TIMEOUT` never matches. A step handler wins over an agent-level handler.

### Retries multiply

With no handler of yours, a retryable thrown error runs **once more** after 1 second. To stop this built-in retry, add a handler without `RETRY`:

```yaml
ON_ERROR:
  tool_error:
    THEN: CONTINUE
```

With a tool `retry: 2`, a `GET` that times out sends:

- 3 requests with a handler that has no `RETRY`.
- 6 requests with no handler (built-in retry).
- 9 requests with `RETRY: 2`.

A write that timed out after it was sent is not repeated, even with `RETRY`.

## Reasoning agents

Without a `FLOW` step, there is no `ON_FAILURE`. The model receives the error and decides what to say. The built-in retry also applies, so add an agent-level `ON_ERROR` without `RETRY` to stop it. To record the failure, add `on_error` to the tool:

```yaml
AGENT: Order_Helper
GOAL: "Answer order questions."

MEMORY:
  session:
    - lookup_error

TOOLS:
  get_order(order_id: string) -> {status: string}
    description: "Gets an order status"
    confirm: never
    on_error:
      set:
        lookup_error: result.error

ON_ERROR:
  tool_error:
    THEN: CONTINUE
```

`result.error` holds the message of a thrown error. For an HTTP error returned as data, read `result.statusCode`. `error.message` is not set.

## Verification

Point the tool at a test endpoint that you control.

| Test | Expected |
| ---- | -------- |
| Reply after 5 seconds | Three requests, then the failure message. |
| HTTP 503 | Three requests, then the failure message. |
| HTTP 404 | One request, then the failure message. |
| HTTP 503 with `threshold: 2` (test value) | Two requests, then `TOOL_CIRCUIT_OPEN` in the [trace](/agent-platform/abl/how-to/inspect-tool-traces). |

Before production:

- Every write tool has no `retry`, or the API drops duplicates. See [`idempotency_header`](/agent-platform/abl/reference/tools#idempotency-header).
- Every call has a failure path.
- The worst case of attempts times timeout is acceptable to a waiting user.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| `timeout` or `retry` has no effect | It is in the agent's `TOOLS` entry. | Move it to the project tool. |
| A write runs twice | `retry` on a `POST` that returned 5xx or 429. | Remove `retry`. |
| `TOOL_CIRCUIT_OPEN` or a rate limit, but your API is healthy | A tool with the same name in another project of the workspace. | Rename the tool. |
| A handler never runs | Uppercase subtype, or an HTTP error returned as data. | Use lowercase, or `ON_FAILURE`. |

---

{{related}}

- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Limit flow retries](/agent-platform/abl/how-to/limit-flow-retries)
- [Inspect tool calls in traces](/agent-platform/abl/how-to/inspect-tool-traces)
- [ON_ERROR handlers reference](/agent-platform/abl/reference/lifecycle-and-hooks#on_error-handlers)
