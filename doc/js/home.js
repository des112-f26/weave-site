/* Weave home: the logo patch flies to the corner on scroll, and in-page links glide with an ease-in-out */
class DCLogic { constructor(p) { this.props = p || {}; this.state = {}; } }
class Component extends DCLogic {
  renderVals() {
    return { siteRef: (el) => this.mountFly(el) };
  }

  // Weave's big logo patch rides along with the hero. Once you scroll past the first few
  // pixels it eases (ease-in-out) to the top left corner, shrinking and straightening on the
  // way, and eases back when you return to the top. Links to sections on the page scroll there
  // smoothly with the same ease instead of jumping.
  mountFly(el) {
    if (!el || this._site === el || typeof window === 'undefined') return;
    this._site = el;
    const hero = el.querySelector('.hero .patch'), fly = el.querySelector('.flylogo');
    if (!hero || !fly) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EASE = 'cubic-bezier(.65,0,.35,1)', FLY_MS = 750;
    const sy = () => window.scrollY || document.documentElement.scrollTop || 0;
    let m = null, raf = 0, docked = false, settleT = 0;
    const measure = () => {
      const r = hero.getBoundingClientRect();
      const w = hero.offsetWidth, h = hero.offsetHeight, small = window.innerWidth <= 640;
      const tw = small ? 104 : 136, s = tw / w;
      fly.style.width = w + 'px';
      m = { cx: r.left + r.width / 2, cy: r.top + r.height / 2 + sy(), w, h, s,
            tx: (small ? 14 : 24) + tw / 2, ty: (small ? 12 : 20) + (h * s) / 2 };
    };
    const place = (cx, cy, k, rot) => {
      fly.style.transform = 'translate(' + (cx - m.w / 2).toFixed(1) + 'px,' + (cy - m.h / 2).toFixed(1) + 'px) scale(' + k.toFixed(4) + ') rotate(' + rot + 'deg)';
    };
    const animate = (on) => {
      if (reduce) return;
      fly.style.transition = on ? 'transform ' + FLY_MS + 'ms ' + EASE + ', box-shadow ' + FLY_MS + 'ms ' + EASE : 'none';
    };
    const update = () => {
      raf = 0;
      if (!m) measure();
      const y = sy(), want = y > 40;
      if (want !== docked) {
        docked = want;
        animate(true);
        clearTimeout(settleT);
        // after the flight back, stop animating so the patch sticks to the page as it scrolls
        if (!docked) settleT = setTimeout(() => animate(false), FLY_MS + 30);
        fly.classList.toggle('docked', docked);
        fly.tabIndex = docked ? 0 : -1;
      }
      if (docked) place(m.tx, m.ty, m.s, 0);
      else place(m.cx, m.cy - y, 1, -3);
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    animate(false);
    el.classList.add('fly-on');
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', () => { m = null; queue(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { m = null; queue(); });

    // smooth, eased scrolling for links within the page
    let scrollRaf = 0;
    const stop = () => { cancelAnimationFrame(scrollRaf); scrollRaf = 0; };
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const glide = (to) => {
      stop();
      const from = sy(), d = to - from;
      if (Math.abs(d) < 2 || reduce) { window.scrollTo(0, to); return; }
      const dur = Math.min(1400, Math.max(650, Math.abs(d) * 0.6)), t0 = performance.now();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, from + d * ease(t));
        scrollRaf = t < 1 ? requestAnimationFrame(step) : 0;
      };
      scrollRaf = requestAnimationFrame(step);
    };
    ['wheel', 'touchstart', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { if (scrollRaf) stop(); }, { passive: true }));
    el.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute('href').slice(1);
      const target = id === 'top' ? null : document.getElementById(id);
      if (id !== 'top' && !target) return;
      e.preventDefault();
      glide(target ? Math.max(0, target.getBoundingClientRect().top + sy()) : 0);
    });
  }
}
new Component({}).mountFly(document.querySelector('.site'));
