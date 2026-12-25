import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';
const tur = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
export async function ac() {
  const kok = process.cwd();
  const s = http.createServer(async (q, y) => { try { const yol = normalize(join(kok, decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!yol.startsWith(kok)) throw 0; const v = await readFile(yol); y.writeHead(200, { 'content-type': tur[extname(yol)] ?? 'application/octet-stream' }); y.end(v); } catch { y.writeHead(404); y.end(); } });
  await new Promise((t) => s.listen(0, '127.0.0.1', t));
  const exe = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find(existsSync);
  const b = await puppeteer.launch({ executablePath: exe, headless: true });
  return { adres: `http://127.0.0.1:${s.address().port}`, b, kapat: async () => { await b.close(); s.close(); } };
}
export async function sayfaAc({ adres, b }, w, h) {
  const p = await b.newPage(); p.on('pageerror', (e) => console.error('SAYFA HATASI', e.message)); await p.goto(`${adres}/scripts/kare.html?w=${w}&h=${h}`); await p.waitForFunction('window.hazir', { timeout: 20000 }); return p;
}
