# How to define clear responsibilities for each enterprise agent

Use this guide when an agent is too broad, too vague, or hard for builders and support teams to reason about.

## Concept

An agent responsibility is a contract. It states what the agent owns, what it can do, and what it must not do. It also states what information the agent needs and when it stops, hands off, or escalates.

Clear responsibilities make routing safer. A supervisor routes well only when every specialist has a distinct job.

| Surface       | What it defines                                                           |
| ------------- | ------------------------------------------------------------------------- |
| `GOAL`        | The business outcome the agent owns. Every agent must have one.           |
| `PERSONA`     | How the agent communicates. Optional.                                     |
| `LIMITATIONS` | What the agent should not claim or attempt.                               |
| `GATHER`      | Information the agent must collect.                                       |
| `CONSTRAINTS` | Conditions checked once their fields are collected. Before that, they do not block a handoff.                           |
| `TOOLS`       | External capabilities the agent can use.                                  |
| `HANDOFF`     | When another agent should take ownership.                                 |
| `DELEGATE`    | When another agent should provide a result while this agent stays active. |
| `COMPLETE`    | When the agent can finish the interaction.                                |

`LIMITATIONS` text goes into the prompt of specialist and standalone agents as boundaries the model should respect. The generated prompt of a supervisor with the router or orchestrator role does not include it. Other prompts also carry it: a custom `SYSTEM_PROMPT`, a FLOW step that uses reasoning, a direct answer that Knowledge Base search planning produces, and the intent classifier when the intent pipeline runs. A custom `SYSTEM_PROMPT` places the text where it writes `{{limitations}}`. Without that placeholder, the platform appends the limitations after the prompt. The platform does not enforce `LIMITATIONS`. For hard enforcement, add tools, constraints, guardrails, permissions, and handoff boundaries.

A validation error `E124` means the agent has no `GOAL`.

## Decision guide

| Use this design choice             | When it fits                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Keep one agent                     | One business owner, one data boundary, one tool set, and one success definition cover the work. |
| Split into specialist agents       | Different owners, permissions, policies, tools, or completion criteria are involved.            |
| Add handoff boundaries             | Another agent should own the rest of the customer journey.                                      |
| Add delegate boundaries            | The current agent needs a subtask result but should remain the active conversation owner.       |
| Add constraints, guardrails, tools | A limitation must be enforced rather than only described.                                       |
| Add human escalation               | Verification, safety, policy, or customer frustration requires a person.                        |

## Responsibility worksheet

Answer these questions before you write the agent.

| Question                                   | Example answer                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------- |
| What business outcome does this agent own? | Recover account access after identity verification.                       |
| What must it never do?                     | Bypass verification or answer billing questions.                          |
| What information must it collect?          | `account_id`, `verification_method`.                                      |
| Which tools or data can it use?            | Identity verification tools, account recovery tools.                      |
| When should it hand off?                   | Billing request, human request, verification cannot continue.             |
| How does it complete?                      | Required identity context is present and the next recovery step is clear. |

## Minimal working example: account-security specialist project

This example is a project-level set of three agents. The account-security agent holds the responsibility boundary. The two handoff targets are defined in the same project, so the set validates together.

`agents/account-security-agent.agent.abl`

```abl
AGENT: Account_Security_Agent
GOAL: "Verify identity and help users recover account access"

PERSONA: |
  Security-conscious account support specialist.
  Explains verification steps clearly.

LIMITATIONS:
  - "Cannot bypass identity verification"
  - "Cannot answer billing questions"

INTENTS:
  billing: "Billing, invoices, payments, or subscription charges"
  human_help: "User asks for a person or verification cannot continue"

GATHER:
  account_id:
    prompt: "What is your account ID?"
    type: string
    required: true
  verification_method:
    prompt: "How would you like to verify your identity?"
    type: string
    required: true

CONSTRAINTS:
  - REQUIRE account_id IS SET
    ON_FAIL: "I need your account ID before I can continue."

HANDOFF:
  - TO: Billing_Support_Agent
    WHEN: intent.category == "billing"
    PASS: [account_id]
    SUMMARY: "Customer needs billing support"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    PASS: [account_id]
    SUMMARY: "Customer needs a human agent or cannot continue verification"
    RETURN: false

COMPLETE:
  - WHEN: account_id IS SET AND verification_method IS SET
    RESPOND: "I can continue account recovery for {{account_id}} using {{verification_method}} verification."
```

`agents/billing-support-agent.agent.abl`

```abl
AGENT: Billing_Support_Agent
GOAL: "Answer billing questions after account-security handoff"

GATHER:
  account_id:
    prompt: "What account should I review?"
    type: string
    required: true

COMPLETE:
  - WHEN: account_id IS SET
    RESPOND: "I can continue billing support for {{account_id}}."
```

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the customer that a human specialist will take over, then escalate to the human support queue"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Customer needs a human specialist"
      PRIORITY: medium
  context_for_human:
    - account_id
```

The account-security agent owns identity verification and recovery. Billing and human assistance are outside that responsibility, so they are handoff boundaries.

`HANDOFF` targets are machine agents. `Live_Agent` reaches a person through `ESCALATE`. Its `WHEN: true` trigger escalates on its first turn. Escalation creates a task in the agent inbox. A live transfer also needs a human-agent connection, named in `routing` or set as the project default. Voice calls need `routing.voice.call_transfer_type` (`sip`, `pstn`, or `custom` with `custom_tools`). If a conditional `routing` list has no matching entry, no transfer starts. See the [ESCALATE reference](/agent-platform/abl/reference/multi-agent-and-supervisor#escalate).

## How the handoff boundaries work

The `INTENTS` section lists the categories the agent can recognize. A `WHEN` condition such as `intent.category == "billing"` reads the result of that classification. The compiler lowers each `HANDOFF` entry into a routing rule.

If a condition names a category that `INTENTS` does not declare, validation reports `UNDECLARED_INTENT_CATEGORY`. If a condition reads a field that has no value, an `==` comparison is false and a `!=` comparison is true. No error occurs.

Each `RETURN: false` entry transfers ownership. The target does not hand control back.

Neither `HANDOFF` entry declares `HISTORY`. Each target receives the full conversation history by default. Add an explicit `HISTORY` setting to send less.

`PASS: [account_id]` sends the account ID if the agent already has it. A handoff can happen first, and the target then collects it. Pass only fields that have a source in the sending agent.

## How to write strong goals

Weak goal: "Help customers with account stuff."

Strong goal: "Verify identity and help users recover account access."

A strong goal names the business outcome, the user, and the scope. It is narrow enough that an owner can say whether the agent succeeded.

## How to write useful limitations

| Limitation                            | Why it helps                                        |
| ------------------------------------- | --------------------------------------------------- |
| `Cannot bypass identity verification` | Prevents unsafe account recovery.                   |
| `Cannot approve refunds`              | Separates policy explanation from financial action. |
| `Cannot provide medical diagnosis`    | Draws a regulated-domain boundary.                  |

For regulated or high-risk actions, do not rely on limitations alone. Add hard boundaries through tools, constraints, guardrails, permissions, or human handoff.

## When to split an agent

Split an agent when it has more than one business owner or permission model. Split it when limitations conflict, tools differ by topic, or success criteria differ by request type.

Keep one agent when the same owner, policy, tools, data, and success criteria apply across the conversation.

Use `DELEGATE` instead of splitting when the active agent needs only a subtask result and should keep the user conversation.

## Verification

1. Validate the three agents together. Validating the account-security agent alone fails with `INVALID_HANDOFF_TARGET` because the targets are missing.
2. Send: "I need to recover my account." Confirm the agent gathers `account_id` and `verification_method`.
3. Send: "I have a billing question about account ACC9." Confirm the route goes to `Billing_Support_Agent` and passes `account_id`.
4. Send: "I want to talk to someone." Confirm the route goes to `Live_Agent` and an escalation starts.
5. Inspect the trace or debug output for the selected handoff target, the passed context, and the final active agent.

## Production readiness checklist

- Each specialist has one primary business owner and one primary outcome.
- Every handoff target exists in the project.
- Required fields are gathered or otherwise populated before tools, handoffs, or completion need them.
- Sensitive or regulated actions are enforced with tools, constraints, guardrails, permissions, or human handoff.
- Out-of-scope intents have handoff routes.
- Each channel has a tested human path: agent inbox, chat transfer, or voice transfer.
- Success, out-of-scope, human escalation, and failure paths have test utterances.
- Trace or debug output shows clear ownership transitions.

## Common mistakes

| Mistake                                  | Why it happens                                                   | How to avoid it                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Writing vague goals                      | The builder starts from a department name instead of an outcome. | Name the exact business outcome.                                                 |
| Treating limitations as hard enforcement | Limitations are easy to write and read.                          | Add constraints, tools, guardrails, permissions, or handoff for hard boundaries. |
| Creating overlapping specialists         | Teams define agents by org chart instead of user outcomes.       | Use distinct goals and test ambiguous requests.                                  |
| Handing off without context              | The boundary is defined, but the target lacks state.             | Pass only the fields the target needs and verify they are populated.             |
| Using an intent name that `INTENTS` does not declare | A typo in `intent.category == "..."`.                | Copy the category name from `INTENTS` and fix `UNDECLARED_INTENT_CATEGORY`.       |

## Troubleshooting

| Symptom                                    | Likely cause                                                      | What to check                                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| A specialist answers outside its area      | Goal or limitations are too broad, or no handoff boundary exists. | Tighten `GOAL`, add specific `LIMITATIONS`, and add `HANDOFF` routes.                         |
| `UNUSED_REQUIRED_GATHER_FIELD` warning     | The agent collects a required field but never uses it.            | Use the field in `COMPLETE`, tools, memory, handoff, delegate, or constraints. Or remove it.  |
| `INVALID_HANDOFF_TARGET` error             | The handoff target agent is not in the validation set.            | Validate the full project, or define the target agent.                                        |
| `UNDECLARED_INTENT_CATEGORY` warning       | A `WHEN` condition names a category missing from `INTENTS`.       | Add the category to `INTENTS` or correct the name.                                            |
| A handoff never fires                      | The condition reads a field with no value, or the message matches no category. | Check the `INTENTS` descriptions and the fields the `WHEN` condition reads. |
| The customer asked for a person and nothing happened | The target has no `ESCALATE` trigger, no human-agent connection for a live transfer, or a voice call without `call_transfer_type`. | Check the agent inbox, the `ESCALATE` routing, and the project default connection. |
| Supervisor routing is inconsistent         | Specialist responsibilities overlap.                              | Revisit each specialist's owner, outcome, and out-of-scope routes.                            |

## Related HowTos

- How to decide whether to build one agent or multiple specialist agents
- How to design a supervisor that routes users to specialist agents
- How to write effective agent goals, personas, instructions, and limitations
