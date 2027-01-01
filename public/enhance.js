// Asfandyar's Desk — enhanced layer entry point.
// Everything here is additive: the original 3D room, loader, sounds and
// surfaces keep running untouched underneath. This module mounts the rail,
// wires global shortcuts, flattens deep links and exposes window.__desk.

import {
  $, $$, h, icon, prefs, savePrefs, applyPrefs, toast, installLayerKeys, layerStack,
  isFlat, isRoomReady, isEditableTarget, matchesMod, goToSurface, markVisited,
  setQueryParam, getQueryParam, prefersReducedMotion, getActivity, bus, VERSION,
  topLayer, closeAllLayers, SURFACES,
} from './enhance/core.js';

import { toggleAssistant, openAssistant, closeAssistant } from './enhance/assistant.js';
import { togglePalette, openPalette, openShortcuts } from './enhance/palette.js';
import {
  openProject, openStudio, openCompare, closeStudio, installProjectHooks,
} from './enhance/projects.js';
import { openExperience, closeExperience } from './enhance/experience.js';
import { openSnapshot, closeSnapshot } from './enhance/snapshot.js';
import { openContact, closeContact } from './enhance/contact.js';
import { openSettings, closeSettings } from './enhance/settings.js';
import { startTour, restartTour, installTourListeners, closeTour } from './enhance/tour.js';
import { installExtras, activateCat, stopCat } from './enhance/extras.js';
import { initPwa } from './enhance/pwa.js';

const MOD_LABEL = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
let deepLinkOpened = false;

/* -------------------------------------------------------------------------- */
/* Rail                                                                       */
/* -------------------------------------------------------------------------- */

function buildRail() {
  if (document.querySelector('.enh-rail')) return document.querySelector('.enh-rail');

  const actions = [
    { id: 'assistant', label: 'Ask Desk AI', keys: 'Alt A', icon: 'sparkle', run: () => toggleAssistant() },
    { id: 'menu', label: 'Command menu', keys: `${MOD_LABEL} K`, icon: 'command', run: () => togglePalette() },
    { id: 'tour', label: 'Guided tour', keys: 'T', icon: 'play', run: () => startTour() },
    { id: 'projects', label: 'Project studio', keys: '', icon: 'layers', run: () => openStudio() },
    { id: 'sep', sep: true },
    { id: 'settings', label: 'Settings', keys: '', icon: 'sliders', run: () => openSettings() },
  ];

  const rail = h('nav', {
    class: 'enh-rail',
    attrs: { 'aria-label': 'Desk tools', 'data-enh-rail': '' },
  });

  for (const a of actions) {
    if (a.sep) {
      rail.append(h('span', { class: 'enh-rail__sep', attrs: { 'aria-hidden': 'true' } }));
      continue;
    }
    const tip = a.keys ? `${a.label} · ${a.keys}` : a.label;
    const btn = h('button', {
      type: 'button',
      class: `enh-rail__btn enh-rail__btn--${a.id}`,
      dataset: { enhAction: a.id },
      attrs: {
        'aria-label': a.keys ? `${a.label} (${a.keys})` : a.label,
        'data-tip': tip,
        'data-tip-pos': 'right',
      },
      html: icon(a.icon, 19),
      on: {
        click: () => {
          try {
            a.run();
          } catch (err) {
            console.warn('[desk] rail action failed', err);
            toast('That didn’t open — try the command menu.', { type: 'warn' });
          }
        },
      },
    });
    rail.append(btn);
  }

  document.body.appendChild(rail);
  return rail;
}

/* -------------------------------------------------------------------------- */
/* Flat-mode hooks                                                            */
/* -------------------------------------------------------------------------- */

function installFlatExtras() {
  if (!isFlat()) return;

  // 1. Tiles / workspace buttons on the monitor now open the project studio.
  installProjectHooks();

  // 2. A "Message Asfandyar" tile on the phone, matching the existing grid.
  const pgrid = document.querySelector('#contact .pgrid');
  if (pgrid && !pgrid.querySelector('.enh-msg-tile')) {
    const tile = h('button', {
      type: 'button',
      class: 'pw wide enh-msg-tile',
      dataset: { enhAction: 'message' },
      attrs: { 'aria-label': 'Message Asfandyar — open the message form' },
      html: `
        <span class="top">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"></path><path d="M8 9h8M8 12h5"></path></svg>
          <span class="glyph"></span>
        </span>
        <span><span class="k">message</span><span class="v">Send Asfandyar a note</span></span>`,
    });
    tile.addEventListener('click', () => openContact());
    const cv = pgrid.querySelector('.pw.cv');
    if (cv) cv.before(tile);
    else pgrid.append(tile);
  }

  // 3. Tell people in flat mode that the enhanced tools still work.
  const note = document.querySelector('.flat-note');
  if (note && !note.querySelector('.enh-flatnote')) {
    const btn = (label, iconName, fn) =>
      h('button', {
        type: 'button',
        class: 'enh-btn enh-btn--tiny enh-flatnote__btn',
        html: `${icon(iconName, 13)}<span>${label}</span>`,
        on: { click: fn },
      });
    note.append(
      h(
        'span',
        { class: 'enh-flatnote' },
        h('span', { class: 'enh-flatnote__text', text: 'The room needs WebGL, but these work here too:' }),
        h(
          'span',
          { class: 'enh-flatnote__actions' },
          btn('Project studio', 'layers', () => openStudio()),
          btn('Desk AI', 'sparkle', () => openAssistant()),
          btn('Recruiter snapshot', 'briefcase', () => openSnapshot()),
          btn('Guided tour', 'play', () => startTour()),
        ),
        h(
          'span',
          { class: 'enh-flatnote__hint' },
          h('span', { text: 'or press ' }),
          h('kbd', { class: 'enh-kbd', text: `${MOD_LABEL} K` }),
          h('span', { text: ' for everything.' }),
        ),
      ),
    );
  }

  // 4. Scroll-spy: mirror the visible section onto the sticky nav.
  const sections = SURFACES.map((s) => document.getElementById(s.key)).filter(Boolean);
  const navButtons = $$('.index button[data-go]');
  const setActive = (id) => {
    for (const btn of navButtons) {
      if (btn.dataset.go === id) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    }
  };
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (!visible.length) return;
        // Prefer the entry nearest the vertical middle band.
        visible.sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
        const id = visible[0].target.id;
        setActive(id);
        markVisited(id);
      },
      { rootMargin: '-38% 0px -52% 0px', threshold: 0 },
    );
    for (const s of sections) spy.observe(s);
  }
}

/* Surface visit tracking in the 3D room: the original bundle docks a section
   by moving it into the body with the `sheet` class and un-hiding it. */
function installSurfaceObserver() {
  if (isFlat() || !('MutationObserver' in window)) return;
  let scheduled = false;
  let last = null;
  const check = () => {
    scheduled = false;
    const sheet = document.querySelector('.surface.sheet:not([hidden])');
    const id = sheet?.id || null;
    if (id && id !== last) {
      last = id;
      markVisited(id);
    }
    if (!id) last = null;
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(check);
  };
  const mo = new MutationObserver(schedule);
  for (const s of SURFACES) {
    const el = document.getElementById(s.key);
    if (el) mo.observe(el, { attributes: true, attributeFilter: ['hidden', 'class', 'style', 'inert'] });
  }
  mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // Clicking the original nav is the most reliable signal — record it early.
  for (const btn of $$('.index button[data-go]')) {
    btn.addEventListener('click', () => markVisited(btn.dataset.go));
  }
}

/* -------------------------------------------------------------------------- */
/* Global keyboard shortcuts                                                  */
/* -------------------------------------------------------------------------- */

const CHORD_MAP = { p: 'projects', e: 'experience', a: 'about', c: 'contact', m: 'music', h: 'homelab' };
const CHORD_LABELS = [
  ['P', 'Projects'],
  ['E', 'Experience'],
  ['A', 'About'],
  ['C', 'Contact'],
  ['M', 'Music'],
  ['H', 'Cluster'],
];
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

function installShortcuts() {
  let hintEl = null;
  let chordActive = false;
  let chordTimer = 0;
  let konamiIndex = 0;
  let letterBuffer = '';
  let bufferTimer = 0;

  const ensureHint = () => {
    if (hintEl && hintEl.isConnected) return hintEl;
    hintEl = h(
      'div',
      {
        id: 'enh-chord',
        class: 'enh enh-chord',
        hidden: true,
        attrs: { role: 'status', 'aria-live': 'polite' },
      },
      h('span', { class: 'enh-chord__lead' }, h('kbd', { class: 'enh-kbd enh-kbd--accent', text: 'G' }), h('span', { text: ' then…' })),
      ...CHORD_LABELS.map(([key, label]) =>
        h('span', { class: 'enh-chord__item' }, h('kbd', { class: 'enh-kbd', text: key }), h('span', { text: label })),
      ),
      h('span', { class: 'enh-chord__item enh-chord__item--cancel' }, h('kbd', { class: 'enh-kbd', text: 'Esc' }), h('span', { text: 'cancel' })),
    );
    document.body.appendChild(hintEl);
    return hintEl;
  };

  const showChord = () => {
    chordActive = true;
    const el = ensureHint();
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('is-in'));
  };
  const hideChord = () => {
    chordActive = false;
    clearTimeout(chordTimer);
    if (!hintEl) return;
    hintEl.classList.remove('is-in');
    hintEl.hidden = true;
  };

  window.addEventListener(
    'keydown',
    (e) => {
      // ⌘K / Ctrl+K works everywhere, including inside text fields and panels.
      if (matchesMod(e) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (chordActive) hideChord();
        togglePalette();
        return;
      }

      if (e.defaultPrevented) return;

      // Alt combos: ask, message, recruiter snapshot.
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        if ((k === 'a' || k === 'm' || k === 'r') && !isEditableTarget(e.target) && isRoomReady()) {
          e.preventDefault();
          e.stopPropagation();
          if (e.repeat) return;
          if (k === 'a') toggleAssistant();
          else if (k === 'm') {
            const top = topLayer();
            if (top && top.id === 'contact' && !document.querySelector('.enh-contact__success')) closeContact();
            else openContact();
          } else openSnapshot();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey) return;

      // Pending "G then …" chord.
      if (chordActive) {
        if (e.key === 'Escape') {
          e.preventDefault();
          hideChord();
          return;
        }
        const k = e.key.toLowerCase();
        if (/^[a-z]$/.test(k) && !e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          hideChord();
          const target = CHORD_MAP[k];
          if (target) goToSurface(target);
          return;
        }
        if (e.key.length === 1) hideChord();
        return;
      }

      if (isEditableTarget(e.target)) return;
      if (!isRoomReady()) return;
      if (layerStack.length > 0) return;
      if (e.repeat) return;

      const key = e.key;
      const lower = key.toLowerCase();

      // ? — shortcut sheet
      if (key === '?' || (key === '/' && e.shiftKey)) {
        e.preventDefault();
        openShortcuts();
        return;
      }

      // T — start / resume the guided tour (Shift+T works too).
      if (lower === 't') {
        e.preventDefault();
        startTour();
        return;
      }

      // G — begin a chord.
      if (lower === 'g') {
        e.preventDefault();
        showChord();
        clearTimeout(chordTimer);
        chordTimer = setTimeout(hideChord, 2400);
        return;
      }

      // Konami code.
      if (key === KONAMI[konamiIndex]) {
        konamiIndex += 1;
        if (konamiIndex >= KONAMI.length) {
          konamiIndex = 0;
          activateCat({ source: 'konami' });
          return;
        }
      } else {
        konamiIndex = key === KONAMI[0] ? 1 : 0;
      }

      // Typing "cat" anywhere outside a field summons the studio cat.
      if (key.length === 1 && /[a-z]/i.test(key)) {
        letterBuffer = (letterBuffer + lower).slice(-8);
        clearTimeout(bufferTimer);
        bufferTimer = setTimeout(() => {
          letterBuffer = '';
        }, 1800);
        if (letterBuffer.endsWith('cat')) {
          letterBuffer = '';
          activateCat({ source: 'typed' });
          return;
        }
      }
    },
    true,
  );

  // Leaving the tab or clicking cancels a pending chord cleanly.
  window.addEventListener('pointerdown', () => chordActive && hideChord(), true);
  window.addEventListener('blur', () => chordActive && hideChord());
}

/* -------------------------------------------------------------------------- */
/* Deep links + welcome nudge                                                 */
/* -------------------------------------------------------------------------- */

function whenReady(cb, { timeout = 300000, interval = 350 } = {}) {
  if (isRoomReady()) {
    cb();
    return () => {};
  }
  const started = Date.now();
  const timer = setInterval(() => {
    if (isRoomReady()) {
      clearInterval(timer);
      cb();
    } else if (Date.now() - started > timeout) {
      clearInterval(timer);
    }
  }, interval);
  return () => clearInterval(timer);
}

function initDeepLinks() {
  const project = getQueryParam('project');
  const view = (getQueryParam('view') || '').toLowerCase();
  const ask = getQueryParam('ask');
  const tour = getQueryParam('tour');

  if (project) {
    openProject(project);
    deepLinkOpened = true;
  } else if (view) {
    const map = {
      projects: () => openStudio(),
      studio: () => openStudio(),
      compare: () => openCompare(),
      experience: () => openExperience(),
      career: () => openExperience(),
      snapshot: () => openSnapshot(),
      recruiter: () => openSnapshot(),
      contact: () => openContact(),
      message: () => openContact(),
      settings: () => openSettings(),
    };
    if (map[view]) {
      map[view]();
      deepLinkOpened = true;
    }
    setQueryParam('view', null);
  } else if (view === '') {
    // no view param
  }

  // ?ask= works alongside? Keep it independent when no project/view took over.
  if (ask != null && !project && !view) {
    const q = ask.trim();
    openAssistant(q || null);
    setQueryParam('ask', null);
    deepLinkOpened = true;
  }

  if (tour != null && tour !== '0' && tour !== 'false') {
    deepLinkOpened = true;
    setQueryParam('tour', null);
    whenReady(() => {
      if (!layerStack.some((l) => l.id === 'tour')) startTour({ restart: true });
    });
  }
}

function maybeWelcome() {
  if (prefs.flags?.welcomed) return;
  if (deepLinkOpened) {
    prefs.flags = { ...(prefs.flags || {}), welcomed: true };
    savePrefs();
    return;
  }
  const show = () => {
    if (prefs.flags?.welcomed) return;
    if (layerStack.length > 0) {
      // Wait until the visitor closes whatever they opened, then offer the hint.
      setTimeout(show, 1800);
      return;
    }
    prefs.flags = { ...(prefs.flags || {}), welcomed: true };
    savePrefs();
    toast(`Welcome to Asfandyar’s desk. Press ${MOD_LABEL} K for anything, or take a quick tour.`, {
      type: 'info',
      icon: 'sparkle',
      duration: 7000,
      key: 'welcome',
      action: { label: 'Take the tour', fn: () => startTour() },
    });
  };
  whenReady(() => setTimeout(show, 650), { timeout: 600000 });
}

/* -------------------------------------------------------------------------- */
/* Boot                                                                       */
/* -------------------------------------------------------------------------- */

function boot() {
  applyPrefs();
  installLayerKeys();
  initPwa();
  installExtras();
  installTourListeners();

  const rail = buildRail();
  installFlatExtras();
  installSurfaceObserver();
  installShortcuts();

  // Deep links open straight away (over the loader if it is still running);
  // the tour deep link waits for the room to be interactive instead.
  try {
    initDeepLinks();
  } catch (err) {
    console.warn('[desk] deep link failed', err);
  }
  maybeWelcome();

  // Public debug / integration surface.
  window.__desk = {
    version: VERSION,
    ready: true,
    prefs,
    rail,
    getActivity,
    isRoomReady,
    isFlat,
    goToSurface,
    // tools
    openPalette,
    togglePalette,
    openShortcuts,
    toggleAssistant,
    openAssistant,
    closeAssistant,
    openProject,
    openStudio,
    openCompare,
    closeStudio,
    openExperience,
    closeExperience,
    openSnapshot,
    closeSnapshot,
    openContact,
    closeContact,
    openSettings,
    closeSettings,
    startTour,
    restartTour,
    closeTour,
    activateCat,
    stopCat,
    closeAllLayers,
  };

  document.documentElement.dataset.enhReady = '1';
  try {
    window.dispatchEvent(new CustomEvent('desk:ready', { detail: { version: VERSION } }));
    document.dispatchEvent(new CustomEvent('desk:ready', { detail: { version: VERSION } }));
  } catch {}
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
