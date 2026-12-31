---
title: How to map tool results into session variables
sidebarTitle: Map tool results
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Add `on_result: set:` to a tool. Each line copies one value from the result into a session variable, for calls by the model and by a `FLOW` step.

## Minimal example

Before you run it, add `get_order` as a [project tool](/agent-platform/abl/how-to/define-shared-tool-files).

```yaml
AGENT: Order_Tracker
GOAL: "Track an order."

MEMORY:
  session:
    - order_status
    - order_city
    - order_problem

TOOLS:
  get_order(order_id: string) -> object
    description: "Get one order"
    on_result:
      set:
        order_status: result.status
        order_city: result.shipping.city
        order_problem: null
    on_error:
      set:
        order_status: null
        order_city: null
        order_problem: "lookup failed"
```

For `{"status": "shipped", "shipping": {"city": "Pune"}}`, the agent stores `shipped` and `Pune`.

## Write the mapping

| Goal | Line |
| ---- | ---- |
| A field | `order_status: result.status` |
| A nested field or list item | `first_sku: result.items[0].sku` |
| A calculation | `double_total: result.total * 2` |
| Joined text | `label: 'Order ' + result.status` |
| A call argument | `asked_id: input.order_id` |
| Fixed text | `phase: "done"` |
| Clear a value | `order_status: null` |

- Do not wrap an expression in double quotes. It is stored as that text.
- A missing path removes the variable.
- Declare a variable under `MEMORY: session:` if the model must see it on later turns. Add `MODEL_VISIBLE: false` to hide it.

## Which block runs

| The reply | Block |
| --------- | ----- |
| A normal result, including `status: "declined"` | `on_result` |
| `success: false` | **`on_result`** |
| A non-empty `error` field | `on_error` |
| HTTP 4xx or 5xx from an HTTP tool | `on_error` |
| A timeout or other thrown error | `on_error` |

Test the status yourself. Do not assume `on_result` means the action worked.

What `on_error` can read depends on the failure:

| Failure | Read |
| ------- | ---- |
| HTTP 4xx or 5xx | `result.statusCode` and `result.body`. `result.error` is empty. |
| Thrown error or `error` field | `result.error`. |

`error.message` stores nothing.

A failed call does not undo earlier values. Clear them in `on_error`, as in the example.

## Branch on the result

Use `do:` with `IF` and `ELSE`. Write each assignment as `name: value`.

```yaml
on_result:
  do:
    - IF: result.status == "shipped"
      SET:
        phase: "moving"
    - ELSE:
      SET:
        phase: "waiting"
```

`do:` blocks can also respond, call another tool, or hand off. See [result transformation](/agent-platform/abl/reference/tools#result-transformation).

## Choose where to put it

| Place | Applies to |
| ----- | ---------- |
| Project tool (`.tools.abl`) | Every agent that uses the tool. |
| Agent `TOOLS` | This agent only. It replaces the tool's whole `on_result` or `on_error` block. |

## Map in a FLOW step

Name the result with `AS`, then use `SET`.

```yaml
AGENT: Order_Check
GOAL: "Report an order status."

TOOLS:
  get_order(order_id: string) -> object
    description: "Get one order"

FLOW:
  entry_point: fetch

  steps:
    - fetch

  fetch:
    REASONING: false
    CALL: get_order
      WITH:
        order_id: "A100"
      AS: order
    ON_SUCCESS:
      SET:
        order_status = order.status
      RESPOND: "Your order is {{order_status}}."
      THEN: COMPLETE
    ON_FAILURE:
      RESPOND: "I cannot check the order now."
      THEN: COMPLETE
```

- Without `AS`, each top-level result field becomes a variable, such as `status`. It can overwrite a variable with the same name.
- The tool's `on_result` also runs on a `FLOW` call. It can run for a reply that the step treats as a failure, such as `success: false`.
- To route on a result, see [ON_RESULT](/agent-platform/abl/how-to/branch-with-on-result).

## The automatic copy

Without `on_result: set:`, the whole result is kept as `last_<tool>_result`, and the model sees it on later turns.

| Tool settings | `last_get_order_result` |
| ------------- | ----------------------- |
| None | Kept. |
| `on_result: set:` | Not kept. |
| `on_result: set:` and `store_result: true` | Kept. |
| `store_result: false` | Not kept. |

A `do:` block alone does not change this default.

## Hide fields from the model

`on_result` does not remove fields from the result the model reads now. Add `MODEL_CONTEXT` in the **agent's** `TOOLS` entry.

```yaml
TOOLS:
  get_order(order_id: string) -> object
    description: "Get one order"
    MODEL_CONTEXT:
      FIELDS: [status]
```

`MODEL_CONTEXT` in a project tool file has no effect.

## Verification

Point `get_order` at a test endpoint.

| Test reply | Expected |
| ---------- | -------- |
| Status and city | Both stored. |
| No `shipping` object | `order_city` is gone. |
| HTTP 500 after a good call | Both cleared. `order_problem` set. |
| `success: false` | `on_result` runs. |

Check the session variables in the trace after each call.

## Production readiness checklist

- `on_error` clears every value that `on_result` sets.
- Status values are tested, not assumed.
- Sensitive fields are not mapped, or use `MODEL_VISIBLE: false`.
- `store_result` is set on purpose.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| A variable holds `result.status` as text | The expression is in quotes. | Remove the quotes. |
| The model does not know the value | The variable is not declared. | Add it to `MEMORY: session:`. |
| `last_<tool>_result` is gone | You added `on_result: set:`. | Add `store_result: true`. |
| Old values remain after an error | No clear in `on_error`. | Set them to `null`. |
| No error message after HTTP 4xx or 5xx | `result.error` is empty for these. | Read `result.body`. |
| A `do:` `SET` does nothing in a project tool | It uses `name = value`. | Use `name: value`. |

---

{{related}}

- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [Route by tool result or memory](/agent-platform/abl/how-to/route-by-tool-result-or-memory)
- [Design tool parameters and return values](/agent-platform/abl/how-to/design-tool-parameters-and-returns)
- [Result compaction reference](/agent-platform/abl/reference/tools#result-compaction)
