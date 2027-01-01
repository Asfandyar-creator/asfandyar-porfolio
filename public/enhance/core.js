// Shared kernel for the enhanced layer: preferences, DOM helpers, icons,
// markdown, layers (modals/drawers with focus trapping), toasts, clipboard
// and the tiny activity tracker. Everything here is dependency-free.

export const VERSION = '2.0.0';
const LS_PREFIX = 'desk.enh.';

/* -------------------------------------------------------------------------- */
/* Storage + preferences                                                      */
/* -------------------------------------------------------------------------- */

export const store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(LS_PREFIX + key);
    } catch {}
  },
  keys() {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith(LS_PREFIX));
    } catch {
      return [];
    }
  },
};

const DEFAULT_PREFS = {
  accent: 'emerald',
  text: 'md',
  motion: 'system',
  bookmarks: [],
  recent: [],
  tour: { done: false, step: 0 },
  activity: { surfaces: [], features: [] },
  flags: {},
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export const prefs = (() => {
  const saved = store.get('prefs', {});
  const merged = clone(DEFAULT_PREFS);
  if (saved && typeof saved === 'object') {
    for (const key of Object.keys(DEFAULT_PREFS)) {
      if (saved[key] === undefined) continue;
      const def = DEFAULT_PREFS[key];
      if (def && typeof def === 'object' && !Array.isArray(def) && saved[key] && typeof saved[key] === 'object') {
        merged[key] = { ...def, ...saved[key] };
      } else if (Array.isArray(def)) {
        merged[key] = Array.isArray(saved[key]) ? saved[key] : def;
      } else {
        merged[key] = saved[key];
      }
    }
  }
  return merged;
})();

let saveTimer = null;
export function savePrefs(now = false) {
  if (now) {
    clearTimeout(saveTimer);
    store.set('prefs', prefs);
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => store.set('prefs', prefs), 120);
}

const ACCENTS = new Set(['emerald', 'amber', 'cyan', 'violet', 'rose']);
const TEXT_SIZES = new Set(['sm', 'md', 'lg', 'xl']);

export function applyPrefs() {
  const root = document.documentElement;
  root.dataset.enhAccent = ACCENTS.has(prefs.accent) ? prefs.accent : 'emerald';
  root.dataset.enhText = TEXT_SIZES.has(prefs.text) ? prefs.text : 'md';
  if (prefs.motion === 'reduce') root.dataset.enhMotion = 'reduce';
  else delete root.dataset.enhMotion;
}

/* -------------------------------------------------------------------------- */
/* DOM helpers                                                                */
/* -------------------------------------------------------------------------- */

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  const PROPS = new Set([
    'type', 'value', 'checked', 'disabled', 'placeholder', 'id', 'href', 'title', 'hidden', 'tabIndex',
    'htmlFor', 'download', 'required', 'name', 'autocomplete', 'maxLength', 'spellcheck', 'min', 'max',
    'rows', 'cols', 'selected', 'open', 'ariaLabel', 'ariaHidden', 'ariaPressed', 'ariaExpanded',
    'ariaSelected', 'ariaCurrent', 'ariaLive', 'ariaInvalid', 'ariaControls', 'ariaDescribedBy',
    'ariaModal', 'ariaActiveDescendant', 'ariaHasPopup', 'ariaBusy', 'role', 'dir', 'lang', 'src', 'alt',
  ]);
  if (props && typeof props === 'object') {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === 'class') el.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : value;
      else if (key === 'text') el.textContent = value;
      else if (key === 'html') el.innerHTML = value;
      else if (key === 'style' && typeof value === 'object') {
        for (const [prop, val] of Object.entries(value)) {
          if (val == null) continue;
          if (prop.startsWith('--')) el.style.setProperty(prop, String(val));
          else el.style[prop] = val;
        }
      }
      else if (key === 'dataset') Object.assign(el.dataset, value);
      else if (key === 'attrs') {
        for (const [a, v] of Object.entries(value)) if (v != null && v !== false) el.setAttribute(a, v === true ? '' : v);
      } else if (key === 'on' && typeof value === 'object') {
        for (const [ev, fn] of Object.entries(value)) if (typeof fn === 'function') el.addEventListener(ev, fn);
      } else if (/^aria[A-Z]/.test(key)) {
        el.setAttribute(key.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), value === true ? 'true' : value);
      } else if (key === 'tabIndex' || PROPS.has(key)) {
        el[key] = value === true ? (key.startsWith('aria') ? 'true' : true) : value;
      } else el.setAttribute(key, value === true ? '' : value);
    }
  }
  appendChildren(el, children);
  return el;
}

function appendChildren(el, children) {
  for (const child of children) {
    if (child == null || child === false || child === true) continue;
    if (Array.isArray(child)) appendChildren(el, child);
    else if (child instanceof Node) el.appendChild(child);
    else el.appendChild(document.createTextNode(String(child)));
  }
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function debounce(fn, ms = 120) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

export function uid(prefix = 'enh') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function isFlat() {
  return document.documentElement.classList.contains('flat');
}

export function systemReducedMotion() {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function prefersReducedMotion() {
  return prefs.motion === 'reduce' || systemReducedMotion();
}

/** True once the loader/intro are out of the way and the desk can respond. */
export function isRoomReady() {
  if (isFlat()) return true;
  const loader = document.getElementById('loader');
  if (loader && !loader.classList.contains('done')) return false;
  const body = document.body.classList;
  if (body.contains('opening') || body.contains('intro')) return false;
  return true;
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

const ICONS = {
  sparkle: '<path d="M12 2.8l2 5.9 5.9 2-5.9 2-2 5.9-2-5.9-5.9-2 5.9-2z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  command: '<path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0 0-6z"/>',
  play: '<path d="M7 4.6l12 7.4-12 7.4z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  'arrow-right': '<path d="M4 12h15M13 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  'arrow-up': '<path d="M12 20V5M6 11l6-6 6 6"/>',
  'arrow-down': '<path d="M12 4v15M6 13l6 6 6-6"/>',
  'chevron-right': '<path d="M9 5l7 7-7 7"/>',
  'chevron-left': '<path d="M15 5l-7 7 7 7"/>',
  'chevron-down': '<path d="M5 9l7 7 7-7"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  check: '<path d="M4.5 12.5l5 5L20 6.5"/>',
  bookmark: '<path d="M6.5 4h11v16.5l-5.5-3.8-5.5 3.8z"/>',
  share: '<circle cx="6" cy="12" r="2.4"/><circle cx="17.5" cy="5.5" r="2.4"/><circle cx="17.5" cy="18.5" r="2.4"/><path d="M8.2 10.9l7-4.2M8.2 13.1l7 4.2"/>',
  printer: '<path d="M7 8V4h10v4M7 17H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><rect x="7" y="13.5" width="10" height="6.5" rx="1"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  send: '<path d="M20.5 3.5L3.5 10.8l6.6 2.6 2.6 6.6z"/><path d="M20.5 3.5L10.1 13.4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  volume: '<path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>',
  trash: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10 11v5M14 11v5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  briefcase: '<rect x="3" y="7.5" width="18" height="12.5" rx="2"/><path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M3 13h18"/>',
  pin: '<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
  compare: '<path d="M4 5h6v14H4zM14 5h6v14h-6zM12 3v18"/>',
  layers: '<path d="M12 3.5l8.5 4.5L12 12.5 3.5 8z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.5L12 21l8.5-4.5"/>',
  refresh: '<path d="M20 11.5a8 8 0 1 0-2.2 5.8M20 5.5v6h-6"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.2M10 10h.2M13.5 10h.2M17 10h.2M7.5 14h9"/>',
  paw: '<circle cx="6.2" cy="10" r="1.7"/><circle cx="9.8" cy="6.4" r="1.7"/><circle cx="14.2" cy="6.4" r="1.7"/><circle cx="17.8" cy="10" r="1.7"/><path d="M12 11.2c-3 0-5.6 2.6-5.6 5.1 0 1.6 1.3 2.4 2.8 2.4 1.1 0 1.8-.5 2.8-.5s1.7.5 2.8.5c1.5 0 2.8-.8 2.8-2.4 0-2.5-2.6-5.1-5.6-5.1z"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2.2-.9 2.2-2 0-.8-.4-1.4-.4-2 0-1 .8-1.7 1.9-1.7H18a3.3 3.3 0 0 0 3-3.3C21 6.4 17 3 12 3z"/><circle cx="7.6" cy="11" r="1"/><circle cx="10.2" cy="7.4" r="1"/><circle cx="14.6" cy="7.6" r="1"/>',
  type: '<path d="M4 7V5h16v2M12 5v14M9 19h6"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M9.5 20v-6h5v6"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5.5l-3 13"/>',
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
  message: '<path d="M4 5.5h16v11H10l-5 4v-4H4z"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9M12 16.8v.2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  shield: '<path d="M12 3.5l7 2.8v5.5c0 4.3-2.9 7.4-7 8.7-4.1-1.3-7-4.4-7-8.7V6.3z"/><path d="M9 12l2.2 2.2L15 10.4"/>',
  'corner-down': '<path d="M5 5v7a3 3 0 0 0 3 3h11M14 10l5 5-5 5"/>',
  reset: '<path d="M4 5v5h5"/><path d="M5.5 15a7.5 7.5 0 1 0 1.2-8.5L4 10"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
  monitor: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  server: '<rect x="3.5" y="4" width="17" height="6.5" rx="1.8"/><rect x="3.5" y="13.5" width="17" height="6.5" rx="1.8"/><path d="M7 7.2h.2M7 16.8h.2M11 7.2h6M11 16.8h6"/>',
  trophy: '<path d="M8 4h8v4.5a4 4 0 0 1-8 0zM8 6H4.5v1.5A3 3 0 0 0 8 10.5M16 6h3.5v1.5a3 3 0 0 1-3.5 3M12 12.5V17M8.5 20.5h7M9.5 17h5"/>',
  cat: '<path d="M5 9.5L4.5 4l4 2.6a8.6 8.6 0 0 1 7 0L19.5 4 19 9.5a7.6 7.6 0 0 1 1 3.9c0 4-3.6 6.6-8 6.6s-8-2.6-8-6.6a7.6 7.6 0 0 1 1-3.9z"/><path d="M9 13.2v.2M15 13.2v.2M10.2 16.4c1.1.9 2.5.9 3.6 0"/>',
};

export function icon(name, size = 18, extraClass = '') {
  const body = ICONS[name] || ICONS.info;
  const s = Number(size) || 18;
  return `<svg class="enh-ico${extraClass ? ' ' + extraClass : ''}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function iconEl(name, size = 18, extraClass = '') {
  const wrap = document.createElement('span');
  wrap.className = 'enh-ico-wrap';
  wrap.innerHTML = icon(name, size, extraClass);
  return wrap.firstElementChild;
}

export function kbd(keys) {
  const parts = Array.isArray(keys) ? keys : [keys];
  const el = h('span', { class: 'enh-kbd-group' });
  parts.forEach((k, i) => {
    if (i) el.append(h('span', { class: 'enh-kbd-sep', text: '+' }));
    el.append(h('kbd', { class: 'enh-kbd', text: k }));
  });
  return el;
}

/* -------------------------------------------------------------------------- */
/* Markdown (safe, tiny)                                                      */
/* -------------------------------------------------------------------------- */

function inlineFormat(segment) {
  let s = segment;
  // Markdown links first so their URLs are not re-linked below.
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, (_, label, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Bare URLs (not those already inside href="..." or a link's text directly after '>').
  s = s.replace(/(^|[\s(])((?:https?:\/\/|mailto:)[^\s<)]+[^\s<).,;:!?])/g, (_, pre, url) => {
    return `${pre}<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
  });
  return s;
}

function inline(src) {
  // Split around `code` spans so nothing inside them is formatted.
  return src
    .split(/(`[^`\n]+`)/g)
    .map((part) => {
      if (/^`[^`\n]+`$/.test(part)) return `<code>${part.slice(1, -1)}</code>`;
      return inlineFormat(part);
    })
    .join('');
}

/** Convert the assistant's small Markdown dialect to sanitized HTML. */
export function mdToHtml(raw) {
  const source = String(raw ?? '').replace(/\r\n/g, '\n');
  const lines = source.split('\n');
  const out = [];
  let list = null; // 'ul' | 'ol'
  let para = [];

  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    para = [];
  };
  const closeList = () => {
    if (!list) return;
    out.push(`</${list}>`);
    list = null;
  };
  const openList = (kind) => {
    if (list === kind) return;
    closeList();
    flushPara();
    out.push(`<${kind}>`);
    list = kind;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flushPara();
      closeList();
      continue;
    }
    const bullet = /^\s*[-•*]\s+(.*)$/.exec(line);
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line);
    const heading = /^\s*#{1,3}\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      closeList();
      out.push(`<p class="enh-md-h"><strong>${inline(escapeHtml(heading[1]))}</strong></p>`);
      continue;
    }
    if (bullet) {
      openList('ul');
      out.push(`<li>${inline(escapeHtml(bullet[1]))}</li>`);
      continue;
    }
    if (numbered) {
      openList('ol');
      out.push(`<li>${inline(escapeHtml(numbered[2]))}</li>`);
      continue;
    }
    closeList();
    para.push(escapeHtml(trimmed));
  }
  flushPara();
  closeList();
  return out.join('');
}

/** Plain-text version of an assistant answer for copy buttons and speech. */
export function mdToPlain(raw) {
  return String(raw ?? '')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-•]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/* -------------------------------------------------------------------------- */
/* Clipboard + share                                                          */
/* -------------------------------------------------------------------------- */

export async function copyText(text) {
  const value = String(text ?? '');
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function shareLink({ title, text, url }) {
  const link = url || location.href;
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: link });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }
  const ok = await copyText(link);
  toast(ok ? 'Link copied to clipboard' : 'Could not copy the link — copy it from the address bar.', {
    type: ok ? 'ok' : 'error',
  });
  return ok ? 'copied' : 'failed';
}

/* -------------------------------------------------------------------------- */
/* Layers: accessible modals/drawers with a focus trap                        */
/* -------------------------------------------------------------------------- */

export const layerStack = [];
let portal = null;

export function getPortal() {
  if (!portal || !portal.isConnected) {
    portal = document.getElementById('enh-portal');
    if (!portal) {
      portal = h('div', { id: 'enh-portal', class: 'enh' });
      document.body.appendChild(portal);
    }
  }
  return portal;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), video[controls], audio[controls], [tabindex]:not([tabindex="-1"])';

function focusableIn(root) {
  return $$(FOCUSABLE, root).filter((el) => {
    if (el.hidden || el.closest('[hidden]')) return false;
    if (el.getAttribute('aria-hidden') === 'true') return false;
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') return false;
    return el.getClientRects().length > 0;
  });
}

export function topLayer() {
  return layerStack[layerStack.length - 1] || null;
}

export function isTopLayer(id) {
  return topLayer()?.id === id;
}

export function hasOpenLayer() {
  return layerStack.length > 0;
}

const CLOSE_MS = 170;

export function openLayer(options) {
  const {
    id = uid('layer'),
    node,
    onClose,
    className = '',
    role = 'dialog',
    ariaLabel,
    labelledBy,
    ariaModal = true,
    dismissBackdrop = true,
    closeOnEscape = true,
    initialFocus,
    layerType = 'modal',
  } = options;
  const host = getPortal();

  // Replace a previous layer with the same id (closing or open).
  for (const existing of layerStack.filter((l) => l.id === id)) closeLayer(existing, 'replace');
  $$(`[data-layer-id="${id}"]`, host).forEach((n) => n.remove());

  const el = h('div', {
    class: ['enh-layer', `enh-layer--${layerType}`, className].filter(Boolean).join(' '),
    dataset: { layerId: id },
    attrs: { role, 'aria-modal': ariaModal ? 'true' : undefined },
  });
  el.tabIndex = -1;
  if (ariaLabel) el.setAttribute('aria-label', ariaLabel);
  if (labelledBy) el.setAttribute('aria-labelledby', labelledBy);
  el.appendChild(node);
  host.appendChild(el);

  const previousFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  let closed = false;

  const layer = {
    id,
    type: layerType,
    node: el,
    panel: node,
    previousFocus,
    dismissBackdrop,
    closeOnEscape,
    onClose,
    close: (reason = 'dismiss') => closeLayer(layer, reason),
  };
  layerStack.push(layer);
  document.documentElement.classList.add('enh-layer-open');

  if (dismissBackdrop) {
    el.addEventListener('pointerdown', (e) => {
      layer._downOnBackdrop = e.target === el;
    });
    el.addEventListener('click', (e) => {
      if (e.target === el && layer._downOnBackdrop !== false) layer.close('backdrop');
      layer._downOnBackdrop = undefined;
    });
  }

  const focusTarget = () => {
    let target = null;
    if (initialFocus) {
      target = typeof initialFocus === 'string' ? $(initialFocus, node) : initialFocus;
    }
    if (!target) target = $('[data-autofocus]', node);
    if (!target) target = focusableIn(node)[0];
    if (!target) target = el;
    try {
      target.focus({ preventScroll: true });
    } catch {
      try {
        target.focus();
      } catch {}
    }
  };
  requestAnimationFrame(() => {
    if (closed) return;
    el.classList.add('is-open');
    focusTarget();
  });

  return layer;
}

export function closeLayer(layer, reason = 'dismiss') {
  if (!layer || layer._closed) return;
  layer._closed = true;
  const index = layerStack.indexOf(layer);
  if (index >= 0) layerStack.splice(index, 1);
  if (!layerStack.length) document.documentElement.classList.remove('enh-layer-open');

  // Restore focus before the node disappears.
  const active = document.activeElement;
  const focusWasInside = !active || active === document.body || layer.node.contains(active);
  if (layerStack.length === 0 && layer.previousFocus && layer.previousFocus.isConnected && focusWasInside) {
    try {
      layer.previousFocus.focus({ preventScroll: true });
    } catch {}
  } else if (layerStack.length > 0 && focusWasInside) {
    const top = topLayer();
    const first = focusableIn(top.node)[0] || top.node;
    try {
      first.focus({ preventScroll: true });
    } catch {}
  }

  try {
    layer.onClose?.(reason);
  } catch (err) {
    console.warn('[desk] layer onClose failed', err);
  }

  layer.node.classList.remove('is-open');
  layer.node.classList.add('is-closing');
  layer.node.style.pointerEvents = 'none';
  const remove = () => layer.node.remove();
  if (prefersReducedMotion()) remove();
  else setTimeout(remove, CLOSE_MS + 30);
}

export function closeLayerById(id, reason = 'dismiss') {
  const layer = [...layerStack].reverse().find((l) => l.id === id);
  if (layer) closeLayer(layer, reason);
  return Boolean(layer);
}

export function closeAllLayers(reason = 'dismiss') {
  [...layerStack].reverse().forEach((l) => closeLayer(l, reason));
}

function onLayerKeydown(e) {
  const top = topLayer();
  if (!top) return;
  if (e.key === 'Escape') {
    if (top.closeOnEscape === false) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    top.close('escape');
    return;
  }
  if (e.key === 'Tab') {
    const list = focusableIn(top.node);
    if (!list.length) {
      e.preventDefault();
      top.node.focus?.();
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    const active = document.activeElement;
    if (!top.node.contains(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    } else if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }
}

let layerKeysInstalled = false;
export function installLayerKeys() {
  if (layerKeysInstalled) return;
  layerKeysInstalled = true;
  window.addEventListener('keydown', onLayerKeydown, true);
}

/* -------------------------------------------------------------------------- */
/* Toasts                                                                     */
/* -------------------------------------------------------------------------- */

let toastRegion = null;
function getToastRegion() {
  if (toastRegion && toastRegion.isConnected) return toastRegion;
  toastRegion = document.getElementById('enh-toasts');
  if (!toastRegion) {
    toastRegion = h('div', {
      id: 'enh-toasts',
      class: 'enh enh-toasts',
      attrs: { role: 'region', 'aria-label': 'Notifications', 'aria-live': 'polite' },
    });
    document.body.appendChild(toastRegion);
  }
  return toastRegion;
}

export function toast(message, { type = 'info', duration = 4200, action = null, icon: iconName = null, key = null } = {}) {
  const region = getToastRegion();
  if (key) $$(`[data-toast-key="${key}"]`, region).forEach((n) => n.remove());
  while (region.children.length >= 4) region.firstElementChild?.remove();

  const iconFor = iconName || (type === 'ok' ? 'check' : type === 'error' ? 'info' : type === 'warn' ? 'info' : 'sparkle');
  const node = h(
    'div',
    {
      class: `enh-toast enh-toast--${type}`,
      dataset: key ? { toastKey: key } : undefined,
      attrs: { role: type === 'error' ? 'alert' : 'status' },
    },
    h('span', { class: 'enh-toast__icon', html: icon(iconFor, 16) }),
    h('span', { class: 'enh-toast__msg', text: message }),
  );

  let timer = null;
  let remaining = duration;
  let startedAt = 0;
  const dismiss = () => {
    clearTimeout(timer);
    node.classList.remove('is-in');
    node.classList.add('is-out');
    setTimeout(() => node.remove(), prefersReducedMotion() ? 0 : 220);
  };
  const arm = () => {
    if (!duration) return;
    startedAt = Date.now();
    timer = setTimeout(dismiss, remaining);
  };
  const pause = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    remaining -= Date.now() - startedAt;
  };
  node.addEventListener('pointerenter', pause);
  node.addEventListener('pointerleave', () => {
    if (!node.classList.contains('is-out')) arm();
  });

  if (action && action.label && typeof action.fn === 'function') {
    node.append(
      h('button', {
        type: 'button',
        class: 'enh-toast__action',
        text: action.label,
        on: {
          click: () => {
            dismiss();
            try {
              action.fn();
            } catch (err) {
              console.warn('[desk] toast action failed', err);
            }
          },
        },
      }),
    );
  }
  node.append(
    h('button', {
      type: 'button',
      class: 'enh-toast__close',
      ariaLabel: 'Dismiss notification',
      html: icon('close', 14),
      on: { click: dismiss },
    }),
  );

  region.appendChild(node);
  requestAnimationFrame(() => node.classList.add('is-in'));
  arm();
  return node;
}

/* -------------------------------------------------------------------------- */
/* Activity passport                                                          */
/* -------------------------------------------------------------------------- */

export const SURFACES = [
  { key: 'projects', label: 'Projects', icon: 'grid' },
  { key: 'experience', label: 'Experience', icon: 'briefcase' },
  { key: 'about', label: 'About', icon: 'monitor' },
  { key: 'contact', label: 'Contact', icon: 'mail' },
  { key: 'music', label: 'Music', icon: 'music' },
  { key: 'homelab', label: 'Cluster', icon: 'server' },
];

export const FEATURES = [
  { key: 'palette', label: 'Command menu', icon: 'command' },
  { key: 'ai', label: 'Desk AI', icon: 'sparkle' },
  { key: 'tour', label: 'Guided tour', icon: 'play' },
  { key: 'snapshot', label: 'Recruiter snapshot', icon: 'briefcase' },
  { key: 'message', label: 'Message sent', icon: 'send' },
  { key: 'explorer', label: 'Project studio', icon: 'layers' },
];

export const bus = new EventTarget();

function emitActivity() {
  bus.dispatchEvent(new CustomEvent('activity', { detail: getActivity() }));
}

export function markVisited(surface) {
  if (!SURFACES.some((s) => s.key === surface)) return;
  if (!Array.isArray(prefs.activity.surfaces)) prefs.activity.surfaces = [];
  if (prefs.activity.surfaces.includes(surface)) return;
  prefs.activity.surfaces.push(surface);
  savePrefs();
  emitActivity();
}

export function markFeature(feature) {
  if (!FEATURES.some((f) => f.key === feature)) return;
  if (!Array.isArray(prefs.activity.features)) prefs.activity.features = [];
  if (prefs.activity.features.includes(feature)) return;
  prefs.activity.features.push(feature);
  savePrefs();
  emitActivity();
}

export function getActivity() {
  const surfaces = SURFACES.filter((s) => prefs.activity.surfaces?.includes(s.key));
  const features = FEATURES.filter((f) => prefs.activity.features?.includes(f.key));
  const total = SURFACES.length + FEATURES.length;
  const done = surfaces.length + features.length;
  return {
    surfaces,
    features,
    done,
    total,
    percent: Math.round((done / total) * 100),
    complete: done >= total,
  };
}

export function resetLocalData() {
  for (const key of store.keys()) store.remove(key.slice(LS_PREFIX.length));
}

/* -------------------------------------------------------------------------- */
/* Navigation helpers                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Open one of the desk's own surfaces. In the 3D room this clicks the original
 * nav button; in flat mode it scrolls the section into view.
 */
export function goToSurface(key, { close = true } = {}) {
  const valid = SURFACES.some((s) => s.key === key);
  if (!valid) return false;
  if (close) closeAllLayers('navigate');
  const flat = isFlat();
  markVisited(key);
  const run = () => {
    if (flat) {
      const section = document.getElementById(key);
      if (section) {
        section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        return true;
      }
      return false;
    }
    const btn = document.querySelector(`.index button[data-go="${key}"]`);
    if (btn) {
      btn.click();
      return true;
    }
    // Music and Homelab have no nav button — the 3D bundle docks them from the hash.
    if (location.hash === `#${key}`) window.dispatchEvent(new HashChangeEvent('hashchange'));
    else location.hash = `#${key}`;
    return true;
  };
  if (close) setTimeout(run, 30);
  else run();
  return true;
}

/** Replace the query string without adding history entries. */
export function setQueryParam(name, value) {
  try {
    const url = new URL(location.href);
    if (value == null || value === '') url.searchParams.delete(name);
    else url.searchParams.set(name, value);
    const next = url.pathname + (url.search ? url.search : '') + url.hash;
    history.replaceState(history.state, '', next);
  } catch {}
}

export function getQueryParam(name) {
  try {
    return new URLSearchParams(location.search).get(name);
  } catch {
    return null;
  }
}

export function matchesMod(e) {
  return (e.ctrlKey || e.metaKey) && !e.altKey;
}

export function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  if (target.closest('input, textarea, select')) return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/** Small helper to create an accessible switch button. */
export function switchControl({ checked, label, onChange, id }) {
  const btn = h('button', {
    type: 'button',
    class: 'enh-switch',
    attrs: { role: 'switch', 'aria-checked': String(Boolean(checked)), 'aria-label': label },
    on: {
      click: () => {
        const next = btn.getAttribute('aria-checked') !== 'true';
        btn.setAttribute('aria-checked', String(next));
        onChange(next);
      },
    },
  });
  if (id) btn.id = id;
  btn.append(h('span', { class: 'enh-switch__thumb' }));
  return btn;
}

/** Restore preferences to their shipped defaults, in place. */
export function resetPrefs() {
  const d = clone(DEFAULT_PREFS);
  for (const key of Object.keys(prefs)) delete prefs[key];
  Object.assign(prefs, d);
}
