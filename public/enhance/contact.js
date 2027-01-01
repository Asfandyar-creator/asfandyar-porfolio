// Message Asfandyar — a proper contact form on top of /api/contact, with field
// validation, draft persistence, a honeypot, delivery states, rate-limit
// handling and a mailto fallback that never leaves the visitor stuck.

import {
  $, $$, h, icon, toast, copyText, openLayer, closeLayerById, layerStack, markFeature,
  prefs, store, isEditableTarget, prefersReducedMotion,
} from './core.js';
import { contact, owner } from './data.js';

const LAYER_ID = 'contact';
const DRAFT_KEY = 'contact.draft';
const MAX = 1800;
const MIN = 10;

const TOPICS = ['Role / hiring', 'Project collaboration', 'Freelance / contract', 'Feedback on the desk', 'Just saying hi', 'General'];

/* -------------------------------------------------------------------------- */
/* Validation (mirrors server.mjs validateContact)                            */
/* -------------------------------------------------------------------------- */

function validateField(name, value) {
  const v = String(value ?? '').trim();
  switch (name) {
    case 'name':
      if (v.length < 2) return 'Please tell Asfandyar your name.';
      if (v.length > 80) return 'Keep your name under 80 characters.';
      return '';
    case 'email':
      if (!v) return 'An email address is needed so Asfandyar can reply.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'That email address looks incomplete — check for typos.';
      if (v.length > 160) return 'That email address is too long.';
      return '';
    case 'company':
      if (v.length > 100) return 'Keep the company name under 100 characters.';
      return '';
    case 'message':
      if (v.length < MIN) return `Add a little more detail (at least ${MIN} characters).`;
      if (v.length > MAX) return `Please keep it under ${MAX.toLocaleString('en-GB')} characters — you’re ${(v.length - MAX).toLocaleString('en-GB')} over.`;
      return '';
    default:
      return '';
  }
}

function validateAll(values) {
  const errors = {};
  for (const key of ['name', 'email', 'company', 'message']) {
    const msg = validateField(key, values[key]);
    if (msg) errors[key] = msg;
  }
  return errors;
}

function draftStore(empty) {
  const saved = store.get(DRAFT_KEY, null);
  if (!saved || typeof saved !== 'object') return empty;
  return {
    name: typeof saved.name === 'string' ? saved.name.slice(0, 80) : '',
    email: typeof saved.email === 'string' ? saved.email.slice(0, 160) : '',
    company: typeof saved.company === 'string' ? saved.company.slice(0, 100) : '',
    topic: TOPICS.includes(saved.topic) ? saved.topic : TOPICS[0],
    message: typeof saved.message === 'string' ? saved.message.slice(0, MAX) : '',
  };
}

let draftTimer = null;
function saveDraft(values) {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    const hasContent = values.name.trim() || values.email.trim() || values.message.trim() || values.company.trim();
    if (hasContent) store.set(DRAFT_KEY, values);
    else store.remove(DRAFT_KEY);
  }, 200);
}

function clearDraft() {
  clearTimeout(draftTimer);
  store.remove(DRAFT_KEY);
}

function mailtoHref(values) {
  const name = values.name.trim().slice(0, 80);
  const email = values.email.trim().slice(0, 160);
  const company = values.company.trim().slice(0, 100);
  const topic = TOPICS.includes(values.topic) ? values.topic : TOPICS[0];
  const subject = `[Desk] ${topic}${name ? ` — ${name}` : ''}`;
  const body = [
    values.message.trim().slice(0, MAX),
    '',
    '—',
    name ? `From: ${name}${company ? ` (${company})` : ''}` : '',
    email ? `Email: ${email}` : '',
  ]
    .filter((line, i, arr) => line || (i > 0 && arr[i - 1]))
    .join('\n');
  return `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* -------------------------------------------------------------------------- */
/* Modal                                                                      */
/* -------------------------------------------------------------------------- */

function field({ id, label, name, type = 'text', required = false, hint = '', autocomplete = 'off', maxLength, placeholder = '' }) {
  const input = h('input', {
    id,
    name,
    type,
    class: 'enh-field__input',
    placeholder: placeholder || undefined,
    maxLength: maxLength || undefined,
    autocomplete,
    attrs: {
      'aria-describedby': `${id}-hint ${id}-err`,
      'aria-required': required ? 'true' : undefined,
      spellcheck: type === 'email' ? 'false' : undefined,
      inputmode: type === 'email' ? 'email' : undefined,
    },
  });
  const hintEl = h('p', { class: 'enh-field__hint', id: `${id}-hint`, text: hint });
  const errEl = h('p', { class: 'enh-field__err', id: `${id}-err`, attrs: { role: 'alert', 'aria-live': 'polite' } });
  const wrap = h(
    'div',
    { class: 'enh-field', dataset: { field: name } },
    h('label', { class: 'enh-field__label', htmlFor: id }, label, required ? h('span', { class: 'enh-field__req', text: ' *', attrs: { 'aria-hidden': 'true' } }) : null),
    input,
    hint ? hintEl : null,
    errEl,
  );
  return { wrap, input, errEl, hintEl, name };
}

function buildForm() {
  const empty = { name: '', email: '', company: '', topic: TOPICS[0], message: '' };
  const values = draftStore(empty);
  const hadDraft = Boolean(draftStore(null) && (values.name || values.email || values.message || values.company));

  const name = field({ id: 'enh-contact-name', label: 'Your name', name: 'name', required: true, autocomplete: 'name', maxLength: 80, placeholder: 'Ada Lovelace' });
  const email = field({ id: 'enh-contact-email', label: 'Email', name: 'email', type: 'email', required: true, autocomplete: 'email', maxLength: 160, placeholder: 'ada@example.com', hint: 'Only used to reply to you.' });
  const company = field({ id: 'enh-contact-company', label: 'Company or college', name: 'company', autocomplete: 'organization', maxLength: 100, placeholder: 'Optional' });

  name.input.value = values.name;
  email.input.value = values.email;
  company.input.value = values.company;

  const topic = h(
    'select',
    { id: 'enh-contact-topic', name: 'topic', class: 'enh-field__input enh-select' },
    ...TOPICS.map((t) => h('option', { value: t, text: t })),
  );
  topic.value = values.topic;

  const message = h('textarea', {
    id: 'enh-contact-message',
    name: 'message',
    class: 'enh-field__input enh-field__textarea',
    rows: 5,
    maxLength: MAX,
    placeholder: 'What would you like to talk about? A role, a project, a question about how something was built…',
    attrs: { 'aria-describedby': 'enh-contact-message-hint enh-contact-message-err enh-contact-counter', 'aria-required': 'true' },
  });
  message.value = values.message;
  const counter = h('span', { class: 'enh-field__counter', id: 'enh-contact-counter', attrs: { 'aria-live': 'off' } });
  const msgErr = h('p', { class: 'enh-field__err', id: 'enh-contact-message-err', attrs: { role: 'alert', 'aria-live': 'polite' } });
  const updateCounter = () => {
    const n = message.value.length;
    counter.textContent = `${n.toLocaleString('en-GB')} / ${MAX.toLocaleString('en-GB')}`;
    counter.classList.toggle('is-warn', n > MAX * 0.9 && n <= MAX);
    counter.classList.toggle('is-over', n > MAX);
  };
  message.addEventListener('input', updateCounter);
  updateCounter();

  const msgWrap = h(
    'div',
    { class: 'enh-field enh-field--message', dataset: { field: 'message' } },
    h('div', { class: 'enh-field__labelrow' }, h('label', { class: 'enh-field__label', htmlFor: 'enh-contact-message' }, 'Message', h('span', { class: 'enh-field__req', text: ' *', attrs: { 'aria-hidden': 'true' } })), counter),
    message,
    h('p', { class: 'enh-field__hint', id: 'enh-contact-message-hint', text: 'Plain text. Markdown won’t render — write like an email.' }),
    msgErr,
  );

  const topicWrap = h(
    'div',
    { class: 'enh-field', dataset: { field: 'topic' } },
    h('label', { class: 'enh-field__label', htmlFor: 'enh-contact-topic' }, 'What’s it about?'),
    h('div', { class: 'enh-selectwrap' }, topic, h('span', { class: 'enh-selectwrap__ico', html: icon('chevron-down', 16) })),
  );

  // Honeypot — invisible to people, tempting to bots.
  const honeypot = h('div', {
    class: 'enh-hp',
    attrs: { 'aria-hidden': 'true' },
  },
    h('label', { htmlFor: 'enh-contact-website', text: 'Leave this field empty' }),
    h('input', { id: 'enh-contact-website', name: 'website', type: 'text', tabindex: '-1', autocomplete: 'off' }),
  );

  const formError = h('div', { class: 'enh-formerror', attrs: { role: 'alert', 'aria-live': 'assertive' }, hidden: true });
  const sendLabel = h('span', { text: 'Send message' });
  const sendBtn = h(
    'button',
    { type: 'submit', class: 'enh-btn enh-btn--primary enh-contact__send' },
    h('span', { class: 'enh-btn__ico', html: icon('send', 16) }),
    sendLabel,
  );
  const mailtoLink = h('a', { class: 'enh-contact__mailto', href: mailtoHref(values) });

  const form = h(
    'form',
    { class: 'enh-contact__form', attrs: { novalidate: 'novalidate' } },
    hadDraft ? h('p', { class: 'enh-contact__draftnote' }, h('span', { html: icon('info', 14) }), h('span', { text: 'Picked up where you left off — your draft was saved on this device.' })) : null,
    h('div', { class: 'enh-contact__row' }, name.wrap, email.wrap),
    h('div', { class: 'enh-contact__row' }, company.wrap, topicWrap),
    msgWrap,
    honeypot,
    formError,
    h(
      'div',
      { class: 'enh-contact__submitrow' },
      h('p', { class: 'enh-contact__privacy' }, h('span', { html: icon('shield', 14) }), h('span', { text: 'Goes straight to Asfandyar’s desk inbox. No newsletter, no tracking pixel.' })),
      h('div', { class: 'enh-contact__submitbtns' }, sendBtn),
    ),
    h('p', { class: 'enh-contact__fallback' }, h('span', { text: 'Prefer your own mail app? ' }), h('a', { href: mailtoHref(values), on: { click: (e) => { e.currentTarget.href = mailtoHref(collect()); } } }, 'Email Asfandyar directly'), h('span', { text: ' — or copy the address.' }), h('button', { type: 'button', class: 'enh-linkbtn', html: `${icon('copy', 13)}<span>${contact.email}</span>`, on: { click: async () => { const ok = await copyText(contact.email); toast(ok ? 'Email address copied' : 'Could not copy the address', { type: ok ? 'ok' : 'error', key: 'contact-copy' }); } } })),
  );

  const fields = { name, email, company, message: { wrap: msgWrap, input: message, errEl: msgErr } };
  const collect = () => ({
    name: name.input.value,
    email: email.input.value,
    company: company.input.value,
    topic: topic.value,
    message: message.value,
    website: $('#enh-contact-website', form)?.value || '',
  });

  const setFieldError = (key, msg) => {
    const f = fields[key];
    if (f) {
      f.errEl.textContent = msg || '';
      f.input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (!msg) {
        // Remove aria-invalid entirely so styling/DOM assertions stay clean.
        f.input.removeAttribute('aria-invalid');
      }
      f.wrap.classList.toggle('has-error', Boolean(msg));
    } else if (key === 'topic') {
      topicWrap.classList.toggle('has-error', Boolean(msg));
    } else if (msg) {
      formError.hidden = false;
      formError.replaceChildren(h('span', { html: icon('info', 15) }), h('span', { text: msg }));
    }
  };

  const showFormError = (msg) => {
    formError.hidden = !msg;
    if (msg) formError.replaceChildren(h('span', { html: icon('info', 15) }), h('span', { text: msg }));
  };

  // Live validation + draft saving.
  const onValue = (key) => {
    const vals = collect();
    saveDraft({ name: vals.name, email: vals.email, company: vals.company, topic: vals.topic, message: vals.message });
    if (key !== 'message') mailtoLink.href = mailtoHref(vals);
    const f = fields[key];
    if (f && f.wrap.classList.contains('has-error')) {
      setFieldError(key, validateField(key, vals[key]));
    }
    if (key === 'message') updateCounter();
  };
  for (const key of ['name', 'email', 'company', 'message']) {
    const f = fields[key];
    f.input.addEventListener('input', () => onValue(key));
    f.input.addEventListener('blur', () => {
      if (f.input.value.trim() || f.wrap.classList.contains('has-error')) {
        const msg = validateField(key, f.input.value);
        if (msg || f.wrap.classList.contains('has-error')) setFieldError(key, msg);
      }
    });
  }
  topic.addEventListener('change', () => onValue('topic'));
  mailtoLink.addEventListener('click', () => {
    mailtoLink.href = mailtoHref(collect());
  });
  mailtoLink.href = mailtoHref(values);

  return {
    form,
    values,
    fields,
    topic,
    getWebsite: () => $('#enh-contact-website', form)?.value || '',
    collect,
    validate: () => validateAll(collect()),
    setFieldError,
    showFormError,
    sendBtn,
    sendLabel,
    mailtoLink,
    updateCounter,
  };
}

function buildSuccess({ data, values }) {
  const id = data?.id && data.id !== 'msg_ignored' ? data.id : null;
  const first = String(values.name || '').trim().split(/\s+/)[0];
  return h(
    'div',
    { class: 'enh-contact__success', attrs: { role: 'status', 'aria-live': 'polite' } },
    h('span', { class: 'enh-contact__successico', html: icon('check', 26) }),
    h('p', { class: 'enh-kicker', text: 'Message received' }),
    h('h3', { class: 'enh-contact__successtitle', text: `Thanks${first ? `, ${first}` : ''} — it’s on its way.` }),
    h('p', { class: 'enh-contact__successp', text: data?.emailed ? 'Your message was delivered to Asfandyar’s inbox and a notification is already in his email. He usually replies within a day or two.' : 'Your message is saved in Asfandyar’s desk inbox. He usually replies within a day or two — check the spam folder if you don’t hear back.' }),
    id ? h('p', { class: 'enh-contact__ref' }, h('span', { text: 'Reference ' }), h('code', { text: id })) : null,
    h(
      'div',
      { class: 'enh-contact__successactions' },
      h('a', { class: 'enh-btn enh-btn--primary', href: contact.linkedin, target: '_blank', rel: 'noopener noreferrer', html: `${icon('link', 15)}<span>Connect on LinkedIn</span>` }),
      h('a', { class: 'enh-btn', href: contact.resume, download: contact.resumeDownload, html: `${icon('download', 15)}<span>Take the CV</span>` }),
      h('button', { type: 'button', class: 'enh-btn', html: `${icon('message', 15)}<span>Send another</span>`, on: { click: () => openContact({ fresh: true }) } }),
      h('button', { type: 'button', class: 'enh-btn enh-btn--ghost', text: 'Close', on: { click: () => closeLayerById(LAYER_ID) } }),
    ),
    h('p', { class: 'enh-contact__successnote' }, h('span', { html: icon('mail', 13) }), h('span', { text: 'Need to add something? Reply to Asfandyar’s email once it arrives, or send a second note.' })),
  );
}

function buildModal({ fresh = false, topic = null } = {}) {
  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close message form', title: 'Close (Esc)' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });

  const body = h('div', { class: 'enh-contact__body' });
  const ui = buildForm();
  if (topic && TOPICS.includes(topic)) {
    ui.topic.value = topic;
    ui.values.topic = topic;
  }

  const modal = h(
    'div',
    { class: 'enh-modal enh-contact', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-modal__head' },
      h('div', {}, h('p', { class: 'enh-kicker', text: 'Contact · the phone, opened up' }), h('h2', { id: 'enh-contact-title', class: 'enh-modal__title', text: 'Message Asfandyar' })),
      h('div', { class: 'enh-modal__tools' }, closeBtn),
    ),
    h(
      'div',
      { class: 'enh-contact__layout' },
      h(
        'aside',
        { class: 'enh-contact__aside' },
        h('div', { class: 'enh-contact__who' }, h('img', { class: 'enh-contact__head', src: '/asfandyar-headshot.jpg', alt: 'Asfandyar', loading: 'lazy' }), h('div', {}, h('b', { text: owner.name }), h('span', { text: `${owner.role} · ${owner.location}` }))),
        h('p', { class: 'enh-contact__blurb', text: 'Open for backend & AI engineering contracts, freelance automation on PeoplePerHour, or full-time engineering roles. Send a note straight to the desk.' }),
        h('ul', { class: 'enh-contact__expect' },
          h('li', {}, h('span', { html: icon('clock', 15) }), h('div', {}, h('b', { text: 'Usually replies within 1–2 days' }), h('span', { text: 'Faisalabad time (PKT, UTC+5).' }))),
          h('li', {}, h('span', { html: icon('shield', 15) }), h('div', {}, h('b', { text: 'Private by default' }), h('span', { text: 'Your details are only used to reply.' }))),
          h('li', {}, h('span', { html: icon('briefcase', 15) }), h('div', {}, h('b', { text: 'Hiring or freelance?' }), h('span', { text: 'Share the scope, role link, or timeline — also active on PeoplePerHour.' }))),
        ),
        h('div', { class: 'enh-contact__direct' },
          h('a', { class: 'enh-contact__directlink', href: contact.resume, download: contact.resumeDownload }, h('span', { html: icon('download', 15) }), h('span', { text: 'Resume / CV (PDF)' })),
          h('a', { class: 'enh-contact__directlink', href: contact.github, target: '_blank', rel: 'noopener noreferrer' }, h('span', { html: icon('code', 15) }), h('span', { text: 'GitHub · Asfandyar-creator' })),
          h('a', { class: 'enh-contact__directlink', href: contact.linkedin, target: '_blank', rel: 'noopener noreferrer' }, h('span', { html: icon('link', 15) }), h('span', { text: 'LinkedIn' })),
          h('a', { class: 'enh-contact__directlink', href: contact.peopleperhour, target: '_blank', rel: 'noopener noreferrer' }, h('span', { html: icon('briefcase', 15) }), h('span', { text: 'PeoplePerHour' })),
        ),
      ),
      body,
    ),
  );
  body.append(ui.form);

  let submitting = false;
  const showSuccess = (data, values) => {
    clearDraft();
    markFeature('message');
    ui.form.remove();
    body.append(buildSuccess({ data, values }));
    requestAnimationFrame(() => {
      const first = $('.enh-contact__successactions a, .enh-contact__successactions button', body);
      first?.focus({ preventScroll: true });
    });
  };

  ui.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    const values = ui.collect();
    const errors = validateAll(values);
    for (const key of ['name', 'email', 'company', 'message']) {
      ui.setFieldError(key, errors[key] || '');
    }
    ui.showFormError('');
    if (Object.keys(errors).length) {
      const firstKey = ['name', 'email', 'company', 'message'].find((k) => errors[k]);
      const input = firstKey ? ui.fields[firstKey].input : null;
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      return;
    }
    submitting = true;
    ui.sendBtn.disabled = true;
    ui.sendBtn.classList.add('is-busy');
    ui.sendLabel.textContent = 'Sending…';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(values),
        signal: AbortSignal.timeout ? AbortSignal.timeout(25_000) : undefined,
      });
      let data = null;
      try {
        data = await res.json();
      } catch {}
      if (res.ok && data?.ok) {
        showSuccess(data, values);
        return;
      }
      if (res.status === 422 && data?.errors) {
        for (const key of ['name', 'email', 'company', 'message']) {
          if (data.errors[key]) ui.setFieldError(key, data.errors[key]);
        }
        const firstKey = ['name', 'email', 'company', 'message'].find((k) => data.errors[k]);
        if (firstKey) ui.fields[firstKey].input.focus({ preventScroll: true });
        ui.showFormError(data.error || 'Please check the highlighted fields.');
      } else if (res.status === 429) {
        const mins = data?.retryAfter ? Math.max(1, Math.ceil(Number(data.retryAfter) / 60)) : null;
        ui.showFormError(`${data?.error || 'Too many messages from this connection.'}${mins ? ` Try again in about ${mins} minute${mins === 1 ? '' : 's'}, or email Asfandyar directly using the link below.` : ' Please email Asfandyar directly using the link below.'}`);
      } else {
        ui.showFormError(data?.error || 'The message couldn’t be saved just now. Try again, or use the email link below — your draft is kept.');
      }
    } catch {
      ui.showFormError('No connection to the desk — your message wasn’t sent. Your draft is saved; try again in a moment, or email Asfandyar directly using the link below.');
    } finally {
      submitting = false;
      if (ui.sendBtn.isConnected) {
        ui.sendBtn.disabled = false;
        ui.sendBtn.classList.remove('is-busy');
        ui.sendLabel.textContent = 'Send message';
      }
    }
  });

  return { modal, form: ui.form, ui };
}

export function openContact(opts = {}) {
  const existing = layerStack.find((l) => l.id === LAYER_ID);
  if (existing) {
    if (opts.fresh) {
      clearDraft();
      closeLayerById(LAYER_ID, 'replace');
      setTimeout(() => openContact({ ...opts, fresh: false }), 30);
      return true;
    }
    existing.node.querySelector('input, textarea, select')?.focus();
    return true;
  }
  if (opts.fresh) clearDraft();
  const { modal, ui } = buildModal(opts);
  const firstField = opts.topic ? null : ui?.fields?.name?.input;
  openLayer({
    id: LAYER_ID,
    node: modal,
    className: 'enh-layer--modal enh-layer--contact',
    layerType: 'modal',
    ariaLabel: 'Message Asfandyar',
    labelledBy: 'enh-contact-title',
    initialFocus: firstField || '.enh-contact .enh-iconbtn',
  });
  return true;
}

export function closeContact() {
  closeLayerById(LAYER_ID, 'api');
}

function onContactKeydown(e) {
  if (!layerStack.some((l) => l.id === LAYER_ID && l === layerStack[layerStack.length - 1])) return;
  if (e.defaultPrevented || e.altKey) return;
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    const form = document.querySelector('.enh-contact__form');
    form?.requestSubmit?.();
  }
}
document.addEventListener('keydown', onContactKeydown, true);

export const contactCommands = [
  {
    id: 'contact-open',
    title: 'Message Asfandyar',
    subtitle: 'Open the contact form — or send an email straight from here',
    icon: 'message',
    group: 'Share',
    keywords: 'contact message email hire form phone write reach out',
    shortcut: 'Alt M',
    run: () => openContact(),
  },
  {
    id: 'contact-email',
    title: 'Email Asfandyar directly',
    subtitle: contact.email,
    icon: 'mail',
    group: 'Share',
    keywords: 'mail email gmail copy address reach contact',
    run: async () => {
      const ok = await copyText(contact.email);
      toast(ok ? `Copied ${contact.email}` : contact.email, { type: 'ok', key: 'contact-email' });
      if (prefs.flags?.contactDirect !== true) {
        prefs.flags.contactDirect = true;
        location.href = `mailto:${contact.email}`;
      }
    },
  },
];
