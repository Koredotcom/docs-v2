---
title: How to design tool parameters and return values
sidebarTitle: Tool parameters and returns
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Design parameters in the [project tool](/agent-platform/abl/how-to/define-shared-tool-files): types in the signature, descriptions and limits under `params:`. The model sees each parameter's name, type, description, allowed values, and default.

## Minimal example

Tool file:

```yaml
TOOLS:
  find_rooms(city: string, room_type: string, nights: number, note?: string) -> {count: number}
    type: http
    description: "Find free rooms"
    endpoint: "https://api.example.com/rooms"
    method: GET
    params:
      city:
        description: "City name, such as Pune"
      room_type:
        description: "Room type the guest asked for"
        enum: single, double
      nights:
        description: "Number of nights"
        default: 1
      note:
        description: "Special request in the guest's words"
```

Agent:

```yaml
AGENT: Room_Search
GOAL: "Find a room for the guest."

TOOLS:
  find_rooms(city: string, room_type: string, nights: number, note?: string) -> {count: number}
    description: "Find free rooms"
```

The model must supply `city` and `room_type`. It can leave out `nights`, which is sent as `1`, and `note`, which is not sent.

## Required, optional, and default

| You write | Model must supply it | Value sent when left out |
| --------- | -------------------- | ------------------------ |
| `name: string` | Yes | The call does not run. |
| `name?: string` | No | Nothing. |
| `default:` under `params:` | No | The default. |
| `name: number = 1` in the **agent** signature | No | `1`. It overrides the tool's default. |
| `name: number = 1` in the **tool** signature | No | Nothing. The `= 1` is not sent. |

`required:` under `params:` has no effect in a project tool. Use `?`.

## Types

| Type | Checked before the call |
| ---- | ----------------------- |
| `string` | Must be text. |
| `number`, `integer` | `"3"` becomes `3`. `"three"` is rejected. |
| `boolean` | `"true"` and `"false"` are converted. `"yes"` is rejected. |
| `object` | Must be an object. JSON text is parsed. |
| `array` | Must be a list. JSON text is parsed. |
| `date`, `string[]`, other words | Not checked. |

To check list items, use `array` with a `schema`, not `string[]`.

## Objects and lists

Describe nested fields with a JSON `schema` in the project tool.

```yaml
TOOLS:
  search_hotels(filter: object, amenities: array) -> {count: number}
    type: http
    description: "Search hotels"
    endpoint: "https://api.example.com/hotels/search"
    method: POST
    effect: read_only
    params:
      filter:
        description: "Search filter"
        schema: '{"type":"object","properties":{"city":{"type":"string"},"max_price":{"type":"number"}},"required":["city"]}'
      amenities:
        description: "Amenities the guest wants"
        schema: '{"type":"array","items":{"type":"string"}}'
```

Do not write `filter: {city: string, max_price: number}` in a project tool signature. It splits into two broken parameters.

Use the key `params:`. A project tool ignores `parameters:`.

## Values the model must not choose

Set a `source` and the model never sees the parameter. A value the model sends for it is dropped.

```yaml
TOOLS:
  get_statement(month: string, account_ref: string, channel: string) -> object
    type: http
    description: "Get a statement"
    endpoint: "https://api.example.com/statements"
    method: GET
    params:
      month:
        description: "Month as YYYY-MM"
      account_ref:
        source: runtime
        value: account_id
        hidden: true
      channel:
        source: config
        default: "chat"
    context_access:
      read: [account_id]
```

| `source` | Value comes from |
| -------- | ---------------- |
| `runtime` | The session value named in `value`. |
| `config` | The `default` text. |
| `expr` | The expression in `value`, such as `context.nights + 1.0`. |

List every session key the tool reads in `context_access.read`. In the agent, stop the model from seeing or changing the key:

```yaml
MEMORY:
  session:
    - NAME: account_id
      TYPE: string
      MODEL_VISIBLE: false
      READONLY: true
```

Fill the key from a trusted step, such as an [identity lookup at start](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start). If a required sourced value is missing, the call does not run. For the other sources, see [parameter sources](/agent-platform/abl/reference/tools#parameter-enrichment-and-sources).

## Bad values

| The model sends | Result |
| --------------- | ------ |
| No value for a required parameter | No call. The model is told what is missing. |
| A wrong type | No call. The model gets the error. |
| A value outside `enum` | No call. The model gets the allowed values. |
| A parameter you did not declare | Sent anyway, by default. Ignore or reject unknown fields in your API. |

Check important limits in your API or with [constraints](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

## Return values

Write the return as `{field: type}`, `Type[]`, or a single type. It documents the tool. The model does not see it, and the result is not checked against it.

- Say what the tool returns in `description` if the model needs to know before it calls.
- To check or keep a result field, [map the result](/agent-platform/abl/how-to/map-tool-results).

## Verification

| Ask | Expected |
| --- | -------- |
| "A double room in Pune" | `room_type: "double"`, `nights: 1`, no `note`. |
| "A suite in Pune" | No call with `suite`. |
| "A room" | The agent asks for the city or room type. |

Check the arguments of each tool call in the trace. Model choices vary, so repeat each test.

## Production readiness checklist

- Every parameter has a description.
- Fixed choices use `enum`.
- Account and tenant IDs come from a `source`, not from the model.
- Nested fields have a `schema`.
- Your API validates every value again.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| `description`, `enum`, or `default` is missing | `parameters:` in the project tool, or the text is only in the agent. | Use `params:` in the tool. |
| A default is not sent | It is `= value` in the tool signature. | Use `default:` under `params:`. |
| `is not valid signature syntax` | A description inside the signature. | Move it to `params:`. |
| `TOOL_PARAM_CONTEXT_KEY_NOT_READABLE` | The key is not in `context_access.read`. | Add it. |
| Warning `W721` | Agent and tool signatures or descriptions differ. | Make them match. |

---

{{related}}

- [Define shared tools in tools.abl files](/agent-platform/abl/how-to/define-shared-tool-files)
- [Map tool results into session variables](/agent-platform/abl/how-to/map-tool-results)
- [Collect sensitive and PII fields](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Parameter syntax reference](/agent-platform/abl/reference/tools#parameter-syntax)
