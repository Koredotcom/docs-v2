# How to build appointment booking and scheduling flows

Use this pattern when customers book, reschedule, or cancel appointments, and the agent must offer only real availability and change nothing until the customer says yes.

## Concept

An appointment conversation has one side effect that matters: a change to the calendar. Every other step prepares for it. The pattern puts a deterministic `FLOW` around the calendar calls, so the model never invents a time and never books without approval.

| Decision | Recommended choice | Why |
| -------- | ------------------ | --- |
| Who drives the conversation | A `FLOW` with `REASONING: false` | Fixed order: collect, search, choose, confirm, change. See [Choose between a reasoning agent and a flow](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow). |
| Where times come from | A read-only availability tool | The agent offers only what the calendar returns. |
| Book, reschedule, cancel | One `action` field, then branches | Book and reschedule share the search and choose steps. Cancel skips them. |
| Approval | A boolean `GATHER` step before the write | The write step is unreachable without a `true` answer. |
| Slot taken between search and write | The write tool returns a status. The flow searches again. | Another customer can book the slot first. |
| No openings | Ask for another day. Escalate after three empty searches. | Avoids an endless loop. |
| Dates and time zones | `type: date` with `temporal: future`. The tool does the time-zone math. | The platform normalizes dates. It does not convert time zones. |
| Human help | `THEN: ESCALATE` with a reason | Reaches a person when a tool fails or the loop does not end. |

Four building blocks carry the pattern. Each has its own guide.

| Building block | Guide |
| -------------- | ----- |
| Route the customer to the scheduling agent | [Design a supervisor routing agent](/agent-platform/abl/how-to/design-supervisor-routing-agent) |
| Collect service, date, and contact details | [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather) |
| Validate fields | [Validate collected fields by type](/agent-platform/abl/how-to/validate-fields-by-type) |
| Hand the conversation to a person | [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human) |

## Minimal working example

The example has three files. The supervisor routes. `Appointment_Agent` runs the flow. `Live_Agent` escalates to a person.

All five tools are project-local assumptions. Replace each with your calendar API. The tool contract is in [Tool contract](#tool-contract). The queue `scheduling` and the skill `scheduling` must exist in your human-agent platform. The `ESCALATE` blocks name no `connection`, so set a project default [Agent Transfer](/agent-platform/administration/agent-behavior-settings#agent-transfer) connection. Without one, no person connects.

`agents/appointment-supervisor.agent.abl`

```abl
SUPERVISOR: Appointment_Supervisor
GOAL: "Route appointment requests to the scheduling agent and people requests to a human."

AGENTS:
  scheduling: Appointment_Agent
  human: Live_Agent

INTENTS:
  appointments: "Book, reschedule, or cancel an appointment"
  human_help: "Customer asks for a person"

HANDOFF:
  - TO: Appointment_Agent
    WHEN: intent.category == "appointments"
    SUMMARY: "Customer wants to book, reschedule, or cancel an appointment"
    RETURN: false
  - TO: Live_Agent
    WHEN: intent.category == "human_help"
    SUMMARY: "Customer asks for a person"
    RETURN: false
```

`agents/live-agent.agent.abl`

```abl
AGENT: Live_Agent
GOAL: "Tell the customer that a scheduling specialist will take over, then escalate."

ESCALATE:
  triggers:
    - WHEN: true
      REASON: "Customer needs a human specialist"
      PRIORITY: medium
  context_for_human:
    - action
    - service_type
    - preferred_date
  routing:
    queue: scheduling
    skills: [scheduling]
```

`agents/appointment-agent.agent.abl`

```abl
AGENT: Appointment_Agent
GOAL: "Book, reschedule, or cancel an appointment. Confirm with the customer before every change."

PERSONA: "You are a concise scheduling assistant. Offer only the times the system returns."

MEMORY:
  session:
    - NAME: slot_id
      TYPE: string
      MODEL_VISIBLE: false
      READONLY: true
    - NAME: appointment_id
      TYPE: string
      MODEL_VISIBLE: false
      READONLY: true

TOOLS:
  find_slots(service_type: string, preferred_date: string, time_window: string, customer_timezone: string) -> {slots: array, slot_count: number, valid_choices: array, menu: string}
    description: "Find open appointment slots on a date. Project-local tool: replace with your calendar API."
    effect: read_only
    confirm: never
    params:
      service_type:
        description: "Service to book"
      preferred_date:
        description: "Date in YYYY-MM-DD format"
      time_window:
        description: "morning, afternoon, or evening"
      customer_timezone:
        description: "IANA timezone name of the customer"

  get_appointment(confirmation_code: string, contact_email: string) -> {found: boolean, appointment_id: string, service_type: string, start_label: string}
    description: "Look up an existing appointment. Project-local tool: replace with your calendar API."
    effect: read_only
    confirm: never
    params:
      confirmation_code:
        description: "Confirmation code of the appointment"
      contact_email:
        description: "Email address on the appointment"

  book_slot(slot_id: string, service_type: string, contact_email: string) -> {status: string, confirmation_code: string, start_label: string}
    description: "Book a slot. Project-local tool: replace with your calendar API."
    effect: side_effect
    confirm: never
    params:
      slot_id:
        source: runtime
        description: "Set by the flow from a session value"
        hidden: true
      service_type:
        description: "Service to book"
      contact_email:
        description: "Email address for the confirmation"
    context_access:
      read: [slot_id]

  reschedule_appointment(appointment_id: string, new_slot_id: string) -> {status: string, confirmation_code: string, start_label: string}
    description: "Move an appointment to a new slot. Project-local tool: replace with your calendar API."
    effect: side_effect
    confirm: never
    params:
      appointment_id:
        source: runtime
        description: "Set by the flow from a session value"
        hidden: true
      new_slot_id:
        source: runtime
        value: slot_id
        description: "Set by the flow from a session value"
        hidden: true
    context_access:
      read: [appointment_id, slot_id]

  cancel_appointment(appointment_id: string) -> {status: string}
    description: "Cancel an appointment. Project-local tool: replace with your calendar API."
    effect: side_effect
    confirm: never
    params:
      appointment_id:
        source: runtime
        description: "Set by the flow from a session value"
        hidden: true
    context_access:
      read: [appointment_id]

GATHER:
  service_type:
    prompt: "Which service do you need: consultation, repair, or inspection?"
    type: enum
    options: [consultation, repair, inspection]
    required: true
  preferred_date:
    prompt: "Which date do you prefer?"
    type: date
    required: true
    semantics:
      temporal: future
  time_window:
    prompt: "Do you prefer morning, afternoon, or evening?"
    type: enum
    options: [morning, afternoon, evening]
    required: true
  customer_timezone:
    prompt: "Which time zone are you in? For example, America/New_York."
    type: string
    required: true
  contact_email:
    prompt: "What email address should receive the confirmation?"
    type: email
    required: true
  confirmation_code:
    prompt: "What is your confirmation code?"
    type: string
    validate: "^APT-[0-9]{6}$"
    retry_prompt: "A confirmation code looks like APT-123456."
    required: true

ESCALATE:
  context_for_human:
    - action
    - service_type
    - preferred_date
  routing:
    queue: scheduling
    skills: [scheduling]

FLOW:
  entry_point: choose_action

  steps:
    - choose_action
    - route_action
    - collect_reference
    - lookup_appointment
    - route_lookup
    - confirm_cancel
    - route_cancel
    - collect_request
    - find_slots
    - no_availability
    - route_no_availability
    - choose_slot
    - pick_slot
    - confirm_change
    - route_change
    - book_slot
    - reschedule_slot
    - cancel_slot
    - booked
    - lookup_failed

  choose_action:
    REASONING: false
    GATHER:
      - action: required
        type: enum
        options: [book, reschedule, cancel]
        prompt: "Do you want to book, reschedule, or cancel an appointment?"
    THEN: route_action

  route_action:
    REASONING: false
    ON_RESULT:
      - IF: action == "book"
        THEN: collect_request
      - ELSE:
        THEN: collect_reference

  collect_reference:
    REASONING: false
    GATHER:
      - confirmation_code: required
        type: string
        validate: "^APT-[0-9]{6}$"
        retry_prompt: "A confirmation code looks like APT-123456."
        prompt: "What is your confirmation code?"
      - contact_email: required
        type: email
        prompt: "What email address is on the appointment?"
    THEN: lookup_appointment

  lookup_appointment:
    REASONING: false
    CALL: get_appointment
      WITH:
        confirmation_code: confirmation_code
        contact_email: contact_email
      AS: existing
    ON_RESULT:
      - IF: existing.found == true
        SET:
          appointment_id = existing.appointment_id
          service_type = existing.service_type
        THEN: route_lookup
      - ELSE:
        SET:
          lookup_misses = COALESCE(lookup_misses, 0) + 1
        THEN: lookup_failed
    ON_FAIL:
      RESPOND: "I cannot reach the scheduling system right now."
      THEN: ESCALATE WITH REASON "Scheduling lookup unavailable" PRIORITY medium

  lookup_failed:
    REASONING: false
    ON_RESULT:
      - IF: lookup_misses == 2
        RESPOND: "I could not find that appointment. I will bring in a specialist."
        THEN: ESCALATE WITH REASON "Appointment not found after two tries" PRIORITY medium
      - ELSE:
        RESPOND: "I could not find an appointment with those details."
        CLEAR: [confirmation_code, contact_email]
        THEN: collect_reference

  route_lookup:
    REASONING: false
    ON_RESULT:
      - IF: action == "cancel"
        THEN: confirm_cancel
      - ELSE:
        THEN: collect_request

  confirm_cancel:
    REASONING: false
    GATHER:
      - cancel_confirmed: required
        type: boolean
        prompt: "Cancel your {{service_type}} appointment on {{existing.start_label}}? Say yes to cancel."
    THEN: route_cancel

  route_cancel:
    REASONING: false
    ON_RESULT:
      - IF: cancel_confirmed == true
        THEN: cancel_slot
      - ELSE:
        RESPOND: "Okay. I kept your appointment."
        THEN: COMPLETE

  collect_request:
    REASONING: false
    GATHER:
      - service_type: required
        type: enum
        options: [consultation, repair, inspection]
        prompt: "Which service do you need: consultation, repair, or inspection?"
      - preferred_date: required
        type: date
        semantics:
          temporal: future
        prompt: "Which date do you prefer?"
      - time_window: required
        type: enum
        options: [morning, afternoon, evening]
        prompt: "Do you prefer morning, afternoon, or evening?"
      - customer_timezone: required
        type: string
        prompt: "Which time zone are you in? For example, America/New_York."
      - contact_email: required
        type: email
        prompt: "What email address should receive the confirmation?"
    CORRECTIONS: true
    THEN: find_slots

  find_slots:
    REASONING: false
    CALL: find_slots
      WITH:
        service_type: service_type
        preferred_date: preferred_date
        time_window: time_window
        customer_timezone: customer_timezone
      AS: availability
    ON_RESULT:
      - IF: availability.slot_count == 0
        SET:
          search_misses = COALESCE(search_misses, 0) + 1
        THEN: no_availability
      - ELSE:
        THEN: choose_slot
    ON_FAIL:
      RESPOND: "I cannot reach the scheduling system right now."
      THEN: ESCALATE WITH REASON "Availability lookup unavailable" PRIORITY medium

  no_availability:
    REASONING: false
    ON_RESULT:
      - IF: search_misses == 3
        RESPOND: "I found no openings after three searches. I will bring in a specialist."
        THEN: ESCALATE WITH REASON "No availability after three searches" PRIORITY low
      - ELSE:
        RESPOND: "There are no openings for {{service_type}} on {{preferred_date}} in the {{time_window}}."
        CLEAR: [preferred_date, time_window]
        THEN: route_no_availability

  route_no_availability:
    REASONING: false
    THEN: collect_request

  choose_slot:
    REASONING: false
    PRESENT: |
      Open times for {{service_type}} on {{preferred_date}}:
      {{availability.menu}}
    GATHER:
      - slot_choice: required
        type: integer
        prompt: "Reply with the number of the time you want, or 0 to pick another day."
    THEN: pick_slot

  pick_slot:
    REASONING: false
    ON_RESULT:
      - IF: slot_choice == 0
        CLEAR: [slot_choice, preferred_date, time_window]
        THEN: collect_request
      - IF: slot_choice IN availability.valid_choices
        SET:
          chosen_slot = availability.slots[slot_choice - 1]
          slot_id = availability.slots[slot_choice - 1].slot_id
        THEN: confirm_change
      - ELSE:
        RESPOND: "Please reply with a number from the list."
        CLEAR: [slot_choice]
        THEN: choose_slot

  confirm_change:
    REASONING: false
    GATHER:
      - change_confirmed: required
        type: boolean
        prompt: "Confirm {{service_type}} on {{chosen_slot.label}}. Confirmation goes to {{contact_email}}. Say yes to confirm."
    THEN: route_change

  route_change:
    REASONING: false
    ON_RESULT:
      - IF: change_confirmed != true
        CLEAR: [change_confirmed, slot_choice]
        RESPOND: "Okay. I have not changed anything."
        THEN: choose_slot
      - IF: action == "reschedule"
        THEN: reschedule_slot
      - ELSE:
        THEN: book_slot

  book_slot:
    REASONING: false
    CALL: book_slot
      WITH:
        slot_id: slot_id
        service_type: service_type
        contact_email: contact_email
      AS: booking
    ON_RESULT:
      - IF: booking.status == "booked"
        SET:
          final_code = booking.confirmation_code
          final_label = booking.start_label
        THEN: booked
      - IF: booking.status == "slot_taken"
        RESPOND: "That time was just taken. Let me search again."
        CLEAR: [change_confirmed, slot_choice]
        THEN: find_slots
      - ELSE:
        RESPOND: "The booking did not go through."
        THEN: ESCALATE WITH REASON "Booking failed" PRIORITY medium
    ON_FAIL:
      RESPOND: "I cannot reach the scheduling system right now."
      THEN: ESCALATE WITH REASON "Booking service unavailable" PRIORITY medium

  reschedule_slot:
    REASONING: false
    CALL: reschedule_appointment
      WITH:
        appointment_id: appointment_id
        new_slot_id: slot_id
      AS: moved
    ON_RESULT:
      - IF: moved.status == "rescheduled"
        SET:
          final_code = moved.confirmation_code
          final_label = moved.start_label
        THEN: booked
      - IF: moved.status == "slot_taken"
        RESPOND: "That time was just taken. Let me search again."
        CLEAR: [change_confirmed, slot_choice]
        THEN: find_slots
      - ELSE:
        RESPOND: "The change did not go through."
        THEN: ESCALATE WITH REASON "Reschedule failed" PRIORITY medium
    ON_FAIL:
      RESPOND: "I cannot reach the scheduling system right now."
      THEN: ESCALATE WITH REASON "Reschedule service unavailable" PRIORITY medium

  cancel_slot:
    REASONING: false
    CALL: cancel_appointment
      WITH:
        appointment_id: appointment_id
      AS: cancelled
    ON_RESULT:
      - IF: cancelled.status == "cancelled"
        RESPOND: "Your appointment is cancelled."
        THEN: COMPLETE
      - ELSE:
        RESPOND: "The cancellation did not go through."
        THEN: ESCALATE WITH REASON "Cancellation failed" PRIORITY medium
    ON_FAIL:
      RESPOND: "I cannot reach the scheduling system right now."
      THEN: ESCALATE WITH REASON "Cancellation service unavailable" PRIORITY medium

  booked:
    REASONING: false
    RESPOND: "Done. Your {{service_type}} appointment is on {{final_label}}. Confirmation code: {{final_code}}."
    THEN: COMPLETE
```

Variable sources:

- `action`, `service_type`, `preferred_date`, `time_window`, `customer_timezone`, `contact_email`, `confirmation_code`, `slot_choice`, `cancel_confirmed`, and `change_confirmed` are `GATHER` fields. The customer supplies them.
- `existing`, `availability`, `booking`, `moved`, and `cancelled` are tool results bound with `AS`.
- `slot_id` and `appointment_id` are session memory. The flow writes them with `SET`. The write tools read them as hidden runtime parameters.
- `chosen_slot`, `final_code`, `final_label`, `lookup_misses`, and `search_misses` are flow variables set with `SET`.

## How it works

The flow has three paths. The step names below match the file.

| Path | Steps |
| ---- | ----- |
| Book | `choose_action`, `collect_request`, `find_slots`, `choose_slot`, `pick_slot`, `confirm_change`, `route_change`, `book_slot`, `booked` |
| Reschedule | `collect_reference`, `lookup_appointment`, `route_lookup`, then the book path ending in `reschedule_slot` |
| Cancel | `collect_reference`, `lookup_appointment`, `route_lookup`, `confirm_cancel`, `route_cancel`, `cancel_slot` |

### Collect and normalize

Top-level `GATHER` declares each field once. The steps list the field names and inherit the properties. See [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather).

- `preferred_date` has `type: date`. The runtime stores an ISO date such as `2026-12-21`. "Tomorrow" and "next Friday" resolve against the current date.
- `temporal: future` rejects a past date. A date without a year, such as "March 15", resolves to the next occurrence.
- `service_type`, `time_window`, and `action` are enums. The step accepts only the listed values.
- `confirmation_code` has a `validate` regular expression and a `retry_prompt`. See [Show recovery prompts when validation fails](/agent-platform/abl/how-to/recover-from-validation-failures).
- `CORRECTIONS: true` lets the customer change a collected value, for example "make it Friday".

### Time zones

The platform resolves relative dates in the interaction time zone. The sources are the channel's `interactionContext.timezone`, a stored user preference, and a project default. If none is set, the zone is UTC.

The platform does not convert times. Keep that logic in the calendar tool:

- Pass the customer's zone to `find_slots`, as `customer_timezone`.
- Return a ready-to-read `label` and `menu`, such as "Mon 21 Dec, 9:00 AM (New York)".
- Never compute or reformat times in the flow.

A customer in New York who says "tomorrow" at 9 PM local time may get the UTC date, which is already the day after. Set the interaction time zone from your channel to avoid this.

### Search and choose

`find_slots` returns four things: the `slots` list, `slot_count`, `valid_choices`, and a `menu` text. `choose_slot` shows the menu and asks for a number.

`pick_slot` handles three cases in order:

1. `0` clears the date and window and returns to `collect_request`.
2. A number in `valid_choices` stores `chosen_slot` and `slot_id`.
3. Anything else asks again.

The flow checks the choice against `valid_choices`, not against `slot_count`. Ordered comparisons such as `<=` between variables compile with a migration warning. A test on an index such as `slots[n].slot_id IS SET` compiles but can never be true.

### Confirm before the write

`confirm_change` and `confirm_cancel` are boolean `GATHER` steps. The next step routes on the answer. `route_change` reaches `book_slot` or `reschedule_slot` only when `change_confirmed` is `true`. An answer of "no" returns to `choose_slot` and changes nothing.

In a `FLOW`, a `CALL` runs as written. The tool-level `confirm:` setting is a reasoning-agent mechanism, so the flow does its own confirmation. The write tools declare `confirm: never` to make that explicit. See [the reasoning variation](#variation-let-a-reasoning-agent-book-with-tool-confirmation).

### Slot taken and tool failure

A write tool returns a `status`. The flow reads it.

| Result | What the flow does |
| ------ | ------------------ |
| `booked` or `rescheduled` | Stores the code and label. Goes to `booked`. |
| `slot_taken` | Says so. Clears the choice. Runs `find_slots` again. |
| Any other status | Escalates with the reason "Booking failed" or "Reschedule failed". |
| Tool error or timeout | `ON_FAIL` runs. The flow escalates. |

On a failed call, `ON_RESULT` branches with a condition still run. A branch with no condition, the `ELSE`, defers to `ON_FAIL` when the step has one. So a timeout never reads as "not found".

### No openings and not found

| Situation | Counter | Outcome |
| --------- | ------- | ------- |
| `slot_count` is `0` | `search_misses` | Asks for another date and window. On the third miss, escalates. |
| `found` is `false` | `lookup_misses` | Asks for the code and email again. On the second miss, escalates. |

The counters use `COALESCE(x, 0) + 1` because the variable does not exist before the first miss. The tests use `==`, so they fire on exactly the Nth miss.

### Hidden identifiers

`slot_id` and `appointment_id` come from the calendar, not from the customer. The write tools read them as hidden runtime parameters. The model never sees them and cannot change them. The memory fields are `READONLY`, and the flow writes them with `SET`.

This also satisfies a compile check. A handoff target that has a required tool parameter with no structured source gets the warning `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`.

## Tool contract

Your calendar API must return these shapes. The flow depends on the field names.

| Tool | Inputs | Returns |
| ---- | ------ | ------- |
| `find_slots` | `service_type`, `preferred_date`, `time_window`, `customer_timezone` | `slots` (each with `slot_id` and `label`), `slot_count`, `valid_choices` (numbers, for example `[1, 2, 3]`), `menu` (numbered text) |
| `get_appointment` | `confirmation_code`, `contact_email` | `found`, `appointment_id`, `service_type`, `start_label` |
| `book_slot` | `slot_id`, `service_type`, `contact_email` | `status` (`booked`, `slot_taken`, or another value), `confirmation_code`, `start_label` |
| `reschedule_appointment` | `appointment_id`, `new_slot_id` | `status` (`rescheduled`, `slot_taken`, or another value), `confirmation_code`, `start_label` |
| `cancel_appointment` | `appointment_id` | `status` (`cancelled` or another value) |

Make `get_appointment` check the email against the appointment. The email is the only proof of ownership in this example. For stronger identity checks, see [Common mistakes](#common-mistakes).

## Common variations

### Variation: let a reasoning agent book with tool confirmation

Use a reasoning agent when the customer already knows the slot and a fixed order adds nothing. The tool's `confirm: always` makes the runtime ask before the call. A constraint blocks the call until the inputs exist. See [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints).

`agents/appointment-quick-agent.agent.abl`

```abl
AGENT: Appointment_Quick_Agent
GOAL: "Book an appointment when the customer already knows the time they want."

PERSONA: "You are a concise scheduling assistant."

TOOLS:
  book_slot(slot_id: string, contact_email: string) -> {status: string, confirmation_code: string}
    description: "Book the appointment slot. Project-local tool: replace with your calendar API."
    effect: side_effect
    confirm: always
    consent_action: "book this appointment"
    params:
      slot_id:
        description: "Identifier of the slot to book"
      contact_email:
        description: "Email address for the confirmation"

GATHER:
  slot_id:
    prompt: "Which time slot do you want to book?"
    type: string
    required: true
  contact_email:
    prompt: "What email address should receive the confirmation?"
    type: email
    required: true

CONSTRAINTS:
  - REQUIRE slot_id IS SET AND contact_email IS SET BEFORE calling book_slot
    ON_FAIL: RESPOND "I need the time slot and your email address before I can book."
```

This variant has no availability check and no slot-taken recovery. Use it for a short booking, not the full pattern.

### Variation: route to a remote scheduling agent

When another team hosts the scheduling agent, route to it over A2A. `RETURN: true` brings the customer back to the supervisor afterward. The URL below is a placeholder. See [Preserve context for remote agents](/agent-platform/abl/how-to/preserve-context-for-remote-agents).

`agents/appointment-desk.agent.abl`

```abl
SUPERVISOR: Appointment_Desk
GOAL: "Route all appointment requests to the externally hosted scheduling agent."

HANDOFF:
  - TO: Appointment_Scheduling_Agent
    WHEN: true
    LOCATION: REMOTE
    ENDPOINT: "https://scheduling.example.com/a2a"
    PROTOCOL: A2A
    CONTEXT:
      summary: "Customer wants to manage appointments."
      history: full
    RETURN: true
```

### Variation: other adjustments

| Need | Change |
| ---- | ------ |
| More services or windows | Edit the `options` lists in the top-level `GATHER` and in `collect_request`. |
| Validate the time zone name | Add a lookup table. See [Validate with an external lookup API](/agent-platform/abl/how-to/validate-with-external-lookup-api). |
| Let the customer ask a side question mid-flow | Add digressions. See [Handle digressions in a flow](/agent-platform/abl/how-to/handle-flow-digressions). |
| Give the human agent more context | See [Package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context). |
| Read the confirmation code aloud on voice | See [Read back critical details](/agent-platform/abl/how-to/read-back-critical-details). |

## Verification

1. Run the validator on all three files together. Expect no errors and no warnings.
2. Start a conversation: "I need an appointment". Expect the supervisor to hand off, and `Appointment_Agent` to ask "book, reschedule, or cancel".
3. Say "book". Give service, "tomorrow", "morning", a time zone, and an email. Expect `find_slots` to run with an ISO date.
4. Expect the numbered menu from your tool. Reply `9`. Expect "Please reply with a number from the list."
5. Reply `1`, then "no". Expect "I have not changed anything" and the menu again. Expect no `book_slot` call in the trace.
6. Reply `1`, then "yes". Expect one `book_slot` call and the confirmation message.
7. Make the tool return `slot_taken`. Expect a second `find_slots` call.
8. Make `find_slots` return `slot_count: 0` three times. Expect an escalation on the third.
9. Make a tool time out. Expect the "cannot reach" message and an escalation.
10. Choose "cancel" with a wrong code twice. Expect an escalation on the second miss.
11. In the trace, check the `flow_transition` events for the path, and the tool calls for inputs.

## Production readiness checklist

- All five tools exist and return the documented fields.
- `book_slot` and `reschedule_appointment` are idempotent or reject a repeated slot.
- The tool validates ownership of an existing appointment.
- The `scheduling` queue and skill exist, and a project default human-agent connection is set.
- The channel sets the interaction time zone, or the tool treats `customer_timezone` as the source of truth.
- Tests cover success, `slot_taken`, no openings, not found, tool error, decline, and a correction.
- Trace review confirms no write call happens before a `true` confirmation.
- Monitoring tracks escalations by reason.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Letting a model book from a chat message | A reasoning agent can call a tool when it infers consent. | Use a flow with a confirmation step, or `confirm: always` with a constraint. |
| Looping forever on "no openings" | The flow returns to collection each time. | Count misses and escalate. |
| Testing a list index in a condition | `slots[n].slot_id IS SET` looks natural. | Return `valid_choices` from the tool and test with `IN`. |
| Using `>=` between variables | It looks natural. | Use `==` with a counter, or move the test into the tool. Ordered comparisons compile with a migration warning. |
| Trusting email alone for identity | The example uses email to find the appointment. | Verify identity before the lookup, in your own tool or an earlier authentication step. |
| Doing time-zone math in the flow | It seems simpler than a tool change. | Return display labels from the tool. |
| Passing slot ids through the model | The model can alter or invent them. | Keep ids in `READONLY` memory and hidden tool parameters. |
| Putting the escalation queue in the wrong project | The routing names are project-local. | Create the queue and skill first. Without a route, no person receives the conversation. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| The agent skips the date question | The date is already set. | The collected values in the trace. Clear `preferred_date` to ask again. |
| "Tomorrow" resolves to the wrong day | The interaction time zone is UTC. | The channel's `interactionContext.timezone`. |
| A past date is rejected | `temporal: future` is set. | The field's rejection reason in the trace. |
| The menu is empty or malformed | The tool did not return `menu`. | The `find_slots` result in the trace. |
| A valid number gets "Please reply with a number" | `valid_choices` is missing, or holds strings. | The tool result. Return numbers. |
| The flow never reaches booking | `change_confirmed` is not `true`. | The answer extracted in `confirm_change`. |
| A write tool fails with a missing parameter | `slot_id` or `appointment_id` is not set. | The `SET` in `pick_slot` and `lookup_appointment`. |
| No person receives the escalation | No connection or matching route. | The `ESCALATE` routing and the project connection. |
| Warning `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` | A required tool parameter has no structured source. | Add a top-level `GATHER` field of the same name, or a hidden runtime parameter. |

## Related HowTos

- [Design a supervisor routing agent](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [Choose between a reasoning agent and a flow](/agent-platform/abl/how-to/choose-reasoning-agent-or-flow)
- [Collect information inside a FLOW step](/agent-platform/abl/how-to/collect-with-flow-gather)
- [Validate collected fields by type](/agent-platform/abl/how-to/validate-fields-by-type)
- [Show recovery prompts when validation fails](/agent-platform/abl/how-to/recover-from-validation-failures)
- [Block tool calls when required data is missing](/agent-platform/abl/how-to/block-tool-calls-with-constraints)
- [When to escalate a conversation to a human](/agent-platform/abl/how-to/escalate-to-human)
- [Package context for human escalation](/agent-platform/abl/how-to/package-human-escalation-context)
- [Handle digressions in a flow](/agent-platform/abl/how-to/handle-flow-digressions)
