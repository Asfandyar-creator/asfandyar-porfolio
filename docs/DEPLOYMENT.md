# Deployment Guide — Asfandyar's Desk

This app is a **zero-dependency Node.js (`>=20`) server** ([server.mjs](../server.mjs)) that serves both static assets (with gzip + HTTP Range streaming for video/audio) and the portfolio APIs (`/api/*`).

> **Note:** Because it runs live Node.js APIs (`/api/ask`, `/api/contact`, `/api/presence`, `/api/github`), deploy it to a Node host or container rather than a static-only host.

---

## 1. Pre-Deploy Checklist

Run locally before pushing:

```bash
npm run sync     # only needed if you edited portfolio.experience
npm run verify   # runs hygiene checks + API test suite
npm run test:e2e # optional headless browser check
```

Verify the production startup command works:

```bash
PORT=4173 node server.mjs
```

---

## 2. Environment Variables

All environment variables are **optional** — the app runs cleanly with zero config using its local grounded AI engine and local fallbacks. See [.env.example](../.env.example).

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4173` | HTTP listen port (set automatically by most PaaS providers) |
| `HOST` | `0.0.0.0` | Bind interface |
| `DATA_DIR` | `./data` | Directory for `state.json` (visitor count) and `messages.jsonl` (contact inbox) |
| `GITHUB_TOKEN` | unset | Optional GitHub PAT to raise `/api/github` rate limits |
| `OPENAI_API_KEY` | unset | Enables LLM-backed answers for `/api/ask` (falls back to local engine if unset) |
| `RESEND_API_KEY` | unset | Enables email notifications for `/api/contact` via Resend |
| `CONTACT_TO` | unset | Destination email(s), comma-separated (e.g. `asfandyar.creator@gmail.com`) |
| `CONTACT_FROM` | `Desk Messages <onboarding@resend.dev>` | Verified sender address for Resend |
| `HOMELAB_URL` | unset | Optional live JSON feed for `/api/homelab` |
| `NOW_PLAYING_URL` | unset | Optional live JSON feed for `/api/now-playing` |

---

## 3. Deployment Options

### Option A: PaaS (Railway / Render / Fly.io) — Fastest

1. Push the repository to GitHub (make sure `.env` and `data/` stay ignored via [.gitignore](../.gitignore)).
2. Create a new **Node.js Web Service** pointing to the repo.
3. Configure:
   - **Build command:** *(leave empty — zero dependencies!)*
   - **Start command:** `node server.mjs`
   - **Health check path:** `/api/health`
   - **Node version:** `20` or newer
4. *(Recommended)* Mount a persistent volume at `/data` and set:
   ```env
   DATA_DIR=/data
   ```
   Without a volume, `state.json` and `messages.jsonl` reset on each redeploy (or set `RESEND_API_KEY` + `CONTACT_TO` so contact messages are also emailed).

---

### Option B: Docker / Container Host

Create a `Dockerfile` in the repo root (optional — only needed for container hosts):

```dockerfile
FROM node:22-alpine
WORKDIR /app

COPY package.json server.mjs ./
COPY server ./server
COPY lib ./lib
COPY public ./public

ENV NODE_ENV=production
ENV PORT=4173
ENV HOST=0.0.0.0
ENV DATA_DIR=/data

RUN mkdir -p /data
VOLUME ["/data"]
EXPOSE 4173

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:4173/api/health || exit 1

CMD ["node", "server.mjs"]
```

Build and run:

```bash
docker build -t asfandyars-desk .
docker run -d \
  --name asfandyars-desk \
  --restart unless-stopped \
  -p 4173:4173 \
  -v desk_data:/data \
  asfandyars-desk
```

---

### Option C: VPS (Ubuntu + systemd + Caddy HTTPS)

#### 1. Upload / clone app to `/opt/asfandyars-desk`

```bash
sudo mkdir -p /opt/asfandyars-desk /var/lib/asfandyars-desk
sudo chown -R $USER:$USER /opt/asfandyars-desk /var/lib/asfandyars-desk
```

Copy the project files into `/opt/asfandyars-desk` (no `npm install` needed).

#### 2. Create `/etc/asfandyars-desk.env`

```env
PORT=4173
HOST=127.0.0.1
DATA_DIR=/var/lib/asfandyars-desk
# RESEND_API_KEY=re_...
# CONTACT_TO=asfandyar.creator@gmail.com
```

#### 3. Create `/etc/systemd/system/asfandyars-desk.service`

```ini
[Unit]
Description=Asfandyar's Desk Portfolio Server
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/asfandyars-desk
EnvironmentFile=/etc/asfandyars-desk.env
ExecStart=/usr/bin/node server.mjs
Restart=always
RestartSec=3
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now asfandyars-desk
sudo systemctl status asfandyars-desk
```

#### 4. Reverse proxy with HTTPS (Caddy example)

```caddyfile
yourdomain.com {
    encode gzip
    reverse_proxy 127.0.0.1:4173
}
```

Reload Caddy: `sudo systemctl reload caddy`. (Caddy provisions and renews TLS certificates automatically.)

---

### Option D: Vercel (Static CDN + Serverless API)

Vercel serves `public/` directly from its edge CDN and runs Node.js API routes as **serverless functions** (it does not run a long-lived `node server.mjs` listener). You can deploy the full app with two small files:

#### 1. Add `api/index.mjs`

This reuses the existing [server/api.mjs](../server/api.mjs) handler with zero duplicated logic:

```js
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
  const url = new URL(req.url || '/api/health', `https://${req.headers.host || 'localhost'}`);
  await handleApi(req, res, url);
}
```

#### 2. Add `vercel.json`

```json
{
  "version": 2,
  "outputDirectory": "public",
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index.mjs" }
  ],
  "headers": [
    {
      "source": "/_astro/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    {
      "source": "/(fonts|models|bake|basis)/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=2592000" }]
    },
    {
      "source": "/sw.js",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache" },
        { "key": "Service-Worker-Allowed", "value": "/" }
      ]
    }
  ]
}
```

#### 3. Important Vercel Caveats
- **Ephemeral filesystem:** Vercel serverless functions do not have persistent local disk. `/tmp/desk-data` resets on cold starts, so `state.json` (visitor count) and `messages.jsonl` (saved contact messages) will not persist across instances.
  - **Recommended:** Set `RESEND_API_KEY` and `CONTACT_TO` in **Project Settings → Environment Variables** so every contact form submission is emailed directly to you.
- **Rate limiting:** The in-memory `RateLimiter` resets on cold starts; for strict abuse protection consider Vercel Firewall / Rate Limiting rules.
- **Build command:** Leave empty (zero npm dependencies).
- **Node version:** Set **Node.js Version** to `20.x` or `22.x` in Vercel Project Settings.

#### 4. Deploy

Either connect the GitHub repo in the Vercel dashboard (Framework Preset: **Other**, Output Directory: `public`), or deploy via CLI:

```bash
npx vercel --prod
```

---

## 4. Updating Production Content Safely

- **Projects, bio, skills, experience:** Edit [public/data/portfolio.mjs](../public/data/portfolio.mjs). If you changed `portfolio.experience`, run `npm run sync` to update `public/index.html`.
- **Demo videos:** Drop `.webm` / `.mp4` files into `public/demos/`, set `video` / `videoMp4` on the matching project in `public/data/portfolio.mjs`, and run `npm run check`.
- **Assets inside `public/_astro/`:** Those routes are cached with `immutable` (`max-age=31536000`) and cached by the service worker (`CACHE_FIRST`). Whenever you modify any file in `public/_astro/`, bump `VERSION` in [public/sw.js](../public/sw.js) (e.g. `desk-v5.0.2`).
- **Assets inside `public/enhance/`:** Served with `NETWORK_FIRST` by the service worker, so users receive updates on their next online page load.

---

## 5. Post-Deploy Verification

Replace `https://yourdomain.com` with your live URL:

```bash
curl -sS https://yourdomain.com/api/health
curl -sS -o /dev/null -w "%{http_code}\n" https://yourdomain.com/og.jpg
curl -sS -o /dev/null -w "%{http_code}\n" https://yourdomain.com/Asfandyar-CV.pdf
curl -sS -o /dev/null -w "%{http_code}\n" https://yourdomain.com/asfandyar-headshot.jpg
curl -sS -r 0-1023 -o /dev/null -w "%{http_code}\n" https://yourdomain.com/sounds/now-playing.m4a
```

Expected results:
- `/api/health` → JSON with `"ok": true` and `"name": "Asfandyar's Desk"`
- `/og.jpg`, `/Asfandyar-CV.pdf`, `/asfandyar-headshot.jpg` → `200`
- Range request on `/sounds/now-playing.m4a` → `206`
- Social preview check: confirm `/og.jpg` renders Asfandyar's studio branding on LinkedIn/X/Slack link unfurlers.
