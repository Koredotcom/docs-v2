# Evidence: build-employee-helpdesk-agents

**Date:** 2026-12-20
**Topic:** 23.9 - How to build internal HR, IT, and employee helpdesk agents
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-employee-helpdesk-agents-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)
**Workflow:** New composite article. Building blocks link to existing HowTos.

## Validation harness

- `node scratchpad/h/v.mjs ex/*.abl` (`validateABL`, all seven files as one project). Blocks re-extracted from the draft into `scratchpad/a239/ex/blk1-7.abl`. Text equals the source files byte for byte.
- IR inspection (`h/ir2.mjs`): `create_ticket` (`effect: side_effect`, `confirmation.require: when_side_effects`, `immutable_params`, `employee_id` `defaultSource: runtime`, model-hidden), `search_hr_policies` (`tool_type: searchai`, optional `query`), `HR_Staff_Agent` flow step with `then: ESCALATE WITH REASON ... PRIORITY high`, `Access_Request_Agent` `BEFORE calling submit_access_request` constraint (goto `confirm`), supervisor handoffs (pass fields, history).
- Not run: a live Teams or Slack session. Runtime behavior rests on code reading.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `apps/runtime/src/channels/session-resolver.ts` (490-530, 680-715, 860-900) | Teams and Slack resolved identity gives `customerId = identity.userId` and `identityTier 2` (`verificationMethod: provider`). Teams or Slack without a trusted identity gives tier 0. |
| `apps/runtime/src/channels/adapters/msteams-identity-policy.ts`, `slack-identity-policy.ts` | `teamsIdentityPolicy.requireVerifiedIdentity` and `slackIdentityPolicy.requireVerifiedIdentity` in connection config. Teams needs email or UPN. Slack needs email. Otherwise error `TEAMS_IDENTITY_VERIFICATION_REQUIRED` or `SLACK_IDENTITY_VERIFICATION_REQUIRED`. |
| `apps/runtime/src/channels/adapters/msteams-adapter.ts` (150, 520-570) | Session key `teams:<conversationId>`. Metadata has `conversationType`, `fromAadObjectId`. |
| `apps/runtime/src/channels/adapters/slack-adapter.ts` (430-458) | DM (`channel_type: im`) uses the channel session key. Channel messages key on the thread. |
| Reference `tools.mdx` (1030-1130) | SearchAI tool properties, `business_rules` shape, `value` condition kind. |
| Reference `multi-agent-and-supervisor.mdx`, `behavior-profiles.mdx` | `ENABLED_WHEN` caveat (not an authorization boundary), `caller.is_authenticated`. |
| `examples/device-care-support`, `unified`, `telco` | Supervisor/live-agent shape. Escalation trigger shape. No SearchAI agent example. |
| `examples/ai4hc-payer-provider/tools/healthcare_payer.tools.abl` | SearchAI tool as a project tool. Shows the usual place for the binding. |
| Existing articles | `build-account-servicing-agent`, `build-order-return-refund-flows`, `route-by-role-channel-language-state`, `choose-handoff-history-scope`, `run-auth-profile-lookup-on-start`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Employee identity from Teams or Slack (tier 2, `session.customerId`) | yes | `session-resolver.ts` 860-900 | covered |
| Unresolved identity on Teams or Slack (tier 0) | yes | `session-resolver.ts` 887 | covered (failure path) |
| Channel identity policy that rejects unresolved users | yes | `*-identity-policy.ts` | covered (variation) |
| In-conversation verification for channels without identity | yes | Sibling article | linked, out of scope |
| One supervisor, specialist agents by intent | yes | `validateABL` pass | covered |
| Verified-only routes and unverified fallback to staff | yes | Supervisor handoff IR | covered |
| Tool scope by hidden `runtime` parameter bound to session value | yes | IR `defaultSource: runtime`, `visibility.model: false` | covered |
| Tool confirmation on reasoning agent (`confirm`, `immutable`) | yes | IR `confirmation` | covered |
| Flow confirmation by gathered boolean plus constraint | yes | IR constraint goto `confirm` | covered |
| Knowledge answers by SearchAI tool with `business_rules` | yes | Compiles, `tool_type: searchai` | covered |
| `kb_fast_path`, `retrieval_profile: object-aware` | yes | Reference `tools.mdx` | out of scope: tuning options, not routing |
| Ticket create and status tools (project-local) | yes | Compiles; binding is project-local | covered, labeled assumption |
| Manager approval | design | Tool submits. Approval runs in your workflow. No ABL approval construct found. | covered (prose) |
| Sensitive HR route with `HISTORY: none` and non-reasoning staff flow | yes | IR handoff history, flow step | covered |
| Full human transfer to separate HR and IT queues | yes | Flow `THEN: ESCALATE`, `ESCALATE.routing` | covered |
| Shared Teams or Slack conversations | yes (risk) | Session keys: Teams conversation, Slack thread | covered (variation, caution) |
| `ENABLED_WHEN` to hide routes by channel | yes | Reference, sibling article | covered (variation, linked) |
| Slack slash commands, Teams Adaptive Card actions | gap | Adapters handle them; not tested here | out of scope |
| Per-user authorization from a directory group or role | gap | No platform role. Caller data must supply it. | out of scope: noted in sibling article |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading: session resolver, identity policies, session keys | covered | No live session (G1) |
| Required companion resources identified | Seven agents. Tools, connections, queues, and index labeled project-local | covered | None |
| Referenced variables have sources | "Variable sources" list | covered | None |
| Fallback/failure/ambiguity behavior verified | Failure table; IR `then: ESCALATE` | covered | `ticket_id` is optional by design (G3) |
| Customer verification path defined | Verification table of 11 cases | covered | None |
| Production readiness checklist included | Checklist | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Helpdesk_Supervisor` | full-document | `validateABL` with blocks 2-7 | pass | none | kept |
| Block 2 `HR_Policy_Agent` | full-document | same | pass | 2x `W801` (justified) | kept |
| Block 3 `IT_Ticket_Agent` | full-document | same, plus IR | pass | 2x `W801` (justified) | kept |
| Block 4 `IT_Self_Service_Agent` | full-document | same | pass | 2x `W801` (justified) | kept |
| Block 5 `Access_Request_Agent` | full-document | same, plus IR | pass | 2x `W801` (justified) | kept |
| Block 6 `HR_Staff_Agent` | full-document | same, plus IR | pass | none | kept |
| Block 7 `IT_Staff_Agent` | full-document | same | pass | none | kept |

Justified warning: `W801` on `employee_id` and `employee_verified` in the four specialists. The values arrive through `PASS` from the supervisor. The compiler does not count `PASS` as a source. The article lists it in troubleshooting.

Iterations fixed before final:

- `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` (4): split ticket creation from password reset and status. `IT_Ticket_Agent` gathers `category` and `summary`. In `IT_Self_Service_Agent`, `ticket_id` and the search `query` are optional parameters.
- `MISSING_PARAM_DESCRIPTION` (1): added a `params` description for `query`.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Traced identity tier to session resolver and identity policies; confirmed session keys | 4 |
| Depth of conceptual explanation | 4 | Decision table, routing table, identity table first | 4 |
| Readability and usability | 3 | Tables; short sentences; one-line file purposes | 4 |
| Coverage of examples | 3 | Seven full-document blocks; variations | 4 |
| Search and discovery quality | 4 | Teams, Slack, HR, IT, helpdesk terms in headings and troubleshooting | 4 |
| Completeness of workflow and failure modes | 3 | Failure table; unverified path; sensitive path | 4 |
| Customer/partner self-service readiness | 4 | No repo paths; assumptions listed | 4 |
| Scenario comprehensiveness | 3 | Added identity policy, shared-conversation caution, `ENABLED_WHEN`, backend approval | 4 |
| Article completeness | 4 | All template sections present | 5 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Compile of every construct; session resolver; identity policies; adapters; examples. Tests not read. |
| Searched synonyms and neighbors? | pass | `identityTier`, `customerId`, `channelIdentity`, `searchai`, `business_rules`, `ENABLED_WHEN`, `HISTORY`. |
| Every authoring style covered? | pass | Reasoning agents with tool confirmation, flow agents, backend-decided approval. |
| Optional vs required distinguished? | pass | Constraints are a backstop; identity policy is optional. |
| Reasoning-layer guidance explained? | pass | Knowledge vs tool vs person section. |
| Preferred pattern not the only one? | pass | Five variations. |
| Another code-supported way? | pass | Verification inside the conversation (linked). Delegate instead of handoff (linked via supervisor article). |
| Evidence if asked "all scenarios"? | pass | Variant map with gaps. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Hidden employee ID, three guard layers, shared-conversation caution, privacy controls named with limits | Run a live Teams test (G1). |
| Senior content writer | ready | Decision tables first, short sentences | Longer than one page. Allowed for a composite pattern. |
| Product manager/customer enablement | ready | Verification table, checklist, symptom-based troubleshooting | Confirm the HR confidentiality wording with product and legal. |

## Known gaps

- G1: No live session on Teams or Slack. Confirm that `session.identityTier` is 2 and `session.customerId` is set for a signed-in employee, and that the flow `ESCALATE` creates a desk task.
- G2: The article states that transcripts of HR conversations remain in the session record. It does not describe project settings that restrict access, since none were verified.
- G3: `ticket_id?` is optional only to satisfy the compiler. The model asks for it from the description. A required `GATHER` would force the question on every password reset.
- G4: Whether the classifier (not the specialist) sees sensitive text is not changeable. The article says only that no later agent receives the history.
- G5: `kb_fast_path` was not tested with these agents.

## Doc bugs and discrepancies

- `W801` fires for variables filled only by `PASS`. The message lists HANDOFF returns as a source and omits `PASS`. Same issue as the account-servicing article.
- The reference documents `type: searchai` under agent `TOOLS:` with no mention of the `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` rule for the required `query` parameter. A handoff target with a SearchAI tool needs an optional or gathered `query`. Worth a note in `tools.mdx`.
- The reference does not name the Teams and Slack identity policy keys (`teamsIdentityPolicy.requireVerifiedIdentity`, `slackIdentityPolicy.requireVerifiedIdentity`). The article names them from code. Verify where they surface in Studio.
