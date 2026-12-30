---
title: How to call an AWS Lambda function
sidebarTitle: Lambda tools
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

For AWS Lambda, create an **HTTP** tool that calls the function URL or API Gateway.

<Warning>
`type: lambda` is deprecated. The agent does not compile.
</Warning>

## Set up the tool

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

Keep `confirm: never` only if the function changes nothing.

### When the function fails

| Failure | What the agent gets |
| ------- | ------------------- |
| HTTP 4xx or 5xx from the function or gateway, including a gateway timeout | A failed call with `statusCode`, `body`, and `is_error: true`. |
| No reply within the tool timeout | `TOOL_TIMEOUT`. The function may still finish. |

In a `FLOW`, route both with `ON_FAILURE`. See [Handle tool failures](/agent-platform/abl/how-to/handle-tool-failures).

## Check it

1. Open the tool, go to **Testing**, and click **Run Test**.
2. Confirm that the result has the fields in your signature.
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
| `TOOL_TIMEOUT` | The function ran too long. It may have already run. | Raise the timeout, or make the work faster. |
| `statusCode` 401 or 403 | The key is missing or wrong. | Check `QUOTE_API_KEY` and the header name. |
| `statusCode` 5xx | The function or gateway failed or timed out. | Check the function logs. |

---

{{related}}

- [Connect an HTTP API as a tool](/agent-platform/abl/how-to/connect-http-api-tool)
- [Handle tool failures](/agent-platform/abl/how-to/handle-tool-failures)
- [Require tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation)
- [Tools reference](/agent-platform/abl/reference/tools)
