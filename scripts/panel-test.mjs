// Panelin kayıt modülünü gerçek depoda, geçici bir dalda dener (gh oturumuyla). Ana dala dokunmaz.
import { spawn } from 'node:child_process';
import { Depo, DEPO, ICERIK, yaziYaz, yaziCoz, metinden64 } from '../src/panel/depo.js';
const istek = (y, yol, g) => new Promise((ok, no) => { const p = spawn('gh', ['api', '-X', y, yol.slice(1), ...(g ? ['--input', '-'] : [])]); let c = '', h = ''; p.stdout.on('data', (d) => (c += d)); p.stderr.on('data', (d) => (h += d)); p.on('exit', (k) => (k ? no(new Error(h || c)) : ok(c ? JSON.parse(c) : null))); p.stdin.end(g ? JSON.stringify(g) : ''); });
const kontrol = (ad, k) => { console.log(k ? 'TAMAM' : 'HATA ', ad); if (!k) process.exitCode = 1; }, dal = 'panel-deneme-' + Date.now().toString(36), kaynak = process.argv[2] ?? 'main';
const sha = (await istek('GET', `/repos/${DEPO}/git/ref/heads/${kaynak}`)).object.sha; await istek('POST', `/repos/${DEPO}/git/refs`, { ref: 'refs/heads/' + dal, sha });
try {
  const d = new Depo(istek, dal), o = await d.oku(); kontrol('yazma yetkisi', await d.yetki()); kontrol('içerik ve blog okunuyor', o.icerik.iletisim.telefon && o.yazilar.length >= 4 && o.yazilar.every((y) => y.baslik && y.tarih.length === 10));
  o.icerik.reklam.baslik = 'Şenlik: “ğüışöç” 🎉'; const yazi = { baslik: 'Deneme: "tırnak" ve iki nokta', ozet: 'Özet', konu: 'X', medya: '', tarih: '2026-12-25', sira: 0, govde: 'Merhaba' }, sil = o.yazilar[0].id;
  const c = await d.kaydet([{ yol: 'public/media/yukleme/deneme.webp', b64: metinden64('veri') }, { yol: ICERIK, metin: JSON.stringify(o.icerik, null, 2) }, { yol: 'src/content/blog/deneme.md', metin: yaziYaz(yazi) }, { yol: `src/content/blog/${sil}.md`, sil: true }], 'Panel denemesi');
  const e = new Depo(istek, dal), s = await e.oku(); kontrol('tek kayıt oluştu', (await e.bas()) === c); kontrol('Türkçe karakterler korunuyor', s.icerik.reklam.baslik === 'Şenlik: “ğüışöç” 🎉'); kontrol('yeni yazı', s.yazilar.find((y) => y.id === 'deneme')?.baslik === yazi.baslik); kontrol('silinen yazı', !s.yazilar.some((y) => y.id === sil)); kontrol('medya', !!e.sha['public/media/yukleme/deneme.webp']); kontrol('yazı biçimi gidiş dönüş', yaziCoz(yaziYaz(yazi)).baslik === yazi.baslik);
  await d.kaydet([{ yol: ICERIK, metin: '{"a":1}' }], 'ikinci kayıt'); kontrol('art arda kayıt', true);
  let cak = false; try { await e.kaydet([{ yol: ICERIK, metin: '{}' }], 'x'); } catch (x) { cak = !!x.cakisma; } kontrol('eski sürüm üstüne yazamıyor', cak);
} finally { await istek('DELETE', `/repos/${DEPO}/git/refs/heads/${dal}`); console.log('deneme dalı silindi'); }
