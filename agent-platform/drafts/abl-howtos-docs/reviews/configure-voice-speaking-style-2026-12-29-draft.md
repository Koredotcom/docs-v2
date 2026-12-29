---
title: How to configure speaking style, tone, and pace
sidebarTitle: Configure speaking style
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#voice-and-realtime-conversations)</Badge>

Use this pattern to set how your agent sounds on a voice call: its tone, pace, reply length, and language. The settings you choose depend on your voice mode.

## Concept

Speaking style has two parts. The wording is what the model says. The delivery is how the audio sounds.

| Part | Set with | Works in |
| ---- | -------- | -------- |
| Wording | `CONVERSATION.speaking`, `EXECUTION.voice.instructions`, profile `VOICE` `instructions`. | Pipeline and realtime voice. All three add lines to the model prompt. |
| Audio speed and voice | `speed`, `provider`, `voice_id` in a `VOICE:` block or in `EXECUTION.voice`. | Pipeline voice. See [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings). |
| Realtime delivery | `EXECUTION.voice.coordinator_policy`. | Realtime voice with Runtime owned orchestration. |

Two facts prevent most surprises:

- `pace: slow` in `CONVERSATION.speaking` is a prompt line. It asks the model to write for a slow pace. It does not slow the audio on pipeline voice. Use `speed` for that.
- Most `speaking` values are free text. The compiler does not check `tone: warm`. A typo such as `wram` compiles and is sent to the model as written. The compiler checks `language_policy`, number and true/false keys, and `delivery`.

### What the model is told

Each `speaking` key adds one sentence to a Conversation Behavior section of the prompt. The model reads it on every turn.

| Key | Sentence added |
| --- | -------------- |
| `style` | Adopt a *value* speaking style. |
| `tone` | Use a *value* tone. |
| `emotion` | Keep an emotional register that feels *value*. |
| `pace` | Maintain a *value* pace. |
| `max_sentences` | Keep most replies to *N* sentences or fewer. |
| `one_thing_at_a_time: true` | Ask for or present one thing at a time. |
| `tool_lead_in` | Use *value* tool lead-ins. |
| `tool_results.style` | Present tool results with *value*. |
| `tool_results.max_points` | Limit tool-result summaries to *N* key points. |
| `language_policy` | See [Control the reply language](#control-the-reply-language). |

In `pace`, `tool_lead_in`, and `tool_results.style`, an underscore becomes a space. `summary_first` becomes "summary first". `style`, `tone`, and `emotion` are sent as written. A value can also be a short phrase. `style: "warm, concise, reassuring"` gives "Adopt a warm, concise, reassuring speaking style."

Other `speaking` keys have their own HowTos: `readback` in [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details), and `handoffs` in [Phrase handoffs in a voice conversation](/agent-platform/abl/how-to/phrase-voice-handoffs).

These lines shape generated replies. A fixed `RESPOND` in a `REASONING: false` step is spoken as written. The lines also apply on text channels. Use a behavior profile to limit them to voice.

### Which setting applies to which voice mode

| Setting | Pipeline voice | Realtime: Legacy or Runtime guarded | Realtime: Runtime owned |
| ------- | -------------- | ----------------------------------- | ----------------------- |
| `CONVERSATION.speaking` | Shapes the agent's model replies. | In the provider prompt. | Shapes the text that the platform's agent turn produces. |
| `EXECUTION.voice.instructions` | Shapes the agent's model replies. | In the provider prompt. | Shapes the text that the platform's agent turn produces. |
| `EXECUTION.voice.coordinator_policy` | Not used for tone, pace, or length. `language` can set the default language. | Not added to the provider prompt. `language` can set the default language. | Added to the provider prompt as delivery lines. |
| `speed`, `provider`, `voice_id` | Applied. | Not applied. | Not applied. |

Realtime orchestration is a channel setting. It is called Realtime orchestration in Studio. Its values are Legacy, Runtime guarded, and Runtime owned.

## Minimal working example

A claims agent speaks warmly, slowly, and briefly.

`agents/claims-status-voice.agent.abl`

```yaml
AGENT: Claims_Status_Voice

GOAL: "Tell callers the status of their insurance claim."

PERSONA: "You are a calm claims assistant."

CONVERSATION:
  speaking:
    tone: warm
    pace: slow
    max_sentences: 2
    one_thing_at_a_time: true

TOOLS:
  get_claim_status(claim_number: string) -> {status: string, next_step: string}
    description: "Look up a claim by its number. Project-local tool: replace with your claims API."
    confirm: never
    effect: read_only
    params:
      claim_number:
        description: "The claim number the caller gave"

ON_START:
  RESPOND: "Thanks for calling about your claim. What is your claim number?"
```

Variable sources:

- `claim_number` is a tool input. The model takes it from what the caller says.
- `get_claim_status` is a project-local tool. Replace it with your claims API.

The model receives these lines: "Use a warm tone." "Maintain a slow pace." "Keep most replies to 2 sentences or fewer." "Ask for or present one thing at a time."

## How it works

1. The platform merges `CONVERSATION` from the agent and from every matching behavior profile. For each key, the most specific value wins. One exception: a profile's `speaking.delivery` block replaces the whole block from the agent. A profile's `VOICE` `instructions` also replace `EXECUTION.voice.instructions`.
2. On each model call, it adds the merged `speaking` lines to the prompt.
3. On realtime voice with Runtime owned orchestration, the provider does not receive the business prompt. It receives a short coordinator prompt and speaks the text that the platform returns. `coordinator_policy` lines go into that prompt.
4. The `coordinator_policy` has defaults when you set none: `brevity: concise`, `interruption: resume_latest`, and `greeting_style: brief`.

## Realistic example

A claims agent serves pipeline and realtime channels. It sets the wording rules once. It also sets the realtime delivery.

`agents/claims-status-voice.agent.abl`

```yaml
AGENT: Claims_Status_Voice

GOAL: "Tell callers the status of their insurance claim."

PERSONA: "You are a calm claims assistant."

CONVERSATION:
  speaking:
    style: concise
    tone: warm
    pace: slow
    max_sentences: 2
    one_thing_at_a_time: true
    tool_results:
      max_points: 2

EXECUTION:
  voice:
    instructions: "Speak in plain sentences. Do not use lists, markdown, or emoji."
    coordinator_policy:
      language: en-US
      tone: warm
      pace: slow
      brevity: concise
      interruption: acknowledge_then_resume
      greeting_style: brief

TOOLS:
  get_claim_status(claim_number: string) -> {status: string, next_step: string}
    description: "Look up a claim by its number. Project-local tool: replace with your claims API."
    confirm: never
    effect: read_only
    params:
      claim_number:
        description: "The claim number the caller gave"

ON_START:
  RESPOND: "Thanks for calling about your claim. What is your claim number?"
```

Variable sources are the same as in the minimal example.

On a Runtime owned realtime channel, the provider prompt gets these delivery lines from `coordinator_policy`:

- Speak in en-US.
- Use a warm, reassuring tone.
- Speak slowly enough for callers to follow every word.
- Prefer the shortest complete spoken response.
- When interrupted, briefly acknowledge and then use the latest finalized utterance.
- Keep greetings brief.

If the channel lists several languages, the language lines differ.

## Common variations

### Set style for voice channels only

Use a behavior profile. The `speaking` block is not limited to voice by default.

`behavior_profiles/voice_calm.behavior_profile.abl`

```yaml
BEHAVIOR_PROFILE: voice_calm
PRIORITY: 100
WHEN: channel.name in ["voice", "voice_realtime", "voice_pipeline", "voice_twilio", "voice_livekit", "voice_vxml", "korevg", "audiocodes", "genesys_audio_connector", "amazon_connect_voice"]

INSTRUCTIONS: |
  Keep answers short and speak plainly.

CONVERSATION:
  speaking:
    tone: warm
    pace: slow
    max_sentences: 2
    one_thing_at_a_time: true

VOICE:
  instructions: "Speak in plain sentences. No lists, markdown, or emoji. Say one fact at a time."
```

`agents/support-agent.agent.abl`

```yaml
AGENT: Support_Agent

GOAL: "Resolve customer support questions by phone or chat."

PERSONA: "You are a calm support assistant."

USE BEHAVIOR_PROFILE: voice_calm
```

The profile is a project file. The agent attaches it by name. A higher `PRIORITY` wins when two profiles set the same key. See [Use behavior profiles by context](/agent-platform/abl/how-to/use-behavior-profiles-by-context).

### Set realtime delivery

Set `coordinator_policy` for a realtime channel with Runtime owned orchestration. It changes how the provider delivers the reply. It does not change what the agent says.

```yaml
EXECUTION:
  voice:
    coordinator_policy:
      language: en-US
      tone: warm
      pace: slow
      brevity: concise
      interruption: acknowledge_then_resume
      greeting_style: brief
      accessibility:
        confirm_critical_values: true
        spell_sensitive_values: true
```

This snippet goes in an agent file.

| Key | Values | Line added to the provider prompt |
| --- | ------ | --------------------------------- |
| `language` | A language tag, such as `en-US`. | Speak in *tag*. |
| `tone` | `neutral`, `warm`, `formal`, `energetic`. | A tone sentence. For `warm`: Use a warm, reassuring tone. |
| `pace` | `slow`, `normal`, `fast`. | A pace sentence. For `slow`: Speak slowly enough for callers to follow every word. |
| `brevity` | `concise`, `standard`. Default `concise`. | Prefer the shortest complete spoken response. Or: Use a complete spoken response with only necessary detail. |
| `interruption` | `resume_latest`, `acknowledge_then_resume`. Default `resume_latest`. | How to act after a caller interrupts. |
| `greeting_style` | `brief`, `warm`, `none`. Default `brief`. | Keep greetings brief. Or a warm or no-greeting sentence. |
| `accessibility.confirm_critical_values` | `true`, `false`. | Repeat critical values for confirmation when Runtime requests it. |
| `accessibility.spell_sensitive_values` | `true`, `false`. | Spell sensitive values only when Runtime requests it. |

Each key also accepts its camelCase spelling, such as `greetingStyle`.

The two accessibility lines are conditional. They do not make the agent read values back by themselves. See [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details).

The compiler does not check these values. At run time, the platform drops a value that is not allowed. It uses the default for `brevity`, `interruption`, and `greeting_style`. It adds no line for the rest. Studio shows the dropped values as validation warnings.

### Control the reply language

Use `language_policy` to tell the model which language to use.

```yaml
CONVERSATION:
  speaking:
    language_policy: fixed
    fixed_language: es-MX
```

| `language_policy` | Line added to the prompt |
| ----------------- | ------------------------ |
| `interaction_context` | Match the current interaction language. The sentence also names the language, locale, and time zone when the platform knows them. |
| `agent_default` | Use the agent's default language behavior. |
| `fixed` | Respond in *`fixed_language`*. |

`fixed` needs `fixed_language`. `fixed_language` needs `fixed`. The compiler rejects either key alone.

To change the voice with the language, set `auto_tts_language_switch: true` in `EXECUTION.voice` or in a `VOICE:` block. Set up one voice per language on the voice channel first. In realtime voice, `coordinator_policy.language` sets the default language.

```yaml
CONVERSATION:
  speaking:
    language_policy: interaction_context

EXECUTION:
  voice:
    auto_tts_language_switch: true
    coordinator_policy:
      language: en-US
```

To set the language from your own logic, use `SET_INTERACTION_LANGUAGE` in a `HOOKS` `before_turn` `WHEN` branch. It works on chat and pipeline voice. Turn on **Language detection** in **Settings** > **Runtime Config** first.

### Guard realtime delivery

`speaking.delivery.ownership` and `acknowledge` apply only when the channel's Realtime orchestration is Runtime guarded. They set who owns the exact wording, and whether the agent says a short phrase while a slow step runs.

```yaml
CONVERSATION:
  speaking:
    delivery:
      ownership: exact
      acknowledge:
        mode: authored
        phrases: ["One moment.", "Let me check."]
        silence_budget_ms: 800
```

| Key | Values |
| --- | ------ |
| `ownership` | `exact`: the provider speaks the platform's text word for word. Do not write `legacy`. Do not use `free`. It acts like the default today. |
| `acknowledge.mode` | `off`, `model`, `authored`. Default `off`. `authored` speaks one of your phrases. `model` asks the model for one brief acknowledgement. |
| `acknowledge.phrases` | Up to 12 phrases of 80 characters or fewer. No markup characters. |
| `acknowledge.silence_budget_ms` | 100 to 5000. Default 500. |

The `model` mode is read only by Amazon Nova Sonic flows. Test any other provider before you rely on it.

On OpenAI GPT-Live channels with Runtime guarded orchestration, do not set `ownership: exact` or an `acknowledge.mode` other than `off`. The call fails to start.

### Keys that have no effect

| Key | What happens |
| --- | ------------ |
| `speaking.variety` | The compiler rejects it with `CONVERSATION_DEFERRED_FIELD`. |
| `speaking.phrases_ref`, `speaking.pronunciations_ref` | They compile, but this release does not use them. |
| `speaking.delivery.guidance`, `speaking.delivery.reflect.echo` | The compiler checks them, but this release does not use them. |
| `EXECUTION.voice.grounding_guards` | It compiles, but this release does not use it. |

## Verification

1. Call a pipeline voice channel. Ask three questions. Count the sentences in each answer. Compare with `max_sentences`.
2. Check the tone against your `tone` value. Change `tone` to `formal` and call again. The wording should change.
3. Call with the same agent in chat. If you used a profile, chat must keep its old style.
4. For realtime, open the agent in Studio. Go to the Execution section and find Realtime Voice Delivery. Pick your provider in the preview. Read the delivery lines. They must match your `coordinator_policy`.
5. Check the preview for validation warnings. A warning names a value that the platform dropped.
6. In the call trace, find `voice_coordinator_execution`. Check `promptSurface`. It is `coordinator_minimal` when Runtime owned orchestration uses the coordinator. Check that `policyWarningCount` is 0.
7. If you use a profile, find the `profile_resolution` event in the trace. The voice profile must be in the matched profiles.

## Production readiness checklist

- You tested each style value with real callers. Free-text values can be misread.
- The profile `WHEN` lists every voice channel name that you deploy.
- Each realtime channel has the orchestration mode that your delivery settings need.
- The Studio preview shows no validation warnings.
- You set audio speed with `speed`, not `pace`, on pipeline voice.
- Fixed replies are written in the tone you set. The style lines do not change them.
- A reviewer listened to the first and last 30 seconds of a recorded call.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Audio does not slow down after `pace: slow`. | `pace` in `speaking` is a prompt line. | Set `speed` in `VOICE:` or `EXECUTION.voice`. |
| `coordinator_policy` has no effect. | The channel does not use Runtime owned orchestration, or the provider falls back. | Check the Realtime orchestration setting. Check the Studio preview for the provider. |
| A typo in `tone` is never flagged. | Values are free text. | Copy the values from this HowTo. |
| Chat sounds terse after you add `speaking`. | The block is not limited to voice. | Move it to a profile that matches voice channels. |
| `fixed_language` is rejected. | `language_policy` is not `fixed`. | Set both keys together. |
| `variety` is rejected. | The key is not available yet. | Remove it. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| Compile error `CONVERSATION_DEFERRED_FIELD`. | You used `speaking.variety`. | Remove the key. |
| Compile error `CONVERSATION_INVALID_COMBINATION`. | `fixed_language` and `language_policy: fixed` are not both set. | Both keys. |
| Compile error `CONVERSATION_INVALID_VALUE`. | A value is not allowed, such as `max_sentences: 0`. | The key named in the message. |
| Compile error `E439`. | A `speaking` key is not supported. | The key name. |
| Delivery lines are missing from the preview. | A value is not allowed and was dropped. | The preview's validation warnings. |
| The agent ignores the tone. | The profile does not match, or the step is fixed text. | `profile_resolution` in the trace. Whether the step has `REASONING: false`. |
| The voice does not change with the language. | No language voices on the channel. | The channel's language voice setup. |
| A GPT-Live call does not start. | A guarded delivery key is set. | `ownership` and `acknowledge.mode`. |

---

{{related}}

- [Write voice-friendly agent responses](/agent-platform/abl/how-to/write-voice-friendly-responses)
- [Use SSML and voice-specific response settings](/agent-platform/abl/how-to/use-ssml-and-voice-settings)
- [Handle barge-in, pauses, and unclear audio](/agent-platform/abl/how-to/handle-voice-turn-taking)
- [Read back numbers, codes, and critical details](/agent-platform/abl/how-to/read-back-critical-details)
- [Use behavior profiles by context](/agent-platform/abl/how-to/use-behavior-profiles-by-context)
