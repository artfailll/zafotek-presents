# Zafotek Presents

DJ, canlı müzik ve organizasyon şirketi Zafotek Presents'in sitesi: üç boyutlu intro, pop-up reklam, hizmet sayfaları, süzgeçli galeri, tarih takvimi, dört adımlı teklif formu, ziyaretçilerin kendi fotoğraflarından müzikli video hazırladığı sayfa, blog ve yönetim paneli.

## Yönetim paneli

Site adresinin sonuna `/yonetim/` ekleyin. Bütün yazılar, fotoğraflar ve ayarlar oradan değişir. "Kaydet ve yayınla" dedikten bir iki dakika sonra site yenilenir.

Giriş için GitHub'da bir kez anahtar oluşturulur (panelde "Anahtarım yok" altında adım adım yazar): yalnızca bu depo seçilir, **Contents: Read and write** izni verilir. Anahtar şifre gibidir. Kaybolursa GitHub'dan silip yenisini oluşturun.

| Bölüm | Ne yapılır |
| --- | --- |
| Genel bakış | Eksik kalanları gösterir, intro ve reklam gibi şeyleri açıp kapatır |
| Galeri | Toplu yükleme, kategori, sürükleyerek sıralama, örnek fotoğrafları tek tuşla kaldırma |
| Dolu günler | Takvimde işaretlenen günler sitede ve teklif formunda seçilemez |
| Ana sayfa düzeni | Bölümlerin sırasını değiştirir, istenmeyeni kapatır |
| Hizmetler, Sık sorulanlar, Etkinlik takvimi, Müşteri yorumları, Videolar, Ek bölümler, Blog | İçerik |
| Pop-up reklam, Duyuru şeridi, Intro | Duyurular |
| Teklif formu, Müşteri video sayfası, İletişim | Ayarlar |
| Otomatik edit | Fotoğraf ve videolardan müziğe göre kesilmiş, yazılı, logolu MP4 yapar; galeriye ya da reklama tek tuşla eklenir |
| Geçmiş | Siteyi eski bir kayda döndürür |

Yüklenen fotoğraflar kendiliğinden küçültülür. Video sınırı 45 MB'tır, daha uzun videolar için YouTube bağlantısı kullanın.

## Örnek fotoğraflar

`public/media/galeri/` içindeki fotoğraflar StockSnap'ten alınmış CC0 lisanslı örneklerdir, kaynakları [KAYNAKLAR.md](public/media/galeri/KAYNAKLAR.md) dosyasında yazar. Galeride örnek işaretli kare olduğu sürece sitede "Fotoğraflar örnek amaçlıdır" notu çıkar. Kendi fotoğraflarınızı ekledikten sonra panelden kaldırın.

## Google ve yapay zekâ aramaları

Site https://zafotek.com adresinde. Başlıklar, site haritası (`/sitemap.xml`), `/robots.txt`, `/llms.txt` ve schema.org bilgileri panelde yazılanlardan kendiliğinden üretilir (`src/lib/sema.ts`). Her hizmetin ve bölgenin “Google başlığı” ile “Sayfadaki sorular” alanları panelden değişir. Her yayından sonra `scripts/indexnow.mjs` sayfaları Bing ve IndexNow kullanan diğer arama motorlarına bildirir.

## Geliştirme

```
npm install
npm run dev
```

| İş | Dosya |
| --- | --- |
| Bütün site içeriği | `src/data/icerik.json` |
| Blog | `src/content/blog/*.md` |
| Ana sayfa bölümleri ve sırası | `src/components/ana/`, `src/lib/duzen.js` |
| Panel alanları, ekranları ve kayıt | `src/panel/sema.js`, `src/panel/ekranlar.js`, `src/panel/depo.js` |
| Otomatik edit (site ve panel) | `src/edit/` |
| Edit müzikleri | `scripts/edit-muzik.mjs` |
| Stil kartları ve örnek film | `scripts/edit-ornek.mjs` |
| 3B film (Blender) | `animasyon/film.py` |
| Film zamanlaması, reklam yazıları | `src/lib/zaman.js` |
| Yayın | `.github/workflows/yayin.yml`, `main` dalına her kayıtta çalışır |

`public/media/k/` ve `src/data/olculer.json` derlemeden önce kendiliğinden üretilir.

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
node scripts/yazi-test.mjs
npm run build && npm run preview -- --port 4329
node scripts/test.mjs <görüntü klasörü>
node scripts/panel-ekran-test.mjs <görüntü klasörü>
node scripts/edit-test.mjs <görüntü klasörü>
node scripts/panel-test.mjs
```

Bütün bölümleri dolu bir deneme sürümü için `node scripts/deneme.mjs` çalıştırın, `http://localhost:4331` adresinde açılır. `panel-test.mjs` gerçek depoda geçici bir dal açıp kapatır.
