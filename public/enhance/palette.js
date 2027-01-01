// Command menu (⌘K / Ctrl+K): jump to surfaces, projects and roles, run any
// tool, browse FAQs, or hand whatever you typed straight to Desk AI.
// Also home to the keyboard-shortcut reference sheet (?).

import {
  $, $$, h, icon, openLayer, closeLayerById, layerStack, markFeature, prefs, savePrefs,
  goToSurface, copyText, shareLink, toast, SURFACES, isEditableTarget, uid,
} from './core.js';
import {
  portfolio, projects, experiences, contact, owner, projectById, scoreText, highlightMatch,
} from './data.js';
import { openAssistant, assistantCommands } from './assistant.js';
import { openProject, openStudio, openCompare, projectCommands } from './projects.js';
import { openExperience, experienceCommands } from './experience.js';
import { openSnapshot, snapshotCommands } from './snapshot.js';
import { openContact, contactCommands } from './contact.js';
import { startTour, restartTour, tourCommands } from './tour.js';
import { openSettings, settingsCommands } from './settings.js';
import { promptInstall } from './pwa.js';

const LAYER_ID = 'palette';
const SHORTCUTS_ID = 'shortcuts';
const MAX_RECENT = 5;

const P = {
  layer: null,
  refs: null,
  items: [],
  flat: [],
  active: 0,
  query: '',
  baseItems: [],
};

/* -------------------------------------------------------------------------- */
/* Item sources                                                               */
/* -------------------------------------------------------------------------- */

const SURFACE_COPY = {
  projects: { title: 'Go to Projects', subtitle: 'The monitor — five shipped projects', keys: ['G', 'P'] },
  experience: { title: 'Go to Experience', subtitle: 'The pinboard — five roles and what changed', keys: ['G', 'E'] },
  about: { title: 'Go to About', subtitle: 'The TV — chat with Asfandyar’s AI or read the bio', keys: ['G', 'A'] },
  contact: { title: 'Go to Contact', subtitle: 'The phone — email, GitHub, LinkedIn and the CV', keys: ['G', 'C'] },
  music: { title: 'Go to Now playing', subtitle: 'The speaker — Lo-Fi Chill Beat for deep work', keys: ['G', 'M'] },
  homelab: { title: 'Go to Cluster Telemetry', subtitle: 'The rack — 8/8 AI & backend services (PK-FSD)', keys: ['G', 'H'] },
};

const SURFACE_KEYWORDS = {
  projects: 'work portfolio monitor screen demos readme studio',
  experience: 'career jobs history roles cv resume pinboard board',
  about: 'bio tv chat introduction who is asfandyar',
  contact: 'phone email github linkedin resume hire message',
  music: 'spotify song record player listening now playing',
  homelab: 'cluster backend server rack fastapi yolov8 deepsort postgres redis docker pph uptime stats',
};

function surfaceItems() {
  return SURFACES.map((s) => {
    const copy = SURFACE_COPY[s.key] || { title: `Go to ${s.label}`, subtitle: '' };
    return {
      id: `surface:${s.key}`,
      group: 'Go to',
      kind: 'surface',
      title: copy.title,
      subtitle: copy.subtitle,
      icon: s.icon,
      keywords: `${s.label} ${SURFACE_KEYWORDS[s.key] || ''}`,
      keys: copy.keys,
      run: () => goToSurface(s.key),
    };
  });
}

function projectItems() {
  return projects.map((p) => ({
    id: `project:${p.id}`,
    group: 'Projects',
    kind: 'project',
    title: p.name,
    subtitle: p.tagline,
    icon: 'layers',
    keywords: `${p.category} ${p.stack.join(' ')} ${p.tags.join(' ')} ${p.year}`,
    badge: p.year,
    run: () => openProject(p.id),
  }));
}

function experienceItems() {
  return experiences.map((e) => ({
    id: `experience:${e.company}`,
    group: 'Experience',
    kind: 'experience',
    title: e.company,
    subtitle: `${e.role} · ${e.when}`,
    icon: 'briefcase',
    keywords: `${e.domains.join(' ')} ${e.highlights.join(' ')}`,
    run: () => openExperience(e.company),
  }));
}

function faqItems() {
  return portfolio.faqs.map((f, i) => ({
    id: `faq:${i}`,
    group: 'Questions',
    kind: 'faq',
    title: f.q,
    subtitle: f.a.length > 96 ? `${f.a.slice(0, 93).trimEnd()}…` : f.a,
    icon: 'help',
    keywords: `${f.q} ${f.a}`,
    run: () => openAssistant(f.q),
  }));
}

function askAiItem(query) {
  const q = query.trim();
  const shown = q.length > 72 ? `${q.slice(0, 69).trimEnd()}…` : q;
  return {
    id: 'ask-ai',
    group: 'Desk AI',
    kind: 'ai',
    ai: true,
    title: `Ask Desk AI: “${shown}”`,
    subtitle: 'Grounded answer from the desk’s own content',
    icon: 'sparkle',
    keywords: '',
    run: () => openAssistant(q),
  };
}

function utilityItems() {
  const items = [
    {
      id: 'cmd:shortcuts',
      group: 'Tools',
      kind: 'command',
      title: 'View keyboard shortcuts',
      subtitle: 'Every shortcut in one place',
      icon: 'keyboard',
      keywords: 'keys hotkeys help sheet',
      shortcut: '?',
      run: () => openShortcuts(),
    },
    {
      id: 'cmd:copy-link',
      group: 'Share',
      kind: 'command',
      title: 'Copy link to this desk',
      subtitle: location.origin + location.pathname,
      icon: 'link',
      keywords: 'url share clipboard copy',
      run: async () => {
        const url = `${location.origin}${location.pathname}${location.search}${location.hash}`;
        const ok = await copyText(url);
        toast(ok ? 'Link copied to clipboard' : 'Could not copy the link', { type: ok ? 'ok' : 'error', key: 'palette-link' });
      },
    },
    {
      id: 'cmd:share',
      group: 'Share',
      kind: 'command',
      title: 'Share this desk',
      subtitle: 'Use your device’s share sheet (or copy the link)',
      icon: 'share',
      keywords: 'share send send to phone twitter whatsapp',
      run: () => shareLink({ title: `${owner.name} — ${owner.role}`, text: 'An interactive 3D portfolio desk worth a look.', url: location.href }),
    },
    {
      id: 'cmd:cv',
      group: 'Share',
      kind: 'command',
      title: 'Download Asfandyar’s CV',
      subtitle: 'Asfandyar-CV.pdf',
      icon: 'download',
      keywords: 'resume cv pdf download hire',
      run: () => downloadResume(),
    },
    {
      id: 'cmd:github',
      group: 'Links',
      kind: 'command',
      title: 'GitHub — Asfandyar-creator',
      subtitle: contact.github.replace(/^https?:\/\//, ''),
      icon: 'code',
      keywords: 'github code repositories asfandyar-creator open source',
      run: () => window.open(contact.github, '_blank', 'noopener,noreferrer'),
    },
    {
      id: 'cmd:linkedin',
      group: 'Links',
      kind: 'command',
      title: 'LinkedIn — Asfandyar',
      subtitle: contact.linkedin.replace(/^https?:\/\/(www\.)?/, ''),
      icon: 'link',
      keywords: 'linkedin work connect network professional',
      run: () => window.open(contact.linkedin, '_blank', 'noopener,noreferrer'),
    },
    {
      id: 'cmd:install',
      group: 'Tools',
      kind: 'command',
      title: 'Install Asfandyar’s Desk as an app',
      subtitle: 'Own window, home-screen icon, offline shell',
      icon: 'download',
      keywords: 'pwa install app offline home screen desktop',
      run: async () => {
        const res = await promptInstall();
        if (res === 'accepted') toast('Installing Asfandyar’s Desk…', { type: 'ok' });
        else if (res === 'installed') toast('Already installed — you’re running the app now.', { type: 'ok' });
        else if (res === 'dismissed') toast('Install dismissed — try the browser menu any time.', { type: 'info' });
        else toast('Use your browser menu → Install app (iOS: Share → Add to Home Screen).', { type: 'info', duration: 5000 });
      },
    },
    {
      id: 'cmd:cat',
      group: 'Fun',
      kind: 'command',
      title: 'Focus cat mode',
      subtitle: 'Summon the studio cat',
      icon: 'paw',
      keywords: 'cat purr easter egg pet focus',
      run: () => {
        window.dispatchEvent(new CustomEvent('desk:cat'));
      },
    },
  ];
  return items;
}

function downloadResume() {
  const a = h('a', { href: contact.resume, download: contact.resumeDownload, hidden: true });
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 500);
  toast('Downloading Asfandyar’s CV…', { type: 'ok', duration: 2200, key: 'cv-download' });
}

function commandItems() {
  const mods = [
    ...assistantCommands,
    ...projectCommands,
    ...experienceCommands,
    ...snapshotCommands,
    ...contactCommands,
    ...tourCommands,
    ...settingsCommands,
  ];
  return mods.map((c) => ({
    id: `cmd:${c.id.replace(/^cmd:/, '')}`,
    group: c.group || 'Tools',
    kind: 'command',
    title: c.title,
    subtitle: c.subtitle || '',
    icon: c.icon || 'sparkle',
    keywords: c.keywords || '',
    shortcut: c.shortcut || '',
    run: c.run,
  }));
}

function buildBaseItems() {
  // Command ids are namespaced with "cmd:" uniformly.
  const cmds = commandItems().map((c) => ({ ...c, id: `cmd:${c.id.slice(4)}` }));
  const all = [
    ...surfaceItems(),
    ...cmds,
    ...utilityItems(),
    ...projectItems(),
    ...experienceItems(),
    ...faqItems(),
  ];
  // De-duplicate by id, keeping the first definition.
  const seen = new Set();
  return all.filter((it) => (seen.has(it.id) ? false : (seen.add(it.id), true)));
}

/* -------------------------------------------------------------------------- */
/* Searching + recents                                                        */
/* -------------------------------------------------------------------------- */

function questionLike(q) {
  const s = q.trim();
  if (!s) return false;
  if (/\?$/.test(s)) return true;
  if (/^(what|why|how|who|when|where|which|what'?s|can|could|would|should|do|does|did|is|are|was|were|has|have|tell|explain|describe|compare|walk|show|give|list|ask)\b/i.test(s)) return true;
  return /\b(asfandyar|asfand|he|his)\b/i.test(s) && s.split(/\s+/).length >= 3;
}

function scoreItem(item, q) {
  return (
    scoreText(q, item.title, { strong: 2.6 }) +
    scoreText(q, item.keywords || '', { strong: 1.25 }) +
    scoreText(q, item.subtitle || '', { strong: 0.9 }) +
    scoreText(q, item.group || '', { strong: 0.4 })
  );
}

function recentItems(base) {
  const recents = Array.isArray(prefs.recent) ? prefs.recent : [];
  if (!recents.length) return [];
  const map = new Map(base.map((it) => [it.id, it]));
  return recents.map((id) => map.get(id)).filter(Boolean).map((it) => ({ ...it, group: 'Recent', _recent: true }));
}

const QUICK_IDS = [
  'cmd:ai-open',
  'cmd:studio-open',
  'cmd:career-open',
  'cmd:contact-open',
  'cmd:snapshot-open',
  'cmd:tour-start',
  'cmd:shortcuts',
  'cmd:settings-open',
  'cmd:cat',
];

function resultSet(q) {
  const base = P.baseItems;
  const query = q.trim();
  if (!query) {
    const recents = recentItems(base);
    const recentIds = new Set(recents.map((r) => r.id));
    const surfaces = base.filter((it) => it.id.startsWith('surface:') && !recentIds.has(it.id));
    const quick = QUICK_IDS.map((id) => base.find((it) => it.id === id)).filter(Boolean).map((it) => ({ ...it, group: 'Quick actions' }));
    const listed = [...recents, ...surfaces, ...quick].map((it) => it.id);
    return { list: [...recents, ...surfaces, ...quick], shownAll: true, recentIds, listed };
  }

  const scored = base
    .map((it, index) => ({ it, index, score: scoreItem(it, query) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const list = scored.map((x) => x.it);
  const ai = askAiItem(query);
  const includeAi = questionLike(query) || list.length === 0;
  if (includeAi) {
    // Strong question-like phrasing goes first; otherwise AI offers to help after weak matches.
    if (questionLike(query)) list.unshift(ai);
    else list.push(ai);
  }
  return { list, shownAll: false };
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

function shortcutNode(item) {
  if (item.ai) return h('span', { class: 'enh-palette__tag enh-palette__tag--ai', text: 'AI' });
  if (Array.isArray(item.keys) && item.keys.length) {
    return h(
      'span',
      { class: 'enh-palette__keys' },
      h('kbd', { class: 'enh-kbd', text: item.keys[0] }),
      h('span', { class: 'enh-palette__then', text: 'then' }),
      h('kbd', { class: 'enh-kbd', text: item.keys[1] }),
    );
  }
  if (item.shortcut) {
    const parts = String(item.shortcut).split(/\s+/).filter(Boolean);
    return h('span', { class: 'enh-palette__keys' }, ...parts.map((p) => h('kbd', { class: 'enh-kbd', text: p })));
  }
  if (item.badge) return h('span', { class: 'enh-palette__badge', text: item.badge });
  return null;
}

function renderResults(resetActive = true) {
  const refs = P.refs;
  if (!refs) return;
  const query = P.query;
  const { list } = resultSet(query);
  P.flat = list;
  if (resetActive) P.active = Math.min(P.active, Math.max(0, list.length - 1));
  if (P.active < 0) P.active = 0;

  const frag = document.createDocumentFragment();
  let lastGroup = null;
  const optionEls = [];
  let optionIndex = 0;

  for (const item of list) {
    if (item.group !== lastGroup) {
      lastGroup = item.group;
      frag.appendChild(h('div', { class: 'enh-palette__group', attrs: { role: 'presentation' } }, h('span', { text: item.group }), item.group === 'Recent' ? h('span', { class: 'enh-palette__groupnote', text: 'cleared in Settings' }) : null));
    }
    const idx = optionIndex++;
    const opt = h(
      'button',
      {
        type: 'button',
        class: ['enh-palette__opt', item.ai ? 'enh-palette__opt--ai' : '', item._recent ? 'is-recent' : ''].filter(Boolean).join(' '),
        id: `enh-pal-opt-${idx}`,
        dataset: { itemId: item.id, index: String(idx) },
        attrs: { role: 'option', 'aria-selected': 'false', tabindex: '-1' },
        on: {
          click: () => runItem(item),
          pointermove: (e) => {
            if (e.pointerType === 'touch') return;
            if (P.active !== idx) setActive(idx, { scroll: false });
          },
        },
      },
      h('span', { class: 'enh-palette__opt-ico', html: icon(item.icon || 'sparkle', 17) }),
      h(
        'span',
        { class: 'enh-palette__opt-text' },
        h('span', { class: 'enh-palette__opt-title', html: query ? highlightMatch(item.title, query) : escapeText(item.title) }),
        item.subtitle ? h('span', { class: 'enh-palette__opt-sub', html: query ? highlightMatch(item.subtitle, query) : escapeText(item.subtitle) }) : null,
      ),
      h('span', { class: 'enh-palette__opt-right' }, shortcutNode(item), h('span', { class: 'enh-palette__opt-enter', html: icon('corner-down', 14) })),
    );
    optionEls.push(opt);
    frag.appendChild(opt);
  }

  refs.list.replaceChildren(frag);
  refs.list.scrollTop = 0;
  refs.optionEls = optionEls;
  refs.empty.hidden = list.length > 0;
  refs.list.hidden = list.length === 0;
  refs.askHint.hidden = list.length > 0 ? !questionLike(query) : true;
  refs.input.setAttribute('aria-expanded', String(list.length > 0));
  setActive(Math.min(Math.max(P.active, 0), Math.max(0, list.length - 1)), { scroll: false, force: true });
}

function escapeText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setActive(index, { scroll = true, force = false } = {}) {
  const refs = P.refs;
  if (!refs) return;
  if (!P.flat.length) {
    P.active = 0;
    refs.input.removeAttribute('aria-activedescendant');
    return;
  }
  const next = ((index % P.flat.length) + P.flat.length) % P.flat.length;
  if (!force && next === P.active && refs.optionEls[next]?.getAttribute('aria-selected') === 'true') return;
  P.active = next;
  refs.optionEls.forEach((el, i) => {
    const on = i === next;
    el.classList.toggle('is-active', on);
    el.setAttribute('aria-selected', String(on));
  });
  const el = refs.optionEls[next];
  if (el) {
    refs.input.setAttribute('aria-activedescendant', el.id);
    if (scroll) el.scrollIntoView({ block: 'nearest' });
  }
}

function recordRecent(item) {
  if (!item || item.ai || item._recent) return;
  const recents = Array.isArray(prefs.recent) ? prefs.recent.slice() : [];
  const next = [item.id, ...recents.filter((id) => id !== item.id)].slice(0, MAX_RECENT);
  prefs.recent = next;
  savePrefs();
}

function runItem(item) {
  if (!item) return;
  recordRecent(item);
  const layer = P.layer;
  closePalette('run');
  // Give the closing leaves a beat, then hand over to the action.
  setTimeout(() => {
    try {
      const out = item.run?.();
      if (out && typeof out.catch === 'function') out.catch((err) => console.warn('[desk] command failed', err));
    } catch (err) {
      console.warn('[desk] command failed', err);
      toast('That command didn’t finish — try again.', { type: 'warn' });
    }
  }, 40);
  return layer;
}

/* -------------------------------------------------------------------------- */
/* Open / close + events                                                      */
/* -------------------------------------------------------------------------- */

function buildPalette() {
  const input = h('input', {
    id: 'enh-palette-input',
    type: 'text',
    class: 'enh-palette__input',
    placeholder: 'Search the desk, jump to a project, or ask anything…',
    autocomplete: 'off',
    spellcheck: 'false',
    role: 'combobox',
    attrs: {
      'aria-label': 'Search commands, projects and questions',
      'aria-expanded': 'true',
      'aria-controls': 'enh-palette-list',
      'aria-autocomplete': 'list',
      'aria-haspopup': 'listbox',
      enterkeyhint: 'go',
    },
  });

  const list = h('div', {
    id: 'enh-palette-list',
    class: 'enh-palette__list',
    attrs: { role: 'listbox', 'aria-label': 'Results' },
  });
  const empty = h(
    'div',
    { class: 'enh-palette__empty', hidden: true },
    h('span', { class: 'enh-palette__empty-ico', html: icon('search', 20) }),
    h('b', { text: 'Nothing matches that' }),
    h('span', { text: 'Try another word, or ask Desk AI below.' }),
  );
  const askHint = h(
    'p',
    { class: 'enh-palette__askhint', hidden: true },
    h('span', { html: icon('sparkle', 13) }),
    h('span', { text: 'Questions go to Desk AI — press Enter to ask.' }),
  );

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn enh-palette__close',
    attrs: { 'aria-label': 'Close command menu', title: 'Close (Esc)' },
    html: icon('close', 17),
    on: { click: () => closePalette('close') },
  });

  const askBtn = h('button', {
    type: 'button',
    class: 'enh-palette__askbtn',
    html: `${icon('sparkle', 13)}<span>Ask Desk AI</span>`,
    on: {
      click: () => {
        const q = P.query.trim();
        closePalette('ask');
        setTimeout(() => openAssistant(q || null), 40);
      },
    },
  });

  const modal = h(
    'div',
    { class: 'enh-palette', attrs: { role: 'document' } },
    h(
      'div',
      { class: 'enh-palette__search' },
      h('span', { class: 'enh-palette__searchico', html: icon('search', 18) }),
      input,
      closeBtn,
    ),
    empty,
    list,
    askHint,
    h(
      'div',
      { class: 'enh-palette__foot' },
      h(
        'div',
        { class: 'enh-palette__hints' },
        h('span', {}, h('kbd', { class: 'enh-kbd', text: '↑' }), h('kbd', { class: 'enh-kbd', text: '↓' }), h('span', { text: ' navigate' })),
        h('span', {}, h('kbd', { class: 'enh-kbd', text: '↵' }), h('span', { text: ' open' })),
        h('span', { class: 'enh-palette__hintwide' }, h('kbd', { class: 'enh-kbd', text: 'esc' }), h('span', { text: ' close' })),
      ),
      h('div', { class: 'enh-palette__footright' }, askBtn),
    ),
  );

  const refs = { modal, input, list, empty, askHint, optionEls: [] };
  P.refs = refs;

  input.addEventListener('input', () => {
    P.query = input.value;
    P.active = 0;
    renderResults(true);
  });

  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      setActive(P.active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      setActive(P.active - 1);
    } else if (e.key === 'Home' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      setActive(P.flat.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const item = P.flat[P.active];
      if (item) runItem(item);
      else if (P.query.trim()) {
        const q = P.query.trim();
        closePalette('ask');
        setTimeout(() => openAssistant(q), 40);
      }
    } else if (e.key === 'Tab') {
      // Keep focus in the input while the menu is open; the trap handles layer edges.
      e.preventDefault();
    }
  });

  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closePalette('escape');
    }
  });

  return refs;
}

export function openPalette(initialQuery = '') {
  if (P.layer) {
    if (initialQuery) {
      P.refs.input.value = initialQuery;
      P.query = initialQuery;
      P.active = 0;
      renderResults(true);
    }
    P.refs.input.focus();
    return P.layer;
  }
  markFeature('palette');
  P.baseItems = buildBaseItems();
  P.query = initialQuery || '';
  P.active = 0;

  const refs = buildPalette();
  refs.input.value = P.query;

  P.layer = openLayer({
    id: LAYER_ID,
    node: refs.modal,
    className: 'enh-layer--palette',
    layerType: 'palette',
    ariaLabel: 'Command menu',
    initialFocus: refs.input,
    dismissBackdrop: true,
    onClose: () => {
      P.layer = null;
      P.refs = null;
      P.flat = [];
      P.query = '';
    },
  });

  renderResults(true);
  requestAnimationFrame(() => {
    if (P.layer && P.refs) {
      P.refs.input.focus({ preventScroll: true });
      // Re-render once more in case the layer animation settles layout (harmless).
      setActive(P.active, { scroll: false });
    }
  });
  return P.layer;
}

export function closePalette(reason = 'close') {
  const layer = P.layer || layerStack.find((l) => l.id === LAYER_ID);
  if (!layer) return false;
  // onClose resets P; do the cleanup through the layer stack.
  closeLayerById(LAYER_ID, reason);
  return true;
}

export function togglePalette() {
  if (layerStack.some((l) => l.id === LAYER_ID)) closePalette('toggle');
  else openPalette();
}

export function isPaletteOpen() {
  return layerStack.some((l) => l.id === LAYER_ID);
}

/* -------------------------------------------------------------------------- */
/* Shortcut sheet (?)                                                         */
/* -------------------------------------------------------------------------- */

function kbdGroup(keys, sep = '+') {
  const arr = Array.isArray(keys) ? keys : [keys];
  const wrap = h('span', { class: 'enh-kbd-group' });
  arr.forEach((k, i) => {
    if (i) wrap.append(h('span', { class: 'enh-kbd-sep', text: sep }));
    wrap.append(h('kbd', { class: 'enh-kbd', text: k }));
  });
  return wrap;
}

function shortcutsSheet() {
  const mod = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
  const groups = [
    {
      title: 'Anywhere',
      icon: 'command',
      rows: [
        { keys: [mod, 'K'], label: 'Open / close the command menu', note: 'Works even while typing in a field' },
        { keys: ['Alt', 'A'], label: 'Ask Desk AI', note: 'Opens the assistant drawer' },
        { keys: ['Alt', 'M'], label: 'Message Asfandyar', note: 'Opens the contact form' },
        { keys: ['Alt', 'R'], label: 'Recruiter snapshot', note: 'One-page brief, ready to print' },
        { keys: ['?'], label: 'This shortcut sheet' },
        { keys: ['Esc'], label: 'Close the top panel, drawer or tour' },
      ],
    },
    {
      title: 'Getting around',
      icon: 'arrow-right',
      chords: true,
      rows: [
        { keys: ['G', 'then', 'P'], chord: ['G', 'P'], label: 'Projects' },
        { keys: ['G', 'then', 'E'], chord: ['G', 'E'], label: 'Experience' },
        { keys: ['G', 'then', 'A'], chord: ['G', 'A'], label: 'About' },
        { keys: ['G', 'then', 'C'], chord: ['G', 'C'], label: 'Contact' },
        { keys: ['G', 'then', 'M'], chord: ['G', 'M'], label: 'Now playing' },
        { keys: ['G', 'then', 'H'], chord: ['G', 'H'], label: 'Cluster Telemetry' },
      ],
    },
    {
      title: 'Guided tour',
      icon: 'play',
      rows: [
        { keys: ['T'], label: 'Start or resume the tour', note: 'Shift+T also works' },
        { keys: ['→'], label: 'Next step' },
        { keys: ['←'], label: 'Previous step' },
        { keys: ['Esc'], label: 'Leave the tour (resumes where you stopped)' },
      ],
    },
    {
      title: 'Project studio',
      icon: 'layers',
      rows: [
        { keys: ['←', '→'], label: 'Previous / next project' },
        { keys: ['B'], label: 'Bookmark the open project' },
        { keys: ['C'], label: 'Add it to the comparison' },
        { keys: ['/'], label: 'Jump to search' },
      ],
    },
    {
      title: 'Message form',
      icon: 'message',
      rows: [
        { keys: [mod, 'Enter'], label: 'Send the message' },
        { keys: ['Esc'], label: 'Close — your draft stays saved' },
      ],
    },
    {
      title: 'A little fun',
      icon: 'paw',
      rows: [
        { keys: ['C', 'A', 'T'], label: 'Type “cat” to summon the studio cat', note: 'Works with no panel open' },
        { keys: ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A'], label: 'The old Konami code', note: 'Something purrs' },
      ],
    },
  ];

  let lastChordAt = 0;
  let chordTimer = 0;
  const chordBadge = h('span', { class: 'enh-shortcuts__chord', hidden: true, attrs: { 'aria-live': 'polite' } });

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close keyboard shortcuts', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(SHORTCUTS_ID) },
  });

  const modal = h(
    'div',
    { class: 'enh-modal enh-shortcuts', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-modal__head' },
      h('div', {}, h('p', { class: 'enh-kicker', text: 'Keyboard' }), h('h2', { id: 'enh-shortcuts-title', class: 'enh-modal__title', text: 'Shortcuts' })),
      h('div', { class: 'enh-modal__tools' }, closeBtn),
    ),
    h(
      'div',
      { class: 'enh-shortcuts__grid' },
      ...groups.map((g) =>
        h(
          'section',
          { class: 'enh-shortcuts__group' },
          h('h3', { class: 'enh-shortcuts__h' }, h('span', { html: icon(g.icon, 15) }), g.title),
          g.chords
            ? h(
                'div',
                { class: 'enh-shortcuts__list' },
                ...g.rows.map((r, idx) =>
                  h(
                    'button',
                    {
                      type: 'button',
                      class: 'enh-shortcuts__row enh-shortcuts__row--go',
                      dataset: { go: r.chord[1].toLowerCase() },
                      title: `Go to ${r.label}`,
                      on: {
                        click: () => {
                          closeLayerById(SHORTCUTS_ID, 'navigate');
                          setTimeout(() => goToSurface(SURFACE_KEYWORDS_KEY[r.chord[1]] || r.chord[1].toLowerCase()), 40);
                        },
                      },
                    },
                    h('span', { class: 'enh-shortcuts__keys' }, h('kbd', { class: 'enh-kbd', text: 'G' }), h('span', { class: 'enh-kbd-sep', text: 'then' }), h('kbd', { class: 'enh-kbd', text: r.chord[1] })),
                    h('span', { class: 'enh-shortcuts__label' }, r.label),
                    h('span', { class: 'enh-shortcuts__goico', html: icon('arrow-right', 14) }),
                  ),
                ),
              )
            : h(
                'div',
                { class: 'enh-shortcuts__list' },
                ...g.rows.map((r) =>
                  h(
                    'div',
                    { class: 'enh-shortcuts__row' },
                    h('span', { class: 'enh-shortcuts__keys' }, ...r.keys.map((k, i) => (k === 'then' ? h('span', { class: 'enh-kbd-sep', text: 'then' }) : k.startsWith('Click') ? h('span', { class: 'enh-kbd enh-kbd--wide', text: k }) : h('kbd', { class: 'enh-kbd', text: k })))),
                    h('span', { class: 'enh-shortcuts__text' }, h('span', { class: 'enh-shortcuts__label', text: r.label }), r.note ? h('span', { class: 'enh-shortcuts__note', text: r.note }) : null),
                  ),
                ),
              ),
        ),
      ),
    ),
    h('p', { class: 'enh-shortcuts__foot' }, h('span', { html: icon('info', 14) }), h('span', { text: 'Single-key shortcuts pause while you’re typing in a field, and wait until the room has finished loading. ' }), chordBadge),
  );

  return { modal, chordBadge };
}

const SURFACE_KEYWORDS_KEY = { P: 'projects', E: 'experience', A: 'about', C: 'contact', M: 'music', H: 'homelab' };

export function openShortcuts() {
  if (layerStack.some((l) => l.id === SHORTCUTS_ID)) return true;
  markFeature('palette');
  const { modal } = shortcutsSheet();
  openLayer({
    id: SHORTCUTS_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--shortcuts',
    layerType: 'modal',
    ariaLabel: 'Keyboard shortcuts',
    labelledBy: 'enh-shortcuts-title',
    initialFocus: '.enh-shortcuts .enh-iconbtn',
    onClose: () => {},
  });
  return true;
}

export function closeShortcuts() {
  closeLayerById(SHORTCUTS_ID, 'api');
}

export function toggleShortcuts() {
  if (layerStack.some((l) => l.id === SHORTCUTS_ID)) closeShortcuts();
  else openShortcuts();
}

export { questionLike };
