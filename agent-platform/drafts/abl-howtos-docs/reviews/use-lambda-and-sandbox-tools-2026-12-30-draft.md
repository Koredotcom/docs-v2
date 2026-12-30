---
title: How to run custom code or call AWS Lambda
sidebarTitle: Code tools and Lambda
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

For custom code, create a **Code Tool** in Studio. For AWS Lambda, create an **HTTP** tool that calls the function URL or API Gateway.

<Warning>
`type: lambda` is deprecated. The agent does not compile.
</Warning>

| You need | Use |
| -------- | --- |
| A short calculation or data change | Code Tool |
| An existing Lambda function | HTTP tool |
| Secrets, config values, or a private library | HTTP tool to your own service |

## Create a code tool

1. On the **Tools** page, click **New Tool** and select **Code Tool**. If it is missing, ask your workspace admin to enable code tools.
2. In **Tool Name**, enter `quote_shipping`.
3. In **Runtime**, select **JavaScript (Node.js)** or **Python 3**.
4. Enter the code and add the parameters `weight_kg` and `country`.
5. Click **Create Tool**.

<Tabs>
<Tab title="JavaScript">

```yaml
quote_shipping(weight_kg: number, country: string) -> {cost: number, currency: string}
  description: "Calculates the shipping cost"
  type: sandbox
  runtime: javascript
  code: |
    const rate = $country === "US" ? 4 : 9;
    return { cost: $weight_kg * rate, currency: "USD" };
```

</Tab>
<Tab title="Python">

```yaml
quote_shipping(weight_kg: number, country: string) -> {cost: number, currency: string}
  description: "Calculates the shipping cost"
  type: sandbox
  runtime: python
  code: |
    rate = 4 if country == "US" else 9
    return {"cost": weight_kg * rate, "currency": "USD"}
```

</Tab>
</Tabs>

## Declare it in the agent

`agents/shipping-quote.agent.abl`

```yaml
AGENT: Shipping_Quote
GOAL: "Quote the shipping cost. Ask for the weight in kg and the country code."

TOOLS:
  quote_shipping(weight_kg: number, country: string) -> {cost: number, currency: string}
    description: "Calculates the shipping cost"
    confirm: never
```

For 2.5 kg to `US`, the tool returns `{"cost": 10, "currency": "USD"}`.

Code tools count as changing data. Use `confirm: never` only for harmless code like this.

## Write the code

| Rule | JavaScript | Python |
| ---- | ---------- | ------ |
| Read an input | `$weight_kg` | `weight_kg` |
| Send the result | `return` | `return` |
| Libraries | Such as `axios`, `node-fetch`, `url`. No `fs`. | Such as `json`, `math`, `requests`. No `os`, `open`, `eval`, or `exec`. |

- **Always `return`.** Without it, the result is `null` and the call still succeeds.
- `console.log` goes to logs, not to the result.
- Code gets no secrets or config values. `{{config.NAME}}` stays as literal text.
- Never paste a key into the code.

Set limits in the code tool's advanced settings.

| Limit | Default | Range |
| ----- | ------- | ----- |
| Timeout | See below | 100 to 60000 ms |
| Memory | 128 MB | 128 to 512 MB |

Studio shows a `5000` ms timeout but does not save that default. The agent's [tool timeout](/agent-platform/abl/how-to/handle-tool-failures#set-the-timeout) then applies, `30000` ms unless you change it. To set a limit on the tool, enter a different number.

Code can be up to 256 KB.

## Call AWS Lambda

1. Expose the function with a function URL or API Gateway.
2. In **Settings** > **Config Variables**, add `QUOTE_FUNCTION_URL`, and `QUOTE_API_KEY` as a secret.
3. Create an [HTTP tool](/agent-platform/abl/how-to/connect-http-api-tool) with method `POST`. Under **Headers**, add the key. Under **Request Body**, select **All parameters (auto)**.

```yaml
quote_shipping(weight_kg: number, country: string) -> {cost: number, currency: string}
  description: "Calculates the shipping cost"
  type: http
  endpoint: "{{config.QUOTE_FUNCTION_URL}}"
  method: POST
  headers:
    X-API-Key: "{{config.QUOTE_API_KEY}}"
  body_mode: auto
```

The function receives `{"weight_kg": 2.5, "country": "US"}` and the key in `X-API-Key`. Return JSON. Your gateway or function must check the key.

The agent declaration stays the same as for the code tool. Keep `confirm: never` only if the function changes nothing.

### When the function fails

| Failure | What the agent gets |
| ------- | ------------------- |
| HTTP 4xx or 5xx from the function or gateway, including a gateway timeout | A failed call with `statusCode`, `body`, and `is_error: true`. |
| No reply within the tool timeout | `TOOL_TIMEOUT`. The function may still finish. |

In a `FLOW`, route both with `ON_FAILURE`. See [Handle tool failures](/agent-platform/abl/how-to/handle-tool-failures).

## Check it

1. Open the tool, go to **Testing**, and click **Run Test**.
2. Confirm that the result has the fields in your signature, and is not `null`.
3. Test a bad input and confirm that the call fails.

## Production checklist

- Keys are secret config variables, never text in code or in a tool.
- Every environment has each config variable.
- The function or gateway rejects a request with no valid key.
- Every write asks first: `confirm` for model calls, an [ask step](/agent-platform/abl/how-to/require-tool-confirmation#confirm-in-a-flow) in a `FLOW`.
- Every `FLOW` call has an `ON_FAILURE` path.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| `uses deprecated Lambda type` | The agent has `type: lambda`. | Use an HTTP tool. |
| `TOOL_CODE_EXECUTION_DISABLED` | Code tools are off for the workspace. | Ask your admin. |
| The result is `null`. | No `return`. | Add one. |
| `weight_kg is not defined` | JavaScript input without `$`. | Use `$weight_kg`. |
| `Python Code Tools cannot import "os"` | Python blocks the module. | Remove it. |
| `TOOL_CODE_ERROR` | The code raised an error or used a blocked feature. | Fix it. See [Inspect tool traces](/agent-platform/abl/how-to/inspect-tool-traces). |
| `TOOL_TIMEOUT` | The code or function ran too long. It may have already run. | Raise the timeout, or make the work faster. |
| Lambda: `statusCode` 401 or 403 | The key is missing or wrong. | Check `QUOTE_API_KEY` and the header name. |
| Lambda: `statusCode` 5xx | The function or gateway failed or timed out. | Check the function logs. |

---

{{related}}

- [Connect an HTTP API as a tool](/agent-platform/abl/how-to/connect-http-api-tool)
- [Handle tool failures](/agent-platform/abl/how-to/handle-tool-failures)
- [Require tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation)
- [Tools reference](/agent-platform/abl/reference/tools)
