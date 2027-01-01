// Project studio: searchable, filterable project library with a video + README
// reader, bookmarks, side-by-side comparison and shareable ?project= links.
// Works identically in the 3D room and in the flat fallback.

import {
  $, $$, h, icon, toast, copyText, openLayer, closeLayerById, isTopLayer, layerStack,
  markFeature, prefs, savePrefs, setQueryParam, prefersReducedMotion, isEditableTarget,
  isFlat, store, escapeHtml, uid,
} from './core.js';
import { projects, projectById, PROJECT_TAGS, scoreText, sectionSummary } from './data.js';
import { openAssistant } from './assistant.js';

const LAYER_ID = 'studio';
const MAX_COMPARE = 4;

const S = {
  selectedId: null,
  query: '',
  filter: 'All',
  view: 'browse',
  compare: [],
  mobileView: 'list',
  bookmarks: new Set(
    (Array.isArray(prefs.bookmarks) ? prefs.bookmarks : []).filter((id) => projectById[id]),
  ),
  refs: null,
  lastFocusWasList: false,
};

function layer() {
  return layerStack.find((l) => l.id === LAYER_ID) || null;
}

function isSmallScreen() {
  try {
    return window.matchMedia('(max-width: 860px)').matches;
  } catch {
    return false;
  }
}

function saveBookmarks() {
  prefs.bookmarks = [...S.bookmarks];
  savePrefs();
}

/* -------------------------------------------------------------------------- */
/* Filtering                                                                  */
/* -------------------------------------------------------------------------- */

function visibleProjects() {
  let list = projects;
  if (S.filter === 'Saved') list = list.filter((p) => S.bookmarks.has(p.id));
  else if (S.filter !== 'All') list = list.filter((p) => p.tags.includes(S.filter));

  const q = S.query.trim();
  if (q) {
    list = list
      .map((p) => {
        const name = scoreText(q, p.name, { strong: 2.2 });
        const blurb = scoreText(q, `${p.tagline} ${p.category} ${p.tags.join(' ')}`, { strong: 1.2 });
        const stack = scoreText(q, p.stack.join(' '), { strong: 1 });
        const readme = scoreText(q, p.searchText, { strong: 0.55 });
        return { p, score: name + blurb + stack + readme };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.p.index - b.p.index)
      .map((x) => x.p);
  }
  return list;
}

function clearFilters({ keepQuery = false } = {}) {
  S.filter = 'All';
  if (!keepQuery) {
    S.query = '';
    if (S.refs?.search) S.refs.search.value = '';
  }
}

/* -------------------------------------------------------------------------- */
/* URL + selection                                                            */
/* -------------------------------------------------------------------------- */

function focusAfterSelect() {
  const refs = S.refs;
  if (!refs) return;
  const card = $('.enh-studio__card.is-selected .enh-studio__card-main', refs.list);
  const cardVisible = card && S.mobileView !== 'detail' && card.getClientRects().length > 0;
  const target = cardVisible ? card : (isSmallScreen() && S.mobileView === 'detail' ? ($('.enh-studio__back', refs.detail) || $('.enh-studio__h3', refs.detail)) : card);
  if (target && target.getClientRects().length) {
    try {
      target.focus({ preventScroll: true });
    } catch {}
  }
}

function ensureSelection(list = visibleProjects()) {
  if (!list.length) {
    S.selectedId = null;
    return;
  }
  if (!S.selectedId || !list.some((p) => p.id === S.selectedId)) {
    S.selectedId = list[0].id;
  }
}

function selectProject(id, { updateUrl = true, focus = false, resetScroll = true } = {}) {
  if (!projectById[id]) return;
  const list = visibleProjects();
  if (list.length && !list.some((p) => p.id === id)) {
    // Selecting something outside the current filter: widen the filter.
    clearFilters();
    renderChips();
    renderList();
  }
  S.selectedId = id;
  S.mobileView = 'detail';
  store.set('studio.last', id);
  if (updateUrl) setQueryParam('project', id);
  renderList();
  renderDetail({ resetScroll });
  updateMobileView();
  if (focus) requestAnimationFrame(focusAfterSelect);
}

function stepProject(delta, { focus = false } = {}) {
  const list = visibleProjects();
  if (list.length < 2) return;
  const current = list.findIndex((p) => p.id === S.selectedId);
  const next = list[(current + delta + list.length) % list.length];
  selectProject(next.id, { focus });
}

/* -------------------------------------------------------------------------- */
/* Bookmarks + compare                                                        */
/* -------------------------------------------------------------------------- */

function toggleBookmark(id) {
  const p = projectById[id];
  if (!p) return;
  if (S.bookmarks.has(id)) {
    S.bookmarks.delete(id);
    toast(`Removed ${p.name} from bookmarks`, { type: 'info', duration: 1800, key: 'bookmark' });
  } else {
    S.bookmarks.add(id);
    toast(`Saved ${p.name} to bookmarks`, { type: 'ok', duration: 1800, key: 'bookmark' });
  }
  saveBookmarks();
  refreshStates();

  if (S.filter === 'Saved') {
    const list = visibleProjects();
    ensureSelection(list);
    renderChips();
    renderList();
    renderDetail();
    if (!list.length) {
      const search = S.refs?.search;
      search?.focus({ preventScroll: true });
    } else if (!S.refs?.list.contains(document.activeElement) && !S.refs?.detail.contains(document.activeElement)) {
      focusAfterSelect();
    }
  }
}

function toggleCompare(id) {
  const p = projectById[id];
  if (!p) return;
  const i = S.compare.indexOf(id);
  if (i >= 0) {
    S.compare.splice(i, 1);
  } else {
    if (S.compare.length >= MAX_COMPARE) {
      toast(`Compare up to ${MAX_COMPARE} projects at a time — remove one first.`, { type: 'info', key: 'compare-max' });
      return;
    }
    S.compare.push(id);
  }
  refreshStates();
  if (S.view === 'compare') renderCompare();
}

function refreshStates() {
  const refs = S.refs;
  if (!refs) return;
  refs.modal.dataset.compareCount = String(S.compare.length);
  const count = $('[data-compare-count]', refs.modal);
  if (count) count.textContent = String(S.compare.length);

  for (const btn of $$('[data-act="bookmark"]', refs.modal)) {
    const id = btn.closest('[data-project-id]')?.dataset.projectId;
    if (!id) continue;
    const on = S.bookmarks.has(id);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${projectById[id]?.name || 'project'} ${on ? 'from' : 'to'} bookmarks`);
    btn.title = on ? 'Remove bookmark' : 'Bookmark';
  }
  for (const btn of $$('[data-act="compare"]', refs.modal)) {
    const id = btn.closest('[data-project-id]')?.dataset.projectId;
    if (!id) continue;
    const on = S.compare.includes(id);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', `${on ? 'Remove' : 'Add'} ${projectById[id]?.name || 'project'} ${on ? 'from' : 'to'} comparison`);
    btn.title = on ? 'Remove from comparison' : 'Add to comparison';
  }
  for (const card of $$('.enh-studio__card', refs.modal)) {
    const on = card.dataset.projectId === S.selectedId;
    card.classList.toggle('is-selected', on);
    const main = $('.enh-studio__card-main', card);
    if (main) {
      if (on) main.setAttribute('aria-current', 'true');
      else main.removeAttribute('aria-current');
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

function emptyState({ iconName = 'search', title, text, actions = [] }) {
  return h(
    'div',
    { class: 'enh-empty' },
    h('span', { class: 'enh-empty__ico', html: icon(iconName, 22) }),
    h('h3', { text: title }),
    text ? h('p', { text }) : null,
    actions.length ? h('div', { class: 'enh-empty__actions' }, ...actions) : null,
  );
}

function renderChips() {
  const refs = S.refs;
  if (!refs) return;
  const defs = [
    { key: 'All', label: 'All', count: projects.length },
    { key: 'Saved', label: 'Saved', count: S.bookmarks.size, iconName: 'bookmark' },
    ...PROJECT_TAGS.map((tag) => ({ key: tag, label: tag })),
  ];
  refs.chips.replaceChildren(
    ...defs.map((d) =>
      h('button', {
        type: 'button',
        class: 'enh-chip',
        attrs: { 'aria-pressed': String(S.filter === d.key), role: undefined },
        dataset: { filter: d.key },
        on: {
          click: () => {
            S.filter = d.key;
            const list = visibleProjects();
            ensureSelection(list);
            renderChips();
            renderList();
            renderDetail();
          },
        },
      }, d.iconName ? h('span', { class: 'enh-chip__ico', html: icon(d.iconName, 12) }) : null, d.label, d.count != null ? h('span', { class: 'enh-chip__count', text: String(d.count) }) : null),
    ),
  );
}

function renderList() {
  const refs = S.refs;
  if (!refs) return;
  const list = visibleProjects();
  const nodes = [];

  for (const p of list) {
    const selected = p.id === S.selectedId;
    const saved = S.bookmarks.has(p.id);
    const compared = S.compare.includes(p.id);
    nodes.push(
      h(
        'div',
        {
          class: 'enh-studio__card' + (selected ? ' is-selected' : ''),
          dataset: { projectId: p.id },
          attrs: { role: 'listitem' },
        },
        h(
          'button',
          {
            type: 'button',
            class: 'enh-studio__card-main',
            attrs: { 'aria-current': selected ? 'true' : undefined, 'aria-label': `${p.name} — ${p.tagline}` },
            on: { click: () => selectProject(p.id, { focus: true }) },
          },
          h('span', { class: 'enh-studio__thumb' }, h('img', { src: p.poster, alt: '', loading: 'lazy', decoding: 'async' })),
          h(
            'span',
            { class: 'enh-studio__cardtext' },
            h('span', { class: 'enh-studio__cardtop' }, h('b', { text: p.name }), h('span', { class: 'enh-studio__year', text: p.year })),
            h('span', { class: 'enh-studio__tagline', text: p.pitch }),
            h('span', { class: 'enh-studio__cardmeta', text: p.category }),
          ),
        ),
        h(
          'div',
          { class: 'enh-studio__cardtools' },
          h('button', {
            type: 'button',
            class: 'enh-icontiny',
            dataset: { act: 'bookmark' },
            attrs: {
              'aria-pressed': String(saved),
              'aria-label': `${saved ? 'Remove' : 'Add'} ${p.name} ${saved ? 'from' : 'to'} bookmarks`,
            },
            title: saved ? 'Remove bookmark' : 'Bookmark',
            html: icon('bookmark', 15),
            on: {
              click: (e) => {
                e.stopPropagation();
                toggleBookmark(p.id);
              },
            },
          }),
          h('button', {
            type: 'button',
            class: 'enh-icontiny',
            dataset: { act: 'compare' },
            attrs: {
              'aria-pressed': String(compared),
              'aria-label': `${compared ? 'Remove' : 'Add'} ${p.name} ${compared ? 'from' : 'to'} comparison`,
            },
            title: compared ? 'Remove from comparison' : 'Add to comparison',
            html: icon('compare', 15),
            on: {
              click: (e) => {
                e.stopPropagation();
                toggleCompare(p.id);
              },
            },
          }),
        ),
      ),
    );
  }

  if (!nodes.length) {
    const savedOnly = S.filter === 'Saved' && !S.query.trim();
    nodes.push(
      h(
        'div',
        { class: 'enh-studio__listempty' },
        emptyState({
          iconName: savedOnly ? 'bookmark' : 'search',
          title: savedOnly ? 'No bookmarks yet' : 'No projects match',
          text: savedOnly ? 'Tap the bookmark icon on any project and it will wait for you here.' : 'Try a different word, or clear the filters to see all five projects.',
          actions: [
            h('button', {
              type: 'button',
              class: 'enh-btn enh-btn--small',
              text: savedOnly ? 'Show all projects' : 'Clear search & filters',
              on: { click: () => clearAllAndRender() },
            }),
          ],
        }),
      ),
    );
  }
  refs.list.replaceChildren(...nodes);
}

function clearAllAndRender() {
  clearFilters();
  const list = visibleProjects();
  ensureSelection(list);
  renderChips();
  renderList();
  renderDetail();
  S.refs?.search?.focus({ preventScroll: true });
}

function readmeSection(sec, i) {
  const prose = /^why\b/i.test(sec.heading);
  return h(
    'section',
    { class: 'enh-studio__section' + (prose ? ' enh-studio__section--prose' : '') },
    h('h4', {}, h('span', { class: 'enh-studio__secnum', text: String(i + 1).padStart(2, '0') }), sec.heading),
    prose
      ? h('div', { class: 'enh-studio__prose' }, ...sec.body.map((t) => h('p', { text: t })))
      : h('ul', { class: 'enh-studio__bullets' }, ...sec.body.map((t) => h('li', { text: t }))),
  );
}

function renderDetail({ resetScroll = false } = {}) {
  const refs = S.refs;
  if (!refs) return;
  const list = visibleProjects();
  const p = S.selectedId ? projectById[S.selectedId] : null;

  if (!p) {
    refs.detail.replaceChildren(
      emptyState({
        iconName: S.filter === 'Saved' && !S.query.trim() ? 'bookmark' : 'layers',
        title: S.filter === 'Saved' && !S.query.trim() ? 'Nothing saved yet' : 'Nothing to show',
        text: S.filter === 'Saved' && !S.query.trim() ? 'Bookmark a project from the list and it will appear here.' : 'Adjust your search or filters to bring projects back into view.',
        actions: [h('button', { type: 'button', class: 'enh-btn enh-btn--small', text: 'Show all projects', on: { click: clearAllAndRender } })],
      }),
    );
    return;
  }

  const position = list.findIndex((x) => x.id === p.id);
  const index = position >= 0 ? position : p.index;
  const saved = S.bookmarks.has(p.id);
  const compared = S.compare.includes(p.id);

  const hasVideo = Boolean(p.video || p.videoMp4);
  const video = hasVideo
    ? h(
        'video',
        {
          class: 'enh-studio__video',
          controls: true,
          muted: true,
          loop: true,
          playsInline: true,
          preload: 'metadata',
          poster: p.poster,
          attrs: { 'aria-label': `${p.name} demo recording` },
        },
        p.video ? h('source', { src: p.video, type: 'video/webm' }) : null,
        p.videoMp4 ? h('source', { src: p.videoMp4, type: 'video/mp4' }) : null,
      )
    : h('img', {
        class: 'enh-studio__video enh-studio__poster',
        src: p.poster,
        alt: `${p.name} architecture overview`,
        loading: 'eager',
        decoding: 'async',
      });

  if (hasVideo) {
    video.muted = true;
    video.controls = true;
    video.loop = true;
    video.playsInline = true;
  }

  const hero = h(
    'header',
    { class: 'enh-studio__hero' },
    h(
      'div',
      { class: 'enh-studio__herotop' },
      h(
        'div',
        { class: 'enh-studio__herotitles' },
        h(
          'p',
          { class: 'enh-kicker' },
          `Project ${String(index + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`,
          h('span', { class: 'enh-kicker__sep', text: '·' }),
          p.year,
          h('span', { class: 'enh-kicker__sep', text: '·' }),
          p.category,
        ),
        h('h3', { class: 'enh-studio__h3', text: p.name, tabIndex: -1 }),
        h('p', { class: 'enh-studio__pitch', text: p.tagline }),
      ),
      h(
        'div',
        { class: 'enh-studio__heroactions' },
        h('button', {
          type: 'button',
          class: 'enh-iconbtn',
          dataset: { act: 'bookmark' },
          attrs: { 'aria-pressed': String(saved), 'aria-label': `${saved ? 'Remove' : 'Add'} ${p.name} ${saved ? 'from' : 'to'} bookmarks` },
          title: saved ? 'Remove bookmark' : 'Bookmark',
          html: icon('bookmark', 17),
          on: { click: () => toggleBookmark(p.id) },
        }),
        h('button', {
          type: 'button',
          class: 'enh-iconbtn',
          dataset: { act: 'compare' },
          attrs: { 'aria-pressed': String(compared), 'aria-label': `${compared ? 'Remove' : 'Add'} ${p.name} ${compared ? 'from' : 'to'} comparison` },
          title: compared ? 'Remove from comparison' : 'Add to comparison',
          html: icon('compare', 17),
          on: { click: () => toggleCompare(p.id) },
        }),
        h('button', {
          type: 'button',
          class: 'enh-iconbtn',
          attrs: { 'aria-label': `Copy link to ${p.name}` },
          title: 'Copy shareable link',
          html: icon('link', 17),
          on: {
            click: async () => {
              setQueryParam('project', p.id);
              const url = `${location.origin}${location.pathname}${location.search}${location.hash}`;
              const ok = await copyText(url);
              toast(ok ? `Link copied — ${p.name} opens straight from it.` : 'Could not copy the link.', { type: ok ? 'ok' : 'error', key: 'studio-link' });
            },
          },
        }),
      ),
    ),
    h('div', { class: 'enh-studio__stack', attrs: { 'aria-label': 'Tech stack' } }, ...p.stack.map((t) => h('span', { class: 'enh-tag', text: t }))),
  );

  const media = h(
    'figure',
    { class: 'enh-studio__media' },
    h('div', { class: 'enh-studio__videowrap' }, video),
    h('figcaption', { class: 'enh-studio__caption' }, h('span', { class: 'enh-studio__caplabel', html: `${icon(hasVideo ? 'play' : 'layers', 12)} ${hasVideo ? 'Recording' : 'Overview'}` }), h('span', { text: p.recordingNote })),
  );

  const ctaRow = h(
    'div',
    { class: 'enh-studio__cta' },
    h(
      'a',
      { class: 'enh-btn enh-btn--primary', href: p.github, target: '_blank', rel: 'noopener noreferrer' },
      h('span', { html: icon('code', 16) }),
      `View ${p.name} on GitHub`,
      h('span', { html: icon('external', 14) }),
    ),
    h('button', {
      type: 'button',
      class: 'enh-btn',
      html: `${icon('sparkle', 16)}<span>Ask Desk AI about ${escapeHtml(p.name)}</span>`,
      on: {
        click: () => {
          closeLayerById(LAYER_ID, 'ask');
          setTimeout(() => openAssistant(`Tell me about ${p.name}`), 80);
        },
      },
    }),
    h(
      'div',
      { class: 'enh-studio__ctanote' },
      h('span', { html: icon('code', 14) }),
      h('span', { text: hasVideo ? 'The recording above is from the project itself; the notes below are its README, as it appears on the desk.' : 'Source code lives on GitHub; the notes below summarize its architecture and decisions.' }),
    ),
  );

  const readme = h('div', { class: 'enh-studio__readme' }, ...p.readme.map(readmeSection));

  refs.detail.dataset.projectId = p.id;
  refs.detail.replaceChildren(
    h(
      'div',
      { class: 'enh-studio__detailbar' },
      h('button', {
        type: 'button',
        class: 'enh-studio__back',
        html: `${icon('chevron-left', 16)}<span>All projects</span>`,
        on: {
          click: () => {
            S.mobileView = 'list';
            updateMobileView();
            requestAnimationFrame(() => {
              const active = $('.enh-studio__card.is-selected .enh-studio__card-main', refs.list);
              active?.focus({ preventScroll: true });
            });
          },
        },
      }),
      h(
        'div',
        { class: 'enh-studio__pager' },
        h('span', { class: 'enh-studio__pagerpos', text: `${index + 1} / ${list.length}` }),
        h('button', { type: 'button', class: 'enh-iconbtn enh-iconbtn--sm', attrs: { 'aria-label': 'Previous project' }, title: 'Previous project (←)', html: icon('chevron-left', 16), on: { click: () => stepProject(-1) } }),
        h('button', { type: 'button', class: 'enh-iconbtn enh-iconbtn--sm', attrs: { 'aria-label': 'Next project' }, title: 'Next project (→)', html: icon('chevron-right', 16), on: { click: () => stepProject(1) } }),
      ),
    ),
    hero,
    h('div', { class: 'enh-studio__scroll' }, media, ctaRow, readme),
  );

  if (resetScroll) {
    const sc = $('.enh-studio__scroll', refs.detail);
    if (sc) sc.scrollTop = 0;
  }

  // Play the recording muted, like the monitor does in the room.
  if (hasVideo && !prefersReducedMotion()) {
    requestAnimationFrame(() => {
      if (!refs.detail.isConnected || refs.detail.dataset.projectId !== p.id) return;
      video.muted = true;
      const play = () => video.play().catch(() => {});
      if (video.readyState >= 2) play();
      else video.addEventListener('loadeddata', play, { once: true });
    });
  }
  updateMobileView();
}

function updateMobileView() {
  const refs = S.refs;
  if (!refs) return;
  refs.modal.dataset.mobileView = S.mobileView;
}

/* -------------------------------------------------------------------------- */
/* Compare view                                                               */
/* -------------------------------------------------------------------------- */

function compareRow(label, render) {
  return { label, render };
}

const COMPARE_ROWS = [
  compareRow('The pitch', (p) => h('p', { text: p.tagline })),
  compareRow('Focus', (p) => h('p', { text: `${p.category} · ${p.year}` })),
  compareRow('Stack', (p) => h('div', { class: 'enh-studio__stack enh-studio__stack--tight' }, ...p.stack.map((t) => h('span', { class: 'enh-tag', text: t })))),
  compareRow('Why it exists', (p) => h('p', { text: clip(sectionSummary(p, /^why/i, 1), 260) || '—' })),
  compareRow('What it does', (p) => bulletList(p.readme.find((s) => /^what/i.test(s.heading))?.body, 3)),
  compareRow('How it’s built', (p) => bulletList(p.readme.find((s) => /^how/i.test(s.heading))?.body, 3)),
  compareRow('A decision worth noting', (p) => bulletList(p.readme.find((s) => /^decision/i.test(s.heading))?.body, 1)),
  compareRow('Source', (p) => h('a', { class: 'enh-link', href: p.github, target: '_blank', rel: 'noopener noreferrer', html: `${icon('code', 14)}<span>${escapeHtml(p.github.replace(/^https?:\/\//, ''))}</span>` })),
];

function clip(text, max) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '), 140)).trim()}…`;
}

function bulletList(items, count) {
  if (!items || !items.length) return h('p', { class: 'enh-dim', text: '—' });
  return h('ul', { class: 'enh-studio__cmpbullets' }, ...items.slice(0, count).map((t) => h('li', { text: t })));
}

function renderCompare() {
  const refs = S.refs;
  if (!refs) return;
  const picked = S.compare.map((id) => projectById[id]).filter(Boolean);

  if (picked.length < 2) {
    const remaining = projects.filter((p) => !S.compare.includes(p.id));
    refs.compare.replaceChildren(
      emptyState({
        iconName: 'compare',
        title: 'Pick at least two projects to compare',
        text: 'Line up the pitch, the stack and the engineering decisions side by side. Choose two to four projects.',
        actions: [
          ...remaining.map((p) =>
            h('button', {
              type: 'button',
              class: 'enh-btn enh-btn--small',
              attrs: { 'aria-label': `Add ${p.name} to comparison` },
              on: { click: () => toggleCompare(p.id) },
            }, h('span', { html: icon('compare', 14) }), `Add ${p.name}`),
          ),
          h('button', {
            type: 'button',
            class: 'enh-btn enh-btn--small enh-btn--ghost',
            text: 'Back to browsing',
            on: { click: () => setView('browse') },
          }),
        ],
      }),
    );
    return;
  }

  const table = h(
    'table',
    { class: 'enh-cmp' },
    h(
      'thead',
      {},
      h(
        'tr',
        {},
        h('th', { class: 'enh-cmp__corner', attrs: { scope: 'col' } }, h('span', { class: 'enh-kicker', text: `Side by side · ${picked.length} projects` })),
        ...picked.map((p) =>
          h(
            'th',
            { class: 'enh-cmp__head', attrs: { scope: 'col' }, dataset: { projectId: p.id } },
            h('img', { class: 'enh-cmp__poster', src: p.poster, alt: '', loading: 'lazy' }),
            h('button', { type: 'button', class: 'enh-cmp__name', text: p.name, attrs: { 'aria-label': `Open ${p.name} in the studio` }, on: { click: () => openCompareToProject(p.id) } }),
            h('p', { class: 'enh-cmp__tagline', text: p.pitch }),
            h('button', {
              type: 'button',
              class: 'enh-btn enh-btn--tiny enh-btn--ghost enh-cmp__remove',
              html: `${icon('close', 12)}<span>Remove</span>`,
              on: { click: () => toggleCompare(p.id) },
            }),
          ),
        ),
      ),
    ),
    h(
      'tbody',
      {},
      ...COMPARE_ROWS.map((row) =>
        h(
          'tr',
          {},
          h('th', { class: 'enh-cmp__rowlabel', attrs: { scope: 'row' }, text: row.label }),
          ...picked.map((p) => h('td', {}, row.render(p))),
        ),
      ),
    ),
  );

  refs.compare.replaceChildren(
    h(
      'div',
      { class: 'enh-studio__cmphead' },
      h('p', { class: 'enh-studio__cmpintro', text: 'Four projects, same questions. Scroll sideways on a narrow screen.' }),
      h('div', { class: 'enh-studio__cmpactions' }, h('button', { type: 'button', class: 'enh-btn enh-btn--small', html: `${icon('grid', 14)}<span>Back to browsing</span>`, on: { click: () => setView('browse') } })),
    ),
    h('div', { class: 'enh-cmp__wrap', attrs: { tabindex: '0', role: 'region', 'aria-label': 'Project comparison table' } }, table),
  );
}

function openCompareToProject(id) {
  setView('browse');
  selectProject(id, { focus: true });
}

function setView(view) {
  const refs = S.refs;
  if (!refs) return;
  S.view = view === 'compare' ? 'compare' : 'browse';
  refs.modal.dataset.view = S.view;
  refs.tabs.forEach((tab) => {
    const on = tab.dataset.view === S.view;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  });
  refs.body.hidden = S.view === 'compare';
  refs.compare.hidden = S.view !== 'compare';
  refs.toolbar.hidden = S.view === 'compare';
  refs.footerBrowse.hidden = S.view === 'compare';
  refs.footerCompare.hidden = S.view !== 'compare';
  if (S.view === 'compare') renderCompare();
  else {
    renderChips();
    renderList();
    renderDetail();
  }
  refs.compare.scrollTop = 0;
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                      */
/* -------------------------------------------------------------------------- */

function buildStudio(initial = {}) {
  const search = h('input', {
    id: 'enh-studio-search',
    type: 'search',
    class: 'enh-search__input',
    placeholder: 'Search projects, stacks, decisions…',
    attrs: { autocomplete: 'off', 'aria-label': 'Search projects', spellcheck: 'false' },
    on: {
      input: () => {
        S.query = search.value;
        const list = visibleProjects();
        ensureSelection(list);
        renderList();
        renderDetail();
      },
    },
  });

  const browsTab = h('button', { type: 'button', class: 'enh-seg__btn', dataset: { view: 'browse' }, attrs: { role: 'tab', 'aria-selected': 'true', 'aria-controls': 'enh-studio-body' } }, h('span', { html: icon('grid', 14) }), 'Browse');
  const compareTab = h('button', { type: 'button', class: 'enh-seg__btn', dataset: { view: 'compare' }, attrs: { role: 'tab', 'aria-selected': 'false', tabindex: '-1', 'aria-controls': 'enh-studio-compare' } }, h('span', { html: icon('compare', 14) }), 'Compare', h('span', { class: 'enh-count', dataset: { compareCount: '' }, text: String(S.compare.length) }));
  const tabs = [browsTab, compareTab];
  for (const tab of tabs) {
    tab.addEventListener('click', () => setView(tab.dataset.view));
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      e.stopPropagation();
      const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus();
      setView(next.dataset.view);
    });
  }

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close project studio', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });

  const toolbar = h(
    'div',
    { class: 'enh-studio__toolbar' },
    h('label', { class: 'enh-search', htmlFor: 'enh-studio-search' }, h('span', { class: 'enh-search__ico', html: icon('search', 17) }), search, h('kbd', { class: 'enh-kbd enh-search__kbd', text: '/' })),
    h('div', { class: 'enh-chips', attrs: { role: 'group', 'aria-label': 'Filter projects' } }),
  );

  const list = h('div', { class: 'enh-studio__list', attrs: { role: 'list', 'aria-label': 'Projects' } });
  const detail = h('section', { class: 'enh-studio__detail', attrs: { 'aria-label': 'Project details' } });
  const body = h('div', { class: 'enh-studio__body', id: 'enh-studio-body' }, list, detail);
  const compare = h('section', { class: 'enh-studio__compare', id: 'enh-studio-compare', hidden: true, attrs: { 'aria-label': 'Compare projects' } });

  const footerBrowse = h(
    'footer',
    { class: 'enh-studio__foot' },
    h('span', { class: 'enh-studio__hints' }, h('kbd', { class: 'enh-kbd', text: '←' }), h('kbd', { class: 'enh-kbd', text: '→' }), ' switch project', h('span', { class: 'enh-footsep', text: '·' }), h('kbd', { class: 'enh-kbd', text: 'B' }), ' bookmark', h('span', { class: 'enh-footsep', text: '·' }), h('kbd', { class: 'enh-kbd', text: 'C' }), ' compare', h('span', { class: 'enh-footsep', text: '·' }), h('kbd', { class: 'enh-kbd', text: '/' }), ' search'),
    h('span', { class: 'enh-studio__footcount', text: `${projects.length} shipped projects` }),
  );
  const footerCompare = h('footer', { class: 'enh-studio__foot', hidden: true }, h('span', { class: 'enh-studio__hints', text: 'Choose up to four projects to line up side by side.' }), h('span', { class: 'enh-studio__footcount', text: 'Side-by-side' }));

  const modal = h(
    'div',
    { class: 'enh-modal enh-studio', dataset: { view: 'browse', mobileView: 'list' }, attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-modal__head enh-studio__modalhead' },
      h('div', { class: 'enh-studio__title' }, h('p', { class: 'enh-kicker', text: 'Projects · the monitor, opened up' }), h('h2', { id: 'enh-studio-title', class: 'enh-modal__title', text: 'Project studio' })),
      h(
        'div',
        { class: 'enh-modal__tools' },
        h('div', { class: 'enh-seg', attrs: { role: 'tablist', 'aria-label': 'Studio view' } }, ...tabs),
        closeBtn,
      ),
    ),
    toolbar,
    body,
    compare,
    footerBrowse,
    footerCompare,
  );
  modal.dataset.compareCount = String(S.compare.length);

  const refs = { modal, search, chips: $('.enh-chips', toolbar), toolbar, list, detail, body, compare, tabs, footerBrowse, footerCompare };
  S.refs = refs;

  modal.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab-view]');
    if (tabBtn) setView(tabBtn.dataset.tabView);
  });

  return modal;
}

function openStudioLayer({ selectedId = null, focus = null, compare = null } = {}) {
  const existing = layer();
  if (existing) {
    if (selectedId && projectById[selectedId]) selectProject(selectedId, { focus: true });
    else S.refs?.search.focus();
    return existing;
  }

  // Reset transient state for a fresh open; keep bookmarks + compare picks.
  S.query = '';
  S.filter = 'All';
  S.view = 'browse';
  S.mobileView = 'list';
  S.compare = (S.compare || []).filter((id) => projectById[id]);
  if (Array.isArray(compare)) S.compare = compare.filter((id) => projectById[id]).slice(0, MAX_COMPARE);

  const remembered = store.get('studio.last', null);
  const list = visibleProjects();
  const wanted = selectedId && projectById[selectedId] ? selectedId : (remembered && projectById[remembered] ? remembered : list[0]?.id);
  S.selectedId = wanted && list.some((p) => p.id === wanted) ? wanted : list[0]?.id || null;
  if (selectedId && projectById[selectedId]) S.mobileView = 'detail';
  else S.mobileView = isSmallScreen() && !selectedId ? 'list' : 'detail';
  if (S.selectedId) store.set('studio.last', S.selectedId);

  const modal = buildStudio();
  S.refs.modal.dataset.mobileView = S.mobileView;
  renderChips();
  renderList();
  renderDetail();
  refreshStates();

  const layerCtrl = openLayer({
    id: LAYER_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--studio',
    layerType: 'modal',
    ariaLabel: 'Project studio',
    labelledBy: 'enh-studio-title',
    initialFocus: $('.enh-studio__card.is-selected .enh-studio__card-main', modal) || S.refs.search,
    onClose: () => {
      S.refs = null;
      setQueryParam('project', null);
      for (const v of $$('video', modal)) {
        try {
          v.pause();
        } catch {}
      }
    },
  });

  if (selectedId && projectById[selectedId]) setQueryParam('project', selectedId);
  return layerCtrl;
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

export function openProject(id, { updateUrl = true } = {}) {
  markFeature('explorer');
  const valid = id && projectById[id] ? id : null;
  if (layer()) {
    if (valid) selectProject(valid, { updateUrl, focus: true });
    return;
  }
  openStudioLayer({ selectedId: valid });
}

export function openStudio(options = {}) {
  markFeature('explorer');
  openStudioLayer({ selectedId: options.project || null });
}

export function openCompare(ids = null) {
  markFeature('explorer');
  let picks = Array.isArray(ids) ? ids.filter((id) => projectById[id]) : S.compare.filter((id) => projectById[id]);
  if (picks.length < 2) {
    const defaults = ['genai-sql', 'ppe-monitor', 'multi-agent-sim'];
    picks = [...new Set([...picks, ...defaults])].filter((id) => projectById[id]).slice(0, 3);
  }
  if (layer()) {
    S.compare = picks.slice(0, MAX_COMPARE);
    refreshStates();
    setView('compare');
    return;
  }
  S.compare = picks.slice(0, MAX_COMPARE);
  openStudioLayer({});
  setView('compare');
}

export function closeStudio() {
  closeLayerById(LAYER_ID, 'api');
}

/** Clear in-memory bookmarks + comparison picks (Settings → reset local data). */
export function resetStudioState() {
  S.bookmarks = new Set();
  S.compare = [];
  S.selectedId = null;
  S.query = '';
  S.filter = 'All';
  store.remove('studio.last');
  if (S.refs) {
    renderChips();
    renderList();
    renderDetail();
    refreshStates();
  }
}

/* -------------------------------------------------------------------------- */
/* Keyboard shortcuts inside the studio                                       */
/* -------------------------------------------------------------------------- */

function onStudioKeydown(e) {
  if (!isTopLayer(LAYER_ID)) return;
  if (e.defaultPrevented) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (isEditableTarget(e.target)) return;
  const refs = S.refs;
  if (!refs || S.view !== 'browse') return;

  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    e.stopPropagation();
    stepProject(e.key === 'ArrowRight' ? 1 : -1, { focus: true });
  } else if ((e.key === 'b' || e.key === 'B') && S.selectedId) {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(S.selectedId);
  } else if ((e.key === 'c' || e.key === 'C') && S.selectedId) {
    e.preventDefault();
    e.stopPropagation();
    toggleCompare(S.selectedId);
  } else if (e.key === '/') {
    e.preventDefault();
    e.stopPropagation();
    refs.search.focus();
    refs.search.select?.();
  }
}

document.addEventListener('keydown', onStudioKeydown, true);

/* -------------------------------------------------------------------------- */
/* Flat fallback hooks + inline CTAs                                          */
/* -------------------------------------------------------------------------- */

export function installProjectHooks() {
  if (!isFlat()) return;
  const section = document.getElementById('projects');
  if (!section || section.dataset.enhHooked === '1') return;
  section.dataset.enhHooked = '1';

  // In flat mode the original bundle never binds the tiles or workspace tabs.
  section.addEventListener('click', (e) => {
    const tile = e.target.closest('.tile[data-p]');
    if (tile) {
      const id = tile.dataset.p;
      if (projectById[id]) {
        e.preventDefault();
        openProject(id);
      }
      return;
    }
    const wsBtn = e.target.closest('.ws button[data-p]');
    if (wsBtn) {
      const id = wsBtn.dataset.p;
      if (projectById[id]) {
        e.preventDefault();
        openProject(id);
      } else {
        e.preventDefault();
        section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }
    }
  });

  if (!section.querySelector('.enh-flat-cta')) {
    const cta = h(
      'div',
      { class: 'enh-flat-cta' },
      h(
        'div',
        { class: 'enh-flat-cta__text' },
        h('b', { text: 'The studio view' }),
        h('span', { text: 'All five projects in one place: search, bookmark, compare, and read along with each recording.' }),
      ),
      h(
        'div',
        { class: 'enh-flat-cta__actions' },
        h('button', { type: 'button', class: 'enh-btn enh-btn--primary', html: `${icon('layers', 15)}<span>Open the studio</span>`, on: { click: () => openStudio() } }),
        h('button', { type: 'button', class: 'enh-btn', html: `${icon('compare', 15)}<span>Compare projects</span>`, on: { click: () => openCompare() } }),
        h('button', { type: 'button', class: 'enh-btn', html: `${icon('sparkle', 15)}<span>Ask AI about his work</span>`, on: { click: () => openAssistant('What has Asfandyar shipped?') } }),
      ),
    );
    const anchor = section.querySelector('.dview');
    if (anchor) anchor.before(cta);
    else section.append(cta);
  }
}

export const projectCommands = [
  {
    id: 'studio-open',
    title: 'Open the project studio',
    subtitle: 'Browse, search and watch all five shipped projects',
    icon: 'layers',
    group: 'Explore',
    keywords: 'projects studio library portfolio work browse monitor',
    run: () => openStudio(),
  },
  {
    id: 'studio-compare',
    title: 'Compare projects side by side',
    subtitle: 'Stack, purpose and engineering decisions, column by column',
    icon: 'compare',
    group: 'Explore',
    keywords: 'compare contrast versus table projects',
    run: () => openCompare(),
  },
];
