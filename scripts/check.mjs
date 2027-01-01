#!/usr/bin/env node
// Zero-dependency repository hygiene checker for Asfandyar's Desk.
// Validates syntax, checks for removed legacy assets/tokens, verifies
// project demo/poster paths, checks experience HTML sync, and validates sw.js SHELL paths.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { portfolio } from '../public/data/portfolio.mjs';
import { renderExperienceNotes } from './sync-html.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '_astro') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// 1. Syntax check all source JS/MJS files (excluding minified public/_astro).
const jsFiles = [
  path.join(ROOT, 'server.mjs'),
  ...walk(path.join(ROOT, 'api')),
  ...walk(path.join(ROOT, 'server')),
  ...walk(path.join(ROOT, 'lib')),
  ...walk(path.join(ROOT, 'scripts')),
  ...walk(path.join(ROOT, 'test')),
  ...walk(path.join(ROOT, 'public')).filter((f) => /\.(m?js)$/.test(f)),
];
for (const file of jsFiles) {
  if (!fs.existsSync(file)) continue;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failures.push(`Syntax error in ${path.relative(ROOT, file)}: ${err.stderr?.toString().trim() || err.message}`);
  }
}

// 2. Ensure deleted legacy files stay gone.
const forbiddenPaths = [
  'public/RAO-MUHAMMAD-HAMZA (Resume).pdf',
  'public/headshot.jpg',
  'public/models/desk.glb',
  'public/models/couch.glb',
  'public/node_modules',
  '.opencode',
  'public/demos/bandsy.mp4',
  'public/demos/edi.mp4',
  'public/demos/mentora.mp4',
  'public/demos/naqsha.mp4',
  'public/demos/resumewesume.mp4',
];
for (const rel of forbiddenPaths) {
  if (fs.existsSync(path.join(ROOT, rel))) {
    failures.push(`Removed legacy path still exists: ${rel}`);
  }
}

// 3. Guard against previous-owner tokens reappearing in source/data files.
const scanTargets = [
  path.join(ROOT, 'server.mjs'),
  path.join(ROOT, 'package.json'),
  path.join(ROOT, 'public/index.html'),
  path.join(ROOT, 'public/manifest.webmanifest'),
  path.join(ROOT, 'public/sw.js'),
  path.join(ROOT, 'public/enhance.css'),
  ...walk(path.join(ROOT, 'server')),
  ...walk(path.join(ROOT, 'lib')),
  ...walk(path.join(ROOT, 'public/data')),
  ...walk(path.join(ROOT, 'public/enhance')),
];
const staleRe = /\b(Rao Muhammad Hamza|illeniall239|raomuhammadhamza|engrmuhammadhamza|bandsy|mentora|naqsha|resumewesume)\b/i;
for (const file of scanTargets) {
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, 'utf8');
  const match = staleRe.exec(content);
  if (match) {
    failures.push(`Stale token "${match[0]}" found in ${path.relative(ROOT, file)}`);
  }
}

// 4. Verify project poster/video assets configured in portfolio.mjs exist in public/.
for (const project of portfolio.projects) {
  for (const field of ['poster', 'video', 'videoMp4']) {
    const val = project[field];
    if (!val) continue;
    if (val.startsWith('/')) {
      const full = path.join(ROOT, 'public', val.replace(/^\/+/, ''));
      if (!fs.existsSync(full)) {
        failures.push(`Missing ${field} asset for project "${project.id}": public/${val.replace(/^\/+/, '')}`);
      }
    }
  }
}

// 5. Verify public/index.html #experience .notes matches portfolio.experience (run `npm run sync` if stale).
const indexHtml = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
const expMatch = /<section class="surface board" id="experience"[\s\S]*?<div class="notes">([\s\S]*?)<\/div><\/section>/.exec(indexHtml);
if (!expMatch) {
  failures.push('Could not locate #experience .notes block in public/index.html');
} else if (expMatch[1] !== renderExperienceNotes(portfolio.experience)) {
  failures.push('#experience .notes in public/index.html is out of sync with public/data/portfolio.mjs — run `npm run sync`');
}

// 6. Verify all service worker SHELL entries exist in public/.
const swSource = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
const shellBlock = /const SHELL = \[([\s\S]*?)\];/.exec(swSource);
if (!shellBlock) {
  failures.push('Could not parse SHELL array in public/sw.js');
} else {
  for (const m of shellBlock[1].matchAll(/'([^']+)'/g)) {
    const rel = m[1].replace(/^\/+/, '');
    if (!fs.existsSync(path.join(ROOT, 'public', rel))) {
      failures.push(`Missing sw.js SHELL asset: public/${rel}`);
    }
  }
}

if (failures.length) {
  console.error('CHECK FAILED:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log(`CHECK OK — ${jsFiles.length} JS/MJS files checked, 0 legacy paths, 0 stale tokens, demo media valid, experience board synced, sw.js shell valid.`);
