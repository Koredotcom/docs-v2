# Collect required and optional fields from users

Use this pattern when some fields are mandatory and others are welcome but not needed.

## Concept

A field is required unless you say otherwise. A required field with no value keeps collection open. An optional field never does.

In a reasoning agent, `required` does not stop the conversation from ending. The model can end it early, and a `COMPLETE` condition checks only what it names. When a value is mandatory, collect it in a `REASONING: false` flow step. The step waits until the value arrives.

To keep the reasoning agent but block one tool call, add a constraint. This does not stop the conversation from ending.

```yaml
CONSTRAINTS:
  - REQUIRE issue IS SET BEFORE calling create_ticket
    ON_FAIL: "Please tell me what went wrong first."
```

This is a section snippet. `create_ticket` stands for your own tool.

You have four ways to relax a field. They differ in what the agent does with the field.

| Setting | Keeps collection open | The agent asks for it | The runtime captures a volunteered value |
| ------- | ----------------- | --------------------- | ---------------------------------------- |
| `required: true` (default) | Yes | Yes | Yes |
| `required: false` | No | A reasoning agent may ask. A `FLOW` step does not. | Only with an extraction setting. See below. |
| `activation: optional` | No, even with `required: true` | A reasoning agent may ask, because the model sees the field as required. A `FLOW` step does not. | Yes, unless you also set `required: false`. |
| `prompt_mode: extract_only` | Only if also required | A `FLOW` step never does. A reasoning agent may. | Yes. See [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values). |

A field that carries a `default` counts as filled for completion. The runtime does not write the default into the field, so a reply template that reads the field may show nothing.

## Minimal working example

An order support agent requires the order number and the issue. It accepts a callback phone number when the customer offers one. The gift note and callback window are optional.

```yaml
AGENT: Order_Issue_Intake

GOAL: "Log an order issue. Collect the order number and the issue. Capture a phone number if the customer offers one."

PERSONA: "You are a concise support assistant."

GATHER:
  order_number:
    prompt: "What is your order number?"
    type: string
    required: true

  issue:
    prompt: "What went wrong with the order?"
    type: text
    required: true

  contact_phone:
    prompt: "Phone number for a callback."
    type: phone
    required: false
    strategy: pattern

  gift_note:
    prompt: "Is there a gift note to add?"
    type: string
    required: false

  callback_window:
    prompt: "When can we call you?"
    type: string
    required: true
    activation: optional

COMPLETE:
  - WHEN: order_number IS SET AND issue IS SET
    RESPOND: "Logged issue for order {{order_number}}.{{#if contact_phone}} Callback phone: {{contact_phone}}.{{/if}}{{#if gift_note}} Gift note: {{gift_note}}.{{/if}}{{#if callback_window}} Callback window: {{callback_window}}.{{/if}}"
```

Variable sources:

- All variables are `GATHER` fields.
- A volunteered callback window is captured. A volunteered gift note is not, because it has no extraction setting.
- The reply shows an optional field only when it has a value.

## How it works

How a missing field is decided:

- A required field is missing when it has no value, and no `default`.
- `activation: optional` is never missing. It overrides `required: true`.
- A value that failed validation is not stored, so the field stays missing.
- A value whose source the field does not allow, through `satisfied_by`, does not count.
- A misspelled `activation` value compiles without a warning. A `FLOW` step then never captures the field and never moves on. See [Progressively collect fields only when needed](/agent-platform/abl/how-to/progressively-collect-fields).

How extraction treats optional fields:

- Reasoning agents and `FLOW` steps both skip a plain optional field. A plain optional field has `required: false` and no `extraction_pattern`, `infer`, `prompt_mode: extract_only`, or `strategy`. Built-in recognizers can still read values such as phone numbers.
- To capture a volunteered optional value, add one of those settings. `strategy: pattern` suits phone numbers and similar formats. `strategy: llm` suits free text.
- A `FLOW` step does not ask for optional fields. A step with only optional fields passes through on entry.

A reasoning agent lists each field in its prompt as required or optional. The model may ask for an optional field. `GOAL` and `PERSONA` guide this but do not enforce it.

A reasoning agent extracts only missing fields, so a correction to a stored value is ignored. To accept corrections, use a `FLOW` step with `CORRECTIONS: true`, or set `inline_gather: true`. See [Collect multiple fields across a natural conversation](/agent-platform/abl/how-to/collect-multiple-fields-naturally).

## Common variations

### Ask for an optional field in a FLOW

To ask and let the user skip it, mention it in the step `PROMPT` next to a required field, and give it an extraction setting. Without the setting, the answer is lost. To insist on an answer, make the field required. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather).

### Optional in a FLOW step with the shorthand

Write `- phone: optional` in a step. If a top-level `GATHER` has a field of the same name that is required, the shorthand alone does not override it. Add a `prompt`. Adding only `required: false` does not override it either.

### Use a default

Set `default` on a field to let collection pass without a value. A `FLOW` step does not ask for it. Remove `required: false` when you set a default. The compiler warns `W822` for both together.

```yaml
GATHER:
  gift_note:
    prompt: "Is there a gift note to add?"
    type: string
    default: "none"
```

This is a section snippet. Add it to the agent in the minimal example.

### Gate a field instead

Use `activation: progressive` or a `when` condition for a field that applies only after another answer. See [Progressively collect fields only when needed](/agent-platform/abl/how-to/progressively-collect-fields).

## Verification

1. Run the validator. Expect no errors and no warnings.
2. Say "My order is A100 and it arrived broken". Expect the agent to log the issue without asking for the phone number.
3. Say "My order is A100, it arrived broken, call me on 555 010 2000". Expect `contact_phone` to fill as `+15550102000`.
4. Say only the order number. Expect the agent to ask for the issue.
5. In the trace, open `completion_check`. `condition` shows the `COMPLETE` condition. `result` shows whether it passed.
6. Open `dsl_collect`. `fields` lists what extraction looked for. `extracted` lists what it captured.

## Production readiness checklist

- Every required field is read by `COMPLETE`, a flow step, or a route.
- Mandatory values are collected in a `REASONING: false` flow step.
- Every optional field you need to capture has an extraction setting.
- Every optional field has a safe fallback where templates read it.
- No field sets `required: false` together with a `default`.
- Tests cover a customer who gives only required values, all values, and an optional value in the first message.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `required: no` | Other languages accept it. | Write `required: false`. ABL syntax treats any value other than `true` as optional, so a typo can hide a required field. |
| Expecting a plain optional field to fill when volunteered | The field is in `GATHER`. | Add `extraction_pattern`, `infer`, `prompt_mode: extract_only`, or `strategy`. |
| Reading a defaulted field in a reply | The default is not written to the field. | Test the reply, or set the value with `SET`. |
| Reading an optional field in a condition without a check | The value can be empty. | Use `IS SET` in the condition. |
| Expecting `activation: optional` to mark the field optional for the model | The name suggests it. | To label it optional and still capture it, use `required: false` with `strategy: llm`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent never finishes | A required field cannot be filled, or has a misspelled `activation` value. | `completion_check` in the trace and the `activation` spelling. |
| The conversation ends with a required field empty | The model ended it, or `COMPLETE` does not name the field. | Use a `REASONING: false` flow step. |
| An optional value the customer gave is lost | The field has no extraction setting. | `fields` in `dsl_collect` and the settings on the field. |
| A required field is not asked | `required` was written in a form that reads as `false`. | The exact `required` value. |
| A reply shows an empty value | The optional field was not filled. | Wrap it in `{{#if field}}` in the reply. |
| A corrected value is ignored | The reasoning agent extracts only missing fields. | Use `CORRECTIONS: true` in a `FLOW` step, or `inline_gather: true`. |
| The compile warns `UNUSED_REQUIRED_GATHER_FIELD` | Nothing reads a required field. | `COMPLETE`, flow steps, and route conditions. |
| The compile warns `W822` | `required: false` and `default` are both set. | Remove one of them. |

## Related HowTos

- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Progressively collect fields only when needed](/agent-platform/abl/how-to/progressively-collect-fields)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Collect multiple fields across a natural conversation](/agent-platform/abl/how-to/collect-multiple-fields-naturally)
