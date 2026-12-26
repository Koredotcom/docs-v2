# Debug missing or incorrect context after handoff

Open the trace and find the `handoff_context_seed` event. If your field is not in `seededFields`, the target did not accept it. Check the `PASS` name, the caller's value, and the target's `GATHER`.

| Question | Trace event | What to read |
| -------- | ----------- | ------------ |
| 1. Did the route fire? | `handoff_condition_check`, `route_condition_unresolved`, `handoff_completed` | `result`, `unresolvedVariables`, `outcome`, `cause` |
| 2. Did the target accept the field? | `handoff_context_seed` | `seededFields`, `remainingWaitingFields` |
| 3. Did `SET` or the current message apply? | `handoff_context_set_applied`, `handoff_context_pass_resolved` | `fields`, `fieldName` |
| 4. Did the platform drop a model value? | `decision`, `handoff_context_validation_rejected` | `fieldKeys`, `fields` |
| 5. What history did the target read? | `llm_call` of the target | `messages` |
| 6. Did values come back? | `handoff_return_handler`, `memory_error` | `mappedFields`, `key` |

Check them in this order. Stop at the first fault.

A remote target has no `handoff_context_seed` event. Check `invocation.contextKeys` in `a2a_invocation_envelope` instead.

## Concept

Sending a value and accepting it are separate steps.

- The route sends values with `PASS`, `SET`, and the routing model's tool call.
- The target accepts a value only into a `GATHER` field of the same name.

A handoff can succeed and still lose a field. `handoff_completed` then shows `outcome: success`.

## Broken example and fix

This route passes `policy_no`, but the caller's field is `policy_number`. The compiler reports no error or warning.

`agents/claims-intake.agent.abl`

```yaml expandable=true
AGENT: Claims_Intake
GOAL: "Collect the policy number and claim type, then hand off"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  claim_type:
    PROMPT: "Is this an auto or a home claim?"
    TYPE: enum
    OPTIONS: [auto, home]
    REQUIRED: true

HANDOFF:
  - TO: Auto_Claims_Agent
    WHEN: claim_type == "auto" AND policy_number IS SET
    PASS: [policy_no]
    HISTORY: summary_only
    SUMMARY: "Auto claim reported."
    RETURN: false
```

`agents/auto-claims-agent.agent.abl`

```yaml expandable=true
AGENT: Auto_Claims_Agent
GOAL: "Open an auto claim"

GATHER:
  policy_number:
    PROMPT: "What is your policy number?"
    TYPE: string
    REQUIRED: true
  incident_date:
    PROMPT: "When did the incident happen?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: incident_date IS SET
    RESPOND: "I opened an auto claim on policy {{policy_number}} for {{incident_date}}."
```

The fix is one line in the route:

```yaml
    PASS: [policy_number]
```

Send these messages one at a time:

1. "My policy number is POL-48213"
2. "It is an auto claim"
3. "yesterday"

| What you see | Broken | Fixed |
| ------------ | ------ | ----- |
| `handoff_completed` `outcome` | `success` | `success` |
| `seededFields` | empty | `policy_number` |
| `reasonCode` on the seed event | `no_fields_seeded` | `schema_declared_pass_fields_seeded` |
| Final reply | Can show a blank policy number. | "...on policy POL-48213 for yesterday." |

A target can read a value from the current message even when `PASS` failed. The routing model can write that message. Trust `seededFields`, not the reply.

## How it works

### 1. The route did not fire

| What you see | Meaning |
| ------------ | ------- |
| `route_condition_unresolved` | A value in `WHEN` is empty. `unresolvedVariables` names it. |
| No event for the route | `WHEN` can be false with every value set. Compare the values with the condition. |
| `handoff_condition_check` with `result: false` | The routing model picked a blocked route. |
| `handoff_completed` with `outcome` other than `success` | Read `cause`, `code`, and `detail`. |
| `code: guardrail` and `guardrail_handoff_blocked` | A `kind: handoff` guardrail stopped the handoff. No seed event follows. |

For a guardrail block, read the guardrail name in `guardrail_handoff_blocked`, then check that guardrail's rule. A block can be a false match.

`route_condition_unresolved` also appears on healthy turns, before the values are collected. A supervisor route that requires `IS SET` on a value the supervisor never stores stays blocked. See [Pass a value from a supervisor](/agent-platform/abl/how-to/pass-fields-between-agents#pass-a-value-from-a-supervisor).

If the wrong agent receives the handoff, see [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces).

### 2. The target did not accept the field

| Cause | Sign |
| ----- | ---- |
| The `PASS` name does not match a caller value. | The field is not in `seededFields`. |
| The caller's value is empty. | The field is not in `seededFields`. |
| A gathered field is not named in `PASS`. | The field is not in `seededFields`. |
| The target does not declare the field in `GATHER`. | The value is sent as context, but not seeded. |
| `SATISFIED_BY` blocks the value's source. | The field is in `remainingWaitingFields`. |

The `context` field of the `handoff` event does not list every `PASS` value. It can be empty when the pass works. Use it to see what the routing model sent. For example, a supervisor route with `PASS: [policy_no]` shows `policy_no` there.

A `kind: handoff` guardrail can also redact a value. `seededFields` still lists the field. Look for `guardrail_violation` with `action: redact`, then check that guardrail's rule.

### 3. A SET or current-message value is wrong

- `handoff_context_set_applied` lists the assignments that ran, not correct values. A misspelled variable name is assigned as text. Check the value the target uses.
- `set` works only inside `CONTEXT:`.
- `handoff_context_pass_resolved` shows that `PASS` took the customer's current message. This applies to `request`, `user_request`, `customer_request`, `query`, `message`, `utterance`, and `latest_user_utterance`.

### 4. The platform dropped a model value

- A `decision` event with `model_supplied_readonly_context_dropped` means the routing model tried to set a read-only session value. `PASS` still sends the stored value.
- `handoff_context_validation_rejected` means a supervisor model's value failed validation for an `INFER` field. `errors` explains why.

### 5. The target knows too much or too little

Open the target's reply `llm_call` event (`operationType: response_gen`) and read `messages`. Earlier `llm_call` events can be value extraction. With `HISTORY: full`, it includes earlier messages. With `none` or `summary_only`, a new target starts with the current message only. See [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope).

A route back to a waiting child records `thread_resume`:

- The child keeps its earlier messages (`preservedHistoryLength`) and fields (`preservedDataKeys`).
- It can also copy messages it missed, as the route's `HISTORY` allows. `catchUpParentRowCount` shows how many.
- A new `PASS` value fills a blank child field or refreshes a value from an earlier handoff. It does not overwrite a value that the child gathered from the customer.

### 6. Values did not come back

`handoff_return_handler` lists `mappedFields`, `setFields`, and `clearedFields`.

- `preservedMappedFields` names parent values that stayed because the child returned an empty value.
- No event can mean that nothing was mapped. Check that the child sets each `MAP` field.
- `memory_error` with `IMMUTABLE_SYSTEM_IDENTIFIER` means a target is a system value, such as `session_id`. Then no `MAP`, `SET`, or clear from that return applies.

See [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs).

## Common variations

### A memory grant does not arrive

Fix any `INVALID_HANDOFF_MEMORY_GRANT` or `INVALID_HANDOFF_MEMORY_GRANT_ACCESS` compile error. Then check that the stored value exists. A path with no value and no default sends no value. See [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent).

### The target sees data you did not pass

Check these sources:

- History. The default is all of it, unless your project sets another default.
- `message` in the `handoff` event. The routing model writes it, and it can carry earlier content, even with `HISTORY: none`.
- Automatic values, such as `conversationSummary`, `user`, `gender`, and `location`.
- Model-supplied values, `SET`, and memory grants.

See [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

### A remote agent lacks context

Check `invocation.contextKeys` in the `a2a_invocation_envelope` event. If the key is there, check how the remote agent reads the request metadata. See [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

## Verification

1. Run the conversation in a test session and open its trace.
2. Confirm `handoff_completed` shows `outcome: success`.
3. Confirm `seededFields` lists every field the target must not ask for.
4. Check the values in the final reply.
5. Keep the conversation as a regression test.

## Production readiness checklist

- Each handoff has a test that checks `seededFields`.
- Each `COMPLETE` rule or tool call requires the passed values it uses.
- Each returning handoff has a test that checks `mappedFields`.
- Each route has a test for a missing value and a blocked condition.
- Access to traces is limited, because `llm_call` and `handoff` events can hold personal data.

## Common mistakes

| Mistake | How to avoid it |
| ------- | --------------- |
| Editing the target's prompt when the field never arrived | Check `seededFields` first. |
| Trusting a clean compile | A `PASS` name that matches nothing compiles clean. Test the handoff. |
| Reading `context` in the `handoff` event as the full list | Use `handoff_context_seed`. |
| Changing `HISTORY` to fix a missing field | Fix `PASS` and `GATHER`. History does not fill fields. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The handoff never happens | A value in `WHEN` is empty, or the condition is false. | `unresolvedVariables`, then the values against the condition. |
| `outcome: rejected`, `code: guardrail` | A handoff guardrail blocked it. | The guardrail named in `guardrail_handoff_blocked`. |
| A remote agent has no seed event | Remote targets do not record one. | `invocation.contextKeys`. |
| The target asks for a passed field | Wrong name, empty value, or no `GATHER` field. | `seededFields` and `remainingWaitingFields`. |
| The target has a redacted value | A handoff guardrail changed it. | `guardrail_violation` with `action: redact`. |
| A reply has a blank value | The field never arrived and nothing required it. | `seededFields` and the `COMPLETE` condition. |
| A `SET` value is a variable name or blank | The expression names a value that does not exist. | Spelling in `set`. |
| The target does not know earlier messages | `HISTORY` limits them. | `messages` in the target's reply `llm_call`. |
| A parent value is empty after return | `MAP` is missing, or the child did not set the field. | `handoff_return_handler`. |
| A revisited child keeps an old value | The child gathered it before. | `thread_resume` and `preservedDataKeys`. |

## Related HowTos

- [Debug routing traces](/agent-platform/abl/how-to/debug-routing-traces)
- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Pass a conversation summary during handoff](/agent-platform/abl/how-to/pass-summary-during-handoff)
- [Pass full, recent, or no conversation history](/agent-platform/abl/how-to/choose-handoff-history-scope)
- [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs)
- [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents)
