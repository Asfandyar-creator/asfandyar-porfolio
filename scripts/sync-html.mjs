#!/usr/bin/env node
// Syncs the #experience .notes cards in public/index.html from public/data/portfolio.mjs.
// Run `npm run sync` after adding/editing/removing experience entries.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { portfolio } from '../public/data/portfolio.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX_PATH = path.join(ROOT, 'public/index.html');

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderExperienceNotes(items) {
  return items
    .map((item) => {
      const color = item.color || '#2ee6c5';
      const bullets = (item.highlights || []).map((line) => `<li>${esc(line)}</li>`).join('');
      return `<article class="note" data-color="${esc(color)}"><span class="pin"></span><h3>${esc(item.company)}</h3><p class="role">${esc(item.role)}</p><p class="when">${esc(item.when)}</p><ul>${bullets}</ul></article>`;
    })
    .join('');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const html = fs.readFileSync(INDEX_PATH, 'utf8');
  const re = /(<section class="surface board" id="experience"[\s\S]*?<div class="notes">)([\s\S]*?)(<\/div><\/section>)/;
  if (!re.test(html)) {
    console.error('Could not locate #experience .notes block in public/index.html');
    process.exit(1);
  }
  const updated = html.replace(re, `$1${renderExperienceNotes(portfolio.experience)}$3`);
  fs.writeFileSync(INDEX_PATH, updated, 'utf8');
  console.log(`Synced ${portfolio.experience.length} experience card(s) to public/index.html.`);
}
