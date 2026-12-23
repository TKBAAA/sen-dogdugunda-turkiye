import * as THREE from 'three';
import * as D from './dokular';
import { ahsap, fiz, kutuGeo, sekerMalzemesi, std, temas } from './yuzeyler';

const V = THREE.Vector3;

function ekle<T extends THREE.Object3D>(g: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T {
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
const kutu = (w: number, h: number, d: number, r: number, m: THREE.Material | THREE.Material[]) =>
  new THREE.Mesh(kutuGeo(w, h, d, r), m);
const silindir = (r1: number, r2: number, h: number, m: THREE.Material, n = 48) =>
  new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), m);
/** Ekrana bakan disk. */
const disk = (r: number, kalin: number, m: THREE.Material, n = 48) => {
  const s = silindir(r, r, kalin, m, n);
  s.rotation.x = Math.PI / 2;
  return s;
};
const golge = (g: THREE.Object3D) => {
  g.traverse((o) => {
    if (o instanceof THREE.Mesh && !o.userData.golgesiz) o.castShadow = o.receiveShadow = true;
  });
  return g;
};
const cubuk = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
  const s = silindir(r, r, a.distanceTo(b), m, 14);
  s.position.lerpVectors(a, b, 0.5);
  s.quaternion.setFromUnitVectors(new V(0, 1, 0), b.clone().sub(a).normalize());
  return s;
};

const krom = std({ color: '#dfe2e6', metalness: 1, roughness: 0.18 });
const siyahPlastik = std({ color: '#1a1b1e', roughness: 0.48 });
const fircali = std({ color: '#c9ccd0', metalness: 1, roughness: 0.34 });

/** Köşeleri yuvarlatılmış düz levha; `delik` verilirse çerçeve olur. */
const levha = (w: number, h: number, kalin: number, r: number, m: THREE.Material, pah = 0, delik?: [number, number, number]) => {
  const yol = <T extends THREE.Path>(s: T, a: number, b: number, c: number) => {
    const x = a / 2;
    const y = b / 2;
    s.moveTo(-x + c, -y).lineTo(x - c, -y).quadraticCurveTo(x, -y, x, -y + c).lineTo(x, y - c).quadraticCurveTo(x, y, x - c, y);
    s.lineTo(-x + c, y).quadraticCurveTo(-x, y, -x, y - c).lineTo(-x, -y + c).quadraticCurveTo(-x, -y, -x + c, -y);
    return s;
  };
  const s = yol(new THREE.Shape(), w - pah * 2, h - pah * 2, r);
  if (delik) s.holes.push(yol(new THREE.Path(), delik[0] + pah * 2, delik[1] + pah * 2, delik[2]));
  const g = new THREE.ExtrudeGeometry(s, { depth: kalin - pah * 2, bevelEnabled: pah > 0, bevelSize: pah, bevelThickness: pah, bevelSegments: 5, curveSegments: 14 });
  g.translate(0, 0, -(kalin - pah * 2) / 2);
  return new THREE.Mesh(g, m);
};
/** Kenarı tırtıklı ayar düğmesi. */
const tirtikli = (r: number, h: number, m: THREE.Material) => {
  const s = new THREE.Shape();
  const n = 44;
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const k = i % 2 ? r : r * 0.95;
    if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    else s.moveTo(k, 0);
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), m));
  const kapak = disk(r * 0.78, 0.012, fircali);
  ekle(g, kapak, 0, 0, h + 0.014);
  ekle(g, kutu(0.02, r * 0.5, 0.012, 0.004, siyahPlastik), 0, r * 0.48, h + 0.02);
  return g;
};
const vida = (r = 0.045) => {
  const g = new THREE.Group();
  g.add(disk(r, 0.02, krom, 20));
  for (const a of [0.5, 2.07]) ekle(g, kutu(r * 1.4, r * 0.26, 0.006, 0.002, siyahPlastik), 0, 0, 0.0095).rotation.z = a;
  return g;
};
/** İç içe geçen boğumlu anten. */
const teleskop = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const g = new THREE.Group();
  const n = 4;
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(b, i / n);
    const q = a.clone().lerp(b, (i + 1) / n);
    g.add(cubuk(p, q, r * (1 - i * 0.19), krom));
    const halka = new THREE.Mesh(new THREE.SphereGeometry(r * (1.22 - i * 0.19), 14, 10), krom);
    halka.position.copy(p);
    g.add(halka);
  }
  const uc = new THREE.Mesh(new THREE.SphereGeometry(r * 1.9, 18, 14), krom);
  uc.position.copy(b);
  g.add(uc);
  return g;
};

/* ---------- Çay ---------- */

const pro = (n: [number, number][]) => new THREE.SplineCurve(n.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(56);

export class Cay extends THREE.Group {
  private zaman = { value: 0 };
  private buhar: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private sivi: THREE.Mesh;
  private kizil: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private siviRenk = { duvar: { value: new THREE.Color() }, masa: { value: new THREE.Color('#7b4a26') }, isik: { value: 1 }, yogun: { value: 1 } };

  constructor() {
    super();
    const dantel = new THREE.Mesh(
      new THREE.CircleGeometry(1.95, 72),
      std({ map: D.yuvarlakDantel(), transparent: true, alphaTest: 0.3, roughness: 0.95 }),
    );
    dantel.rotation.x = -Math.PI / 2;
    dantel.receiveShadow = true;
    ekle(this, dantel, 0, 0.012, 0);

    const porselen = fiz({ map: D.tabakDeseni(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
    const tabak = new THREE.Mesh(
      new THREE.LatheGeometry(pro([[0.001, 0.07], [0.46, 0.075], [0.62, 0.1], [0.92, 0.19], [1.18, 0.27], [1.24, 0.3]]), 96),
      porselen,
    );
    tabak.castShadow = tabak.receiveShadow = true;
    this.add(tabak);
    const altlik = silindir(0.5, 0.46, 0.07, std({ color: '#f7f5f0', roughness: 0.35 }));
    ekle(this, altlik, 0, 0.045, 0).castShadow = true;

    // İnce belli bardak: dıştaki cam yansıma katmanı, içteki çay ise ışığı kıran sıvı.
    const dis: [number, number][] = [
      [0.001, 0.1], [0.36, 0.1], [0.42, 0.16], [0.47, 0.36], [0.5, 0.58], [0.465, 0.86], [0.39, 1.12], [0.365, 1.32], [0.4, 1.56], [0.475, 1.82], [0.515, 1.98],
    ];
    const disG = new THREE.LatheGeometry(pro(dis), 96);
    const icNokta: [number, number][] = [
      [0.001, 0.2], [0.32, 0.21], [0.395, 0.28], [0.43, 0.42], [0.455, 0.58], [0.42, 0.86], [0.348, 1.12], [0.325, 1.32], [0.355, 1.54], [0.392, 1.68],
    ];
    this.sivi = new THREE.Mesh(
      new THREE.LatheGeometry([...pro(icNokta), new THREE.Vector2(0.0001, 1.682)], 96),
      new THREE.ShaderMaterial({
        uniforms: this.siviRenk,
        vertexShader: `varying vec3 vN; varying vec3 vB; varying float vY;
          void main(){ vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*normal); vB = w.xyz-cameraPosition; vY = position.y; gl_Position = projectionMatrix*viewMatrix*w; }`,
        // Işık çayın içinden geçtikçe koyulaşır: ortası tavşan kanı, ince kenarı kehribar.
        fragmentShader: `uniform vec3 duvar; uniform vec3 masa; uniform float isik; uniform float yogun; varying vec3 vN; varying vec3 vB; varying float vY;
          void main(){
            vec3 n = normalize(vN); vec3 v = normalize(vB);
            float c = abs(dot(n,v));
            float kalin = yogun*.95*(.14+1.3*pow(c,1.7));
            vec3 arka = mix(masa*1.4, duvar, smoothstep(.62,1.02,vY));
            arka = mix(vec3(.95,.9,.84)*isik, arka, smoothstep(.2,.62,vY));
            arka *= .82+.36*smoothstep(-.7,.7,refract(v,n,.746).x);
            vec3 renk = arka*exp(-vec3(1.49,8.8,14.5)*kalin);
            renk += vec3(.05,.004,.0)*isik*(1.-c);
            gl_FragColor = vec4(renk,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.sivi.castShadow = true;
    this.add(this.sivi);

    const kenar = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix*p; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main(){ float f = pow(1.-abs(dot(normalize(vN),normalize(vV))), 2.6); gl_FragColor = vec4(vec3(.16,.23,.22), f*.55); 
        #include <colorspace_fragment>
        }`,
    });
    const camKenar = new THREE.Mesh(disG, kenar);
    camKenar.renderOrder = 3;
    this.add(camKenar);
    const parlak = new THREE.Mesh(
      disG,
      fiz({ color: '#000', roughness: 0.02, metalness: 0, specularIntensity: 1, ior: 1.7, clearcoat: 1, clearcoatRoughness: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    parlak.renderOrder = 4;
    this.add(parlak);
    const agiz = new THREE.Mesh(new THREE.TorusGeometry(0.513, 0.016, 12, 96), fiz({ color: '#eef4f2', roughness: 0.05, transparent: true, opacity: 0.62, clearcoat: 1 }));
    agiz.rotation.x = Math.PI / 2;
    agiz.renderOrder = 5;
    ekle(this, agiz, 0, 1.985, 0);

    ekle(this, temas(2.1, 2.1, 0.55), 0, 0.014, 0).renderOrder = 1;
    // Işık çayın içinden geçince gölgenin ortasına düşen kızıl parıltı
    this.kizil = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.9),
      new THREE.MeshBasicMaterial({ map: D.kizilIsik(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.kizil.rotation.order = 'YXZ';
    this.kizil.rotation.x = -Math.PI / 2;
    this.kizil.renderOrder = 2;
    this.add(this.kizil);
    // Yüzeye toplanan birkaç kabarcık
    const kabarcik = fiz({ color: '#e9a46a', roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1 });
    for (const [a, r, b] of [[0.4, 0.36, 0.017], [0.55, 0.355, 0.012], [0.3, 0.35, 0.011], [2.6, 0.36, 0.014], [2.75, 0.352, 0.01], [4.4, 0.36, 0.013]])
      ekle(this, new THREE.Mesh(new THREE.SphereGeometry(b, 12, 8), kabarcik), Math.cos(a) * r, 1.686, Math.sin(a) * r);

    // Kaşık ve kesme şekerler
    const kasik = new THREE.Group();
    const sap = new THREE.CatmullRomCurve3([new V(0.05, 0.05, 0), new V(0.55, 0.13, 0), new V(1.0, 0.13, 0), new V(1.42, 0.04, 0)]);
    const sapM = new THREE.Mesh(new THREE.TubeGeometry(sap, 40, 0.035, 12), krom);
    sapM.scale.z = 1.6;
    kasik.add(sapM);
    const sapUcu = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), krom);
    sapUcu.scale.set(1.6, 0.62, 1.5);
    ekle(kasik, sapUcu, 1.42, 0.04, 0);
    // İçi çukur kaşık ucu
    const kase = krom.clone();
    kase.side = THREE.DoubleSide;
    const uc = new THREE.Mesh(new THREE.SphereGeometry(0.18, 40, 20, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48), kase);
    uc.scale.set(1.4, 0.42, 0.92);
    ekle(kasik, uc, -0.12, 0.05, 0);
    kasik.position.set(-0.45, 0.3, 0.82);
    kasik.rotation.y = 0.12;
    this.add(golge(kasik));
    const seker = sekerMalzemesi();
    const s1 = kutu(0.27, 0.19, 0.27, 0.025, seker);
    s1.rotation.set(0.06, 0.5, -0.2);
    ekle(this, golge(s1), 0.83, 0.32, 0.2);
    const s2 = kutu(0.27, 0.19, 0.27, 0.025, seker);
    s2.rotation.set(-0.1, -0.2, -0.24);
    ekle(this, golge(s2), 0.84, 0.33, -0.2);

    this.buhar = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 2.7),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { t: this.zaman, guc: { value: 0.5 } },
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: `varying vec2 vU; uniform float t; uniform float guc;
          float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
          float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
          float fb(vec2 p){ return n(p)*.55+n(p*2.1+4.)*.3+n(p*4.3+9.)*.15; }
          void main(){
            vec2 p = vU; 
            float sap = (fb(vec2(p.y*1.7 - t*.22, 3.))-.5)*.62*p.y;
            float x = p.x-.5-sap;
            float en = mix(.09,.25,p.y);
            float a = smoothstep(en,0.,abs(x));
            float d = fb(vec2(x*7.+sap*3., p.y*3.1-t*.42));
            a *= smoothstep(.34,.78,d)*smoothstep(0.,.12,p.y)*smoothstep(1.,.35,p.y);
            gl_FragColor = vec4(vec3(1.), a*guc);
          }`,
      }),
    );
    this.buhar.renderOrder = 6;
    ekle(this, this.buhar, 0, 2.95, 0.05);
  }
  ilerle(dt: number, kamera: THREE.Camera) {
    this.zaman.value += dt;
    this.buhar.rotation.y = Math.atan2(kamera.position.x - this.position.x, kamera.position.z - this.position.z);
  }
  /** Güneş ya da lambanın yönüne göre kızıl parıltıyı çevirir. */
  isikYonu(x: number, z: number, guc: number) {
    const a = Math.atan2(-x, -z);
    this.kizil.rotation.y = a;
    this.kizil.position.set(x * 2.05, 0.02, z * 2.05);
    this.kizil.material.opacity = guc;
  }
  buharGucu(g: number) {
    this.buhar.material.uniforms.guc.value = g;
  }
  /** Çayın içinden görünen duvarın rengi ve ortamın aydınlığı. */
  arkaPlan(duvar: THREE.Color, isik: number, yogun: number) {
    this.siviRenk.yogun.value = yogun;
    this.siviRenk.duvar.value.copy(duvar).multiplyScalar(isik * 1.25);
    this.siviRenk.masa.value.set('#7b4a26').multiplyScalar(isik);
    this.siviRenk.isik.value = isik;
  }
}

/* ---------- Televizyon ---------- */

/** Ekran camındaki gündüz penceresi; akşam sahne bunu kısar. */
export const pencereYansimasi = new THREE.MeshBasicMaterial({ map: D.camYansimasi(), transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });

export function televizyon(ekran: D.Ekran, tur: 80 | 90 | 0) {
  const g = new THREE.Group();
  const ceviz = tur === 80 ? ahsap('#b5763c', '#4a2610', 21) : (null as never);
  ekle(g, temas(3.7, 1.9, 0.75), 0, 0.006, -0.35);
  const govde =
    tur === 80
      ? fiz({ map: ceviz.map, bumpMap: ceviz.kabart, bumpScale: 0.006, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.3 })
      : tur === 90
        ? std({ color: '#3d4147', roughness: 0.52 })
        : std({ color: '#c3c8ce', roughness: 0.32, metalness: 0.55 });
  ekle(g, kutu(3.7, 2.8, 1.3, tur === 80 ? 0.1 : 0.2, govde), 0, 1.55, 0);
  const arka = kutu(2.8, 2.1, 1.2, 0.24, siyahPlastik);
  ekle(g, arka, 0, 1.5, -1.1);
  for (const x of [-1.35, 1.35]) ekle(g, silindir(0.11, 0.08, 0.17, siyahPlastik, 24), x, 0.085, 0.25);

  const yan = tur !== 0;
  const ex = yan ? -0.36 : 0;
  const ey = tur === 0 ? 1.68 : 1.55;
  ekle(g, levha(2.78, 2.22, 0.06, 0.2, std({ color: '#08090a', roughness: 0.4 })), ex, ey, 0.64);
  // Ekranı içeri gömen pahlı çerçeve
  ekle(g, levha(2.84, 2.28, 0.17, 0.22, std({ color: tur === 0 ? '#8f959c' : '#141517', roughness: 0.42 }), 0.045, [2.38, 1.8, 0.24]), ex, ey, 0.7);
  // Kasanın ön ve arka kapağının birleştiği ek yeri
  if (tur !== 80) ekle(g, levha(3.706, 2.806, 0.022, 0.2, std({ color: '#0a0b0c', roughness: 0.9 })), 0, 1.55, 0.34);
  for (const x of [-1.72, 1.72]) if (tur === 90) ekle(g, vida(), x, 0.28, 0.655);
  const cam = new THREE.PlaneGeometry(2.52, 1.93, 28, 22);
  const p = cam.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.13 * (1 - (p.getX(i) / 1.26) ** 2 * 0.5 - (p.getY(i) / 0.965) ** 2 * 0.5));
  cam.computeVertexNormals();
  const tup = new THREE.Mesh(cam, fiz({ color: '#050505', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#fff', emissiveMap: ekran.doku, emissiveIntensity: 0.8 }));
  tup.userData.golgesiz = true;
  ekle(g, tup, ex, ey, 0.675);
  const yansima = new THREE.Mesh(cam, pencereYansimasi);
  yansima.userData.golgesiz = true;
  ekle(g, yansima, ex, ey, 0.679);

  if (tur === 80) {
    for (const [y, r] of [[2.35, 0.25], [1.66, 0.25]] as const) {
      ekle(g, disk(r + 0.05, 0.05, std({ color: '#d9cba4', roughness: 0.4 })), 1.42, y, 0.66);
      ekle(g, tirtikli(r, 0.2, siyahPlastik), 1.42, y, 0.68).rotation.z = y;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ekle(g, disk(0.011, 0.01, siyahPlastik, 10), 1.42 + Math.cos(a) * (r + 0.026), y + Math.sin(a) * (r + 0.026), 0.688);
      }
    }
    for (let i = 0; i < 6; i++) ekle(g, kutu(0.62, 0.035, 0.05, 0.015, siyahPlastik), 1.42, 1.14 - i * 0.1, 0.655);
  } else if (tur === 90) {
    for (let i = 0; i < 9; i++) ekle(g, kutu(0.48, 0.04, 0.05, 0.015, std({ color: '#0d0e10', roughness: 0.6 })), 1.42, 2.5 - i * 0.105, 0.65);
    for (let i = 0; i < 4; i++) ekle(g, kutu(0.36, 0.12, 0.08, 0.03, std({ color: '#3b3e44', roughness: 0.45 })), 1.42, 1.34 - i * 0.19, 0.66);
    ekle(g, disk(0.035, 0.05, std({ color: '#ff2a12', emissive: '#ff2a12', emissiveIntensity: 1.4 }), 20), 1.42, 0.46, 0.665);
  } else {
    for (let i = 0; i < 5; i++) ekle(g, disk(0.055, 0.05, std({ color: '#8e949c', roughness: 0.3, metalness: 0.6 }), 24), 0.5 + i * 0.2, 0.36, 0.66);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) ekle(g, kutu(0.045, 1.7, 0.04, 0.015, std({ color: '#8c9299', roughness: 0.4 })), s * (1.54 + i * 0.09), 1.68, 0.645);
  }

  if (tur !== 0) {
    const anten = new THREE.Group();
    ekle(anten, silindir(0.2, 0.26, 0.12, siyahPlastik), 0, 0.06, 0);
    for (const s of [-1, 1]) {
      const uc = new V(s * 1.12, 1.62, -0.1);
      anten.add(teleskop(new V(s * 0.05, 0.1, 0), uc, 0.026));
    }
    ekle(g, anten, 0.5, 2.96, -0.25);
    const kumas = (u: boolean) => std({ map: D.tvDanteli(u), color: '#f1e8d2', transparent: true, alphaTest: 0.3, roughness: 0.95, side: THREE.DoubleSide });
    const ust = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.2), kumas(false));
    ust.rotation.x = -Math.PI / 2;
    ekle(g, ust, -0.36, 2.965, 0.05);
    const on = new THREE.PlaneGeometry(2.3, 0.95, 46, 12);
    const q = on.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = 0.475 - q.getY(i);
      q.setZ(i, Math.min(0.2, y * 1.1) + Math.sin(q.getX(i) * 9) * 0.012 * y);
    }
    on.computeVertexNormals();
    ekle(g, new THREE.Mesh(on, kumas(true)), -0.36, 2.49, 0.66);
  }
  return golge(g);
}

/* ---------- 80'ler: çevirmeli telefon ---------- */

export function cevirmeliTelefon() {
  const g = new THREE.Group();
  const renk = fiz({ color: '#c4b999', roughness: 0.4, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  ekle(g, temas(2.1, 2.2, 0.75), 0, 0.006, 0.1);
  for (const x of [-0.8, 0.8]) for (const z of [-0.65, 0.9]) ekle(g, silindir(0.12, 0.13, 0.1, siyahPlastik, 24), x, 0.04, z);
  const s = new THREE.Shape();
  s.moveTo(-0.95, 0);
  s.lineTo(1.12, 0);
  s.quadraticCurveTo(1.2, 0.02, 1.14, 0.22);
  s.lineTo(0.18, 1.02);
  s.quadraticCurveTo(0.08, 1.12, -0.1, 1.12);
  s.lineTo(-0.62, 1.12);
  s.quadraticCurveTo(-0.78, 1.12, -0.82, 0.95);
  s.closePath();
  const gv = new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.14, bevelSegments: 8, curveSegments: 20 });
  gv.translate(0, 0.1, -0.95);
  gv.rotateY(-Math.PI / 2);
  g.add(new THREE.Mesh(gv, renk));

  const kadran = new THREE.Group();
  const yazi = new THREE.Mesh(new THREE.CircleGeometry(0.66, 64), std({ map: D.kadranYazisi(), roughness: 0.4 }));
  ekle(kadran, yazi, 0, 0, 0.012);
  const d = new THREE.Shape();
  d.absarc(0, 0, 0.63, 0, Math.PI * 2);
  for (let i = 0; i < 10; i++) {
    const a = D.kadranAcisi(i);
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * 0.462, Math.sin(a) * 0.462, 0.095, 0, Math.PI * 2, true);
    d.holes.push(h);
  }
  const dg = new THREE.ExtrudeGeometry(d, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 });
  ekle(kadran, new THREE.Mesh(dg, fiz({ color: '#26241f', roughness: 0.32, clearcoat: 0.6 })), 0, 0, 0.034);
  ekle(kadran, disk(0.25, 0.03, krom), 0, 0, 0.09);
  ekle(kadran, disk(0.225, 0.04, std({ color: '#e9e2cd', roughness: 0.5 })), 0, 0, 0.095);
  const durdurucu = cubuk(new V(0.44, -0.5, 0.15), new V(0.66, -0.3, 0.03), 0.03, krom);
  kadran.add(durdurucu);
  kadran.position.set(0, 0.79, 0.78);
  kadran.rotation.x = -Math.atan2(0.96, 0.8);
  g.add(kadran);

  const ahize = new THREE.Group();
  const egri = new THREE.CatmullRomCurve3([new V(-1.12, 0, 0), new V(-0.75, 0.25, 0), new V(0, 0.33, 0), new V(0.75, 0.25, 0), new V(1.12, 0, 0)]);
  const kol = new THREE.Mesh(new THREE.TubeGeometry(egri, 60, 0.155, 24), renk);
  kol.scale.z = 1.25;
  ahize.add(kol);
  for (const x of [-1.16, 1.16]) {
    // Kenarları yuvarlak kulaklık ve ağızlık
    const bas = new THREE.LatheGeometry(pro([[0.001, 0.14], [0.2, 0.13], [0.29, 0.07], [0.33, -0.03], [0.38, -0.16], [0.395, -0.21], [0.37, -0.245], [0.3, -0.25]]).reverse(), 48);
    ekle(ahize, new THREE.Mesh(bas, renk), x, 0, 0);
    ekle(ahize, silindir(0.33, 0.31, 0.06, siyahPlastik), x, -0.262, 0);
  }
  for (const x of [-0.55, 0.55]) ekle(g, kutu(0.2, 0.24, 0.62, 0.07, renk), x, 1.3, -0.36);
  ekle(g, ahize, 0, 1.38, -0.36);

  const omurga = new THREE.CatmullRomCurve3([new V(-1.2, 1.1, -0.36), new V(-1.62, 0.5, -0.1), new V(-1.6, 0.12, 0.5), new V(-1.2, 0.12, 0.62), new V(-0.96, 0.22, 0.1)]);
  const spiral = Array.from({ length: 700 }, (_, i) => {
    const t = i / 699;
    const n = omurga.getPoint(t);
    const a = t * Math.PI * 2 * 34;
    return n.add(new V(Math.cos(a) * 0.065, Math.sin(a) * 0.065, Math.sin(a) * 0.02));
  });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral), 1000, 0.018, 6), renk));
  return golge(g);
}

/* ---------- 90'lar: kasetçalar ve kasetler ---------- */

export function kasetcalar() {
  const g = new THREE.Group();
  const govde = std({ color: '#a9adb2', roughness: 0.42, metalness: 0.55 });
  const koyu = std({ color: '#1c1e21', roughness: 0.5 });
  ekle(g, temas(3.9, 1.1, 0.8), 0, 0.006, 0);
  ekle(g, kutu(3.9, 1.85, 0.9, 0.16, govde), 0, 0.97, 0);
  ekle(g, kutu(3.7, 1.28, 0.1, 0.05, koyu), 0, 0.82, 0.43);
  ekle(g, new THREE.Mesh(new THREE.PlaneGeometry(3.62, 1.2), std({ map: D.kasetcalarYuzu(), roughness: 0.5 })), 0, 0.82, 0.4815);
  ekle(g, levha(3.906, 1.856, 0.02, 0.16, std({ color: '#0c0d0e', roughness: 0.9 })), 0, 0.97, -0.12);
  for (const x of [-1.75, 1.75]) for (const y of [0.29, 1.35]) ekle(g, vida(0.036), x, y, 0.485);
  const delikli = D.izgara();
  const kafes = std({ map: delikli, bumpMap: delikli, bumpScale: 0.02, roughness: 0.5, metalness: 0.6 });
  const kubbe = new THREE.RingGeometry(0.001, 0.54, 64, 12);
  for (let i = 0; i < kubbe.attributes.position.count; i++) {
    const x = kubbe.attributes.position.getX(i);
    const y = kubbe.attributes.position.getY(i);
    kubbe.attributes.position.setZ(i, 0.1 * (1 - (x * x + y * y) / 0.29));
    kubbe.attributes.uv.setXY(i, x * 1.7, y * 1.7);
  }
  kubbe.computeVertexNormals();
  for (const s of [-1, 1]) {
    ekle(g, new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 16, 64), krom), s * 1.24, 0.82, 0.5);
    ekle(g, new THREE.Mesh(kubbe, kafes), s * 1.24, 0.82, 0.495);
  }
  ekle(g, kutu(1.08, 0.78, 0.12, 0.05, std({ color: '#30343a', roughness: 0.3 })), 0, 0.9, 0.47);
  const kaset = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.55), std({ map: D.kasetEtiketi('A yüzü', '#e2a01d'), roughness: 0.4 }));
  ekle(g, kaset, 0, 0.92, 0.535);
  const pencere = kutu(0.98, 0.66, 0.02, 0.008, fiz({ color: '#9fb4c4', transparent: true, opacity: 0.2, roughness: 0.05, clearcoat: 1 }));
  pencere.userData.golgesiz = true;
  ekle(g, pencere, 0, 0.91, 0.56);
  for (let i = 0; i < 6; i++) ekle(g, kutu(0.15, 0.1, 0.12, 0.025, i === 0 ? std({ color: '#c0210d', roughness: 0.35 }) : krom), -0.43 + i * 0.172, 0.36, 0.5);
  // Radyo göstergesi
  ekle(g, kutu(2.5, 0.2, 0.04, 0.015, std({ color: '#f3e9c9', roughness: 0.35, emissive: '#ffcf70', emissiveIntensity: 0.18 })), -0.45, 1.66, 0.45);
  for (let i = 0; i < 21; i++) ekle(g, kutu(0.012, i % 5 ? 0.06 : 0.11, 0.01, 0.003, koyu), -1.6 + i * 0.115, 1.63, 0.475);
  ekle(g, kutu(0.03, 0.19, 0.03, 0.01, std({ color: '#c0210d', roughness: 0.4 })), -0.2, 1.66, 0.48);
  for (const x of [1.13, 1.55]) ekle(g, tirtikli(0.14, 0.13, siyahPlastik), x, 1.66, 0.45).rotation.z = x * 2 - 3.4;
  const kulp = new THREE.CatmullRomCurve3([new V(-1.75, 1.7, -0.05), new V(-1.72, 2.2, -0.05), new V(-1.45, 2.36, -0.05), new V(1.45, 2.36, -0.05), new V(1.72, 2.2, -0.05), new V(1.75, 1.7, -0.05)], false, 'catmullrom', 0.25);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(kulp, 90, 0.085, 18), koyu));
  g.add(teleskop(new V(1.4, 1.85, -0.32), new V(2.5, 3.5, -0.5), 0.032));
  return golge(g);
}

export function kasetModeli(yazi: string, serit: string) {
  const g = new THREE.Group();
  const kabuk = std({ color: '#26292d', roughness: 0.5 });
  ekle(g, kutu(1.24, 0.79, 0.12, 0.03, kabuk), 0, 0, 0);
  // Bandın geçtiği kalın alt kısım ve vidalar
  const alt = new THREE.Shape([[-0.42, -0.385], [0.42, -0.385], [0.36, -0.2], [-0.36, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const altG = new THREE.ExtrudeGeometry(alt, { depth: 0.155, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  ekle(g, new THREE.Mesh(altG, kabuk), 0, 0, -0.0775);
  for (const [x, y] of [[-0.565, 0.34], [0.565, 0.34], [-0.565, -0.34], [0.565, -0.34], [0, -0.29]]) ekle(g, vida(0.024), x, y, y === -0.29 ? 0.086 : 0.062);
  for (const x of [-0.225, 0.225]) {
    ekle(g, new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 10, 28), std({ color: '#f1f0ea', roughness: 0.4 })), x, 0.032, 0.063);
    for (let i = 0; i < 6; i++) ekle(g, kutu(0.02, 0.014, 0.02, 0.004, std({ color: '#f1f0ea', roughness: 0.4 })), x + Math.cos(i * 1.047) * 0.036, 0.032 + Math.sin(i * 1.047) * 0.036, 0.062);
  }
  const e = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.75), std({ map: D.kasetEtiketi(yazi, serit), roughness: 0.5 }));
  ekle(g, e, 0, 0, 0.0606);
  return golge(g);
}
export function kasetler() {
  const g = new THREE.Group();
  ([['Karışık 1', '#d9482b', 0.1, 0], ['Yaz ’90', '#2a8f8a', -0.16, 0.04], ['Slow', '#e2a01d', 0.22, -0.03]] as const).forEach(([y, r, a, x], i) => {
    const k = kasetModeli(y, r);
    k.rotation.set(-Math.PI / 2, 0, a);
    ekle(g, k, x, 0.09 + i * 0.158, 0);
  });
  const dik = kasetModeli('Karışık 2', '#4d63c4');
  // Alttaki yığına yaslanır, yanından diğer kasetler görünür.
  dik.rotation.set(-0.61, 0, 0);
  ekle(g, dik, -0.62, 0.372, 0.62);
  ekle(g, temas(1.5, 1.0, 0.7), 0, 0.007, 0.05);
  return g;
}

/* ---------- 2000'ler: tuşlu telefon ve CD'ler ---------- */

export function tusluTelefon() {
  const g = new THREE.Group();
  const govde = std({ color: '#22365f', roughness: 0.46 });
  const yuz = fiz({ color: '#8d949c', roughness: 0.42, metalness: 0.7, clearcoat: 0.25, clearcoatRoughness: 0.3 });
  ekle(g, temas(1.4, 0.7, 0.75), 0, 0.02, 0);
  ekle(g, kutu(1.32, 3.0, 0.48, 0.22, govde), 0, 1.5, 0);
  ekle(g, kutu(1.12, 2.72, 0.1, 0.045, yuz), 0, 1.5, 0.22);
  ekle(g, silindir(0.1, 0.13, 0.42, govde, 28), 0.42, 3.08, -0.04);
  ekle(g, kutu(0.98, 0.84, 0.06, 0.028, fiz({ color: '#10151d', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 })), 0, 2.22, 0.262);
  const e = D.lcd();
  ekle(g, new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.64), std({ map: e, color: '#b9bda8', emissiveMap: e, emissive: '#cdee5a', emissiveIntensity: 0.12, roughness: 0.75 })), 0, 2.22, 0.296);
  for (let i = 0; i < 5; i++) ekle(g, kutu(0.075, 0.022, 0.02, 0.006, siyahPlastik), 0, 2.78 - i * 0.034, 0.27);
  const orta = kutu(0.4, 0.15, 0.09, 0.04, yuz);
  ekle(g, orta, 0, 1.62, 0.29);
  for (const s of [-1, 1]) ekle(g, kutu(0.26, 0.11, 0.08, 0.035, yuz), s * 0.38, 1.6, 0.285).rotation.z = s * 0.25;
  '123456789*0#'.split('').forEach((t, i) => {
    const x = ((i % 3) - 1) * 0.335;
    const y = 1.3 - Math.floor(i / 3) * 0.27;
    ekle(g, kutu(0.285, 0.185, 0.1, 0.045, std({ color: '#cdd1d6', roughness: 0.5 })), x, y, 0.285);
    ekle(g, new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.12), std({ map: D.tusYazisi(t), color: '#cfd1d3', roughness: 0.5 })), x, y, 0.3365);
  });
  return golge(g);
}

export function cdler() {
  const g = new THREE.Group();
  const halka = new THREE.Shape();
  halka.absarc(0, 0, 0.92, 0, Math.PI * 2);
  const delik = new THREE.Path();
  delik.absarc(0, 0, 0.12, 0, Math.PI * 2, true);
  halka.holes.push(delik);
  const cg = new THREE.ExtrudeGeometry(halka, { depth: 0.02, bevelEnabled: false, curveSegments: 90 });
  const parlak = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec3 vP; varying vec3 vN; varying vec3 vV;
      vec3 tayf(float x){ return clamp(vec3(abs(x*6.-3.)-1., 2.-abs(x*6.-2.), 2.-abs(x*6.-4.)),0.,1.); }
      void main(){ float a=atan(vP.y,vP.x); float r=length(vP.xy);
        float bak=dot(normalize(vN),normalize(vV));
        // Gümüş yüzey; gökkuşağı yalnızca ışığın vurduğu dar dilimlerde görünür.
        float d=a+bak*.9;
        float dilim=pow(abs(cos(d-.7)),26.)+.55*pow(abs(cos(d+.55)),40.);
        float genis=pow(abs(cos(d-.7)),5.);
        float iz=.97+.03*sin(r*420.);
        vec3 k=vec3(.33,.345,.37)*iz*(.75+genis*.75);
        k+=(tayf(fract(r*1.5+bak*1.3))*.75+.12)*dilim*smoothstep(.3,.36,r)*smoothstep(.9,.86,r);
        if(r<.33) k=vec3(.5,.52,.55)*(.7+genis*.5);
        if(r<.2) k=vec3(.68,.71,.74)*(.8+genis*.3);
        k*=1.-.45*smoothstep(.012,.0,abs(r-.33));
        k+=.25*smoothstep(.02,.0,abs(r-.905));
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  });
  const yatik = new THREE.Mesh(cg, parlak);
  yatik.rotation.x = -Math.PI / 2;
  ekle(g, yatik, 0.1, 0.02, 0.72);
  const dik = new THREE.Mesh(cg, parlak);
  dik.rotation.set(-0.3, -0.2, 0);
  ekle(g, dik, 0.35, 0.88, -0.22);
  ekle(g, temas(1.7, 1.9, 0.6), 0.2, 0.012, -0.5);
  const kap = (y: number, a: number, r: string) => {
    const k = kutu(1.9, 0.14, 1.68, 0.03, fiz({ color: r, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 }));
    k.rotation.y = a;
    ekle(g, k, 0.35, y, -1.4);
  };
  kap(0.07, 0.1, '#e4572e');
  kap(0.215, -0.12, '#f0efe9');
  kap(0.36, 0.04, '#2b6cb0');
  kap(0.505, 0.16, '#1b1c1f');
  return golge(g);
}
