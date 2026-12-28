# Improve intent matching with domain glossary and embeddings

Use this pattern when the supervisor routes some requests to the wrong agent, and you need to know which settings improve matching and which ones do nothing.

## Concept

Improve what the models read, then tune. What matches a message depends on **Runtime Config** > **Reasoning Pipeline** > **Enable Pipeline** (off by default, labeled experimental). Off: keyword patterns route first, and the supervisor's model handles the rest. On: a classifier model reads your intent descriptions. This article covers reasoning supervisors.

Two settings that other tools use for matching are not active in this release:

- Embeddings and a domain glossary in the `NLU:` section compile, but nothing in the runtime reads them.
- `NLU:` `intents:` with `EXAMPLES` or `EXAMPLES_FILE` is parsed and ignored.

A top-level `GLOSSARY:` section is a compile error, `E105`.

Use the settings below instead.

| Lever | What it improves | Where |
| ----- | ---------------- | ----- |
| Intent descriptions | The text the models read for each category. The best lever. | `INTENTS:` |
| Tool names and descriptions | The classifier also reads your domain tools. | `TOOLS:` |
| Agent goal and limitations | The scope that the classifier uses. | `GOAL`, `LIMITATIONS` |
| Keyword patterns | Direct routing on exact words when Enable Pipeline is off. | `NLU:` `categories:` |
| Thresholds | How confident the classifier must be to route directly. | `EXECUTION.pipeline` |
| Entity synonyms and hints | Matching of values inside a request. | `ENTITIES:` |
| Extraction mode | Which engine extracts values. | Project runtime configuration |

## Minimal working example

A help desk supervisor writes specific descriptions and adds keyword patterns. Its `EXECUTION.pipeline` block raises the short-circuit threshold, and applies only when Enable Pipeline is on in the project.

The specialists are short stand-ins in the same project. Replace them with your real agents.

`agents/help-desk.agent.abl`

```yaml
SUPERVISOR: Help_Desk
GOAL: "Route billing and shipping requests with clear intent definitions and a keyword fallback."

INTENTS:
  LEXICAL_FALLBACK: when_unavailable
  billing_help: "Invoices, double charges, refunds, or changing a payment method."
  shipping_help: "Where a parcel is, delivery dates, tracking numbers, or a wrong address."

NLU:
  categories:
    - NAME: billing_help
      PATTERNS: ["invoice", "refund", "double charge"]
    - NAME: shipping_help
      PATTERNS: ["where is my parcel", "track my order"]

EXECUTION:
  pipeline:
    enabled: true
    shortCircuit:
      enabled: true
      confidenceThreshold: 0.9

HANDOFF:
  - TO: Billing_Agent
    WHEN: intent.category == "billing_help"
    RETURN: false
    SUMMARY: "Customer needs billing help."
  - TO: Shipping_Agent
    WHEN: intent.category == "shipping_help"
    RETURN: false
    SUMMARY: "Customer needs shipping help."
```

`agents/billing-agent.agent.abl`

```yaml
AGENT: Billing_Agent
GOAL: "Answer billing questions."
COMPLETE:
  - WHEN: true
    RESPOND: "Billing handled."
```

`agents/shipping-agent.agent.abl`

```yaml
AGENT: Shipping_Agent
GOAL: "Answer shipping questions."
COMPLETE:
  - WHEN: true
    RESPOND: "Shipping handled."
```

## How it works

### Write descriptions the classifier can separate

- State what each intent includes and what it excludes. "Not delivery or tracking" helps more than a longer list of examples.
- Use distinct vocabulary in each description.
- Keep each description to one quoted line. See [Define intents with examples and keyword patterns](/agent-platform/abl/how-to/define-intents-with-examples).
- Write clear tool descriptions. The classifier reads them.

### Keyword patterns

With Enable Pipeline off, a pattern match in `NLU:` `categories:` routes without a model call. With it on, patterns do not route by themselves, even if the classifier fails. `LEXICAL_FALLBACK: never` or `shortCircuit.enabled: false` turns keyword routing off.

- Matching is by whole word or phrase, without regard to case. There is no stemming. Add each plural form.
- A keyword match has a confidence of 0.5, and picks one category only.
- A pattern does not guide a model. It reaches a model only as an "Examples:" description when the intent has no description.

### Thresholds

Except for the route condition, these apply only when Enable Pipeline is on.

| Setting | Default | Effect |
| ------- | ------- | ------ |
| `shortCircuit.confidenceThreshold` | 0.85 | Routes straight to the target when a single intent reaches it. Raise it to send more messages to model reasoning. |
| `intentBridge.guidedThreshold` | 0.5 | The lowest confidence for guided routing, which can hide the other route tools from the model. |
| `intentBridge.programmaticThreshold` | 0.85 | Used for the out-of-scope decline only. |
| `intent.confidence >= x` in a route | none | Not a safeguard. The supervisor's model can still hand off with its own confidence value. |
| `pipeline.keywordVeto.keywords` | none | Blocks the short-circuit when the message holds a listed word or a word from a domain tool name. |

Write the pipeline keys in camelCase in an agent file. The project runtime configuration holds the master switch, the classifier model, and the range-checked values from 0 to 1. Snake_case keys are ignored without a warning.

### Entity matching

Entity values match better with `SYNONYMS`, `VALUES`, `DESCRIPTION`, and `EXTRACTION_HINTS`. The project extraction mode sets the stages. The values are `auto`, `pattern_ml`, `ml`, `pattern_llm`, `llm`, and `pattern`. The project extraction confidence threshold defaults to 0.5. See [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms).

### Not available

These are not configurable in ABL today:

- Few-shot examples for the classifier.
- Per-intent keywords for the model.
- An embedding index.
- A classifier prompt, temperature, or timeout.
- A per-language classifier.
- A glossary that reaches the model.

A decision-model provider tier can run before the classifier. It is project configuration only, it is off by default, and a tenant flag controls it.

## Common variations

### Add keyword patterns for obvious requests

With Enable Pipeline off, add `NLU:` `categories:` for requests that exact words identify. Use specific phrases, because a match routes without a model check.

### Do not use confidence to protect a sensitive route

A `WHEN` with `intent.confidence >= 0.8` does not reliably block a weak match. A `>=` gate also raises the compile warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED`.

### Turn the keyword fallback off

Set `LEXICAL_FALLBACK: never` when a keyword match is worse than no match.

## Verification

1. Run the validator on all three files. Expect no errors and no warnings.
2. Build a test set of 20 real messages per intent, plus 10 off-topic messages.
3. Turn Enable Pipeline on. Run each message. In the trace, record the category and confidence from `pipeline_classify`.
4. Open `pipeline_routing_resolve` to see which route matched.
5. Open `llm_call` for the raw classifier reply when a result looks wrong.
6. Change one description or threshold. Run the set again. Compare.
7. Turn Enable Pipeline off and say "I need a refund". Expect `pipeline_intent_bridge` with the source `native_lexical`.

If production keeps the pipeline off, test with it off.

The platform has no ABL setting to run intent accuracy tests. Keep your test set and compare trace results by hand or with your own script.

## Production readiness checklist

- Every description separates its intent from the closest one.
- Every intent has a test set, and the results are recorded.
- The short-circuit threshold is set from test data.
- Costly actions do not depend on an `intent.confidence` gate.
- Keyword patterns exist only for requests that exact words identify, in singular and plural forms.
- No setting in the `NLU:` section that the runtime ignores is relied on.
- Pipeline keys are camelCase.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Adding `EXAMPLES` or an embeddings block to `NLU:` | The reference lists them. | They have no runtime effect. Improve the descriptions. |
| Adding a `GLOSSARY:` section | Other tools have one. | It is a compile error. |
| Expecting patterns to guide the model | Patterns look like hints. | They match exact words. Put meaning in the description. |
| Lowering thresholds to fix a miss | A lower value routes more. | Fix the description first. Test both sides of the threshold. |
| Expecting keyword matching to handle plurals | Search engines do. | Add each form. |
| Tuning on three examples | A few cases look enough. | Test at least 20 messages per intent. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The wrong agent gets a request | Two descriptions overlap. | `pipeline_classify` and the descriptions. |
| Many messages go to model reasoning | The short-circuit threshold is high. | `pipeline_tiered_action`. |
| A keyword match does not route | The route has a confidence gate above 0.5. | `intent.confidence` in `pipeline_intent_bridge`. |
| Keywords never route | Enable Pipeline is on, `LEXICAL_FALLBACK` is `never`, or `shortCircuit.enabled` is `false`. | The project setting and the agent file. |
| The compile warns `W463` | An intent line is unquoted, hyphenated, or has a comment. | The `INTENTS:` lines. |
| An entity value is not matched | The phrase is not a value, a synonym, or a hint. | The entity definition. |

{{related}}

- [Define intents with examples and keyword patterns](/agent-platform/abl/how-to/define-intents-with-examples)
- [Detect multiple intents in one user message](/agent-platform/abl/how-to/detect-multiple-intents)
- [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms)
- [Configure EXECUTION.pipeline models, modes, thresholds, and fallbacks](/agent-platform/abl/how-to/configure-agent-execution-pipeline)
- [Route users by detected intent](/agent-platform/abl/how-to/route-by-user-intent)
- [Debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
