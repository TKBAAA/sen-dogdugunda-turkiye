const EN = 92;

/** iPhone tarzı yatay yıl tekerleği. Kaydırma, sürükleme, tıklama ve klavyeyle çalışır. */
export class Tekerlek {
  private serit: HTMLElement;
  private ogeler: HTMLElement[] = [];
  private yil: number;
  private yazilan = '';
  private yaziZaman = 0;

  constructor(private kok: HTMLElement, private ilk: number, private son: number, baslangic: number, private degisti: (yil: number) => void, private sakin: boolean) {
    this.yil = baslangic;
    kok.tabIndex = 0;
    kok.setAttribute('role', 'slider');
    kok.setAttribute('aria-valuemin', String(ilk));
    kok.setAttribute('aria-valuemax', String(son));
    this.serit = document.createElement('div');
    this.serit.className = 'serit';
    this.serit.tabIndex = -1;
    this.serit.setAttribute('aria-hidden', 'true');
    for (let y = ilk; y <= son; y++) {
      const o = document.createElement('span');
      o.className = 'yil';
      // Eğim içteki öğeye verilir: hizalama noktaları dıştakinden hesaplanır, kaymamalı.
      const ic = document.createElement('span');
      ic.textContent = String(y);
      o.append(ic);
      this.serit.append(o);
      this.ogeler.push(o);
    }
    kok.append(this.serit);
    this.serit.addEventListener('scroll', () => this.kaydi(), { passive: true });
    this.surukle();
    kok.addEventListener('keydown', (e) => this.tus(e));
    new ResizeObserver(() => this.git(this.yil, false)).observe(kok);
    this.git(baslangic, false);
    this.kaydi();
  }

  git(yil: number, yumusak = true) {
    const y = Math.min(this.son, Math.max(this.ilk, yil));
    this.serit.scrollTo({ left: (y - this.ilk) * EN, behavior: yumusak && !this.sakin ? 'smooth' : 'instant' });
  }

  private kaydi() {
    const k = this.serit.scrollLeft / EN;
    this.ogeler.forEach((kutu, i) => {
      const o = kutu.firstElementChild as HTMLElement;
      const u = i - k;
      const m = Math.abs(u);
      if (m > 6) {
        o.style.visibility = 'hidden';
        return;
      }
      o.style.visibility = '';
      o.style.transform = `translateX(${-u * m * 3.2}px) rotateY(${u * 17}deg) scale(${1 + Math.max(0, 1 - m) * 0.34})`;
      o.style.opacity = String(Math.max(0.12, 1 - m * 0.27));
      kutu.classList.toggle('secili', m < 0.5);
    });
    const yil = Math.min(this.son, Math.max(this.ilk, this.ilk + Math.round(k)));
    this.kok.setAttribute('aria-valuenow', String(yil));
    if (yil !== this.yil) {
      this.yil = yil;
      this.degisti(yil);
    }
  }

  private surukle() {
    const s = this.serit;
    let x0 = 0;
    let bas = 0;
    let hiz = 0;
    let sonX = 0;
    let sonT = 0;
    let basili = false;
    let oynadi = false;
    s.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      basili = true;
      oynadi = false;
      x0 = sonX = e.clientX;
      sonT = e.timeStamp;
      bas = s.scrollLeft;
      hiz = 0;
      s.setPointerCapture(e.pointerId);
    });
    s.addEventListener('pointermove', (e) => {
      if (!basili) return;
      if (!oynadi && Math.abs(e.clientX - x0) < 4) return;
      oynadi = true;
      s.classList.add('surukleniyor');
      hiz = 0.7 * hiz + 0.3 * ((e.clientX - sonX) / Math.max(1, e.timeStamp - sonT));
      sonX = e.clientX;
      sonT = e.timeStamp;
      s.scrollLeft = bas - (e.clientX - x0);
    });
    const birak = (e: PointerEvent) => {
      if (!basili) return;
      basili = false;
      if (oynadi) {
        const savrulma = Math.max(-3 * EN, Math.min(3 * EN, hiz * 190));
        const hedef = Math.round((s.scrollLeft - savrulma) / EN);
        this.git(this.ilk + hedef);
        setTimeout(() => s.classList.remove('surukleniyor'), 420);
      } else {
        const r = s.getBoundingClientRect();
        this.git(this.ilk + Math.round((s.scrollLeft + e.clientX - r.left - r.width / 2) / EN));
      }
    };
    s.addEventListener('pointerup', birak);
    s.addEventListener('pointercancel', birak);
    s.addEventListener('click', (e) => {
      if ((e as PointerEvent).pointerType === 'mouse') return;
      const r = s.getBoundingClientRect();
      this.git(this.ilk + Math.round((s.scrollLeft + e.clientX - r.left - r.width / 2) / EN));
    });
  }

  private tus(e: KeyboardEvent) {
    const adim: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (e.key in adim) this.git(this.yil + adim[e.key], Math.abs(adim[e.key]) > 1);
    else if (e.key === 'Home') this.git(this.ilk);
    else if (e.key === 'End') this.git(this.son);
    else if (/^\d$/.test(e.key)) {
      if (e.timeStamp - this.yaziZaman > 1500) this.yazilan = '';
      this.yaziZaman = e.timeStamp;
      this.yazilan = (this.yazilan + e.key).slice(-4);
      if (this.yazilan.length === 4) this.git(Number(this.yazilan));
      return;
    } else return;
    e.preventDefault();
  }
}
