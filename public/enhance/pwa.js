// Small PWA helper: service-worker registration + the install prompt handshake.
// Kept separate so Settings can show install state without importing extras.

export const install = {
  available: false,
  installed: false,
  deferred: null,
  listeners: new Set(),
};

function notify() {
  for (const fn of install.listeners) {
    try {
      fn(install);
    } catch {}
  }
}

export function onInstallChange(fn) {
  install.listeners.add(fn);
  return () => install.listeners.delete(fn);
}

export function initPwa() {
  if (typeof window === 'undefined') return;

  const standalone =
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true;
  if (standalone) install.installed = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    install.deferred = e;
    install.available = true;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    install.installed = true;
    install.available = false;
    install.deferred = null;
    notify();
  });

  const params = new URLSearchParams(location.search);
  const noSw = params.has('nosw') || location.protocol === 'file:' || !('serviceWorker' in navigator);
  // Only register where a service worker can actually control the page.
  if (!noSw && /^https?:$/.test(location.protocol) && window.isSecureContext !== false) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }
}

/** Ask the browser to show its install prompt. Returns a short status string. */
export async function promptInstall() {
  if (install.installed) return 'installed';
  const evt = install.deferred;
  if (!evt) return 'unavailable';
  try {
    evt.prompt();
    const choice = await evt.userChoice;
    install.deferred = null;
    install.available = false;
    notify();
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch {
    return 'unavailable';
  }
}
