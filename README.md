# Zafotek Presents

DJ, canlı müzik ve organizasyon şirketi Zafotek Presents'in sitesi: 4K üç boyutlu intro, pop-up reklam, hizmetler, galeri, filmler, blog, teklif formu ve yönetim paneli.

## Yönetim paneli

Site adresinin sonuna `/yonetim/` ekleyin. Bütün yazılar, fotoğraflar, videolar, intro, blog ve pop-up reklam oradan değişir. "Kaydet ve yayınla" dedikten bir iki dakika sonra site yenilenir.

Giriş için GitHub'da bir kez anahtar oluşturulur (panelde "Anahtarım yok" altında adım adım yazar): yalnızca bu depo seçilir, **Contents: Read and write** izni verilir. Anahtar şifre gibidir. Kaybolursa GitHub'dan silip yenisini oluşturun.

Panelde ayrıca şunlar var:

- **Otomatik edit:** fotoğraf ve videolardan müziğe göre kesilmiş, yazılı, logolu dikey, yatay ya da kare MP4 yapar. Chrome ya da Edge ister, iş tarayıcıda biter.
- **Yazıları otomatik düzelt:** boşluk, noktalama, büyük harf ve sık yapılan yazım hatalarını düzeltir.
- **Etkinlik takvimi, müşteri yorumları, sabit WhatsApp düğmesi, sosyal hesaplar.**
- **Geçmiş:** siteyi eski bir kayda döndürür.

Yüklenen fotoğraflar kendiliğinden küçültülür. Video sınırı 45 MB'tır, daha uzun videolar için YouTube bağlantısı kullanın.

## Geliştirme

```
npm install
npm run dev
```

| İş | Dosya |
| --- | --- |
| Bütün site içeriği | `src/data/icerik.json` |
| Blog | `src/content/blog/*.md` |
| Panel alanları ve kayıt | `src/panel/sema.js`, `src/panel/depo.js` |
| Otomatik edit, hazır yazılar | `src/panel/edit.js`, `src/panel/hazir.js` |
| 3B film (Blender) | `animasyon/film.py` |
| Film zamanlaması, reklam yazıları | `src/lib/zaman.js` |
| Müzik | `scripts/muzik.mjs` |
| Yayın | `.github/workflows/yayin.yml`, `main` dalına her kayıtta çalışır |

## Filmi yeniden üretme

Blender, FFmpeg ve Chrome gerekir. RTX 2050 ile yarım saat kadar sürer, yarıda kalırsa kaldığı yerden devam eder.

```
npm run muzik
node scripts/film.mjs ../kareler
node scripts/video.mjs ../kareler
```

Müzik ve animasyon kodla üretilir, telifli kayıt kullanılmaz.

## Test

```
npm run build && npm run preview -- --port 4329
node scripts/test.mjs <görüntü klasörü>
node scripts/panel-ekran-test.mjs <görüntü klasörü>
node scripts/panel-test.mjs
node scripts/yazi-test.mjs
node scripts/edit-test.mjs <görüntü klasörü> dikey 15 <fotoğraf ve videolar>
```
