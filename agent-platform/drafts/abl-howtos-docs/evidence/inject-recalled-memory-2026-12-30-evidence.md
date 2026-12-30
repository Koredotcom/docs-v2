# Evidence: inject-recalled-memory (10.7)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

## Sources

| Source | Used for |
| ------ | -------- |
| `apps/runtime/src/services/execution/prompt-builder.ts` 1105-1215, 3065-3075, 3920-4125, 4960-4975 | What enters the prompt |
| `apps/runtime/src/services/execution/prompt-memory-sections.ts`, `agent-execution-role.ts` | Broad context rule |
| `apps/runtime/src/services/execution/memory-integration.ts` | Loading |
| `abl/reference/memory-and-constraints.mdx` | `MODEL_VISIBLE` cross-check |

Harness: scratchpad `batch2/` (vitest, real `RuntimeExecutor`, in-memory FactStore, mock model and tools). Workspace packages load from `src`, not `dist`: `dist` is older than the branch head or missing. Example check: `v.probe.test.ts`.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `{{path}}` in `GOAL`, `PERSONA`, `INSTRUCTIONS`, reasoning step `GOAL` | yes | p3, p6, v | covered |
| `{{#if}}` with else in `PERSONA` | yes | p4, v | covered |
| `{{context}}` in authored text | yes; the token stays literal and a Current Context block holds all values | p4, p6; `PERSONA` tested, `GOAL` from code | covered |
| No reference: persistent values absent | yes | p3 `plain` | covered |
| `inject_context` alone | values not in prompt | p3 | covered |
| `prompt_llm` | static text, not interpolated | p6 | covered |
| `load_memory` values via full path | yes | p5 | covered |
| `RESPOND`, `CALL ... WITH` | yes | p4, p6 | covered |
| Missing value: literal in prompt, empty in `RESPOND` | yes | p4, p6 | covered |
| `MODEL_VISIBLE: false` hidden from automatic context; explicit reference sends it | yes | p4, p5, p6 | covered |
| Handoff target references its own declarations | yes | p4 | covered |
| Memory grants | yes | sibling article | linked |
| `EXECUTION` role (explicit) context | yes (code) | `prompt-builder.ts` 3937 | out of scope: does not add persistent values |
| Custom `SYSTEM_PROMPT` | gap | p6: block form not reflected in prompt; syntax not confirmed | out of scope |
| PII redaction, `SENSITIVE` | yes (code) | `redactPromptContextValuesForLLM` | linked to 10.9 |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | probes p3-p6, v (prompt captured) | covered | Mock model |
| Required companion resources identified | stored facts, caller identity | covered | none |
| Referenced variables have sources | declared persistent paths | covered | none |
| Fallback/failure behavior verified | missing value, anonymous | covered | none |
| Customer verification path defined | Verify section | covered | Studio trace view not checked |
| Production readiness checklist included | yes | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 (`PERSONA`) | section-snippet | parse + compile | pass | none | kept |
| Block 2 (`Travel_Advisor`) | full-document | parse + compile + run with and without facts; prompt captured | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` (stated in article) | kept |
| Block 3 (`load_memory`) | section-snippet | parse + compile; harness declared the path | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` | kept |
| Block 4 (`MODEL_VISIBLE`) | section-snippet | parse + compile | pass | `INERT_PERSISTENT_MEMORY_DECLARATION` | kept |

Text blocks (model prompt output) are not ABL.

## Quality scorecard

Scores set by the author before the independent review, and not rescored after it. A separate AI agent then reviewed the draft: see [Independent review](#independent-review).

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Replaced reference-doc claims with runtime results | 4 |
| Depth of conceptual explanation | 4 | None | 4 |
| Readability and usability | 4 | None | 4 |
| Coverage of examples | 4 | Ran the final blocks | 4 |
| Search and discovery quality | 4 | None | 4 |
| Completeness of workflow and failure modes | 3 | Added silent failures | 4 |
| Customer/partner self-service readiness | 4 | Explained expected warnings and caller identity | 4 |
| Scenario comprehensiveness | 4 | None | 4 |
| Article completeness | 4 | Template sections trimmed per brief | 4 |

**Gate result:** pass (self-assessed)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Parser, compiler, validators, executor, prompt builder; two existing tests. `examples/` and type files not reviewed |
| Synonyms and neighbor constructs searched? | pass | `remember`, `recall`, events, prompt sections, grants. Omnichannel recall is a separate project setting, out of scope |
| Every authoring style, alias, default identified? | fix-needed for `.agent.yaml` only | YAML-format agents not tested; stated here as a gap |
| Optional vs required distinguished? | pass | Optional properties marked |
| Reasoning-layer guidance explained? | pass | Prompt and `prompt_llm` behavior |
| Preferred pattern presented as only one? | pass | Tables list alternatives |
| Other code-supported ways not mentioned? | pass | See out-of-scope rows |
| Evidence for "all scenarios?" | pass | Map above and probes |

**Coverage verdict:** pass for ABL-format agents; YAML format not verified

## Persona simulation review

Simulated by the author before the independent review.

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Silent failures stated; runnable example | None. No live project run |
| Senior content writer | ready | Answer first; tables | None |
| Product manager/customer enablement | ready | Verify and troubleshooting | None |

## Not verified

- Live project, Studio trace view, voice, real channels, and MongoDB FactStore.
- `.agent.yaml` authoring form.
- Caller identity behavior is from `services/session/execution-owners.ts`; no real channel run.
- Custom `SYSTEM_PROMPT` templates.
- PII redaction of recalled values.

## Discrepancies and product bugs

| Item | Detail |
| ---- | ------ |
| Missing value stays literal in the prompt | `{{user.name}}` reaches the model unfilled (p4 `missing`). Likely product bug. |
| `{{context}}` token stays literal | Persona text keeps `{{context}}`; values arrive in Current Context (p4). |
| Declared persistent values not in the default prompt | Differs from the common reading of the reference ("injects ... into context"). `prompt-builder.ts` 3920-4125, `prompt-memory-sections.ts` 32. |
| Name-based redaction | A path named `user.secret` rendered as `[REDACTED]` even in an explicit reference (p4 `if`). Reference says an explicit reference places the value, subject to sensitive-value rules. |
| `inject_context` name | Loads into session values only. |

## Independent review

Date 2026-12-30. Code at `6bd99450cb5`. Own probes: scratchpad `review2/` (real `RuntimeExecutor`, in-memory FactStore, mock model).

| Finding | Severity | Fix |
| ------- | -------- | --- |
| A handoff target that declares nothing gets the caller's `user.*` values in Current Context, including paths the caller marks `MODEL_VISIBLE: false`. Declaring the path with `MODEL_VISIBLE: false` in the target hides it (r4, r5). Product security bug; needs engineering review. The evidence claim "persistent values absent without reference" holds for a single agent only. | High | Handoff and hidden-value text corrected. No exploit detail published. |
| `{{context}}` also works in `INSTRUCTIONS` (r2). | Low | Added. |
| A `RESPOND` value reaches the model as conversation history (r7). | Medium | Table cell corrected. |
| Names such as `user.api_token` render as `[REDACTED]` (r2). | Medium | Troubleshooting row added. |
