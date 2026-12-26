# Evidence: choose-handoff-history-scope (2026-12-26)

**Decision:** update-needed. Ready for approval: independent review passed. Limit: scripted model only. Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/choose-handoff-history-scope-2026-12-26-draft.md`.

**Method:** "run" = `RuntimeExecutor` on current runtime source with a scripted model; parser and compiler imported from current source for diagnostics (the runtime harness compiles with dist dated 2026-12-20; the history results matched). "code" = read only. Tests in scratchpad `h/choose-handoff-history-scope/` (m, r, s, e, v, d; after review: fx, t, w). No deployed project, no real model. Repo tests were not run or audited.

## Source files inspected

- `packages/core/src/parser/agent-based-parser.ts` (`parseHandoffHistoryBlock`, `HISTORY` shorthand, `CONTEXT.history`, `ON_RETURN`)
- `packages/core/src/diagnostics/configuration-warnings.ts`; `types/agent-based.ts` (`parseHandoffChildHistory`)
- `packages/compiler/src/platform/ir/compiler.ts` (`compileHistoryStrategy`), `validate-coordination-config.ts`
- `apps/runtime/src/services/execution/routing-executor.ts` (`resolveHistoryStrategy`, first visit, resume catch-up, remote)
- `.../execution/handoff-history-window.ts`, `types.ts` (`buildHandoffConversationHistory`, `selectMissedParentHistory`, return projection), `tool-activity-history.ts`

## Scenario and variant map (diff from 2026-11-08)

| Scenario or variant | Supported? | Evidence | Article coverage | Change |
| --- | --- | --- | --- | --- |
| Extraction call before the target's reasoning call | 1 message; earlier turns as `PRIOR CONVERSATION` reference | run, `ner-stages/stage-llm.ts` | covered | added after review |
| Router rewords the request | with history: boundary line + new text; with `none`: new text only | run | covered | added after review |
| Tool call and result in the window | count as 2; skipped together, older messages can fill the gap | run | covered | added after review |
| No matching route | router asks for detail | run | covered | added after review |
| `full`, omitted | yes | run | covered | same |
| `last_N`, block `mode`/`count` | yes; current message counts | run | covered | count rule added |
| `none` | yes; current forwarded request still delivered | run | covered | clarified |
| `last_0`, `count: 0` | yes, no earlier messages | run | covered | **changed**: `count: 0` no longer falls back to `full` |
| `CONTEXT.history` | yes | run, compile | covered | same |
| `CONTEXT.HISTORY` uppercase | ignored, warning | run | covered | new warning |
| `last_n`, `recent`, inline `{}`, negative count | default, warning | compile; run | covered | **changed**: now warned |
| `E328`, `E329`, `E330`, `E331` | error | compile | covered | `E328`, `E329` added |
| `HISTORY` in `ON_RETURN` | warning `W326` | compile | covered | new |
| `summary_only`, `auto` | yes | compile; run | linked (5.4) | same |
| Resume of waiting target | adds missed rows per strategy | run (full, last_2, last_3 with more missed than fit, none) | covered | **changed**: previously no catch-up |
| Caller keeps target replies | reasoning target: yes even with `none`, `summary_only`; FLOW prompt while waiting: no | run; return-time rule for `summary_only` is code | covered, cautious | **changed**: old claim wrong for reasoning targets |
| `child_history: full` | yes | run (one path), compile | linked | new |
| Newest unit larger than the count | no earlier messages | code (`tool-activity-history.ts` ~559); not reproduced on a first visit | covered | restored |
| `full` adds descendant customer turns, skips sensitive-gather children | yes | code | covered | same |
| Remote targets: same window; `full` without descendant turns; redaction | yes | code | covered | changed |
| Project default | schema only, no product surface found | code | one clause | same |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | run | covered | real-model check open |
| Companion resources | router and 3 specialists defined | covered | none |
| Variable sources | specialists gather their own | covered | none |
| Failure behavior | warnings, errors; no-route clarification and ended conversation (run) | covered (added after review) | none |
| Verification path | first model call in trace | covered | not run in a deployed project |
| Production checklist | yes | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Published router | full-document | run | **fail**: `order_status` and `return_item` routes never fire; the router never captures `order_id` | none at compile | replaced |
| Draft router + 3 specialists | full-document | parse, compile; run all 3 routes, missing order number, reworded request, next message, no match | pass | none | returns agent now requires `order_id`; reply texts claim only what happens |
| `CONTEXT` snippet | section-snippet | swapped into router; compile | pass | none | removed `order_id` condition |

After a specialist completes, the next message returns "This conversation has been completed." (expected for `RETURN: false` with `COMPLETE`).

## Quality scorecard

Initial = independent review of the first draft (FAIL). Final = independent rescore of the fixed draft (PASS). Pass mark is 4.

| Criterion | Initial score (independent) | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 4 | Verification matches the calls in the trace | 4 |
| Depth of conceptual explanation | 4 | Rewording and tool-call counting | 4 |
| Readability and usability | 4 | No change needed | 4 |
| Coverage of examples | 3 | Returns agent requires `order_id` | 4 |
| Search and discovery quality | 4 | Warning codes, new symptom | 4 |
| Completeness of workflow and failure modes | 3 | No-match, ended conversation, fallback item, fixed steps | 4 |
| Customer/partner self-service readiness | 3 | Correct trace call; no broken reply | 4 |
| Scenario comprehensiveness | 4 | Newest-pair edge | 4 |
| Article completeness | 4 | "Why it happens" column restored | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass with limit | Repo tests and examples not re-audited. |
| Synonyms and neighbors searched? | pass | `history`, `child_history`, `ON_RETURN`, `summary_only`, `auto`, remote, resume. |
| All styles, aliases, defaults, fallbacks? | pass | Variant map. |
| Optional vs required separated? | pass | `HISTORY` optional; default stated. |
| Reasoning guidance explained? | pass | Not applicable to `HISTORY`. |
| Preferred pattern not presented as only? | pass | Alternatives listed. |
| Another supported way omitted? | pass | `summary_only`, `auto` linked to 5.4. |
| Evidence for completeness? | pass | Variant map. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Runnable examples; counting, resume and caller behavior covered | None blocking. Optional: note that extraction may quote earlier turns |
| Senior content writer | ready | Answer first; scannable tables; searchable symptoms | None blocking. Optional: tighten the "Tool calls stay whole" bullet |
| Product manager/customer enablement | ready | Clear route choice, failure behavior, checklist | None blocking. Optional: say how to compile |

## Known gaps and notes

- Unverified: real-model routing, rewording and extraction; newest-pair edge; sensitive-child exclusion; remote targets; realtime voice history handling; Studio trace labels.
- Review findings not applied: frontmatter (the `articles/` file has none; publishing adds it to the `.mdx`); a Studio validate command (none verified, the step says "Compile").
- Bug (product/docs): a `SUPERVISOR` with `GATHER` in this shape never captured `order_id`, so `WHEN ... IS SET` routes stay closed. Sibling drafts of `pass-fields-between-agents` and `pass-summary-during-handoff` use the same shape; check them.
- Possible bug: parser warnings mask the value as `[unsupported authored value]`, which hides which value was wrong.
- Possible bug: with `summary_only`, the caller's history still held the waiting target's reply.
