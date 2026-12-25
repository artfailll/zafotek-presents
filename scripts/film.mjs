// Bütün 3B kareleri üretir; yarıda kalırsa kaldığı yerden sürer: node scripts/film.mjs <kare klasörü> [yatay] [dikey]
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
const K = process.argv[2], hangi = process.argv.slice(3), kok = 'C:/Program Files/Blender Foundation';
const exe = process.env.BLENDER ?? (existsSync(kok) ? `${kok}/${readdirSync(kok).sort().at(-1)}/blender.exe` : 'blender');
const calis = (c, a) => new Promise((ok, no) => { let h = ''; const p = spawn(c, a.map(String)); p.stdout.on('data', (d) => { h = (h + d).slice(-4000); }); p.stderr.on('data', (d) => { h = (h + d).slice(-4000); }); p.on('exit', (k) => (k || /Traceback/.test(h) ? no(new Error(h)) : ok())); });
const cek = (cekim, cikti, w, h, ...ek) => calis(exe, ['-b', '--factory-startup', '-P', 'animasyon/film.py', '--', '--cekim', cekim, '--cikti', cikti, '--w', w, '--h', h, '--ornek', 20, ...ek]);
const HEPSI = ['dj', 'sahne', 'mikrofon', 'hoparlor', 'disko', 'yuzuk'];
for (const [yon, w, h] of [['yatay', 3840, 2160], ['dikey', 1080, 1920]]) {
  if (hangi.length && !hangi.includes(yon)) continue; const t0 = Date.now();
  for (const c of HEPSI) { await cek(c, `${K}/${yon}/${c}`, w, h); console.log(yon, c, Math.round((Date.now() - t0) / 1000) + ' sn'); }
  await calis('node', ['scripts/harf-dizi.mjs', `${K}/${yon}`, `${K}/${yon}-harf`, yon]);
  await cek('logo', `${K}/${yon}/logo`, w, h, '--dizi', `${K}/${yon}-harf`); console.log(yon, 'logo', Math.round((Date.now() - t0) / 1000) + ' sn');
  if (yon === 'dikey') for (const c of ['dj', 'mikrofon', 'yuzuk', 'sahne', 'hoparlor', 'logo']) { await cek(c, `${K}/reklam/${c}`, w, h, '--reklam'); console.log('reklam', c, Math.round((Date.now() - t0) / 1000) + ' sn'); }
  writeFileSync(`${K}/${yon}.bitti`, '');
}
