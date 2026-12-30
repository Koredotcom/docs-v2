# Evidence: expire-memory-with-ttl (10.8)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/batch3/`. Vitest run from the scratchpad with a real `RuntimeExecutor`, `mongodb-memory-server`, the real `MongoDBFactStore`, a mock model, and mock tools. Unbuilt workspace packages resolve to `src`. Compile checks use built `packages/core` and `packages/compiler` (`blocks.mjs`). No live model, Studio, Redis, voice, or project PII settings.

## Sources

| Source | Used for |
| --- | --- |
| `packages/core/src/parser/agent-based-parser.ts:8846` | `TTL:` line is stored as text, not validated |
| `packages/core/src/parser/yaml-parser.ts:1766` | YAML `ttl` (read only, not run) |
| `packages/compiler/src/platform/ir/compiler.ts:3741` | Lowering |
| `apps/runtime/src/services/execution/memory-integration.ts:1150, 1866`, `memory-dedup.ts` | Write, TTL parse, unchanged-value skip |
| `apps/runtime/src/services/stores/mongodb-fact-store.ts:77, 350, 405, 426` | 90-day default, expiry filter, scrub |
| `apps/runtime/src/routes/internal-memory.ts:433`, `packages/shared/src/validation/parse.ts:39`, `apps/workflow-engine/src/executors/function-executor.ts:636` | Workflow TTL (read only) |
| `abl/reference/memory-and-constraints.mdx` | Cross-check |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `s`, `m`, `h`, `d`; quoted or not | yes | run: 45, 5400, 86400, 2592000 s | covered |
| No `TTL` | yes, 90 days | run: 7776000 s | covered |
| `1w`, `1y`, `30 d`, `30D`, `0s`, `30`, trailing comment | no, 90 days, no message | run | covered |
| Lowercase `ttl:` | no, `W561` | run + compile | covered |
| `TTL` under `persistent` path | no, ignored | compile: not in IR, no TTL message | covered |
| Unchanged value does not refresh | yes | run: same `expiresAt`, `memory_dedup_skipped` | covered |
| Changed value refreshes | yes | run | covered |
| `append` renews whole array | yes | run: `art.probe.ts` | covered (changed value restarts) |
| Expired: default in new session | yes | run | covered |
| Expired: loaded session keeps value | yes | run: `s2.probe.ts` live session, 3 turns | covered |
| Expired: saved again by `REMEMBER` | yes | run (with a different value); same value by code | covered |
| `execution_tree` TTL | no effect | run: no fact stored | covered |
| Workflow `memory.*.set(key, value, ttl)`, max 365d | yes | code only | covered, not run |
| Tool memory and preference writes | 90 days | code only | out of scope (90-day default stated) |
| YAML agent format | yes | code only | out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | harness | covered | No live project |
| Required companion resources identified | none | covered | none |
| Referenced variables have sources | `city` GATHER, `previous` SET, `seat` stated in snippet note | covered | none |
| Fallback/failure behavior verified | invalid TTL, expiry, default | covered | Store outage not tested |
| Customer verification path defined | Check it | covered | 60s TTL run; 2-minute wait not run (expiry forced in the database) |
| Production readiness checklist included | Before production | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Trigger snippet (top) | section-snippet | parse, compile in harness | pass | harness-only unused `seat` GATHER warning | kept |
| `Hotel_Search` | full-document | parse, compile, run: first visit, return, expired, `60s` | pass | none | kept |
| Two lifetimes | section-snippet | parse, compile in harness | pass | none | kept |

## Quality scorecard

Rescored by an independent AI agent on the current text, after the fixes, 2026-12-30.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Formats and 90-day fallback match `parseTtlToMs` and the store default. Anonymous result matches the fix probe. |
| Depth of conceptual explanation | 4 | Explains when the clock starts and what expiry means. |
| Readability and usability | 4 | Short tables. |
| Coverage of examples | 4 | Runnable agent and two-lifetime snippet. |
| Search and discovery quality | 4 | TTL, unit and symptom terms present. |
| Completeness of workflow and failure modes | 4 | Identified-caller requirement stated up front and in "Common problems". |
| Customer/partner self-service readiness | 4 | An anonymous tester can now explain "Last city: none." |
| Scenario comprehensiveness | 4 | Formats, traps and value types covered. |
| Article completeness | 4 | Has example, checks, checklist and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests inspected? | pass | Sources above. `examples/` not searched |
| Synonyms and neighbors searched? | pass | `TTL`, `expiresAt`, `parseTtl`, `retention` |
| Every authoring style and default? | pass | Trigger TTL, workflow TTL, default. YAML not run |
| Optional vs required distinguished? | pass | Quotes optional; TTL optional with default |
| Reasoning-layer guidance? | pass | Not applicable |
| Preferred pattern presented as only one? | pass | Workflow writes listed |
| Other ways not mentioned? | pass | Tool and preference writes use the default |
| Evidence for all scenarios? | pass | Scenario map and probes |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the article text.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Silent fallbacks and caller requirement stated. | None. |
| Senior content writer | ready | Answer first. | None. |
| Product manager/customer enablement | ready | Troubleshooting covers the anonymous test. | None. |

## Discrepancies and open items

| Item | Detail |
| --- | --- |
| Product bug: invalid TTL silently becomes 90 days | `memory-integration.ts:1866` returns `undefined`; `mongodb-fact-store.ts:350` applies the default. No parser, compiler, or runtime message. `1y` or `1w` shortens retention; `0s` keeps data 90 days. |
| Doc gap: 90-day default | Reference `memory-and-constraints.mdx:339` lists `TTL` default as `--`. Real default is 90 days. |
| Doc mismatch: deletion | Same line says "After expiration, the value is deleted". Expired values are filtered from reads; `get()` scrubs one, `getMany()` does not. No scheduled cleanup found, and `fact.model.ts:85` says no TTL index. Needs privacy review. |
| Product question: unchanged value | Dedup skips the write, so TTL never slides. Confirm intended. |
| Persistent-path `TTL` | Silently ignored. |

## Independent review

2026-12-30, same commit `6bd99450cb5`. Probes rerun or new in `scratchpad/review3/`. Scripted model, no live project.

| Finding | Severity | Fix |
| --- | --- | --- |
| Workflow TTL: over `365d` is clamped, invalid value throws `TTL_INVALID` (code). Draft omitted both; example key was not a full path. | Low | Row updated. |
| "Section snippet" is internal wording. | Low | Removed. |

TTL formats, 90-day fallback, unchanged-value skip, expiry and live-session behavior reproduced. `W561` reproduced by compile. Listed product bugs hold.

## Fixes after scoring

2026-12-30, commit `6bd99450cb5`. Probe `scratchpad/fix4/f.probe.ts` (real `RuntimeExecutor`, `MongoDBFactStore`, scripted model, no live project). Rescored afterwards: see the scorecard.

- Added the identified-caller requirement with a link to "Know who gets memory", and a "Common problems" row. Run: anonymous caller stored no fact and saw "Last city: none." twice.
- Applied to the review draft, `articles/` copy, and published page. No new link to unpublished pages.
