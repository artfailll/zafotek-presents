// Introyu ve reklamı kare kare çizip müzikle birleştirir: node scripts/video.mjs
import { mkdtempSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ac, sayfaAc } from './tarayici.mjs';
import { ffmpeg } from './ffmpeg.mjs';
import { INTRO_SURE, REKLAM_SURE } from '../src/lib/zaman.js';
const FPS = 30, ISCI = 2; // video başına sekme
const o = await ac(), M = 'public/media/';
async function kareler(w, h, sure, reklam) {
  const d = mkdtempSync(join(tmpdir(), 'zafotek-')), n = sure * FPS; let i = 0;
  await Promise.all(Array.from({ length: ISCI }, async () => { const p = await sayfaAc(o, w, h); while (i < n) { const k = i++; await writeFile(join(d, `${String(k).padStart(5, '0')}.jpg`), Buffer.from(await p.evaluate((t, r) => window.kare(t, r), k / FPS, reklam), 'base64')); } await p.close(); }));
  return d;
}
const birlestir = (d, ses, sure, cikti) => ffmpeg(['-framerate', FPS, '-i', join(d, '%05d.jpg'), '-i', ses, '-t', sure, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', cikti].map(String));
const t0 = Date.now();
await Promise.all([
  kareler(1920, 1080, INTRO_SURE, false).then(async (d) => { await birlestir(d, M + 'intro.mp3', INTRO_SURE, M + 'zafotek-intro-yatay.mp4'); rmSync(d, { recursive: true }); }),
  kareler(1080, 1920, REKLAM_SURE, true).then(async (d) => { await birlestir(d, M + 'reklam.mp3', REKLAM_SURE, M + 'zafotek-reklam-dikey.mp4'); await birlestir(d, M + 'intro.mp3', INTRO_SURE, M + 'zafotek-intro-dikey.mp4'); rmSync(d, { recursive: true }); }),
]);
await o.kapat(); console.log('videolar hazır', ((Date.now() - t0) / 1000).toFixed(0) + ' sn');
