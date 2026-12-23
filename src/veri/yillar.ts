import type { Cekim } from '../sahne/sahne';
import { y1990 } from './1990';
import { seksenler } from './seksenler';
import { doksanlar } from './doksanlar';
import { ikibinler } from './ikibinler';

export const ILK = 1980;
export const SON = 2010;

export interface Kaynak { ad: string; url: string }
export interface Satir { ad: string; deger: string; not?: string }
export interface Bolum {
  cekim: Exclude<Cekim, 'acilis'>;
  konu: string;
  baslik: string;
  metin: string;
  /** Başlıktaki sayı yukarı doğru sayılarak gelsin. */
  say?: number;
  yuzde?: { dolu: number; doluAd: string; bosAd: string };
  satirlar?: Satir[];
  not?: string;
  kaynaklar: Kaynak[];
}
export interface YilVerisi {
  yil: number;
  /** Televizyon bölümünde ekranda "YENİ KANAL" yazar. */
  yeniKanal?: boolean;
  bolumler: Bolum[];
  takvim: { gun: string; olay: string }[];
  kayiplar?: { giris: string; kisiler: { gun: string; ad: string; kim: string }[] };
  yasitlar: { ad: string; kim: string; gun: string }[];
  kaynaklar: Kaynak[];
}

/** Hikâyesi doğrulanıp tamamlanan yıllar. */
export const HAZIR: Record<number, YilVerisi> = Object.fromEntries([...seksenler, y1990, ...doksanlar, ...ikibinler].map((v) => [v.yil, v]));
