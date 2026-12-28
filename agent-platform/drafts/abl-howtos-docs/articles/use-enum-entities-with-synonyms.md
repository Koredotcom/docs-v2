# Use enum entities with synonyms

Use this pattern when the customer can say one choice in many ways and the agent must store one canonical value.

## Concept

An enum entity lists the allowed values. Synonyms map the customer's own words to those values. The runtime stores the canonical value, with the spelling from `VALUES`, no matter which phrase the customer used.

Matching is strict and has three steps:

1. An exact match on a value.
2. A case-insensitive match on a value.
3. A case-insensitive match on a synonym.

The runtime does no partial matching, but the model can map a phrase to a value:

| Setup | Effect |
| ----- | ------ |
| No `EXTRACTION_HINTS` on the entity or field | The customer must say the value or a synonym, or refer to an earlier value, such as "the previous one". |
| One or more hints | The model can map any phrase to a value. |
| `inline_gather: true` under `EXECUTION:` | The model sends the value. The runtime checks only that it is allowed. |

For strict matching, use no hints and keep `inline_gather` off.

## Minimal working example

A shipping assistant stores one of three delivery speeds. Customers say "overnight", "asap", "cheapest", and similar words.

```yaml
AGENT: Delivery_Options
GOAL: "Find out which delivery speed the customer wants and confirm it."

PERSONA: "You are a concise shipping assistant."

ENTITIES:
  delivery_speed:
    TYPE: enum
    DESCRIPTION: "How fast the customer wants the parcel to arrive."
    VALUES: [STANDARD, EXPRESS, NEXT_DAY]
    SYNONYMS:
      STANDARD: [normal, regular, slowest, cheapest]
      EXPRESS: [fast, quick, two day, 2 day]
      NEXT_DAY: [overnight, tomorrow, next day, asap]
    EXTRACTION_HINTS: ["I need it by tomorrow", "whatever is cheapest"]

GATHER:
  speed:
    ENTITY_REF: delivery_speed
    PROMPT: "Which delivery speed do you want: standard, express, or next day?"

COMPLETE:
  - WHEN: speed IS SET
    RESPOND: "Delivery set to {{speed}}."
```

Variable sources:

- `speed` is a `GATHER` field that the customer supplies.
- The entity supplies the allowed values and the synonyms. The stored value is `STANDARD`, `EXPRESS`, or `NEXT_DAY`.

The hints in this example let the model map other phrases. Remove them for strict matching.

## How it works

Write synonyms as a map. Each key is a canonical value. Each value is an inline list.

Rules for the syntax:

| You write | Result |
| --------- | ------ |
| `VALUES: [A, B]` on one line | Works. Double quotes around an item are removed. Single quotes stay. |
| `VALUES:` followed by a `- A` list | Silently empty. The enum accepts any value. |
| A trailing comment after `VALUES: [A, B]` | The list is corrupted. Put comments on their own line. |
| `SYNONYMS` key with an inline list, `A: [x, y]` | Works. Multi-word synonyms, such as `money back`, need no quotes. |
| `SYNONYMS` key followed by a block list | Silently dropped. |
| `SYNONYMS` as a flow map, `{A: [x]}` | Silently dropped. |
| A synonym key with a hyphen or a space, such as `Next-Day` | Silently skipped. Use letters, digits, and underscores. |
| Quotes around a synonym in `ENTITIES`, `["alpha one"]` | The quotes stay in the stored text, so the synonym never matches. Write it without quotes. |
| A comma inside one synonym | The synonym splits at the comma. |
| A synonym key that is not in `VALUES` | Compiles. Matching ignores it, but the model still sees its synonyms. |
| A key with different case than `VALUES`, `a` and `A` | Ignored. The key must match exactly. |
| The same synonym under two values | The first key in `SYNONYMS` wins. |

At run time:

- The stored value is the canonical spelling from `VALUES`.
- A rejected value is not stored. The agent asks again, without showing the internal error.
- The trace stage result lists each raw phrase, its value, whether it is valid, and the error.
- When two synonyms could match, the first key in `SYNONYMS` wins. There is no clarification step.

The compiler does not warn about a missing `VALUES` list, orphan synonyms, or duplicates.

## Common variations

### Enum without an entity

A single field can list its allowed values with `OPTIONS`. The field cannot declare synonyms. Use an entity when you need them. An `NLU:` entity with the same name as the field adds its synonyms without `ENTITY_REF`.

```yaml
GATHER:
  speed:
    TYPE: enum
    OPTIONS: [standard, express, next_day]
    PROMPT: "Which delivery speed do you want?"
```

This is a section snippet. A field cannot combine `OPTIONS` with `ENTITY_REF`.

### Synonyms in the NLU section

The `NLU:` section declares entities in a list form. Its synonym lists accept double quotes. A synonym key still cannot contain a hyphen or a space. It has no `EXTRACTION_HINTS`. Write `entities:` in lowercase and the keys inside it in uppercase. Use one place per entity, either `ENTITIES:` or `NLU:`.

```yaml
NLU:
  entities:
    - NAME: delivery_speed
      TYPE: enum
      VALUES: [STANDARD, EXPRESS]
      SYNONYMS:
        EXPRESS: ["fast", "two day"]
```

### Let the model map paraphrases

Add `EXTRACTION_HINTS` for phrasings that are hard to list, such as "I need it by tomorrow". One hint lets the model map any phrase to any value. For strict matching, use no hints.

## Verification

1. Run the validator. Expect no errors and no warnings.
2. Say "overnight please". Expect `speed` to fill as `NEXT_DAY`.
3. Say "the CHEAPEST one". Expect `STANDARD`.
4. Remove `EXTRACTION_HINTS`, then say "sometime this week". Expect the field to stay empty. With hints, the model can choose a value.
5. In the trace, open the extraction stage result. Check the raw phrase, the resolved value, and the `changed` flag.

## Production readiness checklist

- `VALUES` is on one line, with no trailing comment.
- Every synonym key matches a value exactly.
- Synonyms are inline lists, and none contains a quote or a comma.
- Customers' real phrases come from logs or tests, and each one maps to a value.
- Each ambiguous phrase appears under one value only.
- Tests cover an exact value, a synonym, a different case, and an unknown phrase.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `VALUES` as a block list | YAML lists look natural. | Write `VALUES: [A, B]`. |
| Quoting a multi-word synonym | Quotes seem safer. | Write it without quotes. |
| Using a hyphen in a synonym key | Value names often have hyphens. | Use underscores. |
| Expecting partial matches | The name "synonyms" suggests loose matching. | List every phrase. |
| Declaring an enum entity with no `VALUES` | The entity looks complete. | Add `VALUES`. Otherwise any text is valid. |
| Expecting hints to limit the model | Hints look like an allow list. | Remove hints. Test phrases that must be rejected. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Every phrase is accepted | `VALUES` is a block list. | The `VALUES` line. |
| Every value is rejected | A comment follows `VALUES`. | Move the comment to its own line. |
| A synonym never matches | It is quoted, in a block list, or under a key with a hyphen. | The `SYNONYMS` block. |
| A synonym never matches because of case | Its key case differs from `VALUES`. | The exact spelling in `VALUES`. |
| The value is not stored | The phrase is not a value or synonym, and the entity has no hints. | The trace stage result. |
| A phrase maps to the wrong value | The synonym is under two keys, or a hint let the model choose. | The `SYNONYMS` order and the hints. |

{{related}}

- [Define reusable entities for structured extraction](/agent-platform/abl/how-to/define-reusable-entities)
- [Normalize user language into canonical values](/agent-platform/abl/how-to/normalize-user-language)
- [Extract pattern-based values like IDs and phone numbers](/agent-platform/abl/how-to/extract-pattern-based-values)
- [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields)
