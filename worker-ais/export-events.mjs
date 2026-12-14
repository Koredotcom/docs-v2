import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function convertWranglerOutput(raw) {
  let payload;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] !== "[" && raw[i] !== "{") continue;
    try {
      payload = JSON.parse(raw.slice(i));
      break;
    } catch {
      // Wrangler may print status text before its JSON result; try the next opener.
    }
  }
  if (payload === undefined) throw new Error("Could not find JSON in the Wrangler output file");

  const required = ["timestamp_utc", "event", "search_id", "product", "query", "result_count", "result_paths_or_clicked_path", "site_origin"];
  function findRows(value) {
    if (!value || typeof value !== "object") return null;
    if (Array.isArray(value)) {
      if (value.length && value.every((item) => item && typeof item === "object" && required.every((key) => key in item))) return value;
      for (const item of value) {
        const found = findRows(item);
        if (found) return found;
      }
      return null;
    }
    for (const child of Object.values(value)) {
      const found = findRows(child);
      if (found) return found;
    }
    return null;
  }

  const rows = findRows(payload) || [];
  const headers = ["Timestamp UTC", "Event", "Search ID", "Product", "Query", "Result Count", "Result Paths / Clicked Path", "Site origin"];
  const fields = ["timestamp_utc", "event", "search_id", "product", "query", "result_count", "result_paths_or_clicked_path", "site_origin"];
  const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const csv = [headers, ...rows.map((row) => fields.map((field) => row[field] ?? ""))]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n") + "\r\n";
  return { csv, count: rows.length };
}

async function main() {
  const [inputPath, outputPath = "search-events.csv"] = globalThis.process.argv.slice(2);
  if (!inputPath) throw new Error("Usage: node export-events.mjs <wrangler-json-output> [output.csv]");
  const result = convertWranglerOutput(await fs.readFile(inputPath, "utf8"));
  await fs.writeFile(outputPath, result.csv, "utf8");
  console.log(`Exported ${result.count} events to ${outputPath}`);
}

if (globalThis.process?.argv[1] && path.resolve(globalThis.process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    globalThis.process.exitCode = 1;
  });
}
