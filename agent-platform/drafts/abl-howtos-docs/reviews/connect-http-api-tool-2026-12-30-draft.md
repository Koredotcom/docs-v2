---
title: How to connect an HTTP API as a tool
sidebarTitle: Connect an HTTP API
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Create the HTTP tool on the Studio **Tools** page, then declare the same name in your agent. The agent file holds only the signature. The project tool holds the URL, method, and auth.

```yaml
TOOLS:
  get_order(order_id: string) -> {status: string, total: number}
    description: "Gets one order by ID"
```

<Warning>
`endpoint` and `method` written in an agent file are ignored. With `type: http` and no project tool, the agent does not compile.
</Warning>

## Create the tool

1. In **Settings** > **Config Variables**, add `ORDERS_API_URL` with your API base URL.
2. On the **Tools** page, click **New Tool** and select **HTTP**. To start from a cURL command, click **Import from cURL** in the wizard.
3. In **Tool Name**, enter `get_order`. The name must match the agent declaration.
4. In **Endpoint URL**, enter `{{config.ORDERS_API_URL}}/orders/{order_id}`. Select `GET`.
5. Add the parameter `order_id`.
6. For `POST`, `PUT`, or `PATCH`, under **Request Body**, select **All parameters (auto)** or enter a body template. New tools start with **None (no body)**.
7. Test the tool, then click **Create Tool**.

**View Raw ABL** then shows:

```yaml
get_order(order_id: string) -> object
  description: "Gets one order by ID"
  type: http
  endpoint: "{{config.ORDERS_API_URL}}/orders/{order_id}"
  method: GET
  body_mode: none
```

## Working example

`agents/order-status.agent.abl`

```yaml expandable=true
AGENT: Order_Status
GOAL: "Tell the customer the status of an order."

TOOLS:
  get_order(order_id: string) -> {status: string, total: number}
    description: "Gets one order by ID"

FLOW:
  entry_point: ask_order

  steps:
    - ask_order
    - lookup
    - failed

  ask_order:
    REASONING: false
    GATHER:
      - order_id: required
        prompt: "What is your order ID?"
    THEN: lookup

  lookup:
    REASONING: false
    CALL: get_order
      WITH:
        order_id: order_id
      AS: order
    SUCCESS_WHEN: IS_STRING(order.status)
    ON_SUCCESS:
      RESPOND: "Order {{order_id}} is {{order.status}}."
      THEN: COMPLETE
    ON_FAILURE:
      THEN: failed

  failed:
    REASONING: false
    RESPOND: "I could not find that order."
    THEN: COMPLETE
```

| Reply from the API | The agent says |
| ------------------ | -------------- |
| `200` with `{"status": "shipped"}` | Order A100 is shipped. |
| `404` | I could not find that order. |

## Send inputs

| Where | How |
| ----- | --- |
| Path | `{order_id}` or `{{order_id}}` in the URL. The value is URL-encoded. A missing value stops the call. |
| Query, header, or body template | `{{input.order_id}}` |
| Query, `GET` | Inputs you did not place go to the query string, unless you use a body template. |
| Body, other methods | With `body_mode: auto`, or no `body_mode`, unplaced inputs go to a JSON body. A body template sends only what it names. |
| Form body | Set `body_type: form`. |
| No body | Set `body_mode: none`. Studio sets this on new tools. |

For values in the URL path, always use `{order_id}`. `{{input.order_id}}` is not URL-encoded there.

<Note>
Studio has no body setting for `DELETE`, `HEAD`, or `OPTIONS`, so new tools send none. Put their inputs in the URL.
</Note>

Use a body template when the API needs different field names. A missing optional input becomes `""`.

```yaml
create_ticket(subject: string, priority?: string) -> {ticket_id: string}
  description: "Creates a support ticket"
  type: http
  endpoint: "{{config.SUPPORT_API_URL}}/tickets"
  method: POST
  body_type: json
  body: |
    {"title": "{{input.subject}}", "priority": "{{input.priority}}"}
```

A `POST` tool counts as changing data, so the compiler suggests `confirm:`. A `FLOW` `CALL` never asks, so add an ask step there. See [Require tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation).

## Add authentication

Use an [auth profile](/agent-platform/abl/how-to/use-tool-auth-profiles). A new HTTP tool in Studio asks for a profile, not inline credentials.

For a static key, store it as a secret config variable and add a header under **Headers**:

```yaml
  headers:
    Authorization: "Bearer {{config.ORDERS_TOKEN}}"
```

Imported or older tools can use inline auth instead:

| `auth` | `auth_config` | Sends |
| ------ | ------------- | ----- |
| `bearer` | `token` | `Authorization: Bearer <token>` |
| `api_key` | `api_key`, optional `header_name` | `X-API-Key` or your header |

<Warning>
Never type a real key or token into a tool. Always reference a secret config variable. Do not rely on Studio to block a literal value.
</Warning>

## Read the response

| Reply | The tool returns |
| ----- | ---------------- |
| JSON | The parsed object |
| Text, even if it contains JSON | A string. `order.status` is not available. |
| `204` | An empty value |
| `4xx` or `5xx` | `statusCode`, `body`, and `is_error: true`. The call fails. |

To turn a `4xx` or `5xx` into a tool error instead, set `on_http_error: error`. For failure branches and retries, see [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure).

## Set a timeout

`timeout` is in milliseconds, up to `120000`. The first value set in this list applies, even if a later one is shorter:

1. The tool's `timeout`.
2. A `REASONING: true` step's `tool_timeout`.
3. The agent's `EXECUTION.tool_timeout`.
4. `30000`.

The form starts at `30000`, but Studio does not save that default. To override the agent value, set a different number.

## Check it

1. Open the tool and click **Run Test** with a real order ID.
2. Test an unknown ID and confirm that the agent takes the failure path.
3. Read the warnings when you save. A misspelled tool key only warns (`HTTP_TOOL_UNKNOWN_PROPERTY`) and does nothing.

## Production checklist

- Keys and tokens are secret config variables, not text in the tool.
- Every environment has each config variable.
- Every call has a failure path, such as `ON_FAILURE`.
- Every write asks first: `confirm` for model calls, an [ask step](/agent-platform/abl/how-to/require-tool-confirmation#confirm-in-a-flow) in a `FLOW`.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| `HTTP tool must have http_binding` | The settings are only in the agent file. | Create the project tool. |
| `Tool 'get_order' not found in project` | No project tool has that name. | Match the names exactly. |
| `missing required parameter 'order_id'` | A path value is empty. | Collect it before the call. |
| `is not defined for this environment` | A config variable is missing. | Add it for that environment. |
| `TOOL_SSRF_BLOCKED` | The URL is local or private. | Use a public URL. |
| The agent's parameters differ from the tool's (`W721`). | The project tool wins. | Make both parameter lists match. |

---

{{related}}

- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Design tool parameters and return types](/agent-platform/abl/how-to/design-tool-parameters-and-returns)
- [Map tool results](/agent-platform/abl/how-to/map-tool-results)
- [Use tool auth profiles](/agent-platform/abl/how-to/use-tool-auth-profiles)
- [HTTP tool reference](/agent-platform/abl/reference/tools#http-tools)
