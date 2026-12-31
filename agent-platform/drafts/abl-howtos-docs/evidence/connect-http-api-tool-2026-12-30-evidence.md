# Evidence: Connect an HTTP API as a tool

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.
Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch1/` (scratchpad, may be cleared). Probes p1 to p8 use the real parser, project tool resolver, compiler, executors and `RuntimeExecutor`, with a scripted model and local mock servers.
Limits: no live model, Studio UI (labels read from code), database, or external network. `examples/` was not searched. Executor unit tests were not reviewed.

## Sources

| Source | Used for |
| --- | --- |
| `packages/core/src/parser/agent-based-parser.ts:7194-7272` | Inline bindings ignored (E720) |
| `packages/shared/src/tools/resolve-tool-implementations.ts:686-692` | Match by name, E721 |
| `packages/compiler/src/platform/constructs/executors/http-tool-executor.ts:2027-2300` | Inputs, body, SSRF, response |
| `packages/compiler/src/platform/constructs/executors/tool-binding-executor.ts:1660-1680` | Smaller timeout wins |
| `packages/shared/src/tools/project-tool-validator.ts` | Required URL, unknown keys, literal secrets |
| `packages/i18n/locales/en/studio.json`, `apps/studio/src/components/tools/` | UI labels |
| `abl/how-to/handle-tool-success-and-failure.mdx` | Failure rules, retries |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Project tool plus signature | Yes | p5 full FLOW run | Intro, working example |
| Inline binding in agent | No (ignored) | p1: E720, `http_binding` error | Warning |
| Missing project tool | No | p1: E721 | Common problems |
| Path, query, auto body, template, form, none | Yes | p2 | Send inputs |
| `HEAD`, `OPTIONS`, `DELETE` send a body | Yes | p2, p5 | Note |
| Bearer, API key, custom header name | Yes | p5 | Add authentication |
| Auth profile, OAuth2, custom, SigV4, mTLS | In code or UI | Not run | Linked to 11.8 or omitted |
| JSON, text, 204, 4xx, `on_http_error: error` | Yes | p2 | Read the response |
| Timeout | Yes | p2, p5 with 400 and 500 ms | Set a timeout |
| Retries | Yes | Not run here | Linked to sibling |
| `response_headers`, idempotency header, SOAP, circuit breaker | Yes | Not run | Reference link only |
| Import from cURL | Yes | UI code only | One sentence |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Setup | UI code | Create the tool | UI not clicked through |
| Configuration and secrets | p2, p5 | Config variables, auth | Secret flag on variables not run |
| Failure handling | p2, p5 | Response, common problems | None |
| Security | p2 SSRF, p5 literal token | Warning, common problems | Product bug below |
| Testing | UI code | Check it | Test panel not run |
| Observability | Not traced | Compile warning step | Traces belong to 11.10 |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Signature only (first block) | Fragment | Same lines as `http_agent.yaml` | Pass | None | None |
| `get_order` raw form | Full tool definition | Validator, resolve, compile, p5 | Pass | None | None |
| `Order_Status` agent | Full | Parse, compile, run A100 and 404 | Pass | Parameter has no description (warning) | None |
| `create_ticket` | Full tool definition | Validate, compile, run twice | Pass | Same warning | None |
| `auth: bearer` lines | Fragment | Run inline in p5 | Pass | None | None |

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Precedence, body and encoding rules match the reviewed probes. The `FLOW` confirm sentence matches the 11.7 runs. |
| Depth of conceptual explanation | 4 | Explains signature versus project tool. Brief on why. |
| Readability and usability | 4 | Answer first, short steps, tables. |
| Coverage of examples | 4 | GET flow and POST body template were run. Inline auth is a fragment. |
| Search and discovery quality | 4 | Error texts are searchable. |
| Completeness of workflow and failure modes | 4 | Success, 4xx, missing value and URL config errors are covered. A missing variable in a header sends an empty value, which the article does not say. |
| Customer/partner self-service readiness | 4 | Studio steps are complete. Not clicked through. |
| Scenario comprehensiveness | 4 | Unrun variants are scoped out or linked. |
| Article completeness | 4 | Now has a production checklist, a check section and common problems. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

- `SUCCESS_WHEN` control: without it the 404 run still failed, because HTTP errors already count as failure. The article does not claim `SUCCESS_WHEN` is needed for 404. Its effect on a 2xx reply without `status` was shown with MCP, not HTTP.
- Text reply stays a string: p2.
- Misspelled keys: `timout` gave `HTTP_TOOL_UNKNOWN_PROPERTY`.
- The form accepting a URL that starts with `{{config.X}}` was checked in the shared validator only.

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Binding rules, path encoding and the `FLOW` confirm gap are stated. | None required. Recommended: say that a missing config variable in a header sends an empty value, with no error. |
| Senior content writer | ready | Easy to scan. | None. |
| Product manager/customer enablement | ready | Short production checklist. | None. |

## Discrepancies and open items

- **Security:** a literal bearer token in `auth_config.token` passes validation (only `W730`). `project-tool-validator.ts:977-996` checks only top-level `client_secret`, `token_url`, `bearer`. Repro: validate an HTTP tool with `auth: bearer` and `auth_config:` `token: "sk-..."` (p6 `literal`).
- **Hardening:** model-supplied arguments not in the signature reach the API body. Policy defaults to `audit` (`apps/runtime/src/config/index.ts:447`, `llm-wiring.ts:3019-3022`, `tool-binding-executor.ts:625`). Repro: `POST` tool, pass an extra argument, read the received body (p2).
- **Bug:** `HEAD` and `OPTIONS` send leftover inputs as a JSON body (`http-tool-executor.ts:2243` puts only `GET` in the query).
- **UI/schema mismatch:** timeout hint says maximum 120000; schema allows 300000.
- **Doc:** `reference/tools.mdx` shows `type`, `endpoint`, `method` inside agent `TOOLS`; these are ignored or fail.
- ~~The reference timeout statement is wrong.~~ The reference is correct. See Independent review.

## Independent review

Separate AI agent, 2026-12-30, same code commit. Own probes in `/private/tmp/claude-504/s/717735741784/scratchpad/t-review1/` (real parser, resolver, compiler, executors, `RuntimeExecutor`, scripted model, local mocks). Not run: Studio UI (read from code), a live model, a real sandbox pod. Where this section conflicts with the text above, this section is correct.

| Finding | Severity | Fix |
| --- | --- | --- |
| "The shorter timeout applies" was wrong. The tool `timeout` beat `EXECUTION.tool_timeout` in both directions, in FLOW and reasoning runs | High | Replaced with the precedence list |
| Studio creates HTTP tools with `body_mode: none` (`HttpToolWizard.tsx:106`), so a new `POST` tool sends no body. `DELETE`, `HEAD`, `OPTIONS` have no body control | High | Added step 6, fixed the input table and note |
| New Studio tools have no inline auth selector (`HttpConfigForm.tsx:1175-1184`), so the `auth: bearer` steps could not be followed | High | Lead with auth profile and a header that references a secret |
| `{{input.X}}` in the URL is not URL-encoded | High (security) | Article says to use `{order_id}` in paths |
| View Raw ABL block showed a structured return and no `body_mode` | Medium | Now `-> object` and `body_mode: none` (from the form payload and serializer, not clicked) |
| A body template sends only what it names, on any method | Medium | Added |
| A misspelled key warns at save (validator), not shown as a compile warning in the probes | Low | Reworded |

Security and product findings:

| Claim | Status | Evidence |
| --- | --- | --- |
| Literal token in `auth_config` saves | Confirmed. Validator and compiler gave no warning at all (not `W730`) | `project-tool-validator.ts:977-996`, probe `V literal` |
| Extra model arguments reach the body | Confirmed at the binding executor, not through a model loop. Default policy `audit` | `tool-binding-executor.ts:625` |
| `{{input.X}}` path value not encoded (new) | Confirmed. Endpoint `/o/{{input.order_id}}` with `../admin` requested `/admin`; `1?role=x` added a query. `{order_id}` encoded both | `http-tool-executor.ts`, endpoint `resolvePlaceholders` near 2149-2180 |
| `HEAD`/`OPTIONS` send a JSON body | Confirmed, only without `body_mode: none` | `http-tool-executor.ts`, `binding.method !== 'GET'` |
| Timeout hint 120000 vs schema 300000 | Confirmed. Runtime caps at 120000; the form accepts 300000 | `HttpConfigForm.tsx:574`, `shared-kernel/src/utils/errors.ts:14` |
| Reference: inline `type`/`endpoint` in agent is ignored or fails | Confirmed | `E720` warning, then compile error |
| Reference: tool timeout overrides `EXECUTION.tool_timeout` is wrong | Wrong. The reference is correct | `tool-timeout-policy.ts:74-91` |

## Fixes after scoring

- Added a production checklist (secrets, per-environment config variables, failure path, `confirm` or ask step).
- Said next to the `confirm:` sentence that a `FLOW` `CALL` never asks.
- No ABL changed. No new probe for this slug. The `FLOW` behavior rests on the 11.7 probes (p12, p18).
