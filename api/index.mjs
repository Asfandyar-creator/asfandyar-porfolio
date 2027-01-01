import path from 'node:path';
import { createApiHandler } from '../server/api.mjs';
import { Presence, RateLimiter } from '../server/state.mjs';

const startedAt = Date.now();
const dataDir = process.env.DATA_DIR || '/tmp/desk-data';
const presence = new Presence(dataDir);
const limiter = new RateLimiter();
const messagesFile = path.join(dataDir, 'messages.jsonl');
const handleApi = createApiHandler({ startedAt, presence, limiter, dataDir, messagesFile });

export default async function handler(req, res) {
  const host = req.headers.host || 'localhost';
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const url = new URL(req.url || '/api/health', `${proto}://${host}`);
  await handleApi(req, res, url);
}
