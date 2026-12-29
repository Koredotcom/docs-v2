---
title: How to read back numbers, codes, and critical details
sidebarTitle: Read back critical details
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#voice-and-realtime-conversations)</Badge>

Use this pattern when a voice agent must confirm an account number, a code, an amount, or any detail the caller cannot check on a screen.

## Concept

A read-back can fail at three points.

| Stage | Risk | What you use |
| ----- | ---- | ------------ |
| Collect | The recognizer mishears. | Typed fields, `DTMF:` keypad entry, `ASR:` word lists, patient turn detection. |
| Say | The speech engine reads `12345678` as one large number. | Spaced characters, `PLAIN_TEXT`, SSML `say-as`, read-back guidance. |
| Confirm | The caller cannot see the value. | A confirm step, tool confirmation, correction handling. |

Secrets are a fourth case. Never read them back. Collect them with `SECURE_INPUT`.

Choose how much control you need.

| Approach | Behavior | Use for |
| -------- | -------- | ------- |
| Authored read-back in a `REASONING: false` FLOW step | The platform speaks the exact text you write. | Account numbers, codes, amounts. |
| Guided read-back for a reasoning agent | The model reads the value back. You give it guidance and guards. | Low-risk details in open conversation. |

An authored read-back is deterministic. Guidance is an instruction. The model can ignore it.

These settings apply to KoreVG pipeline voice: speech-to-text, then the agent, then text-to-speech. Realtime speech-to-speech calls leave wording to the model provider. See [Realtime voice](#realtime-voice).

## Minimal working example

`Number_Readback` collects a callback number and cleans it to digits. It builds a spoken form with a space between digits, reads it back, and asks for confirmation. A "no" clears the values and asks again.

```abl
AGENT: Number_Readback

GOAL: "Collect a callback number, read it back, and confirm it."

PERSONA: "You are a concise phone assistant."

MEMORY:
  session:
    - spoken_number
      TYPE: string
      DESCRIPTION: "The callback number with a space between digits, for speech."

FLOW:
  entry_point: ask_number
  steps:
    - ask_number
    - prepare_readback
    - confirm_number
    - route_confirmation
    - reset_number
    - done

  ask_number:
    REASONING: false
    GATHER:
      - callback_number: required
        type: string
        prompt: "What number should we call you back on?"
    THEN: prepare_readback

  prepare_readback:
    REASONING: false
    SET:
      callback_number = REGEX_REPLACE(callback_number, "[^0-9]", "")
      spoken_number = TRIM(REGEX_REPLACE(callback_number, "(.)", "$1 "))
    THEN: confirm_number

  confirm_number:
    REASONING: false
    GATHER:
      - number_confirmed: required
        type: boolean
        prompt: "I heard {{spoken_number}}. Is that correct?"
    THEN: route_confirmation

  route_confirmation:
    REASONING: false
    ON_RESULT:
      - IF: number_confirmed == true
        THEN: done
      - ELSE:
        THEN: reset_number

  reset_number:
    REASONING: false
    CLEAR: [callback_number, spoken_number, number_confirmed]
    THEN: ask_number

  done:
    REASONING: false
    RESPOND: "Thank you. We will call you back on {{spoken_number}}."
    THEN: COMPLETE
```

Variable sources:

- `callback_number` and `number_confirmed` are `GATHER` fields. The caller supplies both.
- `spoken_number` is a session value. The `prepare_readback` step sets it.

Put the read-back in the `GATHER` prompt. A `RESPOND` on a `GATHER` step plays again after the caller answers.

Without `CLEAR`, a "no" would loop back to a field that already holds a value, and the step would not ask again.

This minimal example has no retry limit. To add one, see [Read back an authored value with SSML and keypad entry](#read-back-an-authored-value-with-ssml-and-keypad-entry).

## How it works

### Spaced characters

The expression `TRIM(REGEX_REPLACE(value, "(.)", "$1 "))` puts a space after every character. `12345678` becomes `1 2 3 4 5 6 7 8`. `AB12CD` becomes `A B 1 2 C D`. `REGEX_REPLACE(value, "[^0-9]", "")` first strips everything except digits.

The result is plain text. Every engine speaks it the same way, and it works without SSML.

### Values by type

| Value | The platform stores | Say it by |
| ----- | ------------------- | --------- |
| Account or reservation number (`string`) | The text as heard or typed. | Strip non-digits, then space the digits. |
| `phone` | E.164, such as `+14155550100`. | Strip non-digits, then space the digits. |
| `currency` | A number, from input such as `120` or `$120`. Words such as `120 dollars` can fail. | Add the unit in your text: `{{amount}} dollars`. |
| `date` | An ISO date, such as `2025-12-15`. | Write `{{date}}`. The platform speaks an ISO date as `15 December 2025`. Month names are English. |
| `email` | Lowercase address. | `REPLACE(REPLACE(email, "@", " at "), ".", " dot ")` |

### SSML say-as

`<say-as interpret-as="digits">` tells an SSML engine to speak each digit. Put it in the `VOICE` block of the step, and always add `PLAIN_TEXT` as the fallback. Write the whole prompt in both, including the question.

On the KoreVG pipeline, authored SSML plays only on the Microsoft speech engine in this release. Every other engine drops the markup and speaks `PLAIN_TEXT`. Write spaced characters in `PLAIN_TEXT` so the read-back is correct on every engine. See [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings).

### Delivery of the read-back

- Set `STREAMING: false` on the step. The platform waits for the whole reply, so the caller hears the value as one unit.
- Leave barge-in on. The caller must be able to interrupt with a correction. The exception is a [guarded confirmation](#block-an-early-yes).
- Use `BARGE_IN: disallow` only for text the caller must hear in full, such as a legal notice. See [Handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking).

### Block an early "yes"

A caller can say "yes" before the value finishes playing. `REQUIRE_GATHER_PROMPT_PLAYBACK: true` accepts an answer only after the whole prompt plays. Section snippet, for [the minimal example](#minimal-working-example):

```abl
FLOW:
  confirm_number:
    REASONING: false
    REQUIRE_GATHER_PROMPT_PLAYBACK: true
    VOICE:
      BARGE_IN: disallow
      STREAMING: false
    GATHER:
      - number_confirmed: required
        type: boolean
        prompt: "I heard {{spoken_number}}. Is that correct?"
    THEN: route_confirmation
```

- The step needs `REASONING: false`, `BARGE_IN: disallow`, and `STREAMING: false`. It cannot be the entry step or use `SECURE_INPUT`. Otherwise the compiler reports an error.
- It works on KoreVG voice over WebSocket: pipeline voice, and **Runtime guarded** realtime calls on OpenAI Realtime, GPT-Live, or Nova. Other channels and modes do not enforce it.
- The caller cannot interrupt the read-back.
- If the platform cannot prove the prompt played, it ends the call. Keep the prompt short. Do not use a custom (bring-your-own) TTS provider on this step.

### Collecting digits and codes

| Need | Setting |
| ---- | ------- |
| Let the caller type digits | `DTMF:` on the field, for example `{ digits: 1..8, finishOnKey: "#" }`. The caller can still speak. |
| Wait through long dictation | `TURN_DETECTION` with `eou_threshold` 0.8. Use 0.9 for spelling. |
| Recognize known words | `ASR:` with a `vocabulary` word list. |
| Default keypad grouping for every question | `CONVERSATION.listening.dtmf`. |

Rules for `DTMF:`:

- The field must be the only field in its step.
- Keep the minimum at 1. A minimum above 1 holds the pause, so a short entry waits for the finish key or the no-input timeout. The compiler warns.
- `finishOnKey: "*"` at agent level ends every keypad answer, menus included. The compiler warns.
- A keypad answer reaches the agent, memory, and transcript like any value. Use `SECURE_INPUT` for secrets.
- Each key resolves on its own: `SECURE_INPUT`, field, behavior profile, agent, project, platform default. The platform default is 2 seconds between presses, `#` as the finish key, and 1 to 12 digits.

### Confirming

- **Confirm step.** Read the value and ask a `boolean` question in one prompt. This is the most reliable pattern. A `boolean` field accepts yes, no, ok, sure, and similar answers.
- **Tool confirmation.** A tool with `confirm: always` makes the agent ask before it runs. The platform builds the question from the tool and its parameter values. Override the wording with `MESSAGES: tool_confirmation_request`. This works on pipeline voice only.
- **Corrections.** `CORRECTIONS: true` on a multi-field `GATHER` step lets the caller change one value without restarting. In English, the caller hears "Got it, I've updated the plate number." For other languages, add `gather_correction_applied` to `MESSAGES` or your locale files. Without it, the platform says nothing. The message never repeats the value.
- **Guidance.** `CONVERSATION.speaking.readback` and `CONVERSATION.interaction.confirmation` add lines to the model prompt.

### Secrets

`SECURE_INPUT` collects secrets by keypad or speech and sends them straight to one tool. The model, transcript, session state, logs, recordings, and traces never see the values. Speech recognition is off and recording is paused while the caller enters them.

Do not read a secret back. Read back only a `NOT_SECRET` field, which you save with `SAVE_AS`. A `NOT_SECRET` field with `luhn` or `date_mmYY` validation saves card data in the clear, and the compiler warns.

The delivery tool must be an HTTP tool that sends JSON with `POST` or `PUT`. Without that, the step takes `ON_FAIL`. While secure input is active, an escalation is blocked.

### Realtime voice

| Setting | Realtime speech-to-speech |
| ------- | ------------------------- |
| Authored `RESPOND` text | The provider receives the runtime reply to speak. In coordinator mode it is told to speak the reply as returned. Test the exact wording on your provider. |
| `DTMF:` and `ASR:` field settings | Not applied. The call keeps its normal settings. |
| Tool `confirmation` wording | Not used. The model provider owns approval. |
| `SECURE_INPUT` | Not supported. The step takes `ON_FAIL`, as it does in chat. |
| `REQUIRE_GATHER_PROMPT_PLAYBACK` | Enforced only on **Runtime guarded** OpenAI Realtime, GPT-Live, and Nova calls. See [Block an early "yes"](#block-an-early-yes). |
| `coordinator_policy.accessibility.confirm_critical_values`, `spell_sensitive_values` | These add a line to the coordinator prompt. They do not run a confirmation. |

Author a confirm step. Do not rely on the accessibility switches.

## Common variations

### Read back an authored value with SSML and keypad entry

`Reservation_Lookup` accepts speech or keypad, speaks the digits one by one, and looks up the reservation after a yes. It stops after three rejected numbers or failed lookups, or three unusable answers to one question.

`find_reservation` is a project-local tool. It returns whether a reservation exists and the guest name.

```abl
AGENT: Reservation_Lookup

GOAL: "Collect a reservation number by voice or keypad, read it back, and look up the reservation."

PERSONA: "You are a concise phone assistant for a hotel."

TOOLS:
  find_reservation(reservation_number: string = null) -> {found: boolean, guest_name: string}
    description: "Looks up a reservation by its eight digit number."
    confirm: never

MEMORY:
  session:
    - spoken_number
      TYPE: string
      DESCRIPTION: "The reservation number with a space between digits, for speech."
    - reject_count
      TYPE: number
      INITIAL: 0
      DESCRIPTION: "How many numbers the caller rejected or the lookup did not find."

CONVERSATION:
  listening:
    barge_in: allow

FLOW:
  entry_point: ask_number
  steps:
    - ask_number
    - prepare_readback
    - confirm_number
    - route_confirmation
    - reset_number
    - check_tries
    - lookup
    - too_many_tries

  ask_number:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: too_many_tries
    VOICE:
      TURN_DETECTION:
        enabled: true
        eou_threshold: 0.8
    GATHER:
      - reservation_number: required
        type: string
        prompt: "Please say or enter your eight digit reservation number."
        DTMF: { digits: 1..8, finishOnKey: "#" }
    THEN: prepare_readback

  prepare_readback:
    REASONING: false
    SET:
      reservation_number = REGEX_REPLACE(reservation_number, "[^0-9]", "")
      spoken_number = TRIM(REGEX_REPLACE(reservation_number, "(.)", "$1 "))
    THEN: confirm_number

  confirm_number:
    REASONING: false
    MAX_ATTEMPTS: 3
    ON_EXHAUSTED: too_many_tries
    VOICE:
      STREAMING: false
      SSML: |
        <speak>I heard <say-as interpret-as="digits">{{reservation_number}}</say-as>. Is that correct?</speak>
      PLAIN_TEXT: "I heard {{spoken_number}}. Is that correct?"
    GATHER:
      - number_confirmed: required
        type: boolean
        prompt: "I heard {{spoken_number}}. Is that correct?"
    THEN: route_confirmation

  route_confirmation:
    REASONING: false
    ON_RESULT:
      - IF: number_confirmed == true
        THEN: lookup
      - ELSE:
        THEN: reset_number

  reset_number:
    REASONING: false
    SET:
      reject_count = reject_count + 1
    CLEAR: [reservation_number, spoken_number, number_confirmed]
    THEN: check_tries

  check_tries:
    REASONING: false
    ON_RESULT:
      - IF: reject_count == 3
        THEN: too_many_tries
      - ELSE:
        THEN: ask_number

  lookup:
    REASONING: false
    CALL: find_reservation
      WITH:
        reservation_number: reservation_number
      AS: reservation
    ON_RESULT:
      - IF: reservation.found == true
        RESPOND: "I found the reservation for {{reservation.guest_name}}."
        THEN: COMPLETE
      - ELSE:
        RESPOND: "I could not find that reservation."
        THEN: reset_number

  too_many_tries:
    REASONING: false
    RESPOND: "I could not confirm the number. Please call back when you have it."
    THEN: COMPLETE
```

Variable sources: `reservation_number` and `number_confirmed` are `GATHER` fields. `spoken_number` and `reject_count` are session values. `reservation` is the tool output.

`MAX_ATTEMPTS` counts only answers the step cannot use. A successful answer resets it, so it does not limit "no" loops. `reject_count` does.

Because `1..8` allows short entries, the read-back is what catches a short number. `barge_in: allow` lets the caller interrupt the read-back with a correction.

### Read back a phone number, an email address, and an amount

`Contact_Readback` collects three typed values and speaks each in a form that is clear on the phone.

```abl
AGENT: Contact_Readback

GOAL: "Collect a phone number, an email address, and an amount, and read each one back."

PERSONA: "You are a concise phone assistant for a billing team."

MEMORY:
  session:
    - spoken_phone
      TYPE: string
      DESCRIPTION: "The phone number with a space between digits, for speech."
    - spoken_email
      TYPE: string
      DESCRIPTION: "The email address with at and dot spelled out, for speech."

FLOW:
  entry_point: collect
  steps:
    - collect
    - say_back

  collect:
    REASONING: false
    GATHER:
      FIELDS:
        - phone: required
          type: phone
          prompt: "What phone number can we reach you on?"
        - email: required
          type: email
          prompt: "What email address should we use?"
        - amount: required
          type: currency
          prompt: "How much would you like to pay?"
    THEN: say_back

  say_back:
    REASONING: false
    SET:
      spoken_phone = TRIM(REGEX_REPLACE(REGEX_REPLACE(phone, "[^0-9]", ""), "(.)", "$1 "))
      spoken_email = REPLACE(REPLACE(email, "@", " at "), ".", " dot ")
    RESPOND: "I have the phone number {{spoken_phone}}, the email {{spoken_email}}, and an amount of {{amount}} dollars."
    THEN: COMPLETE
```

Variable sources: `phone`, `email`, and `amount` are `GATHER` fields. `spoken_phone` and `spoken_email` are session values set in `say_back`.

This sample keeps it short: one step asks all open questions in one turn, and one reply reads all three values. On a live call, use one step for each value. For critical values, add a confirm step as in the first example.

### Guide a reasoning agent

For an open conversation, give the model read-back guidance, a confirmation rule for sensitive tools, and grounding guards.

`place_refill` is a project-local tool. Section snippet:

```abl
TOOLS:
  place_refill(prescription_number: string = null, pickup_date: string = null) -> {order_id: string}
    description: "Place a refill order in the pharmacy system."
    confirm: always
    consent_action: "place the refill"

EXECUTION:
  voice:
    instructions: "Speak in plain sentences. No lists. Read numbers one digit at a time. Spell codes one character at a time."
    grounding_guards:
      tool_arguments: true
      reply_figures: true

CONVERSATION:
  speaking:
    readback:
      numbers: digit_by_digit
      codes: character_by_character
      critical_details: always_confirm
  listening:
    barge_in: allow
    on_unclear_audio: ask_to_repeat_or_confirm
  interaction:
    confirmation:
      parameters: always
      actions: before_sensitive_actions
    repair:
      on_correction: confirm_and_update
      on_misheard: confirm_what_you_heard
      max_attempts: 2

MESSAGES:
  tool_confirmation_request: "Before I continue{{action_suffix}}, please check these details.{{details}} Is that correct?"
```

- `readback`, `on_unclear_audio`, `confirmation`, and `repair` values are free text. The platform turns underscores into spaces and adds a line such as "Read back numbers using digit by digit." The compiler does not check the values, so a typo has no effect.
- `EXECUTION.voice.instructions` replaces the platform voice formatting rules. Restate "plain speech, no lists" in your text.
- `tool_arguments` refuses a tool call whose arguments cannot be traced to a tool result or a session value. `reply_figures` drops a spoken figure that no tool result or session value supports. Both apply to voice channels only. See [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses).
- The confirmation question lists each parameter as a labeled line. The platform strips list markers before speech.

### Collect a card number without reading it back

`Card_Payment` collects a card number by keypad and sends it straight to a payment tool. The agent never sees the number.

`charge_card` must be an HTTP tool in your project that sends a JSON body with `POST` or `PUT` and has no query parameters. The `TOOLS` line is the signature only.

```abl
AGENT: Card_Payment

GOAL: "Take a card payment by phone without exposing the card number to the model, transcript, or logs."

PERSONA: "You are a concise phone assistant for a utility company."

TOOLS:
  charge_card(pan: string = null, consent: string = null) -> {approved: boolean, receipt: string}
    description: "Charges the card through the payment processor."
    confirm: never

FLOW:
  entry_point: collect_card
  steps:
    - collect_card
    - payment_done
    - payment_not_confirmed
    - payment_cancelled
    - payment_timed_out

  collect_card:
    REASONING: false
    SECURE_INPUT:
      MODE: [dtmf]
      FIELDS:
        - card_number:
            PROMPT: { en: "Enter your card number, then press pound. Press star to cancel." }
            COLLECT: { digits: 13..19, finishOnKey: "#" }
            VALIDATE: [ luhn ]
        - consent:
            PROMPT: { en: "Say yes or press 1 to confirm the payment." }
            COLLECT: { digits: 1..1 }
            NOT_SECRET: true
            SAVE_AS: payment_consent
            MODE: [dtmf, speech]
            SPEECH_AS: text
            VALIDATE: [ { regex: "^(1|[Yy]es|[Yy]eah)(,? please)?[.!]?$" } ]
      CANCEL: { dtmf_key: "*" }
      CALL charge_card WITH: { pan: "{{secure.card_number}}", consent: "{{payment_consent}}" }
        SUCCESS_WHEN: { approved: "true" }
      ON_SUCCESS: payment_done
      ON_FAIL: payment_not_confirmed
      ON_TIMEOUT: payment_timed_out
      ON_CANCEL: payment_cancelled

  payment_done:
    REASONING: false
    RESPOND: "Your payment is complete. Thank you."
    THEN: COMPLETE

  payment_not_confirmed:
    REASONING: false
    RESPOND: "I could not confirm your payment. Please check your account before you pay again."
    THEN: COMPLETE

  payment_cancelled:
    REASONING: false
    RESPOND: "I cancelled the payment."
    THEN: COMPLETE

  payment_timed_out:
    REASONING: false
    RESPOND: "I did not get your card details. Please call back."
    THEN: COMPLETE
```

Variable sources: `card_number` is a secret field. Only `charge_card` reads it, as `{{secure.card_number}}`. `consent` is a readable field saved as `payment_consent`.

- `SUCCESS_WHEN` checks the response body. Without it, any 2xx response counts as success, even a declined card.
- `ON_FAIL` covers a decline, a delivery error, an invalid card number, and no "yes". The charge can go through after a delivery timeout, so do not ask the caller to retry.
- `SPEECH_AS: text` keeps the spoken words. Without it, the platform reads speech as digits, and a spoken "yes" fails.
- Each outcome route takes a step name only. Put the spoken response in the step it names.
- Add `RECORD: true` to a readable field only when the call recording may hold the answer. The caller can say anything while that field is asked.
- A secret field cannot set `MODE`, `RECORD`, or `SPEECH_AS`. That is a compile error.

## Verification

1. Run each example through project validation. Fix every error. Read every warning.
2. Place a test call. Say a number with a pause in the middle. Check that the agent waits, then reads back the full number one digit at a time.
3. Answer "no". Check that the agent clears the value and asks again. In `Reservation_Lookup`, check that the third "no" ends the loop.
4. Enter digits on the keypad. Check that the read-back matches what you pressed.
5. Interrupt the read-back with a correction. Check that the agent accepts it. On a guarded step, check that an early "yes" does not confirm.
6. Compare the transcript with the audio. The transcript shows the spaced digits. The audio speaks them one by one.
7. For `SECURE_INPUT`, check that the transcript shows the outcome only, such as "Secure keypad entry: completed". The card number must appear nowhere.
8. On an engine without SSML, confirm that the call speaks `PLAIN_TEXT`.
9. For `Card_Payment`, return `approved: false` from a test tool. Check that the caller does not hear a success message.

## Production readiness checklist

- Every value that triggers an action has a confirm step or tool confirmation.
- Every confirm loop counts rejections and has an exit.
- `PLAIN_TEXT` carries the spaced form, so the read-back is correct on every engine.
- Every secret uses `SECURE_INPUT`. No secret appears in a prompt, a `RESPOND`, or a `GATHER` field.
- The `SECURE_INPUT` delivery tool is an HTTP tool with `POST` or `PUT`. `SUCCESS_WHEN` checks the business result. You tested the `ON_FAIL` and `ON_TIMEOUT` routes.
- Keypad defaults keep the minimum at 1 and avoid `*` as the finish key.
- You tested numbers with leading zeros, letters, and a mid-number pause.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Reading `{{account_number}}` as plain text | The engine reads it as one number. | Space the characters in `PLAIN_TEXT` and in the prompt text. |
| Relying on SSML alone | The reference lists several SSML engines. | On KoreVG pipeline voice only Microsoft plays it. Always add `PLAIN_TEXT`. |
| Re-entering a confirm loop without `CLEAR` | A gathered field already has a value. | Clear the value and the confirm field before the re-ask. |
| Using `MAX_ATTEMPTS` to limit "no" answers | A "no" is a successful answer, so the count resets. | Count rejections in a session value. |
| Collecting a spoken "yes" in `SECURE_INPUT` without `SPEECH_AS: text` | Speech is read as digits by default. | Add `SPEECH_AS: text` to the `NOT_SECRET` field. |
| Reading `{{amount}}` with no unit | `currency` drops the symbol. | Add "dollars" or your currency in the text. |
| Setting `digits: 8..8` on a keypad field | The range looks exact. | The compiler warns that a short entry waits. Use `1..8` and read back. |
| Using `DTMF:` for a PIN | `DTMF:` looks like keypad capture. | A `DTMF:` value reaches the model and transcript. Use `SECURE_INPUT`. |
| Putting the read-back in `RESPOND` on a `GATHER` step | It plays again after the answer. | Put it in the `GATHER` prompt. |
| Charging without `SUCCESS_WHEN` | A 2xx response counts as success. | Check the result field. |
| Putting a response under `ON_SUCCESS` of `SECURE_INPUT` | Other blocks accept it. | Route to a step and put the `RESPOND` there. |
| Expecting `readback` to change an authored `RESPOND` | The key name suggests it. | `readback` guides model-written replies only. |
| Trusting a typo in `readback` or `confirmation` values | The values are free text. | The compiler cannot check them. Test the prompt line in the trace. |
| Using `coordinator_policy.accessibility` to confirm values | The names suggest a confirmation. | They add a prompt line only. Author a confirm step. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent says "twelve million..." | The digits are not spaced. | The `SET` expression and `PLAIN_TEXT`. |
| SSML tags are read aloud or ignored | The engine does not play SSML. | The channel's speech engine. Use `PLAIN_TEXT`. |
| The caller hears the value again after answering | The read-back is in `RESPOND` on a `GATHER` step. | Move it to the `GATHER` prompt. |
| A declined card sounds like success | The delivery has no `SUCCESS_WHEN`. | The result field and `SUCCESS_WHEN`. |
| A currency field rejects "120 dollars" | The value has words. | The recognizer output. Ask for the number only. |
| A "no" loop never ends | `MAX_ATTEMPTS` does not count rejections. | A rejection counter. |
| A guarded confirmation ends the call | The platform could not prove the prompt played. | Prompt length, TTS provider, and the WebSocket connection. |
| The agent skips the confirm question | The confirm field already has a value. | A `CLEAR` step before the loop. |
| The caller says "yes" and the loop repeats | The `boolean` field did not store `true`. | The field type and the `ON_RESULT` condition. |
| Short keypad entries hang | The minimum digits is above 1. | `GATHER_DTMF_MIN_DIGITS_HOLDS_PAUSE` and the no-input timeout. |
| Every keypad answer ends early | `finishOnKey` is `*` at agent level. | `LISTENING_FINISH_KEY_STAR`. |
| `SECURE_INPUT` goes to `ON_FAIL` at once | The delivery tool has no HTTP binding, or sends query parameters. | The tool definition in your project. |
| An escalation does nothing during card entry | Secure input blocks escalation. | Route to escalation after the secure step. |
| The date is read as numbers | The platform converts only a plain ISO date. It skips a date that touches letters, digits, or some punctuation, or that carries a time. | Write `{{date}}` as its own word. |

---

{{related}}

- [Handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking)
- [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings)
- [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses)
- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Confirm inferred values before using them](/agent-platform/abl/how-to/confirm-inferred-values)
- [Define fallback behavior for voice failures](/agent-platform/abl/how-to/define-voice-fallbacks)
