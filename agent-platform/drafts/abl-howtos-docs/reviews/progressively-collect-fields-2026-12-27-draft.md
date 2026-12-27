# Progressively collect fields only when needed

Use this pattern when a field makes sense only after another answer, so the customer does not see irrelevant questions.

Put the fields in a `FLOW` step `GATHER` and set `activation` on each dependent field. A top-level `GATHER` does not hold these fields back.

## Concept

By default every required `GATHER` field is active from the start. The agent asks for all of them. A progressive field stays inactive until a rule says it applies. In a `FLOW` step, an inactive field is not asked and does not block completion.

You control activation with the `activation` property.

| `activation` value | The field is active when |
| ------------------ | ------------------------ |
| `required` (default) | Always. |
| `optional` | Always. The field never blocks completion, even if `required: true` is set. |
| `progressive` with `depends_on` | Every field in `depends_on` has a value. |
| `progressive` without `depends_on` | Always. |
| `activation:` with a `when:` condition | The condition is true. |

Use `depends_on` when the rule is "after these fields". Use `when` when the rule depends on a value, such as "only for international transfers".

## Minimal working example

A travel agent asks for the destination first. It asks for the hotel class and nights only after the destination is known.

`agents/travel-booking.agent.abl`

```yaml
AGENT: Travel_Booking

GOAL: "Book a hotel stay for a traveler."

FLOW:
  entry_point: collect_stay
  steps:
    - collect_stay
    - confirm

  collect_stay:
    REASONING: false
    CORRECTIONS: true
    GATHER:
      - destination:
          type: string
          required: true
          prompt: "Where are you traveling?"
      - hotel_class:
          type: string
          required: true
          activation: progressive
          depends_on: [destination]
          prompt: "What hotel class: economy, business, or luxury?"
      - nights:
          type: number
          required: true
          activation:
            when: "destination IS SET"
          prompt: "How many nights?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Booking {{hotel_class}} in {{destination}} for {{nights}} nights."
    THEN: COMPLETE
```

The customer supplies all three variables. The `confirm` step reads them.

## How it works

In a `FLOW` step:

1. The runtime computes the active fields on each turn.
2. It stores values only for active fields. If the customer gives a later answer early, the step asks for it again. Exception: on a step without `CORRECTIONS`, a progressive field with `extraction_pattern` can fill in the same message as its dependency.
3. The completion check skips inactive fields.
4. The step prompt lists the active required fields that are still missing, one per line. A gated field appears after its dependencies fill.
5. A field has a value when it is not null, not undefined, and not an empty string.

To accept corrections, set `CORRECTIONS: true` on the step. While the step is collecting, a corrected value clears every field that lists it in `depends_on`, and the step asks again. A field gated only by `when` keeps its old value.

## Common variations

### Progressive fields inside a FLOW step

Inside a `FLOW` step, `GATHER` uses a list of fields. A `when` condition can read any field value. Add `depends_on` to the same field so a correction clears it. Write option lists without quotes.

`agents/transfer-collector.agent.abl`

```yaml
AGENT: Transfer_Collector

GOAL: "Collect the details of a funds transfer and confirm them."

PERSONA: "You are a concise banking assistant."

FLOW:
  entry_point: collect_transfer
  steps:
    - collect_transfer
    - confirm

  collect_transfer:
    REASONING: false
    CORRECTIONS: true
    GATHER:
      - transfer_type:
          type: string
          required: true
          options: [domestic, international]
          prompt: "Is this a domestic or international transfer?"
      - routing_number:
          type: string
          required: true
          activation: progressive
          depends_on: [transfer_type]
          prompt: "What is the routing number?"
      - swift_code:
          type: string
          required: true
          depends_on: [transfer_type]
          activation:
            when: "transfer_type == 'international'"
          prompt: "What is the SWIFT code?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Transfer set up: {{transfer_type}}, routing {{routing_number}}{{#if swift_code}}, SWIFT {{swift_code}}{{/if}}."
    THEN: COMPLETE
```

`swift_code` is active only when the transfer is international. A domestic transfer never asks for it. If the customer changes to domestic during collection, the SWIFT code is cleared.

### Branch to a separate step

You can also gate with steps instead of `activation`. `CHECK` sends a domestic transfer past the SWIFT step.

```yaml
FLOW:
  entry_point: ask_type
  steps:
    - ask_type
    - route
    - ask_swift
    - confirm

  ask_type:
    REASONING: false
    GATHER:
      - transfer_type:
          type: string
          required: true
          options: [domestic, international]
          prompt: "Is this a domestic or international transfer?"
    THEN: route

  route:
    REASONING: false
    CHECK: transfer_type == "international"
    ON_FAIL: confirm
    THEN: ask_swift

  ask_swift:
    REASONING: false
    GATHER:
      - swift_code:
          type: string
          required: true
          prompt: "What is the SWIFT code?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Transfer {{transfer_type}}{{#if swift_code}}, SWIFT {{swift_code}}{{/if}}."
    THEN: COMPLETE
```

This is a section snippet. Add `AGENT` and `GOAL` lines.

### Gate by condition only

Use `when` alone when no single field decides the rule. A correction does not clear such a field. The condition uses the same expression syntax as `COMPLETE` and `WHEN` conditions. The compiler reports `INVALID_CEL_SYNTAX` for a bad expression. It warns with `UNDEFINED_CONDITION_VAR` for a variable that nothing declares.

### Make a field optional

Use `activation: optional` for a field the customer may skip. The field never blocks completion, and a `FLOW` step does not ask for it. See [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields).

### Top-level GATHER

The same properties work on a top-level `GATHER`, but only the completion check follows them:

- The model is told about every field, including inactive ones, so it can ask for them early.
- Extraction skips an inactive field, unless a condition such as `COMPLETE` reads it. Then an early value is stored.

Use a `FLOW` step when the order matters.

## Verification

1. Run the validator. Expect no errors and no warnings.
2. Start a conversation with the travel agent. Expect it to ask only for the destination.
3. Answer the destination. Expect it to ask for the hotel class and the nights.
4. Answer the hotel class, then change the destination before you give the nights. Expect the hotel class to be asked again.
5. In the transfer example, choose `domestic`. Expect no SWIFT question. Repeat with `international`. Expect the SWIFT question.
6. In the trace, open the `dsl_collect` events. `currentValues` shows what is stored. In a `FLOW` step, `fields` lists every step field, including inactive ones.

## Production readiness checklist

- Fields that must wait for an earlier answer are in a `FLOW` step.
- Every `depends_on` name exists in the same `GATHER` block.
- Every progressive field has a path that activates it, or `COMPLETE` does not need it.
- `COMPLETE` and the flow steps read every required field.
- Tests cover each branch of every `when` condition.
- Tests cover a customer who gives a later answer early, in the first message.
- Tests cover a correction of a field that others depend on.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Adding `depends_on` to a required field and expecting gating | `depends_on` reads like a rule on any field. | Set `activation: progressive`. A required field ignores `depends_on`. |
| Writing the condition on one line as `activation: { when: "..." }` | It looks like the block form. | Write `activation:` and then `when:` on the next line. The one-line form is stored as text. The step asks for the field, never stores the answer, and never completes. |
| Writing an unknown mode such as `activation: sometimes` | A typo passes the compiler in line-based ABL. | Use `required`, `optional`, `progressive`, or a `when` block. In a `FLOW` step, a required field with an unknown mode is asked, never stored, and blocks completion. |
| Writing `depends_on` as a multi-line list | YAML lists look natural. | Write `depends_on: [a, b]` on one line. A multi-line list compiles without an error, adds a phantom field, and removes the gate. |
| Capitalizing `Progressive` in a top-level `GATHER` | A `FLOW` step lowercases the value, so it works there. | Write the mode in lowercase. |
| Expecting a correction to clear a `when` field | The condition looks like a dependency. | Add `depends_on` to the field. |
| Using a step-level `WHEN` to skip a step | `THEN` entered the step even when `WHEN` was false. | Branch with `CHECK` and `ON_FAIL`. |
| Gating a field on a value that never arrives | The condition is never true. | Test the branch. An inactive field is skipped without a warning. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| A field is never asked | Its dependency or condition never becomes true, or it is `optional`. | The `depends_on` fields, the `when` text, and the `activation` value. |
| A gated field is asked or filled early | The fields are in a top-level `GATHER`. | Move them to a `FLOW` step. |
| A corrected answer is ignored | The step has no `CORRECTIONS: true`. | The step definition. |
| The conversation never completes | A required field has an invalid `activation` value. | The `activation` spelling and form. |
| The compile fails with `INVALID_DEPENDS_ON_REF` | `depends_on` names a field that is not in the same block. | The field names. The message lists the available fields. |
| The compile fails with `CIRCULAR_DEPENDS_ON` | Two fields depend on each other. | The `depends_on` chain. |
| A required field triggers `UNUSED_REQUIRED_GATHER_FIELD` | Nothing reads the field. | `COMPLETE`, flow steps, and route conditions. |
| A later field is asked in the same turn as an earlier one | Both are active and missing. | The `depends_on` list. A field without a gate is active at once. |

## Related HowTos

- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields)
- [Collect multiple fields across a natural conversation](/agent-platform/abl/how-to/collect-multiple-fields-naturally)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Combine reasoning steps with FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
