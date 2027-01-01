// Guided tour: a lightweight coach-mark card that walks through the desk's
// surfaces (docking the 3D room or scrolling the flat version), points at the
// matching nav button, and finishes on the tools the visitor now controls.

import {
  $, h, icon, toast, openLayer, closeLayerById, layerStack, markFeature,
  prefs, savePrefs, goToSurface, isFlat, isRoomReady, isEditableTarget, prefersReducedMotion,
} from './core.js';
import { openStudio, openCompare } from './projects.js';
import { openAssistant } from './assistant.js';
import { openContact } from './contact.js';
import { openSnapshot } from './snapshot.js';
import { openExperience } from './experience.js';

const LAYER_ID = 'tour';
const TOTAL = 8;

const STEPS = [
  {
    id: 'welcome',
    label: 'Overview',
    kicker: 'Welcome',
    title: 'Asfandyar’s 3D Studio',
    body: [
      'Click any pill below to jump directly to a zone, or tap Next for a 60-second tour.',
    ],
    hint: 'Drag to orbit · Right-drag to pan · Scroll to zoom · R to reset',
  },
  {
    id: 'projects',
    surface: 'projects',
    label: 'Projects',
    kicker: 'Projects',
    title: 'Main Monitor — Featured Work',
    body: [
      '5 shipped AI & backend projects from 83+ GitHub repos — GenAI SQL, PPE Vision, Docs Automation, Multi-Agent, and FastAPI systems.',
    ],
    actions: [
      { label: 'Project studio', icon: 'layers', run: () => openStudio() },
      { label: 'Compare', icon: 'compare', run: () => openCompare() },
    ],
  },
  {
    id: 'experience',
    surface: 'experience',
    label: 'Experience',
    kicker: 'Experience',
    title: 'Walnut-Wall Pegboard',
    body: [
      'Omega RCM Solutions (Full-time Backend & AI), PeoplePerHour (100% delivery), and GitHub Open Source.',
    ],
    actions: [{ label: 'Career timeline', icon: 'briefcase', run: () => openExperience() }],
  },
  {
    id: 'about',
    surface: 'about',
    label: 'AI Visor',
    kicker: 'AI Visor',
    title: 'Ask Asfandyar’s AI',
    body: [
      'Live Q&A grounded in his CV & GitHub repos, plus a short bio. Available anytime via Alt+A.',
    ],
    actions: [{ label: 'Open Desk AI', icon: 'sparkle', run: () => openAssistant() }],
  },
  {
    id: 'contact',
    surface: 'contact',
    label: 'Contact',
    kicker: 'Contact',
    title: 'Vivo Phone & CV',
    body: [
      'One-tap email, GitHub, LinkedIn, PeoplePerHour, CV PDF, and direct inbox message form.',
    ],
    actions: [
      { label: 'Message', icon: 'message', run: () => openContact() },
      { label: 'Snapshot', icon: 'briefcase', run: () => openSnapshot() },
    ],
  },
  {
    id: 'homelab',
    surface: 'homelab',
    label: 'Cluster',
    kicker: 'Cluster',
    title: 'ThinkPad Live Telemetry',
    body: [
      'Monitors 8/8 services in PK-FSD (FastAPI, SQL agent, YOLOv8, DeepSORT, Postgres, Redis, Docker, PPH).',
    ],
  },
  {
    id: 'music',
    surface: 'music',
    label: 'Music',
    kicker: 'Now Playing',
    title: 'Right-Wall Console',
    body: [
      'Lo-Fi deep work mix on the studio turntable & speaker — adjust volume right from the deck.',
    ],
  },
  {
    id: 'finish',
    label: 'Done',
    kicker: 'Ready',
    title: 'Explore Freely',
    body: [
      'Use ⌘K for commands, Alt+R for the recruiter snapshot, or type “cat” to wake Focus Cat.',
    ],
    actions: [
      { label: 'Command menu', icon: 'command', run: () => window.dispatchEvent(new CustomEvent('desk:open-palette')) },
      { label: 'Settings', icon: 'sliders', run: () => window.dispatchEvent(new CustomEvent('desk:open-settings')) },
    ],
    hint: 'Click any glowing marker or nav pill anytime.',
  },
];

const T = {
  index: 0,
  layer: null,
  root: null,
  card: null,
  ring: null,
  raf: 0,
  startedAt: 0,
};

function tourLayer() {
  return layerStack.find((l) => l.id === LAYER_ID) || null;
}

function saveProgress(done = false) {
  prefs.tour = { done, step: done ? 0 : T.index };
  savePrefs();
}

function targetFor(step) {
  if (!step.surface) return null;
  if (isFlat()) {
    const section = document.getElementById(step.surface);
    if (!section) return null;
    return section.querySelector('.kicker') || section.querySelector('h2') || section;
  }
  return document.querySelector(`.index button[data-go="${step.surface}"]`);
}

function updateRing() {
  if (!T.ring || !T.root?.isConnected) return;
  const step = STEPS[T.index];
  const target = targetFor(step);
  if (!target || target.getClientRects().length === 0) {
    T.ring.hidden = true;
  } else {
    const r = target.getBoundingClientRect();
    if (r.bottom < -20 || r.top > innerHeight + 20 || r.right < -20 || r.left > innerWidth + 20) {
      T.ring.hidden = true;
    } else {
      const pad = 7;
      T.ring.hidden = false;
      T.ring.style.transform = `translate3d(${Math.round(r.left - pad)}px, ${Math.round(r.top - pad)}px, 0)`;
      T.ring.style.width = `${Math.round(r.width + pad * 2)}px`;
      T.ring.style.height = `${Math.round(r.height + pad * 2)}px`;
    }
  }
  // While the room is still flying to the surface, keep polling; afterwards
  // only on demand (scroll / resize / step) to stay cheap.
  if (performance.now() - T.startedAt < 2200 && !prefersReducedMotion()) {
    T.raf = requestAnimationFrame(updateRing);
  } else {
    T.raf = 0;
  }
}

function kickRing() {
  if (prefersReducedMotion()) {
    updateRing();
    return;
  }
  T.startedAt = performance.now();
  if (!T.raf) T.raf = requestAnimationFrame(updateRing);
}

function goToStep(index, { direction = 1 } = {}) {
  const clamped = Math.max(0, Math.min(TOTAL - 1, index));
  T.index = clamped;
  saveProgress(false);
  const step = STEPS[clamped];

  if (step.surface) {
    goToSurface(step.surface, { close: false });
  } else if (!isFlat()) {
    // Return to the full establishing studio view on welcome & finish steps!
    document.getElementById('undock')?.click();
  }
  renderStep(direction);
  if (!prefersReducedMotion()) {
    T.startedAt = performance.now();
    if (!T.raf) T.raf = requestAnimationFrame(updateRing);
  } else {
    updateRing();
  }
}

function renderStep(direction = 1) {
  if (!T.card) return;
  const step = STEPS[T.index];
  const last = T.index === TOTAL - 1;
  const first = T.index === 0;

  const body = h('div', { class: 'enh-tour__body' }, ...step.body.map((p) => h('p', { text: p })));
  const actions = step.actions?.length
    ? h(
        'div',
        { class: 'enh-tour__actions' },
        ...step.actions.map((a) =>
          h('button', {
            type: 'button',
            class: 'enh-btn enh-btn--small enh-btn--soft',
            html: `${icon(a.icon, 14)}<span>${a.label}</span>`,
            on: {
              click: () => {
                try {
                  a.run();
                } catch (err) {
                  console.warn('[desk] tour action failed', err);
                }
              },
            },
          }),
        ),
      )
    : null;

  const dots = h(
    'div',
    { class: 'enh-tour__dots', attrs: { role: 'group', 'aria-label': 'Tour steps' } },
    ...STEPS.map((s, i) =>
      h('button', {
        type: 'button',
        class: 'enh-tour__dot' + (i === T.index ? ' is-active' : '') + (i < T.index ? ' is-past' : ''),
        attrs: { 'aria-label': `Step ${i + 1}: ${s.kicker}`, 'aria-current': i === T.index ? 'step' : undefined },
        on: { click: () => goToStep(i, { direction: i > T.index ? 1 : -1 }) },
      }),
    ),
  );

  const backBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small enh-btn--ghost enh-tour__back',
    html: `${icon('arrow-left', 14)}<span>Back</span>`,
    on: { click: () => goToStep(T.index - 1, { direction: -1 }) },
    attrs: { 'aria-label': 'Previous tour step' },
  });
  if (first) backBtn.disabled = true;

  const nextBtn = h(
    'button',
    {
      type: 'button',
      class: 'enh-btn enh-btn--small enh-btn--primary enh-tour__next',
      on: {
        click: () => {
          if (last) finishTour();
          else goToStep(T.index + 1, { direction: 1 });
        },
      },
    },
    h('span', { text: last ? 'Finish tour' : first ? 'Start the tour' : 'Next' }),
    h('span', { class: 'enh-btn__ico', html: icon(last ? 'check' : 'arrow-right', 14) }),
  );

  const skipBtn = h('button', {
    type: 'button',
    class: 'enh-tour__skip',
    text: last ? 'Close' : 'Skip tour',
    on: {
      click: () => {
        if (last) finishTour();
        else closeTour({ skipped: true });
      },
    },
  });

  const hint = step.hint
    ? h('p', { class: 'enh-tour__hint' }, h('span', { text: step.hint }))
    : h(
        'p',
        { class: 'enh-tour__hint' },
        h('kbd', { class: 'enh-kbd', text: '←' }),
        h('kbd', { class: 'enh-kbd', text: '→' }),
        h('span', { text: ' to move · ' }),
        h('kbd', { class: 'enh-kbd', text: 'Esc' }),
        h('span', { text: ' to leave' }),
      );

  const pills = h(
    'div',
    { class: 'enh-tour__pills', attrs: { role: 'group', 'aria-label': 'Jump to zone' } },
    ...STEPS.map((s, i) =>
      h('button', {
        type: 'button',
        class: 'enh-tour__pill' + (i === T.index ? ' is-active' : ''),
        text: s.label || s.kicker,
        on: { click: () => goToStep(i, { direction: i >= T.index ? 1 : -1 }) },
      }),
    ),
  );
  const prog = h('div', { class: 'enh-tour__prog', attrs: { 'aria-hidden': 'true' } },
    h('i', { style: `width:${Math.round(((T.index + 1) / TOTAL) * 100)}%` }),
  );

  T.card.className = `enh-tour__card enh-tour__card--${step.id}${direction < 0 ? ' is-back' : ''}`;
  T.card.innerHTML = '';
  T.card.append(
    prog,
    h('div', { class: 'enh-tour__top' },
      h('div', { class: 'enh-tour__toptext' },
        h('p', { class: 'enh-kicker' }, `Studio Tour · ${T.index + 1} / ${TOTAL}`),
      ),
      h('button', {
        type: 'button',
        class: 'enh-tour__x',
        attrs: { 'aria-label': 'Close tour', title: 'Leave the tour (Esc)' },
        html: icon('close', 16),
        on: {
          click: () => {
            if (last) finishTour();
            else closeTour({ skipped: true });
          },
        },
      }),
    ),
    pills,
    h('h2', { class: 'enh-tour__title', id: 'enh-tour-title', text: step.title }),
    body,
    ...(actions ? [actions] : []),
    h('div', { class: 'enh-tour__foot' },
      skipBtn,
      dots,
      h('div', { class: 'enh-tour__nav' }, backBtn, nextBtn),
    ),
    hint,
  );
  T.root.dataset.step = step.id;

  // Animate the card in without moving focus away from the flow.
  if (!prefersReducedMotion()) {
    T.card.classList.remove('is-swap');
    void T.card.offsetWidth;
    T.card.classList.add('is-swap');
  }
  const heading = $('#enh-tour-title', T.card);
  if (heading) {
    heading.tabIndex = -1;
    try {
      heading.focus({ preventScroll: true });
    } catch {}
  }
  kickRing();
}

function finishTour() {
  saveProgress(true);
  markFeature('tour');
  const layer = tourLayer();
  if (layer) closeLayerById(LAYER_ID, 'finished');
  else teardown();
  toast('Tour complete — the desk is yours.', {
    type: 'ok',
    duration: 5200,
    key: 'tour-done',
    action: { label: 'Recruiter snapshot', fn: () => openSnapshot() },
  });
}

function startLayer(fromIndex = 0) {
  if (tourLayer()) {
    goToStep(fromIndex);
    return T.layer;
  }
  if (!isRoomReady()) {
    toast('The room is still booting — the tour can start the moment the loader finishes.', {
      type: 'info',
      duration: 4200,
      key: 'tour-not-ready',
      icon: 'clock',
    });
    return null;
  }
  markFeature('tour');
  if (isFlat()) {
    try {
      window.scrollTo({ top: 0, behavior: 'auto' });
    } catch {}
  }
  closeLayerById('palette', 'tour');

  T.index = Math.max(0, Math.min(TOTAL - 1, fromIndex));
  T.card = h('div', {
    class: 'enh-tour__card',
    tabIndex: -1,
    attrs: { role: 'document', 'aria-labelledby': 'enh-tour-title' },
  });
  T.ring = h('div', { class: 'enh-tour__ring', hidden: true, attrs: { 'aria-hidden': 'true' } });
  T.root = h('div', { class: 'enh-tour' }, T.ring, T.card);
  window.addEventListener('resize', kickRing);

  T.layer = openLayer({
    id: LAYER_ID,
    node: T.root,
    className: 'enh-layer--tour',
    layerType: 'tour',
    ariaLabel: 'Guided tour',
    ariaModal: false,
    dismissBackdrop: false,
    initialFocus: T.card,
    onClose: () => teardown(),
  });
  renderStep(1);
  kickRing();
  return T.layer;
}

function teardown() {
  cancelAnimationFrame(T.raf);
  T.raf = 0;
  T.layer = null;
  T.root = null;
  T.card = null;
  T.ring = null;
  window.removeEventListener('resize', kickRing);
}

export function startTour({ from = null, restart = false } = {}) {
  const saved = Number(prefs.tour?.step) || 0;
  let index = from;
  if (index == null) {
    index = restart ? 0 : prefs.tour?.done ? 0 : saved > 0 && saved < TOTAL ? saved : 0;
  }
  return startLayer(index);
}

export function resumeTour() {
  return startTour();
}

export function restartTour() {
  return startTour({ restart: true });
}

export function closeTour({ skipped = true } = {}) {
  const layer = tourLayer();
  if (!layer) return;
  saveProgress(false);
  closeLayerById(LAYER_ID, skipped ? 'skipped' : 'dismiss');
}

export function installTourListeners() {
  document.addEventListener(
    'keydown',
    (e) => {
      if (!tourLayer()) return;
      if (layerStack[layerStack.length - 1]?.id !== LAYER_ID) return;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (T.index >= TOTAL - 1) finishTour();
        else goToStep(T.index + 1, { direction: 1 });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (T.index > 0) goToStep(T.index - 1, { direction: -1 });
      }
    },
    true,
  );
}

export const tourCommands = [
  {
    id: 'tour-start',
    title: 'Guided tour',
    subtitle: 'Walk through the desk’s surfaces with a short guide',
    icon: 'play',
    group: 'Explore',
    keywords: 'tour guide walkthrough start intro welcome steps',
    shortcut: 'T',
    run: () => startTour(),
  },
  {
    id: 'tour-restart',
    title: 'Restart the guided tour',
    subtitle: 'Begin again from the welcome step',
    icon: 'reset',
    group: 'Explore',
    keywords: 'tour restart again replay guide',
    run: () => restartTour(),
  },
];
