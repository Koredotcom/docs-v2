# Evidence: require-tool-confirmation

Topic 11.7. Code: `abl-platform`, `hotfix_Artemis_1.11.2`, `6bd99450cb5` (read only). Date 2026-12-30.

## Method

- Vitest probes from source (not the stale `dist/`), in `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch2/`. Config `vitest.config.mjs`, run with `run.sh <name>`. Probes: p11, p12, p13, p14, p18, v.
- Real parser, compiler, project-tool resolver, `RuntimeExecutor` and `ToolBindingExecutor`. Mocked: the model (scripted tool calls), the outbound request (`dispatch`), the database loader. No network.
- `v.probe.test.ts` reads the draft and compiles, then runs, its examples.

## Sources inspected

- `apps/runtime/src/services/execution/tool-confirmation.ts`, `tool-confirmation-reply.ts`, `interaction-confirmation-resolver.ts`
- `reasoning-executor.ts` (`resolveToolConfirmationGate` 10956; gate 37360; reply 12695-12870; prompts 3500-3580)
- `flow-step-executor.ts` (FLOW dispatch 14722-14738; 8507 copies `confirmation` onto the tool only)
- `packages/compiler/src/platform/ir/validate-ir.ts` 3289, `packages/compiler/src/platform/constants.ts:231`
- `packages/shared/src/tools/dsl-property-parser.ts` (`parseDslToolConfirmation`), `packages/core/src/parser/tool-file-parser.ts`

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `always`, `when_side_effects`, `never`, none | yes | p11, p18 | covered |
| Effect inference GET vs POST, `effect: read_only` | yes | p11 | covered |
| Invalid value or nested block | ignored | p11 | covered |
| Project vs agent declaration | yes | p11, p18 | covered |
| `immutable` all, empty, subset, alone | yes | p11 | covered |
| `consent_scope` | yes | p13 | covered (lock) |
| `consent_action`, `MESSAGES` override | yes | p11, v | covered |
| `consent_required_in: conversation`, `consent_fallback` | yes | p11, v | covered |
| Accept, decline, expiry | yes | p11, p13 (action events) | covered |
| Typed reply | yes | code; without a model it stays unresolved (p11) | covered from code |
| Repeat of completed write | yes | p11 | covered |
| Other writes held | yes | p13 | covered |
| Realtime speech-to-speech | provider approves | code `tool-confirmation.ts:233` | covered from code |
| FLOW `CALL` | no gate | p12, p18 | covered |
| FLOW `REASONING: true` step | gated | p12 | covered |
| FLOW ask with `ON_INPUT` | yes | p14, v | covered |
| `consent_confirmed_by`, `consent_action_field` | yes (agent parser only) | code | **gap**: undocumented, not run, left out |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | p11-p14, p18, v | covered | Typed replies and voice not run |
| Companion resources | Project tools named | covered | none |
| Variable sources | `night` from GATHER | covered | none |
| Failure behavior | Decline, unclear, expiry | covered | none |
| Customer verification | Test table, trace names | covered | Live traces not run |
| Production checklist | In article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1 `Refunds` minimal | full-document | parse, compile, run | pass | `MISSING_PARAM_DESCRIPTION` from stub tool | kept |
| 2 `MESSAGES` | full-document | parse, compile, run | pass | same | kept |
| 3 consent phrase | section-snippet | harness agent, run; also with `block` | pass | same | kept |
| 4 `Room_Booking` FLOW | full-document | parse, compile, run yes and no | pass | `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION` (stub tool has no `confirm`; the flow asks) | explain |

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | `FLOW`, `ON_START`, `HOOKS` and lock behavior are backed by runs. The intro sentence has one exception (fan-out), covered only by the general warning. |
| Depth of conceptual explanation | 4 | Explains effect, locking and reply handling. |
| Readability and usability | 4 | Warning first, then tables. |
| Coverage of examples | 4 | Four examples were run with a scripted model. |
| Search and discovery quality | 4 | Error text and trace names are searchable. |
| Completeness of workflow and failure modes | 4 | Approve, decline, unclear and expiry are covered. Typed replies were not run with a model. |
| Customer/partner self-service readiness | 4 | Gives a working `FLOW` alternative and says to enforce approval in the API. |
| Scenario comprehensiveness | 4 | The fan-out path is not described. The warning and checklist give the protection a reader needs. |
| Article completeness | 4 | Has verification, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Both executors inspected? | pass | p18 matrix: `always` and `when_side_effects`, project/agent/both |
| Control without construct? | pass | p11: no `confirm` runs |
| Trust claims traced? | pass | Every claim run or cited |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Says `confirm` must not be the only control for high-risk actions. | None required. The fan-out defect still needs an engineering fix, and the product owner should approve the warning wording. |
| Senior content writer | ready | Short tables. | None. |
| Product manager/customer enablement | ready | Checklist is practical. | None. |

## Not verified

- Model classification of typed replies (approval, decline, unclear).
- Realtime voice and any channel button UI.
- Hooks and `ON_START` calls (not tested for confirmation).
- Live platform traces.

## Documentation mismatches

- `tools.mdx` shows the default question as "Please confirm before I go ahead ... Shall I proceed?". With no `MESSAGES` override the user sees "Shall I <description> for <values>?" (p11).
- `tools.mdx` `MESSAGES` example uses `\n\n`. It shows as literal text (p12).
- `tools.mdx` says nothing about FLOW `CALL` skipping confirmation.

## Product issues

Security first.

1. **FLOW `CALL` ignores `confirm`.** `always` and `when_side_effects`, declared in the project tool, the agent, or both: the POST tool runs with no question, no confirmation trace and no compiler warning. Gate exists only at `apps/runtime/src/services/execution/reasoning-executor.ts:37360` (helper at 10956). FLOW dispatch `flow-step-executor.ts:14722-14738` has no check.
   Repro: project tool with `method: POST`, `confirm: always`; agent with `REASONING: false` step `CALL` to it; start a session; the request is sent. Run p12, p18 (12 cases: 6 reasoning asked, 6 FLOW ran).
2. **Studio form save and `tools create --file` drop `confirm` and related keys.** See the 11.4 evidence.
3. **Agent `confirm: never` overrides project `confirm: always`.** `packages/compiler/src/platform/ir/compiler.ts:522`. Run p11.
4. **Realtime speech-to-speech:** a repeated call from the provider counts as approval. `tool-confirmation.ts:233-237`. Code only. Documented behavior.
5. Misspelled `confirm` values give no confirmation; only the generic side-effect warning appears. Run p11, p12.
6. `immutable` subset lets other values change after approval (by design; article warns). Run p11.
7. `MESSAGES` `\n` and `|` block are not interpreted (`|` sent as the whole message). Run p12.

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review2/` (scripted model, mocked outbound request, no network). r1-r3, v.

| Finding | Severity | Fix |
| --- | --- | --- |
| `ON_START` and `HOOKS` (`before_agent`, `before_turn`, `after_turn`) `CALL` run a `confirm: always` POST tool with no question and no confirmation trace (r1; agent-level `always` and `when_side_effects` on `ON_START`, r2). The draft warned about `FLOW` only. | critical | Warning, checklist, verification, troubleshooting updated |
| `consent_scope` without `immutable` locks only the scoped names. An approved call ran with `amount` changed from 50 to 9999; the control without `consent_scope` was blocked (r3; `tool-confirmation.ts:670`). The draft implied all parameters stay locked. | critical | Lock table and payment advice corrected |
| The exact consent phrase runs the tool before any question, with values the user never saw (r2). The draft said it "counts as consent" only. | high | Warning added |
| Non-HTTP tools count as writes for `when_side_effects` (`dsl-property-parser.ts:236`). `consent_*` without `confirm` means `when_side_effects`. Both were missing. | low | Added |

Rechecked and held: `FLOW` ask step (`yes`, `YES`, padded `yes` book; `yes.`, `yes please`, `no`, `no, yes` do not), block examples, `consent_fallback: block`.

Product issues:

| Issue | Status |
| --- | --- |
| 1 `FLOW` `CALL` ignores `confirm` | confirmed |
| New: `ON_START` and `HOOKS` `CALL` ignore `confirm` (`hook-executor.ts:701`, no gate) | confirmed |
| New: a model-emitted `__fan_out__` with `type: tool` runs a `confirm: always` tool with no question, although that tool was not offered to the model (`routing-executor.ts:27594`; dispatch `reasoning-executor.ts:35893`). Repro r1: script the call on an agent with one tool. How often a real model emits it was not tested. | confirmed with a scripted model |
| 2 Studio/`--file` drop safety keys | confirmed by parse and serialize (r9), not in the UI |
| 3 Agent `confirm: never` overrides project | confirmed by code (`compiler.ts:522`) |
| 4 Realtime re-call counts as approval | confirmed by code (`tool-confirmation.ts:237`), not run |
| 5-7 | not rerun |

Doc mismatches added: `lifecycle-and-hooks.mdx` line 99 says a hook call does not bypass confirmation. It does. `tools.mdx` line 1341 says `consent_scope` names are "added to the locked set"; without `immutable` they are the whole set.

Not verified: typed-reply classification, voice, hook types other than the four above.

## Fixes after scoring

- The top warning and the checklist now say that `confirm` must not be the only control for high-risk actions. No path detail added.
- Wording is for the product owner to approve. No ABL changed and nothing rerun.
