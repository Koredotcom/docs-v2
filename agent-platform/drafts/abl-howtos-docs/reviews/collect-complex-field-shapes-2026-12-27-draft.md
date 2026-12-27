# Collect lists, ranges, preferences, and attachments

Use this pattern when one value is not enough: a list of items, a low and high range, or a file the customer uploads.

## Concept

A `GATHER` field holds one scalar by default. Three properties change its shape. A separate construct handles files.

| You need | Use | Stored shape |
| -------- | --- | ------------ |
| Several items | `list: true` | An array |
| A low and a high | `range: true` | An object with `low`, `high`, or both |
| A choice from a fixed set | `options`, or `entity_ref` | One of the values |
| Preferences | See [Preferences](#preferences) | Not a gather shape |
| A file or image | `AWAIT_ATTACHMENT` in a `FLOW` step | The attachment ID, as text |

Use only one shape property on a field. A field with both `list` and `range` compiles without a warning, and the list wins.

Write `list: true` and `range: true` in lowercase. `yes` and `True` read as `false` without an error.

## Minimal working example

A hotel search collects a nightly budget range, a list of amenities, and a room type. The room type uses a reusable entity.

The search tool is a project-local assumption. Bind it to your hotel search service in Project Tools.

`agents/hotel-search.agent.abl`

```yaml
AGENT: HotelSearch
GOAL: "Collect hotel search criteria: nightly budget range, amenities, and room type."

EXECUTION:
  inline_gather: true

ENTITIES:
  room_type:
    TYPE: enum
    VALUES: [single, double, suite]
    SYNONYMS:
      single: [solo, one bed]
      double: [two beds, twin]

TOOLS:
  search_hotels(budget_low: number = null, budget_high: number = null, amenities: string = null, room_type: string = null) -> {results: array}
    description: "Searches hotels that match the collected criteria."
    confirm: never

GATHER:
  budget:
    type: number
    prompt: "What is your nightly budget range?"
    range: true
    strategy: llm
    semantics:
      unit: USD
  amenities:
    type: string
    prompt: "Which amenities do you need? Name as many as you like."
    list: true
    required: false
    strategy: llm
  room:
    entity_ref: room_type
    prompt: "Which room type do you want?"
  rating:
    type: enum
    options: [any, three_star, four_star, five_star]
    prompt: "What minimum star rating do you want?"
    required: false
    strategy: llm

COMPLETE:
  - WHEN: budget.low != null AND budget.high != null AND room IS SET
    RESPOND: "Noted: {{room}} room, {{budget.low}} to {{budget.high}} USD per night."
```

Keep these settings:

- `strategy: llm`. On `budget`, it stops a top-level `number`, `integer`, or `currency` range from storing only the first number. On optional fields, it lets the agent capture volunteered values.
- `inline_gather: true`. Without it, a range with one end stays that way, and the agent never completes.
- `!= null`. In `COMPLETE`, `budget.high IS SET` is true even when `high` is missing.

`COMPLETE` ends the conversation and does not call `search_hotels`. The model decides whether to call it. To guarantee a call, use `CALL` in a `FLOW` step.

Variable sources:

- `budget`, `amenities`, `room`, and `rating` are `GATHER` fields. The customer supplies them.
- `COMPLETE` reads `budget.low`, `budget.high`, and `room`.

## How it works

How each shape is stored and checked:

- A list is an array. A single value is wrapped into a one-item array. A text value is split on commas, so "pool, gym" gives two items. A semicolon does not split.
- Use `type: string` to take several items from one message. Number, date, and enum lists reject or drop them.
- A range needs at least one end, and one end fills the field. The agent does not ask for the other. The runtime accepts `low` greater than `high`.
- With `inline_gather: true`, the model can replace a stored list or range. The new value replaces the whole old one.
- An enum field accepts a value that matches an option exactly, then ignoring case, then through a synonym. It does not match approximately.
- An `entity_ref` field inherits the entity type, values, synonyms, and `sensitive` setting. A field that sets `entity_ref` with `options`, or with a `type` other than `string`, is a compile error `GATHER_ENTITY_REF_CONFLICT`. An unknown entity is a compile error `GATHER_ENTITY_REF_UNRESOLVED`.

How to read the value:

| In a template or condition | Result |
| -------------------------- | ------ |
| `{{budget.low}}` | `100` |
| `{{amenities}}` | The array as multi-line JSON, not a comma list. |
| `{{amenities[0]}}` or `{{amenities.length}}` | The first item, or the count. |
| `budget.low != null AND budget.high != null` | Tests both ends. `budget IS SET` is true with one end. In `COMPLETE`, `budget.high IS SET` is true without `high`. |
| `"pool" IN amenities` or `amenities CONTAINS "pool"` | Tests for a whole item. "swimming pool" does not match "pool". |
| `amenities IS SET` | True for an empty list. Test `amenities.length > 0`. |

A `{{#each}}` block over a list of strings prints `{{this}}` as text. It works for a list of objects, with `{{property_name}}`. There is no join filter.

How the semantics block helps:

- `temporal: future` or `past` limits a single date to one side of today. It does not check a date range.
- `lookup` checks the value against a lookup table. A near match becomes a confirmation.
- `unit` with `convert_to` converts a number in a `FLOW` step and keeps the original. Put that field alone in its step. It stays unconverted if the step is still waiting for other fields. It does not convert in a top-level `GATHER`, and it skips lists and ranges.
- `format` and `components` guide extraction only. They do not create a structured object.
- `locale` and `kore_entity_type` carry metadata and have no effect on collection.

Do not put a `validate` rule on a list or range field. The rule applies to the whole value. A list with a pattern, and a range with a range rule, reject valid answers. The same applies to a multi-select enum: an enum rule from `options` accepts one value, so a list of two options fails.

## Common variations

### Range of dates and a unit conversion in a FLOW step

A `FLOW` can convert units and collect a date range. The weight has its own step so that it converts. The `check_window` step asks again until both dates arrive. It has no attempt limit.

`agents/shipment-quote.agent.abl`

```yaml
AGENT: ShipmentQuote
GOAL: "Collect parcel weight, package types, and a travel window to quote a shipment."

TOOLS:
  quote_shipment(weight_lbs: number = null, package_types: string = null, window_start: string = null, window_end: string = null) -> {price: number}
    description: "Returns a shipping price for the collected parcel details."
    confirm: never

FLOW:
  collect_weight -> collect -> check_window -> quote -> done

  collect_weight:
    REASONING: false
    GATHER:
      - weight:
          type: number
          prompt: "How much does the parcel weigh in kg?"
          required: true
          semantics:
            unit: kg
            convert_to: lbs
    THEN: collect

  collect:
    REASONING: false
    GATHER:
      - package_types:
          type: enum
          options: [box, envelope, tube]
          prompt: "Which package type do you use?"
          required: true
      - ship_window:
          type: date
          prompt: "Between which dates can the parcel ship?"
          required: true
          range: true
          semantics:
            temporal: future
    THEN: check_window

  check_window:
    REASONING: false
    ON_RESULT:
      - IF: ship_window.low != null AND ship_window.high != null
        THEN: quote
      - ELSE:
        CLEAR: [ship_window]
        RESPOND: "Please give a start date and an end date."
        THEN: collect

  quote:
    REASONING: false
    CALL: quote_shipment
      WITH:
        weight_lbs: "{{weight}}"
        package_types: "{{package_types}}"
        window_start: "{{ship_window.low}}"
        window_end: "{{ship_window.high}}"
      AS: quote_result
      ON_FAIL:
        RESPOND: "I cannot get a quote right now. Please try again later."
        THEN: COMPLETE
    THEN: done

  done:
    REASONING: false
    RESPOND: "Your quote is {{quote_result.price}}."
```

The converter supports temperature, distance, weight, time, volume, and currency units. A pair it does not support is skipped without an error.

### Enum values

Write enum options in the block form or without quotes. A one-line list with quotes keeps the quote marks in the stored values. `validate: enum(a, b)` splits on commas. A pipe makes one value.

### Preferences

`preferences: true` compiles, but typed answers are not sorted into categories. The field does not fill `accept`, `desire`, `avoid`, and `refuse` lists. The runtime also scans each customer message for stated preferences. It saves them to memory under `preferences.accept`, `preferences.desire`, `preferences.avoid`, and `preferences.refuse` when the agent has a memory store. That scan runs on top-level `GATHER` fields only.

To keep preferences in the conversation, collect them as a `list: true` field for each category, or use `MEMORY` and `REMEMBER`.

### Attachments in a FLOW step

Use `AWAIT_ATTACHMENT` to wait for an upload. The step stores the first attachment ID in the named variable. A tool parameter named `attachment_id` is bound and checked against the available attachments.

`agents/id-upload.agent.abl`

```yaml
AGENT: IdUpload
GOAL: "Collect a photo of the customer's ID and submit it for review."

TOOLS:
  submit_id_photo(attachment_id: string = null) -> {status: string}
    description: "Submits the uploaded ID photo for review."
    confirm: never

MEMORY:
  session:
    - id_photo
      TYPE: string
      DESCRIPTION: "ID of the uploaded ID photo."

FLOW:
  start -> ask_photo -> submit -> done

  start:
    REASONING: false
    SET: id_photo = ""
    THEN: ask_photo

  ask_photo:
    REASONING: false
    AWAIT_ATTACHMENT:
      name: id_photo
      prompt: "Please upload a photo of your ID."
      category: image
      required: true
      timeout: 300
      on_timeout: skipped
    THEN: submit

  submit:
    REASONING: false
    CALL: submit_id_photo
      WITH:
        attachment_id: "{{id_photo}}"
      AS: submit_result
    THEN: done

  done:
    REASONING: false
    RESPOND: "Thanks. I received your ID photo."

  skipped:
    REASONING: false
    RESPOND: "I did not receive a photo. You can start again at any time."
```

The `SET` in the `start` step gives the compiler a producer for `id_photo`. Without it, the compiler warns that nothing produces the variable.

Rules for `AWAIT_ATTACHMENT`:

- `category` is `image`, `document`, `audio`, or `video`. A wrong category is a compile error `INVALID_AWAIT_ATTACHMENT`.
- A file of the wrong category makes the step ask again. The trace outcome is `category_mismatch`.
- With `required: true`, a text message makes the step ask again. There is no attempt limit.
- With `required: false`, a text message sets the variable to `null` and the flow moves on. A later `CALL` receives the text `"null"`.
- `timeout` is in seconds. It is checked only when the next message arrives. A file in that message is still accepted.
- After a timeout, the flow moves to the `on_timeout` step. Without `on_timeout`, the step replies that the upload timed out, then asks again.

### The ATTACHMENTS section

The `ATTACHMENTS:` section declares upload fields with a category, a size limit, allowed types, and processing flags. The keys are `prompt`, `category`, `required`, `max_size_mb`, `allowed_types`, `ocr_enabled`, `transcription_enabled`, and `key_frame_extraction`. Keys such as `allowed_mime_types` and `ocr` are ignored without an error. A category outside the four valid values is also accepted silently.

The section is a declaration only. The runtime does not read its size limit, allowed types, or processing flags. Uploads are limited by the project and tenant attachment settings: whether attachments are enabled, the maximum file size, the maximum files per session, the allowed MIME types, the PII policy, and the processing mode. Set these in the project settings for attachments. Use `AWAIT_ATTACHMENT` with a `category` to check the kind of file inside a flow.

## Verification

1. Run the validator on each file. Expect no errors and no warnings.
2. Say "Between 100 and 300 dollars, with a pool and a gym, in a double". Expect `budget.low` 100, `budget.high` 300, two amenities, and room `double`.
3. In a new session, say "at least 200, double". Expect `COMPLETE` not to fire. Then say "between 150 and 250". Expect it to fire.
4. In the shipment example, say "5 kg". Expect about 11.02 pounds in the tool call.
5. In the shipment example, give only a start date. Expect the request for both dates.
6. In the upload example, send a document when an image is required. Expect the step to ask again.
7. Wait 300 seconds, then send a text message. Expect the `skipped` reply.
8. In the trace, open the `dsl_collect` events for the extracted values. For upload outcomes, use a Studio debug chat and open the `await_attachment` decisions. Standard traces omit them.

## Production readiness checklist

- Each field uses one shape property.
- No list or range field has a `validate` rule.
- Conditions test both ends of a range with `!= null`, and test `.length` for a list.
- Top-level number ranges use `strategy: llm`.
- Each converted number has its own `FLOW` step.
- Templates do not print a raw list. They print items, or the count.
- Enum options are in the block form, or unquoted.
- Each upload step has a timeout and an `on_timeout` route.
- Upload type, size, and count limits are set in the project attachment settings and tested.
- Every tool call has an `ON_FAIL` reply. The upload example does not include one.
- Tests cover a one-item list, an empty list, a one-ended range, and a reversed range.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `list: yes` | Other languages accept it. | Write lowercase `true`. |
| Combining `list` and `range` | Both seem to apply. | Use one. |
| Adding `validate` to a list field | Validation looks harmless. | Remove it. The rule applies to the whole list. |
| Testing a range with `IS SET` | It looks like a full check. | Test `low != null` and `high != null`. |
| Expecting `preferences: true` to fill four lists | The property name suggests it. | Use list fields or `REMEMBER`. |
| Expecting unit conversion in a top-level `GATHER` | The property parses there. | Collect in a `FLOW` step. |
| Writing `allowed_mime_types` or `ocr` | Names look obvious. | Use `allowed_types` and `ocr_enabled`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| A valid list is rejected | A `validate` rule or an enum rule applies to the whole list. | Remove `validate`. For a multi-select enum, collect as `string` with `list: true`. |
| A range holds one plain number | A top-level number range has no `strategy: llm`. | Add it. |
| The agent stalls on half a range | One end fills the field. | Set `inline_gather: true`. |
| `COMPLETE` fires with one end | The condition uses `IS SET`. | Use `!= null`. |
| A range stays unset | The field also sets `list`. | The shape properties. |
| A weight is not converted | Its step also collects other fields. | Give it its own step. |
| A list prints as JSON | The template prints the whole array. | Print an item, or `.length`. |
| `{{#each}}` prints `{{this}}` | The list holds strings. | Use an index, or a list of objects. |
| An enum value is rejected | The value is not an exact or synonym match. | `options`, `SYNONYMS`, and the customer wording. |
| The compile fails with `GATHER_ENTITY_REF_CONFLICT` | `entity_ref` is set with `type` or `options`. | Remove `type` and `options`. |
| The compile warns that `id_photo` has no producer | Nothing sets the attachment variable. | Declare it in `MEMORY` and add a `SET` in an earlier step. |

## Related HowTos

- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Collect multiple fields across a natural conversation](/agent-platform/abl/how-to/collect-multiple-fields-naturally)
