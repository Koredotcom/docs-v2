# Infer values from conversation context

Use this pattern when the customer already said a value earlier in the conversation, and a later step must reuse it instead of asking again.

## Concept

Inference reads what the customer already said. It runs when the flow moves from an earlier step to a new one on the same customer message. If a recent message holds the value with enough confidence, the runtime fills the field and skips the question.

You opt in per field with `infer: true`.

| Setting | Default | What it does |
| ------- | ------- | ------------ |
| `infer` | `false` | Turns on inference for the field. |
| `infer_confidence` | `0.8` | Lowest confidence the runtime accepts. |
| `infer_confirm` | `true` | Asks the customer to confirm the value before it is stored. See [Confirm inferred values before using them](/agent-platform/abl/how-to/confirm-inferred-values). |

Inference is narrow. Know these limits before you rely on it:

- It runs only in a `FLOW` step, once, when the flow first reaches it. It does not run in the entry step.
- It takes values from customer messages only, not from agent messages, tool results, or memory.
- By default it sees only the latest customer message. See `conversation_history_window` under [How it works](#how-it-works).
- On a reasoning agent, `infer_confidence` and `infer_confirm` have no effect.

To capture a value the customer states during the current step, use [silent extraction](/agent-platform/abl/how-to/silently-extract-values).

## Minimal working example

A trip assistant asks what the customer needs. The customer often names the destination and party size in that first answer. The next step reuses them and writes them without a confirmation question.

`agents/trip-intake.agent.abl`

```yaml
AGENT: Trip_Intake

GOAL: "Collect trip details and reuse what the customer already said."

PERSONA: "You are a concise travel assistant."

EXECUTION:
  conversation_history_window: 4

FLOW:
  entry_point: ask_purpose
  steps:
    - ask_purpose
    - collect_trip
    - done

  ask_purpose:
    REASONING: false
    GATHER:
      - purpose:
          type: string
          required: true
          prompt: "What can I help you with today?"
    THEN: collect_trip

  collect_trip:
    REASONING: false
    GATHER:
      - destination:
          type: string
          required: true
          infer: true
          infer_confirm: false
          infer_confidence: 0.85
          prompt: "Where are you travelling to?"
      - party_size:
          type: number
          required: true
          infer: true
          infer_confirm: false
          prompt: "How many people are travelling?"
    THEN: done

  done:
    REASONING: false
    RESPOND: "Trip to {{destination}} for {{party_size}} is ready for {{purpose}}."
    THEN: COMPLETE
```

Variable sources:

- `purpose` is asked in the first step.
- `destination` and `party_size` are inferred from earlier customer messages. If the runtime cannot infer one, the step asks its prompt.

## How it works

1. The first step collects `purpose`. The customer answers "A trip to Lisbon for 3 people".
2. The next step starts on the same message. The runtime scans recent customer messages, newest first. It skips messages with no letter or digit.
3. It runs the normal extraction on those messages for the active fields that set `infer: true` and have no value yet. By default it handles 3 fields at most, in declaration order.
4. It accepts a value when the value is not empty and its confidence meets `infer_confidence`. When the extractor gives no score, the runtime accepts the value only if it comes from a span of the customer's text.
5. It stops scanning older messages once every opted-in field has a value.
6. It validates the accepted values like any other extracted value.
7. The step asks its prompt for each required field that is still empty. It does not ask for an empty optional field.

Settings that change the behavior:

- `EXECUTION` `conversation_history_window` sets how many recent messages the runtime scans. Agent messages count too. The default is 2, the maximum is 10, and 0 turns inference off. To reach a value from one turn earlier, use at least 3.
- A project-level inference setting can change the default confidence and confirm values, when your deployment sets one. Set the properties on the field so the behavior does not depend on a default.

## Common variations

### Confirm before storing

Leave `infer_confirm` at its default, `true`. The runtime then asks "I'll assume ... Does that work?" before it stores the value.

The project Reasoning Pipeline is off by default. In a default project, the runtime cannot read a typed "yes" or "no" and repeats the question. The button actions `inference_confirmation.accept` and `inference_confirmation.decline` work. Turn on the pipeline in the project Runtime Config and test typed replies, or set `infer_confirm: false`. See [Configure the execution pipeline](/agent-platform/abl/how-to/configure-agent-execution-pipeline) and [Confirm inferred values before using them](/agent-platform/abl/how-to/confirm-inferred-values).

### Infer on a reasoning agent

A top-level `GATHER` field can set `infer: true`. This makes an optional field eligible for extraction. The agent ignores `infer_confidence` and does not ask for confirmation. Pair it with `prompt_mode: extract_only` for a value the agent should never ask for.

The agent completes as soon as a `COMPLETE` rule matches. It misses an optional value that the customer states later. Wrap the optional value in `{{#if}}` so the reply reads well without it. For a field with `options`, the customer must say one of the option words.

`agents/support-router-intake.agent.abl`

```yaml
AGENT: Support_Router_Intake

GOAL: "Capture the customer's order number and urgency from what they say."

PERSONA: "You are a concise support assistant."

GATHER:
  order_number:
    prompt: "What is your order number?"
    type: string
    required: true
    satisfied_by: [user_input]

  urgency:
    prompt: "How urgent is this?"
    type: string
    required: false
    infer: true
    prompt_mode: extract_only
    options: [low, normal, high]

COMPLETE:
  - WHEN: order_number IS SET
    RESPOND: "Order {{order_number}} logged{{#if urgency}} with {{urgency}} urgency{{/if}}."
```

### Turn inference off for one agent

Set `conversation_history_window: 0` in `EXECUTION`. The step then asks for its required fields.

## Verification

1. Run the validator. Expect no errors and no warnings.
2. When the agent asks what it can help with, say "I need a trip to Lisbon for 3 people". Expect a final reply with Lisbon and 3, and no other question.
3. Repeat and say only "I need a trip". Expect the agent to ask for both.
4. Say a vague message, such as "somewhere warm". Expect the agent to ask for the destination. If it accepts the vague value, raise `infer_confidence` and test again.
5. In the trace, open the `dsl_collect` event with the mode `prior_turn_inference`. `appliedFields` lists the inferred fields. `pendingFields` lists fields that wait for confirmation.

## Production readiness checklist

- Each inferred field has a `prompt`, because the step asks it when inference fails.
- Each field sets `infer_confirm` on purpose.
- Each `infer_confidence` is a number from 0 to 1.
- The window covers the turns where customers state the value.
- Tests cover a clear statement, a vague statement, and no statement.
- Inferred values with a financial or legal effect are confirmed. Use `infer_confirm: true` only after typed or button replies work in your channel.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `infer: True` or `infer: yes` | Other languages accept these. | Write lowercase `true`. Anything else reads as `false` without an error. |
| Writing `infer_confidence: high` or a value above 1 | The compiler does not check the range. | Use a number from 0 to 1. A value above 1 never accepts an inference. |
| Setting `infer_confirm` without `infer: true` | The properties look independent. | Add `infer: true`. Without it the setting is ignored. |
| Expecting inference from tool results or memory | The name suggests any context. | Inference reads customer messages only. Use `SET` or a tool result for other sources. |
| Expecting inference in the entry step or on a later turn | The runtime runs it once, when the flow moves to a new step. | Use silent extraction for values stated during the step. |
| Expecting a confidence limit on a reasoning agent | The properties compile there. | Use a `FLOW` step when you need the limit and the confirmation. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The step asks for a value the customer already gave | The confidence is below the limit, the window is 0 or too small, or the step is the entry step. | `infer_confidence`, `conversation_history_window`, and the `dsl_collect` event. |
| The runtime accepts a wrong value | The limit is too low, or the earlier message was ambiguous. | Raise `infer_confidence`. |
| Nothing is inferred | The field is not active, already has a value, or the agent has no model client. | The field activation, the value, and the agent model setup. |
| Only some opted-in fields are inferred | The pass handles 3 fields at most by default. | The number of `infer: true` fields in the step. |
| The confirmation question repeats after "yes" | The project pipeline is off, or it has no model. | The Reasoning Pipeline setting, or set `infer_confirm: false`. |
| A reasoning agent ignores the confidence limit | The limit applies in `FLOW` steps only. | The agent type. |

## Related HowTos

- [Confirm inferred values before using them](/agent-platform/abl/how-to/confirm-inferred-values)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect multiple fields across a natural conversation](/agent-platform/abl/how-to/collect-multiple-fields-naturally)
- [Progressively collect fields only when needed](/agent-platform/abl/how-to/progressively-collect-fields)
