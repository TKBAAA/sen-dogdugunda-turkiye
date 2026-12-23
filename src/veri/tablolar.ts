import type { Bolum, Kaynak, Satir, YilVerisi } from './yillar';

export const viki = (sayfa: string, ad = sayfa): Kaynak => ({ ad: `Vikipedi: ${ad}`, url: `https://tr.wikipedia.org/wiki/${encodeURIComponent(sayfa.replaceAll(' ', '_'))}` });
export const wiki = (sayfa: string, ad = sayfa): Kaynak => ({ ad: `Vikipedi (İngilizce): ${ad}`, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(sayfa.replaceAll(' ', '_'))}` });
export const kronoloji = (yil: number): Kaynak => ({ ad: `Biyografiler: ${yil} kronolojisi`, url: `https://www.biyografiler.com/tarih/${yil}` });

const sayi = (n: number, basamak = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: basamak });
/** Kuruş varsa iki hane yazar: 488,70 */
const para = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const AYDAN = ['Ocak’tan', 'Şubat’tan', 'Mart’tan', 'Nisan’dan', 'Mayıs’tan', 'Haziran’dan', 'Temmuz’dan', 'Ağustos’tan', 'Eylül’den', 'Ekim’den', 'Kasım’dan', 'Aralık’tan'];

/* ---- Nüfus ---- */

/** Dünya Bankası yıl ortası tahmini (SP.POP.TOTL), 1979-2010. */
const TAHMIN: Record<number, number> = {
  1980: 45408815, 1981: 46321190, 1982: 47322096, 1983: 48447410, 1984: 49574069, 1985: 50687115, 1986: 51777772, 1987: 52843670,
  1988: 53909626, 1989: 54976723, 1990: 56015628, 1991: 57009887, 1992: 57990118, 1993: 58999167, 1994: 60033836, 1995: 61024503,
  1996: 61951134, 1997: 62852966, 1998: 63734383, 1999: 64591923, 2000: 65425961, 2001: 66245128, 2002: 67048795, 2003: 67831730,
  2004: 68592617, 2005: 69329557, 2006: 70045349, 2007: 70158112,
};
/** Sayım ve adrese dayalı kayıt sonuçları: [köy, şehir]. */
const SAYIM: Record<number, [number, number]> = {
  1980: [25091950, 19645007], 1985: [23798701, 26865757], 2000: [23797743, 44006184],
  2007: [20838397, 49747859], 2008: [17905377, 53611723], 2009: [17754093, 54807219], 2010: [17500632, 56222356],
};
const SAYIM_METNI: Record<number, string> = {
  1980: '12 Ekim Pazar günü sayım vardı. Darbenin üzerinden tam bir ay geçmişti, sayım için herkes evindeydi.',
  1985: '20 Ekim 1985’te sayım yapıldı. Şehirde yaşayanların sayısı ilk kez köyde yaşayanları geçti.',
  2000: '22 Ekim 2000’de memurlar son kez kapı kapı dolaştı. Sonraki yıllarda sayım, adres kayıtlarından yapıldı.',
  2007: 'Adrese dayalı kayıt sistemi o yıl devreye girdi. Artık kimse sayılmak için evde beklemiyordu.',
  2008: 'Adrese dayalı kayıt sisteminin ikinci yılıydı. Her dört kişiden üçü il ya da ilçe merkezinde yaşıyordu.',
  2009: 'Bir yılda bir milyondan fazla kişi arttık. Köyde yaşayanların payı dörtte birin altına indi.',
  2010: '1980’de ülkenin yarısından fazlası köydeydi. Otuz yıl sonra köyde yaşayanlar dörtte birin altına inmişti.',
};
const NUFUS = viki('Türkiye nüfusu');
const DB: Kaynak = { ad: 'Dünya Bankası: Türkiye nüfusu', url: 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=TR' };

function nufus(yil: number): Bolum {
  const s = SAYIM[yil];
  if (s) {
    const toplam = s[0] + s[1];
    return {
      cekim: 'nufus', konu: 'Nüfus', baslik: `${sayi(toplam)} kişiydik`, say: toplam, metin: SAYIM_METNI[yil],
      yuzde: { dolu: Math.round((s[1] / toplam) * 100), doluAd: 'il ve ilçe merkezinde', bosAd: 'köyde' }, kaynaklar: [NUFUS],
    };
  }
  const artis = TAHMIN[yil] - TAHMIN[yil - 1];
  const satirlar: Satir[] = [
    { ad: 'Bir yılda artış', deger: `${sayi(Math.round(artis / 1000) * 1000)} kişi` },
    { ad: 'Günde ortalama', deger: `${sayi(Math.round(artis / 365 / 100) * 100)} kişi`, not: 'doğumlar, ölümler ve göç birlikte' },
  ];
  if (yil === 1997)
    return {
      cekim: 'nufus', konu: 'Nüfus', baslik: '62.865.574 kişiydik', say: 62865574,
      metin: '30 Kasım 1997’de herkes bir kez daha evinde bekledi. O gün hem nüfus sayıldı hem de seçmenler yazıldı.', satirlar, kaynaklar: [kronoloji(1997), DB],
    };
  return {
    cekim: 'nufus', konu: 'Nüfus', baslik: `${sayi(TAHMIN[yil] / 1e6, 1)} milyon kişiydik`,
    metin: 'O yıl nüfus sayımı yapılmadı. Bu sayı, yılın ortası için hesaplanan tahmin.', satirlar, kaynaklar: [DB],
  };
}

/* ---- Yönetim ---- */

type Gorev = [bas: string, ad: string, not?: string];
const CUMHUR: Gorev[] = [
  ['1973-04-06', 'Fahri Korutürk'], ['1980-04-06', 'İhsan Sabri Çağlayangil', 'vekâleten'], ['1980-09-12', 'Kenan Evren'],
  ['1989-11-09', 'Turgut Özal'], ['1993-04-17', 'Hüsamettin Cindoruk', 'vekâleten'], ['1993-05-16', 'Süleyman Demirel'],
  ['2000-05-16', 'Ahmet Necdet Sezer'], ['2007-08-28', 'Abdullah Gül'],
];
const BASBAKAN: Gorev[] = [
  ['1979-11-12', 'Süleyman Demirel'], ['1980-09-20', 'Bülend Ulusu'], ['1983-12-13', 'Turgut Özal'], ['1989-11-09', 'Yıldırım Akbulut'],
  ['1991-06-23', 'Mesut Yılmaz'], ['1991-11-20', 'Süleyman Demirel'], ['1993-05-16', 'Erdal İnönü', 'vekâleten'], ['1993-06-25', 'Tansu Çiller'],
  ['1996-03-06', 'Mesut Yılmaz'], ['1996-06-28', 'Necmettin Erbakan'], ['1997-06-30', 'Mesut Yılmaz'], ['1999-01-11', 'Bülent Ecevit'],
  ['2002-11-18', 'Abdullah Gül'], ['2003-03-14', 'Recep Tayyip Erdoğan'],
];
/** Yıl içinde görev yapan herkes, başladığı günle birlikte. */
function gorevliler(liste: Gorev[], yil: number, unvan: string): Satir[] {
  const icinde = liste.filter(([b], i) => +b.slice(0, 4) <= yil && (!liste[i + 1] || +liste[i + 1][0].slice(0, 4) >= yil));
  return icinde.map(([b, ad, not]) => {
    const [y, a, g] = b.split('-').map(Number);
    const bas = y === yil ? `${g} ${AYDAN[a - 1]} itibaren` : '';
    const n = [bas, not].filter(Boolean).join(', ');
    return { ad: unvan, deger: ad, ...(n ? { not: n } : {}) };
  });
}

/** Evren, 1982 anayasası kabul edilene kadar cumhurbaşkanı değil devlet başkanıydı. */
const unvanDuzelt = (yil: number) => (s: Satir): Satir => {
  if (s.deger !== 'Kenan Evren' || yil > 1982) return s;
  return yil < 1982 ? { ...s, ad: 'Devlet başkanı' } : { ...s, not: 'kasıma kadar devlet başkanı' };
};

/** Liste ekrana sığmayacak kadar uzarsa (1993) kısa süreli vekiller yazılmaz. */
const kisalt = (s: Satir[]) => (s.length > 5 ? s.filter((x) => !x.not?.includes('vekâleten')) : s);

/* ---- Eurovision ---- */

type Yarisma = [tarih: string, sehir: string, kim: string, sarki: string, yer: number, puan: number, ulke: number];
const YARISMA: Record<number, Yarisma> = {
  1980: ['19 Nisan', 'Lahey', 'Ajda Pekkan', 'Pet’r Oil', 15, 23, 19],
  1981: ['4 Nisan', 'Dublin', 'Modern Folk Üçlüsü ve Ayşegül', 'Dönme Dolap', 18, 9, 20],
  1982: ['24 Nisan', 'Harrogate', 'Neco', 'Hani?', 15, 20, 18],
  1983: ['23 Nisan', 'Münih', 'Çetin Alp ve Kısa Dalga', 'Opera', 19, 0, 20],
  1984: ['5 Mayıs', 'Lüksemburg', 'Beş Yıl Önce, On Yıl Sonra', 'Halay', 12, 37, 19],
  1985: ['4 Mayıs', 'Göteborg', 'MFÖ', 'Didai Didai Dai', 14, 36, 19],
  1986: ['3 Mayıs', 'Bergen', 'Klips ve Onlar', 'Halley', 9, 53, 20],
  1987: ['9 Mayıs', 'Brüksel', 'Seyyal Taner ve Grup Lokomotif', 'Şarkım Sevgi Üstüne', 22, 0, 22],
  1988: ['30 Nisan', 'Dublin', 'MFÖ', 'Sufi', 15, 37, 21],
  1989: ['6 Mayıs', 'Lozan', 'Pan', 'Bana Bana', 21, 5, 22],
  1990: ['5 Mayıs', 'Zagreb', 'Kayahan', 'Gözlerinin Hapsindeyim', 17, 21, 22],
  1991: ['4 Mayıs', 'Roma', 'İzel Çeliköz, Reyhan Karaca ve Can Uğurluer', 'İki Dakika', 12, 44, 22],
  1992: ['9 Mayıs', 'Malmö', 'Aylin Vatankoş', 'Yaz Bitti', 19, 17, 23],
  1993: ['15 Mayıs', 'Millstreet', 'Burak Aydos, Öztürk Baybora ve Serter', 'Esmer Yarim', 21, 10, 25],
  1995: ['13 Mayıs', 'Dublin', 'Arzu Ece', 'Sev!', 16, 21, 23],
  1996: ['18 Mayıs', 'Oslo', 'Şebnem Paker', 'Beşinci Mevsim', 12, 57, 23],
  1997: ['3 Mayıs', 'Dublin', 'Şebnem Paker ve Grup Etnik', 'Dinle', 3, 121, 25],
  1998: ['9 Mayıs', 'Birmingham', 'Tüzmen', 'Unutamazsın', 14, 25, 25],
  1999: ['29 Mayıs', 'Kudüs', 'Tuba Önal ve Grup Mistik', 'Dön Artık', 16, 21, 23],
  2000: ['13 Mayıs', 'Stockholm', 'Pınar Ayhan ve SOS', 'Yorgunum Anla', 10, 59, 24],
  2001: ['12 Mayıs', 'Kopenhag', 'Sedat Yüce', 'Sevgiliye Son', 11, 41, 23],
  2002: ['25 Mayıs', 'Tallinn', 'Buket Bengisu ve Grup Safir', 'Leylaklar Soldu Kalbinde', 16, 29, 24],
  2003: ['24 Mayıs', 'Riga', 'Sertab Erener', 'Everyway That I Can', 1, 167, 26],
  2004: ['15 Mayıs', 'İstanbul', 'Athena', 'For Real', 4, 195, 36],
  2005: ['21 Mayıs', 'Kiev', 'Gülseren', 'Rimi Rimi Ley', 13, 92, 39],
  2006: ['20 Mayıs', 'Atina', 'Sibel Tüzün', 'Süper Star', 11, 91, 37],
  2007: ['12 Mayıs', 'Helsinki', 'Kenan Doğulu', 'Shake It Up Şekerim', 4, 163, 42],
  2008: ['24 Mayıs', 'Belgrad', 'Mor ve Ötesi', 'Deli', 7, 138, 43],
  2009: ['16 Mayıs', 'Moskova', 'Hadise', 'Düm Tek Tek', 4, 177, 42],
  2010: ['29 Mayıs', 'Oslo', 'maNga', 'We Could Be the Same', 2, 170, 39],
};
const EUROVISION = wiki('Turkey in the Eurovision Song Contest', 'Türkiye’nin Eurovision geçmişi');
function muzik(yil: number, baslik: string, ek = ''): Bolum {
  const y = YARISMA[yil];
  if (!y) return { cekim: 'muzik', konu: 'Müzik', baslik, metin: ek, kaynaklar: [EUROVISION, wiki(`Eurovision Song Contest ${yil}`, `Eurovision ${yil}`)] };
  const [tarih, sehir, kim, sarki, yer, puan, ulke] = y;
  return {
    cekim: 'muzik', konu: 'Müzik', baslik, metin: `${tarih} ${yil} gecesi Eurovision’da sıra bize geldiğinde “${sarki}” çaldı.${ek && ' ' + ek}`,
    satirlar: [
      { ad: 'Sahnede', deger: kim, not: sehir },
      { ad: 'Sıralama', deger: `${yer}.`, not: `${ulke} ülke arasında` },
      { ad: 'Puan', deger: String(puan) },
    ],
    kaynaklar: [EUROVISION, wiki(`Eurovision Song Contest ${yil}`, `Eurovision ${yil}`)],
  };
}

/* ---- Futbol ---- */

type Sezon = [sampiyon: string, ikinci: string, kral: string, gol: number];
const SEZON: Record<number, Sezon> = {
  1980: ['Trabzonspor', 'Fenerbahçe', 'Mustafa Denizli ve Bahtiyar Yorulmaz', 12], 1981: ['Trabzonspor', 'Adanaspor', 'Bora Öztürk', 15],
  1982: ['Beşiktaş', 'Trabzonspor', 'Selçuk Yula', 16], 1983: ['Fenerbahçe', 'Trabzonspor', 'Selçuk Yula', 19],
  1984: ['Trabzonspor', 'Fenerbahçe', 'Tarık Hodziç', 16], 1985: ['Fenerbahçe', 'Beşiktaş', 'Aykut Yiğit', 20],
  1986: ['Beşiktaş', 'Galatasaray', 'Tanju Çolak', 33], 1987: ['Galatasaray', 'Beşiktaş', 'Tanju Çolak', 25],
  1988: ['Galatasaray', 'Beşiktaş', 'Tanju Çolak', 39], 1989: ['Fenerbahçe', 'Beşiktaş', 'Aykut Kocaman', 29],
  1990: ['Beşiktaş', 'Fenerbahçe', 'Feyyaz Uçar', 28],
  1991: ['Beşiktaş', 'Galatasaray', 'Tanju Çolak', 31], 1992: ['Beşiktaş', 'Fenerbahçe', 'Aykut Kocaman', 25],
  1993: ['Galatasaray', 'Beşiktaş', 'Tanju Çolak', 27], 1994: ['Galatasaray', 'Fenerbahçe', 'Bülent Uygun', 22],
  1995: ['Beşiktaş', 'Trabzonspor', 'Aykut Kocaman', 27], 1996: ['Fenerbahçe', 'Trabzonspor', 'Şota Arveladze', 25],
  1997: ['Galatasaray', 'Beşiktaş', 'Hakan Şükür', 38], 1998: ['Galatasaray', 'Fenerbahçe', 'Hakan Şükür', 33],
  1999: ['Galatasaray', 'Beşiktaş', 'Hakan Şükür', 19], 2000: ['Galatasaray', 'Beşiktaş', 'Serkan Aykut', 30],
  2001: ['Fenerbahçe', 'Galatasaray', 'Okan Yılmaz', 23], 2002: ['Galatasaray', 'Fenerbahçe', 'Arif Erdem ve İlhan Mansız', 21],
  2003: ['Beşiktaş', 'Galatasaray', 'Okan Yılmaz', 24], 2004: ['Fenerbahçe', 'Trabzonspor', 'Zafer Biryol', 25],
  2005: ['Fenerbahçe', 'Trabzonspor', 'Fatih Tekke', 31], 2006: ['Galatasaray', 'Fenerbahçe', 'Gökhan Ünal', 25],
  2007: ['Fenerbahçe', 'Beşiktaş', 'Alex', 19], 2008: ['Galatasaray', 'Fenerbahçe', 'Semih Şentürk', 17],
  2009: ['Beşiktaş', 'Sivasspor', 'Milan Baroš', 20], 2010: ['Bursaspor', 'Fenerbahçe', 'Ariza Makukula', 21],
};
function futbol(yil: number, metin: string, baslik?: string, ek: Kaynak[] = []): Bolum {
  const [s, i, k, g] = SEZON[yil];
  return {
    cekim: 'futbol', konu: 'Futbol', baslik: baslik ?? `Şampiyon ${s}`, metin,
    satirlar: [
      ...(baslik ? [{ ad: 'Lig şampiyonu', deger: s }] : []),
      { ad: 'Lig ikincisi', deger: i },
      { ad: 'Gol kralı', deger: k, not: `${yil - 1}-${yil === 2000 ? yil : String(yil).slice(2)} sezonunda ${k.includes(' ve ') ? 'ikisi de ' : ''}${g} gol` },
    ],
    kaynaklar: [wiki('List of Turkish football champions', 'Türkiye şampiyonları'), ...ek],
  };
}

/** Formaların [ana renk, ikinci renk] çiftleri. */
const FORMA: Record<string, [string, string]> = {
  Beşiktaş: ['#111111', '#ffffff'], Fenerbahçe: ['#16306f', '#ffd91a'], Galatasaray: ['#b3182b', '#ffb81c'], Trabzonspor: ['#7a1c3a', '#6fb7e6'],
  Bursaspor: ['#ffffff', '#0b6b3a'], Adanaspor: ['#ee7a1a', '#ffffff'], Sivasspor: ['#d11f2d', '#ffffff'],
};
/** Televizyondaki maç için o sezonun ilk iki takımının renkleri. */
export const macRenkleri = (yil: number) => {
  const [s, i] = SEZON[yil];
  return [FORMA[s], FORMA[i]] as const;
};

/* ---- Asgari ücret ---- */

/** Yürürlük ayı ve aylık brüt tutar. 2005 öncesi eski lira. Kaynak: Bakanlık tablosu, 16 yaşından büyük sanayi ve hizmet işçileri. */
const UCRET: [string, number][] = [
  ['1979-05', 5400], ['1981-05', 10000], ['1983-01', 16200], ['1984-04', 24525], ['1985-10', 41400], ['1987-07', 74250], ['1988-07', 126000],
  ['1989-08', 225000], ['1990-08', 414000], ['1991-08', 801000], ['1992-08', 1449000], ['1993-08', 2497500], ['1994-09', 4173750],
  ['1995-09', 8460000], ['1996-08', 17010000], ['1997-08', 35437500], ['1998-08', 47839500], ['1999-01', 78075000], ['1999-07', 93600000],
  ['2000-01', 109800000], ['2000-07', 118800000], ['2001-01', 139950000], ['2001-07', 146947500], ['2001-08', 167940000], ['2002-01', 222000750],
  ['2002-07', 250875000], ['2003-01', 306000000], ['2004-01', 423000000], ['2004-07', 444150000], ['2005-01', 488.7], ['2006-01', 531],
  ['2007-01', 562.5], ['2007-07', 585], ['2008-01', 608.4], ['2008-07', 638.7], ['2009-01', 666], ['2009-07', 693], ['2010-01', 729], ['2010-07', 760.5],
];
const BAKANLIK: Kaynak = { ad: 'Bakanlık asgari ücret tablosu', url: 'https://www.aile.gov.tr/media/35831/yillar-itibariyle-gunluk-ve-aylik-asgari-ucretler.pdf' };
function fiyat(yil: number, baslik: string, metin: string, ekSatir: Satir[] = [], ek: Kaynak[] = []): Bolum {
  const birim = yil < 2005 || yil > 2008 ? 'lira' : 'YTL';
  const onceki = UCRET.filter(([t]) => t < `${yil}-01`).at(-1)!;
  const yeniler = UCRET.filter(([t]) => t.startsWith(String(yil)));
  const satirlar: Satir[] = [];
  if (yeniler[0]?.[0] !== `${yil}-01`) satirlar.push({ ad: 'Asgari ücret, yılbaşında', deger: `${sayi(onceki[1])} lira`, not: 'aylık brüt' });
  for (const [t, n] of yeniler) satirlar.push({ ad: `Asgari ücret, 1 ${AYLAR[+t.slice(5) - 1]}`, deger: `${para(n)} ${birim}`, not: 'aylık brüt' });
  const son = yeniler.at(-1) ?? onceki;
  if (yil < 2005) satirlar.push({ ad: 'Altı sıfır silinince', deger: `${(son[1] / 1e6).toLocaleString('tr-TR', { maximumSignificantDigits: 3 })} lira`, not: '2005’te paradan altı sıfır atıldı' });
  return { cekim: 'fiyat', konu: 'Para', baslik, metin, satirlar: [...satirlar, ...ekSatir], kaynaklar: [BAKANLIK, ...ek] };
}

/* ---- Paylaşım kartı ---- */

export interface KartSatiri { ad: string; deger: string; not?: string }
export function kartOzeti(yil: number): KartSatiri[] {
  const s = SAYIM[yil];
  const sayim = s ? s[0] + s[1] : ({ 1990: 56473035, 1997: 62865574 } as Record<number, number>)[yil];
  const y = YARISMA[yil];
  const ucret = UCRET.filter(([t]) => t <= `${yil}-12`).at(-1)![1];
  return [
    sayim ? { ad: 'Nüfus', deger: sayi(sayim) } : { ad: 'Nüfus', deger: `${sayi(TAHMIN[yil] / 1e6, 1)} milyon`, not: 'yıl ortası tahmini' },
    { ad: 'Lig şampiyonu', deger: SEZON[yil][0] },
    y ? { ad: 'Eurovision', deger: `“${y[3]}”`, not: `${y[2]}, ${y[4]}. sıra` } : { ad: 'Eurovision', deger: 'O yıl yoktuk' },
    { ad: 'Asgari ücret', deger: `${para(ucret)} ${yil >= 2005 && yil <= 2008 ? 'YTL' : 'lira'}`, not: 'yıl sonunda, aylık brüt' },
  ];
}

/* ---- Yılı birleştiren kalıp ---- */

type Gun = [gun: string, olay: string];
type Kisi = [gun: string, ad: string, kim: string];
export interface Ozet {
  yonetim: [baslik: string, metin: string];
  tv: [baslik: string, metin: string, ...kaynaklar: Kaynak[]];
  /** Televizyon bölümünde ekranda "YENİ KANAL" yazsın. */
  yeniKanal?: boolean;
  muzik: [baslik: string, ek?: string];
  futbol: [metin: string, baslik?: string, ek?: Kaynak[]];
  fiyat: [baslik: string, metin: string, ekSatir?: Satir[], ek?: Kaynak[]];
  takvim: Gun[];
  kayip: Kisi[];
  kayipGiris?: string;
  yasit: Kisi[];
  kaynak?: Kaynak[];
}
export function kur(yil: number, o: Ozet): YilVerisi {
  const [tvBaslik, tvMetin, ...tvKaynak] = o.tv;
  return {
    yil, yeniKanal: o.yeniKanal,
    bolumler: [
      nufus(yil),
      {
        cekim: 'yonetim', konu: 'Yönetim', baslik: o.yonetim[0], metin: o.yonetim[1],
        satirlar: kisalt([...gorevliler(CUMHUR, yil, 'Cumhurbaşkanı').map(unvanDuzelt(yil)), ...gorevliler(BASBAKAN, yil, 'Başbakan')]),
        kaynaklar: [viki('Türkiye cumhurbaşkanları listesi'), viki('Türkiye başbakanları listesi')],
      },
      { cekim: 'televizyon', konu: 'Televizyon', baslik: tvBaslik, metin: tvMetin, kaynaklar: tvKaynak },
      muzik(yil, ...o.muzik), futbol(yil, ...o.futbol), fiyat(yil, ...o.fiyat),
    ],
    takvim: o.takvim.map(([gun, olay]) => ({ gun, olay })),
    kayiplar: { giris: o.kayipGiris ?? 'O yıl aramızdan ayrılanlardan bazıları.', kisiler: o.kayip.map(([gun, ad, kim]) => ({ gun, ad, kim })) },
    yasitlar: o.yasit.map(([gun, ad, kim]) => ({ gun, ad, kim })),
    kaynaklar: [kronoloji(yil), viki(String(yil)), wiki(`${yil} in Turkey`), { ad: 'Wikidata: doğum ve ölüm günleri', url: 'https://www.wikidata.org' }, ...(o.kaynak ?? [])],
  };
}
