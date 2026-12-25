// 3B kareleri parlama ve müzikle filme çevirir, site görsellerini çıkarır: node scripts/video.mjs <kare klasörü> [yatay] [dikey]
import { existsSync, linkSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { ac, sayfaAc } from './tarayici.mjs';
import { ffmpeg } from './ffmpeg.mjs';
const K = process.argv[2], ist = process.argv.slice(3), var_ = (y) => !ist.length || ist.includes(y), M = 'public/media/', no = (n) => String(n).padStart(4, '0'), SIRA = ['dj', 'sahne', 'mikrofon', 'hoparlor', 'disko', 'yuzuk', 'logo'];
const topla = (yon) => { const d = `${K}/${yon}-tum`; rmSync(d, { recursive: true, force: true }); mkdirSync(d); for (const s of SIRA) for (const f of readdirSync(`${K}/${yon}/${s}`).filter((x) => /^\d{4}\.jpg$/.test(x))) linkSync(`${K}/${yon}/${s}/${f}`, `${d}/${f}`); const n = readdirSync(d).length; if (n !== 330) throw new Error(`${yon}: ${n} kare var, 330 olmalı`); return d; };
// parlak yerlerden yumuşak ışık taşması
const isilti = (w, kapali = '') => `format=gbrp,split[a][b];[b]scale=${Math.round(w / 6 / 2) * 2}:-2,curves=all='0/0 0.55/0 1/0.85',gblur=sigma=9,scale=${w}:-2:flags=bicubic[g];[a][g]blend=all_mode=screen:shortest=1${kapali && `:enable='not(between(n,${kapali}))'`}`;
const video = (d, ses, sure, cikti, w, crf, tavan, son = w, kapali) => ffmpeg(['-framerate', 30, '-i', `${d}/%04d.jpg`, '-i', M + ses, '-t', sure, '-filter_complex', `[0:v]${isilti(w, kapali)}${son === w ? '' : `,scale=${son}:-2:flags=lanczos`},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]`, '-map', '[v]', '-map', '1:a', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-maxrate', tavan, '-bufsize', tavan, '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', M + cikti].map(String));
const resim = (kaynak, cikti, w, ek = '') => ffmpeg(['-i', kaynak, '-filter_complex', `${isilti(3840)},scale=${w}:-2:flags=lanczos${ek}`, '-frames:v', '1', ...(cikti.endsWith('webp') ? ['-c:v', 'libwebp', '-quality', '84'] : ['-q:v', '2']), cikti]);
if (var_('yatay')) {
  await Promise.all([...Object.entries({ dj: 32, sahne: 70, mikrofon: 83, hoparlor: 97, disko: 113, yuzuk: 129, logo: 316 }).map(([s, f]) => resim(`${K}/yatay/${s}/${no(f)}.jpg`, `${M}3b-${s}.webp`, 1920)), resim(`${K}/yatay/logo/0316.jpg`, 'public/og.jpg', 1200, ',crop=1200:630')]);
  const d = topla('yatay'); await video(d, 'intro.mp3', 11, 'zafotek-intro-4k.mp4', 3840, 18, '40M'); await Promise.all([video(d, 'intro.mp3', 11, 'zafotek-intro-4k-web.mp4', 3840, 25, '18M'), video(d, 'intro.mp3', 11, 'zafotek-intro-yatay.mp4', 3840, 21, '9M', 1920)]); console.log('yatay hazır');
}
if (var_('dikey')) {
  const d = topla('dikey'); await video(d, 'intro.mp3', 11, 'zafotek-intro-dikey.mp4', 1080, 21, '8M'); await ffmpeg(['-i', `${d}/0316.jpg`, '-c:v', 'libwebp', '-quality', '82', M + 'kapak-dikey.webp']);
  const o = await ac(K); let f = 330; await Promise.all([0].map(async () => { const p = await sayfaAc(o, 1080, 1920); while (f < 720) { const n = f++; await writeFile(`${d}/${no(n)}.jpg`, Buffer.from(await p.evaluate((n) => window.kare(n), n), 'base64')); } })); await o.kapat();
  await video(d, 'reklam.mp3', 24, 'zafotek-reklam-dikey.mp4', 1080, 22, '8M', 1080, '330,629'); await ffmpeg(['-i', `${d}/0437.jpg`, '-c:v', 'libwebp', '-quality', '82', M + 'kapak-reklam.webp']); console.log('dikey hazır');
}
