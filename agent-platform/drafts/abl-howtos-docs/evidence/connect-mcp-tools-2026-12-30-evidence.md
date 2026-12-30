# Evidence: Connect MCP tools

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.
Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch1/` (scratchpad, may be cleared). Probes p1 to p8 use the real parser, project tool resolver, compiler, executors and `RuntimeExecutor`, with a scripted model and local mock servers.
Limits: no live model, Studio UI (labels read from code), database, or external network. `examples/` was not searched. Executor unit tests were not reviewed.

## Sources

| Source | Used for |
| --- | --- |
| `apps/studio/src/services/mcp-discovery-service.ts:132, 600-672, 825-925` | Names, import, overwrite |
| `packages/compiler/src/platform/constructs/executors/mcp-tool-executor.ts:337, 1172, 1780` | Result handling, errors, retry |
| `apps/runtime/src/services/mcp/inline-mcp-provider.ts` | Real client used in probes |
| `packages/database/src/models/mcp-server-config.model.ts:121` | Transports `http`, `sse` |
| `apps/studio/src/components/mcp/McpServerDetailPage.tsx`, `studio.json` | UI labels |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Streamable HTTP server | Yes | p3, p5 full run | Register, working example |
| SSE server | Yes | Not run | Transport step |
| Name `<server>__<tool>` | Yes | Code; p6 length limit | Name the tool |
| JSON text, plain text, `structuredContent`, `isError`, slow, no server | Yes | p3, p5 | Return table, common problems |
| Images or resources, over 100,000 characters | Yes | Code only | Return table |
| Server and tool headers | Yes | p3 server header | Not shown; reference link |
| `side_effects: false` | Yes | p6 compile; retry not run | Confirmation and retries |
| Re-import overwrites | Yes | Code only | Before production |
| UCP mode, `{{input.x}}` inputs | In code | Not tested | Out of scope |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Setup | UI code | Register and import | UI not clicked through |
| Authentication | UI code | Register step 5 | No auth type run |
| Failure handling | p3, p5 | Working example, common problems | Stopped server not run through FLOW |
| Security | Code | Confirmation section | OAuth not run |
| Testing | UI code | Check it | None |
| Change management | Code | Before production | Re-import not run |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Signature only (first block) | Fragment | Same lines as `mcp_agent.yaml` | Pass | None | None |
| Raw MCP tool | Full tool definition | Validator, resolve, compile, p5 | Pass | None | None |
| `Order_Tracking` agent | Full | Parse, compile, run `A1`, `bad`, `plain` against mock | Pass | Parameter has no description (warning) | None |
| `side_effects: false` | Fragment | Compile in p6 | Pass | None | None |

## Quality scorecard

Scored by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Result-handling table matches the reviewed runtime behavior. |
| Depth of conceptual explanation | 4 | Import and naming model are explained. Little rationale. |
| Readability and usability | 4 | Short and task-ordered. |
| Coverage of examples | 4 | Full flow example and naming example were run against a mock. |
| Search and discovery quality | 4 | Error codes and symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Failure, plain text, missing server and retry cases are covered. SSE and auth types were not run. |
| Customer/partner self-service readiness | 4 | Registration steps are complete. Not clicked through. |
| Scenario comprehensiveness | 4 | UCP mode is scoped out in evidence. The unlimited size of text replies is not mentioned. |
| Article completeness | 4 | Has checks, "Before production" and common problems. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

- Control (p7): without `SUCCESS_WHEN`, a plain text reply took the success path: "Order plain is ." `isError` still failed. The article claim holds.
- A missing server compiles with no error and fails at call time.
- The confirm warning is gone with `confirm: never` (p5).

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | States what is dropped from replies. | None required. Recommended: mention that large text replies are not shortened, and that a `FLOW` `CALL` skips `confirm`. |
| Senior content writer | ready | Clear sequence. | None. |
| Product manager/customer enablement | ready | Environment risks are listed. | None. |

## Discrepancies and open items

- **Bug:** `structuredContent` is dropped for non-UCP servers (`mcp-tool-executor.ts:1172`, `normalizeMcpResult` at `1780`). Repro: return only `structuredContent`; the agent gets `"ok"` (p3).
- **Gap:** a missing or removed MCP server compiles clean and fails only at call.
- **Risk:** re-import replaces manual edits to the project tool (`mcp-discovery-service.ts:858-877`). Read from code only.
- **Doc:** `reference/tools.mdx` lists `stdio`, `http`, `websocket` transports; the model and Studio allow `http` and `sse` only.
- **Doc:** `reference/tools.mdx` omits the `<server>__<tool>` naming and the result handling.

## Independent review

Separate AI agent, 2026-12-30, same code commit. Own probes in `/private/tmp/claude-504/s/717735741784/scratchpad/t-review1/` (real parser, resolver, compiler, executors, `RuntimeExecutor`, scripted model, local mocks). Not run: Studio UI (read from code), a live model, a real sandbox pod. Where this section conflicts with the text above, this section is correct.

| Finding | Severity | Fix |
| --- | --- | --- |
| Images or resources returning `text` and `nonTextContent` was wrong. Only the first text block is returned; with no text, the raw reply | High | Rewrote return table |
| Several text blocks: only the first is returned | High | Added, and warning updated |
| "Over 100,000 characters is shortened" was wrong. A 150,000-character text reply came back whole | High | Row removed |
| Studio has no re-import for an imported tool. The row shows only a remove icon; Import All skips imported tools | Medium | Rewrote "Before production" |
| `structuredContent` is passed through when `content` is empty | Low | Row says "with text" |
| Missing: name must start with a letter; `TOOL_RETRY_BLOCKED_NON_IDEMPOTENT`; server timeout also applies | Low | Added |

Security and product findings:

| Claim | Status | Evidence |
| --- | --- | --- |
| `structuredContent` dropped for non-UCP servers | Confirmed when text exists. The drop is in `mapMcpToolCallResult`, not `normalizeMcpResult` | `inline-mcp-provider.ts:919-948` |
| Only the first text block reaches the agent (new) | Confirmed by run | `inline-mcp-provider.ts:937-947` |
| MCP size limit bypassed for text replies (new) | Confirmed by run: `truncateMcpText` only handles arrays, the provider returns a string. Large replies reach the agent whole | `mcp-tool-executor.ts:1780`, probe `OUT big` |
| Missing server compiles clean, fails at call | Confirmed | probe `NOSERVER` |
| Re-import replaces manual edits | Confirmed in code, not run. Needs remove then import in Studio | `mcp-discovery-service.ts`, `McpServerDetailPage.tsx:327-450` |
| Reference lists `stdio`/`websocket` transports, omits naming | Unconfirmed, not rechecked | None |

`SUCCESS_WHEN` control, `side_effects: false` single retry, and the stopped-server failure path were run and hold.
