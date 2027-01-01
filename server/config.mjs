import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
export const ROOT = path.resolve(path.dirname(__filename), '..');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const VERSION = '2.0.0';

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.ktx2': 'image/ktx2',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

export const COMPRESSIBLE = new Set([
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.txt',
  '.webmanifest',
  '.map',
]);

export const CACHE_RULES = [
  [/^\/_astro\//, 'public, max-age=31536000, immutable'],
  [/^\/(fonts|models|bake)\//, 'public, max-age=2592000'],
  [/^\/demos\//, 'public, max-age=604800'],
  [/^\/icons\//, 'public, max-age=604800'],
];

export function readEnvConfig() {
  return {
    port: Number(process.env.PORT) || 4173,
    host: process.env.HOST || '0.0.0.0',
    dataDir: process.env.DATA_DIR || path.join(ROOT, 'data'),
    githubToken: process.env.GITHUB_TOKEN || '',
    homelabUrl: process.env.HOMELAB_URL || '',
    nowPlayingUrl: process.env.NOW_PLAYING_URL || '',
    resendApiKey: process.env.RESEND_API_KEY || '',
    contactTo: process.env.CONTACT_TO || '',
    contactFrom: process.env.CONTACT_FROM || 'Desk Messages <onboarding@resend.dev>',
  };
}
