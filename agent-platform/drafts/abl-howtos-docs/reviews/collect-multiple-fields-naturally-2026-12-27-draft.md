# Collect multiple fields across a natural conversation

Use this pattern when customers give several details in one message, in any order, and the agent must capture them all and ask only for what is missing.

## Concept

Collection works on all missing fields at once, not one at a time. When the customer says "Boston to Denver next Friday", one extraction pass can fill the origin, destination, and date. The agent then asks only for what is still empty.

Three settings shape how well this works.

| Setting | What it does |
| ------- | ------------ |
| `description` | Tells the extractor what the value means. `prompt` is the question. `inline_gather` ignores `description` and reads `prompt`. |
| `extraction_hints` | Gives example phrasings, such as "leaving JFK". The extractor sees them next to the field. |
| `inline_gather` | Moves extraction into the model's own turn through an `_extract_entities` tool. The model calls it before your domain tools. |

You have three ways to collect several fields.

| Mechanism | Use it when |
| --------- | ----------- |
| Top-level `GATHER` (default) | The model leads the conversation. A separate extraction pass runs before each reply. |
| Top-level `GATHER` with `inline_gather: true` | The model must collect and then call tools in the same turn, for example a search that needs the collected values. |
| `GATHER` in a `FLOW` step | You need a fixed step, one combined question, and corrections. |

## Minimal working example

A flight search agent collects the origin, destination, and date in any order. When the required fields are complete, the model can call the search tool.

The search tool is a project-local assumption. Bind it to your flight search service in Project Tools.

`agents/flight-search-agent.agent.abl`

```yaml
AGENT: Flight_Search_Agent
GOAL: "Find flights once origin, destination, and travel date are known."

PERSONA: |
  Efficient travel assistant. Use what the traveler already said and ask only for what is missing.

EXECUTION:
  temperature: 0.2
  max_iterations: 8
  inline_gather: true

TOOLS:
  search_flights(origin: string, destination: string, depart_date: string, passengers?: number) -> {flights: object[]}
    description: "Search available flights for a route and date."
    effect: read_only
    parameters:
      origin:
        description: "Departure city or airport code."
      destination:
        description: "Arrival city or airport code."
      depart_date:
        description: "Departure date in YYYY-MM-DD format."
      passengers:
        description: "Number of travelers. Defaults to one when omitted."

GATHER:
  origin:
    prompt: "Which city are you flying from?"
    description: "Departure city or airport"
    type: string
    extraction_hints:
      - "from Boston"
      - "leaving JFK"
  destination:
    prompt: "Where do you want to fly to?"
    description: "Arrival city or airport"
    type: string
    extraction_hints:
      - "to Denver"
      - "heading to LAX"
  depart_date:
    prompt: "What date do you want to leave?"
    type: date
    semantics:
      temporal: future
  passengers:
    prompt: "How many passengers?"
    type: integer
    required: false
```

Variable sources:

- `origin`, `destination`, `depart_date`, and `passengers` are `GATHER` fields. The customer supplies them, in any order.
- The model passes the collected values to the tool as arguments.

Do not add a `COMPLETE` condition on these fields. It replaces the model's reply with its own text and ends the conversation, even if no search ran.

## How it works

Without `inline_gather` (the default):

1. Before the model replies, the runtime makes one extraction call for all missing fields.
2. It validates and stores the good values.
3. The model sees what is collected and asks for the rest. It chooses the order of the questions. `GOAL` and `PERSONA` guide it.

This pass reads only missing fields, so a correction to a collected value is ignored. To accept corrections, use `inline_gather: true` or a `FLOW` step with `CORRECTIONS: true`.

With `inline_gather: true`:

1. The model receives an `_extract_entities` tool built from the active fields.
2. The prompt shows "Already collected" and "Still needed" lists.
3. The separate extraction pass is skipped.
4. Until the required fields are complete, the runtime hides domain tools. Handoff, delegate, internal, and `_extract_entities` tools stay. A domain tool call made in the same response as the extraction fails with `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE`. The model can call it in its next step, in the same turn.
5. If the model never calls `_extract_entities`, a fallback extraction runs after the reply. That reply does not use the values.

Rules that apply:

- A supervisor that routes with a model tool does not offer the extraction tool. It carries inferred values in the routing context instead.
- On voice channels with the voice latency profile, `inline_gather` is on by default. An explicit `false` turns it off. Write `true` and `false` in lowercase. `True` or `yes` reads as `false`.
- `extraction_hints` appear in the tool description as "(hints: ...)". They do not change the question.
- When you omit `description`, the extractor reads `prompt`.
- Field order is declaration order. There is no scheduling. Put the most important fields first.

## Common variations

### One combined question in a FLOW step

A `FLOW` step asks for all missing fields at once. Set `PRESENT` for the introduction. Omit the step `PROMPT`, so the question lists each missing field's `prompt`, one per line. Set `CORRECTIONS: true` so the customer can fix a value. Set `MAX_ATTEMPTS` and `ON_EXHAUSTED` to hand off. Every reply to the step counts as an attempt.

An invalid value gets a generic "That answer doesn't look right." State the format in the field `prompt`.

`agents/beneficiary-setup.agent.abl`

```yaml
AGENT: Beneficiary_Setup
GOAL: "Collect beneficiary details in one step and let the customer correct any value before continuing."

PERSONA: |
  Precise payments assistant. Accept several details in one message.

FLOW:
  entry_point: collect_beneficiary

  steps:
    - collect_beneficiary
    - confirm_details
    - save_beneficiary
    - hand_off_to_agent

  collect_beneficiary:
    REASONING: false
    PRESENT: "Please send these details. One message is fine."
    GATHER:
      FIELDS:
        - beneficiary_name: required
          prompt: "Full legal name on the account"
        - beneficiary_account: required
          prompt: "Account number or IBAN (8 to 34 capital letters or digits, no spaces)"
          validate: "^[A-Z0-9]{8,34}$"
        - country: optional
          prompt: "Country of the bank"
          extraction_hints:
            - "bank in Germany"
            - "UK account"
      STRATEGY: llm
    CORRECTIONS: true
    MAX_ATTEMPTS: 4
    ON_EXHAUSTED: hand_off_to_agent
    THEN: confirm_details

  confirm_details:
    REASONING: false
    RESPOND: "Save {{beneficiary_name}}, account {{beneficiary_account}}{{#if country}}, country {{country}}{{/if}}? Reply yes to save, no for an agent, or say what to change."
    ON_INPUT:
      - IF: input == "yes" OR input == "Yes"
        THEN: save_beneficiary
      - IF: input == "no" OR input == "No"
        THEN: hand_off_to_agent
      - ELSE:
        THEN: collect_beneficiary

  save_beneficiary:
    REASONING: false
    RESPOND: "Beneficiary {{beneficiary_name}} saved."
    THEN: COMPLETE

  hand_off_to_agent:
    REASONING: false
    RESPOND: "I will connect you with an agent."
    THEN: ESCALATE
```

The step does not ask for `country`, because it is optional. It captures the country when the customer mentions it before the confirmation. At the confirmation, the customer can change a captured value but cannot add a skipped country.

A reply of exactly `no` or `No` hands off to an agent. `MAX_ATTEMPTS` does not limit the confirmation. A reply such as `nope` that changes nothing shows it again, with no limit.

### Capture a fixed-shape value with a pattern

Set `extraction_pattern` and `extraction_group` for a value such as a reference number. The pattern runs on the raw message and needs no model call. See [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values).

### Pick the extraction engine

`strategy` sets the engine per field: `auto`, `ml`, `llm`, `hybrid`, or `pattern`. In a `FLOW` step, a block-level `STRATEGY` applies to the whole step. A field setting wins over the block, and the block wins over the project setting. An `ml` field does not fall back to `llm`. A `pattern` field with no `extraction_pattern` extracts only built-in email and phone values.

## Verification

1. Run the validator. Expect no errors. The beneficiary example warns `SCRIPTED_ON_INPUT_FIRST_MATCH`. This is expected, because `yes` and `no` cannot both match.
2. Say "I need a flight from Boston to Denver next Friday". Expect an `_extract_entities` call, then a search, with no questions about the route or date.
3. Say "I need a flight to Denver". Expect the agent to ask for the origin and the date.
4. Give the missing values in one reply. Expect the search to run.
5. In the beneficiary example, give the name and account in one message. Expect the confirmation, with no country.
6. At the confirmation, say "Change the name to Ana Peres". Expect the confirmation again with the new name. Then reply `no`. Expect the handoff.
7. In the trace, open the `dsl_collect` events. The mode is `inline_gather`, `inline_gather_fallback`, `reasoning_gather`, or `gather`. Check the extracted fields.
8. When a tool call arrives too early, look for the `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE` result.

## Production readiness checklist

- Each field has a clear `prompt` and `description`. Fields that are hard to extract have `extraction_hints`.
- Each fixed-format field has a `validate` rule, and the customer sees the format before answering.
- Required fields are first in the list.
- `inline_gather` is set to a lowercase `true` or `false` on purpose.
- Tools that need collected values are listed in the agent, with parameter descriptions.
- Tests cover all values in one message, values in any order, a partial message, and a correction.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Writing `inline_gather: True` | Other languages accept it. | Write lowercase `true`. |
| Setting `inline_gather` on an agent with no `GATHER` | The flag looks global. | Add a `GATHER` section. The flag does nothing without fields. |
| Expecting the question order to follow a script | The model chooses. | Use a `FLOW` step for a fixed order. |
| Using `{{_missingList}}` in a step `PROMPT` | It looks like a list of questions. | It prints field names, such as `beneficiary_account`. Omit the step `PROMPT`. |
| Adding `COMPLETE` on the collected fields | It looks like the way to finish. | Let the model reply after the tool call. |
| Putting hints on a field and expecting them to change the question | Hints sound like prompts. | Hints guide extraction only. Change `prompt` to change the question. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent asks for a value the customer already gave | Extraction missed it. | `description`, `extraction_hints`, and the `dsl_collect` result. |
| A tool call returns `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE` | Required fields were not complete when the model called the tool. | The model retries in its next step. If it does not, check the missing fields. |
| A corrected value is ignored | Without `inline_gather`, only missing fields are extracted. | Set `inline_gather: true`, or use `CORRECTIONS: true` in a `FLOW` step. |
| The agent answers without searching | A required field is missing, the model skipped the tool, or a `COMPLETE` condition ended the turn. | The collected fields, `GOAL`, and `COMPLETE`. |
| An optional value is missed | Without `inline_gather`, model extraction skips optional fields that have no `strategy` or `extraction_pattern`. | Add `strategy: llm` to the field. `extraction_hints` alone are not enough. |
| The confirmation repeats | The reply is not `yes` or `no` and changes nothing. `MAX_ATTEMPTS` does not count it. | Add an `ON_INPUT` branch for each exit word. |
| A `FLOW` question shows field names | The step `PROMPT` uses `{{_missingList}}`. | Remove the step `PROMPT`. |
| `retry_prompt` or `error_message` does not show in a `FLOW` step | The step shows its generic rejection line. | Put the format in the field `prompt`. |

## Related HowTos

- [Collect information with global GATHER](/agent-platform/abl/how-to/collect-with-global-gather)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Collect required and optional fields from users](/agent-platform/abl/how-to/collect-required-and-optional-fields)
- [Silently extract values without asking the user](/agent-platform/abl/how-to/silently-extract-values)
- [Infer values from conversation context](/agent-platform/abl/how-to/infer-values-from-context)
- [Progressively collect fields only when needed](/agent-platform/abl/how-to/progressively-collect-fields)
