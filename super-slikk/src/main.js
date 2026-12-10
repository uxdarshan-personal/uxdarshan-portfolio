(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const pad2 = n => String(n).padStart(2, '0');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  document.documentElement.classList.add(RM ? 'rm' : 'motion');
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    const target = id === '#top' ? 0 : $(id);
    if (target === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else if (target === 0) scrollTo(0, 0); else target.scrollIntoView();
  }));

  /* ---------- word splitting (keeps inline elements like <em>) ---------- */
  function splitWords(el) {
    const out = [];
    const walk = (node, parent) => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { parent.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.className = 'wi'; i.textContent = tok;
            w.appendChild(i); parent.appendChild(w); out.push(i);
          });
        } else if (n.nodeType === 1) {
          const c = n.cloneNode(false); parent.appendChild(c); walk(n, c);
        }
      });
    };
    const frag = document.createElement('div');
    walk(el, frag);
    el.textContent = '';
    Array.from(frag.childNodes).forEach(n => el.appendChild(n));
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return out;
  }

  /* ---------- generic reveals ---------- */
  function reveals() {
    $$('[data-reveal]').forEach(el => {
      const ws = splitWords(el);
      if (RM) return;
      gsap.from(ws, { yPercent: 118, duration: 1.25, ease: 'expo.out', stagger: 0.045, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('[data-bright]').forEach(el => { el._words = splitWords(el); });
    if (RM) return;
    $$('.rv').forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: 1.15, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
  }

  /* ---------- cover ---------- */
  function cover() {
    const tw = splitWords($('.cover-title'));
    const iw = $('.cover-intro p')._words;
    const plane = buildWall();
    if (RM) return;
    gsap.set(iw, { opacity: 0.12 });
    gsap.timeline({ delay: 0.1 })
      .from(tw, { yPercent: 120, duration: 1.7, ease: 'expo.out', stagger: 0.12 })
      .from('.cover-light', { opacity: 0, duration: 2.6, ease: 'power2.out' }, 0)
      .from('.wall-in', { opacity: 0, scale: 0.82, y: 120, duration: 2.8, ease: 'expo.out' }, 0)
      .from('.bar', { opacity: 0, duration: 1 }, 0.7);

    gsap.timeline({ scrollTrigger: { trigger: '.cover', start: 'top top', end: '+=190%', pin: true, scrub: true } })
      .to('.cover-title', { yPercent: -35, scale: 0.9, opacity: 0, ease: 'none', duration: 0.3 }, 0)
      .to('.cover-light', { opacity: 0.12, ease: 'none', duration: 0.5 }, 0)
      .fromTo('.cover-intro', { opacity: 0, y: 70 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.2 }, 0.2)
      .to(iw, { opacity: 1, ease: 'none', duration: 0.04, stagger: { amount: 0.5 } }, 0.3)
      .to(plane, { rotationX: 24, rotationZ: -12, scale: 1.32, ease: 'none', duration: 0.75 }, 0)
      .to('.cover-wall', { opacity: 0.1, ease: 'none', duration: 0.22 }, 0.1)
      .to({}, { duration: 0.12 });

    if (FINE) {
      const qy = gsap.quickTo(plane, 'rotationY', { duration: 1.6, ease: 'power3' });
      const qx = gsap.quickTo(plane, 'x', { duration: 1.6, ease: 'power3' });
      addEventListener('pointermove', e => { const dx = e.clientX / innerWidth - 0.5; qy(dx * 8); qx(dx * -40); }, { passive: true });
    }
  }

  // the cover wall: columns of the case study's own screens, drifting in opposite directions
  function buildWall() {
    const box = $('.cover-wall'), plane = $('.wall-plane');
    if (!box) return null;
    const seen = new Set();
    const srcs = $$('.story .scr img').map(i => i.getAttribute('src')).filter(s => s && !seen.has(s) && seen.add(s));
    const cols = innerWidth < 700 ? 5 : 8, per = 5;
    for (let c = 0; c < cols; c++) {
      const col = document.createElement('div'); col.className = 'wall-col';
      const tr = document.createElement('div'); tr.className = 'wall-track';
      tr.style.setProperty('--d', (64 + (c * 17) % 40) + 's');
      tr.style.animationDelay = -(c * 9.7) + 's';
      const set = Array.from({ length: per }, (_, j) => srcs[(c * 4 + j * 7) % srcs.length]);
      set.concat(set).forEach(s => { const im = document.createElement('img'); im.src = s; im.alt = ''; im.decoding = 'async'; tr.appendChild(im); });
      col.appendChild(tr); plane.appendChild(col);
    }
    gsap.set(plane, { xPercent: -50, yPercent: -50, rotationX: 50, rotationZ: -30 });
    // only drift while the cover is on screen
    if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => box.classList.toggle('paused', !e.isIntersecting))).observe(box);
    return plane;
  }

  /* ---------- chapter list hover preview ---------- */
  function index() {
    const prev = $('.ix-preview');
    if (!prev || RM || !FINE) return;
    const imgs = $$('img', prev);
    gsap.set(prev, { xPercent: -50, yPercent: -50 });
    const qx = gsap.quickTo(prev, 'x', { duration: 0.7, ease: 'power3' });
    const qy = gsap.quickTo(prev, 'y', { duration: 0.7, ease: 'power3' });
    let seen = false;
    $$('.ix-row').forEach((row, i) => {
      row.addEventListener('pointerenter', e => {
        if (!seen) { gsap.set(prev, { x: e.clientX, y: e.clientY }); seen = true; }
        imgs.forEach((im, j) => im.classList.toggle('on', j === i));
        prev.classList.add('show');
      });
      row.addEventListener('pointerleave', () => prev.classList.remove('show'));
    });
    addEventListener('pointermove', e => { qx(e.clientX); qy(e.clientY); }, { passive: true });
  }

  /* ---------- chapter opener ---------- */
  function chapter() {
    $$('.chap').forEach(sec => {
      const tw = splitWords($('.chap-title', sec));
      if (RM) return;
      gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=130%', pin: true, scrub: true } })
        .fromTo($('.chap-fill', sec), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', duration: 0.65 }, 0)
        .fromTo($('.chap-render img', sec), { rotation: -16, scale: 0.76, yPercent: 16, opacity: 0.35 }, { rotation: 4, scale: 1.04, yPercent: -5, opacity: 1, ease: 'none', duration: 1 }, 0)
        .fromTo(tw, { yPercent: 118 }, { yPercent: 0, ease: 'power3.out', stagger: 0.1, duration: 0.3 }, 0.12)
        .fromTo($('.chap-sub', sec), { opacity: 0, y: 26 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.2 }, 0.42)
        .to({}, { duration: 0.15 });
    });
  }

  /* ---------- problem ---------- */
  function tilt(el, inner, deg) {
    if (!FINE || RM) return;
    gsap.set(inner, { transformPerspective: 900 });
    const rx = gsap.quickTo(inner, 'rotationX', { duration: 0.7, ease: 'power3' });
    const ry = gsap.quickTo(inner, 'rotationY', { duration: 0.7, ease: 'power3' });
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      ry((x - 0.5) * deg * 2); rx(-(y - 0.5) * deg * 2);
      inner.style.setProperty('--mx', x * 100 + '%'); inner.style.setProperty('--my', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
  function problem() {
    const cards = $$('.p-card');
    cards.forEach(c => tilt(c, $('.p-in', c), 6));
    if (RM) return;
    $$('.statement').forEach(st => {
      gsap.set(st._words, { opacity: 0.13 });
      gsap.to(st._words, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 42%', scrub: true } });
    });
    if (cards.length) gsap.fromTo(cards, { rotationX: -46, y: 170, opacity: 0, transformOrigin: '50% 100%' }, { rotationX: 0, y: 0, opacity: 1, ease: 'none', stagger: 0.16, scrollTrigger: { trigger: '.p-cards', start: 'top 102%', end: 'top 48%', scrub: 1 } });
  }

  /* ---------- big type mask ---------- */
  function turn() {
    if (RM) return;
    $$('.turn').forEach(sec => {
      const a = $('.turn-a', sec);
      gsap.fromTo(a, { clipPath: 'inset(0% 0% 100% 0%)', y: 80 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 88%', end: 'top 30%', scrub: true } });
      gsap.fromTo(a, { backgroundPosition: '100% 50%, 0% 0%' }, { backgroundPosition: '0% 50%, 0% 0%', ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------- information architecture: draws as you scroll ---------- */
  function ia() {
    const view = $('#iaView'), stage = $('#iaStage'), svg = $('#iaSvg'), cap = $('#iaCap');
    const NODES = [
      { id: 'orders', x: 0, y: 300, w: 140, t: 'Order list', k: 'acc' },
      { id: 'rating', x: 200, y: 172, w: 240, t: 'Delivery rating' },
      { id: 'rx', x: 200, y: 236, w: 240, t: 'Return / Exchange', k: 'main' },
      { id: 'help', x: 200, y: 300, w: 240, t: 'Help and support', k: 'hi' },
      { id: 'info', x: 200, y: 364, w: 240, t: 'Item info, address and bill' },
      { id: 'invoice', x: 200, y: 428, w: 240, t: 'Download invoice' },
      { id: 'comment', x: 520, y: 172, w: 250, t: 'Rating + comment' },
      { id: 'vp', x: 520, y: 236, w: 250, t: 'Instant return value prop', d: ['Shown before you start'], k: 'main' },
      { id: 'select', x: 850, y: 236, w: 310, t: 'Select items for return or exchange', d: ['Return, exchange and refund policy', 'Item list: exchange or return, per item', 'Pickup location'], k: 'main' },
      { id: 'exchange', x: 1240, y: 150, w: 250, t: 'Exchange', d: ['Select replacement size', 'Select issue', 'Save'], k: 'main' },
      { id: 'return', x: 1240, y: 336, w: 250, t: 'Return', d: ['Select issue', 'Save'], k: 'main' },
      { id: 'pickup', x: 1570, y: 236, w: 210, t: 'Confirm pickup', d: ['With X items'], k: 'main' },
      { id: 'bank', x: 1570, y: 74, w: 240, t: 'Add bank / UPI details', d: ['Account no. · Name · IFSC', 'UPI ID · Submit'], k: 'br' },
      { id: 'trackx', x: 1870, y: 150, w: 240, t: 'Track exchange', d: ['Exchange status', 'New item', 'Pickup item'], k: 'main' },
      { id: 'cancel', x: 1870, y: 252, w: 120, t: 'Cancel', k: 'br' },
      { id: 'trackr', x: 1870, y: 352, w: 240, t: 'Track return', d: ['Return status', 'Item list'], k: 'main' },
      { id: 'done', x: 2200, y: 252, w: 150, t: 'Completed', k: 'acc' },
    ];
    const W = 2390, H = 470;
    const EDGES = [
      ['orders', 'rating', 170], ['orders', 'help', 170], ['orders', 'info', 170], ['orders', 'invoice', 170],
      ['rating', 'comment'], ['pickup', 'bank', 'v'], ['pickup', 'cancel', 1825],
      ['orders', 'rx', 170, 1], ['rx', 'vp', null, 1], ['vp', 'select', null, 1],
      ['select', 'exchange', 1200, 1], ['select', 'return', 1200, 1],
      ['exchange', 'pickup', 1530, 1], ['return', 'pickup', 1530, 1],
      ['pickup', 'trackx', 1825, 1], ['pickup', 'trackr', 1825, 1],
      ['trackx', 'done', 2155, 1], ['trackr', 'done', 2155, 1],
    ];
    const CAPS = [
      [0, 'Everything you can do with an order hangs off one place.'],
      [480, 'Instant returns are promised up front, before you pick anything.'],
      [820, 'Each item gets its own choice: exchange it or return it.'],
      [1520, 'Exchanges and returns go out together, in a single pickup.'],
      [1830, 'Returns and exchanges are tracked separately, each with its own status.'],
    ];
    const N = {};
    NODES.forEach(n => {
      const el = document.createElement('div');
      el.className = 'node' + (n.k ? ' ' + n.k : '');
      el.style.left = n.x + 'px'; el.style.width = n.w + 'px';
      el.innerHTML = `<b>${n.t}</b>` + (n.d || []).map(d => `<i>${d}</i>`).join('');
      stage.appendChild(el);
      N[n.id] = Object.assign({ el }, n);
    });
    Object.values(N).forEach(n => { n.h = n.el.offsetHeight; n.el.style.top = (n.y - n.h / 2) + 'px'; });
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const NS = 'http://www.w3.org/2000/svg';
    const elbow = (x1, y1, x2, y2, ex, r = 14) => {
      if (Math.abs(y2 - y1) < 1) return `M${x1},${y1}H${x2}`;
      const s = y2 > y1 ? 1 : -1;
      r = Math.min(r, Math.abs(y2 - y1) / 2, ex - x1, x2 - ex);
      return `M${x1},${y1}H${ex - r}Q${ex},${y1} ${ex},${y1 + s * r}V${y2 - s * r}Q${ex},${y2} ${ex + r},${y2}H${x2}`;
    };
    const paths = EDGES.map(([a, b, ex, main]) => {
      const A = N[a], B = N[b];
      let d, x1, x2;
      if (ex === 'v') { const x = A.x + 92; d = `M${x},${A.y - A.h / 2}V${B.y + B.h / 2}`; x1 = A.x + 60; x2 = A.x + 150; }
      else { x1 = A.x + A.w; x2 = B.x; d = elbow(x1, A.y, x2, B.y, ex == null ? (x1 + x2) / 2 : ex); }
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); p.setAttribute('class', 'edge' + (main ? ' main' : ''));
      svg.appendChild(p);
      const L = p.getTotalLength();
      p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      return { p, L, x1, x2, main: !!main };
    });
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 5); dot.setAttribute('class', 'pen'); svg.appendChild(dot);

    let s = 1, vw = 0, vh = 0, padL = 0, ty = 0, maxCam = 0, capI = -1;
    const layout = () => {
      vw = view.clientWidth; vh = view.clientHeight;
      padL = $('.ia-head').getBoundingClientRect().left + parseFloat(getComputedStyle($('.ia-head')).paddingLeft);
      s = innerWidth < 700 ? clamp(vh / (H + 30), 0.7, 0.92) : clamp(vh / (H + 70), 0.7, 1.12);
      ty = Math.max(0, (vh - H * s) / 2);
      maxCam = Math.max(0, W * s + padL * 2 - vw);
    };
    const swapCap = t => {
      if (RM) { cap.textContent = t; return; }
      gsap.to(cap, { opacity: 0, y: -10, duration: 0.18, overwrite: true, onComplete: () => {
        cap.textContent = t; gsap.fromTo(cap, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' });
      } });
    };
    const render = p => {
      const pen = lerp(70, W + 40, p);
      Object.values(N).forEach(n => n.el.classList.toggle('on', pen >= n.x + 6));
      let head = null;
      paths.forEach(e => {
        const f = clamp((pen - e.x1) / Math.max(1, e.x2 - e.x1), 0, 1);
        e.p.style.strokeDashoffset = e.L * (1 - f);
        if (e.main && f > 0 && f < 1) head = { e, f };
      });
      if (head) { const pt = head.e.p.getPointAtLength(head.e.L * head.f); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.style.opacity = 1; }
      else dot.style.opacity = 0;
      const cam = clamp(pen * s - vw * 0.55, 0, maxCam);
      stage.style.transform = `translate3d(${padL - cam}px,${ty}px,0) scale(${s})`;
      let ci = 0; CAPS.forEach((c, i) => { if (pen >= c[0]) ci = i; });
      if (ci !== capI) { capI = ci; swapCap(CAPS[ci][1]); }
    };
    layout();
    if (RM) {
      s = Math.min(1, (vw - padL * 2) / W) || 0.4; ty = 0;
      view.style.height = H * s + 40 + 'px';
      stage.style.transform = `translate3d(${padL}px,20px,0) scale(${s})`;
      paths.forEach(e => { e.p.style.strokeDashoffset = 0; });
      dot.style.opacity = 0; cap.textContent = CAPS[0][1];
      return;
    }
    render(0);
    ScrollTrigger.create({
      trigger: '.ia', start: 'top top', pin: true, scrub: true,
      end: () => '+=' + Math.round(W * s * 1.15 + innerHeight * 0.5),
      onRefresh: self => { layout(); render(self.progress); },
      onUpdate: self => render(self.progress),
    });
    addEventListener('resize', () => { layout(); }, { passive: true });
  }

  /* ---------- first concept ---------- */
  function concept() {
    if (RM) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 801px)', () => {
      $$('.phone').forEach(ph => {
        const sp = +ph.dataset.speed || 1;
        gsap.fromTo(ph, { y: 240 * sp, rotationX: 18, opacity: 0.15 }, { y: -50 * sp, rotationX: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.phones', start: 'top bottom', end: 'bottom 35%', scrub: true } });
      });
      if (FINE) {
        const row = $('.phones-row');
        const ry = gsap.quickTo(row, 'rotationY', { duration: 1.2, ease: 'power3' });
        const rx = gsap.quickTo(row, 'rotationX', { duration: 1.2, ease: 'power3' });
        const move = e => { const r = row.getBoundingClientRect(); ry(((e.clientX - r.left) / r.width - 0.5) * 9); rx(-((e.clientY - r.top) / r.height - 0.5) * 5); };
        const leave = () => { ry(0); rx(0); };
        $('.phones').addEventListener('pointermove', move);
        $('.phones').addEventListener('pointerleave', leave);
        return () => { $('.phones').removeEventListener('pointermove', move); $('.phones').removeEventListener('pointerleave', leave); };
      }
    });
    mm.add('(max-width: 800px)', () => {
      gsap.from('.phone', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.phones', start: 'top 80%' } });
    });
    $$('.notes .note').forEach((n, i) => gsap.from(n, { y: -160, rotation: i ? 14 : -14, opacity: 0, duration: 1.4, ease: 'back.out(1.5)', delay: i * 0.14, scrollTrigger: { trigger: '.notes', start: 'top 82%' } }));
  }

  /* ---------- one card, two ages ---------- */
  function ages() {
    const btns = $$('.seg button'), faces = $$('.oc'), cap = $('#ocCap'), ind = $('.seg-ind');
    const CAPS = ['First 7–10 days: help and support stay up front.', '11+ days: similar products take over.', 'Buy again only shows for beauty and recurring purchases.'];
    let cur = 0, timer = null, touched = false, busy = false;
    const set = i => {
      if (i === cur || busy) return;
      const a = faces[cur], b = faces[i]; cur = i;
      btns.forEach((bt, j) => bt.setAttribute('aria-selected', String(j === i)));
      ind.style.transform = `translateX(${i * 100}%)`;
      if (RM) { a.classList.remove('on'); b.classList.add('on'); cap.textContent = CAPS[i]; return; }
      busy = true;
      gsap.timeline({ onComplete: () => { busy = false; } })
        .to(a, { rotationX: 70, y: -24, opacity: 0, duration: 0.28, ease: 'power2.in', onComplete: () => { a.classList.remove('on'); gsap.set(a, { clearProps: 'all' }); b.classList.add('on'); } })
        .fromTo(b, { rotationX: -70, y: 24, opacity: 0 }, { rotationX: 0, y: 0, opacity: 1, duration: 0.75, ease: 'back.out(1.4)' })
        .to(cap, { opacity: 0, duration: 0.15, onComplete: () => { cap.textContent = CAPS[i]; } }, 0)
        .to(cap, { opacity: 1, duration: 0.35 }, 0.3);
    };
    btns.forEach((bt, i) => bt.addEventListener('click', () => { touched = true; clearInterval(timer); set(i); }));
    $('.seg').addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = (cur + (e.key === 'ArrowRight' ? 1 : 2)) % 3; touched = true; clearInterval(timer); set(n); btns[n].focus();
    });
    if (RM) return;
    ScrollTrigger.create({
      trigger: '.ages-demo', start: 'top 70%', end: 'bottom 20%',
      onToggle: self => {
        clearInterval(timer);
        if (self.isActive && !touched) timer = setInterval(() => set((cur + 1) % 3), 3200);
      },
    });
  }

  /* ---------- explorations: card fan to 3D rail ---------- */
  function rail() {
    const sec = $('#rail'), cards = $$('.rc'), grp = $('#railGroup'), cnt = $('#railCount');
    const GROUPS = ['Order card states', 'Delivered card explorations', 'Refund cards', 'Product cards'];
    const n = cards.length, mid = (n - 1) / 2;
    let VW = 0, X = [], wd = [], ht = [], last = -1;
    const layout = () => {
      VW = sec.clientWidth;
      const k = VW < 700 ? 0.66 : VW < 1100 ? 0.82 : 1;
      let x = 0;
      cards.forEach((c, i) => {
        const img = $('img', c);
        const w = Math.round((c.classList.contains('p') ? 250 : 420) * k);
        const ratio = (img.naturalHeight && img.naturalWidth) ? img.naturalHeight / img.naturalWidth : (+img.getAttribute('height') / +img.getAttribute('width')) || 0.6;
        c.style.width = w + 'px'; wd[i] = w; ht[i] = Math.round(w * ratio);
        X[i] = x + w / 2; x += w + Math.round(60 * k);
      });
    };
    const render = p => {
      const pf = easeIO(clamp(p / 0.16, 0, 1)), pr = clamp((p - 0.16) / 0.84, 0, 1);
      const S = lerp(VW * 0.36 - X[0], VW * 0.64 - X[n - 1], pr);
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => {
        const cx = lerp(VW / 2 + (i - mid) * 12, X[i] + S, pf);
        const rz = lerp((i - mid) * 3.4, 0, pf), y = lerp(Math.abs(i - mid) * 6, 0, pf);
        const d = (cx - VW / 2) / (VW / 2), ad = Math.min(Math.abs(d), 1.6);
        const ry = -clamp(d, -1.6, 1.6) * 34 * pf, tz = -ad * 230 * pf, sc = 1 - ad * 0.06 * pf;
        c.style.transform = `translate3d(${(cx - wd[i] / 2).toFixed(1)}px,${(y - ht[i] / 2).toFixed(1)}px,${tz.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        c.style.zIndex = pf < 0.5 ? n - i : 200 - Math.round(ad * 60);
        c.style.opacity = clamp(1.75 - ad, 0, 1).toFixed(3);
        const dd = Math.abs(cx - VW / 2);
        if (dd < bd) { bd = dd; best = i; }
      });
      if (best !== last) {
        last = best;
        grp.textContent = GROUPS[+cards[best].dataset.g];
        cnt.textContent = `${pad2(best + 1)} / ${pad2(n)}`;
      }
    };
    layout();
    if (RM) return;
    render(0);
    ScrollTrigger.create({
      trigger: sec, start: 'top top', pin: true, scrub: true,
      end: () => '+=' + Math.round((X[n - 1] - X[0]) * 1.05 + innerHeight * 0.7),
      onRefresh: self => { layout(); render(self.progress); },
      onUpdate: self => render(self.progress),
    });
  }

  /* ---------- crumb ---------- */
  const crumbEl = $('#crumb');
  let crumbText = crumbEl.textContent;
  function setCrumb(t) {
    if (!t || t === crumbText) return;
    crumbText = t;
    if (RM) { crumbEl.textContent = t; return; }
    gsap.to(crumbEl, { opacity: 0, duration: 0.15, overwrite: true, onComplete: () => { crumbEl.textContent = crumbText; gsap.to(crumbEl, { opacity: 1, duration: 0.3 }); } });
  }

  /* ---------- the IA, again: three lanes that draw as you scroll ---------- */
  function lanes() {
    const NS = 'http://www.w3.org/2000/svg';
    const U = 50, O = 28, Y = r => O + r * U;
    const DATA = {
      page: {
        W: 800, H: O * 2 + 14.4 * U,
        nodes: [
          { id: 'lp', x: 0, y: Y(7.7), w: 130, t: 'Order LP', k: 'acc' },
          { id: 'rating', x: 190, y: Y(1), w: 210, t: 'Rating' },
          { id: 'status', x: 190, y: Y(4.4), w: 210, t: 'Status' },
          { id: 'items', x: 190, y: Y(7.8), w: 210, t: 'Items' },
          { id: 'rx0', x: 190, y: Y(10), w: 210, t: 'Return / Exchange (0)', k: 'main hi' },
          { id: 'bill', x: 190, y: Y(11.7), w: 210, t: 'Bill amount' },
          { id: 'addr', x: 190, y: Y(13.4), w: 210, t: 'Delivery address' },
          { id: 'help', x: 190, y: Y(14.4), w: 210, t: 'Need help' },
          { id: 'l1', x: 460, y: Y(0), w: 330, t: 'Empty state (LT)' },
          { id: 'l2', x: 460, y: Y(1), w: 330, t: 'Filled state (LT)' },
          { id: 'l3', x: 460, y: Y(2), w: 330, t: 'Comments' },
          { id: 'l4', x: 460, y: Y(3.4), w: 330, t: 'Delivered<em>Time-stamp</em>' },
          { id: 'l5', x: 460, y: Y(4.4), w: 330, t: 'On the way (live tracking)<em>Time-stamp</em>' },
          { id: 'l6', x: 460, y: Y(5.4), w: 330, t: 'Cancelled<em>Time-stamp</em>' },
          { id: 'l7', x: 460, y: Y(6.8), w: 330, t: 'Items kept' },
          { id: 'l8', x: 460, y: Y(7.8), w: 330, t: 'Returned / Exchanged' },
          { id: 'l9', x: 460, y: Y(8.8), w: 330, t: 'Not fulfilled (POD)', k: 'warn' },
          { id: 'l10', x: 460, y: Y(11.2), w: 330, t: 'Original bill' },
          { id: 'l11', x: 460, y: Y(12.2), w: 330, t: 'After return / exchange bill' },
        ],
        edges: [
          ['lp', 'rating', 160], ['lp', 'status', 160], ['lp', 'items', 160], ['lp', 'bill', 160], ['lp', 'addr', 160], ['lp', 'help', 160], ['lp', 'rx0', 160, 1],
          ['rating', 'l1', 430], ['rating', 'l2', 430], ['rating', 'l3', 430],
          ['status', 'l4', 430], ['status', 'l5', 430], ['status', 'l6', 430],
          ['items', 'l7', 430], ['items', 'l8', 430], ['items', 'l9', 430],
          ['bill', 'l10', 430], ['bill', 'l11', 430],
        ],
      },
      raise: {
        W: 1140, H: O * 2 + 4 * U,
        nodes: [
          { id: 'a', x: 0, y: Y(1), w: 210, t: 'Return / Exchange (0)', k: 'main hi' },
          { id: 'b', x: 260, y: Y(1), w: 230, t: 'Instructional video (1st)', k: 'main' },
          { id: 'c', x: 540, y: Y(0), w: 170, t: 'Item selection', k: 'main' },
          { id: 'd', x: 540, y: Y(1), w: 170, t: 'Return', k: 'main' },
          { id: 'e', x: 540, y: Y(3), w: 170, t: 'Exchange', k: 'main' },
          { id: 'f', x: 760, y: Y(1), w: 170, t: 'Qty + reason', k: 'main' },
          { id: 'g', x: 760, y: Y(2), w: 170, t: 'Qty' },
          { id: 'h', x: 760, y: Y(3), w: 170, t: 'Reasons' },
          { id: 'i', x: 760, y: Y(4), w: 170, t: 'Size', k: 'main' },
          { id: 'j', x: 990, y: Y(1), w: 130, t: 'Confirm', k: 'acc' },
        ],
        edges: [
          ['a', 'b', null, 1], ['b', 'c', 515, 1], ['b', 'd', 515, 1], ['b', 'e', 515, 1],
          ['d', 'f', null, 1], ['e', 'g', 735], ['e', 'h', 735], ['e', 'i', 735, 1],
          ['f', 'j', null, 1], ['i', 'j', 960, 1],
        ],
      },
      track: {
        W: 1250, H: O * 2 + 2 * U + 56,
        nodes: [
          { id: 'a', x: 0, y: Y(1), w: 240, t: 'Return / Exchange (1)', d: ['Refund status timeline'], k: 'main hi' },
          { id: 'b', x: 300, y: Y(0), w: 320, t: 'Status + timeline', k: 'main' },
          { id: 'c', x: 300, y: Y(1), w: 320, t: 'All items marked', k: 'main' },
          { id: 'd', x: 300, y: Y(2), w: 320, t: 'Cancel (until rider reached location)', k: 'br' },
          { id: 'e', x: 680, y: Y(1), w: 76, t: 'QC', k: 'main' },
          { id: 'f', x: 800, y: Y(1), w: 140, t: 'Completed', k: 'main' },
          { id: 'g', x: 990, y: Y(0.5), w: 120, t: 'Refund', k: 'main hi' },
          { id: 'h', x: 990, y: Y(1.5), w: 210, t: 'Exchange completed', k: 'acc' },
        ],
        edges: [
          ['a', 'b', 270, 1], ['a', 'c', 270, 1], ['a', 'd', 270],
          ['b', 'e', 650, 1], ['c', 'e', 650, 1], ['d', 'e', 650],
          ['e', 'f', null, 1], ['f', 'g', 965, 1], ['f', 'h', 965, 1],
        ],
        loop: { from: 'g', to: 'a', label: 'Refunds report back to the timeline' },
      },
    };
    const elbow = (x1, y1, x2, y2, ex, r = 12) => {
      if (Math.abs(y2 - y1) < 1) return `M${x1},${y1}H${x2}`;
      const sg = y2 > y1 ? 1 : -1;
      r = Math.min(r, Math.abs(y2 - y1) / 2, ex - x1, x2 - ex);
      return `M${x1},${y1}H${ex - r}Q${ex},${y1} ${ex},${y1 + sg * r}V${y2 - sg * r}Q${ex},${y2} ${ex + r},${y2}H${x2}`;
    };
    $$('.lane').forEach(lane => {
      const key = ['page', 'raise', 'track'].find(c => lane.classList.contains(c));
      const D = DATA[key];
      const view = $('.lane-view', lane), size = $('.lane-size', lane), stage = $('.lane-stage', lane), svg = $('svg', stage);
      const N = {};
      D.nodes.forEach(n => {
        const el = document.createElement('div');
        el.className = 'node' + (n.k ? ' ' + n.k : '');
        el.style.left = n.x + 'px'; el.style.width = n.w + 'px';
        el.innerHTML = `<b>${n.t}</b>` + (n.d || []).map(t => `<i>${t}</i>`).join('');
        stage.appendChild(el);
        N[n.id] = Object.assign({ el }, n);
      });
      Object.values(N).forEach(n => { n.h = n.el.offsetHeight; n.el.style.top = (n.y - n.h / 2) + 'px'; });
      stage.style.width = D.W + 'px'; stage.style.height = D.H + 'px';
      svg.setAttribute('width', D.W); svg.setAttribute('height', D.H); svg.setAttribute('viewBox', `0 0 ${D.W} ${D.H}`);
      const paths = D.edges.map(([a, b, ex, main]) => {
        const A = N[a], B = N[b], x1 = A.x + A.w, x2 = B.x;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', elbow(x1, A.y, x2, B.y, ex == null ? (x1 + x2) / 2 : ex));
        p.setAttribute('class', 'edge' + (main ? ' main' : ''));
        svg.appendChild(p);
        const L = p.getTotalLength();
        p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
        return { p, L, x1, x2 };
      });
      let loop = null, label = null;
      if (D.loop) {
        const A = N[D.loop.from], B = N[D.loop.to];
        const xr = A.x + A.w, yb = D.H - 10, xe = B.x + B.w / 2, r = 12;
        const d = `M${xr},${A.y}H${D.W - 20 - r}Q${D.W - 20},${A.y} ${D.W - 20},${A.y + r}V${yb - r}Q${D.W - 20},${yb} ${D.W - 20 - r},${yb}H${xe + r}Q${xe},${yb} ${xe},${yb - r}V${B.y + B.h / 2}`;
        loop = document.createElementNS(NS, 'path');
        loop.setAttribute('d', d); loop.setAttribute('class', 'edge loop'); svg.appendChild(loop);
        label = document.createElement('span');
        label.className = 'lane-label'; label.textContent = D.loop.label;
        stage.appendChild(label);
        label.style.left = (D.W / 2 - label.offsetWidth / 2) + 'px'; label.style.top = (yb - 9) + 'px';
      }
      let s = 1;
      const layout = () => {
        const avail = view.parentElement.clientWidth;
        s = innerWidth < 800 ? 0.84 : Math.max(0.78, Math.min(1, avail / D.W));
        stage.style.transform = `scale(${s})`;
        size.style.width = D.W * s + 'px'; size.style.height = D.H * s + 'px';
      };
      const render = p => {
        const pen = lerp(-30, D.W + 30, p);
        Object.values(N).forEach(n => n.el.classList.toggle('on', pen >= n.x + 6));
        paths.forEach(e => { const f = clamp((pen - e.x1) / Math.max(1, e.x2 - e.x1), 0, 1); e.p.style.strokeDashoffset = e.L * (1 - f); });
        if (loop) { const on = pen >= D.W - 10; loop.classList.toggle('on', on); label.classList.toggle('on', on); }
        const max = view.scrollWidth - view.clientWidth;
        if (max > 2) view.scrollLeft = clamp(pen * s - view.clientWidth * 0.6, 0, max);
      };
      layout();
      if (RM) { render(1); return; }
      render(0);
      ScrollTrigger.create({
        trigger: lane, start: 'top 82%', end: () => (innerWidth < 800 ? 'bottom 35%' : 'bottom 55%'), scrub: true,
        onRefresh: self => { layout(); render(self.progress); },
        onUpdate: self => render(self.progress),
      });
    });
  }

  /* ---------- story: one pinned phone, the flow plays as you scroll ---------- */
  function story(sec) {
    const screen = $('.screen', sec), hl = $('.hl', sec);
    const D = RM ? 0 : 1;
    const imgs = {};
    $$('.scr[data-k]', screen).forEach(el => { imgs[el.dataset.k] = el; });
    const steps = $$('.step', sec).map(el => ({
      el, k: el.dataset.img, mode: el.dataset.mode || 'fade', scroll: +(el.dataset.scroll || 0),
      hl: el.dataset.hl ? el.dataset.hl.split(',').map(Number) : null, crumb: el.dataset.crumb,
    }));
    const SW = 720, SH = 1560;
    let cur = -1, curK = null;
    const natH = k => { const im = $('img', imgs[k]); return (+im.getAttribute('height') || SH) * SW / (+im.getAttribute('width') || SW); };
    const offsetOf = st => Math.max(0, natH(st.k) - SH) * st.scroll;
    const place = (st, animate) => {
      const k = screen.clientWidth / SW, off = offsetOf(st);
      gsap.to(imgs[st.k], { y: -off * k, duration: animate ? 0.9 * D : 0, ease: 'power3.inOut', overwrite: 'auto' });
      if (st.hl) {
        const [x, y, w, h] = st.hl;
        gsap.to(hl, { x: x * k - 4, y: (y - off) * k - 4, width: w * k + 8, height: h * k + 8, opacity: 1, duration: animate ? 0.75 * D : 0, delay: animate ? 0.3 * D : 0, ease: 'power3.inOut', overwrite: true });
      } else gsap.to(hl, { opacity: 0, duration: 0.3 * D, overwrite: true });
    };
    const show = i => {
      if (i === cur) return;
      const prev = cur; cur = i;
      steps.forEach((st, j) => st.el.classList.toggle('on', j === i));
      const st = steps[i];
      setCrumb(st.crumb);
      if (prev < 0) {
        Object.entries(imgs).forEach(([k, im]) => gsap.set(im, { autoAlpha: k === st.k ? 1 : 0, zIndex: k === st.k ? 2 : 0 }));
        curK = st.k; place(st, false); return;
      }
      if (st.k !== curK) {
        const inEl = imgs[st.k], outEl = imgs[curK], fwd = i > prev;
        const mode = fwd ? st.mode : steps[prev].mode;
        gsap.killTweensOf([inEl, outEl]);
        Object.values(imgs).forEach(im => { if (im !== inEl && im !== outEl) gsap.set(im, { autoAlpha: 0, zIndex: 0 }); });
        const k = screen.clientWidth / SW;
        gsap.set(inEl, { y: -offsetOf(st) * k, xPercent: 0, clipPath: 'inset(0% 0% 0% 0%)' });
        const hideOut = () => gsap.set(outEl, { autoAlpha: 0, xPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', zIndex: 0 });
        if (mode === 'push') {
          gsap.set(inEl, { autoAlpha: 1, zIndex: 2 }); gsap.set(outEl, { zIndex: 1 });
          gsap.fromTo(inEl, { xPercent: fwd ? 100 : -30 }, { xPercent: 0, duration: 0.75 * D, ease: 'power3.inOut' });
          gsap.to(outEl, { xPercent: fwd ? -30 : 100, duration: 0.75 * D, ease: 'power3.inOut', onComplete: hideOut });
        } else if (mode === 'sheet' && fwd) {
          gsap.set(inEl, { autoAlpha: 1, zIndex: 2 }); gsap.set(outEl, { zIndex: 1 });
          gsap.fromTo(inEl, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7 * D, ease: 'power3.out', onComplete: hideOut });
        } else if (mode === 'sheet') {
          gsap.set(inEl, { autoAlpha: 1, zIndex: 1 }); gsap.set(outEl, { zIndex: 2 });
          gsap.to(outEl, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.55 * D, ease: 'power3.in', onComplete: hideOut });
        } else {
          gsap.set(inEl, { zIndex: 2 }); gsap.set(outEl, { zIndex: 1 });
          gsap.fromTo(inEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 * D, onComplete: hideOut });
        }
        curK = st.k;
      }
      place(st, true);
    };
    const line = () => (innerWidth < 800 ? '70%' : '58%');
    steps.forEach((st, i) => ScrollTrigger.create({
      trigger: st.el, start: () => 'top ' + line(), end: () => 'bottom ' + line(),
      onToggle: self => { if (self.isActive) show(i); },
    }));
    show(0);
    addEventListener('resize', () => { if (cur >= 0) place(steps[cur], false); }, { passive: true });
  }


  /* ---------- chapter 02: the CX inbox fills up as you scroll ---------- */
  function inbox() {
    const box = $('.inbox');
    if (!box || RM) return;
    const rows = $$('.mail', box).reverse();
    gsap.timeline({ scrollTrigger: { trigger: box, start: 'top bottom', end: 'center 42%', scrub: 0.6 } })
      .fromTo(rows, { height: 0, opacity: 0, x: -24 }, { height: 58, opacity: 1, x: 0, ease: 'power2.out', duration: 1, stagger: 0.55 });
    gsap.from(box, { y: 60, opacity: 0, rotationX: 12, transformPerspective: 1200, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: box, start: 'top 92%' } });
    const nn = $('.n-name');
    if (nn) gsap.from(nn, { y: -140, rotation: 12, opacity: 0, duration: 1.4, ease: 'back.out(1.5)', scrollTrigger: { trigger: nn, start: 'top 86%' } });
  }

  /* ---------- chapter 02: the rating sheet, working ---------- */
  function rateDemo() {
    const sec = $('#rate');
    if (!sec) return;
    const scr = $('#rd'), ui = $('.rd-ui', scr), page = $('.rd-page', scr), blur = $('.rd-blur', scr);
    const card = $('.rd-card', scr), sent = $('.rd-sent', scr), scrim = $('.rd-scrim', scr), sheet = $('.rd-sheet', scr);
    const starBox = $('.rd-stars', scr), stars = $$('.rd-stars button', scr), chipBox = $('.rd-chips', scr);
    const more = $('.rd-more', scr), ta = $('textarea', scr), submit = $('.rd-submit', scr);
    const roStars = $('#roStars'), roTags = $('#roTags'), roNote = $('#roNote'), roState = $('#roState');
    const src = $('.scr[data-k="n-delivered"] img');
    if (src) page.src = src.getAttribute('src');
    const SETS = {
      low: ['Delivery agent', 'Damaged packaging', 'Time taken', 'Product quality'],
      high: ['Super fast delivery', 'Price', 'Curated collections', 'Product quality'],
    };
    const MORE = 'Tell us more';
    const D = RM ? 0 : 1;
    let v = 0, grp = null, open = false, done = false, moreOn = false;
    const picked = new Set();
    const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const fit = () => {
      const k = scr.clientWidth / 720;
      if (!k) return;
      ui.style.transform = `scale(${k})`;
      ui.style.height = Math.max(1560, Math.ceil(scr.clientHeight / k)) + 'px';
    };
    // grow or shrink the sheet smoothly when its content changes
    const morph = fn => {
      const h0 = sheet.offsetHeight; fn(); const h1 = sheet.offsetHeight;
      if (D && open && h0 !== h1) gsap.fromTo(sheet, { height: h0 }, { height: h1, duration: 0.5, ease: 'power3.out', overwrite: 'auto', clearProps: 'height' });
    };
    const update = () => {
      roStars.innerHTML = v ? `<span class="ro-st">${'★'.repeat(v)}<i>${'★'.repeat(5 - v)}</i></span>${v} of 5` : '<span class="ro-empty">Not rated yet</span>';
      const tags = [...picked];
      roTags.innerHTML = tags.length ? tags.map(t => `<span class="ro-tag">${esc(t)}</span>`).join('') : '<span class="ro-empty">None yet</span>';
      const note = moreOn ? ta.value.trim() : '';
      roNote.innerHTML = note ? '“' + esc(note.length > 160 ? note.slice(0, 160) + '…' : note) + '”' : '<span class="ro-empty">None yet</span>';
      roState.textContent = done ? 'Sent' : 'Draft';
      roState.classList.toggle('sent', done);
    };
    const chip = t => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'rd-chip' + (t === MORE ? ' more' : '');
      b.setAttribute('aria-pressed', String(t === MORE ? moreOn : picked.has(t)));
      b.innerHTML = esc(t) + (t === MORE ? '<i aria-hidden="true">›</i>' : '');
      b.addEventListener('click', () => {
        if (t === MORE) {
          morph(() => { moreOn = !moreOn; more.classList.toggle('on', moreOn); b.setAttribute('aria-pressed', String(moreOn)); });
          if (moreOn && FINE) ta.focus({ preventScroll: true });
        } else {
          if (picked.has(t)) picked.delete(t); else picked.add(t);
          b.setAttribute('aria-pressed', String(picked.has(t)));
          if (D) gsap.fromTo(b, { scale: 0.92 }, { scale: 1, duration: 0.45, ease: 'back.out(3)' });
        }
        update();
      });
      return b;
    };
    const buildChips = () => {
      chipBox.textContent = '';
      if (!grp) return;
      [...SETS[grp], MORE].forEach(t => chipBox.appendChild(chip(t)));
      if (D) gsap.from(chipBox.children, { y: 16, opacity: 0, scale: 0.9, duration: 0.5, ease: 'back.out(1.6)', stagger: 0.045 });
    };
    // 1–3 stars ask what went wrong, 4–5 ask what worked
    const rate = n => {
      v = n;
      stars.forEach((s, i) => { s.classList.toggle('on', i < n); s.setAttribute('aria-checked', String(i === n - 1)); });
      if (D) gsap.fromTo(stars.slice(0, n), { scale: 0.6, rotation: -14 }, { scale: 1, rotation: 0, duration: 0.55, ease: 'back.out(3)', stagger: 0.045, overwrite: true });
      const g = n <= 3 ? 'low' : 'high';
      if (g !== grp) morph(() => { grp = g; picked.clear(); buildChips(); });
      update();
    };
    const reset = () => {
      v = 0; grp = null; moreOn = false; done = false; picked.clear(); ta.value = '';
      stars.forEach(s => { s.classList.remove('on'); s.setAttribute('aria-checked', 'false'); });
      chipBox.textContent = ''; more.classList.remove('on');
      gsap.to(sent, { autoAlpha: 0, duration: 0.25 * D });
      update();
    };
    const openSheet = () => {
      if (open) return;
      if (done) reset();
      open = true; scr.classList.remove('hint'); scr.classList.add('open'); sheet.inert = false;
      gsap.to(blur, { opacity: 1, duration: 0.45 * D, ease: 'power2.out' });
      gsap.fromTo(sheet, { yPercent: 105, autoAlpha: 1 }, { yPercent: 0, duration: 0.65 * D, ease: 'power3.out' });
      setTimeout(() => stars[0].focus({ preventScroll: true }), 400 * D);
    };
    const closeSheet = isSent => {
      if (!open) return;
      open = false; scr.classList.remove('open'); sheet.inert = true;
      gsap.to(sheet, { yPercent: 105, duration: 0.5 * D, ease: 'power3.in', onComplete: () => gsap.set(sheet, { autoAlpha: 0 }) });
      gsap.to(blur, { opacity: 0, duration: 0.45 * D, delay: 0.15 * D });
      if (isSent) {
        done = true; update();
        gsap.fromTo(sent, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.55 * D, delay: 0.35 * D, ease: 'back.out(2)' });
        if (D) gsap.fromTo(roState, { scale: 0.8 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', delay: 0.3 });
      }
      card.focus({ preventScroll: true });
    };
    card.addEventListener('click', openSheet);
    scrim.addEventListener('click', () => closeSheet(false));
    stars.forEach((s, i) => {
      s.addEventListener('click', () => rate(i + 1));
      if (FINE) {
        s.addEventListener('pointerenter', () => stars.forEach((t, j) => t.classList.toggle('pv', j <= i)));
        s.addEventListener('pointerleave', () => stars.forEach(t => t.classList.remove('pv')));
      }
    });
    starBox.addEventListener('keydown', e => {
      if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return;
      e.preventDefault();
      const n = clamp((v || 0) + (/Right|Up/.test(e.key) ? 1 : -1), 1, 5);
      rate(n); stars[n - 1].focus();
    });
    ta.addEventListener('input', update);
    sheet.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(false); });
    submit.addEventListener('click', () => {
      if (!v) { gsap.fromTo(starBox, { x: -14 }, { x: 0, duration: 0.6 * D, ease: 'elastic.out(1,.3)' }); stars[0].focus({ preventScroll: true }); return; }
      closeSheet(true);
    });
    // focusing the textarea must never scroll the phone's screen
    [scr, ui].forEach(el => el.addEventListener('scroll', () => { el.scrollTop = 0; el.scrollLeft = 0; }));
    fit(); update();
    gsap.set(sheet, { y: 0, yPercent: 105, autoAlpha: 0 });
    addEventListener('resize', fit, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(fit).observe(scr);
  }

  /* ---------- zooming out: canvas zoom, then the shipped board pans ---------- */
  function zoom() {
    const sec = $('#zoom');
    if (!sec || RM) return;
    const win = $('#zoomWin'), A = $('#zoomA'), imgA = $('img', A), B = $('#zoomB'), imgB = $('img', B), cur = $('#zoomCursor');
    const ta = $('.zt.a', sec), tb = $('.zt.b', sec), ca = $('.zc.a', sec), cb = $('.zc.b', sec);
    const FOCUS = [0.462, 0.507];
    const PATH = [[0.462, 0.507], [0.196, 0.543], [0.239, 0.192], [0.662, 0.239], [0.697, 0.405], [0.755, 0.453]];
    let W = 0, H = 0, iw = 0, ih = 0, il = 0, it = 0, bw = 0, S1 = 1;
    const layout = () => {
      W = win.clientWidth; H = win.clientHeight;
      const r = (+imgA.getAttribute('width')) / (+imgA.getAttribute('height'));
      iw = Math.min(W, H * r); ih = iw / r; il = (W - iw) / 2; it = (H - ih) / 2;
      S1 = W < 700 ? Math.min(1.6, (H * 0.9) / ih) : 1;
      const hb = Math.min(H * 0.92, 600), rb = (+imgB.getAttribute('width')) / (+imgB.getAttribute('height'));
      bw = hb * rb;
    };
    const ptAt = (u, v, S, ox, oy) => [ox + (il + u * iw - ox) * S, oy + (it + v * ih - oy) * S];
    const render = p => {
      const pa = easeIO(clamp(p / 0.42, 0, 1));
      const S = lerp(Math.max(2.4, S1 * 1.7), S1, pa);
      const ox = il + FOCUS[0] * iw, oy = it + FOCUS[1] * ih;
      A.style.transformOrigin = `${ox}px ${oy}px`;
      A.style.transform = `scale(${S.toFixed(4)})`;
      const seg = clamp(p / 0.44, 0, 1) * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(seg)), f = easeIO(seg - i);
      const u = lerp(PATH[i][0], PATH[i + 1][0], f), v = lerp(PATH[i][1], PATH[i + 1][1], f);
      const [cx, cy] = ptAt(u, v, S, ox, oy);
      const t = clamp((p - 0.44) / 0.14, 0, 1);
      cur.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      cur.style.opacity = (1 - t * 2.5).toFixed(3);
      B.style.clipPath = `circle(${(easeIO(t) * 80).toFixed(2)}% at 50% 50%)`;
      const te = easeIO(t);
      ta.style.transform = `translate3d(0,${(-te * 112).toFixed(2)}%,0)`;
      tb.style.transform = `translate3d(0,${((1 - te) * 112).toFixed(2)}%,0)`;
      tb.style.opacity = 1;
      ca.style.opacity = clamp(1 - t * 2, 0, 1).toFixed(3);
      cb.style.opacity = clamp(t * 2 - 1, 0, 1).toFixed(3);
      const pc = easeIO(clamp((p - 0.6) / 0.4, 0, 1));
      const pad = Math.min(48, W * 0.04);
      const startX = Math.max(pad, (W - bw) / 2), endX = Math.min(startX, W - bw - pad);
      imgB.style.transform = `translate3d(${lerp(startX, endX, pc).toFixed(1)}px,0,0) scale(${lerp(1.06, 1, pc).toFixed(4)})`;
    };
    layout(); render(0);
    ScrollTrigger.create({
      trigger: sec, start: 'top top', pin: true, scrub: true,
      end: () => '+=' + Math.round(innerHeight * 2.4 + Math.max(0, bw - W) * 0.8),
      onRefresh: self => { layout(); render(self.progress); },
      onUpdate: self => render(self.progress),
    });
  }

  /* ---------- results ---------- */
  function results() {
    $$('.cnt').forEach(el => {
      const to = +el.dataset.to;
      if (RM) return;
      const o = { v: 0 };
      el.textContent = '0';
      gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
    });
  }

  /* ---------- end + chrome ---------- */
  function chrome() {
    if (!RM) {
      gsap.to('.prog', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
      gsap.fromTo('.next-img', { yPercent: 18, rotation: -6 }, { yPercent: -10, rotation: 4, ease: 'none', scrollTrigger: { trigger: '.next', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }
    $$('section[data-crumb]').forEach(sec => ScrollTrigger.create({
      trigger: sec.parentElement && sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec,
      start: 'top 55%', end: 'bottom 55%',
      onToggle: self => { if (self.isActive && !sec.classList.contains('story')) setCrumb(sec.dataset.crumb); },
    }));
  }

  const start = () => {
    reveals();
    cover();
    index();
    chapter();
    problem();
    turn();
    ia();
    concept();
    ages();
    rail();
    lanes();
    $$('.story').forEach(story);
    zoom();
    results();
    inbox();
    rateDemo();
    chrome();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    window.__ss = { lenis, ScrollTrigger };
  };
  const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(() => requestAnimationFrame(start));
})();
