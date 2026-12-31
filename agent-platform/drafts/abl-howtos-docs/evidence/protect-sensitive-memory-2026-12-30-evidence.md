# Evidence: protect-sensitive-memory (10.9)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch3/`. Vitest run from the scratchpad with a real `RuntimeExecutor`, `mongodb-memory-server`, the real `MongoDBFactStore`, a mock model, and mock tools. Unbuilt workspace packages resolve to `src`. Compile checks use built `packages/core` and `packages/compiler` (`blocks.mjs`). No live model, Studio, Redis, voice, or project PII settings.

## Sources

| Source | Used for |
| --- | --- |
| `agent-based-parser.ts:8656`, `compiler.ts:3728` | Persistent `SENSITIVE`, display, mask config; session entry has none |
| `apps/runtime/src/services/execution/sensitive-trace-values.ts:155, 629, 922` | Which trace payloads are masked |
| `packages/compiler/src/platform/security/sensitive-display.ts` | Display styles |
| `apps/runtime/src/services/pii/tokenize-for-storage.ts:195` | Field metadata comes from GATHER, not memory paths |
| `packages/database/src/models/fact.model.ts` | No field encryption plugin on facts |
| `abl/reference/memory-and-constraints.mdx:281-283` | Cross-check |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Path `SENSITIVE` + `redact`, default, `mask` | yes | run: masked in `dsl_prompt`, `dsl_collect` | covered |
| `replace` | yes | renderer run; code | covered |
| `MASK_CONFIG`, short value | yes | run | covered |
| Response, model history, stored fact | not masked | run | covered |
| Tool input traces | not masked | run: `dsl_call`, `tool_call_start`, `tool_call` | covered |
| `SET` copy | not masked | run: `dsl_set` | covered |
| Unknown display style | full value | run | covered |
| Comment after display style | full value | run | covered |
| Comment after `SENSITIVE: true` | flag off | compile IR `sensitive: false` | covered |
| Display without flag | no masking | code | covered |
| Session `SENSITIVE` | ignored, drops later lines | compile IR | covered |
| GATHER `SENSITIVE` source | yes | run: no raw value in traces or history; stored raw | covered |
| `ACCESS: write` | not loaded | run | covered |
| `MODEL_VISIBLE: false` | yes | reference and sibling 10.7; no difference in the probe agent | covered |
| Grants of sensitive values | masked in target traces | code only | linked, not claimed |
| Project PII redaction settings | separate layer | not run | out of scope (sibling 6.9 linked) |
| YAML agent format | yes | not run | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | PII redaction capability off |
| Required companion resources identified | none | covered | none |
| Referenced variables have sources | `account` GATHER | covered | none |
| Fallback/failure behavior verified | silent failure table | covered | none |
| Customer verification path defined | Check it | covered | Studio trace search not run |
| Production readiness checklist included | Before production | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| `Account_Setup` | full-document | parse, compile, run: collect, store, new session | pass | none | kept |
| Save-only path | section-snippet | parse, compile in harness; load behavior run | pass | harness-only `INERT_PERSISTENT_MEMORY_DECLARATION` | kept |

## Quality scorecard

Rescored by an independent AI agent on the current text, after the fixes, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Display styles match code. Fix probe: number absent from traces with PII off and on. Raw values in deployed model traces rest on how-to 6.9. |
| Depth of conceptual explanation | 4 | The warning states the limits before the example. |
| Readability and usability | 4 | Coverage and style tables. |
| Coverage of examples | 4 | Runnable agent, save-only and tool-input snippets. |
| Search and discovery quality | 4 | Property names and symptoms present. |
| Completeness of workflow and failure modes | 4 | Steps 2 and 3 now say which traces must be clean and what to expect. |
| Customer/partner self-service readiness | 4 | No project resources needed for the main example. |
| Scenario comprehensiveness | 4 | Silent failures and unmasked places covered. |
| Article completeness | 4 | Has example, checks, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | Sources above. `examples/` not searched |
| Synonyms and neighbors searched? | pass | `sensitive`, `mask`, `redact`, `pii` |
| Every authoring style and default? | pass | Three styles, default, mask config |
| Optional vs required distinguished? | pass | `MASK_CONFIG`, `MODEL_VISIBLE`, `ACCESS` shown as options |
| Reasoning-layer guidance? | pass | Not applicable |
| Preferred pattern presented as only one? | pass | Save-only alternative shown |
| Other ways not mentioned? | pass | PII settings linked via 6.9, untested |
| Evidence for all scenarios? | pass | Scenario map and probes |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Check matches the reasoning agent. | Studio trace search still not run. |
| Senior content writer | ready | Warning up front. | None. |
| Product manager/customer enablement | ready | Pass and fail are now clear. | Security should still review the wording. |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Product bug or gap: path masking is narrow | `SENSITIVE: true` on a memory path left the raw value in `dsl_call`, `tool_call_start`, `tool_call`, `dsl_set` (copy), `dsl_respond`, `llm_call` traces and in the fact store. |
| Product bug: fail-open display style | `SENSITIVE_DISPLAY` is not validated (`agent-based-parser.ts:8658`). `renderSensitiveValue` `default:` returns the raw value. |
| Product bug: inline comments | `SENSITIVE_DISPLAY: mask # x` shows the raw value; `SENSITIVE: true # x` turns the flag off. |
| Product bug: session `SENSITIVE` | Unknown property ends the session entry parse; later `TYPE` is dropped. No diagnostic. |
| Doc mismatch | Reference says `SENSITIVE` marks PII "for privacy-aware handling" and display applies "outside its context". Replies are not masked. |
| Before publish | Security review advised: the article states where values stay visible. |

## Independent review

2026-12-30, same commit `6bd99450cb5`. Probes rerun or new in `scratchpad/review3/`. Scripted model, no live project.

| Finding | Severity | Fix |
| --- | --- | --- |
| Path `MASK_CONFIG` reads only `show_first`/`show_last` (`agent-based-parser.ts:7357`). `showFirst`/`showLast` are ignored with no warning. Draft looked right only because 4 is the block default. Run: `showLast: 2` showed 4; `show_last: 2` showed 2. | High | Keys, table, silent-failure row corrected. |
| `visibility_trace: false` hides tool inputs from traces. Draft said traces always show them (run: `dsl_call`, `tool_call_start`, `tool_call` clean; `dsl_set`, `dsl_respond` not). | High | Section and snippet added. |
| Model reads the typed value, PII on or off (run). Draft did not say. | High | Added to warning. |
| "Expect no match" held in the harness. Published 6.9 (12-27 production-wiring run) found raw values in reasoning-agent model traces. | Medium | Caveat and link added. |
| "Visible while the customer types it" implied input masking. | Medium | Reworded. |
| "`TTL` shortens how long the value is kept": expiry does not guarantee deletion. | Medium | Reworded. |
| `MODEL_VISIBLE` wording conflicted with 10.7. | Low | Aligned to `{{context}}`. |
| Comment traps also apply to `GATHER` (compile). | Low | Noted. |

Stored raw and unmasked replies confirmed. Path `SENSITIVE` masking of `dsl_prompt`/`dsl_collect` confirmed against a non-sensitive control. Product bug to add: path `MASK_CONFIG` camelCase silently ignored. Doc bug: `memory-and-constraints.mdx` example uses `showFirst`/`showLast`. The earlier "Independent review not run" scorecard line is superseded.

## Fixes after scoring

2026-12-30, commit `6bd99450cb5`. Probe `scratchpad/fix4/f.probe.ts` (real `RuntimeExecutor`, `MongoDBFactStore`, scripted model, no live project). Rescored afterwards: see the scorecard.

- "Check it" steps 2 and 3 now state expected results.
- Run, PII off and on: number absent from all traces emitted while collecting and in a new conversation, although loaded.
- Not reproduced here: raw values in model and extraction traces. That statement relies on published 6.9 (production-wiring run). The harness does not capture deployed model traces. Studio trace search not run.
