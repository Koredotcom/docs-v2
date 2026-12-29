---
title: How to set, clear, and transform session variables in a flow
sidebarTitle: Manage flow variables
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#flow-control-and-deterministic-conversation-design)</Badge>

Use these step actions to change session variables without the model:

| To | Use | Example |
| -- | --- | ------- |
| Store or calculate a value | `SET` | `searches = searches + 1` |
| Remove a value or reset it to its default | `CLEAR` | `CLEAR: [budget]` |
| Filter, reshape, sort, or cut a list | `TRANSFORM` | `TRANSFORM: rooms AS room INTO offers` |

## Working example

The agent asks for a budget, searches rooms, and shows the two cheapest matches.

`search_rooms` needs a tool binding in the project, for example an HTTP tool. It must return `rooms`, a list of objects with `name` (text) and `price` (number).

`agents/room-finder.agent.abl`

```yaml expandable=true
AGENT: Room_Finder
GOAL: "Show rooms that fit the caller's nightly budget."

TOOLS:
  search_rooms(city: string) -> {rooms: object[]}
    description: "List rooms in a city with a name and a nightly price"
    confirm: never

FLOW:
  entry_point: start

  steps:
    - start
    - ask_budget
    - search
    - shortlist
    - show
    - unavailable

  start:
    REASONING: false
    SET:
      city = "Lisbon"
      searches = 0
    THEN: ask_budget

  ask_budget:
    REASONING: false
    GATHER:
      - budget:
          type: number
          prompt: "What is your highest price per night?"
    THEN: search

  search:
    REASONING: false
    SET:
      searches = searches + 1
    CALL: search_rooms
      WITH:
        city: city
      AS: result
    ON_FAILURE:
      THEN: unavailable
    THEN: shortlist

  shortlist:
    REASONING: false
    CLEAR: [offers]
    SET:
      rooms = COALESCE(result.rooms, [])
    TRANSFORM: rooms AS room INTO offers
      FILTER: room.price <= budget
      MAP:
        title: UPPER(room.name)
        price: room.price
      SORT_BY: price ASC
      LIMIT: 2
    THEN: show

  show:
    REASONING: false
    SET:
      offer_count = LENGTH(offers)
    RESPOND: "Search {{searches}} in {{city}}: rooms found: {{offer_count}}. {{#each offers}}{{title}} at {{price}}. {{/each}}Say 'change' for a new budget, or 'done'."
    ON_INPUT:
      - IF: input contains "change"
        CLEAR: [budget]
        THEN: ask_budget
      - ELSE:
        RESPOND: "Goodbye."
        THEN: COMPLETE

  unavailable:
    REASONING: false
    RESPOND: "Room search is not available. Please try again later."
    THEN: COMPLETE
```

With rooms priced 180, 90, 120, and 70, a budget of `150` returns:

```text
Search 1 in Lisbon: rooms found: 2. ATTIC at 70. GARDEN at 90. Say 'change' for a new budget, or 'done'.
```

Say `change`, and `CLEAR` removes `budget` so the agent asks again. A budget of `80` returns one room.

## Order inside a step

| Order | Action | Runs |
| ----- | ------ | ---- |
| 1 | `CLEAR` | When the flow enters the step. |
| 2 | `SET` | When the flow enters the step. Lines run top to bottom. |
| 3 | `LOG`, `DO` | When the flow enters the step. |
| 4 | `GATHER` or `CALL` | Collects input or calls the tool. |
| 5 | `TRANSFORM` | After `CALL`. It does not run if an [`ON_RESULT`](/agent-platform/abl/how-to/branch-with-on-result) branch matches. |
| 6 | `RESPOND` | After `TRANSFORM`. |

- A `SET` cannot read the `CALL` result or `TRANSFORM` output of its own step. Read them in the next step, as `show` does.
- A reply that keeps the flow on the same step does not run `CLEAR` or `SET` again. A new entry, such as a loop back, does.
- `CLEAR` and `SET` in an [`ON_INPUT` branch](/agent-platform/abl/how-to/branch-with-on-input) run when the branch matches.

## SET

Write one `variable = expression` per line, or one on the same line: `SET: status = "open"`.

```yaml
SET:
  status = "pending"
  attempts = COALESCE(attempts, 0) + 1
  total = TO_NUMBER(price_text) + TO_NUMBER(tax_text)
  label = "Order {{order_id}}"
```

<Warning>
These mistakes give no parse error:

- Lines that start with `-`, or `SET: { ... }`, set nothing.
- A blank line ends the block. The lines after it do not run.
- A `#` comment after a value becomes part of the value.
</Warning>

| You write | Stored value |
| --------- | ------------ |
| `"open"` | The text `open`. |
| `open` (no quotes) | The variable `open` if it exists. Otherwise the text `open`. Quote text. |
| `"Order {{order_id}}"` | Text with the placeholder filled in. |
| `{{count}} + 1` | The text `2 + 1`, not `3`. Write `count + 1`. |
| `email IS SET` | The text `email IS SET`. Use `IS SET` in conditions only. |

### Built-in functions

| Purpose | Common functions |
| ------- | ---------------- |
| Text | `UPPER`, `LOWER`, `TRIM`, `REPLACE`, `SUBSTRING`, `SPLIT`, `JOIN`, `MASK` |
| Numbers | `ADD`, `SUB`, `ROUND`, `TO_NUMBER`, `FORMAT_CURRENCY` |
| Defaults | `COALESCE`, `FIRST_NON_EMPTY` |
| Lists and length | `LENGTH` |
| Date and ID | `NOW`, `FORMAT_DATE`, `UNIQUE_ID` |

- Function names are uppercase. `upper(name)` gives no value.
- `ADD` joins text: `ADD("2", "3")` gives `23`. `SUB` with text gives no value. Convert text with `TO_NUMBER` first.
- For signatures, see the [function reference](/agent-platform/abl/reference/expressions-and-functions#built-in-function-reference).

### When an expression fails

If an expression cannot be evaluated, such as text plus a number, `SET` removes the variable's old value. The conversation continues, and the trace records `set_expression_not_evaluated`.

### Show calculated values

`RESPOND` accepts variable paths and `{{#each}}`, not functions such as `{{LENGTH(offers)}}`. The agent fails validation. Calculate with `SET` first, as `offer_count` does.

## CLEAR

```yaml
CLEAR: [budget, offers]
```

- `CLEAR: budget, offers` also works.
- A variable with an `INITIAL_VALUE` returns to that value, even if it is `READONLY`.
- A dotted path such as `order.note` removes only that field.
- A cleared `GATHER` field is asked again when the flow re-enters its step.

<Warning>Write `CLEAR` on one line. A `-` list, or brackets split across lines, gives no error and clears nothing.</Warning>

## TRANSFORM

```yaml
TRANSFORM: rooms AS room INTO offers
  FILTER: room.price <= budget
  MAP:
    title: UPPER(room.name)
    price: room.price
  SORT_BY: price ASC
  LIMIT: 2
```

The parts run in this order: `FILTER`, `MAP`, `SORT_BY`, `LIMIT`. All four are optional.

| Rule | Detail |
| ---- | ------ |
| Field names | `FILTER` and `MAP` read the source item (`room.price`). `SORT_BY` reads the output field (`price`). The default order is `ASC`. |
| `MAP` | Keeps only the fields you list. |
| Names | The source and target must be plain names. `result.rooms` does not work: copy it with `SET` first. |
| Form | Use the one-line header. With separate `SOURCE:`, `AS:`, and `INTO:` lines, `TRANSFORM` does not run. The parser reports `AS: must be nested under CALL:`. |
| Blank lines | A blank line ends the block. The parts after it do not apply. |
| Count | Use one `TRANSFORM` per step. |
| Source not a list | `TRANSFORM` does not run, and the target keeps its old value. `CLEAR` the target first. |

A dotted source gives a validation warning. A dotted target or a blank line gives no error. If the output is wrong or missing, check these rules.

## Missing, null, and empty values

Results in an `ON_INPUT` condition:

| `x` is | `x IS SET` | `x == null` | `x == ""` |
| ------ | ---------- | ----------- | --------- |
| Missing or cleared | False | True | False |
| `null` | False | True | False |
| Empty text `""` | True | False | True |

- A `null` field in a tool result behaves differently: `r.x IS SET` is true. See [Branch with ON_RESULT](/agent-platform/abl/how-to/branch-with-on-result).
- For a default, use `COALESCE(x, "none")`. To also replace empty text, use `FIRST_NON_EMPTY(x, "none")`.
- `LENGTH` of a missing value gives no value. Use `COALESCE(list, [])`.
- A missing `{{x}}` shows as empty text. A missing list in `{{#each}}` can show the raw template to the user.

## Where values live

| Value | Scope |
| ----- | ----- |
| `SET`, `GATHER`, `TRANSFORM`, and `CALL ... AS` values | The current session. |
| [Persistent memory](/agent-platform/abl/reference/memory-and-constraints#persistent-variables) | Across sessions. |
| Another agent | [Pass the fields you need](/agent-platform/abl/how-to/pass-fields-between-agents). |

To stop the model from changing a variable in reasoning steps, declare it `READONLY: true`. `SET` can still write it. See [session variables](/agent-platform/abl/reference/memory-and-constraints#session-variables).

## Check your flow

1. Test with a match, no match, and a failed tool call.
2. Test a tool response without the list.
3. In the trace, check `dsl_set` for values and `dsl_transform` for input and output counts. `dsl_transform_skipped` means the source was not a list.

---

{{related}}

- [Define FLOW steps and the entry point](/agent-platform/abl/how-to/define-flow-steps-and-entry)
- [Branch on user input with ON_INPUT](/agent-platform/abl/how-to/branch-with-on-input)
- [Handle tool success and failure](/agent-platform/abl/how-to/handle-tool-success-and-failure)
- [SET reference](/agent-platform/abl/reference/flow#set)
