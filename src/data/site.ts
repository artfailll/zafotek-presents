import icerik from './icerik.json';
// Bütün içerik icerik.json dosyasında; en kolayı /yonetim/ panelinden değiştirmek.
export type Hizmet = { id: string; ad: string; medya: string; metin: string; etkinlik?: string };
export type Film = { medya: string; kapak: string; aciklama: string; indir: string };
export type Galeri = { medya: string; aciklama: string };
export type Bolum = { baslik: string; metin: string; medya: string; dugmeYazi: string; dugmeLink: string };
export { icerik };
export const iletisim = icerik.iletisim as { whatsapp: string; telefon: string; eposta: string; instagram: string; bolge: string; tiktok?: string; youtube?: string; facebook?: string; wpDugme?: boolean };
export const hizmetler = icerik.hizmetler.liste as Hizmet[];
export const yol = (p = '') => (/^(https?:|tel:|mailto:|data:|blob:)/.test(p) ? p : import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + p.replace(/^\//, ''));
export type Etkinlik = { ad: string; tarih: string; saat: string; yer: string; medya: string; link: string };
export type Yorum = { metin: string; isim: string; etkinlik: string; medya: string };
// panelden eklenen bölümler içerik dosyasında henüz olmayabilir
const ek = icerik as unknown as { takvim?: { baslik?: string; liste?: Etkinlik[] }; yorumlar?: { baslik?: string; liste?: Yorum[] } };
export const takvim = { baslik: ek.takvim?.baslik || 'Yaklaşan etkinlikler', liste: (ek.takvim?.liste ?? []).filter((e) => e.ad && /^\d{4}-\d\d-\d\d$/.test(e.tarih)).sort((a, b) => a.tarih.localeCompare(b.tarih)) };
export const yorumlar = { baslik: ek.yorumlar?.baslik || 'Müşterilerimiz ne diyor?', liste: (ek.yorumlar?.liste ?? []).filter((y) => y.metin) };
export const video = (p: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p);
export const youtube = (p: string) => p.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1];
