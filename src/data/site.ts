import { existsSync, readFileSync } from 'node:fs';
import ham from './icerik.json';
import { duzenTamamla } from '../lib/duzen.js';
export type Hizmet = { id: string; ad: string; medya: string; metin: string; etkinlik?: string; kategori?: string; detay?: string; maddeler?: string; arama?: string; sorular?: string };
export type Bolge = { id: string; ad: string; medya: string; baslik: string; arama?: string; metin: string; detay?: string; sorular?: string };
export type Film = { medya: string; kapak: string; aciklama: string; indir: string };
export type Galeri = { medya: string; aciklama: string; kategori?: string; ornek?: boolean };
export type Bolum = { baslik: string; metin: string; medya: string; dugmeYazi: string; dugmeLink: string };
export type Etkinlik = { ad: string; tarih: string; saat: string; yer: string; medya: string; link: string };
export type Yorum = { metin: string; isim: string; etkinlik: string; medya: string };
export type Soru = { soru: string; cevap: string };

// Bütün içerik icerik.json dosyasında; en kolayı /yonetim/ panelinden değiştirmek.
// Panelde eski bir kayda dönülürse yeni bölümler dosyada olmayabilir, site yine de açılsın.
export const icerik = {
  ...ham,
  musaitlik: { ...{ acik: false, baslik: 'Tarihinizi seçin', metin: '', dolu: [] as string[] }, ...ham.musaitlik },
  video: { ...{ acik: false, baslik: 'Kendi videonuzu hazırlayın', metin: '', slogan: 'DJ, canlı müzik ve organizasyon' }, ...ham.video },
  teklif: { ...{ muzik: '', ek: '' }, ...ham.teklif },
  sorular: { baslik: ham.sorular?.baslik || 'Sık sorulanlar', liste: (ham.sorular?.liste ?? []) as Soru[] },
  duyuru: { ...{ acik: false, metin: '', link: '' }, ...ham.duyuru },
};

export const yol = (p = '') => (/^(https?:|tel:|mailto:|data:|blob:)/.test(p) ? p : import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + p.replace(/^\//, ''));
export const video = (p: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p);
export const youtube = (p: string) => p.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1];
export const satirlar = (m = '') => m.split('\n').map((x) => x.trim()).filter(Boolean);

// scripts/kucult.mjs derlemeden önce yazar: her fotoğrafın ölçüsü ve küçük kopyası
const olculer: Record<string, { w: number; h: number; k?: string; p?: string }> = existsSync('src/data/olculer.json') ? JSON.parse(readFileSync('src/data/olculer.json', 'utf8')) : {};
export const olcu = (p: string) => olculer[p];

export const iletisim = icerik.iletisim as { whatsapp: string; telefon: string; eposta: string; instagram: string; bolge: string; tiktok?: string; youtube?: string; facebook?: string; wpDugme?: boolean };
export const hizmetler = (icerik.hizmetler.liste as Hizmet[]).filter((h) => h.ad);
export const bolgeler = ((ham as { bolgeler?: { liste?: Bolge[] } }).bolgeler?.liste ?? []).filter((b) => b.id && b.ad && b.baslik);
export const galeri = { ...icerik.galeri, liste: (icerik.galeri.liste as Galeri[]).filter((g) => g.medya) };
export const ornekVar = (l: Galeri[]) => l.some((g) => g.ornek);
export const filmler = icerik.filmler.liste as Film[];
export const bolumler = icerik.bolumler.liste as Bolum[];
export const sorular = icerik.sorular.liste.filter((s) => s.soru && s.cevap);
export const musaitlik = icerik.musaitlik;

// panelden eklenen bölümler içerik dosyasında henüz olmayabilir
const ek = icerik as unknown as { takvim?: { baslik?: string; liste?: Etkinlik[] }; yorumlar?: { baslik?: string; liste?: Yorum[] } };
export const takvim = { baslik: ek.takvim?.baslik || 'Yaklaşan etkinlikler', liste: (ek.takvim?.liste ?? []).filter((e) => e.ad && /^\d{4}-\d\d-\d\d$/.test(e.tarih)).sort((a, b) => a.tarih.localeCompare(b.tarih)) };
export const yorumlar = { baslik: ek.yorumlar?.baslik || 'Müşterilerimiz ne diyor?', liste: (ek.yorumlar?.liste ?? []).filter((y) => y.metin) };

const acikMi: Record<string, boolean> = {
  galeri: galeri.liste.length > 0, musaitlik: musaitlik.acik, filmler: filmler.length > 0, takvim: takvim.liste.length > 0,
  video: icerik.video.acik, yorumlar: yorumlar.liste.length > 0, bolumler: bolumler.length > 0, sorular: sorular.length > 0,
};
/** Ana sayfada görünen bölümler, paneldeki sırayla. İçi boş olanlar kendiliğinden gizlenir. */
export const duzen = duzenTamamla(ham.duzen?.liste).filter((b) => b.acik && acikMi[b.id] !== false).map((b) => b.id);
export const mesajLinki = `https://wa.me/${iletisim.whatsapp}?text=${encodeURIComponent('Merhaba, etkinliğim için bilgi almak istiyorum.')}`;
export const telLinki = `tel:${iletisim.telefon.replace(/\s/g, '')}`;
