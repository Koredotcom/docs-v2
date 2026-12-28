# Define reusable entities for structured extraction

Use this pattern when several fields in one agent extract the same kind of value, such as a request type or a booking reference.

## Concept

An entity is a named definition of a value: its type, its allowed values, its synonyms, and its pattern. You declare it once in the `ENTITIES:` section. A `GATHER` field binds to it with `ENTITY_REF`. The field then inherits the entity instead of repeating the same settings.

Use an entity when:

- Two or more fields extract the same kind of value.
- A value needs synonyms or a pattern that you want to maintain in one place.
- You want extraction hints that apply wherever the value is used.

Use plain `GATHER` properties when one field needs a simple type and nothing else. See [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather).

An entity belongs to the agent file that declares it. Declare the entity in each agent that uses it.

## Minimal working example

A refund assistant extracts a request type and a booking reference. Both are entities. Two `GATHER` fields bind to them.

`agents/refund-intake.agent.abl`

```yaml
AGENT: Refund_Intake
GOAL: "Collect a refund request type and a booking reference, then confirm the case."

PERSONA: |
  Calm support agent. Ask one question at a time.

ENTITIES:
  request_type:
    TYPE: enum
    DESCRIPTION: "What the customer wants done with the booking."
    VALUES: [REFUND, EXCHANGE, CANCEL]
    SYNONYMS:
      REFUND: [money back, reimburse, refund]
      EXCHANGE: [swap, change my booking, exchange]
      CANCEL: [cancel, call it off]
    EXTRACTION_HINTS: ["I want my money back", "swap it for another date"]

  booking_ref:
    TYPE: pattern
    PATTERN: "[A-Z]{2}[0-9]{4,6}"
    DESCRIPTION: "Booking reference: two letters then four to six digits."

GATHER:
  request:
    ENTITY_REF: request_type
    PROMPT: "Do you want a refund, an exchange, or a cancellation?"
  booking:
    ENTITY_REF: booking_ref
    PROMPT: "What is your booking reference?"
    VALIDATE: "^[A-Z]{2}[0-9]{4,6}$"
    RETRY_PROMPT: "A booking reference is two capital letters and four to six digits."

COMPLETE:
  - WHEN: request IS SET AND booking IS SET
    RESPOND: "Logged {{request}} for booking {{booking}}."
```

Variable sources:

- `request` and `booking` are `GATHER` fields that the customer supplies.
- The entities supply the type, the allowed values, the synonyms, and the pattern.

## How it works

Entity properties. These are the only properties the parser reads:

| Property | Use |
| -------- | --- |
| `TYPE` | The value type. The default is `string`. See [Extract dates, numbers, locations, and free text](/agent-platform/abl/how-to/extract-common-entity-types). |
| `VALUES` | Allowed values of an `enum` entity. Write them in one line. |
| `SYNONYMS` | Alternative phrasings for each value. See [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms). |
| `PATTERN` | A regular expression that finds the value. It does not reject other values. See [Extract pattern-based values](/agent-platform/abl/how-to/extract-pattern-based-values). |
| `DESCRIPTION` | A model-facing meaning of the value. |
| `EXTRACTION_HINTS` | Example phrasings that guide extraction. |
| `VALIDATION` | A validation description. |
| `SENSITIVE` | Marks the value as sensitive. Write lowercase `true` or `yes`. |

What a field inherits when it sets `ENTITY_REF`:

- The type, the allowed values, and the synonyms.
- The `sensitive` setting, unless the field sets its own.
- The pattern, description, and hints, which the runtime reads from the entity at extraction time.

A field can still set its own `PROMPT`, `DESCRIPTION`, and `EXTRACTION_HINTS`. The field description overrides the entity description. The field hints merge with the entity hints. An empty hint list on the field clears the inherited hints.

A field cannot set `TYPE` (other than `string`) or `OPTIONS` together with `ENTITY_REF`. That is a compile error `GATHER_ENTITY_REF_CONFLICT`. An unknown entity name is a compile error `GATHER_ENTITY_REF_UNRESOLVED`, and the compiler drops the field.

How the runtime uses entities:

1. It extracts values from each customer message.
2. It checks enum, number, date, email, and phone values. It does not reject a value that misses `PATTERN`. To enforce a format, add `VALIDATE` on the field.
3. An exact-match value goes to the first unfilled field that uses the entity. Enum values must be the whole message. Dates, numbers, and emails can be inside a sentence.
4. Otherwise, the model extracts each field by name.
5. Messages over 10,000 characters skip pattern and exact-match extraction. Model extraction still runs.

## Common variations

### Entities in a FLOW step

A `FLOW` step `GATHER` binds to entities the same way. Its errors are `FLOW_STEP_GATHER_ENTITY_REF_CONFLICT` and `FLOW_STEP_GATHER_ENTITY_REF_UNRESOLVED`.

`agents/flow-refund.agent.abl`

```yaml
AGENT: Flow_Refund
GOAL: "Collect a request type and a booking reference in a guided flow."

ENTITIES:
  request_type:
    TYPE: enum
    VALUES: [REFUND, EXCHANGE, CANCEL]
    SYNONYMS:
      REFUND: [money back, reimburse]
      CANCEL: [call it off]
  booking_ref:
    TYPE: pattern
    PATTERN: "[A-Z]{2}[0-9]{4,6}"

FLOW:
  entry_point: collect

  steps:
    - collect
    - done

  collect:
    REASONING: false
    GATHER:
      - request:
          ENTITY_REF: request_type
          PROMPT: "Refund, exchange or cancel?"
      - booking:
          ENTITY_REF: booking_ref
          PROMPT: "What is your booking reference?"
          VALIDATE: "^[A-Z]{2}[0-9]{4,6}$"
          RETRY_PROMPT: "A booking reference is two capital letters and four to six digits."
    THEN: done

  done:
    REASONING: false
    RESPOND: "Logged {{request}} for {{booking}}."
    THEN: COMPLETE
```

### Override the description on one field

Set `DESCRIPTION` on a field that uses the entity in a narrower way.

```yaml
GATHER:
  request:
    ENTITY_REF: request_type
    DESCRIPTION: "What the customer wants done with the booking they just named."
    PROMPT: "Do you want a refund, an exchange, or a cancellation?"
```

This is a section snippet. It needs the entity from the minimal example.

### Entities in the NLU section

The `NLU:` section can also declare entities. Write `entities:` in lowercase and the keys inside it in uppercase. These entities have no `DESCRIPTION` or `EXTRACTION_HINTS`.

```yaml
NLU:
  entities:
    - NAME: request_type
      TYPE: enum
      VALUES: [REFUND, EXCHANGE, CANCEL]
```

Do not declare the same entity name in both `ENTITIES:` and `NLU:`. That is a compile error `ENTITY_DUPLICATE_DECLARATION`.

A `GATHER` field with the same name as an `NLU:` entity also inherits its values and synonyms without `ENTITY_REF`. With `OPTIONS`, only synonyms for those options apply. The types must match.

## Verification

1. Run the validator. Expect no errors and no warnings. Start a new conversation for each step below.
2. Say "I want my money back for booking AB12345". Expect `request` to fill as `REFUND` and `booking` as `AB12345`, with no questions.
3. Say only "I want to swap it". Expect `request` to fill as `EXCHANGE` and the agent to ask for the booking reference.
4. Say only "refund". In a debug trace, expect `entity_observation` and a `gather_slot_ledger` event with phase `entity_slot_assignment`. For longer sentences, check the extraction stage results.

## Production readiness checklist

- Every entity has a `DESCRIPTION`.
- Every field with a fixed format has `VALIDATE`.
- Every enum entity has `VALUES` in one line.
- Every field with `ENTITY_REF` sets no `TYPE` or `OPTIONS`.
- The entity is declared in every agent that uses it.
- Each entity name is unique in the file.
- Tests cover a value stated in the first message, a value stated later, and an unknown value.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `SYNONYM:` or `ALIASES:` | The names look natural. | Use `SYNONYMS`. An unknown property is ignored without a message. |
| Declaring the same entity name twice | The compiler does not check duplicates in `ENTITIES:`. | Keep names unique. |
| Setting `TYPE` or `OPTIONS` with `ENTITY_REF` | The field looks incomplete. | Remove them. The entity owns the type. |
| Writing `SENSITIVE: True` | Other languages accept it. | Write lowercase `true` or `yes`. Other spellings read as `false`. |
| Using two fields with one entity and one value | Both fields look equal. | An answer that is only a value or synonym goes to the first field. Use different entities when the roles differ. |
| Expecting `PATTERN` to reject bad values | The pattern looks like a rule. | Add `VALIDATE` on the field. |
| Assuming an entity is shared across agents | The word "reusable" suggests it. | Declare it in each agent file. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The field never fills | The entity name in `ENTITY_REF` does not match. | The compile error `GATHER_ENTITY_REF_UNRESOLVED`. |
| An enum field accepts any value | The entity has no `VALUES`. | The `VALUES` line. |
| The compile warns `W172` | The `TYPE` spelling is unknown. | The type name. |
| The compile warns `W171` | Property keys are lowercase. | Write the property keys in uppercase. |
| The second field stays empty | A value found without the model went to the first field. | The `gather_slot_ledger` event in a debug trace. |
| A hint has no effect | The hints are on a field that does not use the entity, or the strategy skips model extraction. | The field `ENTITY_REF` and `STRATEGY`. |

{{related}}

- [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms)
- [Extract pattern-based values like IDs and phone numbers](/agent-platform/abl/how-to/extract-pattern-based-values)
- [Extract dates, numbers, locations, and free text](/agent-platform/abl/how-to/extract-common-entity-types)
- [Normalize user language into canonical values](/agent-platform/abl/how-to/normalize-user-language)
- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
