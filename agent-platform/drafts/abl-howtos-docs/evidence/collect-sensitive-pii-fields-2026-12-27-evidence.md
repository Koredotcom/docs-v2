# Evidence: collect-sensitive-pii-fields (2026-12-27)

Code: hotfix_Artemis_1.11.2 (db320f30555). Draft: `reviews/collect-sensitive-pii-fields-2026-12-27-draft.md`.
"run" = real `RuntimeExecutor` from source, scripted model, stubbed tool. Each run searched model requests (system, messages, tools), traces, events, replies, stream chunks, histories, session values, and captured runtime logs. "code" = read only.
Author runs set protection by session environment only. That is not how a new project resolves it; see Independent review. No database, custom patterns, real model, or Studio UI.

## Source files inspected

- `apps/runtime/src/services/execution/`: `response-boundary.ts`, `sensitive-trace-values.ts`, `sensitive-history-lineage.ts`, `transient-cleanup.ts`, `reasoning-executor.ts` (PII and cleanup paths), `pii-tool-execution.ts`, `pii-llm-redaction.ts`.
- `apps/runtime/src/services/pii/`: `session-pii-context.ts`, `tokenize-for-storage.ts`, `effective-pii-policy.ts`, `expected-pii-reply.ts`.
- `packages/compiler/src/platform/security/sensitive-display.ts`; `ir/compiler.ts` (entity `sensitive` inheritance); `packages/core/src/parser/agent-based-parser.ts` (searched).
- Tests read: `ablp-5974-sensitive-customer-turn-redaction`, `ablp-5940-pii-cross-agent-context`. Run: `transient-cleanup` 15/15 pass; `ablp-5974` and `pii-pattern-ref-unresolved` did not load (package resolution).
- Examples: searched `examples/` for `sensitive: true`; no match. `pci-secure-input-demo` not run.
- Docs cross-check: `agent-platform/pii-protection.mdx` (Studio path).

## Independent review (production wiring)

Harness: project `pii_redaction` config injected with `setProcessPIIPolicySource`, `tenantId`/`projectId` set, so `refreshSessionPIIContext` and `resolveScrubPII` ran as in production. Traces passed the central trace handler. Checked stored `TraceStore` events and the Studio read rendering. Model mock sits at `llmClient`; redaction happens before it (code). Configs: new project (on, built-ins `[]`), all built-ins on, off, `redact_input: false`.

| Claim | Result |
| --- | --- |
| Extraction model gets raw PIN and ID digits with protection on | Confirmed in all four configs |
| Reasoning agent's model gets raw PIN with protection on | Confirmed |
| Traces not always masked | Confirmed, stored and Studio view: off (`dsl_call`, `dsl_respond`); on, reasoning agent (`llm_call`, `ner_stage_llm`); on, `FLOW`, tool error quoting the PIN (`error_handler_resolved`) |
| New project defaults | `project-service.ts` seeds `enabled_builtins: []`; the model adds `enabled`, `redact_input`, `redact_output` true (code). Draft's per-environment default was wrong for new projects |
| Rejected reply raw | Confirmed in history and session state |
| Top-level `GATHER` written as a list | Compiles with no error or warning and yields zero fields (run) |

## Scenario and variant map

Diff is against the 2026-11-08 map (source reading only).

| Scenario or variant | Supported? | Evidence | Change | Article coverage |
| --- | --- | --- | --- | --- |
| `FLOW` GATHER, sensitive fields, `CALL` | yes | run | now primary | covered |
| Reasoning GATHER | yes | run | risks were missed | covered |
| `sensitive: true`; `True` reads false | yes | run | confirmed | covered |
| `redact`, `mask`, `replace` in traces | yes | run | not in replies | covered |
| `mask` with protection on masks the token | yes | run | new | covered |
| Unknown display value compiles | yes | run (`MASK`) | "shows raw" not seen in traces | covered |
| `mask_config`: camelCase, one-line | yes | run (parser) | `W170` not seen; parser warning | covered |
| `pii_type`, `pii_pattern_ref` | yes | code | unchanged | covered |
| `transient` | gap | run: value kept | was "yes" | covered as unreliable |
| Vault token only with protection on | yes | run | confirmed | covered |
| Model receives raw value | yes | run | was understated | covered |
| Rejected input stays raw | yes | run, `FLOW` on/off and reasoning | new | covered |
| Loop back or `CLEAR` leaves raw | yes | run, on | new | covered |
| `RESPOND` with the value | yes | run | contradicts old claim | covered |
| `password`/`passcode` alone | partial | run (`passcode`) | traces also redacted | covered |
| `entity_ref` inheritance | yes | code | unchanged | covered |
| Handoff with `RETURN: true` | yes | run, on: no raw in parent history | general claim dropped | out of scope |
| `SECURE_INPUT` | yes | code | claims dropped | named only |
| Confirmation prompts use `sensitive_display` | yes | code (`tool-confirmation.ts`) | new | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | Scripted model; no live project |
| Companion resources identified | `verify_identity` marked as yours | covered | none |
| Variables have sources | Stated under example | covered | none |
| Failure behavior verified | Bad format, `verified: false`, tool error | covered | Retry exhaustion not solved |
| Customer verification path | 7 steps | covered | Not run in Studio |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 (new `FLOW` IdentityVerifier) | full-document | parse + compile; run: success, one-by-one, all at once, bad format, reject, tool error, on/off, handoff | pass | none | replaces both |
| Published block 1 (reasoning) | full-document | parse + compile + run | compiles; can finish without tool call; `transient` kept value | none | removed |
| Published block 2 (PinVerification) | full-document | parse + compile + run | compiles; stuck after failed check; raw PIN in history | none | removed |

## Product and engineering findings

All run unless marked.

1. Protection on: the current reply reaches the main reasoning model raw when no recognizer detects it (6-digit passcode, 4-digit ID), despite `sensitive: true`.
2. Protection on, reasoning, all values in the first message: `llm_call` trace held raw PIN and ID digits.
3. Protection off: `dsl_call` trace params are raw for `sensitive: true` fields.
4. Protection off: `RESPOND "{{field}}"` returns `[redacted]` but the stream chunk, `dsl_respond` trace, `message.agent` event, and history get the raw value.
5. Rejected and looped-back sensitive replies are saved raw in history.
6. `FLOW` `ELSE ... THEN: <same gather step>`: after a second reply the tool is never called again; the prompt asks for the account number only.
7. `transient: true` did not remove the value when `COMPLETE` ended a reasoning agent.
8. `mask` with protection on masks the vault token string.
9. `sensitive: True` silently disables all protection.
10. `max_retries: 3` did not stop after six rejected PINs.
11. A top-level `GATHER` written as a list compiles to no fields, silently. Nothing is protected.
12. A tool error that quotes a sensitive value is traced raw with protection on.
13. After looping back without `CLEAR`, a later `CALL` sent an earlier, stale PIN.
14. New projects have every built-in PII pattern off, so a reasoning agent's model also receives emails unredacted.

## Quality scorecard

Scored by the independent reviewer. Initial = author draft as received.

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | Project defaults corrected; production wiring run | 4 |
| Depth of conceptual explanation | 4 | Stated when not to collect in chat | 4 |
| Readability and usability | 4 | Kept | 4 |
| Coverage of examples | 4 | Kept | 4 |
| Search and discovery quality | 4 | Troubleshooting rows | 4 |
| Completeness of workflow and failure modes | 3 | Tool error and list-form leaks added | 4 |
| Customer/partner self-service readiness | 3 | Correct setup step | 4 |
| Scenario comprehensiveness | 3 | Built-in pattern default, `GATHER` syntax | 4 |
| Article completeness | 4 | Kept | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| 1. Parser, type, compiler, runtime, tests, examples inspected? | pass | Listed above. Types read through IR output, not the AST file. Two tests did not load. |
| 2. Synonyms and neighboring constructs searched? | pass | `sensitive`, `redact`, `mask`, `transient`, `tokenize`, `SECURE_INPUT`, `pii_pattern_ref`, `password`, `passcode`, handoff. |
| 3. Every authoring style, alias, default, fallback identified? | pass | `true`/`yes`, `FLOW` and top-level GATHER (map only), entity inheritance, default `redact`, pattern fallback, new-project PII defaults. |
| 4. Optional helpers separated from required configuration? | pass | `sensitive` and project setting vs display settings. |
| 5. Free-form reasoning guidance explained where supported? | pass | "Reasoning agent" section. No prompt wording protects the value. |
| 6. Preferred pattern not presented as the only one? | pass | Reasoning GATHER stated as supported, with risks. |
| 7. Another supported way omitted? | pass | `SECURE_INPUT` named and scoped out. Project PII patterns linked, not run. Tool-level PII access settings not covered. |
| 8. Evidence for "all scenarios considered"? | pass | Variant map and findings. Code-only rows are marked. |

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Destination table matches production wiring | Live check with a database, real model, and custom patterns |
| Senior content writer | ready | Answer first; limits before steps | none |
| Product manager/customer enablement | ready | Clear stop rule for compliance | Engineering review of findings before go-live |

Accepted findings (fixed in draft): wrong default for new projects; missing built-in pattern default; list-form `GATHER`; tool error in traces; reasoning traces include extraction traces; rejected values also in session state.

## Unverified

- Custom and `pii_pattern_ref` patterns, output redaction settings, projects with built-in patterns off.
- Persisted trace and message stores, which may scrub more. Real models. Voice.
