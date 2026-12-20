// Usage: node scripts/build-index.js <docs-folder> <output.json>
// Example: node scripts/build-index.js ai-for-service /tmp/out/ai-for-service.json
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const [root, outFile, artemisOutDir] = process.argv.slice(2);
if (!root || !outFile) {
  console.error('Usage: node build-index.cjs <docs-folder> <output.json> [artemis-output-folder]');
  process.exit(1);
}

const MAX_SECTION_CHARS = 2000;

// Folders with these names (at any depth) are left out of the index.
const EXCLUDE_DIRS = ['draft', 'drafts'];

// Exact paths (relative to where the script runs) left out of the index.
const EXCLUDE_PATHS = ['agent-platform/v1'];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      const rel = p.split(path.sep).join('/');
      if (
        e.name.startsWith('.') ||
        EXCLUDE_DIRS.includes(e.name.toLowerCase()) ||
        EXCLUDE_PATHS.includes(rel)
      ) return [];
      return walk(p);
    }
    return /\.mdx?$/.test(e.name) ? [p] : [];
  });
}

function parseFrontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].replace(/^["']|["']$/g, '');
  }
  return { meta, body: src.slice(m[0].length) };
}

function clean(text) {
  return text
    .replace(/```[\s\S]*?```/g, ' ') // fenced code blocks
    .replace(/^\s*(import|export)\s.*$/gm, ' ') // MDX imports/exports
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ') // MDX comments
    .replace(/<\/?[A-Za-z][^>]*>/g, ' ') // JSX/HTML tags, keep inner text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links -> text
    .replace(/[*_`>|#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const slug = (h) =>
  h.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');

const records = [];

for (const file of walk(root)) {
  const { meta, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'));
  let url = '/' + file.split(path.sep).join('/').replace(/\.mdx?$/, '');
  url = url.replace(/\/index$/, '') || '/';
  const pageTitle = meta.title || path.basename(file).replace(/\.mdx?$/, '');

  // Split into sections at ## / ### headings (ignoring headings inside code fences)
  const lines = body.replace(/```[\s\S]*?```/g, (b) => b.replace(/^#/gm, '')).split(/\r?\n/);
  let heading = '';
  let buf = [];
  const flush = () => {
    const text = clean(buf.join('\n')).slice(0, MAX_SECTION_CHARS);
    if (text || !heading) {
      records.push({
        id: records.length,
        title: pageTitle,
        heading: clean(heading),
        url: url + (heading ? '#' + slug(clean(heading)) : ''),
        text: (heading ? '' : (meta.description ? meta.description + ' ' : '')) + text,
      });
    }
    buf = [];
  };
  for (const line of lines) {
    const h = line.match(/^#{2,3}\s+(.*)$/);
    if (h) {
      flush();
      heading = h[1];
    } else {
      buf.push(line);
    }
  }
  flush();
}

const useful = records.filter((r) => r.text || r.heading);
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(useful));
console.log(`Indexed ${useful.length} sections -> ${outFile}`);

// Optional page-level feed for Artemis Custom HTTP Connector. The search index
// remains unchanged; Artemis gets one stable document per page plus a small list.
if (artemisOutDir) {
  const docsBaseUrl = (process.env.DOCS_BASE_URL || 'https://docs.kore.ai').replace(/\/$/, '');
  const pagesDir = path.join(artemisOutDir, 'pages');
  fs.rmSync(artemisOutDir, { recursive: true, force: true });
  fs.mkdirSync(pagesDir, { recursive: true });

  const pages = new Map();
  for (const record of useful) {
    const pagePath = record.url.split('#', 1)[0];
    if (!pages.has(pagePath)) {
      const id = crypto.createHash('sha256').update(pagePath).digest('hex').slice(0, 20);
      pages.set(pagePath, { id, title: record.title, url: `${docsBaseUrl}${pagePath}`, sections: [] });
    }
    if (record.heading || record.text) {
      pages.get(pagePath).sections.push(record.heading ? `## ${record.heading}\n${record.text}` : record.text);
    }
  }

  const listing = [];
  for (const page of pages.values()) {
    const document = {
      id: page.id,
      title: page.title,
      url: page.url,
      text: page.sections.join('\n\n').trim(),
    };
    fs.writeFileSync(path.join(pagesDir, `${page.id}.json`), JSON.stringify(document));
    listing.push({ id: page.id, title: page.title, url: page.url });
  }

  fs.writeFileSync(path.join(artemisOutDir, 'manifest.json'), JSON.stringify(listing));
  console.log(`Prepared ${listing.length} Artemis page documents -> ${artemisOutDir}`);
}
