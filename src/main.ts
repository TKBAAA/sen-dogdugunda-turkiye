import '@fontsource-variable/inter/opsz.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/caveat/latin-ext-700.css';
import './style.css';
import { Sahne, devirBul, type Cekim } from './sahne/sahne';
import { Tekerlek } from './arayuz/tekerlek';
import { hikayeKur } from './arayuz/hikaye';
import { kartKur } from './arayuz/kart';
import { HAZIR, ILK, SON } from './veri/yillar';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const kok = document.documentElement;
const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tuval = $<HTMLCanvasElement>('sahne');
const kesfet = $<HTMLButtonElement>('kesfet');
const temaDugme = $<HTMLButtonElement>('tema');

const adres = Number(location.hash.slice(1));
let yil = adres >= ILK && adres <= SON ? adres : 1990;
let sahne: Sahne | null = null;
let bolumler: HTMLElement[] = [];
let sayfa: HTMLElement | null = null;

function yilUygula() {
  kok.dataset.devir = String(devirBul(yil)).padStart(2, '0');
  $('marka-yil').textContent = $('yedek-yil').textContent = String(yil);
  sahne?.yilGoster(yil);
  kesfet.textContent = `${yil} hikâyesini aç`;
}
let hikayeYili = 0;
function hikayeyiGuncelle() {
  const v = HAZIR[yil];
  history.replaceState(null, '', `#${yil}`);
  document.title = `Sen Doğduğunda Türkiye: ${yil}`;
  if (hikayeYili === yil) return;
  hikayeYili = yil;
  ({ bolumler, sayfa } = hikayeKur($('hikaye'), v, sakin));
  cekimSec();
}

/** Ekranın ortasına en yakın bölüm hangi eşyaya aitse kamera oraya gider. */
function cekimSec() {
  const orta = innerHeight * (innerWidth < 860 ? 0.7 : 0.5);
  let ad: Cekim = 'acilis';
  for (const b of bolumler) if (b.getBoundingClientRect().top < orta) ad = b.dataset.cekim as Cekim;
  kok.classList.toggle('okuyor', ad !== 'acilis');
  sahne?.cekim(ad);
  // Alttaki sayfa sahneyi tamamen örtünce çizimi durdur.
  const ortulu = sayfa ? sayfa.getBoundingClientRect().top <= 0 : false;
  sahne?.calistir(!ortulu && !document.hidden);
}

function temaUygula(aksam: boolean) {
  kok.dataset.tema = aksam ? 'aksam' : 'gunduz';
  temaDugme.setAttribute('aria-pressed', String(aksam));
  sahne?.tema(aksam);
}

let bekle = 0;
new Tekerlek($('tekerlek'), ILK, SON, yil, (y) => {
  yil = y;
  yilUygula();
  clearTimeout(bekle);
  bekle = window.setTimeout(hikayeyiGuncelle, 260);
}, sakin);

temaDugme.addEventListener('click', () => {
  const aksam = kok.dataset.tema !== 'aksam';
  temaUygula(aksam);
  try {
    localStorage.setItem('tema', aksam ? 'aksam' : 'gunduz');
  } catch { /* gizli gezinti: tercih saklanamaz */ }
});
const kaydir = (hedef: Element | null) => hedef?.scrollIntoView({ behavior: sakin ? 'instant' : 'smooth', block: 'start' });
kesfet.addEventListener('click', () => {
  clearTimeout(bekle);
  hikayeyiGuncelle();
  kaydir(bolumler[0]);
  $('hikaye').focus({ preventScroll: true });
});
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest('a[href="#acilis"], a[href="#hikaye"]');
  if (!a) return;
  e.preventDefault();
  const h = a.getAttribute('href') === '#hikaye' ? $('hikaye') : $('acilis');
  kaydir(h);
  if (h.id === 'hikaye') h.focus({ preventScroll: true });
  else $('tekerlek').focus({ preventScroll: true });
});
let sirada = false;
const izle = () => {
  if (sirada) return;
  sirada = true;
  requestAnimationFrame(() => {
    sirada = false;
    cekimSec();
  });
};
addEventListener('scroll', izle, { passive: true });
addEventListener('resize', izle);
document.addEventListener('visibilitychange', cekimSec);

yilUygula();
hikayeyiGuncelle();
temaUygula(kok.dataset.tema === 'aksam');

let sahneBitti: (s: Sahne | null) => void;
const kartAc = kartKur(new Promise((r) => (sahneBitti = r)));
document.addEventListener('click', (e) => {
  if ((e.target as Element).closest('.kart-ac')) void kartAc(yil);
});

// Etiketler doğru yazı tipiyle çizilsin diye tuval dokularından önce fontları bekle.
Promise.race([
  Promise.all([document.fonts.load('700 48px "Inter Variable"', 'YENİ0123'), document.fonts.load('700 96px Caveat', 'Karışık’')]),
  new Promise((r) => setTimeout(r, 1500)),
]).then(async () => {
  try {
    performance.mark('sahne-basla');
    const yeni = new Sahne(tuval, yil, sakin, kok.dataset.tema === 'aksam');
    performance.mark('sahne-kuruldu');
    await yeni.hazirla();
    performance.mark('ilk-kare');
    sahne = yeni;
    if (import.meta.env.DEV) Object.assign(window, { __sahne: sahne });
    yilUygula();
    temaUygula(kok.dataset.tema === 'aksam');
    cekimSec();
    kok.classList.add('hazir');
    sahneBitti(yeni);
  } catch (hata) {
    console.warn('3D sahne açılamadı, sade görünüm kullanılıyor.', hata);
    kok.classList.add('sahnesiz');
    sahneBitti(null);
  }
});
