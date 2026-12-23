import type { YilVerisi } from './yillar';

const politika = (gun: string, yol: string) => ({ ad: `Politika Gazetesi, ${gun}`, url: `https://www.politikam.com/${yol}` });
const olaylar = { ad: 'Vikipedi: 1990 in Turkey', url: 'https://en.wikipedia.org/wiki/1990_in_Turkey' };
const biyografiler = { ad: 'Biyografiler: 1990 kronolojisi', url: 'https://www.biyografiler.com/tarih/1990' };
const vikiYil = { ad: 'Vikipedi: 1990', url: 'https://tr.wikipedia.org/wiki/1990' };

export const y1990: YilVerisi = {
  yil: 1990,
  yeniKanal: true,
  bolumler: [
    {
      cekim: 'nufus',
      konu: 'Nüfus',
      baslik: '56.473.035 kişiydik',
      say: 56473035,
      metin: '21 Ekim 1990 Pazar günü sayım vardı. Sokağa çıkmak yasaktı, herkes evinde memuru bekledi.',
      yuzde: { dolu: 59, doluAd: 'il ve ilçe merkezinde', bosAd: 'köyde' },
      kaynaklar: [
        { ad: 'Vikipedi: Türkiye nüfusu', url: 'https://tr.wikipedia.org/wiki/T%C3%BCrkiye_n%C3%BCfusu' },
        { ad: 'Vikipedi: Genel nüfus sayımı', url: 'https://tr.wikipedia.org/wiki/T%C3%BCrkiye%27de_genel_n%C3%BCfus_say%C4%B1m%C4%B1' },
      ],
    },
    {
      cekim: 'yonetim',
      konu: 'Yönetim',
      baslik: 'Köşk’te Özal vardı',
      metin: 'Turgut Özal başbakanlıktan cumhurbaşkanlığına yeni geçmişti. Yerine Yıldırım Akbulut geldi.',
      satirlar: [
        { ad: 'Cumhurbaşkanı', deger: 'Turgut Özal', not: '31 Ekim 1989’da seçildi' },
        { ad: 'Başbakan', deger: 'Yıldırım Akbulut', not: '9 Kasım 1989 – 23 Haziran 1991' },
        { ad: 'Ana muhalefet', deger: 'Erdal İnönü', not: 'Sosyaldemokrat Halkçı Parti' },
      ],
      kaynaklar: [{ ad: 'Vikipedi: 47. Türkiye Hükûmeti', url: 'https://tr.wikipedia.org/wiki/47._T%C3%BCrkiye_H%C3%BCk%C3%BBmeti' }],
    },
    {
      cekim: 'televizyon',
      konu: 'Televizyon',
      baslik: 'İlk özel kanal evlere girdi',
      metin: 'O yıla kadar televizyon demek TRT demekti. Magic Box, Almanya’dan kiralanan bir kanal üzerinden yayına başladı.',
      not: 'Test yayınının başlangıcı için kaynaklar 1 Mart ve 5 Mayıs 1990 olarak ikiye ayrılıyor.',
      kaynaklar: [
        { ad: 'Para Ajansı / AA', url: 'https://paraajansi.com.tr/gundem/turkiyede-ozel-televizyonlarin-kurulmasinin-uzerinden-30-yil-gecti-13249629h' },
        { ad: 'Vikipedi: Star TV', url: 'https://en.wikipedia.org/wiki/Star_TV_(Turkey)' },
      ],
    },
    {
      cekim: 'muzik',
      konu: 'Müzik',
      baslik: 'Zagreb’de Kayahan sahnedeydi',
      metin: '5 Mayıs 1990 gecesi Eurovision’da Türkiye’yi “Gözlerinin Hapsindeyim” ile temsil etti.',
      satirlar: [
        { ad: 'Sıralama', deger: '17.', not: '22 ülke arasında' },
        { ad: 'Puan', deger: '21' },
      ],
      kaynaklar: [{ ad: 'Eurovisionworld: Türkiye 1990', url: 'https://eurovisionworld.com/eurovision/1990/turkey' }],
    },
    {
      cekim: 'futbol',
      konu: 'Futbol',
      baslik: 'Şampiyon Beşiktaş',
      metin: 'Metin, Ali, Feyyaz yıllarıydı. Aynı sezon Adana Demirspor karşısında alınan 10-0, ligin en farklı galibiyeti olarak tarihe geçti.',
      satirlar: [{ ad: 'Gol kralı', deger: 'Feyyaz Uçar', not: '1989-90 sezonunda 28 gol' }],
      kaynaklar: [
        { ad: 'Beşiktaş JK: Feyyaz Uçar', url: 'https://www.bjk.com.tr/en/player/367/feyyaz_ucar.html' },
        { ad: 'Vikipedi: 1989-90 1. Lig', url: 'https://en.wikipedia.org/wiki/1989%E2%80%9390_1.Lig' },
      ],
    },
    {
      cekim: 'fiyat',
      konu: 'Fiyatlar',
      baslik: 'Bir günlük emek, 34 ekmek',
      metin: 'Ağustosta asgari ücret günlük 7.500 liradan 13.800 liraya çıktı. Fırıncılar aynı ay ekmeğe zam istedi.',
      satirlar: [
        { ad: 'Ekmek, 400 gram', deger: '400 lira', not: 'Balıkesir, ağustos' },
        { ad: 'Simit, 110 gram', deger: '400 lira', not: 'Balıkesir, eylül' },
        { ad: 'Asgari ücret, aylık brüt', deger: '414.000 lira', not: '1 Ağustos 1990’dan itibaren' },
      ],
      kaynaklar: [
        { ad: 'Bakanlık asgari ücret tablosu', url: 'https://www.aile.gov.tr/media/35831/yillar-itibariyle-gunluk-ve-aylik-asgari-ucretler.pdf' },
        politika('15 Ağustos 1990', '15-agustos-1990-carsamba-firincilar-yine-zam-istiyor'),
        politika('15 Eylül 1990', '15-eylul-1990-cumartesi-akaryakit-zammindan-simit-ve-pogaca-da-payini-aldi'),
      ],
    },
  ],
  takvim: [
    { gun: '9 Ocak', olay: 'Şair Cemal Süreya hayatını kaybetti.' },
    { gun: '13 Ocak', olay: 'Atatürk Barajı su tutmaya başladı.' },
    { gun: '20 Mayıs', olay: 'Beşiktaş ligi şampiyon bitirdi.' },
    { gun: '8 Ağustos', olay: 'Kuveyt’in işgalinin ardından Irak petrolünü taşıyan boru hattı kapatıldı.' },
    { gun: '5 Eylül', olay: 'Meclis, hükümete yurt dışına asker gönderme yetkisi verdi.' },
    { gun: '21 Ekim', olay: 'Genel nüfus sayımı yapıldı.' },
    { gun: '3 Aralık', olay: 'Genelkurmay Başkanı Necip Torumtay istifa etti.' },
  ],
  kayiplar: {
    giris: 'Dört aydın, o yıl düzenlenen suikastlarda öldürüldü.',
    kisiler: [
      { gun: '31 Ocak', ad: 'Muammer Aksoy', kim: 'hukukçu' },
      { gun: '7 Mart', ad: 'Çetin Emeç', kim: 'gazeteci' },
      { gun: '4 Eylül', ad: 'Turan Dursun', kim: 'yazar' },
      { gun: '6 Ekim', ad: 'Bahriye Üçok', kim: 'tarihçi ve siyasetçi' },
    ],
  },
  yasitlar: [
    { ad: 'Aras Bulut İynemli', kim: 'oyuncu', gun: '25 Ağustos' },
    { ad: 'Çağatay Ulusoy', kim: 'oyuncu', gun: '23 Eylül' },
    { ad: 'Edis', kim: 'şarkıcı', gun: '28 Kasım' },
  ],
  kaynaklar: [olaylar, biyografiler, vikiYil, { ad: 'Küre Ansiklopedi: Atatürk Barajı', url: 'https://kureansiklopedi.com/tr/detay/ataturk-baraji-ve-hidroelektrik-santrali-748891' }],
};
