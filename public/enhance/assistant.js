// Desk AI — a global drawer that answers questions about Asfandyar, grounded in
// the desk's own content and GitHub (served by /api/ask). Supports follow-ups,
// sources, voice input, read-aloud, copy, persistence and retry.

import {
  $, h, icon, mdToHtml, mdToPlain, toast, copyText, openLayer, closeLayerById,
  layerStack, store, markFeature, prefersReducedMotion, uid,
} from './core.js';
import { owner } from './data.js';

const LAYER_ID = 'assistant';
const MAX_HISTORY = 40;

const STARTERS = [
  { q: 'What has Asfandyar shipped?', icon: 'grid' },
  { q: 'Walk me through GenAI SQL Agent', icon: 'layers' },
  { q: 'Walk me through PPE Compliance Monitor', icon: 'briefcase' },
  { q: 'How do I contact Asfandyar?', icon: 'mail' },
];

const STATE = {
  messages: loadMessages(),
  pending: false,
  controller: null,
  speakingId: null,
  listening: false,
  recognition: null,
  draft: '',
};

function loadMessages() {
  const saved = store.get('ai', []);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-MAX_HISTORY)
    .map((m) => ({
      id: m.id || uid('m'),
      role: m.role,
      content: m.content.slice(0, 6000),
      sources: Array.isArray(m.sources) ? m.sources.filter((s) => typeof s === 'string').slice(0, 6) : [],
      followUps: Array.isArray(m.followUps) ? m.followUps.filter((s) => typeof s === 'string').slice(0, 4) : [],
      mode: typeof m.mode === 'string' ? m.mode : '',
      error: Boolean(m.error),
      ts: Number(m.ts) || Date.now(),
    }));
}

function saveMessages() {
  store.set(
    'ai',
    STATE.messages.slice(-MAX_HISTORY).map((m) => ({
      id: m.id, role: m.role, content: m.content, sources: m.sources, followUps: m.followUps, mode: m.mode, error: m.error, ts: m.ts,
    })),
  );
}

function activeLayer() {
  return layerStack.find((l) => l.id === LAYER_ID) || null;
}

function modeLabel(mode) {
  if (mode === 'llm') return 'LLM + grounding';
  if (mode === 'local-fallback') return 'local fallback';
  if (mode === 'local') return 'grounded · local';
  return 'grounded · local';
}

/* -------------------------------------------------------------------------- */
/* Build the drawer                                                           */
/* -------------------------------------------------------------------------- */

function buildDrawer() {
  const logId = 'enh-ai-log';
  const titleId = 'enh-ai-title';

  const log = h('div', {
    class: 'enh-ai__log',
    id: logId,
    attrs: { role: 'log', 'aria-live': 'polite', 'aria-relevant': 'additions text', tabindex: '0' },
  });

  const textarea = h('textarea', {
    class: 'enh-ai__input',
    rows: 1,
    maxLength: 600,
    placeholder: 'Ask about Asfandyar’s work…',
    attrs: { 'aria-label': 'Ask Desk AI a question', autocomplete: 'off', enterkeyhint: 'send' },
  });
  textarea.value = STATE.draft || '';

  const sendBtn = h('button', {
    type: 'submit',
    class: 'enh-ai__send',
    attrs: { 'aria-label': 'Send question' },
    html: icon('send', 18),
  });
  const micBtn = h('button', {
    type: 'button',
    class: 'enh-ai__mic',
    attrs: { 'aria-label': 'Ask by voice', 'aria-pressed': 'false' },
    html: icon('mic', 18),
  });

  const form = h('form', { class: 'enh-ai__form', attrs: { novalidate: 'novalidate' } }, textarea, micBtn, sendBtn);

  const modeEl = h('span', { class: 'enh-ai__mode', text: 'grounded · local' });
  const statusEl = h('p', { class: 'enh-ai__sub' }, h('span', { class: 'enh-dot', attrs: { 'aria-hidden': 'true' } }), 'Grounded in the desk ', h('span', { attrs: { 'aria-hidden': 'true' } }, '· '), modeEl);

  const closeBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'Close Desk AI', 'data-tip': 'Close  Esc' },
    html: icon('close', 18),
    on: { click: () => closeLayerById(LAYER_ID) },
  });
  const newBtn = h('button', {
    type: 'button',
    class: 'enh-iconbtn',
    attrs: { 'aria-label': 'New conversation', 'data-tip': 'New chat' },
    html: icon('refresh', 18),
    on: {
      click: () => {
        if (STATE.pending) {
          toast('Wait for the current answer to finish first.', { type: 'info' });
          return;
        }
        STATE.messages = [];
        STATE.draft = '';
        saveMessages();
        renderLog();
        renderStarters();
        textarea.value = '';
        textarea.focus();
        toast('Started a new conversation.', { type: 'ok', duration: 2200, key: 'ai-new' });
      },
    },
  });

  const drawer = h(
    'div',
    { class: 'enh-drawer enh-ai', attrs: { role: 'document' } },
    h(
      'header',
      { class: 'enh-drawer__head' },
      h(
        'div',
        { class: 'enh-ai__id' },
        h('span', { class: 'enh-ai__avatar', attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'enh-ai__face' }, h('i'), h('i'))),
        h('div', { class: 'enh-ai__idtext' }, h('h2', { id: titleId, class: 'enh-drawer__title', text: 'Desk AI' }), statusEl),
      ),
      h('div', { class: 'enh-drawer__tools' }, newBtn, closeBtn),
    ),
    log,
    h('div', { class: 'enh-ai__starters', attrs: { 'aria-label': 'Suggested questions' } }),
    h(
      'div',
      { class: 'enh-ai__foot' },
      form,
      h(
        'p',
        { class: 'enh-ai__hint' },
        h('span', { class: 'enh-ai__hint-desktop', text: 'Enter to send · Shift+Enter for a new line' }),
        h('span', { class: 'enh-ai__hint-mobile', text: 'Tap send when you’re ready' }),
        h('span', { class: 'enh-ai__hint-note', text: ' · Only what’s on this desk' }),
      ),
    ),
  );

  const refs = { drawer, log, logId, titleId, textarea, form, sendBtn, micBtn, modeEl, starters: $('.enh-ai__starters', drawer) };

  // --- Composer behavior ---------------------------------------------------
  const autoresize = () => {
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(132, textarea.scrollHeight)}px`;
  };
  const updateSendState = () => {
    sendBtn.disabled = STATE.pending || !textarea.value.trim();
    micBtn.disabled = STATE.pending;
  };
  textarea.addEventListener('input', () => {
    STATE.draft = textarea.value;
    autoresize();
    updateSendState();
  });
  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      submit();
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submit();
  });
  micBtn.addEventListener('click', toggleVoice);
  refs.autoresize = autoresize;
  refs.updateSendState = updateSendState;
  refs.updateVoiceButton = () => {
    micBtn.classList.toggle('is-listening', STATE.listening);
    micBtn.setAttribute('aria-pressed', String(STATE.listening));
    micBtn.setAttribute('aria-label', STATE.listening ? 'Stop listening' : 'Ask by voice');
    micBtn.innerHTML = icon(STATE.listening ? 'stop' : 'mic', 18);
  };

  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    micBtn.hidden = true;
  }

  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeLayer()) return; // core handles layer Escape
    if (e.key === 'k' && (e.metaKey || e.ctrlKey)) return;
  });

  return refs;
}

function submit() {
  const refs = STATE.refs;
  if (!refs) return;
  const text = refs.textarea.value.trim();
  if (!text || STATE.pending) return;
  refs.textarea.value = '';
  STATE.draft = '';
  refs.autoresize?.();
  sendQuestion(text, refs);
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

function renderLog({ animateLast = false } = {}) {
  const refs = STATE.refs;
  if (!refs) return;
  const { log } = refs;
  log.replaceChildren();

  if (!STATE.messages.length) {
    log.append(buildEmptyState());
  } else {
    const lastId = STATE.messages[STATE.messages.length - 1]?.id;
    for (const msg of STATE.messages) {
      const node = buildMessage(msg, { isLast: msg.id === lastId, animate: animateLast && msg.id === lastId, index: STATE.messages.indexOf(msg) });
      log.append(node);
    }
  }

  if (STATE.pending) {
    log.append(
      h(
        'div',
        { class: 'enh-ai__msg enh-ai__msg--assistant enh-ai__msg--typing', attrs: { 'aria-label': 'Desk AI is thinking' } },
        buildMiniAvatar(),
        h('div', { class: 'enh-ai__bubble' }, h('span', { class: 'enh-typing', attrs: { 'aria-hidden': 'true' } }, h('i'), h('i'), h('i')), h('span', { class: 'enh-sr-only', text: 'Thinking…' })),
      ),
    );
  }
  log.scrollTop = log.scrollHeight;
}

function buildEmptyState() {
  const feature = (iconName, title, text) =>
    h('li', { class: 'enh-ai__feature' }, h('span', { class: 'enh-ai__feature-icon', html: icon(iconName, 16) }), h('div', {}, h('b', { text: title }), h('span', { text })));

  return h(
    'div',
    { class: 'enh-ai__welcome' },
    h('span', { class: 'enh-ai__orb', attrs: { 'aria-hidden': 'true' }, html: icon('sparkle', 26) }),
    h('h3', { text: `Ask me anything about ${owner.name.split(' ').slice(-1)[0]}.` }),
    h('p', { text: 'I answer from this desk’s own content — the projects, the pinboard, the bio and the phone. If it isn’t on the desk, I won’t invent it.' }),
    h(
      'ul',
      { class: 'enh-ai__features' },
      feature('layers', 'Five shipped projects', 'the why, the build, the tricky decisions'),
      feature('briefcase', 'Experience & impact', 'roles, numbers and what he actually shipped'),
      feature('mail', 'Getting in touch', 'email, LinkedIn, CV and the message form'),
    ),
  );
}

function buildMiniAvatar() {
  return h('span', { class: 'enh-ai__mini', attrs: { 'aria-hidden': 'true' } }, h('span', { class: 'enh-ai__face' }, h('i'), h('i')));
}

function buildMessage(msg, { isLast, animate, index }) {
  const cls = ['enh-ai__msg', `enh-ai__msg--${msg.role}`];
  if (animate) cls.push('is-new');
  if (msg.error) cls.push('is-error');
  const msgId = `enh-ai-msg-${msg.id}`;

  if (msg.role === 'user') {
    return h(
      'div',
      { class: cls.join(' '), dataset: { msgId: msg.id } },
      h('div', { class: 'enh-ai__bubble', id: msgId }, h('p', { class: 'enh-ai__usertext', text: msg.content })),
    );
  }

  const actions = h('div', { class: 'enh-ai__actions' });
  const copyBtn = h('button', {
    type: 'button',
    class: 'enh-ai__act',
    attrs: { 'aria-label': 'Copy answer' },
    on: {
      click: async () => {
        const ok = await copyText(mdToPlain(msg.content));
        toast(ok ? 'Answer copied' : 'Could not copy the answer', { type: ok ? 'ok' : 'error', duration: 2000, key: 'ai-copy' });
        if (ok) {
          copyBtn.innerHTML = `${icon('check', 14)}<span>Copied</span>`;
          setTimeout(() => {
            if (copyBtn.isConnected) copyBtn.innerHTML = `${icon('copy', 14)}<span>Copy</span>`;
          }, 1600);
        }
      },
    },
  }, ...iconEls('copy', 'Copy'));

  if (msg.error) {
    actions.append(
      h('button', {
        type: 'button',
        class: 'enh-ai__act enh-ai__act--primary',
        html: `${icon('refresh', 14)}<span>Try again</span>`,
        on: { click: () => retryLast() },
      }),
    );
  } else {
    actions.append(copyBtn);
    if ('speechSynthesis' in window) {
      const speaking = STATE.speakingId === msg.id;
      actions.append(
        h('button', {
          type: 'button',
          class: 'enh-ai__act' + (speaking ? ' is-active' : ''),
          attrs: { 'aria-label': speaking ? 'Stop reading aloud' : 'Read answer aloud', 'aria-pressed': String(speaking) },
          html: `${icon(speaking ? 'stop' : 'volume', 14)}<span>${speaking ? 'Stop' : 'Listen'}</span>`,
          on: { click: () => (speaking ? stopSpeaking() : speakMessage(msg.id)) },
        }),
      );
    }
  }

  const meta = [];
  if (msg.sources?.length) {
    meta.push(
      h('p', { class: 'enh-ai__sources' }, h('span', { class: 'enh-ai__sources-label', text: 'Sources' }), ...msg.sources.map((s) => h('span', { class: 'enh-chip enh-chip--ghost', text: s }))),
    );
  }
  meta.push(actions);

  let followUps = null;
  if (isLast && !STATE.pending && msg.followUps?.length) {
    followUps = h(
      'div',
      { class: 'enh-ai__followups', attrs: { 'aria-label': 'Follow-up questions' } },
      ...msg.followUps.map((q) =>
        h('button', {
          type: 'button',
          class: 'enh-ai__followup',
          on: { click: () => sendQuestion(q) },
        }, h('span', { text: q }), h('span', { class: 'enh-ai__followup-ico', html: icon('arrow-right', 14) })),
      ),
    );
  }

  return h(
    'div',
    { class: cls.join(' '), dataset: { msgId: msg.id } },
    buildMiniAvatar(),
    h(
      'div',
      { class: 'enh-ai__col' },
      h('div', { class: 'enh-ai__bubble', id: msgId }, h('div', { class: 'enh-ai__md', html: mdToHtml(msg.content) })),
      ...(meta || []),
      followUps,
    ),
  );
}

function iconEls(name, label) {
  const wrap = document.createElement('template');
  wrap.innerHTML = `${icon(name, 14)}<span>${label}</span>`;
  return [...wrap.content.childNodes];
}

function renderStarters() {
  const refs = STATE.refs;
  if (!refs) return;
  const { starters } = refs;
  starters.replaceChildren();
  if (STATE.messages.length > 0) {
    starters.hidden = true;
    return;
  }
  starters.hidden = false;
  for (const s of STARTERS) {
    starters.append(
      h('button', {
        type: 'button',
        class: 'enh-ai__starter',
        on: { click: () => sendQuestion(s.q) },
      }, h('span', { class: 'enh-ai__starter-ico', html: icon(s.icon, 14) }), h('span', { text: s.q })),
    );
  }
}

function refreshMode() {
  const refs = STATE.refs;
  if (!refs) return;
  const last = [...STATE.messages].reverse().find((m) => m.role === 'assistant' && m.mode);
  refs.modeEl.textContent = modeLabel(last?.mode);
}

/* -------------------------------------------------------------------------- */
/* Asking                                                                     */
/* -------------------------------------------------------------------------- */

function retryLast() {
  if (STATE.pending) return;
  // Drop trailing failed assistant replies; the user's question stays in place.
  while (STATE.messages.length && STATE.messages[STATE.messages.length - 1].role === 'assistant' && STATE.messages[STATE.messages.length - 1].error) {
    STATE.messages.pop();
  }
  const last = STATE.messages[STATE.messages.length - 1];
  if (!last || last.role !== 'user') return;
  saveMessages();
  sendQuestion(last.content, STATE.refs, { skipPush: true });
}

export async function sendQuestion(text, refs = STATE.refs, { skipPush = false } = {}) {
  const question = String(text ?? '').trim().slice(0, 600);
  if (!question || STATE.pending) return;
  if (!refs) return;

  stopSpeaking();
  STATE.pending = true;
  markFeature('ai');

  if (!skipPush) {
    STATE.messages.push({ id: uid('m'), role: 'user', content: question, sources: [], followUps: [], ts: Date.now() });
  }
  // History is everything before the current question.
  const turns = STATE.messages.filter((m) => m.role === 'user' || (m.role === 'assistant' && !m.error));
  const priorTurns = turns.length && turns[turns.length - 1].role === 'user' && turns[turns.length - 1].content === question ? turns.slice(0, -1) : turns;
  const history = priorTurns.slice(-10).map((m) => ({ role: m.role, content: m.content }));
  const said = STATE.messages.filter((m) => m.role === 'assistant' && !m.error).map((m) => m.content).slice(-20);

  renderLog({ animateLast: true });
  renderStarters();
  refs.updateSendState?.();
  refs.textarea.focus();

  STATE.controller?.abort();
  const controller = new AbortController();
  STATE.controller = controller;
  const timeout = setTimeout(() => controller.abort('timeout'), 30_000);

  try {
    const res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ question, history, said }),
      signal: controller.signal,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok || !data || typeof data.answer !== 'string') {
      const msg =
        data?.error ||
        (res.status === 429
          ? 'Too many questions in a row — give the desk a moment and try again.'
          : 'The AI guide couldn’t answer that just now.');
      throw Object.assign(new Error(msg), { friendly: true });
    }
    STATE.messages.push({
      id: uid('m'),
      role: 'assistant',
      content: data.answer,
      sources: Array.isArray(data.sources) ? data.sources : [],
      followUps: Array.isArray(data.followUps) ? data.followUps : [],
      intent: data.intent || '',
      mode: data.mode || 'local',
      ts: Date.now(),
    });
  } catch (err) {
    const aborted = err?.name === 'AbortError' || controller.signal.aborted;
    if (!aborted || controller.signal.reason === 'timeout') {
      const friendly = controller.signal.reason === 'timeout'
        ? 'That took too long, so I stopped waiting. Try asking again.'
        : err?.friendly
          ? err.message
          : 'I couldn’t reach the desk’s AI just now. Check your connection and try again — or email Asfandyar directly at asfandyar.creator@gmail.com.';
      STATE.messages.push({
        id: uid('m'),
        role: 'assistant',
        content: friendly,
        sources: [],
        followUps: [],
        mode: '',
        error: true,
        ts: Date.now(),
      });
    }
  } finally {
    clearTimeout(timeout);
    STATE.pending = false;
    if (STATE.controller === controller) STATE.controller = null;
    STATE.messages = STATE.messages.slice(-MAX_HISTORY);
    saveMessages();
    if (STATE.refs === refs && activeLayer()) {
      renderLog({ animateLast: true });
      renderStarters();
      refreshMode();
      refs.updateSendState?.();
      refs.textarea.focus();
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Voice: speech-to-text + read aloud                                         */
/* -------------------------------------------------------------------------- */

function toggleVoice() {
  const refs = STATE.refs;
  if (!refs) return;
  if (STATE.listening) {
    STATE.recognition?.stop();
    return;
  }
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Ctor) {
    toast('Voice input isn’t supported in this browser.', { type: 'info' });
    return;
  }
  try {
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let base = refs.textarea.value.trim();
    rec.onstart = () => {
      STATE.listening = true;
      refs.updateVoiceButton?.();
      refs.textarea.placeholder = 'Listening… speak now';
    };
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) transcript += event.results[i][0].transcript;
      refs.textarea.value = `${base ? base + ' ' : ''}${transcript}`.trimStart();
      STATE.draft = refs.textarea.value;
      refs.autoresize?.();
      refs.updateSendState?.();
    };
    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        toast('Microphone access was blocked. Allow it in your browser to ask by voice.', { type: 'warn', duration: 4200 });
      } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
        toast('Voice input didn’t work that time. Try again.', { type: 'warn' });
      }
    };
    rec.onend = () => {
      STATE.listening = false;
      STATE.recognition = null;
      if (STATE.refs) {
        STATE.refs.updateVoiceButton?.();
        STATE.refs.textarea.placeholder = 'Ask about Asfandyar’s work…';
        STATE.refs.textarea.focus();
      }
    };
    STATE.recognition = rec;
    rec.start();
  } catch {
    toast('Voice input isn’t available right now.', { type: 'warn' });
  }
}

function pickVoice() {
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    return (
      voices.find((v) => /en[-_]GB/i.test(v.lang) && /Google|Natural|Premium|Enhanced/i.test(v.name)) ||
      voices.find((v) => /en[-_](US|GB|AU)/i.test(v.lang) && /Google|Natural|Samantha|Daniel|Serena/i.test(v.name)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      voices[0]
    );
  } catch {
    return null;
  }
}

function stopSpeaking() {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
  if (STATE.speakingId) {
    STATE.speakingId = null;
    if (STATE.refs) renderLog();
  }
}

function speakMessage(id) {
  const msg = STATE.messages.find((m) => m.id === id);
  if (!msg || !('speechSynthesis' in window)) {
    toast('Read-aloud isn’t supported in this browser.', { type: 'info' });
    return;
  }
  stopSpeaking();
  const text = mdToPlain(msg.content).replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
  if (!text) return;
  try {
    const utter = new SpeechSynthesisUtterance(text.slice(0, 2400));
    const voice = pickVoice();
    if (voice) utter.voice = voice;
    utter.lang = voice?.lang || 'en-US';
    utter.rate = 1.02;
    utter.pitch = 1;
    utter.onend = () => {
      if (STATE.speakingId === id) {
        STATE.speakingId = null;
        if (STATE.refs && activeLayer()) renderLog();
      }
    };
    utter.onerror = () => {
      if (STATE.speakingId === id) {
        STATE.speakingId = null;
        if (STATE.refs && activeLayer()) renderLog();
      }
    };
    STATE.speakingId = id;
    renderLog();
    window.speechSynthesis.speak(utter);
  } catch {
    STATE.speakingId = null;
    toast('Read-aloud didn’t start.', { type: 'warn' });
  }
}

/* -------------------------------------------------------------------------- */
/* Open / close                                                               */
/* -------------------------------------------------------------------------- */

function teardown() {
  STATE.controller?.abort();
  STATE.controller = null;
  STATE.pending = false;
  stopSpeaking();
  if (STATE.recognition) {
    try {
      STATE.recognition.onend = null;
      STATE.recognition.abort();
    } catch {}
    STATE.recognition = null;
  }
  STATE.listening = false;
  STATE.refs = null;
  saveMessages();
}

export function openAssistant(prompt = null, { prefill = null } = {}) {
  const existing = activeLayer();
  if (existing) {
    const refs = STATE.refs;
    if (prompt) sendQuestion(prompt, refs);
    else {
      if (typeof prefill === 'string' && refs) {
        refs.textarea.value = prefill;
        STATE.draft = prefill;
        refs.autoresize?.();
        refs.updateSendState?.();
      }
      refs?.textarea.focus();
    }
    markFeature('ai');
    return true;
  }

  markFeature('ai');
  const refs = buildDrawer();
  STATE.refs = refs;
  STATE.pending = false;
  refs.modeEl.textContent = modeLabel([...STATE.messages].reverse().find((m) => m.role === 'assistant' && m.mode)?.mode);
  refs.autoresize();
  refs.updateSendState();
  refs.updateVoiceButton();

  const layer = openLayer({
    id: LAYER_ID,
    node: refs.drawer,
    className: 'enh-layer--drawer enh-layer--ai',
    layerType: 'drawer',
    dismissBackdrop: true,
    ariaLabel: 'Desk AI assistant',
    labelledBy: refs.titleId,
    onClose: teardown,
  });

  renderLog();
  renderStarters();
  requestAnimationFrame(() => {
    if (!activeLayer()) return;
    refs.textarea.focus({ preventScroll: true });
    if (prompt) sendQuestion(prompt, refs);
    else if (typeof prefill === 'string' && !refs.textarea.value) {
      refs.textarea.value = prefill;
      STATE.draft = prefill;
      refs.autoresize();
      refs.updateSendState();
    }
  });
  return layer;
}

export function closeAssistant() {
  closeLayerById(LAYER_ID, 'api');
}

/** Wipe the conversation (used by Settings → reset local data). */
export function resetAssistantState() {
  STATE.controller?.abort();
  STATE.pending = false;
  STATE.draft = '';
  STATE.messages = [];
  store.remove('ai');
  if (activeLayer() && STATE.refs) {
    STATE.refs.textarea.value = '';
    renderLog();
    renderStarters();
  }
}

export function toggleAssistant() {
  if (activeLayer()) closeAssistant();
  else openAssistant();
}

export function openAssistantFresh() {
  const existing = activeLayer();
  if (existing) {
    STATE.messages = [];
    STATE.draft = '';
    saveMessages();
    if (STATE.refs) {
      STATE.refs.textarea.value = '';
      renderLog();
      renderStarters();
      STATE.refs.textarea.focus();
    }
  } else {
    openAssistant();
  }
}

export const assistantCommands = [
  {
    id: 'ai-open',
    title: 'Ask Desk AI',
    subtitle: 'Questions about Asfandyar, answered from the desk',
    icon: 'sparkle',
    group: 'Tools',
    keywords: 'ai assistant chat ask question bot help',
    shortcut: 'Alt A',
    run: () => openAssistant(),
  },
  {
    id: 'ai-new',
    title: 'Start a new AI conversation',
    subtitle: 'Clear the current Desk AI thread',
    icon: 'refresh',
    group: 'Tools',
    keywords: 'ai reset clear chat new',
    run: () => openAssistantFresh(),
  },
];
