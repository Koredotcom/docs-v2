import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const allowedOrigin = "https://docs.kore.ai";
const inserted = [];
const env = {
  ALLOWED_ORIGINS: `${allowedOrigin},https://koreai-ai-for-service-dev.mintlify.app`,
  SEARCH_ANALYTICS_LIMITER: { limit: async () => ({ success: true }) },
  SEARCH_EVENTS_DB: {
    prepare(sql) {
      return {
        bind(...values) {
          return { run: async () => { inserted.push({ sql, values }); return { success: true }; } };
        },
      };
    },
  },
};

test("preflight accepts the docs origin", async () => {
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "OPTIONS",
    headers: { Origin: allowedOrigin },
  }), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), allowedOrigin);
});

test("preflight accepts the staging origin", async () => {
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "OPTIONS",
    headers: { Origin: "https://koreai-ai-for-service-dev.mintlify.app" },
  }), env);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://koreai-ai-for-service-dev.mintlify.app");
});

test("rejects requests from a different origin", async () => {
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "POST",
    headers: { Origin: "https://attacker.example", "Content-Type": "application/json" },
    body: JSON.stringify({ type: "search" }),
  }), env);
  assert.equal(response.status, 403);
});

test("rejects malformed events before calling D1", async () => {
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "POST",
    headers: { Origin: "https://koreai-ai-for-service-dev.mintlify.app", "Content-Type": "application/json" },
    body: JSON.stringify({ type: "search", search_id: "verification-001", product: "AI for Service", query: "x", result_count: 0 }),
  }), env);
  assert.equal(response.status, 400);
});

test("rejects an event when the site-origin rate limit is exceeded", async () => {
  const limitedEnv = {
    ...env,
    SEARCH_ANALYTICS_LIMITER: { limit: async () => ({ success: false }) },
  };
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "POST",
    headers: { Origin: allowedOrigin, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "search" }),
  }), limitedEnv);
  assert.equal(response.status, 429);
});

test("redacts identifiers, filters paths, and stores a valid event in D1", async () => {
  inserted.length = 0;
  const response = await worker.fetch(new Request("https://collector.example/collect", {
    method: "POST",
    headers: { Origin: "https://koreai-ai-for-service-dev.mintlify.app", "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "search",
      search_id: "verification-001",
      product: "AI for Work",
      query: "how to contact alice@example.com",
      result_count: 2,
      top_results: ["/ai-for-work/security/sso", "https://external.example/fake"],
    }),
  }), env);

  assert.equal(response.status, 204);
  assert.equal(inserted.length, 1);
  assert.match(inserted[0].sql, /INSERT INTO search_events/);
  const values = inserted[0].values;
  assert.match(values[0], /^\d{4}-\d\d-\d\dT.*Z$/);
  assert.equal(values[1], "search");
  assert.equal(values[4], "how to contact [redacted email]");
  assert.equal(values[5], 2);
  assert.equal(values[3], "AI for Work");
  assert.equal(values[7], "https://koreai-ai-for-service-dev.mintlify.app");
  assert.deepEqual(JSON.parse(values[6]), ["/ai-for-work/security/sso"]);
});
