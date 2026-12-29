#!/usr/bin/env node
// Builds openapi/crossly-rapidapi.json: a curated, deterministic slice of the Crossly seller OpenAPI spec
// sized for a marketplace listing (RapidAPI Hub). Zero dependencies, Node 22.
//   node scripts/build-spec.mjs [--spec path/to/seller.json] [--out openapi/crossly-rapidapi.json]
//   --auth-header-param  also add an explicit Authorization header parameter to each operation
//                        (fallback if RapidAPI's importer drops the bearer security scheme)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const SRC_URL = 'https://crossly.net/openapi/seller.json';
const OUT = resolve(root, opt('--out', 'openapi/crossly-rapidapi.json'));
const AUTH_PARAM = args.includes('--auth-header-param');
const MAX_SUMMARY = 60;
const MAX_OP_DESC = 600;
const MAX_SCHEMA_DESC = 300;
const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch'];

const allow = JSON.parse(readFileSync(resolve(here, 'allowlist.json'), 'utf8'));
const summaries = JSON.parse(readFileSync(resolve(here, 'summaries.json'), 'utf8')); // curated names, <= MAX_SUMMARY chars

async function loadSpec() {
  const p = opt('--spec');
  if (p) return JSON.parse(readFileSync(resolve(p), 'utf8'));
  const res = await fetch(SRC_URL, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`GET ${SRC_URL} -> HTTP ${res.status}`);
  return res.json();
}

const sortKeys = (v) => {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  }
  return v;
};
const clip = (s, n) => {
  if (typeof s !== 'string') return s;
  const t = s.replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const cut = t.slice(0, n - 1);
  const dot = cut.lastIndexOf('. ');
  return (dot > n * 0.5 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…');
};
const firstSentence = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  const m = t.match(/^(.+?[.!?])(\s|$)/);
  return clip(m && m[1].length >= 8 ? m[1] : t, n).replace(/\.$/, '');
};

// Drop vendor extensions (x-*) everywhere; RapidAPI's importer only reads a few info-level ones, added below.
function strip(v) {
  if (Array.isArray(v)) return v.map(strip);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v)) if (!k.startsWith('x-')) o[k] = strip(val);
    return o;
  }
  return v;
}
function trimDescriptions(v, inSchema = false) {
  if (Array.isArray(v)) return v.map((x) => trimDescriptions(x, inSchema));
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v)) {
      if (k === 'description' && typeof val === 'string') o[k] = clip(val, MAX_SCHEMA_DESC);
      else o[k] = trimDescriptions(val, inSchema);
    }
    return o;
  }
  return v;
}
// OpenAPI 3.0 requires `type` next to `nullable`; upstream has a few bare `{nullable:true}` (= any value). Drop the flag.
function fixNullable(v) {
  if (Array.isArray(v)) return v.map(fixNullable);
  if (v && typeof v === 'object') {
    const o = {};
    for (const [k, val] of Object.entries(v)) o[k] = fixNullable(val);
    if (o.nullable === true && o.type === undefined && !o.$ref && !o.allOf && !o.oneOf && !o.anyOf) delete o.nullable;
    return o;
  }
  return v;
}
function refsOf(v, out = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => refsOf(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, val] of Object.entries(v)) {
      if (k === '$ref' && typeof val === 'string') out.add(val);
      else refsOf(val, out);
    }
  }
  return out;
}

const upstream = await loadSpec();
const missing = [];
const paths = {};
const tagOrder = Object.keys(allow.groups);
for (const tag of tagOrder) {
  for (const entry of allow.groups[tag]) {
    const [m, p] = entry.split(' ');
    const method = m.toLowerCase();
    const src = upstream.paths?.[p]?.[method];
    if (!src) { missing.push(entry); continue; }
    const op = strip(JSON.parse(JSON.stringify(src)));
    op.tags = [tag];
    // The upstream summary doubles as a long sentence; keep it as the description when we replace it.
    const upstreamSummary = op.summary;
    op.summary = summaries[entry] || clip(firstSentence(upstreamSummary || op.description || `${m} ${p}`, MAX_SUMMARY), MAX_SUMMARY).replace(/[.…]+$/, '');
    if (summaries[entry] && upstreamSummary && !op.description) op.description = upstreamSummary;
    if (op.description) op.description = clip(op.description, MAX_OP_DESC);
    if (!op.operationId) op.operationId = method + p.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''));
    // Security is declared once at the top level (bearer).
    delete op.security;
    delete op.callbacks;
    delete op.deprecated;
    if (AUTH_PARAM) {
      op.parameters = [
        { name: 'Authorization', in: 'header', required: true,
          description: 'Bearer <your Crossly Personal Access Token> (starts with crossly_pat_).',
          schema: { type: 'string', example: 'Bearer crossly_pat_xxxxxxxx' } },
        ...(op.parameters || []),
      ];
    }
    (paths[p] ||= {})[method] = op;
    // Path-level parameters (rare) travel with the path.
    if (upstream.paths[p].parameters && !paths[p].parameters) paths[p].parameters = strip(upstream.paths[p].parameters);
  }
}
if (missing.length) {
  console.error(`ALLOW-LIST ENTRIES NOT FOUND IN THE UPSTREAM SPEC (${missing.length}):`);
  for (const m of missing) console.error('  - ' + m);
}

// Keep only referenced components (transitively).
const comps = upstream.components || {};
const keep = { schemas: {}, parameters: {}, responses: {}, requestBodies: {}, headers: {}, examples: {} };
const queue = [...refsOf(paths)];
const seen = new Set();
while (queue.length) {
  const ref = queue.pop();
  if (seen.has(ref)) continue;
  seen.add(ref);
  const m = ref.match(/^#\/components\/([^/]+)\/(.+)$/);
  if (!m) throw new Error(`Unsupported $ref ${ref}`);
  const [, kind, name] = m;
  const target = comps[kind]?.[name];
  if (!target) throw new Error(`Dangling $ref ${ref}`);
  if (!keep[kind]) keep[kind] = {};
  keep[kind][name] = strip(target);
  for (const r of refsOf(target)) queue.push(r);
}
for (const k of Object.keys(keep)) if (!Object.keys(keep[k]).length) delete keep[k];

const scheme = comps.securitySchemes?.PersonalAccessToken || { type: 'http', scheme: 'bearer' };
const components = {
  ...keep,
  securitySchemes: {
    PersonalAccessToken: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'crossly_pat_…',
      description: 'Crossly Personal Access Token (Crossly → Settings → API & developers → Personal Access Tokens). Send as "Authorization: Bearer crossly_pat_…".',
    },
  },
};
void scheme;

const doc = {
  openapi: '3.0.3',
  info: {
    title: 'Crossly',
    version: upstream.info?.version || '1.0.0',
    description:
      'Crossly is a crosslisting platform for resellers: add an item once, list it on eBay, Poshmark, Mercari, Depop, Etsy, Shopify and more, and manage inventory, orders and offers in one place. This API covers the core seller workflow: inventory, listings, orders, sales, offers, analytics, webhooks and marketplace connections. Authenticate with a Crossly Personal Access Token (crossly_pat_…) sent as a Bearer token.',
    termsOfService: 'https://crossly.net/legal/terms',
    contact: { name: 'Crossly support', email: 'support@crossly.net', url: 'https://crossly.net/docs' },
    license: { name: 'Crossly Terms of Service', url: 'https://crossly.net/legal/terms' },
    // Read by RapidAPI's Platform API / Hub importer (see LISTING.md); plain OpenAPI tools ignore them.
    'x-category': 'eCommerce',
    'x-website': 'https://crossly.net',
    'x-public': false,
  },
  externalDocs: { description: 'Full Crossly API reference (~3,300 operations)', url: 'https://crossly.net/docs' },
  servers: [{ url: 'https://crossly.net/api', description: 'Crossly API' }],
  security: [{ PersonalAccessToken: [] }],
  tags: tagOrder.map((name) => ({ name, description: allow.tagDescriptions[name] || name })),
  paths: Object.fromEntries(
    Object.keys(paths).sort((a, b) => (a < b ? -1 : 1)).map((p) => [p, paths[p]]),
  ),
  components: fixNullable(trimDescriptions(components)),
};

// Stable key order inside each object, but keep the conventional order at the top levels.
const TOP = ['openapi', 'info', 'externalDocs', 'servers', 'security', 'tags', 'paths', 'components'];
const ordered = Object.fromEntries(TOP.map((k) => [k, k === 'tags' || k === 'security' || k === 'servers' ? doc[k] : sortKeys(doc[k])]));
ordered.tags = doc.tags.map(sortKeys);
mkdirSync(dirname(OUT), { recursive: true });
const text = JSON.stringify(ordered, null, 2) + '\n';
writeFileSync(OUT, text);

const counts = {};
let ops = 0;
for (const p of Object.values(ordered.paths)) for (const [m, o] of Object.entries(p)) if (METHODS.includes(m)) { ops++; counts[o.tags[0]] = (counts[o.tags[0]] || 0) + 1; }
console.log(`Wrote ${OUT}: ${ops} operations, ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB, ${Object.keys(components.schemas || {}).length} schemas`);
console.log('By tag: ' + tagOrder.map((t) => `${t} ${counts[t] || 0}`).join(', '));
if (missing.length) process.exitCode = 3;
