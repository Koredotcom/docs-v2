---
title: How to define shared tools in tools.abl files
sidebarTitle: Shared tool files
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Put several tool definitions in a `tools/<name>.tools.abl` file and import it into your project. Each signature becomes a project tool that any agent in the project can use.

An agent cannot import the file. It names each tool in its own `TOOLS` section.

## Write the tool file

Save this as `tools/orders.tools.abl`.

```yaml
TOOLS:
  base_url: "https://api.example.com/v1"
  timeout: 5000
  headers:
    Authorization: "Bearer {{config.ORDERS_TOKEN}}"
    X-Client: "support-agents"

  get_order(order_id: string) -> {status: string, total: number}
    type: http
    description: "Get one order"
    endpoint: "/orders/{order_id}"
    method: GET
    params:
      order_id:
        description: "Order ID, such as A100"

  cancel_order(order_id: string) -> {status: string}
    type: http
    description: "Cancel an order"
    endpoint: "/orders/{order_id}/cancel"
    method: POST
    timeout: 9000
    confirm: always
    params:
      order_id:
        description: "Order ID, such as A100"
```

Replace the URL with your API. In **Settings** > **Config Variables**, add `ORDERS_TOKEN` as a secret. To use a profile instead, see [auth profiles for tools](/agent-platform/abl/how-to/use-tool-auth-profiles).

## Shared defaults

Write defaults above the first signature. Import copies them into each HTTP tool.

| Default | Effect |
| ------- | ------ |
| `base_url` | Goes before a relative `endpoint`. Not added to a full URL or to an endpoint that contains `{{`. |
| `auth`, `timeout`, `retry`, `retry_delay`, `rate_limit` | Used when the tool does not set the key. |
| `headers` | Merged by name. The tool's header wins. |

`retry_policy` is **not** copied. Write it on each tool that needs it.

## Import the file

1. Export your project: `artemis-platform-cli export --output ./my-project`.
2. Add the file to `./my-project/tools/`.
3. Preview: `artemis-platform-cli import ./my-project --dry-run`. Check that nothing is removed by mistake.
4. Import: `artemis-platform-cli import ./my-project`. If the preview lists warnings, add `--acknowledge-warnings`.

Import reads only `tools/*.tools.abl` files. A `.tools.abl` file at the root of the folder is moved to `tools/`. Export writes one file for each project tool, so your grouped file comes back split.

## Use the tools in agents

Repeat the signature and description of each tool the agent needs.

```yaml
AGENT: Order_Status
GOAL: "Tell the customer the status of an order."

TOOLS:
  get_order(order_id: string) -> {status: string, total: number}
    description: "Get one order"
```

```yaml
AGENT: Order_Cancel
GOAL: "Cancel an order when the customer asks."

TOOLS:
  get_order(order_id: string) -> {status: string, total: number}
    description: "Get one order"

  cancel_order(order_id: string) -> {status: string}
    description: "Cancel an order"
```

The name links the agent to the project tool. A name with no project tool is an error: `Tool 'x' not found in project`.

## What wins

| Setting | Source |
| ------- | ------ |
| Endpoint, method, headers, auth, timeout | Project tool only. |
| `auth_profile` | Project tool. An agent can add one only when the tool names none. |
| Description, parameter names, types, required, enum | Project tool. The agent's version is ignored. A different name, type, return type, or description gives warning `W721`. |
| Parameter default and value source | Agent, when it sets one. |
| `confirm`, `on_result`, `on_error`, `store_result`, `effect` | Agent, when it sets one. The agent's block replaces the tool's whole block. |
| `MODEL_CONTEXT` | Agent only. In a tool file it has no effect. |

An agent's `confirm: never` turns off the tool's `confirm: always`. Review agent `TOOLS` sections for it.

## Change one tool later

Put the one tool in its own file, without the `TOOLS:` line, defaults, or indent. Write a full URL.

```yaml
get_order(order_id: string) -> {status: string, total: number}
  type: http
  description: "Get one order"
  endpoint: "https://api.example.com/v1/orders/{order_id}"
  method: GET
  timeout: 5000
  headers:
    Authorization: "Bearer {{config.ORDERS_TOKEN}}"
    X-Client: "support-agents"
```

```bash
artemis-platform-cli tools update get_order --file ./get_order.tools.abl
```

The command replaces the whole definition. A grouped file with `TOOLS:` is rejected.

<Warning>
Saving a tool from the Studio form, or creating one with `tools create --file`, can drop `confirm`, `immutable`, `consent_*`, `compaction`, and a parameter's session `value`. Use import or `tools update` for tools that need them, or set [`confirm` in the agent](/agent-platform/abl/how-to/require-tool-confirmation).
</Warning>

## Verification

1. In Studio, open the tool list. Check that `get_order` and `cancel_order` exist.
2. Open `get_order`. Check the full endpoint and the headers.
3. Ask `Order_Status` for an order. The trace shows one `get_order` call.
4. Ask `Order_Cancel` to cancel it. The agent asks first.

## Production readiness checklist

- Each tool has one definition in one file.
- Each tool has `type`, a description, and parameter descriptions.
- Each write tool has `confirm`.
- No secrets are typed into the file.
- Every environment has `ORDERS_TOKEN`.
- You ran the import preview before the import.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| `Tool 'x' not found in project` | Not imported, or the names differ. | Import the file, or correct the name. |
| The agent has no tool, and no error | The `TOOLS` section has a `file:` line. It is ignored. | Write the signature. |
| `E720: 'FROM...USE' syntax has been removed` | Old import syntax. | Write the signature. |
| `E720: Implementation property 'endpoint' not allowed` | Binding keys in an agent. | Move them to the tool file. |
| Warning `W721` | The agent's signature or description differs from the project tool. | Copy them from the tool. |
| Your API rejects the token | `ORDERS_TOKEN` is missing or wrong. A missing variable sends an empty token. | Add it for that environment. |
| Retries do not happen | `retry_policy` was a file default. | Set it on the tool. |

---

{{related}}

- [Connect an HTTP API as a tool](/agent-platform/abl/how-to/connect-http-api-tool)
- [Design tool parameters and return values](/agent-platform/abl/how-to/design-tool-parameters-and-returns)
- [Require confirmation before side-effecting tools](/agent-platform/abl/how-to/require-tool-confirmation)
- [Tools reference](/agent-platform/abl/reference/tools)
