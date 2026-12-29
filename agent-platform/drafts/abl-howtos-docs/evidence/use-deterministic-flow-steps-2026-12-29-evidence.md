# Evidence: use-deterministic-flow-steps (topic 9.3)

Date: 2026-12-29. Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only).

## Sources

- `packages/core/src/parser/agent-based-parser.ts`: E200/E201/W200/W201 checks (~2370-2400), `REASONING` (~4138), `TRANSFORM` (~3618), `DO` actions (~14560).
- `packages/core/src/parser/yaml-parser.ts`: `parseFlowStep` (~5067): no E200, no `transform`.
- `packages/compiler/src/platform/ir/compiler.ts`: `reasoning_zone` only when true (~6677); step `WHEN` ignored (~7345).
- `packages/compiler/src/platform/ir/flow-terminal-target.ts`: `COMPLETE`, `ESCALATE`.
- `packages/core/src/diagnostics/registry.data.ts`: E200.
- `apps/runtime/src/services/execution/flow-step-executor.ts`: step order (CLEAR/SET/LOG/DO ~25545, triggers and constraints, CHECK ~26225, digressions ~26500, GATHER ~31174, prompt-only ON_INPUT ~32295, CALL ~32560, PARALLEL, ON_RESULT ~32988, TRANSFORM ~33545, ON_SUCCESS/RESPOND ~33715).
- `apps/runtime/src/services/execution/flow-tool-retry-policy.ts`: default handler retry 1 after 1000 ms, retryable only.
- `apps/runtime/src/services/execution/forwarded-gather-contract.ts`, `detectFlowEscapeMatch` in the executor.
- How-tos: `combine-reasoning-and-flow-steps`, `collect-with-flow-gather`, `configure-voice-speaking-style` (realtime delivery).

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `REASONING: false` / `true` (any letter case) | yes | parser `toLowerCase() === 'true'`; `caps.abl` compiles | covered |
| `REASONING` omitted, ABL format | no (E200) | run `omit.abl` | covered |
| Omitted on a `PARALLEL` step | yes, deterministic | parser ~2376 | covered |
| Omitted, YAML format | yes, deterministic, no error | run `omit.yaml.abl` (parse and compile clean) | covered |
| Other values (`yes`, quoted, trailing comment) | silently false | parser; `yesval.abl` parses clean | covered |
| Agent without `FLOW` | reasoning | types; not re-run | covered |
| `CLEAR`, `SET`, `CHECK`, `GATHER`, `CALL`, `ON_*`, `TRANSFORM`, `RESPOND`, `THEN` | yes | executor, runs | covered |
| `DO`, `DIGRESSIONS`, `ON_RESULT` routing | yes | executor; `DO` and digression runs not re-verified | covered |
| `SUCCESS_WHEN` on a `CALL` step | yes | run `block1`, `flow.mdx` | covered |
| `PARALLEL` | yes | executor; not run | named only |
| `MANAGE_REQUEST`, `AWAIT_ATTACHMENT`, `SECURE_INPUT`, `RESOLVE_SIP_DESTINATION`, `PRESENT`, rich content, voice, `ON_ACTION` | yes | executor | out of scope (feature topics) |
| `TRANSFORM` block form (`SOURCE`/`AS`/`INTO`) | no | `tref.abl`: E203 on `AS:`; runtime sets nothing | one-line form, troubleshooting |
| `TRANSFORM` dotted source | no | `tdot.abl`, `nested.abl`: `TRANSFORM_SOURCE_PATH_NOT_READ` | covered |
| Hyphenated step name | no | `hyphen*.abl`: compile errors; `h3.abl` (only step): `EMPTY_FLOW` warning, then `Flow step not found` | troubleshooting |
| Step `WHEN` | no effect | `when.abl` | covered |
| Model calls in deterministic steps | yes | runs `ex_*.abl` | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | `RuntimeExecutor`, mock model, mock tools | covered | No stage run |
| Required companion resources identified | `list_orders`, `lookup_order`, `cancel_order` as project tools | covered | none |
| Referenced variables have sources | `GATHER`, `SET`, `AS` results | covered | `list_orders` input is fixed, stated |
| Fallback/failure/ambiguity behavior verified | bad input, exhausted, shipped, empty reply, `success: false`, HTTP 500 on all three tools, `Yes.`, `no`, off-topic, empty list | covered | Empty user message returns a platform prompt and keeps the step |
| Customer verification path defined | Verification section | covered | Trace event names not listed |
| Production readiness checklist included | article | covered | none |

## Example validation

Harness: `/private/tmp/claude-504/s/415441608223/scratchpad/review-use-deterministic-flow-steps/rt.test.ts` (parse, `compileABLtoIR`, runtime turns). Re-run on the final blocks.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 `Order_Cancel` | full-document | parse, compile, 10 runtime paths | pass | `MISSING_PARAM_DESCRIPTION` x2 | Kept: advisory |
| Block 2 `Order_List` | full-document | parse, compile, 3 runtime paths (5 open, 0 open, HTTP 500) | pass | `MISSING_PARAM_DESCRIPTION` x1 | Kept: advisory |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Improvements made | Final review |
| --- | --- | --- | --- |
| Grounding in the code | 4 | Narrowed "no model chooses" claim | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 3 | Fixed false success messages in both examples | 4 |
| Search and discovery quality | 4 | Added `Flow step not found`, `E203` | 4 |
| Completeness of workflow and failure modes | 3 | `ON_FAILURE` in block 2, `SUCCESS_WHEN` in block 1 | 4 |
| Customer/partner self-service readiness | 3 | Failure verification and checklist items | 4 |
| Scenario comprehensiveness | 4 | `SUCCESS_WHEN`, hyphenated names | 4 |
| Article completeness | 4 | none (uses task headings, not template headings) | 4 |

Problems found in the first review:

- Block 2 had no failure path. A failed `list_orders` sent "You have  open orders."
- Block 2 `LIMIT: 3` with a count reported 3 when there were more.
- Block 1: an empty `cancel_order` reply sent "Cancelled. Your reference is ." An empty lookup reply sent "Order 123456 is ,".

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, compiler, validators, executor, retry policy, runs. Repository tests and examples: not verified |
| Synonyms and neighbors searched? | pass | `success_when`, `TRANSFORM`, YAML parser |
| Every authoring style, alias, default, fallback? | pass | ABL and YAML formats; default retry. Legacy `STEPS:` not verified |
| Optional vs required distinguished? | pass | Only `REASONING` is required; `SUCCESS_WHEN` shown as a guard |
| Free-form reasoning guidance explained? | pass | Links to reasoning-step how-to |
| No preferred pattern shown as the only one? | pass | `CHECK`, `ON_RESULT`, `ON_INPUT` shown |
| Another supported way not mentioned? | pass | `ON_RESULT` can also guard a tool reply |
| Evidence for "all scenarios?" | pass | Variant map above and harness |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Order table, runnable examples, failure paths | none |
| Senior content writer | ready | Answer first, tables, short sentences | none |
| Product manager/customer enablement | ready | Symptom table, verification steps | none |

## Discrepancies and gaps

- Doc bug, `abl/reference/flow.mdx`: the `TRANSFORM` block form is rejected (E203 on `AS:`).
- Doc bug, same page: `SOURCE` as a dot path. The runtime reads a flat variable name.
- Doc or product gap: the page says `REASONING` is required. YAML format does not enforce it.
- Product bug: a hyphenated only-step passes validation with `EMPTY_FLOW`, then the session fails with `Flow step not found`.
- Publish action: `snippets/abl-how-to-overview.mdx` has no "Flow control" section, so the Back badge anchor does not resolve and no overview row links here.
- YAML `parseFlowStep` does not read `transform`. Confirm with engineering.
- `INFO` only: `TRANSFORM` with `INTO` on its own line is dropped with no diagnostic.
- Not verified: live stage run; model use by `infer`, classifiers, guardrails, and realtime delivery; retry on timeouts.
