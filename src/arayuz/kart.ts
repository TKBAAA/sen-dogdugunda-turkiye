import type { Sahne } from '../sahne/sahne';
import { kartOzeti, type KartSatiri } from '../veri/tablolar';

/** Hikâye (story) boyutu: telefon ekranını tam doldurur. */
const EN = 1080;
const BOY = 1920;
const KENAR = 84;
const yazi = (agirlik: number, boy: number) => `${agirlik} ${boy}px "Inter Variable", "Segoe UI", sans-serif`;

/** Yazı satıra sığana kadar küçültür, sonra çizer. */
function sigdir(c: CanvasRenderingContext2D, metin: string, x: number, y: number, agirlik: number, boy: number, en: number) {
  c.font = yazi(agirlik, boy);
  while (boy > 24 && c.measureText(metin).width > en) c.font = yazi(agirlik, --boy);
  c.fillText(metin, x, y);
}

function ciz(yil: number, satirlar: KartSatiri[], sahne: Sahne | null) {
  const t = document.createElement('canvas');
  t.width = EN;
  t.height = BOY;
  const c = t.getContext('2d')!;
  const stil = getComputedStyle(document.documentElement);
  const renk = (ad: string) => stil.getPropertyValue(ad).trim();
  const duvar = renk('--duvar');
  c.fillStyle = duvar;
  c.fillRect(0, 0, EN, BOY);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  if (sahne) {
    sahne.fotograf(EN, BOY, (kaynak) => c.drawImage(kaynak, 0, 0, EN, BOY));
    // Yazıların arkasını sakinleştir.
    const g = c.createLinearGradient(0, 1130, 0, 1260);
    g.addColorStop(0, `${duvar}00`);
    g.addColorStop(1, duvar);
    c.fillStyle = g;
    c.fillRect(0, 1130, EN, BOY - 1130);
  } else {
    c.fillStyle = renk('--cay');
    c.font = yazi(800, 400);
    c.fillText(String(yil), EN / 2, 860);
  }

  c.fillStyle = renk('--murekkep');
  c.letterSpacing = '-3px';
  c.font = yazi(700, 96);
  c.fillText('Ben doğduğumda', EN / 2, 226);
  c.fillText('Türkiye', EN / 2, 330);
  c.letterSpacing = '-0.5px';

  satirlar.forEach((s, i) => {
    const y = 1258 + i * 122;
    if (i) {
      c.fillStyle = renk('--cizgi');
      c.fillRect(KENAR, y, EN - 2 * KENAR, 2);
    }
    c.fillStyle = renk('--murekkep');
    c.textAlign = 'left';
    c.font = yazi(450, 36);
    c.fillText(s.ad, KENAR, y + 74);
    const adEn = c.measureText(s.ad).width;
    c.textAlign = 'right';
    sigdir(c, s.deger, EN - KENAR, y + (s.not ? 61 : 77), 700, 48, EN - 2 * KENAR - adEn - 40);
    if (s.not) sigdir(c, s.not, EN - KENAR, y + 102, 450, 30, EN - 2 * KENAR - adEn - 40);
  });

  // Yayımlanınca alan adı da yazılır; bilgisayardaki deneme adresinin karta girmesi anlamsız.
  c.textAlign = 'center';
  c.fillStyle = renk('--cay');
  sigdir(c, yayinda() ? (location.host + location.pathname).replace(/\/(index\.html)?$/, '') : 'Sen doğduğunda Türkiye', EN / 2, 1824, 650, 34, EN - 2 * KENAR);
  return t;
}
const yayinda = () => !/^(localhost|127\.|192\.168\.|10\.|\[)/.test(location.hostname);

export function kartKur(sahneGetir: Promise<Sahne | null>) {
  const d = document.createElement('dialog');
  d.className = 'kart';
  d.setAttribute('aria-labelledby', 'kart-baslik');
  d.innerHTML = `
    <div class="kart-ic">
      <header>
        <h2 id="kart-baslik"></h2>
        <button class="yuvarlak kapat" type="button" aria-label="Kapat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg></button>
      </header>
      <div class="kart-gorsel"><img alt="" /></div>
      <div class="kart-dugmeler">
        <button class="dugme paylas" type="button">Paylaş</button>
        <button class="dugme ikincil indir" type="button">Görseli indir</button>
      </div>
      <p class="kart-durum" role="status"></p>
    </div>`;
  document.body.append(d);
  const bul = <T extends HTMLElement>(s: string) => d.querySelector(s) as T;
  const img = bul<HTMLImageElement>('img');
  const paylas = bul<HTMLButtonElement>('.paylas');
  const indir = bul<HTMLButtonElement>('.indir');
  const durum = bul('.kart-durum');
  let dosya: File | null = null;
  let adres = '';
  let sira = 0;

  const birak = () => {
    sira++;
    dosya = null;
    img.removeAttribute('src');
    if (adres) URL.revokeObjectURL(adres);
    adres = '';
  };
  const kapat = () => d.close();
  bul('.kapat').addEventListener('click', kapat);
  d.addEventListener('click', (e) => e.target === d && kapat());
  // Kapanma olayı gecikebilir; o arada yeniden açılan kartı silmesin.
  d.addEventListener('close', () => d.open || birak());

  indir.addEventListener('click', () => {
    if (!dosya) return;
    const a = document.createElement('a');
    a.href = adres;
    a.download = dosya.name;
    a.click();
    durum.textContent = 'Kart indirilenlere kaydedildi.';
  });
  paylas.addEventListener('click', async () => {
    if (!dosya) return;
    try {
      await navigator.share({ files: [dosya], ...(yayinda() ? { url: location.href } : {}) });
    } catch (h) {
      // Kullanıcının vazgeçmesi hata değildir.
      if ((h as Error).name !== 'AbortError') durum.textContent = 'Paylaşım açılamadı. Görseli indirip paylaşabilirsin.';
    }
  });

  return async (yil: number) => {
    if (d.open) return;
    birak();
    const benim = sira;
    const satirlar = kartOzeti(yil);
    bul('h2').textContent = `${yil} kartın`;
    img.alt = `Ben doğduğumda Türkiye, ${yil}. ${satirlar.map((s) => `${s.ad}: ${s.deger}${s.not ? `, ${s.not}` : ''}`).join('. ')}.`;
    durum.textContent = 'Kart hazırlanıyor…';
    paylas.disabled = indir.disabled = true;
    d.showModal();
    try {
      const metin = 'Ben doğduğumda Türkiye' + satirlar.map((s) => s.ad + s.deger + (s.not ?? '')).join('');
      await Promise.all([450, 650, 700].map((a) => document.fonts.load(yazi(a, 48), metin)));
      const sahne = await sahneGetir;
      // Pencere açılış hareketini bitirsin, çizim onu takmasın.
      await new Promise((r) => setTimeout(r, 120));
      if (benim !== sira) return;
      const blob = await new Promise<Blob | null>((r) => ciz(yil, satirlar, sahne).toBlob(r, 'image/jpeg', 0.93));
      if (benim !== sira) return;
      if (!blob) throw new Error('görsel üretilemedi');
      dosya = new File([blob], `turkiye-${yil}.jpg`, { type: 'image/jpeg' });
      adres = URL.createObjectURL(blob);
      img.src = adres;
      const olur = !!navigator.canShare?.({ files: [dosya] });
      paylas.hidden = !olur;
      indir.classList.toggle('ikincil', olur);
      paylas.disabled = indir.disabled = false;
      durum.textContent = '';
    } catch (h) {
      console.warn('Kart hazırlanamadı.', h);
      if (benim === sira) durum.textContent = 'Kart hazırlanamadı. Kapatıp yeniden dene.';
    }
  };
}
