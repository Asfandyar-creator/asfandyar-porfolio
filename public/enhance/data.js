// Content access + search helpers for the enhanced layer.
// The single source of truth lives in /data/portfolio.mjs.

import { portfolio } from '../data/portfolio.mjs';

export { portfolio };

export const projects = portfolio.projects.map((p, index) => ({
  ...p,
  index,
  tags: projectTags(p),
  searchText: [
    p.name,
    p.tagline,
    p.pitch,
    p.category,
    p.year,
    p.stack.join(' '),
    p.readme.map((s) => `${s.heading} ${s.body.join(' ')}`).join(' '),
  ]
    .join(' ')
    .toLowerCase(),
}));

function projectTags(p) {
  const base = {
    'genai-sql': ['GenAI & Agents', 'Backend & Data'],
    'ppe-monitor': ['Computer Vision', 'Automation'],
    'ai-docs-pipeline': ['GenAI & Agents', 'Automation'],
    'multi-agent-sim': ['GenAI & Agents'],
    'production-backend': ['Backend & Data', 'Automation'],
  }[p.id] || ['GenAI & Agents'];
  return base;
}

export const PROJECT_TAGS = ['GenAI & Agents', 'Computer Vision', 'Backend & Data', 'Automation'];

export const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));

export const experiences = portfolio.experience.map((e, index) => ({
  ...e,
  index,
  focus: Array.isArray(e.focus) ? e.focus : experienceFocus(e.company),
  searchText: [e.company, e.role, e.when, e.domains.join(' '), e.highlights.join(' ')].join(' ').toLowerCase(),
}));

function experienceFocus(company) {
  return (
    {
      'Omega RCM Solutions': ['Backend & Infra', 'AI & LLM'],
      PeoplePerHour: ['Freelancing', 'Automation'],
      'GitHub Open Source': ['AI & LLM', 'Computer Vision'],
    }[company] || []
  );
}

export const EXPERIENCE_FOCUS = ['AI & LLM', 'Backend & Infra', 'Computer Vision', 'Freelancing', 'Automation'];

export const experienceByCompany = Object.fromEntries(experiences.map((e) => [e.company, e]));

export const owner = portfolio.meta;
export const contact = portfolio.contact;

/** Very small fuzzy-substring scorer for the palette and explorers. */
export function scoreText(query, text, { strong = 1 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return 0;
  const t = String(text || '').toLowerCase();
  if (!t) return 0;
  const words = q.split(/\s+/).filter(Boolean);
  let score = 0;
  if (t === q) score += 60;
  if (t.startsWith(q)) score += 32;
  const at = t.indexOf(q);
  if (at >= 0) score += 22 - Math.min(12, at / 12);
  let all = words.length > 0;
  let matched = 0;
  for (const w of words) {
    if (w.length < 2) {
      if (t.includes(w)) matched += 0.2;
      continue;
    }
    const i = t.indexOf(w);
    if (i >= 0) {
      matched += 1;
      score += 8 + (i === 0 || /[\s\-/(]/.test(t[i - 1]) ? 6 : 0);
    } else {
      let pos = 0;
      let ok = true;
      for (const ch of w) {
        const next = t.indexOf(ch, pos);
        if (next === -1) {
          ok = false;
          break;
        }
        pos = next + 1;
      }
      if (ok) {
        matched += 0.45;
        score += 4;
      } else {
        all = false;
      }
    }
  }
  if (all) score += 14;
  if (matched === 0) return 0;
  return score * strong + matched;
}

export function highlightMatch(text, query) {
  const raw = String(text ?? '');
  const q = String(query || '').trim();
  if (!q) return escapeHtmlLite(raw);
  const words = [...new Set(q.toLowerCase().split(/\s+/).filter((w) => w.length > 1))].sort((a, b) => b.length - a.length);
  if (!words.length) return escapeHtmlLite(raw);
  const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'ig');
  return raw
    .split(re)
    .map((part, i) => (i % 2 === 1 ? `<mark class="enh-mark">${escapeHtmlLite(part)}</mark>` : escapeHtmlLite(part)))
    .join('');
}

function escapeHtmlLite(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sectionSummary(project, pattern, count = 2) {
  const sec = project.readme.find((s) => pattern.test(s.heading));
  if (!sec) return '';
  return sec.body.slice(0, count).join(' ');
}

/** Plain-text brief used by "Copy brief" in the recruiter snapshot. */
export function buildBrief() {
  const lines = [];
  lines.push(`${owner.name} — ${owner.role}`);
  lines.push(`${owner.location} · ${contact.email} · ${contact.linkedin}`);
  lines.push(`GitHub: ${contact.github} · PeoplePerHour: ${contact.peopleperhour}`);
  lines.push(`Resume: ${location.origin}${contact.resume}`);
  lines.push('');
  lines.push('SUMMARY');
  lines.push(portfolio.bio.slice(0, 3).join(' '));
  lines.push('');
  lines.push('KEY METRICS');
  for (const s of portfolio.stats.slice(0, 4)) lines.push(`- ${s.value} ${s.label}: ${s.detail}`);
  lines.push('');
  lines.push('EXPERIENCE');
  for (const e of experiences) {
    lines.push(`- ${e.role}, ${e.company} (${e.when})`);
    for (const b of e.highlights) lines.push(`  • ${b}`);
  }
  lines.push('');
  lines.push('PROJECTS');
  for (const p of projects) {
    lines.push(`- ${p.name} — ${p.pitch} [${p.stack.join(', ')}] ${p.github}`);
  }
  lines.push('');
  lines.push('SKILLS');
  for (const g of portfolio.skills) lines.push(`- ${g.group}: ${g.items.join(', ')}`);
  lines.push('');
  lines.push('EDUCATION');
  lines.push(portfolio.education.map((e) => `${e.institution} (${e.detail})`).join('; '));
  return lines.join('\n');
}

export function buildRoleSummary(exp) {
  return [
    `${exp.role} — ${exp.company} (${exp.when})`,
    ...exp.highlights.map((b) => `• ${b}`),
    `Themes: ${exp.domains.join(', ')}`,
  ].join('\n');
}
