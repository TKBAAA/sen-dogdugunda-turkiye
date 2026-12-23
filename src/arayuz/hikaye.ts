import type { Kaynak, YilVerisi } from '../veri/yillar';

const el = <K extends keyof HTMLElementTagNameMap>(ad: K, sinif = '', ...ic: (Node | string)[]) => {
  const e = document.createElement(ad);
  if (sinif) e.className = sinif;
  e.append(...ic);
  return e;
};
const kaynakBag = (k: Kaynak) => {
  const a = el('a', '', k.ad);
  a.href = k.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
};
const kaynakSatiri = (ks: Kaynak[]) => {
  const p = el('p', 'kaynak', 'Kaynak: ');
  ks.forEach((k, i) => p.append(...(i ? [', '] : []), kaynakBag(k)));
  return p;
};

function yukariSay(h: HTMLElement, hedef: number, kalip: string) {
  const [once, sonra] = kalip.split(hedef.toLocaleString('tr-TR'));
  const t0 = performance.now();
  const adim = (t: number) => {
    const p = Math.min(1, (t - t0) / 1500);
    h.textContent = once + Math.round(hedef * (1 - (1 - p) ** 4)).toLocaleString('tr-TR') + sonra;
    if (p < 1) requestAnimationFrame(adim);
  };
  requestAnimationFrame(adim);
}

export function hikayeKur(kok: HTMLElement, v: YilVerisi, sakin: boolean) {
  const bolumler = v.bolumler.map((b) => {
    const gorunen = el('span', '', b.baslik);
    const h = el('h2', '', gorunen);
    const ic = el('div', 'metin', el('p', 'konu', b.konu), h, el('p', 'govde', b.metin));
    if (b.say) {
      gorunen.setAttribute('aria-hidden', 'true');
      h.append(el('span', 'gizli', b.baslik));
      if (!sakin)
        new IntersectionObserver((g, izleyen) => {
          if (!g[0].isIntersecting) return;
          izleyen.disconnect();
          yukariSay(gorunen, b.say!, b.baslik);
        }, { threshold: 0.6 }).observe(h);
    }
    if (b.yuzde) {
      const { dolu, doluAd, bosAd } = b.yuzde;
      const izgara = el('div', 'noktalar');
      izgara.setAttribute('role', 'img');
      izgara.setAttribute('aria-label', `Her 100 kişiden ${dolu} kişi ${doluAd}, ${100 - dolu} kişi ${bosAd} yaşıyordu.`);
      for (let i = 0; i < 100; i++) izgara.append(el('i', i < dolu ? 'dolu' : ''));
      const acik = el('p', 'aciklama', el('span', '', el('i', 'dolu'), `Yüzde ${dolu} ${doluAd}`), el('span', '', el('i'), `yüzde ${100 - dolu} ${bosAd}`));
      acik.setAttribute('aria-hidden', 'true');
      ic.append(izgara, acik);
    }
    if (b.satirlar) {
      const dl = el('dl', 'satirlar');
      for (const s of b.satirlar) {
        const dd = el('dd', '', el('strong', '', s.deger));
        if (s.not) dd.append(el('small', '', s.not));
        dl.append(el('div', '', el('dt', '', s.ad), dd));
      }
      ic.append(dl);
    }
    if (b.not) ic.append(el('p', 'dipnot', b.not));
    ic.append(kaynakSatiri(b.kaynaklar));
    const s = el('section', 'bolum', ic);
    s.dataset.cekim = b.cekim;
    return s;
  });

  const takvim = el('ol', 'takvim', ...v.takvim.map((t) => el('li', '', el('time', '', t.gun), el('span', '', t.olay))));
  const yasit = el('ul', 'yasitlar', ...v.yasitlar.map((y) => el('li', '', el('strong', '', y.ad), el('span', '', `${y.kim}, ${y.gun}`))));
  const ust = el('a', 'dugme ikincil', 'Başka bir yıl seç');
  ust.href = '#acilis';
  const kart = el('button', 'dugme kart-ac', `${v.yil} kartını paylaş`);
  kart.type = 'button';
  const sayfa = el('div', 'sayfa',
    el('div', 'sayfa-ic',
      el('section', '', el('h2', '', `${v.yil} takvimi`), takvim),
      ...(v.kayiplar
        ? [el('section', 'kayip', el('h3', '', 'Kaybettiklerimiz'), el('p', '', v.kayiplar.giris),
            el('ul', '', ...v.kayiplar.kisiler.map((k) => el('li', '', el('strong', '', k.ad), el('span', '', `${k.kim}, ${k.gun}`)))))]
        : []),
      ...(v.yasitlar.length ? [el('section', '', el('h2', '', 'Yaşıtların'), yasit)] : []),
      el('section', 'son', el('div', 'son-dugmeler', kart, ust), el('details', '', el('summary', '', 'Sayfanın bu bölümü için kaynaklar'), el('ul', '', ...v.kaynaklar.map((k) => el('li', '', kaynakBag(k))))))),
  );
  kok.replaceChildren(...bolumler, sayfa);
  return { bolumler, sayfa };
}
