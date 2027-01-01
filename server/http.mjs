import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { CACHE_RULES, COMPRESSIBLE, MIME, PUBLIC_DIR } from './config.mjs';

const gzipCache = new Map();

export function json(res, status, data, extra = {}) {
  const body = Buffer.from(JSON.stringify(data));
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  });
  res.end(body);
}

export function text(res, status, body, type = 'text/plain; charset=utf-8') {
  const buf = Buffer.from(body);
  res.writeHead(status, { 'content-type': type, 'content-length': buf.length, 'cache-control': 'no-store' });
  res.end(buf);
}

export function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'local';
}

export function readBody(req, maxBytes = 32768) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export async function readJson(req, maxBytes = 32768) {
  const buf = await readBody(req, maxBytes);
  if (!buf.length) return {};
  try {
    const value = JSON.parse(buf.toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not object');
    return value;
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { status: 400 });
  }
}

export async function proxyJson(url, timeout = 2500) {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { accept: 'application/json' } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function resolveSafe(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const rel = decoded.replace(/^\/+/, '');
  const full = path.resolve(PUBLIC_DIR, rel);
  if (full !== PUBLIC_DIR && !full.startsWith(PUBLIC_DIR + path.sep)) return null;
  return full;
}

function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m) return { invalid: true };
  let start;
  let end;
  if (m[1] === '' && m[2] === '') return { invalid: true };
  if (m[1] === '') {
    const suffix = Number(m[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) return { invalid: true };
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Number(m[2]);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return { invalid: true };
  return { start, end: Math.min(end, size - 1) };
}

async function send404(req, res) {
  try {
    const body = await fsp.readFile(path.join(PUBLIC_DIR, '404.html'));
    res.writeHead(404, {
      'content-type': 'text/html; charset=utf-8',
      'content-length': body.length,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    text(res, 404, 'Not found');
  }
}

export async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' });
    res.end();
    return;
  }
  let full = resolveSafe(pathname);
  if (!full) {
    text(res, 400, 'Bad request');
    return;
  }
  if (pathname === '/') full = path.join(PUBLIC_DIR, 'index.html');
  let stat;
  try {
    stat = await fsp.stat(full);
  } catch {
    await send404(req, res);
    return;
  }
  if (stat.isDirectory()) {
    full = path.join(full, 'index.html');
    try {
      stat = await fsp.stat(full);
    } catch {
      await send404(req, res);
      return;
    }
  }
  const ext = path.extname(full).toLowerCase();
  const relUrl = '/' + path.relative(PUBLIC_DIR, full).split(path.sep).join('/');
  let cacheControl = 'public, max-age=3600';
  if (full.endsWith('index.html') || full.endsWith('404.html') || full.endsWith('sw.js') || full.endsWith('offline.html')) {
    cacheControl = 'no-cache';
  } else {
    for (const [re, cc] of CACHE_RULES) {
      if (re.test(relUrl)) {
        cacheControl = cc;
        break;
      }
    }
  }
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
  const baseHeaders = {
    'content-type': MIME[ext] || 'application/octet-stream',
    'cache-control': cacheControl,
    etag,
    'last-modified': stat.mtime.toUTCString(),
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
  };
  if (relUrl === '/sw.js') baseHeaders['service-worker-allowed'] = '/';

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, baseHeaders);
    res.end();
    return;
  }

  const range = parseRange(req.headers.range, stat.size);
  if (range?.invalid) {
    res.writeHead(416, { ...baseHeaders, 'content-range': `bytes */${stat.size}` });
    res.end();
    return;
  }

  if (req.method === 'HEAD') {
    res.writeHead(200, { ...baseHeaders, 'content-length': stat.size });
    res.end();
    return;
  }

  if (range) {
    res.writeHead(206, {
      ...baseHeaders,
      'content-range': `bytes ${range.start}-${range.end}/${stat.size}`,
      'content-length': range.end - range.start + 1,
    });
    fs.createReadStream(full, { start: range.start, end: range.end }).pipe(res);
    return;
  }

  const acceptsGzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
  if (acceptsGzip && COMPRESSIBLE.has(ext) && stat.size > 700 && stat.size < 3_000_000) {
    const key = `${full}:${stat.size}:${stat.mtimeMs}`;
    let gz = gzipCache.get(key);
    if (!gz) {
      try {
        gz = zlib.gzipSync(await fsp.readFile(full), { level: 6 });
        if (gzipCache.size > 40) gzipCache.clear();
        gzipCache.set(key, gz);
      } catch {
        gz = null;
      }
    }
    if (gz) {
      res.writeHead(200, {
        ...baseHeaders,
        'content-encoding': 'gzip',
        vary: 'Accept-Encoding',
        'content-length': gz.length,
      });
      res.end(gz);
      return;
    }
  }

  res.writeHead(200, { ...baseHeaders, 'content-length': stat.size });
  fs.createReadStream(full).pipe(res);
}
