# How to build policy Q&A over enterprise knowledge bases

Use this pattern when employees or customers ask policy questions and the agent must answer only from approved Knowledge Base content. The agent cites its sources. When the Knowledge Base has no answer, it says so and hands the question to a person.

## Concept

ABL has no `KNOWLEDGE:` section. An agent reaches a Knowledge Base through a project tool with `type: searchai` and a matching `TOOLS:` entry in the agent file. Every behavior in this pattern comes from that tool, the agent's instructions, and the escalation path. Four decisions shape the build.

| Decision | Options | Choose |
| -------- | ------- | ------ |
| How the search runs | The model calls the tool. The runtime searches before the model runs (`kb_fast_path: on`). A `FLOW` `CALL` searches. | Start with the model call. Add the fast path for a single-Knowledge-Base agent. Use a `FLOW` when the wording must not vary. |
| How domains map to Knowledge Bases | One tool per Knowledge Base in one agent. One specialist agent per domain behind a supervisor. | Use one agent with several tools when the domains share a persona and an escalation queue. Use specialists when they differ. |
| How the agent scopes results | Pick the Knowledge Base. Limit with `business_rules`. Let the model send `filters`. | Pick the Knowledge Base first. Add rules for drafts and audiences. Set `filters: off` when the model must not narrow the search. |
| What happens with no answer | The model says so. A trigger escalates. A `FLOW` branch replies and escalates. | Always instruct the model. Add an `ESCALATE` trigger. Use a `FLOW` branch when the reply must be fixed. |

### How the search runs

| Mode | What happens | Use when |
| ---- | ------------ | -------- |
| Model calls the tool (default) | The model decides to call the tool, writes the query, and answers from the results. | The agent has more than one Knowledge Base tool, other tools, a `HANDOFF`, or `inline_gather`. |
| Fast path (`kb_fast_path: on`) | The runtime searches with the user message before the model runs. The model answers from those results. A follow-up such as "what about contractors?" is rewritten into a standalone query first. | The agent has one Knowledge Base tool and no other tools. |
| `FLOW` `CALL` | A step calls the tool. A branch tests `LENGTH(kb.results) == 0`. | You need a fixed reply, a verbatim quote, or a guaranteed escalation. |

The fast path runs only when all of these hold. Otherwise the model calls the tool itself.

- The agent has exactly one Knowledge Base tool and no other non-system tool.
- The agent is not a supervisor and has no `HANDOFF` or `DELEGATE`.
- The agent does not use `inline_gather`.
- The turn is not a handoff into the agent.
- The deployment has not set `KB_FAST_PATH_ENABLED` to `false`.

If the fast path finds nothing, the model is told not to search again for the same question and to say that the Knowledge Base has no answer.

### Grounding and citations

The model answers from search results only when you tell it to. Citations come from the Knowledge Base settings, not from ABL.

- When the Knowledge Base allows citations, the runtime adds rules to the prompt. The model puts `[N]` after a statement that result N states. It does not cite an unrelated result. When the results do not answer, it says so without markers.
- The response carries a `citations` list. Each entry has an index, a title, a URL, and a source type.
- When a Knowledge Base turns citations off, the runtime removes stray `[N]` markers from the reply.
- The citation rules do not make the model refuse. Add the refusal rule to `INSTRUCTIONS`, as the examples do.

### Where the Knowledge Base binding lives

The agent file never carries the Knowledge Base index. Two files work together.

| File | Holds |
| ---- | ----- |
| Agent file (`TOOLS:` entry) | The signature, `description`, `type: searchai`, and `params:` text. Per-agent switches: `filters`, and optionally `kb_fast_path` and `business_rules`. |
| Project tool with the same name | `index_id`, `kb_name`, `search_instructions`, `business_rules`, `kb_fast_path`, and `retrieval_profile`. |

- The agent's tool name must match a project tool name. A missing project tool is error `E721`, "Tool not found in project", when the project resolves tools. The ABL compiler alone does not report it.
- `index_id` and `kb_name` written in the agent file are ignored. No error or warning appears.
- To change the index, edit the project tool. Every agent that uses the tool follows.
- In the project tool, `index_id` in the tool DSL wins. The index selected in the Knowledge Base tool settings is used only when the DSL has no `index_id`.
- With no index at all, the tool fails with "SearchAI tool requires index_id".
- A per-agent value overrides the project tool for that agent only. `kb_fast_path`, `filters`, and `business_rules` override. `search_instructions` in the agent applies only when the project tool has none.

All tool names, index IDs, and Knowledge Base names below are project-local assumptions.

## Minimal working example

One agent, one Knowledge Base, fast path on. The project also needs a human-agent connection named `support_desk`.

First, create the project tool. Replace `index_id` with your Knowledge Base index.

Project tool `search_policies`

```text
search_policies(query: string) -> {results: object[]}
  description: "Search the Policies Knowledge Base."
  type: searchai
  index_id: "company-policies"
  kb_name: "Company Policies"
  kb_fast_path: on
  search_instructions: |
    Prefer the most recent policy version when duplicates exist.
```

Then add the agent.

`agents/policy-qa-agent.agent.abl`

```abl
AGENT: Policy_QA_Agent
GOAL: "Answer questions about company policy using only the Policies Knowledge Base. Cite the source. If the Knowledge Base has no answer, say so and offer a specialist."

PERSONA: "You are a precise, neutral policy assistant."

LIMITATIONS:
  - "Cannot give legal advice or interpret a policy beyond its text"
  - "Cannot approve exceptions to a policy"

TOOLS:
  search_policies(query: string) -> {results: object[]}
    description: "Search the Policies Knowledge Base."
    type: searchai
    params:
      query:
        description: "The employee question as a standalone search"

INSTRUCTIONS: |
  Answer only from the search results. Do not use general knowledge.
  Cite each statement with its result number, for example [1].
  If the results do not answer the question, say that the Policies Knowledge Base has no answer. Do not guess or summarize unrelated results.

ESCALATE:
  triggers:
    - WHEN: "The Knowledge Base has no answer, or the employee asks for a person"
      REASON: "Policy question the Knowledge Base cannot answer"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "policy_questions"
```

- `search_instructions` and `kb_fast_path: on` sit in the project tool. `search_instructions` steers the search, not the answer.
- `INSTRUCTIONS` carries the grounding, citation, and no-answer rules.
- The `ESCALATE` trigger is prompt-only. The model decides when the Knowledge Base has no answer. The runtime then transfers the employee to the `policy_questions` queue.
- `query` is written by the model. The fast path fills it with the user message.

## Realistic example: two policy domains in one agent

Use this when HR and travel policy share a persona and an escalation queue. The model picks the Knowledge Base from each tool `description`, so write descriptions that do not overlap.

Project tools. Create both in the project.

Project tool `search_hr_policies`

```text
search_hr_policies(query: string) -> {results: object[]}
  description: "Search the HR Policies Knowledge Base. Use it for leave, benefits, working hours, and conduct."
  type: searchai
  index_id: "hr-policies"
  kb_name: "HR Policies"
  search_instructions: |
    Prefer the most recent policy version when duplicates exist.
  business_rules: |
    [
      {
        "id": "hide_drafts",
        "when": { "kind": "always" },
        "then": {
          "hide": [{ "field": "status", "operator": "eq", "value": "draft" }]
        }
      }
    ]
```

Project tool `search_travel_policies`

```text
search_travel_policies(query: string) -> {results: object[]}
  description: "Search the Travel and Expense Policies Knowledge Base. Use it for business travel, expense claims, per diem, and reimbursement."
  type: searchai
  index_id: "travel-policies"
  kb_name: "Travel and Expense Policies"
```

`agents/policy-assistant.agent.abl`

```abl
AGENT: Policy_Assistant
GOAL: "Answer employee questions about HR policy and travel and expense policy using only the matching Knowledge Base. Cite the source. If no Knowledge Base answers, say so and offer a specialist."

PERSONA: "You are a precise, neutral policy assistant."

LIMITATIONS:
  - "Cannot give legal advice or interpret a policy beyond its text"
  - "Cannot approve exceptions to a policy"

TOOLS:
  search_hr_policies(query: string) -> {results: object[]}
    description: "Search the HR Policies Knowledge Base. Use it for leave, benefits, working hours, and conduct."
    type: searchai
    params:
      query:
        description: "The employee question as a standalone search"

  search_travel_policies(query: string) -> {results: object[]}
    description: "Search the Travel and Expense Policies Knowledge Base. Use it for business travel, expense claims, per diem, and reimbursement."
    type: searchai
    filters: off
    params:
      query:
        description: "The employee question as a standalone search"

INSTRUCTIONS: |
  Pick the Knowledge Base by topic. Search both only when the question spans both topics.
  Answer only from the search results. Do not use general knowledge.
  Cite each statement with its result number, for example [1].
  If the results do not answer the question, say that the Knowledge Base has no answer. Do not guess or summarize unrelated results.
  Answer a follow-up such as "what about contractors?" for the same policy topic, and search again.

ESCALATE:
  triggers:
    - WHEN: "No Knowledge Base answers the question, or the employee asks for a person"
      REASON: "Policy question the Knowledge Bases cannot answer"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "policy_questions"
```

What each setting does:

| Setting | Effect |
| ------- | ------ |
| Two tools with distinct `description` text | The model routes by topic. A question on both topics can search both. |
| `business_rules` with `hide` on `status` (HR project tool) | Draft documents never reach the answer. The `status` field must exist in your Knowledge Base metadata. |
| `search_instructions` (HR project tool) | Prefers the newest policy version. |
| `filters: off` on the travel entry in the agent file | The model cannot send metadata filters to that Knowledge Base for this agent. Rules and instruction filters still apply. |
| `INSTRUCTIONS` | Sets grounding, citation, no-answer, and follow-up behavior. |

`kb_fast_path` has no effect here. The agent has two Knowledge Base tools, so the model calls them.

Variable sources: `query` is written by the model for each call. There are no gathered or memory fields.

### Rules that limit results

`business_rules` is a JSON array in the project tool. The same key on an agent's own tool entry replaces the project tool's rules for that agent. A rule has an `id`, a `when` condition, and a `then` effect. An invalid rule set on an agent's own entry is dropped with a logged warning, so test it in the trace.

| `then` effect | Use |
| ------------- | --- |
| `filters` | Restrict results to matching documents. |
| `hide` | Exclude matching documents. |
| `boost` or `lower` | Rank matching documents higher or lower. |

| `when` kind | Matches |
| ----------- | ------- |
| `always` | Every search. |
| `intent` | The classified intent is in `anyOf`. |
| `query` | The query contains a phrase. |
| `value` | A named session value compares as set. Use it to scope by audience, such as region or employee type. |

## Common variations

### One specialist agent per policy domain

Use specialists when domains need different personas, escalation queues, or rules. A supervisor routes by intent. Each specialist owns one Knowledge Base tool and one queue. See [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent).

Create the project tools `search_hr_policies` and `search_travel_policies` from the previous example. Then put all four files in one project. Do not set `kb_fast_path` on them: a specialist reached by handoff never uses it.

`agents/policy-supervisor.agent.abl`

```abl
SUPERVISOR: Policy_Supervisor
GOAL: "Route each policy question to the specialist that owns that policy area"

AGENTS:
  hr: HR_Policy_Agent
  travel: Travel_Policy_Agent
  human: Live_Agent

INTENTS:
  hr_policy: "Questions about leave, benefits, working hours, or conduct"
  travel_policy: "Questions about business travel, expense claims, per diem, or reimbursement"
  human_help: "User asks for a person, or the question is about neither HR nor travel policy"

HANDOFF:
  - TO: HR_Policy_Agent
    WHEN: intent.category == "hr_policy"
    SUMMARY: "Employee has an HR policy question"
    RETURN: false
  - TO: Travel_Policy_Agent
    WHEN: intent.category == "travel_policy"
    SUMMARY: "Employee has a travel or expense policy question"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    SUMMARY: "Employee asks for a person or the topic is out of scope"
    RETURN: false
```

`agents/hr-policy-agent.agent.abl`

```abl
AGENT: HR_Policy_Agent
GOAL: "Answer HR policy questions using only the HR Policies Knowledge Base. Cite the source. If the Knowledge Base has no answer, say so and offer a specialist."

PERSONA: "You are a precise, neutral HR policy assistant."

LIMITATIONS:
  - "Cannot give legal advice or interpret a policy beyond its text"
  - "Cannot approve exceptions to a policy"

TOOLS:
  search_hr_policies(query: string) -> {results: object[]}
    description: "Search the HR Policies Knowledge Base."
    type: searchai
    params:
      query:
        description: "The employee question as a standalone search"

INSTRUCTIONS: |
  Always search before you answer. Answer only from the search results.
  Cite each statement with its result number, for example [1].
  If the results do not answer the question, say so. Do not guess.

HANDOFF:
  - TO: Travel_Policy_Agent
    WHEN: intent.category == "travel_policy"
    SUMMARY: "Employee asks about travel or expense policy"
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The Knowledge Base has no answer, or the employee asks for a person"
      REASON: "HR policy question the Knowledge Base cannot answer"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "hr_policy_questions"
    skills: [hr]
```

`agents/travel-policy-agent.agent.abl`

```abl
AGENT: Travel_Policy_Agent
GOAL: "Answer travel and expense policy questions using only the Travel and Expense Policies Knowledge Base. Cite the source. If the Knowledge Base has no answer, say so and offer a specialist."

PERSONA: "You are a precise, neutral travel policy assistant."

LIMITATIONS:
  - "Cannot approve travel or expense exceptions"

TOOLS:
  search_travel_policies(query: string) -> {results: object[]}
    description: "Search the Travel and Expense Policies Knowledge Base."
    type: searchai
    params:
      query:
        description: "The employee question as a standalone search"

INSTRUCTIONS: |
  Always search before you answer. Answer only from the search results.
  Cite each statement with its result number, for example [1].
  If the results do not answer the question, say so. Do not guess.

HANDOFF:
  - TO: HR_Policy_Agent
    WHEN: intent.category == "hr_policy"
    SUMMARY: "Employee asks about HR policy"
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The Knowledge Base has no answer, or the employee asks for a person"
      REASON: "Travel policy question the Knowledge Base cannot answer"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "travel_policy_questions"
    skills: [travel]
```

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the employee that a specialist will take over, then escalate to the policy queue"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Employee needs a human specialist"
      PRIORITY: medium
  routing:
    connection: support_desk
    queue: "policy_questions"
```

A specialist reached by handoff does not use the fast path. The model calls the Knowledge Base tool. The specialists hand off to each other, so a travel question asked inside HR policy moves to the right Knowledge Base.

Expect this compiler warning on both specialists: `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`. The tool requires `query`, and a handoff cannot pass a typed value for it. The model writes `query` from the employee question. The warning is expected for a Knowledge Base tool behind a handoff.

### Fixed no-answer reply with a FLOW

Use a `FLOW` when the reply for "nothing found" must not vary and the answer must be a verbatim quote. The `search` step tests the result list. An empty list goes to `no_answer`, which replies and escalates. A hit goes to `answer`, which quotes the top result with a citation marker.

`agents/policy-flow-agent.agent.abl`

```abl
AGENT: Policy_Flow_Agent
GOAL: "Quote the best matching policy excerpt from the Policies Knowledge Base. When the Knowledge Base has no result, give a fixed reply and escalate."

PERSONA: "You are a precise, neutral policy assistant."

TOOLS:
  search_policies(query: string) -> {results: object[]}
    description: "Search the Policies Knowledge Base."
    type: searchai
    params:
      query:
        description: "The employee question as a standalone search"

GATHER:
  question:
    prompt: "What is your policy question?"
    type: string
    required: true

FLOW:
  entry_point: ask

  steps:
    - ask
    - search
    - answer
    - no_answer
    - search_failed

  ask:
    REASONING: false
    GATHER: [question]
    THEN: search

  search:
    REASONING: false
    CALL: search_policies
      WITH:
        query: "{{question}}"
      AS: kb
    ON_RESULT:
      - IF: LENGTH(kb.results) == 0
        THEN: no_answer
      - ELSE:
        THEN: answer
    ON_FAIL:
      THEN: search_failed

  answer:
    REASONING: false
    RESPOND: "{{kb.results.0.title}}: {{kb.results.0.content}} [1]"
    THEN: COMPLETE

  no_answer:
    REASONING: false
    RESPOND: "The Policies Knowledge Base has no answer to that question. I am passing you to a specialist."
    THEN: ESCALATE WITH REASON "No Knowledge Base result for the policy question" PRIORITY medium

  search_failed:
    REASONING: false
    RESPOND: "I could not search the policies right now. A specialist will follow up."
    THEN: ESCALATE WITH REASON "Knowledge Base search failed" PRIORITY medium

ESCALATE:
  context_for_human:
    - question
  routing:
    connection: support_desk
    queue: "policy_questions"
```

Create the project tool `search_policies` from the minimal example. Remove `kb_fast_path: on` from it if other agents use it and must not pre-search. A `FLOW` `CALL` ignores the fast path.

Variable sources: `question` is a `GATHER` field. `kb` is the output of `search_policies`. `kb.results.0` is the top-ranked result. The step does not paraphrase, so it cannot speculate. See [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow) and [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps).

This flow answers one question per run. For a multi-turn conversation, use a reasoning agent.

### Follow-up questions

- With the fast path, a message with a reference word ("it", "that", "what about") is rewritten into a standalone query using the conversation history.
- Without the fast path, the tool parameter description tells the model to rewrite an incomplete follow-up before it searches. Keep that sentence in `INSTRUCTIONS` and test it.
- The model carries relevant filters forward across turns unless the tool has `filters: off`.

## Verification

Run each case in a test conversation. Inspect the trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Test | Expected result |
| ---- | --------------- |
| A question the Knowledge Base answers | The Knowledge Base tool runs. The reply states the policy with `[1]`. The response lists the source in `citations`. |
| A question outside the Knowledge Base | The reply says the Knowledge Base has no answer. No `[N]` marker. The agent escalates to the queue. |
| A question that needs general knowledge | The reply does not use general knowledge. |
| "What about contractors?" after an answered question | The search query names the earlier topic. |
| A travel question to the HR specialist | Handoff to `Travel_Policy_Agent`. |
| A document with `status` set to `draft` | It never appears in the results. The trace shows a `kb_business_rules` event. |
| "I want to talk to a person" | Escalation with the configured reason. |
| Search failure in the `FLOW` agent | The fixed message and an escalation with the reason `Knowledge Base search failed`. |

Check these items in the trace:

- Which Knowledge Base tool ran, and with which query and filters.
- A `kb_fast_path` event when you expect the fast path, and none when you do not.
- The number of results per search.
- The escalation reason and queue.

## Production readiness checklist

- Each agent tool name matches a project tool.
- Each project tool `index_id` points to a Knowledge Base that holds only approved content.
- The Knowledge Base has a sync schedule that matches how often policy changes. Setup is outside this article.
- Documents carry the metadata fields that `business_rules` use.
- The Knowledge Base enforces the access each audience needs.
- The `support_desk` connection and every queue exist and have staff.
- Tool descriptions do not overlap between Knowledge Bases.
- Citations are on for each Knowledge Base, and your channel displays them.
- You tested every row of the verification table, including the no-answer rows.
- You tested a question that two Knowledge Bases answer differently.
- You monitor escalations by reason. A rising count of no-answer escalations points to a content gap.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Putting `index_id` in the agent file | The agent file looks like the place for the index. | Put `index_id` in the project tool. The agent file ignores it silently. |
| Writing a `KNOWLEDGE:` section | The topic sounds like a section. | Use a tool with `type: searchai`. The compiler reports `E105` for an unknown section. |
| Expecting citations to force a refusal | Citation rules cover format, not scope. | Put the refusal rule in `INSTRUCTIONS`. |
| Setting `kb_fast_path: on` on an agent with a `HANDOFF` | The flag looks global. | Use it on a single-tool agent with no handoff. Otherwise the model calls the tool. |
| Overlapping tool descriptions | Both mention "policy". | Name the topics each Knowledge Base covers. |
| Trusting a prompt-only `ESCALATE` trigger for every no-answer case | The model evaluates it. | Use the `FLOW` branch when escalation is mandatory. |
| Hiding drafts with a rule on a missing field | The field is absent from the Knowledge Base. | Check the metadata field names in the Knowledge Base. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent answers from general knowledge | `INSTRUCTIONS` do not forbid it. | Add the grounding rule. Test an off-topic question. |
| No citations appear | The Knowledge Base disables citations, or the results had no supporting text. | The Knowledge Base citation setting. The `citations` list. |
| The fast path does not run | `kb_fast_path: on` is missing from the project tool and agent entry, a `HANDOFF`, a second tool, `inline_gather`, a handoff entry, or `KB_FAST_PATH_ENABLED=false`. | The trace for a `kb_fast_path` event. |
| Error `E721` Tool not found in project | The agent tool has no project tool of the same name. | Create the project tool. Match the name exactly. |
| Error "SearchAI tool requires index_id" | The project tool has no `index_id` and no index selected. | Set `index_id` in the project tool. |
| The wrong Knowledge Base is searched | Overlapping tool descriptions. | The `description` of each tool. |
| Drafts appear in answers | The rule field does not match the metadata, or the rule set is invalid. | The `kb_business_rules` trace event. The tool load log. |
| An escalation shows a message but no person joins | `routing` is missing or the connection does not exist. | The `ESCALATE` block. The `support_desk` connection. |
| Warning `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` | A Knowledge Base tool sits behind a handoff. | Expected. The model writes `query`. |
| The reply for an empty search differs each time | The no-answer text comes from the model. | Use the `FLOW` variation. |

## Related HowTos

- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to write effective agent goals, personas, instructions, and limitations](/agent-platform/abl/how-to/write-agent-goals-personas-instructions)
- [How to choose between a reasoning agent and a FLOW-based agent](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to route unclear or unsupported requests to a fallback agent](/agent-platform/abl/how-to/route-to-fallback-agent)
- [Choose between constraints and guardrails](/agent-platform/abl/how-to/choose-constraints-or-guardrails)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
- [How to build a customer support triage agent](/agent-platform/abl/how-to/build-customer-support-triage)
