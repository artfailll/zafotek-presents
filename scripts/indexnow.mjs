// Yayından sonra değişen sayfaları Bing, Yandex ve IndexNow kullanan diğer arama motorlarına haber verir. Google bu yolu kullanmaz.
// SITE=https://zafotek.com node scripts/indexnow.mjs      Anahtar gizli değildir, sitede açıkça durması gerekir.
const SITE = process.env.SITE ?? 'https://zafotek.com', ANAHTAR = '570c7a950fd62686986193a193ca8b00', host = new URL(SITE).host;
if (host.endsWith('github.io') || host.startsWith('localhost')) { console.log('Alan adı bağlı değil, haber verilmedi.'); process.exit(0); }
const harita = await (await fetch(SITE + '/sitemap.xml', { cache: 'no-store' })).text(), urlList = [...harita.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length || urlList.some((u) => new URL(u).host !== host)) throw new Error('Site haritası okunamadı: ' + SITE);
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host, key: ANAHTAR, keyLocation: `${SITE}/${ANAHTAR}.txt`, urlList }) });
console.log(`${urlList.length} sayfa bildirildi, yanıt ${r.status}`); if (!r.ok) { console.log(await r.text()); process.exit(1); }
