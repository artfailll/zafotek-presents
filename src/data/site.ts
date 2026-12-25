// İletişim bilgilerini buraya yazın. Boş bırakılan bilgi sitede görünmez.
export const iletisim = {
  whatsapp: '', // ülke koduyla, yalnızca rakam: 90532xxxxxxx
  telefon: '', // görünen hali: 0532 xxx xx xx
  eposta: '',
  instagram: '', // kullanıcı adı, @ olmadan
};

export const yol = (p = '') => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + p.replace(/^\//, '');

export const hizmetler = [
  { id: 'dj', ad: 'DJ performansı', gorsel: 'dj', metin: 'Türkçe pop, house, 90’lar, oryantal. Liste sizinle birlikte hazırlanır, gece pistin nabzına göre akar.' },
  { id: 'canli-muzik', ad: 'Canlı müzik', gorsel: 'canli-muzik', metin: 'Solist, akustik ikili ya da tam orkestra. Kokteylde fısıldayan, gecede coşturan kadrolar.' },
  { id: 'dugun', ad: 'Düğün ve nişan', gorsel: 'dugun', metin: 'Giriş müziğinden ilk dansa, takı merasiminden son şarkıya kadar tek akış, tek ekip.' },
  { id: 'kurumsal', ad: 'Kurumsal etkinlik', gorsel: 'sahne', metin: 'Lansman, gala, bayi toplantısı, açılış. Sahne programı dakikası dakikasına yazılır.' },
  { id: 'teknik', ad: 'Ses, ışık ve sahne', gorsel: 'hoparlor', metin: 'Mekânın ölçüsüne göre ses sistemi, robot ışık, truss ve podyum. Kurulum ve söküm dahil.' },
  { id: 'intro', ad: 'Açılış introsu', gorsel: 'havai-fisek', metin: 'İsminize ya da markanıza özel, müzikli sinematik açılış filmi. Perdede başlar, sahnede patlar.' },
];
