# Evidence: build-policy-qa-agent

**Date:** 2026-12-20
**Topic:** 23.8 - How to build policy Q&A over enterprise knowledge bases
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-policy-qa-agent-2026-12-20-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only)
**Workflow:** New article. Composite pattern. Ingestion and connector setup are out of scope (section 24).

## Validation harness

- `node scratchpad/h/v.mjs <files>` (`validateABL`). Files in `scratchpad/a238/`. Blocks re-extracted from the draft as `blk1`-`blk7` and revalidated. Block text equals the source files (diff clean).
- IR probe (`ir.mjs`): `searchai_binding` is `undefined` after compile. The binding is built at runtime from the tool DSL (`buildSearchAIBindingFromProps`). `kb_fast_path`, `filters`, `search_instructions`, and `business_rules` are read from the raw agent DSL by runtime overlays. The compiler does not check them.
- Not run: a live session, and a live Knowledge Base search. Runtime behavior rests on code reading and the runtime tests listed below.

## Rework validation (project tools)

- Project tool DSL blocks (3 `text` blocks) validated with `validateToolDsl`, `parseDslProperties`, and `buildSearchAIBindingFromProps` from `packages/shared/dist/tools`: valid, no errors or warnings; bindings carry `indexId`, `kbName`, `searchInstructions`, `kbFastPath`, `businessRules` as expected. Files in `scratchpad/a238/pt/`.
- Agent blocks revalidated with `validateABL` after removing binding keys: same results (0 warnings; 2 justified warnings on the supervisor set).
- Scorecard, red-team, and persona results unchanged (all 4+, pass, ready) after the rework; Grounding re-scored 4.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `packages/core/src/types/agent.ts` | `KnowledgeSettings` type exists but no parser section reads it. |
| Parser probe (`k.abl`) | `KNOWLEDGE:` gives `E105 Unknown section`. |
| `packages/compiler/src/platform/ir/schema.ts` (2765-2800) | `SearchAIBindingIR`: `indexId`, `kbName`, `searchInstructions`, `retrievalProfile`, `kbFastPath`, `modelFilters`, `businessRules`. |
| `packages/shared/src/tools/dsl-property-parser.ts` (5100-5160) | `buildSearchAIBindingFromProps`, `parseDslKbFastPath`, business rules JSON. |
| `packages/shared/src/tools/project-tool-validator.ts` (714) | `index_id` and `tenant_id` are not required in DSL. Binding comes from the project tool model field. |
| `apps/runtime/src/services/searchai-instructions-overlay.ts` and tests `kb-fast-path-agent-dsl-overlay`, `searchai-model-filters-dsl-overlay` | Per-agent `kb_fast_path`, `filters`, `search_instructions` read from the agent tool block. |
| `apps/runtime/src/services/execution/reasoning-executor.ts` (1038, 5115, 7958, 18365-18500, 18925-18960, 19331-19650) | Fast path conditions, empty-search grounding text, follow-up rewrite, `kb_fast_path` trace event. |
| `packages/shared/src/prompts/prompt-catalog.ts` (38-49) | `KB_CITATION_RULES`: cite `[N]`, never cite unrelated results, say so plainly when results do not answer. |
| `apps/runtime/src/services/search-ai/citation-visibility.ts` | Per-Knowledge-Base `citationConfig.enabled`. Stray `[N]` scrubbed when disabled. |
| `apps/runtime/src/services/search-ai/searchai-kb-tool-executor.ts` (3228-3237, 3368-3390) | Missing `query` throws. `rephrase` option on deterministic calls. |
| `apps/runtime/src/tools/load-project-tools-as-ir.ts` (942-973) | Model-visible parameter descriptions: `query`, `filters`, `queryType`. |
| `apps/runtime/src/__tests__/execution/flow-call-with-as.test.ts` (1136-1440, 1740-1800) | FLOW `CALL AS` on a `searchai` tool, `results[].title/content`, global citation index, empty result `{results: []}` suppresses citations. |
| `apps/runtime/src/__tests__/execution/reasoning-kb-fast-path.test.ts` | Multi-Knowledge-Base agents routed by tool descriptions. |
| `packages/compiler/src/platform/ir/validate-ir.ts` (2255-2360) | `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE`. |
| `examples/search-ai-strategies` | Old form (`AGENT name`, list tools). Ideas only. Not copied. |
| Reference `tools.mdx` (1037-1150) | SearchAI tool properties, `business_rules` grammar. |
| Existing articles | `build-order-return-refund-flows`, `escalate-to-human`, `design-supervisor-routing-agent`, `choose-reasoning-agent-or-flow`. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| `KNOWLEDGE:` section | no | `E105` probe | covered (concept, mistakes) |
| Agent `TOOLS:` entry plus same-name project tool holding the binding | yes | IR probe; resolver; `attachSearchAIBinding` | covered |
| Index in agent file | no (ignored) | IR probe | covered (mistake row) |
| `type: searchai` tool, model calls it | yes | compile pass; runtime tests | covered |
| `kb_fast_path: on` pre-search | yes | overlay tests; reasoning-executor conditions | covered |
| Multiple Knowledge Base tools in one agent, routed by description | yes | `reasoning-kb-fast-path` test agents | covered |
| Specialist agent per domain behind supervisor | yes | compile pass (4 files) | covered (variation) |
| FLOW `CALL` on a Knowledge Base tool, empty-result branch | yes | `flow-call-with-as` tests; compile pass | covered (variation) |
| `business_rules` (`filters`, `hide`, `boost`, `lower`; `when` kinds) | yes | reference, parser, overlay tests | covered |
| `search_instructions` | yes | binding parser | covered |
| `filters: off` | yes | overlay test | covered |
| `retrieval_profile: object-aware` | yes | `SearchAIBindingIR` | out of scope: object-style retrieval, not policy Q&A |
| Per-Knowledge-Base citations | yes | `citation-visibility.ts` | covered |
| Follow-up rewrite (fast path) | yes | reasoning-executor 18952 | covered |
| `rephrase` option on FLOW `CALL` | yes (code) | executor 3228 | gap: not documented; flow example answers one question per run |
| Human fallback by `ESCALATE` trigger or flow terminal | yes | batch 1 facts; IR escalate | covered |
| Output guardrails for grounding | yes (GUARDRAILS) | existing article | linked only |
| Ingestion, sync, freshness setup | n/a | section 24 | out of scope; checklist notes it |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading and runtime tests | covered | No live run (G1) |
| Required companion resources identified | Tools, `support_desk`, queues marked project-local | covered | None |
| Referenced variables have sources | Stated per example | covered | None |
| Fallback/failure/ambiguity behavior verified | No-answer, search failure, escalation | covered | Prompt-only trigger depends on the model; FLOW variant is the deterministic path |
| Customer verification path defined | 8-row table plus trace items | covered | None |
| Production readiness checklist included | Yes | covered | None |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 `Policy_QA_Agent` | full-document | parse + compile alone | pass | none | kept |
| Block 2 `Policy_Assistant` | full-document | parse + compile alone | pass | none | kept |
| Blocks 3-6 supervisor, HR, travel, live | full-document | parse + compile together | pass | 2 x `REQUIRED_TOOL_PARAM_WITHOUT_STRUCTURED_SOURCE` | Kept. Justified: a handoff cannot pass a typed `query`. The model writes it. Runtime throws if `query` is missing, so it cannot be optional. Documented in the article. |
| Block 7 `Policy_Flow_Agent` | full-document | parse + compile alone | pass | none | kept |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Probed `KNOWLEDGE:`, overlays, fast path conditions | 4 |
| Depth of conceptual explanation | 4 | Decision tables first | 4 |
| Readability and usability | 4 | Tables, short sections | 4 |
| Coverage of examples | 3 | Added FLOW and specialist variants | 4 |
| Search and discovery quality | 4 | Exact term `Knowledge Base` | 4 |
| Completeness of workflow and failure modes | 3 | Failure rows, troubleshooting | 4 |
| Customer/partner self-service readiness | 4 | Project-local labels | 4 |
| Scenario comprehensiveness | 3 | Variant map above | 4 |
| Article completeness | 4 | Template sections present | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | Source table |
| Searched synonyms (`searchai`, `kb_fast_path`, `knowledge`, `citation`)? | pass | Greps run |
| Aliases and defaults covered? | pass | Fast path opt-in default off; `index_id` optional in code |
| Preferred pattern sounds exclusive? | pass | Three modes and two topologies shown |
| Other code-supported way not mentioned? | fix-noted | `rephrase`, `object-aware`, guardrails only linked or listed as gap |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Fast path limits stated; warnings justified | Live run still recommended |
| Senior content writer | ready | Answer first, tables | None |
| Product manager/customer enablement | ready | Decision tables, checklist | Add ingestion link when section 24 publishes |

## Known gaps

- G1: no live session or live search run. Prompt-only escalation and model answer behavior are code-read, not observed.
- G2 closed (2026-12-20 rework): the agent-level parser drops `index_id`, `kb_name`, `retrieval_profile` silently (IR probe: no `searchai_binding`). The binding comes only from the project tool of the same name (`resolve-tool-implementations.ts`, `load-project-tools-as-ir.ts` `attachSearchAIBinding`). Project tool DSL `index_id` wins; model field `searchIndexId` is the fallback. Missing project tool: `E721` at project resolution (not from `validateABL`). Missing index: `SearchAI tool requires index_id`. Overlay (`injectSearchInstructionsIntoResolvedTools`) applies agent-entry `kb_fast_path`, `filters`, `business_rules` (replace) and `search_instructions` only when the project tool has none. Article rewritten: agent file holds signature/params; project tool holds the binding.
- G3: `business_rules` `value` conditions need a named session value. Its source was not verified.

## Doc discrepancies

- Topic text mentions "KNOWLEDGE section variants". ABL has none (`E105`). The article states this.
- Reference `tools.mdx` shows `index_id`, `kb_name`, `search_instructions`, `business_rules` on an agent-level `TOOLS:` entry. Code ignores `index_id`/`kb_name`/`retrieval_profile` there. The binding comes from the project tool. Per-agent overrides apply only to `kb_fast_path`, `filters`, `business_rules`; agent `search_instructions` applies only when the project tool has none.
- Reference `tools.mdx` lists `index_id` as required. Code (`project-tool-validator.ts`) says it is no longer required in DSL.
- Reference `tools.mdx` does not document `filters: on|off` on a Knowledge Base tool. Code and tests do.
- Reference says `kb_fast_path` is ignored for supervisors and multiple tools. Code also skips it for handoff targets, agents with `HANDOFF`/`DELEGATE`, `inline_gather`, and tools with confirmation or `ON_RESULT` actions.
- `examples/search-ai-strategies` uses an old agent syntax that no longer parses as current ABL.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
