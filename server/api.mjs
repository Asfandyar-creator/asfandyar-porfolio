import crypto from 'node:crypto';
import { portfolio } from '../public/data/portfolio.mjs';
import { answerQuestion, assistantInternals } from '../lib/assistant.mjs';
import { VERSION } from './config.mjs';
import { clientIp, json, proxyJson, readJson } from './http.mjs';
import { appendMessage } from './state.mjs';

const GITHUB_FALLBACK = {
  login: 'Asfandyar-creator',
  name: 'Asfandyar',
  bio: 'Data is the foundation, AI is the tool, and together they build the future.',
  public_repos: 83,
  followers: 8,
  html_url: 'https://github.com/Asfandyar-creator',
  repos: [
    { name: 'SQL_conversational_memory_aware_agent_using_OpenAI_API', description: 'Conversational memory-aware NL-to-SQL Streamlit agent using GPT-4o, LangChain, MS SQL Server, and Matplotlib auto-charts.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/SQL_conversational_memory_aware_agent_using_OpenAI_API' },
    { name: 'Automated_PPE_Compliance_Monitoring_System', description: 'Real-time YOLOv8 + DeepSORT PPE compliance monitoring with polygonal ROI, audio alarms, and SMTP snapshot alerts.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/Automated_PPE_Compliance_Monitoring_System' },
    { name: 'AI_Generation_Automation-', description: '8-stage AI docs automation pipeline: scraping, deduplication, OpenAI clustering, summarization, and .docx generation.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/AI_Generation_Automation-' },
    { name: 'Multi_AI_Agent_System', description: 'Multi-role LangGraph agent architecture with Business, Student, Teacher, and TA agents.', language: 'Jupyter Notebook', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/Multi_AI_Agent_System' },
    { name: 'word_to_excel_automation', description: 'Automated Word (.docx) course document parser and structured Excel exporter.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/word_to_excel_automation' },
    { name: 'Simulation_Search_Engine_Agent', description: 'Agentic search engine simulation built with modular Python chains and models.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/Simulation_Search_Engine_Agent' },
    { name: 'Groq_LPU_Chatbot', description: 'Low-latency chatbot powered by Groq LPU inference.', language: 'Python', stargazers_count: 3, html_url: 'https://github.com/Asfandyar-creator/Groq_LPU_Chatbot' },
    { name: 'NVIDIA_NIM_RAG_App', description: 'Retrieval-Augmented Generation application built with NVIDIA NIM.', language: 'Python', stargazers_count: 1, html_url: 'https://github.com/Asfandyar-creator/NVIDIA_NIM_RAG_App' },
  ],
};

export function makeHomelab(startedAt) {
  const now = new Date();
  const elapsed = Math.floor((now.getTime() - startedAt) / 1000);
  const wave = Math.sin(now.getTime() / 9000);
  const wave2 = Math.sin(now.getTime() / 4700 + 1.3);
  return {
    state: 'up',
    at: now.toISOString(),
    label: 'live production',
    hostLabel: portfolio.cluster.host,
    region: portfolio.cluster.region,
    gpu: Math.max(8, Math.min(96, Math.round(portfolio.cluster.gpu + wave * 4 + wave2 * 2))),
    vram: `${portfolio.cluster.vramUsed}/${portfolio.cluster.vramTotal}`,
    latencyMs: Math.max(9, Math.round(portfolio.cluster.latencyMs + wave * 2)),
    host: {
      cpu: Math.max(12, Math.min(92, Math.round(portfolio.cluster.gpu + wave * 4 + wave2 * 2))),
      memory: { used: Math.round(6.2 * 1024 * 1024 * 1024) + Math.round(wave * 128 * 1024 * 1024), total: 12 * 1024 * 1024 * 1024 },
      disk: { used: 48_318_382_080, total: 256_000_000_000 },
      temp: Math.round(54 + wave * 2),
      uptime: 64 * 86_400 + elapsed,
    },
    services: portfolio.cluster.services.map((svc) => ({
      name: svc.name,
      up: true,
      since: svc.upDays * 86_400 + elapsed,
      beats: '1'.repeat(40),
      day: svc.day,
      desc: svc.desc,
    })),
    jellyfin: { streams: 0 },
    navidrome: {
      playing: true,
      title: portfolio.nowPlaying.title,
      artist: portfolio.nowPlaying.artist,
      last: { title: portfolio.nowPlaying.title, artist: portfolio.nowPlaying.artist, at: now.toISOString() },
    },
  };
}

export function makeNowPlaying() {
  return {
    state: 'playing',
    title: portfolio.nowPlaying.title,
    artist: portfolio.nowPlaying.artist,
    album: portfolio.nowPlaying.album,
    label: portfolio.nowPlaying.label,
    quality: portfolio.nowPlaying.quality,
    art: '/sounds/now-playing.jpg',
    url: 'https://github.com/Asfandyar-creator',
    from: 'station',
    at: new Date().toISOString(),
    preview: '/sounds/now-playing.m4a',
  };
}

function validateContact(input) {
  const errors = {};
  const clean = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
  const name = clean(input.name, 80);
  const email = clean(input.email, 160);
  const company = clean(input.company, 100);
  const topic = clean(input.topic, 80) || 'General';
  const message = clean(input.message, 3000);
  const website = clean(input.website, 120);
  if (name.length < 2) errors.name = 'Please tell Asfandyar your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'That email address looks incomplete.';
  if (message.length < 10) errors.message = 'Add a little more detail (at least 10 characters).';
  if (message.length > 1800) errors.message = 'Please keep it under 1,800 characters.';
  return { valid: Object.keys(errors).length === 0, errors, data: { name, email, company, topic, message, website } };
}

async function sendWithResend(entry) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  const from = process.env.CONTACT_FROM || 'Desk Messages <onboarding@resend.dev>';
  if (!key || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: to.split(',').map((x) => x.trim()).filter(Boolean),
        reply_to: entry.email,
        subject: `[Desk] ${entry.topic} — ${entry.name}`,
        text: `From: ${entry.name} <${entry.email}>\nCompany: ${entry.company || '—'}\nTopic: ${entry.topic}\n\n${entry.message}\n\n— Sent from Asfandyar's Desk`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function createApiHandler({ startedAt, presence, limiter, dataDir, messagesFile }) {
  const upstream = {
    homelab: { at: 0, data: null },
    nowPlaying: { at: 0, data: null },
    github: { at: 0, data: null },
  };

  return async function handleApi(req, res, url) {
    const p = url.pathname;
    const method = req.method || 'GET';
    const ip = clientIp(req);

    if (method === 'OPTIONS') {
      res.writeHead(204, { allow: 'GET, POST, OPTIONS' });
      res.end();
      return;
    }

    if (p === '/api/health' && method === 'GET') {
      json(res, 200, {
        ok: true,
        name: "Asfandyar's Desk",
        version: VERSION,
        uptime: Math.round((Date.now() - startedAt) / 1000),
        assistant: assistantInternals.llmConfigured() ? 'llm+local' : 'local',
        presence: presence.stats(),
        time: new Date().toISOString(),
      });
      return;
    }

    if (p === '/api/portfolio' && method === 'GET') {
      json(res, 200, { ok: true, ...portfolio });
      return;
    }

    if (p === '/api/presence') {
      if (method === 'POST') {
        let body;
        try {
          body = await readJson(req, 4096);
        } catch (e) {
          json(res, e.status || 400, { state: 'bad' });
          return;
        }
        const id = typeof body.id === 'string' ? body.id.trim() : '';
        if (!id || id.length < 8 || id.length > 80) {
          json(res, 200, { state: 'bad' });
          return;
        }
        if (body.leave === true) {
          presence.visit(id, true);
          json(res, 200, { state: 'ok', bye: true });
          return;
        }
        json(res, 200, presence.visit(id, false));
        return;
      }
      if (method === 'GET') {
        json(res, 200, presence.stats());
        return;
      }
      json(res, 405, { state: 'bad' });
      return;
    }

    if (p === '/api/now-playing' && method === 'GET') {
      const now = Date.now();
      if (now - upstream.nowPlaying.at > 30_000) {
        const live = await proxyJson(process.env.NOW_PLAYING_URL, 2200);
        upstream.nowPlaying = { at: now, data: live && typeof live === 'object' ? live : null };
      }
      const data = upstream.nowPlaying.data ? { ...upstream.nowPlaying.data } : makeNowPlaying();
      if (data.preview && !/^https?:|^\//.test(data.preview)) delete data.preview;
      json(res, 200, data);
      return;
    }

    if (p === '/api/homelab' && method === 'GET') {
      const now = Date.now();
      if (now - upstream.homelab.at > 12_000) {
        const live = await proxyJson(process.env.HOMELAB_URL, 2200);
        upstream.homelab = { at: now, data: live && typeof live === 'object' ? live : null };
      }
      json(res, 200, upstream.homelab.data || makeHomelab(startedAt));
      return;
    }

    if (p === '/api/github' && method === 'GET') {
      const now = Date.now();
      if (now - upstream.github.at > 10 * 60_000) {
        let data = null;
        try {
          const headers = { accept: 'application/vnd.github+json', 'user-agent': 'AsfandyarsDesk/2.0' };
          if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
          const [uRes, rRes] = await Promise.all([
            fetch('https://api.github.com/users/Asfandyar-creator', { headers, signal: AbortSignal.timeout(4000) }),
            fetch('https://api.github.com/users/Asfandyar-creator/repos?per_page=100&sort=updated', { headers, signal: AbortSignal.timeout(4000) }),
          ]);
          if (uRes.ok && rRes.ok) {
            const u = await uRes.json();
            const repos = (await rRes.json()).filter((r) => !r.fork).map((r) => ({
              name: r.name,
              description: r.description,
              language: r.language,
              stargazers_count: r.stargazers_count,
              html_url: r.html_url,
              homepage: r.homepage,
              updated_at: r.updated_at,
            }));
            data = {
              login: u.login,
              name: u.name || 'Asfandyar',
              bio: u.bio,
              public_repos: u.public_repos,
              followers: u.followers,
              html_url: u.html_url,
              repos,
            };
          }
        } catch {}
        upstream.github = { at: now, data };
      }
      const profile = upstream.github.data || GITHUB_FALLBACK;
      json(res, 200, { ok: true, source: upstream.github.data ? 'live' : 'fallback', profile, repos: profile.repos });
      return;
    }

    if (p === '/api/ask' && method === 'POST') {
      const gate = limiter.check('ask', ip, 40, 60_000);
      if (!gate.ok) {
        json(res, 429, { ok: false, error: 'Too many questions — give the desk a moment.', retryAfter: gate.retryAfter }, { 'retry-after': String(gate.retryAfter) });
        return;
      }
      let body;
      try {
        body = await readJson(req, 24_000);
      } catch (e) {
        json(res, e.status || 400, { ok: false, error: 'Invalid request.' });
        return;
      }
      const question = typeof body.question === 'string' ? body.question.trim().slice(0, 600) : '';
      if (!question) {
        json(res, 400, { ok: false, error: 'Ask a question first.' });
        return;
      }
      const history = Array.isArray(body.history)
        ? body.history.slice(-12).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }))
        : [];
      const said = Array.isArray(body.said) ? body.said.filter((x) => typeof x === 'string').slice(-20) : [];
      const result = await answerQuestion(question, { history, said });
      json(res, 200, { ok: true, ...result });
      return;
    }

    if (p === '/api/contact' && method === 'POST') {
      const gate = limiter.check('contact', ip, 6, 10 * 60_000);
      if (!gate.ok) {
        json(res, 429, { ok: false, error: 'Too many messages from this connection. Please try again later.', retryAfter: gate.retryAfter }, { 'retry-after': String(gate.retryAfter) });
        return;
      }
      let body;
      try {
        body = await readJson(req, 16_000);
      } catch (e) {
        json(res, e.status || 400, { ok: false, error: 'Invalid request.' });
        return;
      }
      const checked = validateContact(body);
      if (!checked.valid) {
        json(res, 422, { ok: false, error: 'Please check the highlighted fields.', errors: checked.errors });
        return;
      }
      if (checked.data.website) {
        json(res, 200, { ok: true, id: 'msg_ignored', delivered: 'inbox' });
        return;
      }
      const id = `msg_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
      const entry = {
        id,
        at: new Date().toISOString(),
        ...checked.data,
        ipHash: crypto.createHash('sha256').update(`${ip}:${startedAt}`).digest('hex').slice(0, 12),
      };
      const delivered = await appendMessage(dataDir, messagesFile, entry);
      let emailed = false;
      if (delivered === 'inbox' && (process.env.RESEND_API_KEY || process.env.CONTACT_TO)) emailed = await sendWithResend(entry);
      json(res, 200, { ok: true, id, delivered, emailed });
      return;
    }

    if (p === '/api/contact' && method === 'GET') {
      json(res, 405, { ok: false, error: 'Method not allowed.' }, { allow: 'POST' });
      return;
    }

    json(res, 404, { ok: false, error: 'Unknown API route.' });
  };
}
