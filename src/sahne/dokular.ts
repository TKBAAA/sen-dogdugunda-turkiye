import * as THREE from 'three';
import { macRenkleri } from '../veri/tablolar';
import { HAZIR } from '../veri/yillar';

type Ciz = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function doku(w: number, h: number, ciz: Ciz, renk = true) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  ciz(el.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(el);
  if (renk) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Her açılışta aynı görüntüyü veren rastgele sayı üreteci. */
export function rastgele(tohum: number) {
  let s = tohum;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Çay tabağının altındaki yuvarlak dantel. */
export const yuvarlakDantel = () =>
  doku(1024, 1024, (c, w) => {
    const R = w / 2;
    c.translate(R, R);
    c.strokeStyle = c.fillStyle = '#fffdf6';
    c.lineCap = 'round';
    const halka = (o: number, k: number) => {
      c.lineWidth = k;
      c.beginPath();
      c.arc(0, 0, R * o, 0, 6.2832);
      c.stroke();
    };
    const tekrar = (n: number, f: () => void) => {
      for (let i = 0; i < n; i++) {
        c.save();
        c.rotate((i / n) * 6.2832);
        f();
        c.restore();
      }
    };
    c.beginPath();
    c.arc(0, 0, R * 0.36, 0, 6.2832);
    c.fill();
    halka(0.42, 9);
    tekrar(48, () => {
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(R * 0.36, 0);
      c.lineTo(R * 0.42, R * 0.026);
      c.stroke();
    });
    tekrar(24, () => {
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(R * 0.53, 0, R * 0.105, R * 0.052, 0, 0, 6.2832);
      c.stroke();
      c.beginPath();
      c.arc(R * 0.53, 0, R * 0.022, 0, 6.2832);
      c.fill();
    });
    halka(0.645, 10);
    tekrar(72, () => {
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(R * 0.645, 0);
      c.lineTo(R * 0.74, R * 0.032);
      c.moveTo(R * 0.645, 0);
      c.lineTo(R * 0.74, -R * 0.032);
      c.stroke();
    });
    halka(0.745, 12);
    tekrar(24, () => {
      c.lineWidth = 10;
      c.beginPath();
      c.arc(R * 0.835, 0, R * 0.09, -1.75, 1.75);
      c.stroke();
      c.lineWidth = 6;
      c.beginPath();
      c.arc(R * 0.82, 0, R * 0.05, 0, 6.2832);
      c.stroke();
      c.beginPath();
      c.arc(R * 0.945, 0, R * 0.016, 0, 6.2832);
      c.fill();
    });
  });

/** Televizyonun üstünden sarkan üçgen uçlu fileli dantel. */
export const tvDanteli = (ucgen: boolean) =>
  doku(1024, 512, (c, w, h) => {
    const k = 16;
    c.fillStyle = c.strokeStyle = '#fffdf6';
    const sinir = (x: number) => (ucgen ? h * (0.16 + 0.78 * (1 - Math.abs(x / w - 0.5) * 2)) : h);
    c.lineWidth = 3.4;
    for (let x = 0; x < w; x += k) {
      for (let y = 0; y < h; y += k) {
        if (y + k > sinir(x + k / 2)) continue;
        c.strokeRect(x, y, k, k);
        const gx = Math.round((x - w / 2) / k);
        const gy = Math.round((y - h * 0.34) / k);
        const m = Math.abs(gx) + Math.abs(gy);
        const yan = Math.abs(((Math.abs(gx) + 9) % 18) - 9) + Math.abs(gy + 4);
        if (m === 7 || m === 6 || m < 3 || (Math.abs(gx) > 11 && yan < 3) || y < k) c.fillRect(x, y, k, k);
      }
    }
    if (ucgen) {
      c.lineWidth = 9;
      c.beginPath();
      for (let x = 0; x <= w; x += k * 2) c.arc(x, sinir(x) - k * 0.4, k * 0.85, 0, 3.14);
      c.stroke();
    }
  });

/** Kırmızı desenli klasik çay tabağı; u: çevre, v: merkezden kenara. */
export const tabakDeseni = () =>
  doku(2048, 256, (c, w, h) => {
    c.fillStyle = '#fbfaf6';
    c.fillRect(0, 0, w, h);
    const y = (v: number) => h * (1 - v);
    c.fillStyle = '#b8200f';
    const n = 16;
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * w;
      const en = w / n;
      c.beginPath();
      c.moveTo(x0 + en * 0.08, y(0.9));
      c.quadraticCurveTo(x0 + en * 0.5, y(0.46), x0 + en * 0.92, y(0.9));
      c.closePath();
      c.fill();
    }
    c.fillStyle = '#c99a3c';
    c.fillRect(0, y(0.965), w, h * 0.026);
  });

/** Hoparlörün delikli sacı; aynı çizim kabartma olarak da kullanılır. */
export const izgara = () => {
  const t = doku(256, 256, (c, w, h) => {
    c.fillStyle = '#7d8085';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#030303';
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        c.beginPath();
        c.arc(x * 16 + (y % 2 ? 12 : 4), y * 16 + 8, 5.4, 0, 6.2832);
        c.fill();
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** Kasetçaların ön paneli: baskılı yazılar ve oyuk kenarlarındaki karartı. */
export const kasetcalarYuzu = () =>
  doku(1810, 600, (c, w, h) => {
    c.fillStyle = '#26282c';
    c.fillRect(0, 0, w, h);
    const golge = (x: number, y: number, r0: number, r1: number) => {
      const g = c.createRadialGradient(x, y, r0, x, y, r1);
      g.addColorStop(0, 'rgba(0,0,0,.85)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(x - r1, y - r1, r1 * 2, r1 * 2);
    };
    golge(285, 300, 290, 345);
    golge(1525, 300, 290, 345);
    c.filter = 'blur(14px)';
    c.fillStyle = 'rgba(0,0,0,.8)';
    c.fillRect(625, 55, 560, 420);
    c.filter = 'none';
    c.strokeStyle = 'rgba(205,210,215,.55)';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(14, 14, w - 28, h - 28, 22);
    c.stroke();
    c.fillStyle = '#d6d9dc';
    c.textAlign = 'center';
    c.font = '700 26px "Inter Variable", sans-serif';
    c.fillText('SOL', 72, 566);
    c.fillText('SAĞ', w - 72, 566);
    c.font = '600 19px "Inter Variable", sans-serif';
    ['KAYIT', 'ÇAL', 'GERİ', 'İLERİ', 'DUR', 'BEKLE'].forEach((s, i) => c.fillText(s, 690 + i * 86, 586));
  });

/** Ekran camına vuran pencere yansıması. */
export const camYansimasi = () =>
  doku(512, 384, (c, w, h) => {
    c.filter = 'blur(5px)';
    c.save();
    c.transform(1, 0.1, -0.2, 1, 78, 10);
    const g = c.createLinearGradient(0, 30, 0, 230);
    g.addColorStop(0, 'rgba(255,255,255,.62)');
    g.addColorStop(1, 'rgba(255,255,255,.12)');
    c.fillStyle = g;
    for (const x of [0, 62]) for (const y of [0, 84]) c.fillRect(26 + x, 40 + y, 54, 74);
    c.restore();
    c.filter = 'blur(22px)';
    const k = c.createLinearGradient(w, 0, w * 0.62, h * 0.7);
    k.addColorStop(0, 'rgba(255,255,255,.3)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = k;
    c.fillRect(w * 0.45, 20, w * 0.5, h - 60);
  });

/** Çaydan süzülen ışığın masadaki izi. */
export const kizilIsik = () =>
  doku(128, 256, (c, w, h) => {
    c.filter = 'blur(10px)';
    const g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#8a1c04');
    g.addColorStop(0.45, '#a82c08');
    g.addColorStop(1, 'rgba(90,18,3,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(w / 2, h / 2, w * 0.24, h * 0.36, 0, 0, 6.2832);
    c.fill();
    c.fillStyle = 'rgba(235,120,45,.4)';
    c.beginPath();
    c.ellipse(w / 2, h * 0.5, w * 0.06, h * 0.26, 0, 0, 6.2832);
    c.fill();
  });

export const kasetEtiketi = (yazi: string, serit: string, zemin = '#f6f1e2') =>
  doku(768, 480, (c, w, h) => {
    c.fillStyle = '#23262a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = zemin;
    c.beginPath();
    c.roundRect(40, 34, w - 80, 318, 18);
    c.fill();
    c.fillStyle = serit;
    c.fillRect(40, 168, w - 80, 104);
    c.fillStyle = '#23262a';
    c.beginPath();
    c.roundRect(190, 178, w - 380, 84, 42);
    c.fill();
    for (const x of [252, w - 252]) {
      c.fillStyle = '#f2f2ee';
      c.beginPath();
      c.arc(x, 220, 32, 0, 6.2832);
      c.fill();
      c.fillStyle = '#23262a';
      c.beginPath();
      c.arc(x, 220, 17, 0, 6.2832);
      c.fill();
    }
    c.fillStyle = '#1c3d8f';
    c.font = '700 96px Caveat, cursive';
    c.textAlign = 'center';
    c.fillText(yazi, w / 2, 134);
    c.fillStyle = '#6a675c';
    c.font = '600 32px "Inter Variable", sans-serif';
    c.textAlign = 'left';
    c.fillText('A', 66, 326);
    c.textAlign = 'right';
    c.fillText('60 dk', w - 66, 326);
  });

export const kadranYazisi = () =>
  doku(512, 512, (c, w) => {
    const R = w / 2;
    c.fillStyle = '#f4f0e4';
    c.fillRect(0, 0, w, w);
    c.translate(R, R);
    c.fillStyle = '#1d1d1f';
    c.font = '700 50px "Inter Variable", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 10; i++) {
      const a = kadranAcisi(i);
      c.fillText(String((i + 1) % 10), Math.cos(a) * R * 0.7, -Math.sin(a) * R * 0.7);
    }
  });
export const kadranAcisi = (i: number) => 1.05 + i * 0.5;

export const lcd = () =>
  doku(336, 256, (c, w, h) => {
    c.fillStyle = '#a5bd3c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c1204';
    const p = 12;
    const kare = (x: number, y: number) => c.fillRect(x * p + 1, y * p + 1, p - 1, p - 1);
    for (let x = 1; x < 27; x++) kare(x, 3), kare(x, 19);
    for (let y = 3; y < 20; y++) kare(1, y), kare(26, y);
    const yilan: [number, number][] = [];
    for (let x = 5; x < 16; x++) yilan.push([x, 14]);
    for (let y = 8; y < 14; y++) yilan.push([15, y]);
    for (let x = 15; x < 20; x++) yilan.push([x, 8]);
    for (const [x, y] of yilan) kare(x, y);
    kare(23, 8);
    c.font = '700 26px "Inter Variable", monospace';
    c.fillText('0147', 14, 30);
  });

export const tusYazisi = (yazi: string) =>
  doku(128, 80, (c, w, h) => {
    c.fillStyle = '#e9edf2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1e2a44';
    c.font = '700 50px "Inter Variable", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(yazi, w / 2, h / 2 + 3);
  });

export type Yayin = 'test' | 'sari' | 'mac';

/** Televizyon ekranı: tek tuval, yayın değiştikçe yeniden çizilir. */
export class Ekran {
  readonly doku: THREE.CanvasTexture;
  private c: CanvasRenderingContext2D;
  private son = '';
  constructor() {
    this.doku = doku(640, 480, () => {});
    this.c = (this.doku.image as HTMLCanvasElement).getContext('2d')!;
  }
  goster(yayin: Yayin, renkli: boolean, yil: number) {
    const anahtar = yayin + renkli + (yayin === 'test' ? '' : yil);
    if (anahtar === this.son) return;
    this.son = anahtar;
    const c = this.c;
    const w = 640;
    const h = 480;
    c.save();
    c.globalAlpha = 1;
    c.filter = renkli ? 'none' : 'grayscale(1)';
    c.fillStyle = '#000';
    if (yayin === 'mac') this.mac(c, w, h, yil);
    else this.test(c, w, h, yayin === 'test' ? 'TEST YAYINI' : HAZIR[yil]?.yeniKanal ? 'YENİ KANAL' : 'BU AKŞAM');
    // Tüplü ekranda renkler yana taşar, kenarlar hafifçe parlar.
    c.filter = 'blur(2px)';
    c.globalAlpha = 0.55;
    c.drawImage(c.canvas, 3, 0);
    c.globalAlpha = 0.22;
    c.filter = 'blur(16px) brightness(1.5)';
    c.drawImage(c.canvas, 0, 0);
    c.globalAlpha = 1;
    c.filter = 'none';
    c.fillStyle = 'rgba(150,165,160,.1)';
    c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,.16)';
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.6);
    // Tüpün yuvarlak köşeleri ve kenar kararması
    const g = c.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, h * 0.84);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.72)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = '#000';
    c.beginPath();
    c.roundRect(4, 4, w - 8, h - 8, 62);
    c.fill();
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, w, h);
    c.restore();
    this.doku.needsUpdate = true;
  }
  private test(c: CanvasRenderingContext2D, w: number, h: number, yazi: string) {
    const renkler = ['#c4c6c4', '#bfb23a', '#3aa9b0', '#3d9c4c', '#a8449b', '#b23a2b', '#35469f'];
    renkler.forEach((r, i) => {
      c.fillStyle = r;
      c.fillRect((i * w) / 7, 0, w / 7 + 1, h * 0.72);
    });
    for (let i = 0; i < 8; i++) {
      const g = Math.round((i / 7) * 235);
      c.fillStyle = `rgb(${g},${g},${g})`;
      c.fillRect((i * w) / 8, h * 0.72, w / 8 + 1, h * 0.28);
    }
    c.fillStyle = '#101114';
    c.beginPath();
    c.roundRect(w * 0.2, h * 0.36, w * 0.6, h * 0.24, 14);
    c.fill();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 48px "Inter Variable", sans-serif';
    c.fillText(yazi, w / 2, h * 0.485);
  }
  private mac(c: CanvasRenderingContext2D, w: number, h: number, yil: number) {
    const [ev, konuk] = macRenkleri(yil);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#2f8f3c' : '#37a147';
      c.fillRect((i * w) / 10, 0, w / 10 + 1, h);
    }
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 6;
    c.strokeRect(44, 60, w - 88, h - 120);
    c.beginPath();
    c.moveTo(w / 2, 60);
    c.lineTo(w / 2, h - 60);
    c.stroke();
    c.beginPath();
    c.arc(w / 2, h / 2, 66, 0, 6.2832);
    c.stroke();
    c.strokeRect(44, 142, 92, 196);
    c.strokeRect(w - 136, 142, 92, 196);
    const nokta = (x: number, y: number, r: string, b = 11) => {
      c.fillStyle = r;
      c.beginPath();
      c.arc(x, y, b, 0, 6.2832);
      c.fill();
    };
    const oyuncu = (x: number, y: number, [ana, ikinci]: readonly [string, string]) => {
      nokta(x, y, ikinci, 13);
      nokta(x, y, ana, 9);
    };
    for (const [x, y] of [[90, 240], [190, 130], [200, 240], [186, 350], [300, 180], [330, 310], [430, 230], [470, 130], [480, 330]]) oyuncu(x, y, ev);
    for (const [x, y] of [[556, 240], [520, 170], [516, 296], [400, 150], [404, 350], [270, 250]]) oyuncu(x, y, konuk);
    nokta(500, 236, '#fff', 8);
  }
}
