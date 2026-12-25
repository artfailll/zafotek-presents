# Zafotek Presents

İstanbul'da DJ, canlı müzik ve organizasyon şirketi Zafotek Presents'in sitesi: müzikli sinematik intro, sesli sayfa geçişleri, hizmetler, reklam filmleri, blog ve teklif formu.

## Çalıştırma

```
npm install
npm run dev
```

## Nerede ne var?

| İş | Dosya |
| --- | --- |
| WhatsApp, telefon, e-posta, Instagram, hizmetler | `src/data/site.ts` |
| Blog yazıları | `src/content/blog/*.md` |
| Intro zamanlaması ve reklam metinleri | `src/lib/zaman.js` |
| Intro çizimi ve sahneler | `src/lib/intro.js`, `src/lib/sahneler.js` |
| Müzik | `scripts/muzik.mjs` |
| Hazır videolar | `public/media/*.mp4` |
| Logolar (orijinal ve SVG) | `brand/` |

`src/data/site.ts` içindeki WhatsApp numarası boşken teklif formu mesajı yalnızca hazırlar ve kopyalatır. Numara yazılınca doğrudan WhatsApp açılır.

## Intro ve videoları yeniden üretme

FFmpeg ve Chrome gerekir (`winget install Gyan.FFmpeg`).

```
npm run muzik
npm run video
node scripts/gorseller.mjs
```

Müzik ve çizimler kodla üretilir, hazır örnek ya da telifli kayıt kullanılmaz.

## Test

```
npm run build
npm run preview -- --port 4329
node scripts/test.mjs .
```
