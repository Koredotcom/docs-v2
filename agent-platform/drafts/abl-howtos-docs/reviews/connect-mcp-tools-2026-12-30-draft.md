---
title: How to connect MCP tools
sidebarTitle: Connect MCP tools
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Register the MCP server in Studio, import its tools, then declare the imported name in your agent. The name is `<server>__<tool>`.

```yaml
TOOLS:
  orders__get_order_status(order_id: string) -> object
    description: "Gets the status of an order by order ID"
```

## Register and import

1. On the **Tools** page, open the **MCP Servers** tab and click **Register Server**.
2. Enter a short **Server Name**, such as `orders`.
3. In **Transport**, select **Streamable HTTP** or **SSE (Server-Sent Events)**.
4. Enter the **Server URL**.
5. In **Authentication**, select **None**, **Bearer Token**, **API Key**, **Custom Headers**, or **OAuth2 Client Credentials**. Or use an [auth profile](/agent-platform/abl/how-to/use-tool-auth-profiles).
6. Click **Test**.
7. Open the **Tools** tab. It discovers the server's tools.
8. Click **Import** on one tool, or click **Import Selected** or **Import All**.

## Name the tool

The imported name is lowercase. Characters other than letters, digits, and `_` become `_`.

| Server | Server tool | Name in your agent |
| ------ | ----------- | ------------------ |
| `orders` | `get-order-status` | `orders__get_order_status` |

The full name must start with a letter and can have up to 64 characters.

The imported tool keeps the server's own tool name:

```yaml
orders__get_order_status(order_id: string) -> object
  description: "Gets the status of an order by order ID"
  type: mcp
  server: orders
  server_tool: get-order-status
```

Parameters come from the server's input schema.

## Working example

`agents/order-tracking.agent.abl`

```yaml expandable=true
AGENT: Order_Tracking
GOAL: "Tell the customer the status of an order."

TOOLS:
  orders__get_order_status(order_id: string) -> object
    description: "Gets the status of an order by order ID"
    confirm: never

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
    CALL: orders__get_order_status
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

Keep `SUCCESS_WHEN`. Without it, a plain text reply counts as success and the agent says "Order A100 is ."

## Know what the tool returns

| The server sends | The agent gets |
| ---------------- | -------------- |
| Text that holds a JSON object | An object. `order.status` works. |
| Plain text | A string |
| Several text blocks | Only the first block |
| Text with images or resources | Only the first text block |
| Only images or resources | The raw reply with its `content` list |
| `structuredContent` with text | Only the text. `structuredContent` is dropped. |
| `isError: true` | A failed call with the server's message |

<Warning>
Put every value the agent needs in the first text block, as JSON.
</Warning>

## Confirmation and retries

MCP tools count as changing data, so the compiler suggests `confirm:`. Use `confirm: never` only for harmless reads. For others, see [Require tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation).

For a read-only tool, you can also say that it changes nothing. The platform can then retry it once after a connection problem.

```yaml
TOOLS:
  orders__get_order_status(order_id: string) -> object
    description: "Gets the status of an order by order ID"
    confirm: never
    hints:
      side_effects: false
```

## Check it

1. Click **Test** on the server page.
2. Run the agent with a known ID and an unknown ID.
3. Stop the server and confirm that the agent takes the failure path.

## Before production

- A missing or removed server does not fail the compile. The call fails with `MCP server not available: orders`. Test every server in each environment.
- Studio does not refresh an imported tool. To pick up server changes, remove it on the server's **Tools** tab (trash icon) and import it again. Then reapply any manual edits.
- Import only the tools the agent needs.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| `Tool '...' not found in project` | The tool is not imported, or the name differs. | Use the imported name. |
| `MCP server not available` | The server is not registered under that name. | Register it, or fix `server`. |
| `TOOL_TIMEOUT` | The server is slow. | Speed up the server, or raise the tool, agent, or server timeout. |
| `TOOL_RETRY_BLOCKED_NON_IDEMPOTENT` | The connection dropped, and the tool may change data. | Check the result. For read-only tools, set `side_effects: false`. |
| `order.status` is empty. | The first text block is not the JSON you expect. | Return the JSON object first. |
| The name is rejected. | It has more than 64 characters or starts with a digit. | Change the server name. |

---

{{related}}

- [Connect an HTTP API as a tool](/agent-platform/abl/how-to/connect-http-api-tool)
- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Require tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation)
- [Inspect tool traces](/agent-platform/abl/how-to/inspect-tool-traces)
- [MCP tool reference](/agent-platform/abl/reference/tools#mcp-tools)
