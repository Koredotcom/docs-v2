---
title: How to define fallback behavior for voice failures
sidebarTitle: Define voice fallbacks
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#voice-and-realtime-conversations)</Badge>

Use this pattern when a voice call can fail and the caller must still hear a clear line and reach a next step: another try, a person, or a clean hang-up. Decide the fallback for each failure before you go live. A caller cannot see an error message. Silence is the failure they notice.

## Concept

Every failure on a call needs two answers: what the caller hears, and what happens next.

| Next step | Use when |
| --------- | -------- |
| Retry without speaking | The failure is brief and the action is safe to repeat, such as a read-only tool timeout. |
| Speak and continue | The caller can try again, such as a low-confidence answer. |
| Hand to another agent or a person | The agent cannot finish. Use `HANDOFF`, `ESCALATE`, or a transfer. |
| Speak and end the call | Nothing more can be done. Use `COMPLETE` or a hang-up. |

| Failure | Platform default | You set it with |
| ------- | ---------------- | --------------- |
| Caller is silent, or speech is unclear | Silence handling is off until you turn it on. | `on_no_input`, step `ON_NO_INPUT`, project **Voice No-Input Defaults** |
| Model call fails | A built-in line, such as "An error occurred. Please try again." | `ON_ERROR` `llm_error`, `MESSAGES`, project **Backup models and channel recovery** |
| Realtime voice provider fails | No backup until you add one. | A **Realtime voice** backup model |
| Tool call fails or times out | In a `FLOW` step: one retry, then a built-in line. | `ON_ERROR` `tool_error`, step `ON_ERROR`, `ON_FAIL` |
| Caller puts the call on hold | The agent stays silent. The call ends at the limit. | Project **Caller hold**, `on_caller_hold_limit` hook |
| Transfer does not connect | The caller hears a failure line and returns to the agent. | The agent's next step after a failed transfer |
| Speech output fails | The platform retries a silent line, then traces the failure. | Backup speech credential (admin), `MESSAGES` |
| A setting needs a feature the channel lacks | The setting is skipped or downgraded. A trace records it. | Check the table in [Settings the channel cannot honor](#settings-the-channel-cannot-honor) |

Pipeline voice (KoreVG: STT, agent, TTS) supports all of these. Realtime (speech-to-speech) supports fewer, but only realtime has [provider backups](#realtime-voice-backup). Each section says where a setting stops.

## Minimal working example

A card-status agent covers three failures: a silent caller, a tool that fails, and a caller on hold too long. Each ends with a person. A second agent performs the transfer. The example is for pipeline voice.

`agents/card-status-voice.agent.abl`

```yaml
AGENT: Card_Status_Voice

GOAL: "Tell a caller the status of a card, and pass the call to a person when something fails."

PERSONA: "Calm phone agent. Short, direct answers."

CONVERSATION:
  listening:
    on_no_input:
      enabled: true
      mode: static
      timeout_ms: 6000
      max_retries: 2
      on_exhausted: hook
      messages:
        - text: "Are you still there?"
      exhausted_message: "I still cannot hear you. I will pass your call to a colleague."

TOOLS:
  get_card_status(last_four: string) -> {status: string}
    description: "Read the status of a card by its last four digits"
    parameters:
      last_four:
        description: "Last four digits of the card"
    hints:
      side_effects: false

HANDOFF:
  - TO: Transfer_Desk
    RETURN: false

HOOKS:
  on_no_input_exhausted:
    HANDOFF: Transfer_Desk
  on_caller_hold_limit:
    HANDOFF: Transfer_Desk

ON_ERROR:
  llm_error:
    RESPOND: "I am having trouble right now. I will connect you with a colleague."
    THEN: HANDOFF Transfer_Desk
  default:
    RESPOND: "Something went wrong. I will connect you with a colleague."
    THEN: HANDOFF Transfer_Desk

FLOW:
  entry_point: ask_card

  steps:
    - ask_card
    - look_up
    - done

  ask_card:
    REASONING: false
    GATHER:
      - last_four: required
        type: string
        prompt: "What are the last four digits of the card?"
    THEN: look_up

  look_up:
    REASONING: false
    CALL: get_card_status
      WITH:
        last_four: last_four
      AS: card
    ON_SUCCESS:
      RESPOND: "Your card ending {{last_four}} is {{card.status}}."
      THEN: done
    ON_ERROR:
      - TYPE: tool_error
        SUBTYPE: tool_timeout
        RESPOND: "The card system is not answering. I will connect you with a colleague."
        RETRY: 1
        THEN: HANDOFF Transfer_Desk
      - TYPE: tool_error
        RESPOND: "I cannot reach the card system. I will connect you with a colleague."
        THEN: HANDOFF Transfer_Desk

  done:
    REASONING: false
    RESPOND: "Thank you for calling. Goodbye."
    THEN: COMPLETE
```

`agents/transfer-desk.agent.abl`

```yaml
AGENT: Transfer_Desk

GOAL: "Move the caller to a person."

PERSONA: "Calm phone agent. One short sentence, then transfer."

ESCALATE:
  routing:
    voice:
      transfer_method: refer
      call_transfer_type: sip

FLOW:
  entry_point: connect

  steps:
    - connect

  connect:
    REASONING: false
    RESPOND: "I am connecting you with a colleague now."
    THEN: ESCALATE
```

Companion resources and variable sources:

- `get_card_status` is a project tool. Define it in **Tools** and bind it to your card API.
- `last_four` is a `GATHER` field. `card` holds the tool result.
- For the hold hook, set **Caller hold > When the limit is reached** to **Run the agent's on_caller_hold_limit hook**. New projects default to **End the call**.
- The transfer target is project-owned. Set a SIP or phone number target in the project **Agent Transfer** settings. ABL cannot name a phone number.
- `Transfer_Desk` is a stand-in in the same project. Replace it with your own routing.

What happens, in order:

| Failure | What the caller hears | Next |
| ------- | --------------------- | ---- |
| Silence | "Are you still there?" up to 2 times, then the exhausted message. | The `on_no_input_exhausted` hook hands off to `Transfer_Desk`. |
| Tool timeout | Nothing during the retry. Then the handler line. | One retry first, then the handoff. |
| Other tool error | The second handler line. | Handoff. |
| Hold limit reached | Nothing. The caller is on hold. | The `on_caller_hold_limit` hook hands off. |

A tool handler runs its retries first. Its `RESPOND` plays only after the retries fail. Write the line for the failed state, not for a retry.

The `llm_error` handler covers model reply calls. This scripted agent makes none, so do not expect it to run when a model fails while the agent collects a field.

## How it works

### Silence and unclear speech

No-input handling is off until you enable it. Set it at the narrowest level that fits. A narrower level overrides a wider one, key by key.

| Level | Where |
| ----- | ----- |
| Step | `VOICE: ON_NO_INPUT:` in a `FLOW` step |
| Agent | `CONVERSATION.listening.on_no_input` |
| Project | **Settings > Runtime Config > Voice No-Input Defaults** |

A recognition that scores below `sttMinConfidence` is discarded. The platform treats it as silence and counts it toward `max_retries`. A run of unclear answers reaches the exhausted action. Set `sttMinConfidence` (0 to 1) on the voice channel or in the project's Runtime Config. Zero at channel level turns the check off.

`on_exhausted` decides what happens after the last reprompt.

| Value | Result |
| ----- | ------ |
| `hangup` | The call ends after the `exhausted_message`. Set one. Without it the pipeline ends the call with no final line. |
| `custom` | Plays the exhausted message and ends the call. With no message set, it plays the built-in line: "I still did not hear anything, so I'll end the call now." |
| `ESCALATE` | Starts a full escalation through the agent's `ESCALATE` routing. Needs a `FLOW` and an `ESCALATE` block. |
| A step name or `COMPLETE` | Goes to that step, or ends the flow. Needs a `FLOW`. A step that routes to itself warns `NO_INPUT_TARGET_SELF`. |
| `hook` | Runs the `on_no_input_exhausted` hook. The hook can hold `CALL`, `SET`, `HANDOFF`, and `CRITICAL`. It cannot `RESPOND`. Put the words in `exhausted_message`. |
| `transfer` | Valid only as a project default with a configured Agent Transfer target. At agent level it warns `NO_INPUT_TRANSFER_UNRESOLVED` and the call ends after the final message. |

Project default **When Retries Run Out** offers **End the call**, **Transfer to a person**, and **Hand off to an agent**. A project handoff needs a `HANDOFF` route from the current agent to the target.

`ESCALATE`, step targets, hooks, and project handoff or transfer run on KoreVG pipeline voice. On realtime voice and Twilio, they act as `custom`: the call ends, and the trace records `voice_no_input_route_unsupported`. Dynamic reprompts are for pipeline voice. Realtime uses static prompts. Gemini realtime turns no-input prompts off when the mode is dynamic.

A step can override the agent policy for one question. In this example the agent hangs up on a silent caller. The account-number step is more important, so it waits longer, retries once, and escalates to a person.

`agents/account-number-voice.agent.abl`

```yaml
AGENT: Account_Number_Voice

GOAL: "Collect an account number by voice and pass a silent caller to a person."

PERSONA: "Calm phone agent. Short, direct answers."

CONVERSATION:
  listening:
    on_no_input:
      enabled: true
      mode: static
      timeout_ms: 6000
      max_retries: 2
      on_exhausted: hangup
      messages:
        - text: "Are you still there?"
      exhausted_message: "I still cannot hear you. Goodbye."

MESSAGES:
  error_default: "Sorry, I had a problem. Please say that again."
  error_llm_timeout: "Sorry, that took too long. Please say that again."

ESCALATE:
  routing:
    voice:
      transfer_method: refer
      call_transfer_type: sip

FLOW:
  entry_point: ask_account

  steps:
    - ask_account
    - done

  ask_account:
    REASONING: false
    VOICE:
      ON_NO_INPUT:
        timeout_ms: 10000
        max_retries: 1
        on_exhausted: ESCALATE
        exhausted_message: "I will connect you with a colleague."
    GATHER:
      - account_number: required
        type: string
        prompt: "What is your account number?"
    THEN: done

  done:
    REASONING: false
    RESPOND: "Thank you. I noted account {{account_number}}. Goodbye."
    THEN: COMPLETE
```

- `exhausted_message` on the step replaces the agent's for this step only. Other keys the step leaves out come from the agent.
- `MESSAGES` replaces the built-in error lines for this agent. The `ESCALATE` block needs a project **Agent Transfer** target for the voice transfer.
- `account_number` is a `GATHER` field. The `done` step reads it in its reply.

For tuning timeouts and reprompts, see [How to handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking).

### Errors in the agent

`ON_ERROR` maps an error type to a line and a next step. Types are `llm_error`, `tool_error`, `routing_error`, `validation_error`, `timeout_error`, `unknown_error`, and `default`. Narrow `tool_error` with `SUBTYPE` or `SUBTYPES`, such as `tool_timeout`, `rate_limit`, `auth_failure`, and `network_error`. A handler named `tool_timeout` is not a type. Compile warns `ON_ERROR_HANDLER_TYPE_DRIFT`.

| `THEN` | Voice result |
| ------ | ------------ |
| `CONTINUE` | Speaks the line and goes on. |
| `RETRY_STEP` | Speaks the line. The caller's next turn runs the step again. |
| `HANDOFF <agent>` | Speaks the line and hands off. The agent needs a `HANDOFF` route to it. |
| `ESCALATE` | After a failed tool call in a `FLOW` `CALL` step, a `FLOW` field that fails validation too often, or a tool or model error in a reasoning agent, escalates through the agent's `ESCALATE` routing. On voice, the routing needs `voice.call_transfer_type`. Without an `ESCALATE` block, nobody receives the call. See [which ESCALATE constructs reach a person](/agent-platform/abl/how-to/escalate-to-human#which-escalate-constructs-reach-a-person). |
| `COMPLETE` | Speaks the line and ends the call. |

Without your own handler, a tool failure in a `FLOW` `CALL` uses a built-in default. It retries once after 1,000 ms and then continues with the `error_default` line, "An error occurred. Please try again." That wording suits text, not a phone call. Replace it for voice in `MESSAGES` or with an `ON_ERROR` `default` handler.

| `MESSAGES` key | Used for |
| -------------- | -------- |
| `error_default` | Any error with no matching handler. |
| `error_llm_timeout` | A model timeout. Default: "I apologize for the delay. Could you please repeat your request?" |
| `error_llm_content_filter`, `error_llm_rate_limited`, `error_llm_context_exceeded`, `error_llm_api_error` | Other model failures. |

Retries only run when a repeat is safe. A tool failure whose effect is unknown, a tool that blocks repeats, or a Code Tool with a code error is not retried. The trace records `tool_call_retry_skipped`.

To protect an apology from interruption, nest `VOICE` under `RESPOND` in an agent-level handler such as `llm_error:`. The `VOICE` block is ignored, with no warning, in these places:

- Level with `RESPOND`.
- In a list-form (`- TYPE:`) handler.
- In a step handler.

```yaml
AGENT: Error_Voice_Delivery

GOAL: "Answer short questions about store hours."

PERSONA: "Calm phone agent. Short, direct answers."

ON_ERROR:
  llm_error:
    RESPOND: "I am having trouble right now. Please say that again."
      VOICE:
        BARGE_IN: disallow
    RETRY: 1
    THEN: CONTINUE
  tool_error:
    RESPOND: "I cannot reach that system. Please try again in a moment."
    SUBTYPES: [rate_limit, network_error]
    THEN: CONTINUE
```

`fallback_model` in `EXECUTION` is tried only when the project recovery policy below is on for voice. It runs after the configured backup models and counts toward **Backup attempts**. With the default of 1, it does not run if a configured backup runs.

### Project recovery policy

**Settings > Runtime Config > Backup models and channel recovery** is off until you turn on a channel. Turn on **Voice, including Kore Voice Gateway**, and keep **Status** at **Published**. **Draft** does not change live calls.

| Setting | Effect on a voice call |
| ------- | ---------------------- |
| **Backup models** | When the main model fails before the reply starts, the platform tries your backups in order. You choose what each one is used for, such as **Replies** or **Choosing tools**. |
| **Backup attempts** | 0 to 4 backups for one failed call. Default 1. |
| **Race a second request when the reply is slow** | Off by default. Sends the request to a second provider of the same model. See [How to design low-latency voice flows](/agent-platform/abl/how-to/design-low-latency-voice-flows). |
| **Recovery messages (advanced)** | Replaces the built-in recovery lines, such as `recovery.model_unavailable` and `recovery.tool_unavailable`. A line can carry `ssml`. |

A content safety refusal never goes to a backup.

When a turn still ends in an error, the platform speaks a recovery line in place of the error text and keeps the call open for the caller's next turn. It does not end the call or move it to a person. Use `ON_ERROR` with `THEN: HANDOFF` or `THEN: ESCALATE` for that. Built-in lines are in US English. Add your languages to the messages. A line must not contain an internal error code.

#### Realtime voice backup

On KoreVG realtime calls, a text model backup cannot replace the speech provider. Add a backup model and set its use to **Realtime voice**. It can use OpenAI, Azure OpenAI, Gemini Live, or Amazon Nova Sonic.

| Event | What the caller hears |
| ----- | --------------------- |
| The provider fails or stops responding, and a backup is ready | "The connection paused briefly, but I'm still here." Then the backup continues the call. |
| The provider fails, and no backup can take over | "I'm sorry, I can't complete this right now." Then the call ends. |

- A realtime backup has no other use, and it must differ from the channel's own model.
- A Nova Sonic backup needs a Nova Sonic voice service.
- If the main realtime provider cannot start, the call starts on the backup.
- An OpenAI or Azure OpenAI backup needs a usable voice: its own, its model's, or the channel's on the same provider. Without one, the call skips it.
- To change either line, edit `voice.recovery.voice_reconnect` or `recovery.call_ending`.

### Caller hold

When the phone network signals a hold, the agent stays silent and stops listening. Set the limits in **Settings > Runtime Config > Caller hold**.

| Setting | Values |
| ------- | ------ |
| **Maximum time on hold** | 0:30 to 60:00. Default 10:00. |
| **Maximum total hold time per call** | 1:00 to 240:00. Default 30:00. |
| **When the limit is reached** | **End the call**, **Transfer to the configured human target**, or **Run the agent's on_caller_hold_limit hook**. |

The hook cannot `RESPOND`. The caller is on hold and cannot hear it. A hook with no `HANDOFF` ends the call. **Transfer** needs a SIP or phone number target in **Agent Transfer**. New projects start with caller hold on. Older projects start with it off. Caller hold applies to holds the gateway signals on KoreVG calls. When the gateway does not support it, the trace records `voice_caller_hold_unsupported` and the call behaves as before.

### Transfer failure

When a transfer does not connect, the platform keeps the call with the agent and returns to listening. The caller hears a line the model writes about the failure. If no line is ready within 4,000 ms, or the failure is a rejected release hang-up, the fixed line plays: "Unable to complete the transfer. Please try again." The far end's reason is never spoken. Traces: `voice_call_transfer_failed` and `voice_call_transfer_outcome`.

Plan for the retry. Give the agent a way to offer another path, such as a callback, a different queue, or a clean goodbye. See [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human).

### Speech output failures

| Failure | What the platform does |
| ------- | ---------------------- |
| A line plays with no audio | Reports the cause in a `voice_tts` event, then speaks it again once with the TTS cache bypassed. At most two such retries per call. If the retry is also silent, the failure stands. |
| Streaming speech does not open | The next reply uses non-streaming delivery. The trace records `voice_tts_stream_unavailable`. |
| A speech credential fails | The gateway switches to the **Backup** credential, if an admin set one. A backup works within the same provider only. |

A silent line does not trigger the no-input timer until the retry plays.

### Ending the call

On a KoreVG call every `COMPLETE` ends the call after its message plays, even without `TERMINAL`. The message plays once. Caller speech while it plays is ignored. Use `COMPLETE` for the last line of a fallback path. See [How to end a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete).

To signal your gateway or contact center on the closing hang-up, add SIP headers to a `COMPLETE` condition:

```yaml
AGENT: Closing_Voice

GOAL: "Close the call and signal the gateway."

PERSONA: "Calm phone agent."

GATHER:
  issue_resolved:
    prompt: "Did that solve your problem?"
    type: boolean
    required: true

COMPLETE:
  - WHEN: issue_resolved == true
    RESPOND: "Thanks for calling. Goodbye."
    VOICE:
      sip_headers:
        X-RouteType: hangup
```

Header names must be valid SIP tokens of at most 64 characters. You cannot override the platform's own headers. `sip_headers` anywhere else warns `VOICE_SIP_HEADERS_ILLEGAL_PLACEMENT`.

### Settings the channel cannot honor

| Setting | Where it stops | What happens | Trace or compile signal |
| ------- | -------------- | ------------ | ----------------------- |
| `on_no_input` `ESCALATE`, `hook`, step target, or project handoff or transfer | Realtime voice, Twilio | Acts as `custom`: plays the exhausted message and ends the call. | `voice_no_input_route_unsupported` |
| Dynamic no-input | Realtime voice | Static prompts only. On Gemini realtime, prompts turn off. | `status_update` with `source: dynamic_unsupported` |
| Invalid no-input values, such as `max_retries` above 20 | Any | No-input handling turns off for that session. | `voice_no_input_config_dropped` (pipeline) |
| Back-channel or barge-in continuation | `turn_taking` mode | Stays inactive. | Compile warning `CONVERSATION_BACKGROUND_ONLY_WITH_TURN_TAKING`; `voice_config_resolved` |
| Field `ASR:` setting the runtime cannot apply | Pipeline voice | The call's normal recognition settings apply. | `voice_field_asr_swap` |
| Transfer, transfer CSAT, or survey on an unsupported transport | Some voice channels | The request is dropped. | `voice_feature_diagnostic` with `VOICE_FEATURE_UNSUPPORTED` or `VOICE_FEATURE_PARTIAL` |
| Caller hold | A gateway without the capability | Behaves as before. | `voice_caller_hold_unsupported` |
| Streaming speech | A provider or voice that cannot stream | Plays after full generation. | `voice_tts_stream_unavailable` |
| Failed tool call on Nova Sonic | Realtime, off by default | With **Failed tool call fallback** on, the platform waits 2 seconds, says something went wrong, and ends the call. | Channel setting |

## Verification

Test each failure on a real call in a test project. Use **Open voice preview**, or call the number. Then open the session in **Sessions** and read the trace.

| Test | How | Expected |
| ---- | --- | -------- |
| Silence | Stay silent through every retry. | The reprompts play in order. Then the exhausted message and your next step. Trace `voice_no_input_exhausted`, and `voice_no_input_route_*` for a route. |
| Unclear speech | Mumble a short answer. | `voice_stt_below_confidence` with `confidence` below `threshold`. The reprompt counter advances. |
| Tool failure | Point the tool at a test endpoint that times out, then one that returns an error. | `tool_call_retry` for each retry, then `error_handler_response` with your line. |
| Model failure | On a reasoning agent, use a test project where the main model key is invalid. | The `llm_error` line. With a backup model on, the backup answers instead. Trace `llm_model_failover_decision`. |
| Realtime provider failure | Use a test channel with an invalid provider credential and a valid backup. | The call runs on the backup. Trace `llm_model_failover_decision`. |
| Hold | Put the call on hold past the limit. | `voice_caller_hold_started`, then `voice_caller_hold_limit_reached`, and your hook or the configured action. |
| Transfer failure | Use a test target that does not answer. | `voice_call_transfer_failed`, then a spoken failure line and a listening agent. |
| Speech failure | Use a test voice credential that fails. | `voice_tts` with `deliveryStatus: failed` and a `failureReason`. |

Check the last agent line. The Conversation records the final line before a hang-up. A row marked playback unconfirmed means the gateway did not confirm that the line finished.

## Production readiness checklist

- Every failure in the first table has a spoken line and a next step. Replace "An error occurred. Please try again." for voice.
- Silence handling is on. Every `hangup` has an `exhausted_message`.
- The transfer target exists in **Agent Transfer**. Test a failed transfer.
- Every handoff target has a `HANDOFF` route from the agent that hands off.
- Retries are used only for read-only tools. Side-effect tools do not retry blindly.
- Caller hold is on, with limits and a limit action you tested.
- Realtime channels use static no-input prompts, and the realtime settings you rely on are supported by your provider.
- **Voice** is on in **Backup models and channel recovery**, with a backup on a different provider. Realtime calls need their own **Realtime voice** backup.
- Trace review covers `voice_no_input_exhausted`, `voice_call_transfer_failed`, `voice_tts`, and `voice_feature_diagnostic` from a test run.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Expecting silence handling to run by default | Many settings default on. | Enable `on_no_input` for the agent, step, or project. |
| `on_exhausted: hangup` with no `exhausted_message` | The caller hears the call end with no reason. | Write the final line. |
| `RESPOND` inside `on_no_input_exhausted` or `on_caller_hold_limit` | The hook looks like other hooks. | Compile fails with `NO_INPUT_HOOK_RESPOND_UNSUPPORTED` or `CALLER_HOLD_HOOK_RESPOND_UNSUPPORTED`. Use `exhausted_message`. For a hold, say nothing. |
| `on_exhausted: transfer` in ABL | It reads as "transfer to a person". | Use `ESCALATE`, a hook with `HANDOFF`, or the project default. |
| `ON_ERROR` `tool_timeout` as a type | Older examples use it. | Use `tool_error` with `SUBTYPE: tool_timeout`. |
| `THEN: ESCALATE` in `ON_ERROR` with no `ESCALATE` block | The handler compiles. | Add the block. Compile warns `ESCALATE_WITHOUT_ESCALATION_ROUTE`. |
| Writing a retry line in `RESPOND` | The line plays after the retries fail. | Write a line for the failed state. |
| `VOICE` level with `RESPOND` in `ON_ERROR` | It compiles with no warning. | Nest `VOICE` under `RESPOND`. |
| Declaring `on_caller_hold_limit` only | The limit action defaults to **End the call**. | Select the hook action in **Caller hold**. |
| Relying on `fallback_model` alone | The key compiles. | Turn on **Voice** in **Backup models and channel recovery**. |
| Retrying a tool that writes | A retry feels safe. | Retry read-only tools. Confirm writes with a person or a status check. |
| `THEN: HANDOFF` to an agent with no `HANDOFF` route | The target exists in the project. | Add the `HANDOFF` entry. Compile reports `INVALID_HANDOFF_TARGET`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Call ends with no spoken reason | `hangup` with no `exhausted_message`, or a platform hang-up. | `voice_no_input_exhausted` action and the Conversation's last line. |
| Reprompts never play | No-input handling is off, or the config was dropped. | Enable it. Look for `voice_no_input_config_dropped`. |
| Silent caller never reaches a person | `on_exhausted: transfer` at agent level, or a hook on a realtime channel. | Compile warning `NO_INPUT_TRANSFER_UNRESOLVED`. Trace `voice_no_input_route_unsupported`. |
| Caller hears "An error occurred. Please try again." | No `ON_ERROR` handler matched. | Add a `default` handler or set `MESSAGES` `error_default`. |
| Caller hears "Unable to complete the transfer. Please try again." | The transfer did not connect and no model line was ready. | `voice_call_transfer_failed`, the transfer target, and the transfer method. |
| Transfer fails with a missing target | No `sipTransferId` default and no project target. | **Agent Transfer** settings. |
| Hold limit does nothing, or the hook never runs | Caller hold is off, the limit action is not the hook, or the gateway lacks support. | **Caller hold** setting. `voice_caller_hold_unsupported`. |
| Greeting is silent | The speech provider returned no audio. | `voice_tts` with `failureReason`. Check the voice credential, voice, and language format. |
| A transfer or survey request is ignored | The channel transport does not support it. | `voice_feature_diagnostic`. |
| Recovery line plays but the call never moves on | The policy keeps the call open by design. | Add `ON_ERROR` with `THEN: ESCALATE`, or `THEN: HANDOFF` to an agent that escalates. |

---

{{related}}

- [How to handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking)
- [How to phrase handoffs in a voice conversation](/agent-platform/abl/how-to/phrase-voice-handoffs)
- [How to design low-latency voice flows](/agent-platform/abl/how-to/design-low-latency-voice-flows)
- [How to observe and troubleshoot realtime voice behavior](/agent-platform/abl/how-to/troubleshoot-realtime-voice)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [How to end a conversation with COMPLETE](/agent-platform/abl/how-to/end-conversation-with-complete)
- [How to configure model, timeout, and execution settings for an agent](/agent-platform/abl/how-to/configure-agent-execution-settings)
