# Map child-agent outputs back to parent-agent variables

To copy a child agent's values into parent variables, add `ON_RETURN` `MAP` to a returning `HANDOFF`, or `RETURNS` to a `DELEGATE`. Write both as `child_field: parent_variable`.

## Concept

A child agent keeps its own values. The mapping names each child field and the parent variable that receives it.

| Construct | Where you write the mapping | When the values arrive |
| --------- | --------------------------- | ---------------------- |
| `HANDOFF` with `RETURN: true` | `MAP` inside `ON_RETURN` | When control returns to the parent. |
| `DELEGATE` | `RETURNS` | When the delegate finishes. The parent stays the active agent throughout. |

Choose by who talks to the customer. A child that asks the customer questions is a returnable `HANDOFF`. A hidden call that returns a result is a `DELEGATE`. See [When to use HANDOFF instead of DELEGATE](/agent-platform/abl/how-to/use-handoff-instead-of-delegate).

What comes back from a returning handoff:

- **With `MAP`:** only the mapped fields. Memory with `execution_tree` scope is shared separately.
- **Without `MAP`:** when the child completes, its gathered fields and tool results, under the child's names. Values it only assigns with `SET` stay in the child. On an early hand-back, nothing returns.

Write `MAP` so you control what the parent receives.

## Minimal working example

A refill agent needs a delivery postcode before it can confirm the request. A delivery agent talks to the customer and collects it. `MAP` copies the postcode to the parent.

The delivery agent is a short stand-in in the same project. Replace it with your real agent.

`agents/refill-request-agent.agent.abl`

```yaml
AGENT: Refill_Request_Agent
GOAL: "Record a prescription refill request after the delivery address is confirmed"

MEMORY:
  session:
    - delivery_postcode
      TYPE: string
      DESCRIPTION: "Delivery postcode collected by Delivery_Agent."

HANDOFF:
  - TO: Delivery_Agent
    WHEN: delivery_postcode IS NOT SET
    SUMMARY: "Confirm the delivery postcode for a refill."
    HISTORY: none
    RETURN: true
    ON_RETURN:
      action: continue
      MAP:
        delivery_postcode: delivery_postcode

COMPLETE:
  - WHEN: delivery_postcode IS SET
    RESPOND: "Thanks. Your refill ships to {{delivery_postcode}}."
```

`agents/delivery-agent.agent.abl`

```yaml
AGENT: Delivery_Agent
GOAL: "Collect the delivery postcode and hand control back"

GATHER:
  delivery_postcode:
    PROMPT: "What is the delivery postcode?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: delivery_postcode IS SET
    RESPOND: "Thanks. I have your postcode."
```

Variable sources:

- `delivery_postcode` in the child is a `GATHER` field.
- `delivery_postcode` in the parent is a `MEMORY` variable. `MAP` fills it.

The parent's `COMPLETE` rule ends the conversation. Remove it if the customer must continue.

## How it works

1. `delivery_postcode IS NOT SET` is true, so the parent hands off. `RETURN: true` makes the parent wait.
2. The child talks to the customer and gathers its field.
3. The child's `COMPLETE` rule fires and control returns.
4. The platform applies `ON_RETURN`: `CLEAR`, `MAP`, `SET`, then `CALL`. See [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff).
5. The `action` runs:
   - `continue` checks the parent's `WHEN` routes at once, except the one that just returned. It does not replay the customer's message.
   - `resume_intent` replays a customer message so the parent can route it.

### If the child hands back early

The child can return without finishing, for example when the customer changes topic. Then:

- `MAP` copies only the values that the child has.
- `SET` still runs. Do not use `SET` to mark success.
- In the example, the postcode stays empty, so the parent hands off again on a later message.

The child's model decides when to hand back. Until then, the customer stays with the child.

### Rules for `MAP`

Fields:

- The child field is on the left.
- The child must declare or produce it. Otherwise compilation fails with `UNKNOWN_HANDOFF_RETURN_FIELD`. The check covers local children with `RETURN: true`.

Values:

- A missing child value is skipped.
- An empty or `null` value never overwrites a parent value.
- The parent variable's `TYPE` is not enforced. A text value can land in a `number` variable.

Targets:

- Do not use reserved names, such as `session_id`. The platform logs `memory_error` and skips `SET`. If the child completes, other `MAP` lines can still copy. If the child hands back early, nothing applies.
- `ON_RETURN` without `RETURN: true` never runs. The compiler warns with `HANDOFF_ON_RETURN_WITHOUT_RETURN`.

### Rules for `RETURNS`

- The child field is on the left.
- The platform looks for it in the delegate result, then the child's JSON reply, then the child's session values.
- A missing value is skipped. A partial return counts as success.
- If no field maps, the delegate fails and `ON_FAILURE` runs.
- An empty string never overwrites a parent value. Return `null` to clear one.
- A secret-like field, such as `session_token`, arrives as `[REDACTED]`.
- The compiler warns with `UNKNOWN_DELEGATE_RETURN_FIELD` when the child does not declare the field.
- The full result also goes to the `USE_RESULT` variable. The default is `delegate_result`.

## Common variations

### Map a delegate result

A delegate returns two values to the caller.

```yaml
DELEGATE:
  - TO: Refund_Checker
    WHEN: order_id IS SET
    PURPOSE: "Check whether the order qualifies for a refund"
    INPUT:
      order_id: order_id
    RETURNS:
      eligible: refund_eligible
      reason: refund_reason
    USE_RESULT: refund_check
```

`RETURNS` sits on the `DELEGATE` entry, so it applies however the delegate starts.

This snippet needs the caller `MEMORY` fields and the `Refund_Checker` agent from [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result).

### Map several fields and replay the request

Add more `MAP` lines. Use `resume_intent` when the parent must route the customer's message again with the new values.

```yaml
    ON_RETURN:
      action: resume_intent
      MAP:
        delivery_postcode: delivery_postcode
        delivery_window: preferred_window
```

This is an illustrative fragment. `delivery_window` must be a child field and `preferred_window` a parent variable. The compiler can warn `UNUSED_REQUIRED_GATHER_FIELD` on a child that asks for a required field but never reads it, even if you map it. Read the field in the child's `COMPLETE` condition.

### Reuse return behavior with a handler

Define a named handler in `RETURN_HANDLERS` when several routes share the same return behavior. A handler cannot combine `RESPOND` with `RESUME_INTENT`. See [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff).

### Remote children

A remote child can return values in an A2A `data` part with a `returnValues` object. `MAP` reads its keys. The compiler does not check them, so a wrong key is skipped without an error. See [Preserve context when calling remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

## Verification

1. Validate both files together. Expect no errors and no warnings.
2. Send "Refill my prescription."
3. Expect a `handoff` trace event to `Delivery_Agent` with `returnExpected: true`.
4. Answer the postcode.
5. Expect a `handoff_return_handler` trace event with `delivery_postcode` in `mappedFields`.
6. Expect the parent reply "Your refill ships to" followed by your postcode.
7. In a new session, ask about something else before you give the postcode. If the child hands back, expect no "ships to" reply.
8. Change the `MAP` child field to `postcode`. Expect `UNKNOWN_HANDOFF_RETURN_FIELD`. Revert the change.

## Production readiness checklist

- Every `MAP` and `RETURNS` entry names a field that the child sets on success.
- Every parent target is declared in `MEMORY`, read by the parent, and not reserved.
- `SET` lines are safe to run when the child hands back early.
- Parent rules check the mapped variable itself.
- A failure path exists for the child. For a handoff, see [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff). For a delegate, set `ON_FAILURE`.
- Tests cover a full return, a partial return, an early hand-back, and a failed delegate.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Leaving out `MAP` | On completion, same-named gathered fields still arrive, so it looks fine. | Map each value. A renamed field then does not go unnoticed. |
| Swapping the sides of `MAP` | `PASS` and `INPUT` read in the other direction. | Write the child field first. |
| Using `SET` as a success flag | It also runs on an early hand-back. | Check the mapped variable. |
| Writing `ON_RETURN` with `RETURN: false` | The route looks complete. | Set `RETURN: true`. |
| Mapping into a variable that nothing reads | The mapping looks done. | Read it in `COMPLETE`, `FLOW`, or a route `WHEN`. |
| Using a type name as a `RETURNS` target | `string` reads as a schema. | Use a real variable name. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The parent variable stays empty | The child has no value, or the names differ and `MAP` is missing. | The child field and `mappedFields`. No `handoff_return_handler` event can mean nothing was mapped. |
| The parent confirms with a blank value | A `SET` flag passed after an early hand-back. | Check the mapped variable instead. |
| "This conversation has been completed." | The parent's `COMPLETE` rule fired. | Whether the parent needs that rule. |
| The compile fails with `UNKNOWN_HANDOFF_RETURN_FIELD` | The child does not declare the mapped field. | The child `GATHER` and `MEMORY`. |
| `SET` values are missing after the child returns | A return target is reserved. | `memory_error` events. |
| The delegate fails with "completed without required return values" | No `RETURNS` field mapped. | The child field names and the `delegate_complete` event. |
| The warning `UNKNOWN_DELEGATE_RETURN_FIELD` appears | The child does not declare the field. | The child `MEMORY` and flow. |

## Related HowTos

- [Transfer control to another agent and return later](/agent-platform/abl/how-to/returnable-agent-handoff)
- [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result)
- [When to use HANDOFF instead of DELEGATE](/agent-platform/abl/how-to/use-handoff-instead-of-delegate)
- [When to use DELEGATE instead of HANDOFF](/agent-platform/abl/how-to/use-delegate-instead-of-handoff)
- [Resume after a child or human agent completes](/agent-platform/abl/how-to/resume-after-child-or-human-agent)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
