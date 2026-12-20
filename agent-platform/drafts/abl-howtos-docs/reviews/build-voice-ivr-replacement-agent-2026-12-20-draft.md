# How to build voice IVR replacement agents

Use this pattern when you replace a touch-tone phone menu ("press 1 for billing") with a voice agent. The caller says what they need. The agent identifies them, completes the task or transfers the call to a person with context, and falls back to a keypad menu when speech does not work.

## Concept

An IVR replacement has five jobs. Each job has one decision.

| Job | Decision | Choose |
| --- | -------- | ------ |
| Route | Menu tree or open request | A supervisor with `INTENTS` routes what the caller says. No numbered tree. |
| Identify | Who is calling | The caller number (`caller_ani`) finds the account. It does not prove identity. |
| Authenticate | How the caller proves it | A PIN on the keypad through `SECURE_INPUT`. The digits never reach the model. |
| Transfer | When a person takes over | Escalate with `routing.voice`. The call moves. Context travels in SIP headers. |
| Recover | What happens when speech fails | Silence and no-match go to a keypad menu. |

### Pipeline or realtime voice

Build this pattern on **KoreVG pipeline voice** (speech-to-text, agent, text-to-speech). Several parts need it.

| Part | Pipeline voice | Realtime voice |
| ---- | -------------- | -------------- |
| `SECURE_INPUT` PIN entry | Supported. | Not available. The step takes `ON_FAIL`. |
| Field `DTMF:` and `ASR:` settings | Supported. | Written for pipeline voice. Test before you rely on them. |
| Silence handler `on_exhausted: hook` | Runs the hook. | Acts as `custom`. The hook does not run. |
| `SSML` | Plays on the Microsoft (Azure) speech engine only. | Ignored. Use `INSTRUCTIONS`. |

Choose realtime for conversational feel when the call needs no keypad PIN. Then verify the caller another way, or transfer to a person. See [Observe and troubleshoot realtime voice](/agent-platform/abl/how-to/troubleshoot-realtime-voice) and [Design low-latency voice flows](/agent-platform/abl/how-to/design-low-latency-voice-flows).

### Caller identity from the phone number

On a KoreVG call, the runtime writes two values into the session when the call starts and again after a handoff.

| Value | Holds |
| ----- | ----- |
| `caller_ani` | The caller number in E.164 format. Missing when the number is withheld or is not a phone number, such as a SIP username. |
| `dnis` | The number the caller dialed. Use it to branch by line. |

A flow `SET` or condition reads both by bare name, because flow expressions resolve against the session values. An undefined name does not fail. It can evaluate to its own text, so test the value against a pattern, as `check_number` does.

| Fact | Effect |
| ---- | ------ |
| A call with a caller number gets identity tier 1 (provider asserted). | `caller.is_authenticated` is `true` at tier 1. Do not gate account data on it. |
| Tier 2 needs the channel connection setting `providerVerificationStrength: strong`. | Use it only when your carrier verifies the caller ID. |
| A call without a caller number gets tier 0. | `caller_ani` is empty. Ask for an account number. |

Caller ID can be spoofed. Use it to find the account, then ask for a PIN before you share or change anything.

### Transfer to a person

Three tools and one block move a caller. Pick by what receives the call.

| Construct | What it does | Needs | Use when |
| --------- | ------------ | ----- | -------- |
| `ESCALATE` with `routing.voice` | Moves the call leg through `call_transfer`. Sends `routing.metadata` as SIP headers. | `call_transfer_type: sip` or `pstn`. A SIP or phone destination in Agent Transfer settings. | A flow step, trigger, or failure hands the call to a person. This article uses it. |
| `call_transfer` in a flow step | Starts a SIP or PSTN transfer. Returns `initiated`. | A trusted `sipTransferId` pinned with `default_source: config`, or the project target. | You need the exact order: announce, transfer, handle failure. |
| `transfer_to_agent` | Hands the conversation to an agent desktop provider. On voice it returns `waiting`. | A `provider` name that is configured in the project. A transport that supports it. | A contact-center desk takes the caller, with a queue, skills, and priority. |
| `ESCALATE` with `call_transfer_type: custom` | Signals an external system. The call does not move. | 1 to 8 `custom_tools`. | You only notify another system. |

KoreVG pipeline voice supports both `call_transfer` and `transfer_to_agent`. Some transports, such as Twilio, support `call_transfer` only. On those, `transfer_to_agent` returns `VOICE_TRANSFER_UNSUPPORTED`.

The destination is never authored in `routing.voice`. It comes from the project's Agent Transfer settings, or from a trusted `sipTransferId` pinned on `call_transfer`. See [Phrase handoffs in a voice conversation](/agent-platform/abl/how-to/phrase-voice-handoffs).

### Keep a keypad menu as the fallback

Keep a menu when callers include people who cannot use speech, when the line is noisy, or when a regulated step must work without speech recognition. Route to it from silence and from unclear requests. Do not make it the front door.

## Working example: a utility call line

The project has five agent files and four Project Tools. The billing API, the directory API, and the SIP destination are project-local assumptions. Replace them with your systems.

### Front door

`agents/ivr-front-door.agent.abl`

```abl
SUPERVISOR: IVR_Front_Door
GOAL: "Greet the caller, route an open-ended request to the right voice agent, and fall back to a keypad menu when speech does not work"

PERSONA: "A brief, polite phone assistant for a utility company."

BEHAVIOR:
  role: router

INTENTS:
  account_help: "The caller asks about their balance, a bill, or a payment."
  service_info: "The caller asks about office hours or service locations."
  human_request: "The caller asks for an agent, a representative, or a person."
  unclear: "The request is unclear, off topic, or does not match another intent."

CONVERSATION:
  listening:
    mode: background
    barge_in: allow
    on_no_input:
      enabled: true
      mode: static
      timeout_ms: 6000
      max_retries: 2
      on_exhausted: hook
      messages:
        - text: "Are you still there? Tell me what you need, or say agent."
      exhausted_message: "I am having trouble hearing you. I will switch to the keypad menu."

ON_START:
  RESPOND: "Thank you for calling Harbor Utilities. How can I help you today?"

HANDOFF:
  - TO: Account_Self_Service
    WHEN: intent.category == "account_help"
    SUMMARY: "The caller wants an account balance."
    HISTORY: none
    EXPECT_RETURN: false

  - TO: Service_Info_Agent
    WHEN: intent.category == "service_info"
    SUMMARY: "The caller asks about office hours."
    HISTORY: none
    EXPECT_RETURN: false

  - TO: Live_Transfer_Agent
    WHEN: intent.category == "human_request"
    SUMMARY: "The caller asked for a person."
    HISTORY: summary_only
    EXPECT_RETURN: false

  - TO: Keypad_Menu_Agent
    WHEN: intent.category == "unclear"
    SUMMARY: "Speech routing did not work. Offer the keypad menu."
    HISTORY: none
    EXPECT_RETURN: false

HOOKS:
  on_no_input_exhausted:
    HANDOFF: Keypad_Menu_Agent
```

- The greeting asks an open question. The caller can interrupt it (`barge_in: allow`).
- After 6 seconds of silence, the caller hears the reprompt. After 2 retries, the exhausted message plays and the hook hands off to the keypad menu.
- An unclear request routes to the keypad menu. `human_request` goes straight to a person.

### Account self-service

`agents/account-self-service.agent.abl`

```abl
AGENT: Account_Self_Service
GOAL: "Identify the caller by phone number, verify a PIN entered on the keypad, and read back the account balance"

PERSONA: "A brief, polite phone assistant for a utility company."

TOOLS:
  lookup_account_by_phone(caller_phone: string) -> {found: boolean, account_id: string}
    description: "Find the account that matches the caller's phone number. Project-local tool: replace with your account API."
    effect: read_only
    params:
      caller_phone:
        description: "Caller number in E.164 format, from the call"
        default_source: runtime
        value: caller_number
        hidden: true
    context_access:
      read: [caller_number]

  verify_pin(account_id: string, pin: string) -> {verified: string}
    description: "Check the account PIN. Project-local tool: replace with your authentication API."
    effect: read_only
    params:
      account_id:
        description: "Account to verify"
        default_source: runtime
        value: account_id
        hidden: true
      pin:
        description: "PIN from the secure keypad step. Delivered by SECURE_INPUT, never by the model."
        required: false
        hidden: true
    context_access:
      read: [account_id]

  get_balance(account_id: string) -> {balance: number, due_date: string}
    description: "Read the account balance. Project-local tool: replace with your billing API."
    effect: read_only
    params:
      account_id:
        description: "Verified account"
        default_source: runtime
        value: account_id
        hidden: true
    context_access:
      read: [account_id]

MEMORY:
  session:
    - NAME: caller_number
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: pin_attempts
      TYPE: number
      READONLY: true
      MODEL_VISIBLE: false
    - NAME: account_id
      TYPE: string
      READONLY: true
      MODEL_VISIBLE: false

FLOW:
  entry_point: check_number

  steps:
    - check_number
    - identify
    - ask_account
    - verify
    - pin_failed
    - lookup
    - read_balance
    - not_verified
    - lookup_failed

  check_number:
    REASONING: false
    SET: caller_number = caller_ani
    ON_RESULT:
      - IF: caller_number MATCHES "^[+][0-9]{7,15}$"
        THEN: identify
      - ELSE:
        THEN: ask_account

  identify:
    REASONING: false
    CALL: lookup_account_by_phone
      AS: phone_match
    ON_RESULT:
      - IF: phone_match.found == true
        SET: account_id = phone_match.account_id
        THEN: verify
      - ELSE:
        THEN: ask_account
    ON_FAIL:
      THEN: ask_account

  ask_account:
    REASONING: false
    GATHER:
      - account_number: required
        type: string
        prompt: "Please say or enter your account number."
        DTMF: { digits: 1..10, finishOnKey: "#", interDigitTimeoutMs: 5000 }
    ON_RESULT:
      - IF: account_number IS SET
        SET: account_id = account_number
        THEN: verify
      - ELSE:
        THEN: not_verified

  verify:
    REASONING: false
    SECURE_INPUT:
      MODE: [dtmf]
      FIELDS:
        - pin:
            PROMPT: { en: "To verify it is you, enter your four digit PIN, then press pound." }
            COLLECT: { digits: 4..4, finishOnKey: "#" }
      MAX_ATTEMPTS: 3
      CANCEL: { dtmf_key: "*" }
      CALL verify_pin WITH: { account_id: "{{account_id}}", pin: "{{secure.pin}}" }
        AS: pin_result
        RESULT_FIELDS: [verified]
        SUCCESS_WHEN: { verified: "true" }
      ON_SUCCESS: lookup
      ON_TIMEOUT: not_verified
      ON_CANCEL: not_verified
      ON_FAIL: pin_failed
    THEN: lookup

  pin_failed:
    REASONING: false
    SET: pin_attempts = COALESCE(pin_attempts, 0) + 1
    ON_RESULT:
      - IF: pin_attempts == 3
        THEN: not_verified
      - ELSE:
        RESPOND: "That PIN did not match."
        THEN: verify

  lookup:
    REASONING: false
    CALL: get_balance
      WITH:
        account_id: "{{account_id}}"
      AS: balance_result
    ON_SUCCESS:
      THEN: read_balance
    ON_FAIL:
      THEN: lookup_failed

  read_balance:
    REASONING: false
    RESPOND: "Your balance is {{balance_result.balance}} dollars, due on {{balance_result.due_date}}."
    VOICE:
      SSML: |
        <speak>Your balance is <say-as interpret-as="currency">{{balance_result.balance}}</say-as>, due on <say-as interpret-as="date" format="ymd">{{balance_result.due_date}}</say-as>.</speak>
      PLAIN_TEXT: "Your balance is {{balance_result.balance}} dollars, due on {{balance_result.due_date}}."
    THEN: COMPLETE

  not_verified:
    REASONING: false
    RESPOND: "I could not verify your PIN. I will connect you to an agent."
    THEN: ESCALATE WITH REASON "Caller failed PIN verification" PRIORITY medium

  lookup_failed:
    REASONING: false
    RESPOND: "I could not read your balance right now. I will connect you to an agent."
    THEN: ESCALATE WITH REASON "Balance lookup failed" PRIORITY medium

ESCALATE:
  context_for_human:
    - account_id
  routing:
    metadata:
      account_id: "{{account_id}}"
      source: "voice_ivr_replacement"
    voice:
      call_transfer_type: sip
      transfer_method: refer
```

Variable sources:

- `caller_ani` is written by the runtime on a KoreVG call. `check_number` copies it to `caller_number`.
- `account_id` comes from the phone lookup or from the `account_number` field.
- `{{secure.pin}}` exists only inside the `SECURE_INPUT` step. No other step reads it.
- `pin_result.verified` comes from `verify_pin`.
- `balance_result.*` comes from `get_balance`.

How the flow works:

1. `check_number` accepts only an E.164 number. A missing or malformed value goes to `ask_account`.
2. `identify` finds one account. A failed lookup also goes to `ask_account`.
3. `verify` collects the PIN on the keypad with recording paused. The tool must return `verified: "true"`. A wrong PIN goes to `pin_failed`, which asks again. The third failure, a timeout, or a cancel (`*`) goes to `not_verified`. A failed or timed-out `verify_pin` call also counts as a wrong PIN.
4. `read_balance` speaks the amount as currency and the date as a date through SSML. `PLAIN_TEXT` is the fallback for other engines.
5. `not_verified` and `lookup_failed` escalate. The `routing.metadata` block sends `account_id` to the receiving agent.

### Service information

`agents/service-info.agent.abl`

```abl
AGENT: Service_Info_Agent
GOAL: "Answer office-hours questions for callers. No identity check is needed because the data is public."

PERSONA: "A brief, polite phone assistant for a utility company."

CONSTRAINTS:
  NEVER: "Share account data. Send account questions to the account line."

TOOLS:
  lookup_service_hours(location: string) -> {open_time: string, close_time: string, days: string}
    description: "Look up public office hours for a service location. Project-local tool: replace with your directory API."
    effect: read_only
    params:
      location:
        description: "City or office name the caller asks about"

GATHER:
  location:
    prompt: "Which office are you asking about?"
    type: string
    required: true

ON_ERROR:
  default:
    RESPOND: "I could not look that up. I will connect you to an agent."
    THEN: HANDOFF Live_Transfer_Agent

HANDOFF:
  - TO: Live_Transfer_Agent
    WHEN: "The caller asks for a person."
    SUMMARY: "The caller asked for a person during an office-hours question."
    EXPECT_RETURN: false
```

This agent answers a public question, so it needs no PIN. The constraint keeps account data out of it.

### Keypad menu

`agents/keypad-menu.agent.abl`

```abl
AGENT: Keypad_Menu_Agent
GOAL: "Offer a keypad menu when speech routing does not work, then route the choice"

PERSONA: "A brief, polite phone assistant for a utility company."

CONVERSATION:
  listening:
    dtmf: { digits: 1..1 }

GATHER:
  menu_choice:
    prompt: "Press 1 or say balance for your account balance. Press 2 or say hours for office hours. Press 0 or say agent for a person."
    type: enum
    options: [1, 2, 0]
    required: true

HANDOFF:
  - TO: Account_Self_Service
    WHEN: menu_choice == "1"
    SUMMARY: "The caller chose the balance option on the keypad menu."
    HISTORY: none
    EXPECT_RETURN: false

  - TO: Service_Info_Agent
    WHEN: menu_choice == "2"
    SUMMARY: "The caller chose the office-hours option on the keypad menu."
    HISTORY: none
    EXPECT_RETURN: false

  - TO: Live_Transfer_Agent
    WHEN: menu_choice == "0"
    SUMMARY: "The caller chose an agent on the keypad menu."
    HISTORY: none
    EXPECT_RETURN: false
```

`dtmf: { digits: 1..1 }` ends keypad entry after one key. The options are unquoted on purpose. See [Common mistakes](#common-mistakes).

### Live transfer

`agents/live-transfer.agent.abl`

```abl
AGENT: Live_Transfer_Agent
GOAL: "Tell the caller about the transfer, then move the call to the support queue with context"

PERSONA: "A brief, polite phone assistant for a utility company."

CONVERSATION:
  speaking:
    handoffs:
      human: silent

ESCALATE:
  routing:
    metadata:
      request: "caller_asked_for_person"
      source: "voice_ivr_replacement"
    voice:
      call_transfer_type: sip
      transfer_method: refer

FLOW:
  entry_point: announce

  steps:
    - announce

  announce:
    REASONING: false
    RESPOND: "I am transferring you to an agent now. Please stay on the line."
    THEN: ESCALATE WITH REASON "The caller asked for a person" PRIORITY medium
```

`human: silent` stops the platform from adding its own line. The flow step speaks the announcement, then escalates.

### Project Tools

Create these four tools in Project Tools. Names and parameters must match the contracts above.

```abl
lookup_account_by_phone(caller_phone: string) -> {found: boolean, account_id: string}
  description: "Find the account that matches the caller's phone number"
  type: http
  endpoint: "https://billing.example.com/api/accounts/by-phone"
  method: POST
  auth: bearer
  timeout: 5000

verify_pin(account_id: string, pin: string) -> {verified: string}
  description: "Check the account PIN"
  type: http
  endpoint: "https://billing.example.com/api/accounts/{account_id}/verify-pin"
  method: POST
  auth: bearer
  timeout: 5000

get_balance(account_id: string) -> {balance: number, due_date: string}
  description: "Read the account balance"
  type: http
  endpoint: "https://billing.example.com/api/accounts/{account_id}/balance"
  method: GET
  auth: bearer
  timeout: 5000

lookup_service_hours(location: string) -> {open_time: string, close_time: string, days: string}
  description: "Look up public office hours for a service location"
  type: http
  endpoint: "https://directory.example.com/api/offices/hours"
  method: GET
  auth: bearer
  timeout: 5000
```

Agent files hold the tool contract. Project Tools hold the endpoint. An `endpoint` line in an agent file fails to compile.

## How it works

1. The call arrives. The runtime sets `caller_ani`, the identity tier, and the dialed number.
2. The supervisor greets and classifies the first request. The handoff carries no history.
3. `Account_Self_Service` finds the account from the number and asks for a PIN. `SECURE_INPUT` pauses recording and suppresses speech recognition. The PIN goes straight to `verify_pin`.
4. A verified caller hears the balance. Everyone else reaches a person.
5. Silence after the retries hands the call to the keypad menu. A keypad choice hands off to the same agents.
6. An escalation moves the call leg to the Agent Transfer destination. Authored `routing.metadata` travels as SIP headers (`x-custom-data` plus one `x-<key>` header per key).

Design rules:

- **Voice wording.** Write short sentences for the ear. See [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses).
- **Read-back.** The example does not read back a spoken account number. Add a read-back step if callers speak it. Never read back a PIN. See [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details).
- **Style and SSML.** See [Configure speaking style, tone, and pace](/agent-platform/abl/how-to/configure-voice-speaking-style) and [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings).
- **Turn-taking.** `background` mode lets callers interrupt. A `SECURE_INPUT` prompt plays in full by default. See [Handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking).
- **Failures.** See [Define fallback behavior for voice failures](/agent-platform/abl/how-to/define-voice-fallbacks).
- **Sensitive values.** See [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields).

## Common variations

### Pin the transfer destination

Use `call_transfer` when you need the announcement, the transfer, and the failure line in one fixed order. This snippet goes in an agent with a `FLOW`. `sip:billing-queue@sbc.example.com` is a placeholder. Use your own address.

```abl
TOOLS:
  call_transfer(callTransferType: string, sipTransferId: string, message: string) -> object
    description: "Transfer the current voice call to the billing queue."
    confirm: never
    params:
      callTransferType:
        description: "The transfer transport. Use sip."
      sipTransferId:
        description: "The trusted SIP destination, set from agent configuration."
        default: "sip:billing-queue@sbc.example.com"
        default_source: config
      message:
        description: "The line the caller hears as the transfer starts."

FLOW:
  perform_transfer:
    REASONING: false
    CALL: call_transfer(callTransferType: "sip", message: "I am connecting you to the billing queue. Please stay on the line.")
    ON_SUCCESS:
      THEN: COMPLETE
    ON_FAIL:
      THEN: transfer_failed

  transfer_failed:
    REASONING: false
    RESPOND: "I could not connect your call. Please call back in a few minutes."
    THEN: COMPLETE
```

- `default_source: config` reads the address from the compiled agent and hides it from the model.
- Without `default_source: config`, the compiler warns (`UNTRUSTED_SIP_TRANSFER_DESTINATION`) and the runtime ignores the address.
- For a destination chosen at run time, use `RESOLVE_SIP_DESTINATION` with an `approved_authorities` allow-list. See the voice transfer reference.

### Use the built-in keypad tools

`ivr_digit_input` and `ivr_menu` are built-in voice tools. Declare each by signature in `TOOLS:`, with no binding. A flow calls them with `CALL`. On a non-voice channel they are refused.

| Tool | What the flow gets back | Notes |
| ---- | ----------------------- | ----- |
| `ivr_digit_input` | `success`, and on success `data.digits`, `data.digitCount`, `data.completionReason`. On failure `error.code`: `VOICE_GATHER_NO_INPUT`, `VOICE_GATHER_NO_MATCH`, `VOICE_GATHER_CANCELLED`, `VOICE_GATHER_FAILED`, or `INVALID_INPUT`. | Pipeline voice only. On realtime it sets the keypad rules and speaks no prompt. `data.digits` can be a vault token, not the raw digits, so pass it to a tool and do not branch on its text. It is not a secure channel. Never use it for a PIN or card number. |
| `ivr_menu` | The prepared menu, not the key. | The caller hears the prompt. The pressed key arrives as the next caller message. No runtime code reads `nextStep`, so branch with `ON_INPUT`. |

This snippet goes in an agent with a `FLOW`. It collects a ZIP code, and on failure offers a menu.

```abl
TOOLS:
  ivr_digit_input(prompt: string, maxDigits?: number, endingKeyPress?: string, interDigitTimeout?: number, minDigits?: number, validation?: object, noInputConfig: object, noMatchConfig: object) -> object
    description: "Collect DTMF digits from the current voice caller"
    confirm: never
    params:
      prompt:
        description: "Text spoken before collection"
      noInputConfig:
        description: "Silence timeout in seconds, retries, and message"
      noMatchConfig:
        description: "Retries and message for input that fails validation"
  ivr_menu(prompt: string, dtmfMappings: object[], noInputConfig: object, noMatchConfig: object) -> object
    description: "Present a DTMF menu to the voice caller"
    confirm: never
    params:
      prompt:
        description: "Menu text spoken to the caller"
      dtmfMappings:
        description: "List of key and nextStep objects"
      noInputConfig:
        description: "Silence timeout in seconds, retries, and message"
      noMatchConfig:
        description: "Retries and message for an unlisted key"

FLOW:
  collect_zip:
    REASONING: false
    CALL: ivr_digit_input
      WITH:
        prompt: "Enter your five digit service ZIP code, then press pound."
        maxDigits: 5
        minDigits: 5
        endingKeyPress: "#"
        noInputConfig:
          timeout: 10
          maxRetries: 2
          message: "I did not receive a ZIP code."
        noMatchConfig:
          maxRetries: 2
          message: "The ZIP code must be five digits."
      AS: zip_result
    ON_RESULT:
      - IF: zip_result.success == false
        THEN: show_menu
      - ELSE:
        THEN: done

  show_menu:
    REASONING: false
    SET: menu_keys = [{"key":"1","nextStep":"collect_zip"},{"key":"0","nextStep":"collect_zip"}]
    CALL: ivr_menu
      WITH:
        prompt: "Press 1 to try again. Press 0 for an agent."
        dtmfMappings: menu_keys
        noInputConfig:
          timeout: 8
          maxRetries: 1
          message: "No selection was received."
        noMatchConfig:
          maxRetries: 1
          message: "That selection is not available."
    THEN: menu_choice

  menu_choice:
    REASONING: false
    ON_INPUT:
      - IF: input == "1"
        THEN: collect_zip
      - ELSE:
        THEN: ESCALATE WITH REASON "The caller chose an agent from the keypad menu" PRIORITY medium

  done:
    REASONING: false
    RESPOND: "Thank you. I have your ZIP code."
    THEN: COMPLETE
```

Prefer `GATHER` with `DTMF:` for ordinary digit fields, as `ask_account` does. Use the built-ins when you must copy an existing menu prompt exactly.

### Transfer to an agent desk

Use `transfer_to_agent` when a contact-center desk takes the caller. `kore` and `support_voice` are project-local assumptions. Use a provider and queue that exist in your Agent Transfer settings.

```abl
TOOLS:
  transfer_to_agent(provider: string, queueId?: string, priority?: number, postAgentAction?: string, metadata?: object) -> object
    description: "Hand the caller to a human agent desk."
    confirm: never
    params:
      provider:
        description: "Agent desktop provider configured in the project"
      metadata:
        description: "Key-value context for the desk"

FLOW:
  hand_to_desk:
    REASONING: false
    RESPOND: "I am connecting you to a support agent. Please stay on the line."
    CALL: transfer_to_agent
      WITH:
        provider: "kore"
        queueId: "support_voice"
        priority: 5
        postAgentAction: "end"
        metadata:
          source: "voice_ivr_replacement"
      AS: desk_result
    ON_RESULT:
      - IF: desk_result.success == true
        THEN: COMPLETE
      - ELSE:
        THEN: desk_failed

  desk_failed:
    REASONING: false
    RESPOND: "I could not connect you to an agent. Please call back in a few minutes."
    THEN: COMPLETE
```

- An unknown `provider` returns `PROVIDER_NOT_FOUND`. Any failure returns `success: false`, so the flow reaches `desk_failed`.
- On voice, success means the transfer started (`status: waiting`).
- `postAgentAction` (`return` or `end`) sets what happens after the human agent disconnects.
- `metadata` is limited to 16 KB.

### Handle a shared number

A household number can match several accounts. Return `found: true` only when exactly one account matches. Otherwise the flow asks for the account number.

## Verification

Test on a real call to a test number. Open the session in **Sessions** and read the trace.

| Test | How | Expected |
| ---- | --- | -------- |
| Known number | Call from a number in your test account list. Say "my balance". | No account question. The PIN prompt plays. |
| Right PIN | Enter the PIN on the keypad. | The balance reads out. The Conversation shows `Secure keypad entry: completed`, not the digits. |
| Wrong PIN | Enter a wrong PIN three times. | "That PIN did not match." twice, then the escalation line. The call moves to the Agent Transfer target. |
| Unknown number | Call with the number withheld. | The agent asks for an account number. |
| Silence | Say nothing for every retry. | One reprompt, the exhausted message, then the keypad menu. |
| Unclear request | Say something off topic. | The keypad menu. |
| Menu choice | Press 2. | The office-hours agent answers. |
| Transfer failure | Point the target at a number that does not answer. | `voice_call_transfer_failed`, then a spoken failure line. |
| Receiving side | Take the transfer. | The receiving system shows `x-custom-data` with `account_id`. |

## Production readiness checklist

- The four Project Tools exist and return the shapes above. Replace the example URLs.
- Agent Transfer has a SIP or phone destination. Test a failed transfer.
- The project's outbound SIP header policy allows the `x-*` headers you send. A header the policy blocks is dropped and the call still transfers.
- The lookup tool returns `found: true` only for one match, and treats the caller number as E.164.
- The PIN API locks the account after repeated failures. The flow counts attempts for one call only.
- Silence handling is on. The keypad menu works with no speech at all.
- Every handoff target has a `HANDOFF` route from the agent that hands off.
- You tested on pipeline voice. `SECURE_INPUT` takes `ON_FAIL` on realtime voice.
- The receiving agent knows that `account_id` is not a verified identity.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Treating the caller number as proof of identity | Tier 1 counts as authenticated. | Ask for a PIN before account data. |
| `options: ["1", "2", "0"]` on the menu field | Quotes look correct. | Write `options: [1, 2, 0]`. The quoted form keeps the quote marks in the allowed values. |
| Reading an unset `caller_ani` and trusting it | An unresolved value can arrive as text. | Match it against an E.164 pattern, as `check_number` does. |
| `GATHER` for a PIN | It is the common input step. | Use `SECURE_INPUT`. `GATHER` sends the digits through the model, transcript, and trace. |
| `RESPOND` under a `SECURE_INPUT` route | It reads like other outcome routes. | Routes take a step name only. Put the line in that step. |
| `{{secure.pin}}` inside a longer string | Building a request body by hand. | Pass it as the whole value. |
| `RESPOND` in `on_no_input_exhausted` | The hook looks like other hooks. | Compile fails. Use `exhausted_message`. |
| `on_exhausted: transfer` at agent level | It reads as "transfer to a person". | Use the hook with `HANDOFF`, or `ESCALATE`. |
| Naming a phone number in `routing.voice` | It seems the natural place. | Set the destination in Agent Transfer, or pin a `sipTransferId`. |
| `THEN: HANDOFF` inside a flow `ON_RESULT` | It reads like a step target. | A step `THEN:` takes a step name. Use a reasoning agent with `HANDOFF` rules, as `Keypad_Menu_Agent` does. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Caller is always asked for an account number | `caller_ani` is empty or in national format. | The trace for the session value. The channel setting `inboundCallerDefaultCountry`. |
| The PIN step skips to `not_verified` at once | The call is on realtime voice, or `SECURE_INPUT_ENABLED` is off. | The channel mode. Trace `secure_input_disabled`. |
| Caller presses `#` and the next prompt is skipped | A stray finish key reached the next field. | Trace `secure_input_stray_finish_key_ignored`. |
| Silent caller never reaches the keypad menu | The hook is missing, or the call is realtime. | `NO_INPUT_TARGET_NO_HOOK`. Trace `voice_no_input_route_unsupported`. |
| Compile error `INVALID_HANDOFF_TARGET` | A handoff target has no `HANDOFF` route. | The supervisor `HANDOFF` list. |
| Caller hears "Unable to complete the transfer" | The transfer did not connect. | `voice_call_transfer_failed` and the Agent Transfer target. |
| Receiving agent gets no context | The SIP header policy blocks `x-custom-data`. | The project's outbound SIP header allow list. |
| Escalation fails with `ESCALATION_VOICE_NOT_CONFIGURED` | `routing.voice` has `transfer_method` but no `call_transfer_type`. | Set `call_transfer_type: sip` or `pstn`. |

## Related HowTos

- [Phrase handoffs in a voice conversation](/agent-platform/abl/how-to/phrase-voice-handoffs)
- [Handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking)
- [Define fallback behavior for voice failures](/agent-platform/abl/how-to/define-voice-fallbacks)
- [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses)
- [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings)
- [Configure speaking style, tone, and pace](/agent-platform/abl/how-to/configure-voice-speaking-style)
- [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details)
- [Observe and troubleshoot realtime voice behavior](/agent-platform/abl/how-to/troubleshoot-realtime-voice)
- [Design low-latency voice flows](/agent-platform/abl/how-to/design-low-latency-voice-flows)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [How to build an authenticated account-servicing agent](/agent-platform/abl/how-to/build-account-servicing-agent)
- [How to build a customer support triage agent](/agent-platform/abl/how-to/build-customer-support-triage)
