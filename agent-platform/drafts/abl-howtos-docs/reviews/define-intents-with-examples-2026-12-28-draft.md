# Define intents with examples and keyword patterns

Use this pattern when a supervisor must classify what the customer wants, and you need to write the definitions that drive that classification.

## Concept

An intent is a category the supervisor can route on. You declare it in the `INTENTS:` section. The supervisor's handoff rules then test `intent.category`.

What matches a message depends on **Runtime Config** > **Reasoning Pipeline** > **Enable Pipeline** in your project. It is off by default. This article covers reasoning supervisors.

| Enable Pipeline | What matches the message |
| --------------- | ------------------------ |
| Off (default) | Keyword patterns first. A match routes directly. Otherwise, the supervisor's model picks a handoff and reads your descriptions. |
| On | A classifier model reads your descriptions and returns a category and a confidence. |

Write descriptions in `INTENTS:` for the models, and exact keywords in `NLU:` `categories:`.

Know these limits before you write intents:

- `INTENTS:` takes a category name and an optional description. It has no examples, keywords, patterns, or priority properties.
- Models see the category name and description. They see patterns only when an intent has no description, because the compiler then writes one from the patterns.
- Keyword patterns come only from `NLU:` `categories:`.
- `NLU:` `intents:` (with `EXAMPLES`, `EXAMPLES_FILE`, and intent-level `PATTERNS`) is accepted by the compiler, but the runtime does not use it.

Write your examples inside the description, as phrases the model can learn from.

## Minimal working example

A front desk supervisor classifies two intents with descriptions and keyword patterns. It routes each intent to a specialist.

The specialists are short stand-ins in the same project. Replace them with your real agents.

`agents/support-front-desk.agent.abl`

```yaml
SUPERVISOR: Support_Front_Desk
GOAL: "Identify what the customer needs and route to the right specialist."

PERSONA: |
  Calm front desk coordinator. Keep questions short.

INTENTS:
  LEXICAL_FALLBACK: when_unavailable
  billing_question: "Questions about invoices, charges, refunds, or payment methods"
  order_status: "Where an order is, delivery dates, tracking"
  human_help

NLU:
  categories:
    - NAME: billing_question
      PATTERNS: ["invoice", "refund", "double charge"]
    - NAME: order_status
      PATTERNS: ["where is my order", "track my package"]

HANDOFF:
  - TO: Billing_Specialist
    WHEN: intent.category == "billing_question"
    CONTEXT:
      summary: "Customer has a billing question."
    RETURN: false
  - TO: Order_Specialist
    WHEN: intent.category == "order_status"
    CONTEXT:
      summary: "Customer asks about an order."
    RETURN: false
```

`agents/billing-specialist.agent.abl`

```yaml
AGENT: Billing_Specialist
GOAL: "Answer billing questions for the verified account."

COMPLETE:
  - WHEN: true
    RESPOND: "Billing handled."
```

`agents/order-specialist.agent.abl`

```yaml
AGENT: Order_Specialist
GOAL: "Answer order status questions."

COMPLETE:
  - WHEN: true
    RESPOND: "Order handled."
```

Variable sources:

- `intent.category` is set by a keyword match, the classifier, or the supervisor model's handoff call.
- `human_help` has no description and no route. Add a route if the supervisor must act on it.

## How it works

Syntax of `INTENTS:`:

| You write | Result |
| --------- | ------ |
| `name: "description"` | A category with a description. Single or double quotes work. |
| `name` on its own | A category with no description. |
| `- name: "description"` | The dash list form also works. |
| `name: description` without quotes | Warning `W463`. The category is dropped. |
| A name with a hyphen, such as `billing-help` | Warning `W463`. The category is dropped. |
| A trailing comment on the line | Warning `W463`. The category is dropped. |
| A block with `DESCRIPTION:`, `EXAMPLES:`, or `KEYWORDS:` under the name | Warning `W463` for each line. `DESCRIPTION:` is accepted as a category named `DESCRIPTION`. |
| `LEXICAL_FALLBACK: never`, `when_unavailable`, or `always` | Sets the keyword fallback policy. The default is `when_unavailable`. An invalid value gives `W460`. |
| A duplicate category | Warning `W462`. The first one wins. |
| Two `INTENTS:` sections | They merge. |

If every entry is invalid, the section silently becomes "inferred" mode. In that mode the compiler builds the category list from the values in your `WHEN` conditions, adds `greeting`, `farewell`, and `escalation`, and stops checking category spelling.

Syntax of the `NLU:` `categories:` list:

- Write `- NAME: category` and `PATTERNS: [...]` with uppercase keys. Lowercase keys are ignored.
- Write the pattern list on one line. A multi-line pattern list is silently empty.
- The `NAME` must match a category in `INTENTS:`, or it adds a new category.
- A trailing comment on `PATTERNS` corrupts the list. A comma inside a quoted pattern splits it.
- If an `INTENTS:` entry has no description, the compiler writes one from the patterns, as "Examples: invoice, refund".

Keyword matching:

- With Enable Pipeline off, it runs on each message. A match sets `intent.category`, and the first `HANDOFF` rule that is true routes without a model call.
- With Enable Pipeline on, keywords do not route by themselves, even if the classifier fails.
- `LEXICAL_FALLBACK: never` or `shortCircuit.enabled: false` turns keyword routing off.
- It matches whole words and phrases, without regard to case. It does not stem words or match plurals. "cancel order" does not match "cancel orders".
- When several patterns match, an exact match wins, then more words, then longer text, then the category declared first.
- It picks one category. A second request in the same message is not routed by keywords.
- Its confidence is 0.5. A route that requires more does not route directly.

How the classifier runs, with Enable Pipeline on:

1. It reads the message, the supervisor's goal and limitations, and the categories with their descriptions. It returns a category and a confidence.
2. A category that is not in the list is dropped.
3. The supervisor evaluates its `HANDOFF` rules in order. The first true `WHEN` wins. `intent.category` and `intent.confidence` are available in the condition.
4. A single category at or above the short-circuit threshold (0.85) routes directly. See [Configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline).

With Enable Pipeline off and no keyword match, the supervisor's model names the category when it calls a handoff.

The platform has no priority setting for intents. Overlap is settled by the order of `HANDOFF` rules, and by the keyword ordering above.

## Common variations

### Write examples in the description

Put contrasting examples in the description. Name what the intent includes and what it does not.

```yaml
INTENTS:
  billing_question: "Invoices, double charges, refunds, or changing a payment method. Not delivery or tracking."
  order_status: "Where a parcel is, delivery dates, tracking numbers. Not refunds."
```

This is a section snippet. Replace the `INTENTS:` section in the minimal example.

### Use only a description, no keywords

Leave out the `NLU:` section when a model should decide every message.

### Avoid confidence gates as a safeguard

Do not rely on `intent.confidence` in a `WHEN` to block weak matches. A keyword match scores 0.5. A handoff that the supervisor's model chooses is usually judged on the model's own value. A `>=` gate also raises the compile warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED`.

### Declare categories from routes

An agent with no `INTENTS:` and no `NLU:` section infers categories from its `WHEN` values. Prefer an explicit `INTENTS:` section, because the compiler then warns about a mistyped category with `UNDECLARED_INTENT_CATEGORY`.

## Verification

1. Run the validator on all three files. Expect no errors and no warnings.
2. Say "I was charged twice for invoice 22". Expect a handoff to `Billing_Specialist`.
3. Say "where is my order". Expect a handoff to `Order_Specialist`.
4. With Enable Pipeline off, open `pipeline_intent_bridge` in the trace. Expect the source `native_lexical` and the matched pattern.
5. Say "refunds please". Expect no keyword match, because plurals do not match. The model can still route it.
6. With Enable Pipeline on, open `pipeline_classify` for the category and confidence, and `pipeline_routing_resolve` for the rule that matched.

## Production readiness checklist

- Every description is quoted, one line, and states what the intent excludes.
- No category name contains a hyphen.
- No line has a trailing comment.
- `NLU:` `categories:` uses uppercase keys and one-line pattern lists.
- Every category used in a `WHEN` is declared. The compiler warns `UNDECLARED_INTENT_CATEGORY` otherwise.
- `LEXICAL_FALLBACK` is set on purpose.
- Tests cover a clear request, an overlapping request, an off-topic request, and a plural keyword.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Adding `EXAMPLES:` or `KEYWORDS:` under an intent | Other NLU tools have them. | Put examples in the description. Put keywords in `NLU:` `categories:`. |
| Leaving the description unquoted | YAML allows it. | Quote it. An unquoted description drops the category. |
| Using `NLU:` `intents:` for examples | The section looks like the place. | The runtime ignores it. |
| Expecting keywords to guide the model | Patterns look like hints. | The model reads the description only. |
| Expecting priority between intents | Routing tools have it. | Order the `HANDOFF` rules. |
| Writing a multi-line `PATTERNS` list | Lists look natural. | Write `PATTERNS: [a, b]` on one line. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The compile warns `W463` | A line in `INTENTS:` is unquoted, hyphenated, or has a comment. | The line named in the warning. |
| The compile warns `UNDECLARED_INTENT_CATEGORY` | A `WHEN` names a category that is not declared, or its entry was dropped. | The `INTENTS:` entries. |
| The wrong specialist gets the request | Two descriptions overlap, or the route order is wrong. | The descriptions and the `HANDOFF` order. |
| Keywords never route | Enable Pipeline is on, `LEXICAL_FALLBACK` is `never`, or `shortCircuit.enabled` is `false`. | The project setting and the agent file. |
| A plural does not match | Keyword matching has no stemming. | Add each form to `PATTERNS`. |
| A category is missing from the model's list | The entry was dropped by `W463`. | The warnings. |

{{related}}

- [Route users by detected intent](/agent-platform/abl/how-to/route-by-user-intent)
- [Design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Detect multiple intents in one user message](/agent-platform/abl/how-to/detect-multiple-intents)
- [Improve intent matching with domain glossary and embeddings](/agent-platform/abl/how-to/improve-intent-matching)
- [Configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline)
