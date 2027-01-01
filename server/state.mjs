import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

export class Presence {
  constructor(dataDir) {
    this.file = path.join(dataDir, 'state.json');
    this.visitors = new Map();
    this.seen = new Set();
    this.baseline = 1284;
    this.saveTimer = null;
    this.load();
    this.sweeper = setInterval(() => this.sweep(), 20_000);
    this.sweeper.unref?.();
  }
  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      if (Array.isArray(raw.seen)) this.seen = new Set(raw.seen.filter((x) => typeof x === 'string').slice(-20000));
      if (Number.isFinite(raw.baseline)) this.baseline = raw.baseline;
    } catch {}
  }
  persist() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      try {
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        fs.writeFileSync(this.file, JSON.stringify({ baseline: this.baseline, seen: [...this.seen].slice(-20000) }));
      } catch {}
    }, 250);
    this.saveTimer.unref?.();
  }
  hash(id) {
    return crypto.createHash('sha256').update(`desk:${id}`).digest('hex').slice(0, 16);
  }
  sweep() {
    const cutoff = Date.now() - 75_000;
    for (const [id, last] of this.visitors) if (last < cutoff) this.visitors.delete(id);
  }
  visit(id, leave = false) {
    if (leave) {
      this.visitors.delete(id);
      return null;
    }
    this.visitors.set(id, Date.now());
    const h = this.hash(id);
    if (!this.seen.has(h)) {
      this.seen.add(h);
      this.persist();
    }
    this.sweep();
    return this.stats();
  }
  stats() {
    this.sweep();
    return { state: 'ok', live: Math.max(1, this.visitors.size), total: this.baseline + this.seen.size };
  }
}

export class RateLimiter {
  constructor() {
    this.hits = new Map();
    this.timer = setInterval(() => {
      const now = Date.now();
      for (const [key, arr] of this.hits) {
        const keep = arr.filter((t) => now - t < 15 * 60_000);
        if (keep.length) this.hits.set(key, keep);
        else this.hits.delete(key);
      }
    }, 60_000);
    this.timer.unref?.();
  }
  check(bucket, ip, limit, windowMs) {
    const now = Date.now();
    const key = `${bucket}:${ip}`;
    const arr = (this.hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= limit) {
      this.hits.set(key, arr);
      return { ok: false, retryAfter: Math.ceil((windowMs - (now - arr[0])) / 1000) };
    }
    arr.push(now);
    this.hits.set(key, arr);
    return { ok: true };
  }
}

export async function appendMessage(dataDir, messagesFile, entry) {
  try {
    await fsp.mkdir(dataDir, { recursive: true });
    await fsp.appendFile(messagesFile, JSON.stringify(entry) + '\n', 'utf8');
    return 'inbox';
  } catch {
    return 'memory';
  }
}
