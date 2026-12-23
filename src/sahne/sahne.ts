import * as THREE from 'three';
import { Ekran, type Yayin } from './dokular';
import { ahsap, kutuGeo, siva, std } from './yuzeyler';
import { YilRakamlari } from './rakamlar';
import * as E from './esyalar';

export type Cekim = 'acilis' | 'nufus' | 'yonetim' | 'televizyon' | 'muzik' | 'futbol' | 'fiyat';
export type Devir = 80 | 90 | 0;
export const devirBul = (yil: number): Devir => (yil < 1990 ? 80 : yil < 2000 ? 90 : 0);

/** Kameranın baktığı eşya, bakış noktası ve konumu (eşyaya göre). */
const CEKIMLER: Record<Cekim, { esya: 'orta' | 'tv' | 'sag' | 'cay'; bak: [number, number, number]; yer: [number, number, number] }> = {
  acilis: { esya: 'orta', bak: [0, 2.6, 0], yer: [0, 4.7, 16.6] },
  nufus: { esya: 'orta', bak: [0, 2.9, -1], yer: [-4.5, 4.6, 19] },
  yonetim: { esya: 'orta', bak: [0, 2.9, -1.4], yer: [6.5, 2.2, 15.5] },
  televizyon: { esya: 'tv', bak: [0, 1.75, 0.4], yer: [1.6, 2.4, 11.2] },
  muzik: { esya: 'sag', bak: [-0.1, 1.05, 0.5], yer: [-1.0, 2.6, 11.0] },
  futbol: { esya: 'tv', bak: [-0.2, 1.65, 0.5], yer: [-0.6, 1.9, 9.6] },
  fiyat: { esya: 'cay', bak: [0, 1.0, 0], yer: [-2.7, 1.9, 6.6] },
};
const YAYIN: Partial<Record<Cekim, Yayin>> = { televizyon: 'sari', futbol: 'mac' };

const DUVAR: Record<Devir, { gunduz: string; aksam: string }> = {
  80: { gunduz: '#d2bb82', aksam: '#6a6048' },
  90: { gunduz: '#86c8bd', aksam: '#2c7270' },
  0: { gunduz: '#a4bbe2', aksam: '#3c5596' },
};

const sonum = (hiz: number, dt: number) => 1 - Math.exp(-hiz * dt);
const sinirla = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const geriYay = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

function ortam(cizici: THREE.WebGLRenderer, aksam: boolean) {
  const s = new THREE.Scene();
  const panel = (renk: string, guc: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(renk).multiplyScalar(guc), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  s.background = new THREE.Color(aksam ? '#141012' : '#77736c');
  if (aksam) {
    panel('#ffb36b', 9, 4, 5, 9, 5, 5);
    panel('#5c7cff', 1.6, 7, 6, -10, 5, 3);
    panel('#ffcf9a', 1.2, 16, 4, 0, 9, 2);
  } else {
    // Solda dört gözlü pencere, sağda yumuşak dolgu
    for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) panel('#fff6e6', 9, 3, 3.6, -9 + a * 0.4, 2.2 + b * 4, 5.5 + a * 1.8);
    panel('#ffffff', 1.8, 9, 7, 10, 4, 5);
    panel('#ffffff', 1.9, 16, 8, 0, 11, 2);
    panel('#8a5a36', 0.6, 22, 14, 0, -6, 0);
  }
  const p = new THREE.PMREMGenerator(cizici);
  const t = p.fromScene(s, 0.012).texture;
  p.dispose();
  return t;
}

interface Takim { parcalar: THREE.Object3D[]; oran: number; yerlestir: (s: number) => void }

export class Sahne {
  private cizici: THREE.WebGLRenderer;
  private sahne = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(29, 1, 0.5, 120);
  private rakam: YilRakamlari;
  private cay = new E.Cay();
  private ekran = new Ekran();
  private takim: Partial<Record<Devir, Takim>> = {};
  private devir: Devir;
  private duvar = new THREE.MeshLambertMaterial();
  private duvarHedef = new THREE.Color();
  private gunes = new THREE.DirectionalLight('#fff0d8', 3.4);
  private lamba = new THREE.SpotLight('#ffbd8a', 0, 0, 0.72, 0.85, 1.1);
  private dolgu = new THREE.HemisphereLight('#ffffff', '#c9b8ac', 0.5);
  private ortamlar: Partial<Record<'gunduz' | 'aksam', THREE.Texture>> = {};
  private aksam = false;
  private cekimAdi: Cekim = 'acilis';
  private yil: number;
  private yer = new THREE.Vector3();
  private bak = new THREE.Vector3();
  private kayma = new THREE.Vector2();
  private s = 1;
  private en = 1;
  private boy = 1;
  private cevir = { x: 0, y: 0, tutuluyor: false, px: 0, py: 0 };
  private isaretci = new THREE.Vector2();
  private kare = 0;
  private son = 0;
  private durgun = 0;
  private olcumBasi = Infinity;
  private sonX = 0;
  private calisiyor = false;
  private kirli = 3;
  private fotografta = false;
  private hizOlcum = { n: 0, t: 0, adim: 0 };

  constructor(private tuval: HTMLCanvasElement, yil: number, private sakin: boolean, aksam: boolean) {
    this.yil = yil;
    this.devir = devirBul(yil);
    const c = (this.cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: 'high-performance' }));
    c.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    c.toneMapping = THREE.NeutralToneMapping;
    c.toneMappingExposure = 1;
    c.shadowMap.enabled = true;
    c.shadowMap.type = THREE.PCFShadowMap;
    c.shadowMap.autoUpdate = false;
    c.debug.checkShaderErrors = location.search.includes('denetle');

    const duvar = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), this.duvar);
    duvar.position.set(0, 12, -3.1);
    duvar.receiveShadow = true;
    this.sahne.add(duvar);
    const boya = siva();
    Object.assign(this.duvar, { map: boya.map, bumpMap: boya.kabart, bumpScale: 0.012 });
    const agac = ahsap('#a2683a', '#43230f', 7);
    for (const t of [agac.map, agac.kabart]) t.repeat.set(0.42, 0.62);
    const masa = new THREE.Mesh(
      kutuGeo(34, 0.42, 7.6, 0.09),
      std({ map: agac.map, bumpMap: agac.kabart, bumpScale: 0.01, roughness: 0.42 }),
    );
    masa.position.set(0, -0.21, 0.65);
    masa.castShadow = masa.receiveShadow = true;
    this.sahne.add(masa);

    this.rakam = new YilRakamlari(yil);
    this.sahne.add(this.rakam, this.cay);
    this.takimGetir(this.devir).oran = 1;
    this.isiklar();
    this.tema(aksam, true);
    this.boyutla();
    this.kameraHedef(this.yer, this.bak, this.kayma);

    new ResizeObserver(() => this.boyutla()).observe(tuval);
    this.surukleme();
    tuval.addEventListener('webglcontextlost', (e) => e.preventDefault());
  }

  /** Bir on yılın eşyalarını ilk istendiğinde kurar. */
  private takimGetir(d: Devir): Takim {
    const var_ = this.takim[d];
    if (var_) return var_;
    const tv = E.televizyon(this.ekran, d);
    tv.rotation.y = 0.2;
    const parcalar: THREE.Object3D[] = [tv];
    let yan: (s: number) => void;
    if (d === 80) {
      const tel = E.cevirmeliTelefon();
      tel.rotation.y = -0.32;
      tel.scale.setScalar(1.12);
      parcalar.push(tel);
      yan = (s) => tel.position.set(3.55 * s, 0, 0.1);
    } else if (d === 90) {
      const kc = E.kasetcalar();
      const kas = E.kasetler();
      kc.rotation.y = -0.2;
      kas.rotation.y = -0.12;
      parcalar.push(kc, kas);
      yan = (s) => {
        kc.position.set(3.75 * s, 0, -0.85);
        kas.position.set(3.35 * s + 0.1, 0, 1.5);
      };
    } else {
      const cep = E.tusluTelefon();
      const cd = E.cdler();
      cep.rotation.set(-0.2, -0.28, 0);
      cd.rotation.y = -0.16;
      parcalar.push(cep, cd);
      yan = (s) => {
        cep.position.set(2.75 * s, 0.05, 0.55);
        cd.position.set(4.6 * s, 0, 0.15);
      };
    }
    const t: Takim = {
      parcalar,
      oran: 0,
      yerlestir: (s) => {
        tv.position.set(-3.85 * s, 0, -0.75);
        yan(s);
      },
    };
    for (const p of parcalar) p.visible = false;
    t.yerlestir(this.s);
    this.sahne.add(...parcalar);
    this.takim[d] = t;
    return t;
  }

  /** İlk kareyi arayüzü kilitlemeden hazırlar, sonra diğer on yılları boş zamanda yükler. */
  async hazirla() {
    await this.cizici.compileAsync(this.sahne, this.kamera);
    this.adim(0);
    const bosta = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
    // Açılıştaki yükleme, cihazın gerçek hızını yanıltmasın.
    this.olcumBasi = performance.now() + 6000;
    const sira = ([80, 90, 0] as const).filter((d) => !this.takim[d]);
    const sonraki = () => {
      const d = sira.shift();
      if (d === undefined) return;
      this.takimGetir(d);
      void this.cizici.compileAsync(this.sahne, this.kamera).then(() => bosta(sonraki));
    };
    setTimeout(() => bosta(sonraki), 900);
  }

  private isiklar() {
    const g = this.gunes;
    g.position.set(-9.5, 11, 14);
    g.target.position.set(0, 2, -1);
    g.castShadow = true;
    g.shadow.mapSize.set(2048, 2048);
    Object.assign(g.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 45 });
    g.shadow.bias = -0.0004;
    g.shadow.normalBias = 0.06;
    g.shadow.radius = 5;
    this.sahne.add(g, g.target);

    // Görünmeyen pencere çerçevesi: yalnızca duvara gölgesi düşer.
    const pencere = new THREE.Group();
    const gizli = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    const p = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gizli);
      m.position.set(x, y, 0);
      m.castShadow = true;
      pencere.add(m);
    };
    p(0.34, 14, -0.4, 0);
    p(0.34, 14, 5.4, 0);
    p(0.34, 14, -6.2, 0);
    p(26, 0.34, 0, 1.7);
    p(12, 24, -15.2, 0);
    p(12, 24, 15.6, 0);
    pencere.position.copy(g.position).lerp(g.target.position, 0.22);
    pencere.lookAt(g.target.position);
    this.sahne.add(pencere);

    const l = this.lamba;
    l.position.set(8.5, 9.5, 9);
    l.target.position.set(-0.6, 1.4, -1);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    l.shadow.radius = 6;
    this.sahne.add(l, l.target, this.dolgu);
  }

  /* ---- Dışarıdan çağrılanlar ---- */

  yilGoster(yil: number) {
    if (yil === this.yil) return;
    this.yil = yil;
    this.devir = devirBul(yil);
    this.takimGetir(this.devir);
    this.rakam.goster(yil);
    this.renkleriGuncelle();
    this.kirli = 3;
  }
  cekim(ad: Cekim) {
    if (ad === this.cekimAdi) return;
    this.cekimAdi = ad;
    this.renkleriGuncelle();
    this.kirli = 3;
  }
  tema(aksam: boolean, ilk = false) {
    this.aksam = aksam;
    this.sahne.environment = this.ortamlar[aksam ? 'aksam' : 'gunduz'] ??= ortam(this.cizici, aksam);
    this.sahne.environmentIntensity = aksam ? 0.62 : 0.6;
    E.pencereYansimasi.opacity = aksam ? 0 : 0.5;
    if (aksam) this.cay.isikYonu(-0.67, -0.74, 0.2);
    else this.cay.isikYonu(0.53, -0.85, 0.5);
    this.cay.buharGucu(aksam ? 0.42 : 0.62);
    this.renkleriGuncelle();
    // Yalnızca o anki ortamın ışıkları açık kalsın: her ışık çizimi yavaşlatır.
    this.gunes.visible = !aksam;
    this.lamba.visible = aksam;
    this.golgeYenile();
    if (ilk) this.duvar.color.copy(this.duvarHedef);
    this.kirli = 3;
  }
  private renkleriGuncelle() {
    const d = DUVAR[this.devir];
    this.duvarHedef.set(this.aksam ? d.aksam : d.gunduz);
    // Renkli yayın 1982'de haftada birkaç saatle başladı, 1984'te bütün güne yayıldı.
    const renkli = this.yil >= 1984 || (this.yil >= 1982 && this.cekimAdi === 'televizyon');
    this.ekran.goster(YAYIN[this.cekimAdi] ?? 'test', renkli, this.yil);
  }
  /** Açılış görüntüsünü istenen boyda çizip verir, sonra ekrandaki hâline döner. Arada ekran yenilenmez. */
  fotograf(en: number, boy: number, al: (tuval: HTMLCanvasElement) => void) {
    const once = { cekim: this.cekimAdi, oran: this.cizici.getPixelRatio(), yer: this.yer.clone(), bak: this.bak.clone(), kayma: this.kayma.clone(), x: this.cevir.x, y: this.cevir.y };
    try {
      this.fotografta = true;
      this.cekimAdi = 'acilis';
      this.renkleriGuncelle();
      this.cizici.setPixelRatio(1);
      this.boyutla(en, boy);
      this.cevir.x = this.cevir.y = 0;
      this.adim(0, true);
      al(this.tuval);
    } finally {
      this.fotografta = false;
      this.cekimAdi = once.cekim;
      this.renkleriGuncelle();
      this.cizici.setPixelRatio(once.oran);
      this.boyutla();
      this.yer.copy(once.yer);
      this.bak.copy(once.bak);
      this.kayma.copy(once.kayma);
      this.cevir.x = once.x;
      this.cevir.y = once.y;
      this.adim(0);
    }
  }
  calistir(acik: boolean) {
    if (acik === this.calisiyor) return;
    this.calisiyor = acik;
    if (acik) {
      this.son = performance.now();
      this.kare = requestAnimationFrame(this.dongu);
    } else cancelAnimationFrame(this.kare);
  }

  /* ---- Yerleşim ve kamera ---- */

  private boyutla(en = this.tuval.clientWidth || 1, boy = this.tuval.clientHeight || 1) {
    this.en = en;
    this.boy = boy;
    this.cizici.setSize(this.en, this.boy, false);
    this.kamera.aspect = this.en / this.boy;
    this.s = 0.56 + 0.44 * sinirla((this.kamera.aspect - 0.5) / 0.85, 0, 1);
    for (const t of Object.values(this.takim)) t.yerlestir(this.s);
    const olcek = 0.64 + 0.28 * ((this.s - 0.56) / 0.44);
    this.rakam.scale.setScalar(olcek);
    this.rakam.position.set(0, 3.98 + (1 - olcek) * 0.9, -2.35);
    this.cay.position.set(0, 0, 1.35);
    this.kirli = 3;
    this.golgeYenile();
  }
  private golgeYenile() {
    this.cizici.shadowMap.needsUpdate = true;
  }
  private kameraHedef(yer: THREE.Vector3, bak: THREE.Vector3, kayma: THREE.Vector2) {
    const c = CEKIMLER[this.cekimAdi];
    const a = this.kamera.aspect;
    const capa = new THREE.Vector3();
    if (c.esya === 'tv') capa.set(-3.85 * this.s, 0, -0.75);
    else if (c.esya === 'sag') capa.set(3.6 * this.s, 0, -0.2);
    else if (c.esya === 'cay') capa.copy(this.cay.position);
    const acilis = this.cekimAdi === 'acilis';
    const genis = c.esya === 'orta';
    const k = Math.max(1, (genis ? (acilis ? 0.98 : 1.0) : 0.98) / a);
    bak.set(...c.bak).add(capa);
    yer.set(...c.yer).sub(new THREE.Vector3(...c.bak)).multiplyScalar(k).add(bak);
    if (a < 1) yer.y = Math.max(yer.y, bak.y + 1);
    // Metnin durduğu tarafı boş bırakmak için sahneyi kaydır.
    if (this.fotografta) kayma.set(0, 0.1);
    else if (acilis) kayma.set(0, a < 1 ? 0.03 : 0.045);
    else if (this.en >= 860) kayma.set(genis ? -0.2 : -0.215, 0);
    else kayma.set(0, 0.24);
  }

  private surukleme() {
    const t = this.tuval;
    const c = this.cevir;
    t.addEventListener('pointerdown', (e) => {
      if (this.cekimAdi !== 'acilis') return;
      c.tutuluyor = true;
      c.px = e.clientX;
      c.py = e.clientY;
      t.setPointerCapture(e.pointerId);
      t.classList.add('tutuluyor');
    });
    t.addEventListener('pointermove', (e) => {
      if (!c.tutuluyor) return;
      c.x = sinirla(c.x - ((e.clientX - c.px) / this.en) * 1.9, -0.72, 0.72);
      c.y = sinirla(c.y + ((e.clientY - c.py) / this.boy) * 0.9, -0.12, 0.42);
      c.px = e.clientX;
      c.py = e.clientY;
      this.kirli = 3;
    });
    const birak = () => {
      c.tutuluyor = false;
      t.classList.remove('tutuluyor');
      this.kirli = 3;
    };
    t.addEventListener('pointerup', birak);
    t.addEventListener('pointercancel', birak);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.isaretci.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }

  /* ---- Çizim döngüsü ---- */

  private dongu = (simdi: number) => {
    if (!this.calisiyor) return;
    this.kare = requestAnimationFrame(this.dongu);
    const gercek = simdi - this.son;
    // Yalnızca buhar hareket ediyorken 30 kare yeterli; pil ve işlemci dinlenir.
    if (this.durgun > 20 && gercek < 30) return;
    this.son = simdi;
    const dt = Math.min(gercek / 1000, 0.05);
    this.kaliteAyarla(gercek);
    this.adim(dt);
  };

  /** Tek kare ilerletir ve çizer. */
  adim(dt: number, ani = this.sakin) {
    let golge = this.rakam.ilerle(dt, ani);

    for (const t of Object.values(this.takim)) {
      const hedef = t === this.takim[this.devir] ? 1 : 0;
      if (t.oran !== hedef) {
        t.oran = ani ? hedef : sinirla(t.oran + (hedef ? dt / 0.75 : -dt / 0.24), 0, 1);
        golge = true;
      }
      t.parcalar.forEach((p, i) => {
        const yerel = hedef ? sinirla(t.oran * 1.5 - 0.2 - i * 0.14, 0, 1) : t.oran;
        const o = t.oran === hedef ? hedef : hedef ? geriYay(yerel) : yerel;
        p.visible = o > 0.01;
        const taban = (p.userData.taban ??= p.scale.x || 1) as number;
        p.scale.setScalar(Math.max(0.001, o * taban));
      });
    }

    const f = ani ? 1 : sonum(4.5, dt);
    this.duvar.color.lerp(this.duvarHedef, f);
    this.cay.arkaPlan(this.duvar.color, this.aksam ? 1.1 : 1, this.aksam ? 0.62 : 1);
    const yakin = (a: number, b: number) => a + (b - a) * f;
    this.gunes.intensity = yakin(this.gunes.intensity, this.aksam ? 0 : 3.5);
    this.lamba.intensity = yakin(this.lamba.intensity, this.aksam ? 120 : 0);
    this.dolgu.intensity = yakin(this.dolgu.intensity, this.aksam ? 0.12 : 0.55);
    this.rakam.malzeme.emissiveIntensity = yakin(this.rakam.malzeme.emissiveIntensity, this.aksam ? 0.42 : 0);

    const yer = new THREE.Vector3();
    const bak = new THREE.Vector3();
    const kay = new THREE.Vector2();
    this.kameraHedef(yer, bak, kay);
    const k = ani ? 1 : sonum(3.4, dt);
    const uzaklik = this.yer.distanceTo(yer) + Math.abs(this.cevir.x) + Math.abs(this.isaretci.x - this.sonX);
    this.sonX = this.isaretci.x;
    this.durgun = uzaklik < 0.01 && !golge && !this.cevir.tutuluyor ? this.durgun + 1 : 0;
    this.yer.lerp(yer, k);
    this.bak.lerp(bak, k);
    this.kayma.lerp(kay, k);
    if (!this.cevir.tutuluyor) {
      const d = ani ? 1 : sonum(this.cekimAdi === 'acilis' ? 1.6 : 6, dt);
      this.cevir.x -= this.cevir.x * d;
      this.cevir.y -= this.cevir.y * d;
    }
    const ax = this.cevir.x + (ani ? 0 : this.isaretci.x * 0.035);
    const ay = this.cevir.y - (ani ? 0 : this.isaretci.y * 0.014);
    const v = this.yer.clone().sub(this.bak);
    const kure = new THREE.Spherical().setFromVector3(v);
    kure.theta += ax;
    kure.phi = sinirla(kure.phi - ay, 0.6, 1.53);
    this.kamera.position.setFromSpherical(kure).add(this.bak);
    this.kamera.lookAt(this.bak);
    this.kamera.setViewOffset(this.en, this.boy, this.kayma.x * this.en, this.kayma.y * this.boy, this.en, this.boy);

    if (!ani) this.cay.ilerle(dt, this.kamera);
    if (golge) this.golgeYenile();
    if (ani && !golge && this.kirli <= 0) return;
    this.kirli--;
    this.cizici.render(this.sahne, this.kamera);
  }

  private kaliteAyarla(ms: number) {
    const h = this.hizOlcum;
    if (ms > 250 || document.hidden || this.durgun > 20 || this.son < this.olcumBasi) return;
    h.n++;
    h.t += ms;
    if (h.n < 70) return;
    const ort = h.t / h.n;
    h.n = h.t = 0;
    if (ort < 27 || h.adim > 3) return;
    h.adim++;
    // Önce camın bulanıklığından vazgeç, yetmezse çözünürlüğü düşür.
    if (h.adim === 1) document.documentElement.classList.add('hafif');
    else this.cizici.setPixelRatio(Math.max(0.9, this.cizici.getPixelRatio() * 0.78));
    this.boyutla();
  }
}
