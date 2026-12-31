# Evidence: silently-extract-values (2026-12-27)

**Decision:** update-needed, waiting for approval. Draft: `reviews/silently-extract-values-2026-12-27-draft.md`.

Code: hotfix_Artemis_1.11.2 (db320f30555). Parser, compiler and runtime ran from current source with a scripted model. The scripted model returns the values, so extraction accuracy is not tested. Repo tests were searched, not run. No deployed project.

## Source files inspected

- Parser: `agent-based-parser.ts` (~3216, ~7420, ~7812), `yaml-parser.ts` (~1466, ~5548), `abl-schema.json` (~1280), types `agent-based.ts` (~884, ~1874).
- Compiler: `compiler.ts` (~3050-3080, ~3536, ~6812), `constructs/utils.ts` (hits ~553, ~634).
- Runtime: `flow-step-executor.ts` (~1750-1830, ~8990-9110, ~27140), `agent-activation-context.ts` (~118-145), `reasoning-executor.ts` (~1115-1180, ~3950), `gather-slot-ledger.ts`, `trace-helpers.ts` (~370), `turn-scoped-routing-context.ts` (~45-75), `customer-visible-fallbacks.ts`.
- Tests: `compiler/.../gather-prompt-mode.test.ts`; test files naming `extract_only` were listed.
- Examples: `ai4hc-payer-provider/claim_information_agent` (reasoning step), `pci-secure-input-demo` (`ask`).

## Scenario and variant map

"run" = executed. "code" = read only. Diff is against the 2026-11-08 map.

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| Step `GATHER` `extract_only`, opening message (first step) | yes | run | unchanged | covered |
| Step field, message for another step | no | run | was wrong | covered |
| Top-level field, later `FLOW` step | yes | run | unchanged | covered |
| Top-level field, opening message of `FLOW` agent | no | run | was wrong | covered |
| Same field top-level and first step | yes | run | new | covered |
| Reasoning agent, top-level | yes | run | unchanged | covered |
| `FLOW` step `REASONING: true` | yes | run | missed before | covered |
| No `prompt` | yes | run | unchanged | covered |
| Required step field missing | error | run | wrong text | covered |
| Required field, reasoning agent or top-level `FLOW` | ignored | run | was wrong | covered |
| Silent-only step does not wait | yes | run | missed before | covered |
| Later value ignored by default | yes | run | missed before | covered |
| `CORRECTIONS: true` on owning step | yes | run | missed before | covered |
| `CORRECTIONS` on a later step only | no | run | missed before | covered |
| `inline_gather: true` correction | yes | run (model calls the tool) | missed before | covered |
| Value outside `options` stays empty | yes | run | missed before | covered |
| `extraction_pattern` without model match | yes | run | unchanged | covered |
| `extraction_group` | yes | code (2026-11-08) | unchanged | covered |
| Email recognizer fills without model | yes | run | new | out of scope: built-in recognizers |
| `strategy`, `E170` | yes | run (compile) | unchanged | covered |
| Lookahead, back-reference fail compile | yes | run | confirmed | covered |
| Unknown `prompt_mode` compiles clean | yes | run | confirmed | covered |
| No model client | degraded | run | unchanged | covered |
| `infer: true` + `extract_only` routing state | yes | code | unchanged | covered |
| Studio visual editor for `prompt_mode` | gap | code: compat label list only | new | out of scope: ABL how-to |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model |
| Companion resources identified | No agents or tools referenced | covered | none |
| Referenced variables have sources | "Variable sources" | covered | none |
| Fallback/failure/ambiguity behavior verified | Required, off-option, correction runs | covered | none |
| Customer verification path defined | Steps 1-6 | covered | `gather_slot_ledger` needs verbose trace (debug channel); not checked in Studio UI |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1: Claims_Filter_Intake | full-document | parse + compile + run | pass | none | reply changed by reviewer |
| Block 2: Order_Support_Intake | full-document | parse + compile + run | pass | none | kept |
| Block 3: `ticket_id` pattern | section-snippet | in a flow agent: run | pass | none | kept |

## Product and engineering findings

- A scripted `FLOW` does not read the opening message for top-level `extract_only` fields unless the first step declares a silent field (run).
- `agentNeedsLLMWiring` checks only step `GATHER`. A scripted flow with only top-level silent fields may get no model client (code only).
- A reasoning agent and a top-level `FLOW` field accept a missing required silent field; a step field errors. No compile warning for either (run).
- The error reply for a missing required silent step field is generic (run).

## Quality scorecard

Scored by an independent reviewer (2026-12-27). Replaces the author scores.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | none | 4 |
| Depth of conceptual explanation | 4 | Defined opening message | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 3 | Example 1 no longer prints empty filters | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 4 | none | 4 |
| Customer/partner self-service readiness | 3 | Reply and verification fixed | 4 |
| Scenario comprehensiveness | 4 | none | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| 1. Parser, type, compiler, runtime, tests, examples inspected? | pass | See source list. Tests not run. |
| 2. Synonyms and neighboring constructs searched? | pass | `extract_only`, `prompt_mode`, `promptMode`, `infer`, `CORRECTIONS`, `inline_gather`, `extraction_pattern`, slot ledger. |
| 3. Every authoring style, alias, default, fallback identified? | pass | Top-level, step, reasoning step; default `ask`; unknown value; pattern. |
| 4. Optional helpers separated from required configuration? | pass | Only `prompt_mode` makes a field silent. |
| 5. Free-form reasoning guidance explained where supported? | pass | `GOAL` line tells the model not to ask. Model behaviour is code only. |
| 6. Preferred pattern not presented as the only one? | pass | Flow, reasoning, pattern, routing state. |
| 7. Another supported way omitted? | pass | Added reasoning step. `infer` is in the linked how-to. |
| 8. Evidence for "all scenarios considered"? | pass | Variant map with run or code per row. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Scope rules reproduced | Test with a real model |
| Senior content writer | ready | Placement table | none |
| Product manager/customer enablement | ready | Lost values are diagnosable | none |

## Accepted review findings

- Example 1 reply printed blank filters. Fixed with `{{#if}}` (run: none, both, opening message).
- "Opening message" was undefined. A first reply in a chat that greets first is read (run). Defined.
- Open: published 6.3 table says an `extract_only` field is "Never" asked. A reasoning model still sees it and may ask (code).
