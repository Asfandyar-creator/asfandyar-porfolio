// Career explorer: the pinboard, unfolded into a searchable timeline with
// focus filters, role summaries, copy + AI hooks and links to the snapshot/CV.

import {
  $, $$, h, icon, toast, copyText, openLayer, closeLayerById, isTopLayer, layerStack,
  isEditableTarget, prefs, store,
} from './core.js';
import {
  experiences, EXPERIENCE_FOCUS, portfolio, contact, scoreText, highlightMatch, buildRoleSummary,
} from './data.js';
import { openAssistant } from './assistant.js';
import { openSnapshot } from './snapshot.js';

const LAYER_ID = 'career';

const C = {
  query: '',
  filter: 'All',
  refs: null,
};

function layer() {
  return layerStack.find((l) => l.id === LAYER_ID) || null;
}

function filtered() {
  let list = experiences;
  if (C.filter !== 'All') list = list.filter((e) => e.focus.includes(C.filter));
  const q = C.query.trim();
  if (q) {
    list = list
      .map((e) => ({
        e,
        score:
          scoreText(q, `${e.company} ${e.role}`, { strong: 2 }) +
          scoreText(q, e.domains.join(' '), { strong: 1.1 }) +
          scoreText(q, e.highlights.join(' '), { strong: 0.8 }),
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.e.index - b.e.index)
      .map((x) => x.e);
  }
  return list;
}

function hl(text, tag = 'span', cls = '') {
  const q = C.query.trim();
  const props = { class: cls || undefined };
  if (q) props.html = highlightMatch(text, q);
  else props.text = text;
  return h(tag, props);
}

function matchText(exp, text, cls) {
  return hl(text, 'span', cls);
}

function renderChips() {
  const refs = C.refs;
  if (!refs) return;
  const defs = [{ key: 'All', label: 'All roles', count: experiences.length }, ...EXPERIENCE_FOCUS.map((f) => ({ key: f, label: f }))];
  refs.chips.replaceChildren(
    ...defs.map((d) => {
      const count = d.key === 'All' ? experiences.length : experiences.filter((e) => e.focus.includes(d.key)).length;
      return h(
        'button',
        {
          type: 'button',
          class: 'enh-chip',
          attrs: { 'aria-pressed': String(C.filter === d.key) },
          on: {
            click: () => {
              C.filter = d.key;
              renderChips();
              renderList();
            },
          },
        },
        d.label,
        h('span', { class: 'enh-chip__count', text: String(count) }),
      );
    }),
  );
}

function buildRoleCard(exp) {
  const current = exp.current;
  const askBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small enh-btn--soft',
    html: `${icon('sparkle', 14)}<span>Ask Desk AI about this role</span>`,
    on: {
      click: () => {
        closeLayerById(LAYER_ID, 'ask');
        setTimeout(() => openAssistant(`Tell me about ${exp.company}`), 80);
      },
    },
  });
  const copyBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small enh-btn--ghost',
    html: `${icon('copy', 14)}<span>Copy role summary</span>`,
    on: {
      click: async (e) => {
        const ok = await copyText(buildRoleSummary(exp));
        toast(ok ? `${exp.company} role copied` : 'Could not copy the role summary', { type: ok ? 'ok' : 'error', duration: 2000, key: 'career-copy' });
        if (ok) {
          const btn = e.currentTarget;
          btn.innerHTML = `${icon('check', 14)}<span>Copied</span>`;
          setTimeout(() => {
            if (btn.isConnected) btn.innerHTML = `${icon('copy', 14)}<span>Copy role summary</span>`;
          }, 1500);
        }
      },
    },
  });

  return h(
    'article',
    { class: `enh-career__card${current ? ' is-current' : ''}`, dataset: { company: exp.company } },
    h('span', { class: 'enh-career__dot', attrs: { 'aria-hidden': 'true' } }),
    h(
      'header',
      { class: 'enh-career__cardhead' },
      h(
        'div',
        { class: 'enh-career__titles' },
        h('h3', { class: 'enh-career__company' }, hl(exp.company, 'span'), current ? h('span', { class: 'enh-badge enh-badge--live' }, h('i', { attrs: { 'aria-hidden': 'true' } }), 'Current') : null),
        h('p', { class: 'enh-career__role' }, hl(exp.role, 'span')),
      ),
      h('p', { class: 'enh-career__when' }, h('span', { class: 'enh-career__whenico', html: icon('clock', 14) }), hl(exp.when, 'span')),
    ),
    h('div', { class: 'enh-career__domains' }, ...exp.domains.map((d) => h('span', { class: 'enh-tag enh-tag--soft', text: d }))),
    h('ul', { class: 'enh-career__highlights' }, ...exp.highlights.map((b) => h('li', { html: highlightMatch(b, C.query.trim()) }))),
    h('div', { class: 'enh-career__actions' }, askBtn, copyBtn),
  );
}

function renderList() {
  const refs = C.refs;
  if (!refs) return;
  const list = filtered();
  const nodes = list.map(buildRoleCard);
  if (!nodes.length) {
    nodes.push(
      h(
        'div',
        { class: 'enh-career__empty' },
        h('span', { class: 'enh-empty__ico', html: icon('search', 22) }),
        h('h3', { text: 'No roles match that' }),
        h('p', { text: 'Try a company, a skill like “RAG”, or clear the filters.' }),
        h('button', {
          type: 'button',
          class: 'enh-btn enh-btn--small',
          text: 'Show all roles',
          on: {
            click: () => {
              C.filter = 'All';
              C.query = '';
              if (refs.search) refs.search.value = '';
              renderChips();
              renderList();
              refs.search?.focus();
            },
          },
        }),
      ),
    );
  }
  refs.count.textContent = `${list.length} ${list.length === 1 ? 'role' : 'roles'}`;
  refs.timeline.replaceChildren(
    ...nodes,
    list.length
      ? h('p', { class: 'enh-career__footnote' }, h('span', { html: icon('info', 14) }), h('span', { text: 'Details match the CV, pegboard badges, and public GitHub profile. For anything beyond them, ask the AI guide or Asfandyar directly.' }))
      : '',
  );
}

function buildSidebar() {
  const stats = portfolio.stats.slice(0, 4);
  return h(
    'aside',
    { class: 'enh-career__aside', attrs: { 'aria-label': 'Career at a glance' } },
    h(
      'div',
      { class: 'enh-career__panel' },
      h('p', { class: 'enh-kicker', text: 'At a glance' }),
      h(
        'dl',
        { class: 'enh-career__facts' },
        h('div', {}, h('dt', { text: 'Roles on the board' }), h('dd', { text: String(experiences.length) })),
        h('div', {}, h('dt', { text: 'Current' }), h('dd', { text: experiences.filter((e) => e.current).map((e) => e.company).join(' · ') })),
        h('div', {}, h('dt', { text: 'Started GitHub' }), h('dd', { text: 'Nov 2022 · 83 public repos' })),
        h('div', {}, h('dt', { text: 'Focus' }), h('dd', { text: 'GenAI · Computer Vision · Backend · Automation' })),
      ),
    ),
    h(
      'div',
      { class: 'enh-career__panel' },
      h('p', { class: 'enh-kicker', text: 'Impact, in numbers' }),
      h(
        'ul',
        { class: 'enh-career__stats' },
        ...stats.map((s) =>
          h('li', {}, h('b', { class: 'enh-career__statval', text: s.value }), h('span', { class: 'enh-career__statlabel', text: s.label }), h('small', { text: s.detail })),
        ),
      ),
    ),
    h(
      'div',
      { class: 'enh-career__asideactions' },
      h('a', { class: 'enh-btn enh-btn--primary', href: contact.resume, download: contact.resumeDownload, html: `${icon('download', 15)}<span>Download CV</span>` }),
      h('button', { type: 'button', class: 'enh-btn', html: `${icon('briefcase', 15)}<span>Recruiter snapshot</span>`, on: { click: () => openSnapshot() } }),
      h('a', { class: 'enh-btn enh-btn--ghost', href: `mailto:${contact.email}`, html: `${icon('mail', 15)}<span>Email Asfandyar</span>` }),
    ),
  );
}

function buildModal() {
  const search = h('input', {
    id: 'enh-career-search',
    type: 'search',
    class: 'enh-search__input',
    placeholder: 'Search roles, companies, skills, impact…',
    attrs: { autocomplete: 'off', 'aria-label': 'Search experience', spellcheck: 'false' },
    on: {
      input: () => {
        C.query = search.value;
        renderList();
      },
    },
  });

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close career explorer', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });

  const count = h('span', { class: 'enh-career__count', attrs: { 'aria-live': 'polite' } });
  const timeline = h('div', { class: 'enh-career__timeline', attrs: { 'aria-live': 'polite' } });
  const chips = h('div', { class: 'enh-chips', attrs: { role: 'group', 'aria-label': 'Filter roles by focus' } });

  const modal = h(
    'div',
    { class: 'enh-modal enh-career', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-modal__head enh-career__head' },
      h('div', {}, h('p', { class: 'enh-kicker', text: 'Experience · the pinboard, unfolded' }), h('h2', { id: 'enh-career-title', class: 'enh-modal__title', text: 'Career explorer' })),
      h('div', { class: 'enh-modal__tools' }, closeBtn),
    ),
    h(
      'div',
      { class: 'enh-career__toolbar' },
      h('label', { class: 'enh-search', htmlFor: 'enh-career-search' }, h('span', { class: 'enh-search__ico', html: icon('search', 17) }), search, h('kbd', { class: 'enh-kbd enh-search__kbd', text: '/' })),
      chips,
    ),
    h('div', { class: 'enh-career__body' }, h('div', { class: 'enh-career__main' }, h('div', { class: 'enh-career__listhead' }, h('p', { class: 'enh-kicker', text: 'Newest first' }), count), timeline), buildSidebar()),
  );

  C.refs = { modal, search, chips, timeline, count };
  renderChips();
  renderList();
  return modal;
}

export function openExperience(company = null) {
  const existing = layer();
  if (existing) {
    const refs = C.refs;
    if (company) {
      C.query = company;
      C.filter = 'All';
      if (refs) {
        refs.search.value = company;
        renderChips();
        renderList();
      }
    }
    refs?.search?.focus();
    return true;
  }
  C.query = '';
  C.filter = 'All';
  const modal = buildModal();
  // Remember the last filter so "Resume" isn't needed — fresh open is always All.
  openLayer({
    id: LAYER_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--career',
    layerType: 'modal',
    ariaLabel: 'Career explorer',
    labelledBy: 'enh-career-title',
    initialFocus: window.matchMedia('(pointer: fine)').matches ? C.refs?.search : $('.enh-iconbtn', modal),
    onClose: () => {
      C.refs = null;
    },
  });
  store.set('career.opens', (store.get('career.opens', 0) || 0) + 1);
  if (company) {
    C.query = company;
    if (C.refs) {
      C.refs.search.value = company;
      renderChips();
      renderList();
    }
  }
  return true;
}

export function closeExperience() {
  closeLayerById(LAYER_ID, 'api');
}

function onCareerKeydown(e) {
  if (!isTopLayer(LAYER_ID)) return;
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (isEditableTarget(e.target)) return;
  if (e.key === '/') {
    e.preventDefault();
    e.stopPropagation();
    C.refs?.search?.focus();
    C.refs?.search?.select?.();
  }
}

document.addEventListener('keydown', onCareerKeydown, true);

export const experienceCommands = [
  {
    id: 'career-open',
    title: 'Open the career explorer',
    subtitle: 'Full-time, freelance, and open-source tracks with key metrics',
    icon: 'briefcase',
    group: 'Explore',
    keywords: 'experience career jobs work history timeline pinboard roles cv',
    run: () => openExperience(),
  },
];
