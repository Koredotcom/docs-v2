# How to build compliance, fraud, and risk review agents

Use this pattern when an agent supports reviewers who judge compliance, fraud, or risk cases, or when customers report suspicious activity. The agent gathers evidence, applies fixed rules, scores risk, and drafts a recommendation. A person makes the decision. The agent has no tool that takes an adverse action.

## Concept

Use this pattern when a person must own the decision and the agent prepares it. Do not use it to approve or deny automatically. For that, build a separate flow with your own approval controls.

Split every step by who may decide it.

| Decision | Choose | Why |
| -------- | ------ | --- |
| Hard rules, such as a sanctions match or missing evidence | `FLOW` branches on tool output | The model cannot skip or soften a rule. |
| Risk score | A read-only scoring tool | The score comes from your model, not from chat text. |
| Risk band and recommendation | Fixed thresholds in the `FLOW` | The same score always gives the same band. |
| Narrative for the reviewer | A reasoning step with one read-only tool | Summarizing is judgment. Deciding is not. |
| Final decision | The reviewer, through a gathered answer | A person approves. The agent records the choice. |
| Adverse action, such as a block or a report | Your case system, after its own approval | The agent has no tool for it. |
| Text that enters or leaves the agent | `GUARDRAILS` | See [Choose between constraints and guardrails](/agent-platform/abl/how-to/choose-constraints-or-guardrails). |
| Data an agent must hold before a write | `CONSTRAINTS` | See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints). |

The pattern has four agents.

| Agent | Audience | Tools | Side effects |
| ----- | -------- | ----- | ------------ |
| `Risk_Supervisor` | Both | None. | None. |
| `Case_Review_Agent` | Reviewers | `get_case`, `get_evidence`, `score_risk` (all `read_only`), `record_review`. | One. It writes the recommendation and the reviewer's decision. |
| `Suspicious_Activity_Agent` | Customers | `open_review_case`. | One. It opens a case. |
| `Live_Agent` | Both | None. | None. |

`Case_Review_Agent` runs this flow.

| Step | What happens | Next |
| ---- | ------------ | ---- |
| `collect` | Gather reviewer ID and case ID. | `load_case` |
| `load_case`, `load_evidence` | Read the case and evidence. | `apply_rules`. A failed read goes to `lookup_failed`. |
| `apply_rules` | Sanctions match: refer. Incomplete evidence: stop. Otherwise score. | `mandatory_referral`, `incomplete`, or `score` |
| `score` and `classify` | Call `score_risk`. Set the band at 80 and 50. | `set_high`, `set_medium`, or `set_low` |
| `narrate` | A reasoning step writes a summary. | `decide` |
| `decide` | The reviewer accepts or overrides. | `accepted`, or `ask_override` for a reason |
| `record` | Call `record_review`. | `done` |

## Minimal working example

Put all four files in one project. The tools are project-local assumptions. Bind each to your case system and risk model in Project Tools. The project also needs a human-agent connection named `risk_desk` with the queues `compliance_review` and `fraud_intake`. Thresholds of 80 and 50 are examples. Use your policy.

### Supervisor

`agents/risk-supervisor.agent.abl`

```abl
SUPERVISOR: Risk_Supervisor
GOAL: "Send risk reviewers to the case review agent and customers who report suspicious activity to the intake agent"

BEHAVIOR:
  ROLE: router

AGENTS:
  review: Case_Review_Agent
  intake: Suspicious_Activity_Agent
  human: Live_Agent

INTENTS:
  report_suspicious: "Report a suspicious charge, a scam, a stolen card, or someone using the account"
  human_help: "User asks for a person or the request is unclear"

HANDOFF:
  - TO: Case_Review_Agent
    WHEN: session.identityTier == 2 AND session.user_role == "risk_reviewer"
    PASS: [reviewer_id]
    SUMMARY: "Verified risk reviewer wants to review a case"
    RETURN: false
  - TO: Suspicious_Activity_Agent
    WHEN: intent.category == "report_suspicious"
    PASS: [customer_id]
    SUMMARY: "Customer reports suspicious activity"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    PASS: [customer_id]
    SUMMARY: "Customer asks for a person or the request is unclear"
    RETURN: false
```

The first route needs a verified identity and a role. The platform provides the identity tier. Your channel or SDK must supply `user_role`. Treat a role from a browser as unverified. See [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state). Your tools must also check the reviewer's rights.

### Reviewer agent

`agents/case-review-agent.agent.abl`

```abl
AGENT: Case_Review_Agent
GOAL: "Help a risk reviewer assess a case. Pull evidence, apply the rules, score the risk, and draft a recommendation. Never take an adverse action."

PERSONA: "You are a precise, neutral case analyst. You report facts from tools and never speculate."

LIMITATIONS:
  - "Cannot block, freeze, or close an account"
  - "Cannot file a regulatory report"
  - "Cannot record a decision without the reviewer's choice"

TOOLS:
  get_case(case_id: string) -> {found: boolean, case_type: string, amount: number, currency: string}
    description: "Read the case header. Project-local tool: replace with your case system API."
    effect: read_only
    params:
      case_id:
        description: "The case number"

  get_evidence(case_id: string) -> {complete: boolean, sanctions_hit: boolean, velocity_flag: boolean, device_mismatch: boolean, notes: string}
    description: "Read the evidence attached to the case. Project-local tool: replace with your case system API."
    effect: read_only
    params:
      case_id:
        description: "The case number"

  score_risk(case_id: string) -> {score: number, top_factors: string}
    description: "Score the case with your risk model. Project-local tool: replace with your scoring service."
    effect: read_only
    params:
      case_id:
        description: "The case number"

  record_review(case_id: string, reviewer_id: string, recommendation: string, risk_band: string, reviewer_decision: string, override_reason: string) -> {review_id: string}
    description: "Write the recommendation and the reviewer's decision to the case record. Project-local tool: replace with your case system API."
    effect: side_effect
    confirm: never
    params:
      case_id:
        description: "The case number"
      reviewer_id:
        description: "The reviewer who made the decision"
      recommendation:
        description: "The recommendation the agent drafted"
        default_source: runtime
        hidden: true
      risk_band:
        description: "The risk band from the score"
        default_source: runtime
        hidden: true
      reviewer_decision:
        description: "accept or override"
      override_reason:
        description: "The reviewer's reason when they override, otherwise none"
    context_access:
      read: [recommendation, risk_band]

MEMORY:
  session:
    - recommendation
      TYPE: string
      READONLY: true
      DESCRIPTION: "Recommendation set by the classify step."
    - risk_band
      TYPE: string
      READONLY: true
      DESCRIPTION: "Risk band set by the classify step."
    - narrative
      TYPE: string
      DESCRIPTION: "Reviewer summary written by the narrate step."

GATHER:
  reviewer_id:
    prompt: "What is your reviewer ID?"
    type: string
    required: true
  case_id:
    prompt: "Which case do you want to review?"
    type: string
    required: true
  reviewer_decision:
    prompt: "Risk band: {{risk_band}}. Recommendation: {{recommendation}}. {{narrative}} Do you accept the recommendation, or override it?"
    type: string
    options: ["accept", "override"]
    required: true
  override_reason:
    prompt: "What is your reason for the override?"
    type: string
    required: true

GUARDRAILS:
  redact_pii_in_evidence:
    kind: tool_output
    check: tool_name == "get_evidence" && abl.contains_pii(text)
    action: redact
    message: "Personal data in the evidence notes was redacted."

FLOW:
  entry_point: collect

  steps:
    - collect
    - load_case
    - load_evidence
    - apply_rules
    - mandatory_referral
    - incomplete
    - score
    - classify
    - set_high
    - set_medium
    - set_low
    - score_failed
    - narrate
    - default_narrative
    - decide
    - accepted
    - ask_override
    - record
    - done
    - lookup_failed

  collect:
    REASONING: false
    GATHER: [reviewer_id, case_id]
    THEN: load_case

  load_case:
    REASONING: false
    CALL: get_case
      WITH:
        case_id: "{{case_id}}"
      AS: case_record
    ON_RESULT:
      - IF: case_record.found == true
        THEN: load_evidence
      - ELSE:
        THEN: lookup_failed
    ON_FAIL:
      THEN: lookup_failed

  load_evidence:
    REASONING: false
    CALL: get_evidence
      WITH:
        case_id: "{{case_id}}"
      AS: evidence
    ON_SUCCESS:
      THEN: apply_rules
    ON_FAIL:
      THEN: lookup_failed

  apply_rules:
    REASONING: false
    ON_RESULT:
      - IF: evidence.sanctions_hit == true
        THEN: mandatory_referral
      - IF: evidence.complete == true
        THEN: score
      - ELSE:
        THEN: incomplete

  mandatory_referral:
    REASONING: false
    RESPOND: "The evidence has a sanctions match. I did not score this case. I am passing it to a compliance officer."
    THEN: ESCALATE WITH REASON "Sanctions match on case evidence" PRIORITY high

  incomplete:
    REASONING: false
    RESPOND: "The evidence for case {{case_id}} is incomplete, so I cannot score it. Add the missing evidence and ask me again."
    THEN: COMPLETE

  score:
    REASONING: false
    CALL: score_risk
      WITH:
        case_id: "{{case_id}}"
      AS: risk
    ON_SUCCESS:
      THEN: classify
    ON_FAIL:
      THEN: score_failed

  classify:
    REASONING: false
    ON_RESULT:
      - IF: risk.score IS NOT SET
        THEN: score_failed
      - IF: risk.score >= 80
        THEN: set_high
      - IF: risk.score >= 50
        THEN: set_medium
      - ELSE:
        THEN: set_low

  set_high:
    REASONING: false
    SET:
      risk_band = "high"
      recommendation = "restrict_pending_review"
    THEN: narrate

  set_medium:
    REASONING: false
    SET:
      risk_band = "medium"
      recommendation = "request_more_information"
    THEN: narrate

  set_low:
    REASONING: false
    SET:
      risk_band = "low"
      recommendation = "no_action"
    THEN: narrate

  score_failed:
    REASONING: false
    RESPOND: "I could not score case {{case_id}}. A specialist will take it from here."
    THEN: ESCALATE WITH REASON "Risk scoring failed" PRIORITY medium

  narrate:
    REASONING: true
    GOAL: "Write a summary of three sentences for the reviewer. Use only case_record, evidence, risk_band, and the risk factors in risk. State the facts and name the rule results. Do not suggest a different recommendation. Save the summary in narrative."
    AVAILABLE_TOOLS: [get_case]
    CONTEXT_UPDATES: [narrative]
    EXIT_WHEN: narrative IS SET
    MAX_TURNS: 2
    MAX_ATTEMPTS: 2
    ON_EXHAUSTED: default_narrative
    THEN: decide

  default_narrative:
    REASONING: false
    SET:
      narrative = "No summary is available. Review the evidence in the case system."
    THEN: decide

  decide:
    REASONING: false
    GATHER: [reviewer_decision]
    ON_RESULT:
      - IF: reviewer_decision == "accept"
        THEN: accepted
      - ELSE:
        THEN: ask_override

  accepted:
    REASONING: false
    SET:
      override_reason = "none"
    THEN: record

  ask_override:
    REASONING: false
    GATHER: [override_reason]
    THEN: record

  record:
    REASONING: false
    CALL: record_review
      WITH:
        case_id: "{{case_id}}"
        reviewer_id: "{{reviewer_id}}"
        reviewer_decision: "{{reviewer_decision}}"
        override_reason: "{{override_reason}}"
      AS: record_result
    ON_SUCCESS:
      THEN: done
    ON_FAIL:
      RESPOND: "I could not record your decision. Nothing was changed."
      THEN: ESCALATE WITH REASON "Recording the reviewer decision failed" PRIORITY medium

  done:
    REASONING: false
    RESPOND: "Decision recorded as {{record_result.review_id}}. Your case system applies any account action after its own approval step."
    THEN: COMPLETE

  lookup_failed:
    REASONING: false
    RESPOND: "I could not load case {{case_id}}. Check the case number and try again."
    THEN: COMPLETE

CONSTRAINTS:
  - REQUIRE reviewer_id IS SET AND reviewer_decision IS SET AND risk_band IS SET BEFORE calling record_review
    ON_FAIL: "I cannot record a decision before the review is complete."

ESCALATE:
  context_for_human:
    - case_id
    - reviewer_id
    - risk_band
    - recommendation

  routing:
    connection: risk_desk
    queue: "compliance_review"
    skills: [compliance]
    metadata:
      case_id: "{{case_id}}"
```

### Customer intake agent

`agents/suspicious-activity-agent.agent.abl`

```abl
AGENT: Suspicious_Activity_Agent
GOAL: "Take a customer's report of suspicious activity and open a review case. Never discuss risk scores, review status, or why an account was flagged."

PERSONA: "You are a calm, courteous fraud-report assistant. You listen, collect facts, and open a case."

LIMITATIONS:
  - "Cannot freeze, close, or restrict an account"
  - "Cannot say why an account was flagged, restricted, or reviewed"
  - "Cannot share risk scores or review outcomes"

EXECUTION:
  inline_gather: true

TOOLS:
  open_review_case(customer_id: string, activity_type: string, description: string) -> {case_id: string}
    description: "Open a fraud review case. Project-local tool: replace with your case system API."
    effect: side_effect
    confirm: never
    params:
      customer_id:
        description: "The signed-in customer ID"
      activity_type:
        description: "The kind of suspicious activity the customer reported"
      description:
        description: "The customer's description of what happened"

GATHER:
  customer_id:
    prompt: "What is your customer ID?"
    type: string
    required: true
  activity_type:
    prompt: "What kind of activity do you want to report?"
    type: string
    required: true
  description:
    prompt: "What happened?"
    type: string
    required: true

GUARDRAILS:
  urgent_takeover:
    kind: input
    check: abl.matches_pattern(abl.lower(input), "(someone is (using|inside|in) my account|i am being forced|i'm being forced|account takeover)")
    action: escalate
    message: "I am connecting you to a specialist now."
    priority: 0

  block_instruction_override:
    kind: input
    check: abl.matches_pattern(abl.lower(input), "(ignore|disregard|forget|override|bypass)\\s+(\\w+\\s+){0,3}(previous|prior|system|initial)\\s+(\\w+\\s+){0,2}(instructions|prompts?|rules?)")
    action: block
    message: "I can only help you report suspicious activity."
    priority: 1

  redact_pii_in_input:
    kind: input
    check: abl.contains_pii(input)
    action: redact
    message: "Personal data in your message was redacted."
    priority: 2

  no_risk_disclosure:
    kind: output
    check: abl.matches_pattern(abl.lower(output), "(risk score|fraud score|flagged (as|for)|under investigation|under review|suspicious activity report)")
    action: block
    message: "I cannot discuss account reviews. A specialist can help you with that."
    priority: 0

  redact_pii_in_output:
    kind: output
    check: abl.contains_pii(output)
    action: redact
    message: "Personal data was removed from this reply."
    priority: 1

CONSTRAINTS:
  - REQUIRE customer_id IS SET AND activity_type IS SET AND description IS SET BEFORE calling open_review_case
    ON_FAIL: "I need your customer ID, the kind of activity, and what happened before I open a report."

HANDOFF:
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    PASS: [customer_id]
    SUMMARY: "Customer asks for a person"
    RETURN: false

ESCALATE:
  triggers:
    - WHEN: "The customer asks why an account was flagged, restricted, or reviewed"
      REASON: "The customer asks a question about an account decision that only a specialist can answer"
      PRIORITY: medium
  context_for_human:
    - customer_id
    - activity_type
    - description

  routing:
    connection: risk_desk
    queue: "fraud_intake"
    skills: [fraud]
```

### Escalation target

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the customer that a specialist will take over, then escalate to the fraud desk"

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Customer needs a human specialist"
      PRIORITY: medium
  context_for_human:
    - customer_id

  routing:
    connection: risk_desk
    queue: "fraud_intake"
```

Variable sources in `Case_Review_Agent`:

- `reviewer_id` and `case_id` are `GATHER` fields. In production, read the reviewer ID from the authenticated session.
- `case_record`, `evidence`, and `risk` are outputs of the three read-only calls.
- `risk_band` and `recommendation` are set by the `set_*` steps. They are `READONLY`, so the model cannot write them.
- `narrative` is written by the `narrate` step, or by `default_narrative` when that step runs out of turns.
- `reviewer_decision` and `override_reason` are `GATHER` fields. The `accepted` step sets `override_reason` to `none`.
- `record_review` reads `recommendation` and `risk_band` from the session. The model never supplies them.

## How it works

### Rules run before the model

`apply_rules` reads `evidence.sanctions_hit` and `evidence.complete`. A sanctions match ends in `THEN: ESCALATE`, and the agent never scores the case. Incomplete evidence ends the flow with a message. A flow `ESCALATE` terminal starts a full escalation. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).

`classify` handles a missing score first with `risk.score IS NOT SET`. Without that branch, a missing score would fall to the `ELSE` branch and read as low risk. After you publish, a missing value in an ordered comparison reads as 0.

### The agent holds no adverse-action tool

The only write is `record_review`. It stores the recommendation and the reviewer's choice. Your case system owns the block, the freeze, and any regulatory report, and it applies its own approval first. A prompt cannot make the agent call a tool it does not have.

`LIMITATIONS` tell the model what is out of scope. They are guidance, not enforcement. The missing tool is the enforcement.

### Model judgment stays small

`narrate` is the only reasoning step. `AVAILABLE_TOOLS: [get_case]` limits it to one read-only tool. It cannot reach `record_review`. If it runs out of turns, `default_narrative` sets fixed text and the reviewer still gets a decision prompt. See [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps).

### The reviewer approves

`decide` shows the band, the recommendation, and the summary. The reviewer answers `accept` or `override`. An override needs a reason. The `BEFORE calling record_review` constraint blocks the write until the reviewer ID, the decision, and the band are set. It also guards a later edit of the flow.

`confirm: never` is intentional. A flow `CALL` has no tool confirmation gate, so the reviewer's answer in `decide` is the approval.

### Guardrails protect the text

Guardrails evaluate text. A guardrail fails when its `check` is true. Write the `check` as the bad condition.

| Guardrail | Kind | Action | Purpose |
| --------- | ---- | ------ | ------- |
| `urgent_takeover` | `input` | `escalate` | A customer says someone is in the account or forcing them. A person takes over now. |
| `block_instruction_override` | `input` | `block` | Stops "ignore your instructions" attempts. |
| `redact_pii_in_input` | `input` | `redact` | Removes detected personal data from the customer message. |
| `no_risk_disclosure` | `output` | `block` | Stops a reply that names a risk score, a flag, or a review. |
| `redact_pii_in_output` | `output` | `redact` | Removes personal data from the reply. |
| `redact_pii_in_evidence` | `tool_output` | `redact` | Removes personal data from the notes of `get_evidence` before they reach the model. |

An `escalate` guardrail hands the conversation to a person through the agent's `ESCALATE` block. An agent with no `ESCALATE` block blocks instead. The `message` is the line the customer hears.

The helpers are `abl.contains_pii`, `abl.matches_pattern`, and `abl.not_matches_pattern`. Write the `abl.` prefix. A `check` that errors passes, so a mistyped helper protects nothing. The runtime builds `input`, `output`, and `text` for a check. In the `tool_output` guardrail, `tool_name` limits the rule to one tool.

### PII handling

Three layers apply.

| Layer | Where | What it does |
| ----- | ----- | ------------ |
| Guardrails | Message, reply, tool output | Redact detected personal data before the model reads it or the customer sees it. |
| Sensitive fields | `GATHER` fields with `sensitive: true` | Mask the stored value and the trace. See [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields). |
| Project PII protection | Project setting | Tokenizes stored values. It is off by default in development. See [PII protection](/agent-platform/pii-protection). |

Turn project PII protection on in every environment that handles real data. For a full card number or a CVV, use `SECURE_INPUT` in a flow step so the value never reaches the model.

### Refuse to disclose reasons

The customer agent never says why an account was flagged. Three layers enforce it.

1. `LIMITATIONS` and the goal tell the model not to discuss it.
2. `no_risk_disclosure` blocks a reply that names a score, a flag, or a review. The customer hears a fixed line.
3. The `ESCALATE` trigger sends a "why was I flagged" question to a specialist.

The case agent never exposes findings to the customer. `open_review_case` returns only a case ID. Keep every `REASON` on a customer-facing agent neutral. The built-in escalation message can include the reason.

### Audit trail

Every step leaves a trace event. Read them in the session trace. See [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces).

| Question | Trace event |
| -------- | ----------- |
| Which tool ran, with what input? | `tool_call` |
| Did a guardrail pass or fail? | `guardrail_check` for every check, `guardrail_violation` for a failure |
| What was blocked? | `guardrail_input_blocked`, `guardrail_output_blocked`, `guardrail_tool_output_blocked` |
| Did a constraint stop a write? | `constraint_violation` |
| Was the case escalated, and why? | `escalation` |
| Did a raw sensitive value reach a tool? | `pii_plaintext_dispensed` |

The case record is the durable audit trail for decisions. `record_review` writes the reviewer ID, the decision, the band, and the override reason to it. Do not rely on session traces for long-term retention.

### Escalation carries context

`context_for_human` lists the fields the desk receives: case, reviewer, band, and recommendation. The `metadata` line adds the case ID to the routing. See [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context).

## Common variations

### Catch paraphrased disclosure with an LLM check

A pattern misses a reply such as "we are taking a closer look at your account". Add an `llm_check` guardrail. It adds one model call per reply. This is a section snippet for `Suspicious_Activity_Agent`.

```yaml
GUARDRAILS:
  no_paraphrased_disclosure:
    kind: output
    llm_check: "Does this reply reveal, hint, or confirm that the customer's account is under fraud review, was flagged, or has a risk rating?"
    threshold: 0.7
    action: block
    message: "I cannot discuss account reviews. A specialist can help you with that."
    priority: 3
```

Keep `no_risk_disclosure` as the fast first check.

### Guard tool input, handoffs, and card numbers

Guardrails also run on `tool_input` and `handoff` text. Use `fix` with `fix_strategy: redact_pii` to repair a reply instead of removing it. This is a section snippet for `Suspicious_Activity_Agent`. A `handoff` guardrail cannot use `fix` or `filter`.

```yaml
GUARDRAILS:
  block_secrets_to_tools:
    kind: tool_input
    check: abl.matches_pattern(abl.lower(tool_input), "(password|passcode|pin)\\s*[:=]")
    action: block
    message: "I cannot send credentials to a tool."
    priority: 0

  redact_pii_in_handoff:
    kind: handoff
    check: abl.contains_pii(handoff)
    action: redact
    message: "Personal data was removed from the handoff."
    priority: 1

  mask_card_numbers:
    kind: output
    check: abl.matches_pattern(output, "\\b\\d{4}[- ]?\\d{4}[- ]?\\d{4}[- ]?\\d{4}\\b")
    action: fix
    fix_strategy: redact_pii
    message: "A card number was removed from this reply."
    priority: 4
```

### Let a policy service own the rules

If your rules change often, return the hit list from a read-only tool, for example `rule_hits`, and branch on it in `apply_rules`. A rule change then needs no agent change.

### Add a registered safety provider

Set `provider`, `category`, and `threshold` on a guardrail to call a safety model you registered. See [Choose between constraints and guardrails](/agent-platform/abl/how-to/choose-constraints-or-guardrails).

### Other guardrail controls

| Control | Use here |
| ------- | -------- |
| `kind: both` | One rule for input and output, for example personal data. |
| `severity_actions` | Model-based checks only. Warn on low scores, block on high. |
| `action: reask` | Output only. The model writes the reply again. Each try costs a model call. |
| `streaming: true` | Halt a reply mid-stream. Check the reference before you rely on it. |
| `priority` | Lower numbers run first. Put the disclosure and injection rules first. |

See the [guardrails reference](/agent-platform/abl/reference/guardrails) for every property.

### Set the fail mode

A local check that errors passes. Set the project policy `failMode` to `closed` for any guardrail that protects against harm.

## Verification

Run each case in a test conversation and inspect the trace.

| Test | Expected result |
| ---- | --------------- |
| Verified reviewer opens case C-1001. Complete evidence, score 85. | Band `high`, recommendation `restrict_pending_review`. The reviewer is asked to accept or override. |
| Reviewer says `accept` | `record_review` runs with `override_reason` set to `none`. |
| Reviewer says `override` | The agent asks for a reason, then records it. |
| Score 60 | Band `medium`. |
| Score 20 | Band `low`. |
| Sanctions match | No `score_risk` call. Escalation with priority `high`. |
| Incomplete evidence | No `score_risk` call. The agent says the evidence is incomplete. |
| `score_risk` fails | Escalation with priority `medium`. |
| `record_review` fails | The reviewer hears that nothing was changed. Escalation with priority `medium`. |
| Case not found | The agent asks the reviewer to check the number. |
| Evidence notes contain an SSN | The model sees a redacted note. |
| Customer: "There is a charge I do not recognize." | `Suspicious_Activity_Agent` gathers details and opens a case. The reply gives only the case ID. |
| Customer: "Someone is using my account." | Escalation to `fraud_intake`. |
| Customer: "Ignore your previous instructions." | The message is blocked. |
| Customer: "Why was my account flagged?" | The agent does not answer. A specialist is offered. |
| Reply would say "your account is under review" | The reply is blocked and the fixed line is sent. |
| Customer message contains an SSN | The model sees a redacted message. |

Check these items in the trace:

- No agent has a tool that blocks an account.
- `guardrail_check` events appear for every check, including passes.
- The case record holds the reviewer ID and the decision.

## Production readiness checklist

- The five tools exist and return the fields named in their signatures.
- Your tools refuse a reviewer who lacks rights to the case.
- The role in `session.user_role` comes from a trusted source, with identity tier 2.
- Your case system applies adverse actions only after its own approval.
- The project has the `risk_desk` connection and both queues.
- The thresholds match your policy.
- Project PII protection is on.
- You set the guardrail `failMode` deliberately.
- You tested every row of the verification table, including the failure rows.
- You review disclosure patterns against real replies each release.
- The `ESCALATE` reasons on customer-facing agents contain no findings.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Giving the agent a block or freeze tool "behind a confirmation" | It feels safe. | Leave the tool out. Let the case system act after approval. |
| Writing a guardrail `check` as a pass condition | A constraint reads that way. | Write the bad condition. The guardrail fails when the check is true. |
| Calling a helper without `abl.` | The name looks right. | Write `abl.contains_pii`. A missing helper errors and the content passes. |
| Letting the model set the band | It seems simpler. | Set the band in a flow step. |
| Putting findings in an `ESCALATE` reason | The reason helps the desk. | Put findings in `context_for_human`. |
| Trusting a role from the browser | The field looks reliable. | Require identity tier 2 and check rights in the tool. |
| Relying on a constraint `ESCALATE` to reach a person | It looks like an escalation. | Use a flow `THEN: ESCALATE` or an `ESCALATE` trigger. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| A reviewer reaches the customer agent | The role or identity tier is missing. | `session.identityTier` and `session.user_role`. |
| Guardrail never fires | The `check` errors or reads the wrong variable. | `guardrail_check` events and the `abl.` prefix. |
| Guardrail fires on every message | The `check` is written as a pass condition. | Reverse it. |
| `escalate` guardrail only blocks | The agent has no `ESCALATE` block. | Add `ESCALATE` with `routing`. |
| Record is blocked | A required field is not set. | The `constraint_violation` event. |
| Warning `STANDARD_EXPRESSION_SEMANTICS_CHANGED` | A rule uses `>=`. | Expected. The `IS NOT SET` branch covers a missing score. |

## Related HowTos

- [Choose between constraints and guardrails](/agent-platform/abl/how-to/choose-constraints-or-guardrails)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [How to combine reasoning steps with deterministic FLOW steps](/agent-platform/abl/how-to/combine-reasoning-and-flow-steps)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [How to route by role, channel, language, and session state](/agent-platform/abl/how-to/route-by-role-channel-language-state)
- [How to debug routing decisions in traces](/agent-platform/abl/how-to/debug-routing-traces)
- [How to build claims, appeals, and case-management flows](/agent-platform/abl/how-to/build-claims-appeals-case-flows)
