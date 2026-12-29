#!/usr/bin/env node
// Structural checks on openapi/crossly-rapidapi.json. Zero dependencies. Exits 1 on any failure.
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = resolve(root, process.argv[2] || 'openapi/crossly-rapidapi.json');
const allow = JSON.parse(readFileSync(resolve(root, 'scripts/allowlist.json'), 'utf8'));
const doc = JSON.parse(readFileSync(file, 'utf8'));
const MAX_BYTES = 2 * 1024 * 1024; // our own budget; RapidAPI publishes no import limit
const MIN_OPS = 40, MAX_OPS = 70, MAX_SUMMARY = 60;
const errors = [];
const err = (m) => errors.push(m);

if (!/^3\.0\.\d+$/.test(doc.openapi)) err(`openapi must be 3.0.x, got ${doc.openapi}`);
if (statSync(file).size > MAX_BYTES) err(`file is ${statSync(file).size} bytes, over ${MAX_BYTES}`);
if (JSON.stringify(doc.servers) !== JSON.stringify([{ url: 'https://crossly.net/api', description: 'Crossly API' }])) err('servers must be exactly https://crossly.net/api');
if (!doc.components?.securitySchemes?.PersonalAccessToken || doc.components.securitySchemes.PersonalAccessToken.scheme !== 'bearer') err('bearer security scheme missing');
if (!doc.security?.some((s) => 'PersonalAccessToken' in s)) err('top-level security must require PersonalAccessToken');

const allowed = new Map();
for (const [tag, list] of Object.entries(allow.groups)) for (const e of list) allowed.set(e, tag);
const tagNames = new Set((doc.tags || []).map((t) => t.name));
for (const t of Object.keys(allow.groups)) if (!tagNames.has(t)) err(`tag ${t} not declared`);

const refs = [];
const walk = (v) => {
  if (Array.isArray(v)) v.forEach(walk);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === '$ref') refs.push(x); else walk(x); }
};
walk(doc);
for (const r of new Set(refs)) {
  const m = r.match(/^#\/(.+)$/);
  if (!m) { err(`non-local $ref ${r}`); continue; }
  let cur = doc;
  for (const seg of m[1].split('/')) cur = cur?.[seg.replace(/~1/g, '/').replace(/~0/g, '~')];
  if (cur === undefined) err(`unresolved $ref ${r}`);
}
// Unused components would mean the build is not minimal.
const used = new Set(refs);
for (const [kind, group] of Object.entries(doc.components || {})) {
  if (kind === 'securitySchemes') continue;
  for (const name of Object.keys(group)) if (!used.has(`#/components/${kind}/${name}`)) err(`unreferenced component ${kind}/${name}`);
}

const ids = new Set();
let ops = 0;
const seen = new Set();
for (const [p, item] of Object.entries(doc.paths || {})) {
  for (const [m, op] of Object.entries(item)) {
    if (m === 'parameters') continue;
    ops++;
    const key = `${m.toUpperCase()} ${p}`;
    seen.add(key);
    if (!allowed.has(key)) err(`${key}: not in the allow-list`);
    if (!op.operationId) err(`${key}: no operationId`); else if (ids.has(op.operationId)) err(`${key}: duplicate operationId ${op.operationId}`); else ids.add(op.operationId);
    if (!op.summary) err(`${key}: no summary`); else if (op.summary.length > MAX_SUMMARY) err(`${key}: summary over ${MAX_SUMMARY} chars`);
    if (!op.tags?.length) err(`${key}: no tag`); else if (allowed.get(key) && op.tags[0] !== allowed.get(key)) err(`${key}: tag ${op.tags[0]} != ${allowed.get(key)}`);
    if (!Object.keys(op.responses || {}).some((c) => /^2\d\d$/.test(c))) err(`${key}: no 2xx response`);
    for (const k of Object.keys(op)) if (k.startsWith('x-')) err(`${key}: vendor extension ${k}`);
  }
}
for (const key of allowed.keys()) if (!seen.has(key)) err(`allow-list entry missing from output: ${key}`);
if (ops < MIN_OPS || ops > MAX_OPS) err(`operation count ${ops} outside ${MIN_OPS}-${MAX_OPS}`);

if (errors.length) {
  console.error(`validate: ${errors.length} problem(s)`);
  for (const e of errors.slice(0, 60)) console.error('  - ' + e);
  process.exit(1);
}
console.log(`validate: OK (${ops} operations, ${(statSync(file).size / 1024).toFixed(0)} KB, ${new Set(refs).size} refs)`);
