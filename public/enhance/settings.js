// Settings: appearance (accent, text size, motion), the installable app,
// keyboard shortcuts, the activity passport, local data and credits.

import {
  $, $$, h, icon, toast, openLayer, closeLayerById, layerStack, markFeature,
  prefs, savePrefs, applyPrefs, resetPrefs, resetLocalData, getActivity, bus,
  systemReducedMotion, store, VERSION, SURFACES, FEATURES, prefersReducedMotion,
} from './core.js';
import { owner, contact } from './data.js';
import { resetAssistantState } from './assistant.js';
import { resetStudioState } from './projects.js';
import { install, onInstallChange, promptInstall } from './pwa.js';

const LAYER_ID = 'settings';

const ACCENTS = [
  { key: 'emerald', label: 'Emerald', color: '#2ee6c5', note: 'Asfandyar’s studio jade-teal' },
  { key: 'amber', label: 'Amber', color: '#ffb454', note: 'Warm CRT glow' },
  { key: 'cyan', label: 'Cyan', color: '#7cd8f2', note: 'Cool and clear' },
  { key: 'violet', label: 'Violet', color: '#b7a2ff', note: 'Late-night synth' },
  { key: 'rose', label: 'Rose', color: '#ff9ebb', note: 'Soft pastel contrast' },
];

const TEXT_SIZES = [
  { key: 'sm', label: 'Small', px: 13 },
  { key: 'md', label: 'Default', px: 15 },
  { key: 'lg', label: 'Large', px: 17 },
  { key: 'xl', label: 'Extra large', px: 19 },
];

const MOTIONS = [
  { key: 'system', label: 'Follow my device', note: 'Animate unless your system asks for reduced motion.' },
  { key: 'reduce', label: 'Reduce motion', note: 'No slides, no pulses — everything appears at once.' },
];

function layer() {
  return layerStack.find((l) => l.id === LAYER_ID) || null;
}

function segButton({ active, label, note, onClick, testid, pressed }) {
  return h(
    'button',
    {
      type: 'button',
      class: 'enh-seg__btn enh-seg__btn--wide' + (active ? ' is-active' : ''),
      attrs: { 'aria-pressed': String(active), 'data-setting': testid || undefined },
      on: { click: onClick },
    },
    h('span', { class: 'enh-seg__label', text: label }),
    note ? h('span', { class: 'enh-seg__note', text: note }) : null,
  );
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                   */
/* -------------------------------------------------------------------------- */

function appearanceSection(ctx) {
  const swatches = h('div', { class: 'enh-swatches', attrs: { role: 'group', 'aria-label': 'Accent colour' } });
  const textSeg = h('div', { class: 'enh-seg enh-seg--text', attrs: { role: 'group', 'aria-label': 'Text size' } });
  const motionSeg = h('div', { class: 'enh-seg enh-seg--stack', attrs: { role: 'group', 'aria-label': 'Motion' } });
  const preview = h(
    'div',
    { class: 'enh-settings__preview', attrs: { 'aria-hidden': 'true' } },
    h('span', { class: 'enh-kicker', text: 'Preview' }),
    h('p', { class: 'enh-settings__previewtitle', text: 'Desk AI, settings and every panel follow these choices.' }),
    h('p', { class: 'enh-settings__previewtext', text: 'The 3D room and its original surfaces keep their own colours, so the art stays exactly as designed.' }),
    h('span', { class: 'enh-btn enh-btn--primary enh-btn--tiny', text: 'Sample button' }),
  );

  const draw = () => {
    swatches.replaceChildren(
      ...ACCENTS.map((a) =>
        h(
          'button',
          {
            type: 'button',
            class: 'enh-swatch' + (prefs.accent === a.key ? ' is-active' : ''),
            attrs: { 'aria-pressed': String(prefs.accent === a.key), 'aria-label': `${a.label} accent`, title: a.note },
            dataset: { accent: a.key },
            style: { '--sw': a.color },
            on: { click: () => setPref('accent', a.key) },
          },
          h('span', { class: 'enh-swatch__dot', attrs: { 'aria-hidden': 'true' } }),
          h('span', { class: 'enh-swatch__label', text: a.label }),
        ),
      ),
    );
    textSeg.replaceChildren(
      ...TEXT_SIZES.map((t) =>
        h(
          'button',
          {
            type: 'button',
            class: 'enh-seg__btn' + (prefs.text === t.key ? ' is-active' : ''),
            attrs: { 'aria-pressed': String(prefs.text === t.key), 'aria-label': `${t.label} text (${t.px}px base)` },
            dataset: { text: t.key },
            on: { click: () => setPref('text', t.key) },
          },
          t.label,
        ),
      ),
    );
    motionSeg.replaceChildren(
      ...MOTIONS.map((m) =>
        segButton({
          active: prefs.motion === m.key,
          label: m.label,
          note: m.key === 'system' && systemReducedMotion() ? 'Your device currently asks for reduced motion.' : m.note,
          testid: `motion-${m.key}`,
          onClick: () => setPref('motion', m.key),
        }),
      ),
    );
    preview.dataset.motion = prefersReducedMotion() ? 'reduce' : 'full';
  };

  const setPref = (key, value) => {
    if (prefs[key] === value) return;
    prefs[key] = value;
    applyPrefs();
    savePrefs(true);
    draw();
    ctx.announce(`${key === 'accent' ? 'Accent' : key === 'text' ? 'Text size' : 'Motion'} updated`);
  };

  draw();
  return h(
    'section',
    { class: 'enh-settings__section', attrs: { 'aria-labelledby': 'enh-set-appearance' } },
    h('h3', { id: 'enh-set-appearance', class: 'enh-settings__h' }, h('span', { html: icon('palette', 15) }), 'Appearance'),
    h('div', { class: 'enh-settings__grid' },
      h('div', { class: 'enh-settings__field' }, h('p', { class: 'enh-settings__label', text: 'Accent' }), swatches),
      h('div', { class: 'enh-settings__field' }, h('p', { class: 'enh-settings__label', text: 'Text size' }), textSeg, h('p', { class: 'enh-settings__hint', text: 'Scales the panels, menus and AI answers — not the room’s own artwork.' })),
      h('div', { class: 'enh-settings__field' }, h('p', { class: 'enh-settings__label', text: 'Motion' }), motionSeg),
      preview,
    ),
  );
}

function appSection() {
  const row = h('div', { class: 'enh-settings__approw' });
  const draw = () => {
    const installed = install.installed;
    const available = install.available;
    row.replaceChildren(
      h('span', { class: 'enh-settings__appicon', html: icon('download', 18) }),
      h(
        'div',
        { class: 'enh-settings__apptext' },
        h('b', { text: installed ? 'Asfandyar’s Desk is installed' : 'Install Asfandyar’s Desk' }),
        h('span', {
          text: installed
            ? 'You’re running it as an app. It opens in its own window and works offline for pages you’ve visited.'
            : available
              ? 'Add it to your home screen or desktop. It opens like a native app and keeps the shell available offline.'
              : 'On Chrome or Edge you can install this desk as an app from the address bar or browser menu. On iPhone/iPad use Share → Add to Home Screen.',
        }),
      ),
      installed
        ? h('span', { class: 'enh-badge enh-badge--live' }, h('i', { attrs: { 'aria-hidden': 'true' } }), 'Installed')
        : h('button', {
            type: 'button',
            class: 'enh-btn enh-btn--small' + (available ? ' enh-btn--primary' : ' enh-btn--ghost'),
            disabled: !available,
            html: `${icon('download', 14)}<span>${available ? 'Install app' : 'Not offered here'}</span>`,
            on: {
              click: async () => {
                const result = await promptInstall();
                if (result === 'accepted') toast('Installing Asfandyar’s Desk — look for it on your home screen or app list.', { type: 'ok' });
                else if (result === 'dismissed') toast('Install dismissed — you can install any time from the browser menu.', { type: 'info' });
                else if (result === 'unavailable') toast('Use your browser menu → Install app (or Share → Add to Home Screen on iOS).', { type: 'info' });
                draw();
              },
            },
          }),
    );
  };
  draw();
  const off = onInstallChange(draw);
  return {
    off,
    node: h(
      'section',
      { class: 'enh-settings__section', attrs: { 'aria-labelledby': 'enh-set-app' } },
      h('h3', { id: 'enh-set-app', class: 'enh-settings__h' }, h('span', { html: icon('download', 15) }), 'The desk as an app'),
      row,
      h(
        'div',
        { class: 'enh-settings__rowactions' },
        h('button', {
          type: 'button',
          class: 'enh-btn enh-btn--small enh-btn--ghost',
          html: `${icon('keyboard', 14)}<span>Keyboard shortcuts</span>`,
          on: { click: () => window.dispatchEvent(new CustomEvent('desk:shortcuts')) },
        }),
        h('a', { class: 'enh-btn enh-btn--small enh-btn--ghost', href: '/offline.html', target: '_blank', rel: 'noopener', html: `${icon('info', 14)}<span>Offline page</span>` }),
      ),
    ),
  };
}

function activitySection() {
  const wrap = h('div', { class: 'enh-settings__activity' });
  const draw = () => {
    const act = getActivity();
    const chip = (item, done) =>
      h('span', { class: 'enh-passport__chip' + (done ? ' is-done' : ''), title: done ? 'Explored' : 'Not opened yet' }, h('span', { class: 'enh-passport__ico', html: icon(done ? 'check' : item.icon, 13) }), item.label);
    wrap.replaceChildren(
      h(
        'div',
        { class: 'enh-passport' },
        h(
          'div',
          { class: 'enh-passport__head' },
          h('p', { class: 'enh-passport__count' }, h('b', { text: String(act.done) }), h('span', { text: ` of ${act.total} explored` })),
          h('span', { class: 'enh-passport__pct', text: `${act.percent}%` }),
        ),
        h('div', { class: 'enh-passport__bar', attrs: { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(act.total), 'aria-valuenow': String(act.done), 'aria-label': 'Desk explored' } }, h('i', { style: { width: `${act.percent}%` } })),
        h('p', { class: 'enh-passport__label', text: 'Surfaces' }),
        h('div', { class: 'enh-passport__chips' }, ...SURFACES.map((s) => chip(s, prefs.activity.surfaces?.includes(s.key)))),
        h('p', { class: 'enh-passport__label', text: 'Tools' }),
        h('div', { class: 'enh-passport__chips' }, ...FEATURES.map((f) => chip(f, prefs.activity.features?.includes(f.key)))),
        act.complete
          ? h('p', { class: 'enh-passport__done' }, h('span', { html: icon('trophy', 15) }), h('span', { text: 'Every surface and tool explored. Thanks for touring Asfandyar’s desk.' }))
          : null,
      ),
    );
  };
  draw();
  const onAct = () => draw();
  bus.addEventListener('activity', onAct);
  return {
    off: () => bus.removeEventListener('activity', onAct),
    node: h(
      'section',
      { class: 'enh-settings__section', attrs: { 'aria-labelledby': 'enh-set-activity' } },
      h('h3', { id: 'enh-set-activity', class: 'enh-settings__h' }, h('span', { html: icon('trophy', 15) }), 'Your visit passport'),
      h('p', { class: 'enh-settings__hint', text: 'A private checklist of what you’ve opened on this device. It never leaves your browser.' }),
      wrap,
    ),
  };
}

function dataSection(ctx) {
  const summary = h('p', { class: 'enh-settings__hint' });
  const drawSummary = () => {
    const ai = store.get('ai', []);
    const bookmarks = Array.isArray(prefs.bookmarks) ? prefs.bookmarks.length : 0;
    const draft = store.get('contact.draft', null);
    const bits = [
      `${bookmarks} bookmark${bookmarks === 1 ? '' : 's'}`,
      `${Array.isArray(ai) ? ai.length : 0} AI message${Array.isArray(ai) && ai.length === 1 ? '' : 's'}`,
      draft ? 'a saved message draft' : 'no message draft',
      prefs.tour?.done ? 'tour completed' : 'tour in progress',
    ];
    summary.textContent = `Stored on this device: ${bits.join(' · ')}.`;
  };

  const confirmRow = h('div', { class: 'enh-settings__confirm', hidden: true });
  const resetBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small enh-btn--danger',
    html: `${icon('trash', 14)}<span>Reset local data…</span>`,
    on: {
      click: () => {
        confirmRow.hidden = false;
        resetBtn.hidden = true;
        $('.enh-btn--danger', confirmRow)?.focus();
      },
    },
  });
  confirmRow.append(
    h('span', { class: 'enh-settings__confirmtext', text: 'Clear bookmarks, Desk AI chat, drafts, tour progress, activity and appearance choices?' }),
    h('button', {
      type: 'button',
      class: 'enh-btn enh-btn--small enh-btn--danger',
      text: 'Yes, clear it',
      on: {
        click: () => {
          resetLocalData();
          resetPrefs();
          resetAssistantState();
          resetStudioState();
          applyPrefs();
          savePrefs(true);
          drawSummary();
          confirmRow.hidden = true;
          resetBtn.hidden = false;
          window.dispatchEvent(new CustomEvent('desk:data-reset'));
          ctx.remount();
          toast('Local data cleared. The desk is back to its defaults.', { type: 'ok', key: 'reset-data' });
        },
      },
    }),
    h('button', {
      type: 'button',
      class: 'enh-btn enh-btn--small enh-btn--ghost',
      text: 'Cancel',
      on: {
        click: () => {
          confirmRow.hidden = true;
          resetBtn.hidden = false;
          resetBtn.focus();
        },
      },
    }),
  );

  drawSummary();
  return h(
    'section',
    { class: 'enh-settings__section', attrs: { 'aria-labelledby': 'enh-set-data' } },
    h('h3', { id: 'enh-set-data', class: 'enh-settings__h' }, h('span', { html: icon('shield', 15) }), 'Privacy & local data'),
    h('p', { class: 'enh-settings__hint', text: 'This enhanced layer keeps its notes in your browser’s localStorage only — nothing is sent anywhere except the questions and messages you choose to submit.' }),
    summary,
    h('div', { class: 'enh-settings__datarow' }, resetBtn, confirmRow),
  );
}

function aboutSection() {
  return h(
    'section',
    { class: 'enh-settings__section enh-settings__section--about', attrs: { 'aria-labelledby': 'enh-set-about' } },
    h('h3', { id: 'enh-set-about', class: 'enh-settings__h' }, h('span', { html: icon('info', 15) }), 'About this desk'),
    h(
      'div',
      { class: 'enh-settings__about' },
      h('p', {}, h('b', { text: `Asfandyar’s Desk — enhanced layer v${VERSION}. ` }), 'An interactive 3D portfolio room showcasing Asfandyar’s AI engineering, computer vision, and backend systems.'),
      h(
        'p',
        {},
        'Tools inside the desk: Desk AI, the command menu, project studio, career explorer, recruiter snapshot, guided tour, message form, settings and an installable offline shell. ',
        h('a', { class: 'enh-link', href: contact.site, target: '_blank', rel: 'noopener noreferrer', text: 'Portfolio site' }),
        ' · ',
        h('a', { class: 'enh-link', href: contact.github, target: '_blank', rel: 'noopener noreferrer', text: 'GitHub' }),
        ' · ',
        h('a', { class: 'enh-link', href: contact.peopleperhour, target: '_blank', rel: 'noopener noreferrer', text: 'PeoplePerHour' }),
      ),
      h('p', { class: 'enh-settings__credit', text: `Profile & work © ${owner.name}. Faisalabad, Pakistan.` }),
    ),
  );
}

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

function buildSettings() {
  const live = h('p', { class: 'enh-sr-only', attrs: { role: 'status', 'aria-live': 'polite' } });
  const announce = (msg) => {
    live.textContent = '';
    setTimeout(() => (live.textContent = msg), 30);
  };

  const cleanup = [];
  const ctx = { announce, remount: () => remount() };
  const content = h('div', { class: 'enh-settings__content' });
  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close settings', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });

  const modal = h(
    'div',
    { class: 'enh-modal enh-settings', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-modal__head' },
      h('div', {}, h('p', { class: 'enh-kicker', text: 'Settings' }), h('h2', { id: 'enh-settings-title', class: 'enh-modal__title', text: 'Make the desk yours' })),
      h('div', { class: 'enh-modal__tools' }, closeBtn),
    ),
    content,
    live,
  );

  function remount() {
    for (const off of cleanup.splice(0)) {
      try {
        off();
      } catch {}
    }
    const app = appSection();
    const activity = activitySection();
    cleanup.push(app.off, activity.off);
    content.replaceChildren(
      appearanceSection(ctx),
      app.node,
      activity.node,
      dataSection(ctx),
      aboutSection(),
    );
  }
  remount();

  modal._cleanup = () => {
    for (const off of cleanup.splice(0)) {
      try {
        off();
      } catch {}
    }
  };
  return modal;
}

export function openSettings() {
  const existing = layer();
  if (existing) return true;
  markFeature('settings');
  const modal = buildSettings();
  openLayer({
    id: LAYER_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--settings',
    layerType: 'modal',
    ariaLabel: 'Settings',
    labelledBy: 'enh-settings-title',
    initialFocus: '.enh-iconbtn',
    onClose: () => modal._cleanup?.(),
  });
  return true;
}

export function closeSettings() {
  closeLayerById(LAYER_ID, 'api');
}

export const settingsCommands = [
  {
    id: 'settings-open',
    title: 'Open settings',
    subtitle: 'Accent colour, text size, motion, app install, local data',
    icon: 'sliders',
    group: 'Tools',
    keywords: 'settings preferences options theme accent colour color text size motion reduce install app data reset',
    run: () => openSettings(),
  },
  {
    id: 'settings-motion',
    title: 'Toggle reduced motion',
    subtitle: 'Override animations in the enhanced layer',
    icon: 'wind',
    group: 'Tools',
    keywords: 'motion animation reduce accessibility calm',
    run: () => {
      prefs.motion = prefs.motion === 'reduce' ? 'system' : 'reduce';
      applyPrefs();
      savePrefs(true);
      toast(prefs.motion === 'reduce' ? 'Reduced motion on' : 'Motion follows your device', { type: 'ok', key: 'motion-toggle', duration: 2200 });
      window.dispatchEvent(new CustomEvent('desk:prefs-changed'));
    },
  },
];
