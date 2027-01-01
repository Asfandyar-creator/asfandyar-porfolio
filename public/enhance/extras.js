// Small delights: Cozy Studio Cat mode (for the 3D cat lounging in the room).
// Nothing here is required to use the desk.

import { h, toast, prefersReducedMotion, isRoomReady } from './core.js';

const CAT_LINES = [
  'The studio cat approves this architecture. Zero warnings.',
  'Purring at 60 fps. Cluster latency: 14ms.',
  'Model training paused for chin scratches.',
  'Cat on keyboard: productivity down, morale up.',
  'Deep Work / Flow Mode: lo-fi beats and purrs active.',
];

let catTimer = 0;
let catLayer = null;
let purr = null;

function stopPurr() {
  if (!purr) return;
  try {
    purr.pause();
    purr.currentTime = 0;
  } catch {}
  purr = null;
}

function playPurr() {
  try {
    if (!purr) {
      purr = new Audio('/sounds/purr.mp3');
      purr.preload = 'auto';
      purr.volume = 0.55;
    }
    purr.currentTime = 0;
    const p = purr.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {}
}

const CAT_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <path d="M12 22 9 8l13 8a24 24 0 0 1 20 0l13-8-3 14a19 19 0 0 1 3 10c0 11-9.5 19-23 19S9 43 9 32a19 19 0 0 1 3-10z" fill="currentColor"/>
  <circle cx="23" cy="32" r="3.2" fill="#071115"/><circle cx="41" cy="32" r="3.2" fill="#071115"/>
  <path d="M27 40c3 2.8 7 2.8 10 0" fill="none" stroke="#071115" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M20 38h-8M20 42h-7M44 38h8M44 42h7" stroke="#071115" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>
</svg>`;

function buildCatLayer() {
  const reduced = prefersReducedMotion();
  const cats = [];
  const count = reduced ? 6 : 15;
  for (let i = 0; i < count; i++) {
    const left = 4 + Math.random() * 88;
    const top = 6 + Math.random() * 78;
    const size = (reduced ? 34 : 30) + Math.random() * 38;
    const delay = reduced ? 0 : Math.random() * 1.1;
    const duration = reduced ? 0 : 4.2 + Math.random() * 3.6;
    const rot = reduced ? 0 : -24 + Math.random() * 48;
    const hue = Math.random();
    const cat = h('span', {
      class: 'enh-kai__cat' + (i === 0 ? ' enh-kai__cat--lead' : ''),
      dataset: { lead: i === 0 ? '1' : '0' },
      style: {
        left: `${left.toFixed(1)}%`,
        top: `${top.toFixed(1)}%`,
        width: `${Math.round(size)}px`,
        height: `${Math.round(size)}px`,
        '--kai-delay': `${delay.toFixed(2)}s`,
        '--kai-dur': `${duration.toFixed(2)}s`,
        '--kai-rot': `${rot.toFixed(1)}deg`,
        color: hue < 0.55 ? '#2ee6c5' : hue < 0.8 ? '#e8f4f1' : '#ffb454',
      },
      attrs: { 'aria-hidden': 'true' },
    });
    cat.innerHTML = CAT_SVG;
    cats.push(cat);
  }
  const bubble = h(
    'div',
    { class: 'enh-kai__bubble', attrs: { role: 'status', 'aria-live': 'polite' } },
    h('span', { class: 'enh-kai__bubbleico', html: CAT_SVG }),
    h('span', { class: 'enh-kai__bubbletext' }, h('b', { text: 'Focus Cat' }), h('span', { text: ' oversees the late-night coding session.' })),
  );
  return h('div', { class: 'enh-kai', attrs: { 'aria-hidden': 'false' }, dataset: { cat: '1' } }, ...cats, bubble);
}

/** Summon the studio cat: purr, drifting cat faces and a playful toast. */
export function activateCat({ quiet = false, source = '' } = {}) {
  if (!document.body) return;
  const line = CAT_LINES[Math.floor(Math.random() * CAT_LINES.length)];
  playPurr();
  try {
    document.documentElement.dataset.enhCat = '1';
  } catch {}
  window.dispatchEvent(new CustomEvent('desk:cat-fired', { detail: { source } }));

  if (!catLayer || !catLayer.isConnected) {
    catLayer = buildCatLayer();
    document.body.appendChild(catLayer);
  } else {
    catLayer.replaceWith(buildCatLayer());
    catLayer = document.querySelector('.enh-kai');
  }
  requestAnimationFrame(() => catLayer?.classList.add('is-live'));
  clearTimeout(catTimer);
  catTimer = setTimeout(() => {
    catLayer?.classList.remove('is-live');
    catLayer?.classList.add('is-out');
    const node = catLayer;
    setTimeout(() => {
      node?.remove();
      if (catLayer === node) catLayer = null;
      delete document.documentElement.dataset.enhCat;
    }, prefersReducedMotion() ? 50 : 700);
    stopPurr();
  }, prefersReducedMotion() ? 3200 : 6200);

  if (!quiet) {
    toast(line, { type: 'ok', icon: 'paw', duration: 4400, key: 'cat-mode' });
  }
  return true;
}

export function stopCat() {
  clearTimeout(catTimer);
  catLayer?.remove();
  catLayer = null;
  stopPurr();
  delete document.documentElement.dataset.enhCat;
}

// Keep legacy aliases exported so any caller remains safe.
export { activateCat as activateKai, stopCat as stopKai };

export function installExtras() {
  window.addEventListener('desk:cat', (e) => activateCat({ source: e.detail?.source || 'event' }));
  window.addEventListener('desk:kai', (e) => activateCat({ source: e.detail?.source || 'event' }));
  void isRoomReady;
}
