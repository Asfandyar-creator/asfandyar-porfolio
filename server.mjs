#!/usr/bin/env node
// Asfandyar's Desk — zero-dependency HTTP server entrypoint.
// Static assets with Range + gzip, plus portfolio APIs (AI guide, presence,
// cluster status, now playing, GitHub proxy, and contact inbox).

import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assistantInternals } from './lib/assistant.mjs';
import { ROOT, VERSION, readEnvConfig } from './server/config.mjs';
import { json, serveStatic } from './server/http.mjs';
import { Presence, RateLimiter } from './server/state.mjs';
import { createApiHandler, makeHomelab, makeNowPlaying } from './server/api.mjs';

export function createDeskServer(options = {}) {
  const dataDir = options.dataDir || process.env.DATA_DIR || path.join(ROOT, 'data');
  const startedAt = Date.now();
  const presence = new Presence(dataDir);
  const limiter = new RateLimiter();
  const messagesFile = path.join(dataDir, 'messages.jsonl');
  const handleApi = createApiHandler({ startedAt, presence, limiter, dataDir, messagesFile });

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
        return;
      }
      await serveStatic(req, res, url.pathname);
    } catch (err) {
      if (!res.headersSent) {
        json(res, err?.status || 500, { ok: false, error: err?.status ? err.message : 'Something went wrong on the desk.' });
      } else {
        try { res.end(); } catch {}
      }
    }
  });

  server.desk = { presence, limiter, dataDir, messagesFile, makeHomelab };
  return server;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const { port, host } = readEnvConfig();
  const server = createDeskServer();
  server.listen(port, host, () => {
    const shown = host === '0.0.0.0' ? 'localhost' : host;
    console.log(`\n  Asfandyar's Desk is open → http://${shown}:${port}`);
    console.log(`  AI guide: ${assistantInternals.llmConfigured() ? 'LLM + local fallback' : 'local grounded engine (no API key needed)'}`);
    console.log(`  Menu: ⌘K / Ctrl+K · Ask AI: Alt+A · Guided tour: Shift+T\n`);
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

let defaultHandler = null;

export default async function handler(req, res) {
  if (!defaultHandler) {
    const server = createDeskServer();
    defaultHandler = server.listeners('request')[0];
  }
  return defaultHandler(req, res);
}

export { VERSION, makeNowPlaying, makeHomelab };
