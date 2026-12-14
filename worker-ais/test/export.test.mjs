import test from "node:test";
import assert from "node:assert/strict";
import { convertWranglerOutput } from "../export-events.mjs";

test("exports D1 query rows with the sheet's eight columns and escaped CSV", () => {
  const result = convertWranglerOutput(JSON.stringify([{ results: [{
    timestamp_utc: "2026-12-09T00:00:00.000Z",
    event: "search",
    search_id: "search-001",
    product: "AI for Service",
    query: 'how to "search", please',
    result_count: 3,
    result_paths_or_clicked_path: '["/ai-for-service/index"]',
    site_origin: "https://docs.kore.ai",
  }] }]));
  assert.equal(result.count, 1);
  assert.match(result.csv, /^"Timestamp UTC","Event","Search ID"/);
  assert.match(result.csv, /"how to ""search"", please"/);
  assert.match(result.csv, /"https:\/\/docs\.kore\.ai"\r\n$/);
});

test("exports a header-only CSV for an empty D1 database", () => {
  const result = convertWranglerOutput(JSON.stringify([{ results: [], success: true }]));
  assert.equal(result.count, 0);
  assert.equal(result.csv.split("\r\n").length, 2);
});
