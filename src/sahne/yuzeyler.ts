import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { doku, rastgele } from './dokular';

/** Kenarları birbirine oturan (döşenebilir) gürültü. */
function gurultu(tohum: number) {
  const r = rastgele(tohum);
  const t = Float32Array.from({ length: 4096 }, r);
  const al = (x: number, y: number, p: number, q: number) => t[((((x % p) + p) % p) * 57 + (((y % q) + q) % q) * 131) & 4095];
  return (x: number, y: number, p: number, q: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    let u = x - i;
    let v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const a = al(i, j, p, q);
    const b = al(i + 1, j, p, q);
    const c = al(i, j + 1, p, q);
    const d = al(i + 1, j + 1, p, q);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function piksel(w: number, h: number, renk: boolean, f: (u: number, v: number, yaz: (r: number, g: number, b: number) => void) => void) {
  const t = doku(w, h, (c) => {
    const im = c.createImageData(w, h);
    let k = 0;
    const yaz = (r: number, g: number, b: number) => {
      im.data[k] = r * 255;
      im.data[k + 1] = g * 255;
      im.data[k + 2] = b * 255;
      im.data[k + 3] = 255;
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) f(x / w, y / h, yaz);
    c.putImageData(im, 0, 0);
  }, renk);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Kalıptan çıkmış plastiğin ince pütürü. */
const putur = (() => {
  const n = gurultu(11);
  const t = piksel(256, 256, false, (u, v, y) => {
    const g = n(u * 110, v * 110, 110, 110) * 0.6 + n(u * 52, v * 52, 52, 52) * 0.4;
    y(g, g, g);
  });
  t.repeat.set(4, 4);
  return t;
})();

/** Parmak izi, toz ve silinme izleri: parlaklığı yer yer değiştirir. */
const leke = (() => {
  const n = gurultu(23);
  const r = rastgele(5);
  const t = piksel(512, 512, false, (u, v, y) => {
    const g = 0.7 + n(u * 5, v * 5, 5, 5) * 0.2 + n(u * 17, v * 17, 17, 17) * 0.12 + n(u * 150, v * 150, 150, 150) * 0.06;
    y(g, Math.min(1, g), g);
  });
  const c = (t.image as HTMLCanvasElement).getContext('2d')!;
  for (let i = 0; i < 90; i++) {
    const x = r() * 512;
    const y = r() * 512;
    const a = r() * 6.28;
    const l = 10 + r() * 60;
    c.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.2})`;
    c.lineWidth = 0.5 + r() * 0.8;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  return t;
})();

const seker = piksel(128, 128, false, (() => {
  const r = rastgele(3);
  return (_u: number, _v: number, y: (r: number, g: number, b: number) => void) => {
    const g = r();
    y(g, g, g);
  };
})());
seker.repeat.set(3, 3);

const karisim = (a: THREE.Color, b: THREE.Color, t: number) => [a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t] as const;

/** Damarı, gözeneği ve cilası olan ahşap. */
export function ahsap(acik: string, koyu: string, tohum: number, w = 1024, h = 512) {
  const n = gurultu(tohum);
  const srgb = (s: string) => new THREE.Color().setStyle(s, THREE.LinearSRGBColorSpace);
  const a = srgb(acik);
  const k = srgb(koyu);
  const yuk = new Float32Array(w * h);
  let i = 0;
  const map = piksel(w, h, true, (u, v, yaz) => {
    const kivrim = n(u * 3, v * 4, 3, 4) * 1.5 + n(u * 7, v * 11, 7, 11) * 0.45;
    const halka = Math.sin((v * 9 + kivrim * 1.5) * 6.2832) * 0.5 + 0.5;
    const lif = n(u * 14, v * 230, 14, 230);
    const lif2 = n(u * 5, v * 90, 5, 90);
    const goz = n(u * 46, v * 300 + 7, 46, 300);
    const gozenek = goz > 0.8 ? (goz - 0.8) * 4 : 0;
    const ton = n(u * 2, v * 3 + 5, 2, 3);
    const t = Math.min(1, Math.max(0, 0.1 + halka ** 2.2 * 0.38 + lif * 0.24 + lif2 * 0.22 + ton * 0.22 - 0.16 + gozenek * 0.5));
    yuk[i++] = 0.75 - gozenek * 0.7 - lif * 0.14;
    yaz(...karisim(a, k, t));
  });
  i = 0;
  const kabart = piksel(w, h, false, (_u, _v, yaz) => {
    const g = Math.max(0, yuk[i++]);
    yaz(g, g, g);
  });
  for (const t of [map, kabart]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, kabart };
}

/** Rulo boyalı sıva: hafif dalga, ince pütür ve ton farkı. */
export function siva() {
  const n = gurultu(41);
  // Eğik örneklenen iki katman, kare ızgara izini siler.
  const kabart = piksel(384, 384, false, (u, v, y) => {
    const g = n((u + v) * 24, (u - v) * 24, 24, 24) * 0.45 + n((u + 2 * v) * 41, (2 * u - v) * 41, 41, 41) * 0.35 + n(u * 128, v * 128, 128, 128) * 0.2;
    y(g, g, g);
  });
  const map = piksel(128, 128, true, (u, v, y) => {
    const g = 0.95 + n((u + v) * 3, (u - v) * 3, 3, 3) * 0.03 + n((u + 2 * v) * 2, (2 * u - v) * 2, 2, 2) * 0.03;
    y(g, g, g);
  });
  kabart.repeat.set(26, 13);
  map.repeat.set(7, 3.5);
  return { map, kabart };
}

/** Eşyanın masaya değdiği yerdeki yumuşak karartı. */
let temasDokusu: THREE.Texture | undefined;
export function temas(w: number, d: number, guc = 0.6) {
  temasDokusu ??= doku(128, 128, (c) => {
    c.filter = 'blur(9px)';
    c.fillStyle = '#000';
    c.fillRect(24, 24, 80, 80);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.6, d * 1.6),
    new THREE.MeshBasicMaterial({ map: temasDokusu, transparent: true, opacity: guc, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.userData.golgesiz = true;
  return m;
}

/* ---- Malzemeler: hepsi iz ve pütürle gelir ---- */

export const std = (p: THREE.MeshStandardMaterialParameters) => {
  const metal = (p.metalness ?? 0) > 0.4;
  return new THREE.MeshStandardMaterial({
    roughnessMap: leke,
    ...(p.map || metal || p.bumpMap ? {} : { bumpMap: putur, bumpScale: 0.0032 }),
    ...p,
    roughness: Math.min(1, (p.roughness ?? 0.5) / 0.85),
  });
};
export const fiz = (p: THREE.MeshPhysicalMaterialParameters) =>
  new THREE.MeshPhysicalMaterial({ roughnessMap: leke, ...(p.clearcoat && !p.transparent ? { clearcoatRoughnessMap: leke } : {}), ...p });
export const sekerMalzemesi = () => std({ color: '#fbfaf5', roughness: 0.8, bumpMap: seker, bumpScale: 0.012 });

/** Yuvarlak köşeli kutu; doku ölçüsü kutunun boyundan bağımsızdır. */
export function kutuGeo(w: number, h: number, d: number, r: number) {
  const g = new RoundedBoxGeometry(w, h, d, 5, r);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const yuz = p.count / 6;
  for (let i = 0; i < p.count; i++) {
    const y = Math.floor(i / yuz);
    if (y < 2) uv.setXY(i, p.getZ(i) / 4, p.getY(i) / 4);
    else if (y < 4) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4);
    else uv.setXY(i, p.getX(i) / 4, p.getY(i) / 4);
  }
  return g;
}
