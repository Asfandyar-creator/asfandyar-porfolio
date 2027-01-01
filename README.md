# Asfandyar's Desk

Interactive 3D portfolio studio for **Asfandyar** — AI & Backend Engineer in Faisalabad, Pakistan. Zero npm dependencies, Node `>=20`, grounded local AI assistant, guided tour, command menu (`⌘K` / `Ctrl+K`), recruiter snapshot, contact inbox, and PWA support.

## Quick Start

```bash
npm start      # http://localhost:4173
npm run dev    # auto-restart on file changes
npm run verify # hygiene checks + API test suite
```

## Project Structure

```text
.
├── server.mjs               # Thin HTTP server entrypoint
├── server/
│   ├── config.mjs           # Paths, MIME map, cache headers, env loader
│   ├── http.mjs             # JSON/text helpers, gzip, Range streaming, security
│   ├── state.mjs            # Visitor presence, rate limiting, message storage
│   └── api.mjs              # /api/* routes (health, portfolio, ask, contact, etc.)
├── lib/
│   └── assistant.mjs        # Grounded local + optional LLM portfolio AI engine
├── scripts/
│   └── check.mjs            # Zero-dep syntax, stale-asset, owner & SW validator
├── docs/
│   └── cv-source.md         # Source CV markdown used to populate portfolio data
├── test/
│   ├── api.test.mjs         # Unit & HTTP integration tests
│   └── e2e.mjs              # Headless Chromium E2E test
└── public/
    ├── index.html           # App shell + flat accessibility fallback
    ├── enhance.css          # Enhancement UI + consolidated Studio theme overrides
    ├── enhance.js           # Feature bootstrapper
    ├── enhance/             # 12 modular ES UI modules (tour, palette, contact, etc.)
    ├── data/portfolio.mjs   # Single source of truth for Asfandyar's content
    ├── demos/               # 5 lightweight SVG project posters
    ├── models/              # Active 3D GLB assets
    ├── bake/                # Baked studio room geometry & lightmaps
    ├── fonts/               # Space Grotesk, Space Mono, Doto
    ├── icons/               # PWA icons + og-600.jpg social preview
    ├── sounds/              # Ambient track preview + purr SFX
    ├── sw.js                # Service worker (desk-v5.0.0)
    └── _astro/              # Compiled Astro + Three.js 3D scene & basis transcoder
```

## Common Developer Tasks

### Update Bio, Projects, Experience, or Contact Info
Edit [public/data/portfolio.mjs](public/data/portfolio.mjs) — it drives the server APIs (`/api/portfolio`, `/api/homelab`, `/api/now-playing`), the AI assistant ([lib/assistant.mjs](lib/assistant.mjs)), the command menu, project explorer, and recruiter snapshot.

### Add Project Demo Videos Later (`public/demos/`)
The video player in [public/enhance/projects.js](public/enhance/projects.js) already supports `.webm` and `.mp4` videos with Range streaming and automatic poster fallback:
1. Drop your video file(s) into `public/demos/` (e.g. `genai-sql.webm` and/or `genai-sql.mp4`).
2. Set `video` and/or `videoMp4` on that project in [public/data/portfolio.mjs](public/data/portfolio.mjs):
   ```json
   "poster": "/demos/genai-sql-poster.svg",
   "video": "/demos/genai-sql.webm",
   "videoMp4": "/demos/genai-sql.mp4"
   ```
3. Run `npm run check` to confirm the file paths resolve.

### Add or Edit Experience Cards on the 3D Board
The 3D pegboard reads directly from `#experience .notes` in `public/index.html` and automatically scales its width for any number of cards. Each card's header color comes from `data-color` (default `#2ee6c5`):
1. Add/edit an entry in `portfolio.experience` inside [public/data/portfolio.mjs](public/data/portfolio.mjs) with `company`, `role`, `when`, `current`, `color`, `focus`, `domains`, and `highlights`.
2. Run `npm run sync` — this updates `public/index.html` automatically.
3. Run `npm run verify` to confirm everything is synced and passes checks.

### Studio Scene Map (`public/_astro/desk-room.bzu-rwmJ.js`)
The 3D studio scene is a pre-compiled Vite/Astro + Three.js bundle. Its custom procedural additions expose clear hooks inside the bundle:
- `__buildGamerDesk` — wall-attached L-desk, walnut acoustic slat wall, LED strips, PC tower, laptop, Vivo phone, portrait `sql_agent.py` monitor
- `__buildGamerSofaSet` — sofa centered under left bookshelf, woven rug, side table
- `__buildStudio` — right-wall music console, framed architectural art prints, brass picture light, vinyl crate
- `__visorPod` — curved obsidian AI visor on brushed-titanium pedestal
- `__spinFans` — animated PC tower cooling fan loop

> Keep `_astro/` filenames intact; `index.html` and internal Vite dynamic imports (`LightProbeGenerator`, `GLTFExporter`, `basis_transcoder.*`) depend on those exact hashed filenames.

### Scripts
| Command | Purpose |
| --- | --- |
| `npm start` | Start production server on `PORT` (default `4173`) |
| `npm run dev` | Start server with `node --watch` |
| `npm run check` | Syntax check all source JS/MJS, verify no stale legacy assets or tokens, validate `sw.js` precache list |
| `npm run test:api` | Run `node --test test/api.test.mjs` |
| `npm run test:e2e` | Run headless Chromium E2E test (`test/e2e.mjs`) |
| `npm run verify` | Run `npm run check && npm test` |

## Environment Variables
All variables are optional — see [.env.example](.env.example).

## Deployment
Runs on any Node `>=20` host with `node server.mjs`. Runtime files (`data/state.json`, `data/messages.jsonl`) are created automatically and excluded from Git. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for PaaS, Docker, and VPS (systemd + Caddy HTTPS) setup instructions.
