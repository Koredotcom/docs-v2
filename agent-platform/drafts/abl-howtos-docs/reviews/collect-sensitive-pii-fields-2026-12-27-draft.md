# Collect sensitive or PII fields safely

Collect the value in a `FLOW` step, mark it `sensitive: true`, and turn PII protection on. This limits where the raw value goes. It does not hide the value from the model that reads the customer's reply, even with protection on. If your policy forbids that, do not collect the value in chat.

## Where the raw value goes

| Destination | Protection on | Protection off |
| ----------- | ------------- | -------------- |
| Extraction model (PINs, ID digits) | Raw | Raw |
| Tool call | Raw | Raw |
| Stored session value | Token | Raw |
| History, accepted reply | Token | `[redacted]` |
| History and session, reply that fails `validate` | Raw | Raw |
| Collection traces (`dsl_collect`) | Masked | Masked |
| Tool call trace (`dsl_call`) | Token | Raw |
| Traces, tool error that quotes the value | Raw | Raw |

A reasoning agent exposes more. See [Reasoning agent](#reasoning-agent).

## Turn PII protection on

In Studio, go to **Govern** > **PII** and check that **PII Detection** is on. It is on for new projects. Older projects with no saved PII settings have it off in development.

New projects start with every built-in pattern off. `sensitive: true` fields are protected without them. Turn on the patterns you need for values outside those fields. See [PII protection](/agent-platform/pii-protection).

## Minimal working example

`agents/identity-verifier.agent.abl`

```yaml
AGENT: IdentityVerifier
GOAL: "Verify a customer's identity with their email, last four SSN digits, and support PIN."

TOOLS:
  verify_identity(customer_email: string = null, ssn_last4: string = null, support_pin: string = null) -> {verified: boolean}
    description: "Checks the identity details against the customer record."
    confirm: never

FLOW:
  ask_identity -> check_identity

  ask_identity:
    REASONING: false
    GATHER:
      - customer_email:
          type: email
          prompt: "What is your email address?"
          required: true
          sensitive: true
          sensitive_display: mask
          pii_type: email
          mask_config:
            show_first: 1
            show_last: 0
            char: "*"
      - ssn_last4:
          type: string
          prompt: "What are the last four digits of your SSN?"
          required: true
          sensitive: true
          sensitive_display: redact
          pii_type: ssn
          validate: "^[0-9]{4}$"
          retry_prompt: "Enter exactly four digits."
      - support_pin:
          type: passcode
          prompt: "What is your support PIN?"
          required: true
          sensitive: true
          sensitive_display: replace
    THEN: check_identity

  check_identity:
    REASONING: false
    CALL: verify_identity
      WITH:
        customer_email: "{{customer_email}}"
        ssn_last4: "{{ssn_last4}}"
        support_pin: "{{support_pin}}"
      AS: check
    ON_RESULT:
      - IF: check.verified == true
        RESPOND: "Thanks. You are verified."
        THEN: COMPLETE
      - ELSE:
        RESPOND: "I could not verify your details. Please contact support."
        THEN: COMPLETE
    ON_FAIL:
      RESPOND: "I cannot check your details right now. Please contact support."
      THEN: COMPLETE
```

`verify_identity` is a tool you provide. Bind it to your identity service in Project Tools. All three variables come from the customer's replies.

## How it works

| Property | Values | Effect |
| -------- | ------ | ------ |
| `sensitive` | `true` or `yes` | Turns on protection. `True` or `1` reads as `false` without an error. |
| `sensitive_display` | `redact` (default), `mask`, `replace` | How the value looks in traces and confirmation prompts. It does not change replies. |
| `mask_config` | `show_first`, `show_last`, `char` | Sets the mask. Use with `sensitive_display: mask`. |
| `pii_type` | `email`, `phone`, `ssn`, `credit_card`, `address`, `name`, `custom` | Shapes the mask and the token. An unknown value is dropped. |
| `pii_pattern_ref` | A project PII pattern name | Binds the field to that pattern. An unknown name falls back to `pii_type`. |
| `transient` | `true` or `yes` | Meant to remove the value when the agent completes. Do not rely on it. |

Display modes for `4111111111111111`:

| Mode | Result |
| ---- | ------ |
| `redact` | `[REDACTED]` |
| `mask` with no `mask_config` | `*************111` |
| `mask` with `show_first: 1`, `show_last: 2`, `char: "#"` | `4#############11` |
| `replace` | The field name in capitals, for example `[CARD_NUMBER]` |

With protection on, `mask` shows characters of the internal token, not of the value.

A tool receives the original value. With protection on, each release records a `pii_plaintext_dispensed` trace event.

## Common variations

### Reasoning agent

A top-level `GATHER` without `FLOW` also accepts these properties. Write its fields as a map (`support_pin:`), not a list (`- support_pin:`). A list is ignored without an error, so nothing is protected.

Use a reasoning agent only if your data policy allows the following:

- The agent's model reads the typed value unless an active PII pattern detects it. PINs and ID fragments are usually not detected.
- Model and extraction traces can hold raw values, also in Studio, even with protection on.
- With protection off, collected values can appear in later prompts.
- A `COMPLETE` rule can end the conversation before the model calls your tool. The `FLOW` `CALL` always runs.

### Failed check

End the conversation or escalate when the check fails, as the example does. Do not send the flow back to the same `GATHER` step. The failed value stays raw in history, and the step can stop working. With `CLEAR`, the retry works, but the failed value still stays raw.

### Other variations

- A field with `entity_ref` inherits `sensitive` from the entity. `sensitive: false` on the field overrides it.
- `type: password` or `passcode` without `sensitive: true` redacts history and traces, but stores the raw value even with protection on. Set both.
- `SECURE_INPUT` is a separate feature for keypad entry on live voice calls. This page does not cover it.

## Verification

1. Turn PII protection on for the project.
2. Give a sample email, last four digits, and PIN.
3. Check that the tool receives the original values.
4. In the trace, open `dsl_collect`. Expect masked values.
5. In the history, expect a token in place of each accepted value.
6. Enter five digits for the SSN field. Expect the retry message not to quote them. Expect them in history.
7. Make the tool return `verified: false`. Expect the support message.

## Production readiness checklist

- **PII Detection** is on in every project that handles real data.
- Your data policy allows the model to read raw values.
- Every sensitive field sets lowercase `sensitive: true`.
- No reply repeats a sensitive value.
- The tool checks the value and limits failed attempts.
- Tool results and error messages never quote sensitive values.
- Trace, history, and log retention cover rejected values.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| `sensitive: True` or `1` | Other languages accept these. | Write `true`. The value is otherwise unprotected. |
| `sensitive_display: MASK` or `hide` | It compiles without a warning. | Use lowercase `redact`, `mask`, or `replace`. |
| `showLast` in `mask_config` | Camel case is common. | Write `show_last`. The parser warns and uses a default. |
| `mask_config: {show_last: 2}` on one line | Flow style looks natural. | Use the block form. The one-line form is dropped without an error. |
| `{{field}}` in `RESPOND` | The reply feels friendly. | Do not repeat the value. With protection off, it reaches the streamed reply, history, and traces. |
| Relying on `max_retries` to stop | The name suggests a limit. | Do not rely on it for a sensitive `FLOW` field. The prompt can keep repeating. |
| Relying on `transient` | It reads like automatic deletion. | Apply your retention policy to session data. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Raw value in the stored session | Protection is off, or `sensitive: true` is missing. | PII settings and the property spelling. |
| Raw value in a model prompt | Expected for extraction. A reasoning agent also sends it to the agent's model. | Use a `FLOW` step to limit it to extraction. |
| Raw value in history | The value failed validation, or the flow looped back. | Validation rule and failure route. |
| Raw value in a trace | Missing `sensitive: true`, protection off, a reasoning agent, or a tool error. | These settings and your tool's errors. |
| `pii_pattern_ref_unresolved` in a trace | The pattern name matches no project pattern. | The pattern name. |
| `ESCALATE_ROUTING_USER_INFO_SENSITIVE_REFERENCE` warning | An `ESCALATE` rule references a sensitive field. | The `routing.user_info` values. |
| `UNUSED_REQUIRED_GATHER_FIELD` warning | No tool call or rule reads the field. | Your `CALL` and conditions. |

## Related HowTos

- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Confirm inferred values before using them](/agent-platform/abl/how-to/confirm-inferred-values)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Package context for a human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
