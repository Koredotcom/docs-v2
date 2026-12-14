const MAX_BODY_BYTES = 4096;
const MAX_QUERY_CHARS = 200;
const MAX_RESULTS = 100;
const PRODUCT_PREFIXES = {
  "AI for Service": "/ai-for-service/",
  "AI for Work": "/ai-for-work/",
};

function corsHeaders(origin, allowedOrigins) {
  if (!origin || !allowedOrigins.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(status, payload, origin, allowedOrigins) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders(origin, allowedOrigins),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function redactQuery(query) {
  return String(query || "")
    .trim()
    .slice(0, 300)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]")
    .replace(/\b(?:\+?\d[\d\s().-]{6,}\d)\b/g, "[redacted number]")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[redacted ip]")
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}(?:\.[A-Za-z0-9_-]{5,})?\b/g, "[redacted token]")
    .replace(/\b(?:api[_ -]?key|token|password|secret)\s*[:=]\s*[^\s,;]+/gi, "[redacted credential]")
    .slice(0, MAX_QUERY_CHARS);
}

function validPath(value) {
  if (typeof value !== "string" || value.length > 500 || !value.startsWith("/")) return null;
  try {
    const parsed = new URL(value, "https://docs.kore.ai");
    const isDocsPath = Object.values(PRODUCT_PREFIXES).some((prefix) => parsed.pathname.startsWith(prefix));
    if (parsed.origin !== "https://docs.kore.ai" || !isDocsPath) return null;
    return parsed.pathname + parsed.hash;
  } catch {
    return null;
  }
}

function normalizeEvent(event, origin) {
  if (!event || typeof event !== "object" || Array.isArray(event)) return null;
  if (event.type !== "search" && event.type !== "click") return null;
  if (typeof event.search_id !== "string" || event.search_id.length < 8 || event.search_id.length > 100) return null;
  const prefix = PRODUCT_PREFIXES[event.product];
  if (!prefix) return null;
  const timestamp = new Date().toISOString();

  if (event.type === "search") {
    const query = redactQuery(event.query);
    if (query.length < 2) return null;
    const resultCount = Number(event.result_count);
    if (!Number.isInteger(resultCount) || resultCount < 0 || resultCount > MAX_RESULTS) return null;
    const resultPaths = Array.isArray(event.top_results)
      ? event.top_results.slice(0, 5).map((path) => validPath(path)).filter(Boolean)
      : [];
    return [timestamp, "search", event.search_id, event.product, query, resultCount, JSON.stringify(resultPaths), origin];
  }

  const clickedPath = validPath(event.clicked_path);
  if (!clickedPath) return null;
  return [timestamp, "click", event.search_id, event.product, "", "", clickedPath, origin];
}

async function storeEvent(row, env) {
  if (!env.SEARCH_EVENTS_DB) throw new Error("D1 binding is missing");
  const sql = `INSERT INTO search_events
    (timestamp_utc, event, search_id, product, query, result_count, result_paths_or_clicked_path, site_origin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
  await env.SEARCH_EVENTS_DB.prepare(sql).bind(
    row[0], row[1], row[2], row[3], row[4], row[5] === "" ? null : row[5], row[6], row[7],
  ).run();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const allowedOrigins = (env.ALLOWED_ORIGINS || "https://docs.kore.ai")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);

    if (request.method === "OPTIONS") {
      if (!allowedOrigins.includes(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin, allowedOrigins) });
    }
    if (!allowedOrigins.includes(origin)) return new Response("Forbidden", { status: 403 });
    if (request.method !== "POST") return jsonResponse(405, { error: "method not allowed" }, origin, allowedOrigins);
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") || "")) {
      return jsonResponse(415, { error: "application/json required" }, origin, allowedOrigins);
    }

    const rateLimit = await env.SEARCH_ANALYTICS_LIMITER.limit({ key: origin });
    if (!rateLimit.success) {
      return jsonResponse(429, { error: "rate limit exceeded" }, origin, allowedOrigins);
    }

    const declaredLength = Number(request.headers.get("Content-Length") || 0);
    if (declaredLength > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: "event is too large" }, origin, allowedOrigins);
    }
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return jsonResponse(413, { error: "event is too large" }, origin, allowedOrigins);
    }
    let event;
    try {
      event = JSON.parse(body);
    } catch {
      return jsonResponse(400, { error: "invalid JSON" }, origin, allowedOrigins);
    }
    const row = normalizeEvent(event, origin);
    if (!row) return jsonResponse(400, { error: "invalid event" }, origin, allowedOrigins);

    try {
      await storeEvent(row, env);
    } catch (error) {
      console.error("Search analytics insert failed:", error instanceof Error ? error.message : "unknown error");
      return jsonResponse(502, { error: "collector unavailable" }, origin, allowedOrigins);
    }
    return new Response(null, { status: 204, headers: corsHeaders(origin, allowedOrigins) });
  },
};
