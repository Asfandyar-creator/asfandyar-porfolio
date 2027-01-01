// Recruiter snapshot: a one-page brief built from the same data as the desk,
// with copy-as-text, print / save-as-PDF and direct next steps.

import {
  $, h, icon, toast, copyText, openLayer, closeLayerById, layerStack, markFeature,
} from './core.js';
import { portfolio, projects, experiences, contact, owner, buildBrief } from './data.js';
import { openContact } from './contact.js';

const LAYER_ID = 'snapshot';

export function openSnapshot() {
  const existing = layerStack.find((l) => l.id === LAYER_ID);
  if (existing) return true;
  markFeature('snapshot');

  const copyBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small',
    html: `${icon('copy', 14)}<span>Copy brief</span>`,
    on: {
      click: async (e) => {
        const ok = await copyText(buildBrief());
        toast(ok ? 'One-page brief copied as plain text' : 'Could not copy the brief', { type: ok ? 'ok' : 'error', key: 'snap-copy' });
        if (ok) {
          const btn = e.currentTarget;
          btn.innerHTML = `${icon('check', 14)}<span>Copied</span>`;
          setTimeout(() => {
            if (btn.isConnected) btn.innerHTML = `${icon('copy', 14)}<span>Copy brief</span>`;
          }, 1500);
        }
      },
    },
  });

  const printBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--primary enh-btn--small',
    html: `${icon('printer', 14)}<span>Print / Save PDF</span>`,
    on: {
      click: () => {
        setTimeout(() => {
          try {
            window.print();
          } catch {
            toast('Printing isn’t available in this browser.', { type: 'warn' });
          }
        }, 60);
      },
    },
  });

  const messageBtn = h('button', {
    type: 'button',
    class: 'enh-btn enh-btn--small',
    html: `${icon('message', 14)}<span>Message Asfandyar</span>`,
    on: { click: () => openContact() },
  });

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close recruiter snapshot', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });

  const hero = h(
    'section',
    { class: 'enh-snapshot__hero' },
    h(
      'div',
      { class: 'enh-snapshot__herotxt' },
      h('p', { class: 'enh-kicker', text: 'Recruiter snapshot · one page, always current' }),
      h('h2', { id: 'enh-snapshot-title', class: 'enh-snapshot__name', text: owner.name }),
      h('p', { class: 'enh-snapshot__role', text: 'AI & Backend Engineer — GenAI/LLMs, Computer Vision Systems, and Scalable Backend Architecture.' }),
      h(
        'p',
        { class: 'enh-snapshot__meta' },
        h('span', { html: `${icon('pin', 13)} ${owner.location} (PKT)` }),
        h('a', { href: `mailto:${contact.email}`, html: `${icon('mail', 13)} ${contact.email}` }),
        h('a', { href: contact.linkedin, target: '_blank', rel: 'noopener noreferrer', html: `${icon('link', 13)} linkedin.com/in/${contact.linkedinHandle}` }),
        h('a', { href: contact.github, target: '_blank', rel: 'noopener noreferrer', html: `${icon('code', 13)} github.com/${contact.githubHandle}` }),
      ),
    ),
    h('img', { class: 'enh-snapshot__head', src: '/asfandyar-headshot.jpg', alt: 'Asfandyar', loading: 'lazy' }),
  );

  const profileText = `${portfolio.bio[0]} ${portfolio.bio[2] || ''}`.trim();

  const stats = h(
    'section',
    { class: 'enh-snap__section' },
    h('h3', { class: 'enh-snap__h' }, 'Impact at a glance'),
    h(
      'div',
      { class: 'enh-snap__stats' },
      ...portfolio.stats.slice(0, 4).map((s) =>
        h('div', { class: 'enh-snap__stat' }, h('b', { class: 'enh-snap__statval', text: s.value }), h('span', { class: 'enh-snap__statlabel', text: s.label }), h('small', { text: s.detail })),
      ),
    ),
  );

  const roles = h(
    'section',
    { class: 'enh-snap__section' },
    h('h3', { class: 'enh-snap__h' }, 'Experience'),
    h(
      'ol',
      { class: 'enh-snap__roles' },
      ...experiences.map((e) =>
        h(
          'li',
          { class: 'enh-snap__role' },
          h(
            'div',
            { class: 'enh-snap__rolehead' },
            h('div', {}, h('b', { text: e.role }), h('span', { class: 'enh-snap__company', text: ` · ${e.company}` })),
            h('span', { class: `enh-snap__when${e.current ? ' is-current' : ''}`, text: e.when }),
          ),
          h('ul', { class: 'enh-snap__bullets' }, ...e.highlights.map((b) => h('li', { text: b }))),
        ),
      ),
    ),
  );

  const projs = h(
    'section',
    { class: 'enh-snap__section' },
    h('h3', { class: 'enh-snap__h' }, 'Selected projects'),
    h(
      'div',
      { class: 'enh-snap__projects' },
      ...projects.map((p) =>
        h(
          'article',
          { class: 'enh-snap__project' },
          h('div', { class: 'enh-snap__projecthead' }, h('b', { text: p.name }), h('span', { class: 'enh-snap__year', text: p.year })),
          h('p', { class: 'enh-snap__projectline', text: p.tagline }),
          h('p', { class: 'enh-snap__stack', text: p.stack.join(' · ') }),
          h('a', { class: 'enh-snap__gh', href: p.github, target: '_blank', rel: 'noopener noreferrer', text: p.github.replace(/^https?:\/\/(www\.)?/, '') }),
        ),
      ),
    ),
  );

  const skills = h(
    'section',
    { class: 'enh-snap__section' },
    h('h3', { class: 'enh-snap__h' }, 'Skills'),
    h(
      'dl',
      { class: 'enh-snap__skills' },
      ...portfolio.skills.map((g) => [h('dt', { text: g.group }), h('dd', { text: g.items.join(', ') })]),
    ),
  );

  const education = h(
    'section',
    { class: 'enh-snap__section' },
    h('h3', { class: 'enh-snap__h' }, 'Education'),
    h('ul', { class: 'enh-snap__bullets' }, ...portfolio.education.map((e) => h('li', { text: `${e.institution} — ${e.detail}` }))),
  );

  const paper = h(
    'div',
    { class: 'enh-snapshot__paper', attrs: { tabindex: '0', role: 'region', 'aria-label': 'Recruiter snapshot content' } },
    hero,
    h('section', { class: 'enh-snap__section' }, h('h3', { class: 'enh-snap__h' }, 'Profile'), h('p', { class: 'enh-snap__profile', text: profileText })),
    stats,
    roles,
    projs,
    h('div', { class: 'enh-snap__two' }, skills, education),
    h('p', { class: 'enh-snap__colophon' }, h('span', { text: 'Built from the desk · ' }), h('a', { href: contact.github, target: '_blank', rel: 'noopener noreferrer', text: 'github.com/Asfandyar-creator' }), h('span', { text: ' · grounded in CV & public GitHub.' })),
  );

  const modal = h(
    'div',
    { class: 'enh-modal enh-snapshot', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-snapshot__bar enh-no-print' },
      h('div', { class: 'enh-snapshot__barlabel' }, h('span', { class: 'enh-kicker', text: 'Recruiter snapshot' }), h('span', { class: 'enh-snapshot__barhint', text: 'Share it, print it, or take the numbers with you.' })),
      h('div', { class: 'enh-snapshot__tools' }, copyBtn, printBtn, messageBtn, h('a', { class: 'enh-btn enh-btn--small enh-btn--ghost', href: `mailto:${contact.email}`, html: `${icon('mail', 14)}<span>Email</span>` }), h('a', { class: 'enh-btn enh-btn--small enh-btn--ghost', href: contact.resume, download: contact.resumeDownload, html: `${icon('download', 14)}<span>CV</span>` }), closeBtn),
    ),
    paper,
  );

  openLayer({
    id: LAYER_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--snapshot',
    layerType: 'modal',
    ariaLabel: 'Recruiter snapshot',
    labelledBy: 'enh-snapshot-title',
    initialFocus: closeBtn,
  });
  return true;
}

export function closeSnapshot() {
  closeLayerById(LAYER_ID, 'api');
}

export const snapshotCommands = [
  {
    id: 'snapshot-open',
    title: 'Recruiter snapshot',
    subtitle: 'One-page brief: impact, experience, projects and skills',
    icon: 'briefcase',
    group: 'Share',
    keywords: 'recruiter cv resume brief snapshot print pdf hire one sheet summary',
    shortcut: 'Alt R',
    run: () => openSnapshot(),
  },
  {
    id: 'snapshot-print',
    title: 'Print / save the snapshot as PDF',
    subtitle: 'Opens the brief and the browser’s print dialog',
    icon: 'printer',
    group: 'Share',
    keywords: 'print pdf save download paper resume',
    run: () => {
      openSnapshot();
      setTimeout(() => {
        try {
          window.print();
        } catch {}
      }, 420);
    },
  },
];
