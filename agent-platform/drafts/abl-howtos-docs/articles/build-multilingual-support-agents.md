# How to build multilingual support agents

Use this pattern when one support experience serves customers in several languages. The agent takes or detects the customer's language and replies in it. Tools, enum values, and business rules stay in one language. Fixed messages come from per-language files. A customer who asks for a person reaches staff who speak the language.

Before you start, read [Build multilingual agents](/agent-platform/best-practices/multilingual-agents). It covers the language policy, translation ownership, voice settings, and testing in each language. This article shows how to build the pattern in ABL.

## Concept

Five decisions shape this pattern.

| Decision | Choose | Why |
| -------- | ------ | --- |
| Where the language comes from | Take a saved language at session start. Detect it from the customer's messages. Use both. | A saved language is stable. Detection follows the customer when they switch. |
| Who writes the reply | A `REASONING: true` step or reasoning agent writes in the current language. A fixed `RESPOND` needs a locale entry. | The platform never translates a fixed `RESPOND`. |
| What stays language-neutral | Tool names, parameters, enum values, field names, and conditions. | Rules and integrations then work for every language. |
| How the customer says a choice | Add synonyms for each language to the entity. | Enum matching is exact. A missing synonym is rejected. |
| Who takes the escalation | Route to a queue by language with conditional `routing` entries. | A person who speaks the language takes the conversation. |

The example has three agents.

| Agent | Role | Language behavior |
| ----- | ---- | ----------------- |
| `Global_Support_Supervisor` | Routes by intent. | Sets the starting language from a saved preference. Switches on detection. |
| `Order_Support_Agent` | Reads order status in a `FLOW`. | Fixed replies come from locale files. Escalates to a queue for the language. |
| `Live_Support_Agent` | Gathers the help topic, then escalates. | Entity synonyms in three languages. Routes by language. |

### How the platform picks the language

The platform picks the current language for each turn. It takes the first source that has a value, from highest to lowest.

| Order | Source | Example |
| ----- | ------ | ------- |
| 1 | An authored language set by `SET_INTERACTION_LANGUAGE`. | The hook in this article. |
| 2 | A language or locale that the channel or SDK sends with the message. | A web widget that sends `es-MX`. |
| 3 | A language the runtime infers from the message text. | The customer writes in French. |
| 4 | A language saved earlier in the session. | The previous turn. |
| 5 | The contact's preference, then channel hints, then client locale. | A stored contact preference. |
| 6 | The agent `LANGUAGE:` line. | `LANGUAGE: "es-EC"`. |
| 7 | The project default conversation language, when the project turns it on. | `en`. |

An authored language outranks message evidence. After a hook sets `es`, a later English message does not switch back until a hook sets `en` or clears the language. That is why the example hook runs on every turn.

### What the language setting changes

The language setting changes four things.

| Surface | What follows the language |
| ------- | ------------------------- |
| Model replies | A `REASONING: true` step and a reasoning agent reply in the current language. |
| Fixed text | `MESSAGE_KEY` and `{{locale.KEY}}` pick the entry for the language. |
| Escalation routing | `system.language` and `system.locale` hold the language for `routing` conditions. |
| Handoffs | A specialist starts with the language of its parent. A parent takes the language back when the child returns. |

Entity matching, tool calls, and `INTENTS` do not change with the language. Write them once.

## Minimal working example

Put all files in one project. Tools, queues, and the `support_desk` connection are project-local assumptions. Replace them with your order API and human-agent connection. `user.preferred_language` is also a project-local assumption. It holds a saved language tag such as `es`. Fill it from your profile lookup. See [How to run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start).

Turn on language detection. It is a Studio project setting, not ABL. Go to **Settings > Runtime Config**, open the **Language detection** section, and turn on **Enabled**. Set **Allowed languages** to `en`, `es`, and `fr`. The same section has **Confidence threshold** and **Minimum message length**. The platform also needs a Language Detection service. Studio shows a message when the service is not set up.

### Supervisor

`agents/global-support-supervisor.agent.abl`

```abl
SUPERVISOR: Global_Support_Supervisor
GOAL: "Route each customer to the right specialist, in the language the customer uses"

BEHAVIOR:
  ROLE: router

INTENTS:
  order_status: "Where is my order, delivery date, tracking. Examples: 'where is my order', 'dónde está mi pedido', 'où est ma commande'"
  talk_to_person: "The customer asks for a person. Examples: 'I want to talk to a person', 'quiero hablar con una persona', 'je veux parler à un conseiller'"

ON_START:
  - SET_INTERACTION_LANGUAGE: "{{user.preferred_language}}"

HOOKS:
  before_turn:
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.textLength >= 12
      SET_INTERACTION_LANGUAGE: session.languageDetection.language

HANDOFF:
  - TO: Order_Support_Agent
    WHEN: intent.category == "order_status"
    PASS: [customer_id]
    SUMMARY: "Customer wants the status of an order"
    RETURN: false
  - TO: Live_Support_Agent
    WHEN: intent.category == "talk_to_person"
    PASS: [customer_id]
    SUMMARY: "Customer asks for a person"
    RETURN: false
```

`ON_START` sets the saved language before the first reply. If the value is empty or not a valid language tag, the platform ignores it and keeps the current language. The `before_turn` hook runs before each model call. It switches only on a confident `detected` result of at least 12 characters. The hook is a project-local choice. Tune the confidence and length for your traffic.

### Order status in a FLOW

`agents/order-support-agent.agent.abl`

```abl
AGENT: Order_Support_Agent
GOAL: "Tell the customer the status of an order, in the customer's language"

PERSONA: "You are a clear, factual order assistant."

LIMITATIONS:
  - "Cannot change, cancel, or refund an order"

TOOLS:
  lookup_order(order_id: string) -> {found: boolean, status: string, eta_date: string}
    description: "Look up an order. status is one of SHIPPED, DELAYED, DELIVERED. Project-local tool: replace with your order API."
    effect: read_only
    params:
      order_id:
        description: "The order number the customer gave"

HOOKS:
  before_turn:
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.textLength >= 12
      SET_INTERACTION_LANGUAGE: session.languageDetection.language

GATHER:
  order_id:
    prompt: "What is your order number?"
    message_key: ask_order_number
    type: string
    required: true

FLOW:
  entry_point: collect

  steps:
    - collect
    - lookup
    - route_status
    - shipped
    - delayed
    - delivered
    - not_found
    - lookup_failed

  collect:
    REASONING: false
    GATHER: [order_id]
    THEN: lookup

  lookup:
    REASONING: false
    CALL: lookup_order
      WITH:
        order_id: "{{order_id}}"
      AS: order
    ON_RESULT:
      - IF: order.found == true
        THEN: route_status
      - ELSE:
        THEN: not_found
    ON_FAIL:
      THEN: lookup_failed

  route_status:
    REASONING: false
    ON_RESULT:
      - IF: order.status == "DELAYED"
        THEN: delayed
      - IF: order.status == "DELIVERED"
        THEN: delivered
      - ELSE:
        THEN: shipped

  shipped:
    REASONING: false
    RESPOND: "Your order is on its way. Expected delivery: {{order.eta_date}}."
    MESSAGE_KEY: status_shipped
    THEN: COMPLETE

  delayed:
    REASONING: false
    RESPOND: "Your order is delayed. New delivery date: {{order.eta_date}}. Ask for a person if you need help."
    MESSAGE_KEY: status_delayed
    THEN: COMPLETE

  delivered:
    REASONING: false
    RESPOND: "Your order was delivered."
    MESSAGE_KEY: status_delivered
    THEN: COMPLETE

  not_found:
    REASONING: false
    RESPOND: "I could not find that order. Check the number and try again."
    MESSAGE_KEY: order_not_found
    THEN: COMPLETE

  lookup_failed:
    REASONING: false
    RESPOND: "I could not look up your order right now. A person will help you."
    MESSAGE_KEY: lookup_failed
    THEN: ESCALATE WITH REASON "Order lookup failed" PRIORITY medium

HANDOFF:
  - TO: Live_Support_Agent
    WHEN: intent.category == "talk_to_person"
    PASS: [customer_id]
    SUMMARY: "Customer asks for a person"
    RETURN: false

ESCALATE:
  context_for_human:
    - order_id
  routing:
    - id: spanish
      WHEN: system.language == "es"
      connection: support_desk
      queue: "orders_es"
      skills: [spanish]
    - id: french
      WHEN: system.language == "fr"
      connection: support_desk
      queue: "orders_fr"
      skills: [french]
    - id: default
      connection: support_desk
      queue: "orders_en"
      skills: [english]
```

The hook repeats here because the hook that runs is the one on the agent that owns the turn. After the handoff, this agent owns the turns.

The English text in each `RESPOND` is the fallback. The `status` values `SHIPPED`, `DELAYED`, and `DELIVERED` are the same in every language. The `route_status` step reads them, not a translated word.

### Escalation target

`agents/live-support-agent.agent.abl`

```abl
AGENT: Live_Support_Agent
GOAL: "Tell the customer that a person who speaks their language will take over, then escalate"

ENTITIES:
  topic:
    TYPE: enum
    DESCRIPTION: "What the customer needs help with."
    VALUES: [ORDER, BILLING, OTHER]
    SYNONYMS:
      ORDER: [order, delivery, pedido, entrega, commande, livraison]
      BILLING: [billing, payment, invoice, facturación, pago, factura, facturation, paiement, facture]
      OTHER: [other, otro, autre]

HOOKS:
  before_turn:
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.textLength >= 12
      SET_INTERACTION_LANGUAGE: session.languageDetection.language

GATHER:
  help_topic:
    ENTITY_REF: topic
    PROMPT: "What do you need help with: order, billing, or other?"
    MESSAGE_KEY: ask_help_topic

FLOW:
  entry_point: ask_topic

  steps:
    - ask_topic
    - route_topic
    - hand_over_billing
    - hand_over

  ask_topic:
    REASONING: false
    GATHER: [help_topic]
    THEN: route_topic

  route_topic:
    REASONING: false
    ON_RESULT:
      - IF: help_topic == "BILLING"
        THEN: hand_over_billing
      - ELSE:
        THEN: hand_over

  hand_over_billing:
    REASONING: false
    RESPOND: "I am connecting you with a person from the billing team."
    MESSAGE_KEY: connecting_billing
    THEN: ESCALATE WITH REASON "Billing help requested" PRIORITY medium

  hand_over:
    REASONING: false
    RESPOND: "I am connecting you with a person who can help."
    MESSAGE_KEY: connecting_person
    THEN: ESCALATE WITH REASON "Customer asked for a person" PRIORITY medium

ESCALATE:
  context_for_human:
    - help_topic
  routing:
    - id: spanish
      WHEN: system.language == "es"
      connection: support_desk
      queue: "general_es"
      skills: [spanish]
      metadata:
        topic: "{{help_topic}}"
    - id: french
      WHEN: system.language == "fr"
      connection: support_desk
      queue: "general_fr"
      skills: [french]
      metadata:
        topic: "{{help_topic}}"
    - id: default
      connection: support_desk
      queue: "general_en"
      skills: [english]
      metadata:
        topic: "{{help_topic}}"
```

The entity stores `ORDER`, `BILLING`, or `OTHER`. The flow tests `BILLING`, never the Spanish word `facturación`. The escalation reason strings are English on purpose. Your staff read them in one language.

### Locale files

Add one file for each language on the **Localization** page in project settings. The path `locales/<language>/_shared.json` applies to every agent. A file named `locales/<language>/<agent name>.json` applies to one agent and wins over the shared file. Each key matches a `MESSAGE_KEY`. Placeholders such as `{{order.eta_date}}` render inside the text.

`locales/en/_shared.json`

```json
{
  "ask_order_number": "What is your order number?",
  "status_shipped": "Your order is on its way. Expected delivery: {{order.eta_date}}.",
  "status_delayed": "Your order is delayed. New delivery date: {{order.eta_date}}. Ask for a person if you need help.",
  "status_delivered": "Your order was delivered.",
  "order_not_found": "I could not find that order. Check the number and try again.",
  "lookup_failed": "I could not look up your order right now. A person will help you.",
  "ask_help_topic": "What do you need help with: order, billing, or other?",
  "connecting_person": "I am connecting you with a person who can help.",
  "connecting_billing": "I am connecting you with a person from the billing team."
}
```

`locales/es/_shared.json`

```json
{
  "ask_order_number": "¿Cuál es su número de pedido?",
  "status_shipped": "Su pedido está en camino. Entrega estimada: {{order.eta_date}}.",
  "status_delayed": "Su pedido se retrasó. Nueva fecha de entrega: {{order.eta_date}}. Pida hablar con una persona si necesita ayuda.",
  "status_delivered": "Su pedido fue entregado.",
  "order_not_found": "No encontré ese pedido. Revise el número e inténtelo de nuevo.",
  "lookup_failed": "No pude consultar su pedido ahora. Una persona le ayudará.",
  "ask_help_topic": "¿En qué necesita ayuda: pedido, facturación u otro tema?",
  "connecting_person": "Le estoy conectando con una persona que puede ayudarle.",
  "connecting_billing": "Le estoy conectando con una persona del equipo de facturación."
}
```

`locales/fr/_shared.json`

```json
{
  "ask_order_number": "Quel est votre numéro de commande ?",
  "status_shipped": "Votre commande est en route. Livraison prévue : {{order.eta_date}}.",
  "status_delayed": "Votre commande est en retard. Nouvelle date de livraison : {{order.eta_date}}. Demandez un conseiller si vous avez besoin d'aide.",
  "status_delivered": "Votre commande a été livrée.",
  "order_not_found": "Je n'ai pas trouvé cette commande. Vérifiez le numéro et réessayez.",
  "lookup_failed": "Je ne peux pas consulter votre commande pour le moment. Un conseiller va vous aider.",
  "ask_help_topic": "De quoi avez-vous besoin : commande, facturation ou autre ?",
  "connecting_person": "Je vous mets en relation avec un conseiller.",
  "connecting_billing": "Je vous mets en relation avec une personne de l'équipe facturation."
}
```

Variable sources:

- `order_id` and `help_topic` are `GATHER` fields. The customer supplies them.
- `order` is the output of `lookup_order`. The `shipped` and `delayed` steps read `order.eta_date`.
- `customer_id` is a `PASS` field. Read it from the authenticated session in production.
- `user.preferred_language` is a saved profile value. Your profile lookup fills it.
- `session.languageDetection.*` comes from the project's language detection setting.

## How it works

### Detection and the hook

With the project setting on, the platform detects the language of each customer message. It stores the result in `session.languageDetection` before the agent runs. The `before_turn` hook reads the result and sets the authored language. The reply, the locale entries, and the routing values then use it. The hook runs before the model call and before any filler.

| Detection `status` | Meaning | What the example does |
| ------------------ | ------- | --------------------- |
| `detected` | A language with enough confidence. | Switches when confidence is at least 0.85 and the text has 12 or more characters. |
| `low_confidence` | A guess, or a message that is too short. | Keeps the current language. |
| `no_language` | No language, or a language outside the allowed list. | Keeps the current language. |
| `failed`, `unavailable`, `skipped` | No usable result. | Keeps the current language. |

A short reply such as "Sí" is `low_confidence`, so it does not switch the language. The allowed-languages list in the project setting keeps an unsupported language from ever becoming `detected`.

The hook works on chat and on pipeline voice. A realtime speech-to-speech session never runs it, because the provider session fixes the language. On voice, a channel that has a supported-language list accepts only languages on that list. The override is refused for any other language.

### Fixed text and model text

A `REASONING: true` step and a reasoning agent reply in the current language. A fixed `RESPOND` in a `REASONING: false` step does not. It is delivered as written. `MESSAGE_KEY` or `{{locale.KEY}}` selects the text for the language.

Lookup order for a `MESSAGE_KEY`:

1. The locale file for the language, most specific first. For `es-MX`, the platform tries `es-MX`, then `es`. In each locale it tries the agent file, then `_shared.json`.
2. The agent `MESSAGES:` block, for platform message keys.
3. The English text in the `RESPOND`, or the platform default.

The lookup never falls back to the English locale file. If `locales/fr/_shared.json` lacks `status_shipped`, a French session does not read `locales/en/_shared.json`. The `RESPOND` text in the step is the safety net, and it is English. A bare `{{locale.KEY}}` with no entry renders empty. In a `CALL` `WITH` value, a missing key fails the call with `LOCALE_KEY_MISSING`. Prefer `MESSAGE_KEY` with an English `RESPOND` in customer replies.

### Intents, entities, and tools

- **Intents.** The supervisor classifier reads the `INTENTS:` descriptions. Write one description in English and add example phrases in each language. The `NLU:` block settings `languages`, `default_language`, and `allow_code_switching` are compiled, but the runtime does not read them.
- **Entities.** An enum entity stores the canonical value and matches on exact values and synonyms. Add every synonym for every language. See [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms).
- **Tools.** Keep tool names, parameters, and returned codes in one language. Convert display text at the reply. For normalization of values such as units and dates, see [Normalize user language into canonical values](/agent-platform/abl/how-to/normalize-user-language).

| Keep in one language | Localize |
| -------------------- | -------- |
| Agent, tool, and field names. | `RESPOND` text and gather prompts. |
| Enum values and status codes. | Entity synonyms. |
| `WHEN` conditions and routing tests. | Example phrases in `INTENTS`. |
| Escalation reasons and queue names. | Platform messages such as `error_default`. |

A `TEMPLATES:` block has one body for each format, not one for each language. To translate a template, put `{{locale.KEY}}` in its body. See [Localize a template](#localize-a-template).

### Escalation by language

`routing` accepts a list of entries. The platform checks them in order and uses the first whose `WHEN` is true. An entry with no `WHEN` is the default and must be last.

| Value | Holds | Example |
| ----- | ----- | ------- |
| `system.language` | The primary language code. | `es` |
| `system.locale` | The full tag, when known. | `es-MX` |

Test `system.language` for a queue per language. A test `system.locale == "es"` matches only a bare `es` locale, so it misses `es-MX`. Entry conditions must be deterministic. A plain-language condition is a compile error. A list with no default entry that matches nothing fails closed. The platform starts no transfer, and the human task for the escalation still exists. Always add a default entry.

The queue names and skills must exist in your human-agent system. The platform sends them as written.

### Failure paths

| Failure | What happens |
| ------- | ------------ |
| Detection setting is off. | `session.languageDetection` is absent. The hook never matches. On chat, `SET_INTERACTION_LANGUAGE` is rejected. The language comes from the sources in the order table. |
| Language is low confidence or not allowed. | The current language stays. |
| `user.preferred_language` is empty or invalid. | The platform ignores it. The language comes from detection or the defaults. |
| Locale key is missing for a language. | The English `RESPOND` text shows. A bare `{{locale.KEY}}` renders empty. |
| No routing entry matches. | With a default entry, the default queue. Without one, no transfer. |
| Customer writes in a language with no entry. | The default entry takes the conversation. Staff that queue for it. |

## Common variations

### Pin an agent to one language

Use the agent `LANGUAGE:` line when one agent always serves one language, for example a regional team. It is a default. Message evidence and an authored language still outrank it.

```abl
AGENT: Spanish_Only_Agent
LANGUAGE: "es-EC"
GOAL: "Serve customers in Ecuadorian Spanish"
```

### Avoid language flapping

Short or mixed-language messages can flip the detected language between turns. Switch only after two matching detections. The hook `SET` records this turn's detection for the next turn. A low-confidence guess asks the customer first.

```abl
AGENT: Switch_Guard_Agent
GOAL: "Answer in the customer's language and avoid flapping between languages"

MEMORY:
  session:
    - last_detected_language

HOOKS:
  before_turn:
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.textLength >= 12 AND session.languageDetection.language == last_detected_language
      SET_INTERACTION_LANGUAGE: session.languageDetection.language
    WHEN: session.languageDetection.status == "low_confidence" AND session.languageDetection.textLength >= 12
      RESPOND: "Shall we continue in {{session.languageDetection.candidate}}?"
    SET:
      last_detected_language: "{{session.languageDetection.language}}"
```

The question is in English. Localize it if the customer's current language is not English.

### Return to the default language

Clear the authored language when the customer writes in the default language. The first matching branch wins, so put the `CLEAR_INTERACTION_LANGUAGE` branch first.

```abl
AGENT: Default_Language_Agent
GOAL: "Serve returning customers in their saved language"

ON_START:
  - SET_INTERACTION_LANGUAGE: "{{user.preferred_language}}"

HOOKS:
  before_turn:
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.language == "en"
      CLEAR_INTERACTION_LANGUAGE
    WHEN: session.languageDetection.status == "detected" AND session.languageDetection.confidence >= 0.85 AND session.languageDetection.textLength >= 12
      SET_INTERACTION_LANGUAGE: session.languageDetection.language
```

### Override a platform message for one language

Platform messages such as `error_default` follow the same lookup. Set an English text in `MESSAGES:`. Add the other languages in locale files.

```abl
AGENT: Messages_Example_Agent
GOAL: "Show localized platform messages"

MESSAGES:
  error_default: "Something went wrong. Please try again."
```

`locales/es/_shared.json`

```json
{
  "error_default": "Algo salió mal. Inténtelo de nuevo."
}
```

A locale file wins over `MESSAGES:`. A `MESSAGES:` line applies in every language that has no locale entry.

### Localize a template

The compiler copies a template body into the `RESPOND` that references it with `TEMPLATE(name)`. A `{{locale.KEY}}` in the body then resolves like one written in the `RESPOND`. The text comes from the locale file for the current language.

```abl
AGENT: Template_Locale_Agent
GOAL: "Show a localized template"

TEMPLATES:
  welcome:
    DEFAULT: "{{locale.welcome_text}}"

FLOW:
  entry_point: greet

  steps:
    - greet

  greet:
    REASONING: false
    RESPOND: TEMPLATE(welcome)
    THEN: COMPLETE
```

A bare `{{locale.KEY}}` with no entry renders empty, and a template has no English fallback. Add `welcome_text` to every language file.

### Localize the escalation confirmation

The platform's escalation confirmation reads the locale keys `escalation.<channel>` and then `escalation_format`. Add `escalation_format` to each language file. It accepts `{{reason}}`. The Kore agent transfer adapter also receives the session's current language, and it falls back to `en` when none is set.

### Voice

The hook works on pipeline voice. These settings also exist:

- `CONVERSATION.speaking.language_policy` (`interaction_context`, `fixed`, or `agent_default`) adds a language line to the prompt. See [Configure speaking style, tone, and pace](/agent-platform/abl/how-to/configure-voice-speaking-style).
- The voice channel connection setting `auto_tts_language_switch` switches the TTS voice to the detected language.

For spoken wording and SSML, see [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses) and [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings).

### Route a specialist by language

To send a language to a whole specialist agent, route on the language in the supervisor. See [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state). Use this when each language needs different tools or policy, not only different text.

### Regional queues

Use `system.locale` when a dialect needs its own queue. Put the regional entry before the language entry.

```abl
AGENT: Regional_Queue_Agent
GOAL: "Escalate to a regional queue"

ESCALATE:
  routing:
    - id: mexico
      WHEN: system.locale == "es-MX"
      connection: support_desk
      queue: "general_es_mx"
    - id: spanish
      WHEN: system.language == "es"
      connection: support_desk
      queue: "general_es"
    - id: default
      connection: support_desk
      queue: "general_en"
```

## Verification

Run each case in a test conversation and inspect the trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Test | Expected result |
| ---- | --------------- |
| Start a session with `user.preferred_language` set to `es`. | The first reply and prompts come from `locales/es`. |
| "¿Dónde está mi pedido?" | Handoff to `Order_Support_Agent`. The prompt asks for the order number in Spanish. |
| Give an order with `status` `DELAYED`. | The Spanish `status_delayed` text with the date filled in. |
| Write "Where is my order, please?" mid-conversation after Spanish. | The language switches to `en`. The next fixed text is English. |
| Send a short message such as "ok". | The language does not change. |
| Write in a language outside the allowed list. | The language does not change. |
| "Quiero hablar con una persona", then answer "facturación". | `help_topic` is `BILLING`. The `connecting_billing` text in Spanish. Escalation uses queue `general_es`. |
| Same request in French. | Queue `general_fr`, skills `french`. |
| Same request in German with no German entry. | Default entry: queue `general_en`. |
| Remove `status_shipped` from the French file, then test a French shipped order. | The English `RESPOND` text shows. |
| `lookup_order` fails. | The localized `lookup_failed` text and an escalation to the language queue. |

Check these items in the trace:

- The `language_detection` event shows `status`, `language`, and `confidence` for the message.
- The `interaction_language_override_changed` event shows `applied` and, when `false`, the `reason`.
- The `hook_executed` event for `before_turn` shows `matchedIndex` for the branch that ran.
- The `escalation_routing_check` events show each entry, and which one matched.
- The handoff target uses the same language as the supervisor.

## Production readiness checklist

- **Language detection > Enabled** is on in **Settings > Runtime Config**, with the allowed languages that you support.
- Every language has a locale file with every `MESSAGE_KEY`. Compare the key lists across files.
- Every `RESPOND` that uses `MESSAGE_KEY` has an English fallback text.
- Every agent that owns customer turns has the `before_turn` hook.
- Every enum entity has synonyms in each language. Test real customer phrases.
- Each `INTENTS` description has example phrases in each language. Test each language for routing.
- Queues and skills exist for each language in the human-agent system, and staff cover each queue's hours.
- Every `routing` list ends with a default entry.
- A native speaker reviewed each locale file.
- Tool and API responses use language-neutral codes.
- You tested a customer who switches language mid-conversation, and a customer who writes in an unsupported language.
- You monitor escalations by queue and language. An empty queue for a language points to a routing or staffing gap.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting a fixed `RESPOND` to translate. | Model replies do follow the language. | Add `MESSAGE_KEY` and locale files. |
| Expecting an English fallback from the locale files. | Other systems fall back to a default locale. | Fill every key in every language. Keep an English `RESPOND`. |
| Testing `system.locale == "es"` for Spanish. | The locale holds the full tag, such as `es-MX`. | Test `system.language`. |
| Writing the hook only in the supervisor. | The supervisor starts the conversation. | Add the hook to every agent that owns turns. |
| Testing translated words in conditions. | The text is easy to read. | Test the canonical enum or status code. |
| Relying on `NLU: languages`. | The settings compile without a warning. | Write synonyms and `INTENTS` examples instead. |
| Routing the escalation with no default entry. | Every supported language has an entry. | End the list with a default entry. |
| Switching on every detection. | Detection is available each turn. | Require confidence, length, and two matching detections. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Replies stay in English. | **Language detection** is off, or the language is not allowed. | **Settings > Runtime Config > Language detection** and the `language_detection` trace event. |
| `interaction_language_override_changed` shows `applied: false`. | The setting is off, or the value is not a valid tag. | The `reason` in the event. Check `user.preferred_language`. |
| A fixed message is English in a Spanish session. | The key is missing from `locales/es`. | The key list in the Spanish file. The `MESSAGE_KEY` spelling. |
| A message is blank. | A bare `{{locale.KEY}}` has no entry. | The key in every language. Use `MESSAGE_KEY`. |
| The language flips between turns. | Short or mixed-language messages. | Raise the length and confidence. Use the two-detection guard. |
| A short Spanish reply does not switch the language. | The text is below the minimum length. | The `reason` and `textLength` in the detection value. |
| A Spanish speaker reaches the English queue. | The test uses `system.locale == "es"`, or the entry is below the default. | Use `system.language`. Put specific entries first. |
| The customer is not transferred. | No entry matched and there is no default. | The `escalation_routing_no_match` trace event. |
| A Spanish word is rejected in a gather. | The entity has no synonym for it. | `SYNONYMS` for the entity. |
| Warning `HOOK_LANGUAGE_ACTIONS_REQUIRE_SETTING`. | The compiler cannot see project settings. | Expected. Confirm **Language detection > Enabled** is on. |
| Warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED`. | The hook compares with `>=`. | Expected. After you publish, a missing value in an ordered comparison reads as 0. The `status == "detected"` test covers it. |

## Related HowTos

- [How to build a customer support triage agent](/agent-platform/abl/how-to/build-customer-support-triage)
- [How to build order tracking, returns, and refund flows](/agent-platform/abl/how-to/build-order-return-refund-flows)
- [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state)
- [Use enum entities with synonyms](/agent-platform/abl/how-to/use-enum-entities-with-synonyms)
- [Normalize user language into canonical values](/agent-platform/abl/how-to/normalize-user-language)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
