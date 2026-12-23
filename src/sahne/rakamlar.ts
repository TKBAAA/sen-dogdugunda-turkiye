import * as THREE from 'three';

type N = [number, number];
const KALINLIK = 0.33;
const G = 0.8; // yarım genişlik
const U = 1.5; // yarım yükseklik

const yay = (x: number, y: number, rx: number, a0: number, a1: number, ry = rx): N[] => {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 12));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] as N;
  });
};
const alti: N[][] = [
  [[0.5, U], [0.02, 1.0], [-0.42, 0.42], [-0.7, -0.2], [-G, -0.68]],
  yay(0, -0.7, G, 180, 540),
];

/** Her rakam, yuvarlak uçlu boru çizgilerinden oluşur. */
const CIZGILER: Record<string, N[][]> = {
  '0': [[...yay(0, U - G, G, 0, 180), ...yay(0, -U + G, G, 180, 360), [G, U - G]]],
  '1': [[[-0.62, 0.86], [0.12, U]], [[0.12, U], [0.12, -U]]],
  '2': [[...yay(0, U - G, G, 172, -32), [-G, -U]], [[-G, -U], [G, -U]]],
  '3': [yay(-0.04, 0.76, 0.74, 150, -90), yay(-0.04, -0.72, 0.8, 90, -150)],
  '4': [[[0.22, U], [-0.9, -0.56]], [[-0.9, -0.56], [0.92, -0.56]], [[0.42, 0.3], [0.42, -U]]],
  '5': [[[0.68, U], [-0.56, U]], [[-0.56, U], [-0.68, 0.14]], yay(-0.02, -0.62, 0.88, 126, -146)],
  '6': alti,
  '7': [[[-G, U], [G, U]], [[G, U], [-0.26, -U]]],
  '8': [yay(0, 0.79, 0.7, -90, 270), yay(0, -0.71, 0.8, 90, 450)],
  '9': alti.map((s) => s.map(([x, y]) => [-x, -y] as N)),
};
const GENISLIK = (r: string) => (r === '1' ? 1.35 : 2.0) + 0.42;

class Yol extends THREE.Curve<THREE.Vector3> {
  private p: THREE.Vector3[];
  private u: number[] = [0];
  constructor(noktalar: N[]) {
    super();
    this.p = noktalar.map(([x, y]) => new THREE.Vector3(x, y, 0));
    for (let i = 1; i < this.p.length; i++) this.u.push(this.u[i - 1] + this.p[i].distanceTo(this.p[i - 1]));
  }
  override getPoint(t: number, hedef = new THREE.Vector3()) {
    const d = t * this.u[this.u.length - 1];
    let i = 1;
    while (i < this.u.length - 1 && this.u[i] < d) i++;
    return hedef.lerpVectors(this.p[i - 1], this.p[i], (d - this.u[i - 1]) / (this.u[i] - this.u[i - 1] || 1));
  }
}

function rakamModeli(r: string, malzeme: THREE.Material) {
  const g = new THREE.Group();
  const top = new THREE.SphereGeometry(KALINLIK, 28, 20);
  for (const cizgi of CIZGILER[r]) {
    let egri: THREE.Curve<THREE.Vector3> = new Yol(cizgi);
    if (r === '6' || r === '9') {
      if (cizgi.length === 5) egri = new THREE.CatmullRomCurve3(cizgi.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(egri, cizgi.length > 2 ? 96 : 2, KALINLIK, 28), malzeme));
    for (const t of [0, 1]) {
      const m = new THREE.Mesh(top, malzeme);
      m.position.copy(egri.getPoint(t));
      g.add(m);
    }
  }
  g.traverse((o) => (o.castShadow = o.receiveShadow = true));
  return g;
}

interface Hane { kok: THREE.Group; rakam: string; hedef: string; faz: number; x: number }

/** Duvardaki dev yıl; yıl değişince haneler tek tek döner. */
export class YilRakamlari extends THREE.Group {
  readonly malzeme = new THREE.MeshPhysicalMaterial({
    color: '#c0210d', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#ff3a16', emissiveIntensity: 0, shadowSide: THREE.FrontSide,
  });
  private kalip = new Map<string, THREE.Group>();
  private haneler: Hane[] = [];

  constructor(yil: number) {
    super();
    for (const r of '0123456789') this.kalip.set(r, rakamModeli(r, this.malzeme));
    for (const r of String(yil)) {
      const kok = new THREE.Group();
      kok.add(this.kalip.get(r)!.clone());
      this.add(kok);
      this.haneler.push({ kok, rakam: r, hedef: r, faz: 1, x: 0 });
    }
    this.diz();
    for (const h of this.haneler) h.kok.position.x = h.x;
  }
  private diz() {
    const en = this.haneler.map((h) => GENISLIK(h.hedef));
    let x = -en.reduce((a, b) => a + b, 0) / 2;
    this.haneler.forEach((h, i) => {
      h.x = x + en[i] / 2;
      x += en[i];
    });
  }
  goster(yil: number) {
    [...String(yil)].forEach((r, i) => {
      const h = this.haneler[i];
      if (h.hedef === r) return;
      h.hedef = r;
      if (h.faz >= 0.5) h.faz = Math.max(0, 1 - h.faz);
    });
    this.diz();
  }
  /** Hareket sürüyorsa true döner. */
  ilerle(dt: number, aninda: boolean) {
    let hareketli = false;
    for (const h of this.haneler) {
      const dx = h.x - h.kok.position.x;
      if (Math.abs(dx) > 0.002) {
        h.kok.position.x += aninda ? dx : dx * (1 - Math.exp(-14 * dt));
        hareketli = true;
      }
      if (h.faz >= 1 && h.rakam === h.hedef) continue;
      hareketli = true;
      h.faz = aninda ? 1 : Math.min(1, h.faz + dt / 0.36);
      if (h.faz >= 0.5 && h.rakam !== h.hedef) {
        h.rakam = h.hedef;
        h.kok.clear();
        h.kok.add(this.kalip.get(h.rakam)!.clone());
      }
      const a = h.faz < 0.5 ? h.faz * 2 : (1 - h.faz) * 2;
      const yumusak = a * a * (3 - 2 * a);
      h.kok.rotation.x = (h.faz < 0.5 ? -1 : 1) * yumusak * Math.PI * 0.5;
      h.kok.scale.setScalar(1 - yumusak * 0.25);
    }
    return hareketli;
  }
}
