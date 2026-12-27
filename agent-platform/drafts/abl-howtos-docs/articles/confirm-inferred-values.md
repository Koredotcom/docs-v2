# Confirm inferred values before using them

Use this pattern when the agent infers a value from earlier customer messages and the customer must approve it before the agent acts on it.

## Concept

When a `FLOW` step infers a value, it can store the value at once or hold it until the customer agrees. The property `infer_confirm` decides. Its default is `true`, so the platform asks unless you or a project default turns it off.

| `infer_confirm` | What happens to an inferred value |
| --------------- | --------------------------------- |
| `true` (default) | The runtime holds the value and asks the customer to confirm. Conditions and `COMPLETE` do not see the value until the customer agrees. |
| `false` | The runtime stores the value at once. There is no question. |

Choose `true` for a value that triggers a payment, a booking, or a change to a record. Choose `false` for a low-risk value that the customer clearly stated. See [Infer values from conversation context](/agent-platform/abl/how-to/infer-values-from-context) for how inference finds the value.

Confirmation exists only in `FLOW` steps. A reasoning agent applies no confirmation.

## Turn on typed replies first

By default, a typed "yes" or "no" does nothing. The agent repeats the question every time.

To fix this, open your project in Studio. Go to **Settings** > **Runtime Config** > **Reasoning Pipeline**, turn on **Enable Pipeline**, and save.

- The setting applies to the whole project. Studio labels it experimental. It needs a model and adds model calls.
- Do not set `enabled: false` under `EXECUTION.pipeline` in this agent.
- The Decision Models **Confirmations** step is a separate opt-in. It can read a typed "no" without the pipeline. By default, it does not decide "yes".

If you cannot turn it on, [add your own confirmation step](#add-your-own-confirmation-step).

## Minimal working example

A trip assistant infers the destination and party size from the first answer. The destination needs confirmation. The party size is stored at once.

```yaml
AGENT: Trip_Intake

GOAL: "Collect trip details and reuse what the customer already said."

PERSONA: "You are a concise travel assistant."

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
          infer_confirm: true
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
- `destination` and `party_size` are inferred from earlier customer messages. The destination waits for confirmation. The party size does not.

## How it works

1. The `collect_trip` step starts and infers values from earlier messages.
2. The runtime writes the `party_size` value directly, because `infer_confirm` is `false`.
3. The runtime holds the `destination` value as pending. The pending value is not visible to `COMPLETE`, conditions, or later steps.
4. The step asks one confirmation question for all pending values, for example: `I'll assume destination: "Lisbon". Does that work?"
5. The customer answers. The runtime reads the answer as one of three outcomes.

| Customer answer | Result |
| --------------- | ------ |
| Accepts | The runtime stores every pending value and goes on. |
| Declines | The runtime discards the pending values and asks the normal prompts. |
| Unclear | The runtime repeats the question and keeps the pending values. There is no attempt limit. |

Rules that apply:

- The confirmation covers all pending fields at once. The customer cannot accept one and decline another.
- "No, Rome" stores Rome only if the field has an `extraction_pattern` (or an entity `pattern`) that reads it. Otherwise, the step asks its normal prompt.
- Until the customer accepts or declines, the step does nothing else. A digression or "cancel" does not end the wait.
- The question has no buttons. A custom client can send the action ID `inference_confirmation.accept`, `inference_confirmation.decline`, or `inference_confirmation.defer` (keep waiting). These work without the pipeline.
- The runtime infers only when the flow moves into the step from an earlier step. An entry step asks its normal prompts.
- A field marked `sensitive` shows its value through the sensitive display rules in the confirmation text.
- The question is fixed English text. You cannot change it in ABL.
- An accepted value is written as a system write, not as customer input. A field with `satisfied_by: [user_input]` rejects it. The step then asks its normal prompt, and `inference_accepted` lists no fields. Add `system` to `satisfied_by`, or leave `satisfied_by` off a field that uses inference.

## Common variations

### Store without asking

Set `infer_confirm: false` on every inferred field when the customer clearly stated the values. See [Infer values from conversation context](/agent-platform/abl/how-to/infer-values-from-context).

### Mix confirmed and direct values

Use both settings in one step, as the example does. The runtime stores the direct values first. It then asks one question for the pending ones.

### Add your own confirmation step

Use this when you need your own wording, a per-field decision, or cannot turn on the pipeline.

In the example, set `infer_confirm: false` on `destination`. Change the `THEN` of `collect_trip` to `check_destination`. Add `check_destination` and `change_destination` to `steps`, then add the two steps:

```yaml
  check_destination:
    REASONING: false
    RESPOND: "Travelling to {{destination}}. Reply yes or no."
    ON_INPUT:
      - IF: input == "yes"
        THEN: done
      - IF: input == "no"
        THEN: change_destination
      - ELSE:
        THEN: check_destination

  change_destination:
    REASONING: false
    CLEAR: [destination]
    THEN: collect_trip
```

"Yes" matches, but "yes please" and "Yes." repeat the question. The loop has no attempt limit.

The compiler warns `SCRIPTED_ON_INPUT_FIRST_MATCH`. You can ignore it here, because a reply cannot match both conditions.

## Verification

Turn on **Enable Pipeline** first.

1. Run the validator. Expect no errors and no warnings.
2. When the agent asks what it can help with, say "A trip to Lisbon for 3 people". Expect the agent to ask you to confirm Lisbon, and not to ask for the party size.
3. Answer "yes". Expect the final reply to include the destination.
4. Repeat and answer "no". Expect the agent to ask "Where are you travelling to?".
5. Answer "Rome". Expect the final reply to include Rome.
6. In the trace, open the `inference_confirmation_interaction` events. `decision` shows `accept`, `decline`, `defer`, or `unresolved`.
7. Check the `inference_accepted` and `inference_rejected` events for the field names.

## Production readiness checklist

- The project has **Enable Pipeline** on, or your client sends action IDs, or you use your own confirmation step.
- Each inferred field that has a business effect keeps `infer_confirm: true`.
- Each field sets `infer_confirm` on purpose, not by default.
- The step has a normal `prompt` for each field, because a decline returns to it.
- Tests cover accept, decline, decline with a correction, and an unclear answer.
- A customer who never answers clearly has another way out, such as your client's handoff control.
- Sensitive fields follow [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields).

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting silent reuse by default | The default is to confirm. | Write `infer_confirm: false` to skip the question. |
| Writing `infer_confirm: yes`, `True`, or `"true"` | Other languages accept these. | Write `true` or `false`, lowercase and unquoted. Anything else reads as `false`, with no warning. |
| Expecting per-field answers | The prompt lists all pending fields. | Split the fields into separate steps. |
| Reading a pending value in a condition | The value is held until accepted. | Read the field after the customer accepts. |
| Expecting confirmation on a reasoning agent | The properties compile there. | Use a `FLOW` step. |
| Combining `infer_confirm: true` with `satisfied_by: [user_input]` | Both limit the source of a value. | Include `system` in `satisfied_by`, or drop it. The accepted value is otherwise rejected. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent never asks to confirm | `infer_confirm` is `false`, nothing was inferred, or the step is the entry step. | The property value and the `dsl_collect` event with the mode `prior_turn_inference`. |
| The agent repeats the question after every "yes" or "no" | **Enable Pipeline** is off, or no model is available. | `inference_confirmation_interaction` shows `source: classifier_disabled` or `classifier_unavailable`. |
| The agent repeats the question after some replies | The reply was unclear to the classifier. | The `decision` in `inference_confirmation_interaction`. |
| "No, Rome" asks for the destination again | The field has no pattern that reads the correction. | Add `extraction_pattern`, or let the customer answer the prompt. |
| The value is missing in a condition | The confirmation is still pending. | The `pendingFields` list in the trace. |
| A button does nothing | The action ID is not one of the three `inference_confirmation` IDs. | The action ID. |
| The customer accepts and the field stays empty | `satisfied_by` excludes `system`. | The field `satisfied_by` and the `data_mutation` event with the reason `provenance_class_not_allowed`. |

## Related HowTos

- [Infer values from conversation context](/agent-platform/abl/how-to/infer-values-from-context)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields)
