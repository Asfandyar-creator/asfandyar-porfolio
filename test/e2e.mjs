import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createDeskServer } from '../server.mjs';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  path.join(os.homedir(), '.cache/ms-playwright/chromium-1248/chrome-linux64/chrome'),
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter(Boolean);

async function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    try {
      await fs.access(p);
      return p;
    } catch {}
  }
  throw new Error(`No Chromium binary found. Checked: ${CHROME_CANDIDATES.join(', ')}`);
}

async function waitForJson(url, timeoutMs = 10_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDP {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS error: ${res.exceptionDetails.text} ${JSON.stringify(res.exceptionDetails.exception?.description || '')}`);
    }
    return res.result?.value;
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function main() {
  const chromePath = await findChrome();
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'asfandyar-e2e-data-'));
  const userDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'asfandyar-e2e-chrome-'));
  const shotsDir = process.env.E2E_SCREENSHOTS_DIR || '';
  if (shotsDir) await fs.mkdir(shotsDir, { recursive: true });

  const server = createDeskServer({ dataDir });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  let debugPort = null;
  const portPromise = new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome failed to start:\n${stderr}`)), 10_000);
    chrome.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//.exec(stderr);
      if (m) {
        clearTimeout(timer);
        resolve(Number(m[1]));
      }
    });
    chrome.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}):\n${stderr}`));
    });
  });

  try {
    debugPort = await portPromise;
    const targets = await waitForJson(`http://127.0.0.1:${debugPort}/json/list`);
    const page = targets.find((t) => t.type === 'page') || targets[0];
    assert.ok(page?.webSocketDebuggerUrl, 'Missing debugger websocket URL');

    const cdp = new CDP(page.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: baseUrl });
    await new Promise((r) => setTimeout(r, 2500));

    // Confirm boot completed and enhanced layer mounted
    const state = await cdp.eval(`({
      title: document.title,
      flat: document.documentElement.classList.contains('flat'),
      enhReady: document.documentElement.dataset.enhReady,
      hero: document.querySelector('.hero-name')?.getAttribute('aria-label'),
      hasAwwwards: Boolean(document.getElementById('awwwards')),
      projects: [...document.querySelectorAll('#projects .tile[data-p]')].map((el) => el.dataset.p),
      badges: [...document.querySelectorAll('#experience .note h3')].map((el) => el.textContent),
      brokenImages: [...document.querySelectorAll('img')]
        .filter((img) => img.getAttribute('src') && img.complete && img.naturalWidth === 0)
        .map((img) => img.getAttribute('src')),
    })`);

    assert.equal(state.title, 'Asfandyar, AI & Backend Engineer');
    assert.equal(state.enhReady, '1', 'Enhanced layer did not boot');
    assert.equal(state.hero, 'Asfandyar');
    assert.equal(state.hasAwwwards, false, 'Awwwards ribbon should be removed');
    assert.deepEqual(state.projects, ['genai-sql', 'ppe-monitor', 'ai-docs-pipeline', 'multi-agent-sim', 'production-backend']);
    assert.deepEqual(state.badges, ['Omega RCM Solutions', 'PeoplePerHour', 'GitHub Open Source']);
    assert.deepEqual(state.brokenImages, [], `Broken images found: ${state.brokenImages.join(', ')}`);

    if (shotsDir) {
      const shot = async (name) => {
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        await fs.writeFile(path.join(shotsDir, name), Buffer.from(data, 'base64'));
      };
      await shot('01-home.png');

      // Project Studio
      await cdp.eval(`window.__desk.openProject('genai-sql')`);
      await new Promise((r) => setTimeout(r, 700));
      const studioTitle = await cdp.eval(`document.querySelector('.enh-studio__h3')?.textContent`);
      assert.equal(studioTitle, 'GenAI SQL Agent');
      await shot('02-project-studio.png');
      await cdp.eval(`window.__desk.closeStudio()`);

      // Recruiter Snapshot
      await cdp.eval(`window.__desk.openSnapshot()`);
      await new Promise((r) => setTimeout(r, 600));
      const snapName = await cdp.eval(`document.querySelector('.enh-snapshot__name')?.textContent`);
      assert.equal(snapName, 'Asfandyar');
      await shot('03-snapshot.png');
      await cdp.eval(`window.__desk.closeSnapshot()`);

      // Desk AI drawer
      await cdp.eval(`window.__desk.openAssistant('Walk me through PPE Compliance Monitor')`);
      await new Promise((r) => setTimeout(r, 1200));
      const aiText = await cdp.eval(`document.querySelector('.enh-ai__log')?.innerText || ''`);
      assert.match(aiText, /YOLOv8/);
      assert.match(aiText, /DeepSORT/);
      await shot('04-ai-assistant.png');
      await cdp.eval(`window.__desk.closeAssistant()`);

      // Contact form submit end-to-end
      await cdp.eval(`window.__desk.openContact()`);
      await new Promise((r) => setTimeout(r, 500));
      await cdp.eval(`
        const set = (sel, val) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); };
        set('#enh-contact-name', 'Ada Lovelace');
        set('#enh-contact-email', 'ada@example.com');
        set('#enh-contact-company', 'Analytical Engines');
        set('#enh-contact-message', 'Hello Asfandyar, automated E2E verification message for your portfolio desk.');
        document.querySelector('.enh-contact__form').requestSubmit();
      `);
      await new Promise((r) => setTimeout(r, 900));
      const successTitle = await cdp.eval(`document.querySelector('.enh-contact__successtitle')?.textContent || ''`);
      assert.match(successTitle, /Thanks, Ada/);
      await shot('05-contact-success.png');
      await cdp.eval(`window.__desk.closeContact()`);
    } else {
      await cdp.eval(`window.__desk.openProject('genai-sql')`);
      await new Promise((r) => setTimeout(r, 500));
      assert.equal(await cdp.eval(`document.querySelector('.enh-studio__h3')?.textContent`), 'GenAI SQL Agent');
      await cdp.eval(`window.__desk.closeStudio()`);

      await cdp.eval(`window.__desk.openAssistant('Tell me about Omega RCM Solutions')`);
      await new Promise((r) => setTimeout(r, 900));
      assert.match(await cdp.eval(`document.querySelector('.enh-ai__log')?.innerText || ''`), /Omega RCM Solutions/);
      await cdp.eval(`window.__desk.closeAssistant()`);
    }

    const consoleErrors = cdp.events
      .filter((e) => e.method === 'Runtime.exceptionThrown')
      .map((e) => e.params?.exceptionDetails?.text || 'exception');
    assert.deepEqual(consoleErrors, [], `Runtime exceptions: ${consoleErrors.join('; ')}`);

    console.log('E2E OK:', JSON.stringify({
      title: state.title,
      flat: state.flat,
      projects: state.projects.length,
      badges: state.badges.length,
      screenshots: shotsDir || 'skipped',
    }));
    cdp.close();
  } finally {
    if (chrome.exitCode === null) {
      const exited = new Promise((resolve) => chrome.once('exit', resolve));
      chrome.kill('SIGTERM');
      await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, 3000))]);
    }
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    await fs.rm(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}

main().catch((err) => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
