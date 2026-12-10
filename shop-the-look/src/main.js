(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mod = (a, n) => ((a % n) + n) % n;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const D = RM ? 0 : 1;
  const small = () => innerWidth < 800;
  document.documentElement.classList.add(RM ? 'rm' : 'motion');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  // a light tap on Android, like the haptics note asks for (iOS browsers ignore it)
  const buzz = p => { try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(p); } catch (e) { /* no haptics */ } }; // only after the visitor has touched the page

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- the garments (each image is listed once, so it is embedded once) ---------- */
  const G = {
    'top-vest': 'img/g/top-vest.webp', 'top-polo': 'img/g/top-polo.webp', 'top-shirt': 'img/g/top-shirt.webp', 'top-cardigan': 'img/g/top-cardigan.webp',
    'top-breton': 'img/g/top-breton.webp', 'top-sweat': 'img/g/top-sweat.webp', 'top-tank': 'img/g/top-tank.webp',
    'bot-skirt': 'img/g/bot-skirt.webp', 'bot-beige': 'img/g/bot-beige.webp', 'bot-grey': 'img/g/bot-grey.webp',
    'bot-jeans': 'img/g/bot-jeans.webp', 'bot-cargo': 'img/g/bot-cargo.webp', 'bot-shorts': 'img/g/bot-shorts.webp',
    'dress-black': 'img/g/dress-black.webp', 'dress-red': 'img/g/dress-red.webp', 'dress-green': 'img/g/dress-green.webp',
    'shoe-sneaker': 'img/g/shoe-sneaker.webp', 'shoe-pumps': 'img/g/shoe-pumps.webp', 'shoe-loafer': 'img/g/shoe-loafer.webp', 'shoe-flats': 'img/g/shoe-flats.webp',
    'shoe-white': 'img/g/shoe-white.webp', 'shoe-runner': 'img/g/shoe-runner.webp', 'shoe-sandal': 'img/g/shoe-sandal.webp',
    'shoe-strappy': 'img/g/shoe-strappy.webp', 'shoe-gold': 'img/g/shoe-gold.webp', 'shoe-red': 'img/g/shoe-red.webp',
  };
  const NAMES = {
    'top-vest': 'Cable-knit vest', 'top-polo': 'Green stripe knit polo', 'top-shirt': 'Striped shirt', 'top-cardigan': 'Cable cardigan',
    'top-breton': 'Breton top', 'top-sweat': 'Sage sweatshirt', 'top-tank': 'Ribbed tank',
    'bot-skirt': 'Brown midi skirt', 'bot-beige': 'Beige trousers', 'bot-grey': 'Grey trousers', 'bot-jeans': 'Straight jeans', 'bot-cargo': 'Cargo trousers', 'bot-shorts': 'Denim shorts',
    'dress-black': 'Black slip dress', 'dress-red': 'Red mini dress', 'dress-green': 'Emerald satin dress',
    'shoe-sneaker': 'Blue sneakers', 'shoe-pumps': 'Slingback pumps', 'shoe-loafer': 'Black loafers', 'shoe-flats': 'Ballet flats', 'shoe-white': 'White sneakers',
    'shoe-runner': 'Grey runners', 'shoe-sandal': 'Tan sandals', 'shoe-strappy': 'Strappy heels', 'shoe-gold': 'Gold heels', 'shoe-red': 'Red pumps',
  };
  // slot heights from the spec, in points: Top 192, Bottom 208, Footwear 104; a dress takes Top + gap + Bottom
  const SLOT = { top: 192, bot: 208, foot: 104, dress: 392 };
  const GAP = 16;
  const COLLECTIONS = [
    { name: 'Office slayers', rows: [['top', ['top-vest', 'top-polo', 'top-shirt', 'top-cardigan']], ['bot', ['bot-skirt', 'bot-beige', 'bot-grey']], ['foot', ['shoe-sneaker', 'shoe-pumps', 'shoe-loafer', 'shoe-flats']]] },
    { name: 'Weekend', rows: [['top', ['top-breton', 'top-sweat', 'top-tank']], ['bot', ['bot-jeans', 'bot-cargo', 'bot-shorts']], ['foot', ['shoe-white', 'shoe-runner', 'shoe-sandal']]] },
    { name: 'Night out', rows: [['dress', ['dress-black', 'dress-red', 'dress-green']], ['foot', ['shoe-strappy', 'shoe-gold', 'shoe-red']]] },
  ];

  /* ---------- word splitting (keeps inline elements) ---------- */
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
        } else if (n.nodeType === 1) { const c = n.cloneNode(false); parent.appendChild(c); walk(n, c); }
      });
    };
    const frag = document.createElement('div');
    walk(el, frag);
    el.textContent = '';
    Array.from(frag.childNodes).forEach(n => el.appendChild(n));
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    return out;
  }

  /* ---------- crumb ---------- */
  const crumbEl = $('#crumb');
  let crumbNow = crumbEl.textContent;
  function setCrumb(t) {
    if (!t || t === crumbNow) return;
    crumbNow = t;
    if (RM) { crumbEl.textContent = t; return; }
    gsap.to(crumbEl, { opacity: 0, y: -6, duration: 0.18, onComplete: () => { crumbEl.textContent = t; gsap.fromTo(crumbEl, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3 }); } });
  }

  /* ---------- the tactile switcher: press, roll the ribs ---------- */
  function press(btn, dir = 1) {
    btn.classList.add('press');
    setTimeout(() => btn.classList.remove('press'), 150);
    const roll = $('.sw-roll', btn);
    roll._rx = (roll._rx || 0) - 54 * dir;
    gsap.to(roll, { '--rx': roll._rx + 'px', duration: 0.7 * D, ease: 'power3.out' });
  }

  /* ---------- a swipeable row of 1:1 tiles that wraps around ---------- */
  class Row {
    constructor(host, kind, keys, unit) {
      this.kind = kind; this.keys = keys;
      const reps = Math.ceil(8 / keys.length);
      this.list = Array.from({ length: reps }, () => keys).flat();
      this.n = this.list.length;
      this.pos = 0;
      this.el = document.createElement('div');
      this.el.className = 'row row-' + kind;
      this.tiles = this.list.map(k => {
        const t = document.createElement('div'); t.className = 't';
        const im = document.createElement('img'); im.src = G[k]; im.alt = ''; im.draggable = false; im.decoding = 'async';
        t.appendChild(im); this.el.appendChild(t); return t;
      });
      host.appendChild(this.el);
      this.size(unit);
    }
    size(unit) {
      this.h = SLOT[this.kind] * unit;
      this.el.style.height = this.h + 'px';
      this.step = this.kind === 'dress' ? this.h * 0.62 : this.kind === 'foot' ? this.h * 1.55 : this.h * 1.08;
      this.render();
    }
    get key() { return this.list[mod(Math.round(this.pos), this.n)]; }
    render() {
      const n = this.n;
      this.tiles.forEach((t, i) => {
        let d = mod(i - this.pos + n / 2, n) - n / 2;
        const a = Math.abs(d);
        const s = 1 - Math.min(a, 1) * 0.18;
        t.style.transform = `translateX(calc(-50% + ${d * this.step}px)) scale(${s})`;
        t.style.opacity = a > 2.2 ? 0 : String(1 - Math.min(a, 1.5) * 0.42);
        t.style.zIndex = String(10 - Math.round(a));
      });
    }
  }

  /* ---------------- hero: the phase 2 dial, playable ---------------- */
  // fabric for each collection on the dial (listed once, so each is embedded once)
  const FAB = { office: 'img/f/office.webp', winter: 'img/f/winter.webp', brunch: 'img/f/brunch.webp', party: 'img/f/party.webp', formals: 'img/f/formals.webp', street: 'img/f/street.webp' };
  const DIAL = [
    { name: 'Office slayers', f: FAB.office, look: [['top', 'top-vest'], ['bot', 'bot-skirt'], ['foot', 'shoe-sneaker']] },
    { name: 'Winter', f: FAB.winter, look: [['top', 'top-cardigan'], ['bot', 'bot-jeans'], ['foot', 'shoe-white']] },
    { name: 'Brunch ready', f: FAB.brunch, look: [['top', 'top-breton'], ['bot', 'bot-shorts'], ['foot', 'shoe-sandal']] },
    { name: 'Party wear', f: FAB.party, look: [['dress', 'dress-red'], ['foot', 'shoe-gold']] },
    { name: 'Formals', f: FAB.formals, look: [['top', 'top-shirt'], ['bot', 'bot-grey'], ['foot', 'shoe-loafer']] },
    { name: 'Street fit', f: FAB.street, look: [['top', 'top-sweat'], ['bot', 'bot-cargo'], ['foot', 'shoe-runner']] },
  ];
  function hero() {
    const title = $('.hero-title');
    const tw = splitWords(title);
    const wrap = $('.stage-wrap'), stage = $('#stage'), dial = $('#dial'), ring = $('.dial-ring', dial);
    const win = $('.dial-win', dial), tex = $$('.dial-tex i', dial), nameEl = $('.dial-name', dial);
    const look = $('.look', stage), add = $('.st-add', stage), addIn = $('.st-add-in', add), bag = $('.st-bag', stage), badge = $('.st-badge', stage);
    const N = DIAL.length, TH = 360 / N;
    const st = { a: 0 };
    let idx = 0, texBase = null, used = false, busy = false, setEl = null, inBag = 0;
    const added = new Set();
    const labs = DIAL.map(d => { const l = document.createElement('span'); l.className = 'dial-lab'; l.textContent = d.name; ring.appendChild(l); return l; });
    const SW = () => stage.clientWidth;
    const u = () => SW() / 560;
    const LOOK_H = 192 + GAP + 208 + GAP + 104;
    const H = { top: 192, bot: 208, foot: 104, dress: 192 + GAP + 208 };

    /* the drum: two fabric panels slide past, names ride a tilted ring around it */
    const render = () => {
      const a = st.a, base = Math.floor(a), f = a - base;
      if (base !== texBase) {
        texBase = base;
        tex[0].style.backgroundImage = `url("${DIAL[mod(base, N)].f}")`;
        tex[1].style.backgroundImage = `url("${DIAL[mod(base + 1, N)].f}")`;
      }
      tex[0].style.transform = `translateX(${-f * 100}%)`;
      tex[1].style.transform = `translateX(${(1 - f) * 100}%)`;
      const near = mod(Math.round(a), N);
      nameEl.textContent = DIAL[near].name;
      nameEl.style.opacity = String(1 - Math.min(1, Math.abs(a - Math.round(a)) * 3.2));
      const w = SW();
      labs.forEach((l, i) => {
        const d = mod(i - a + N / 2, N) - N / 2, ad = Math.abs(d), phi = d * 0.95;
        const x = Math.sin(clamp(phi, -1.5, 1.5)) * w * 0.43, y = -(1 - Math.cos(phi)) * w * 0.11;
        l.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${-phi * 22}deg) scale(${1 - Math.min(ad, 1.6) * 0.14})`;
        l.style.opacity = String(ad < 0.42 ? 0 : ad < 0.75 ? (ad - 0.42) / 0.33 : ad > 1.55 ? 0 : ad > 1.2 ? (1.55 - ad) / 0.35 : 1);
      });
    };

    /* the look: pieces fly out the way the dial turned, the next ones fly in from the other side */
    const sizeLook = () => { look.style.height = LOOK_H * u() + 'px'; if (setEl) $$('.slot', setEl).forEach(sl => { sl.style.height = H[sl.dataset.k] * u() + 'px'; }); if (setEl) setEl.style.gap = GAP * u() + 'px'; };
    const showLook = (i, dir, instant) => {
      const old = setEl;
      const set = document.createElement('div'); set.className = 'look-set';
      set.style.gap = GAP * u() + 'px';
      DIAL[i].look.forEach(([k, key]) => {
        const sl = document.createElement('div'); sl.className = 'slot'; sl.dataset.k = k; sl.style.height = H[k] * u() + 'px';
        const im = document.createElement('img'); im.src = G[key]; im.alt = NAMES[key]; im.draggable = false;
        im.addEventListener('click', () => { buzz(8); if (D) gsap.fromTo(im, { rotation: -6, scale: 1.06 }, { rotation: 0, scale: 1, duration: 0.7, ease: 'elastic.out(1,.35)' }); });
        sl.appendChild(im); set.appendChild(sl);
      });
      look.appendChild(set); setEl = set;
      const w = SW();
      if (old) {
        const outs = $$('img', old);
        if (!D || instant) old.remove();
        else gsap.to(outs, { x: () => -dir * w * gsap.utils.random(0.85, 1.05), y: () => gsap.utils.random(-60, 60), rotation: () => -dir * gsap.utils.random(18, 40), opacity: 0, filter: 'blur(3px)', duration: 0.5, ease: 'power2.in', stagger: 0.05, onComplete: () => old.remove() });
      }
      if (D && !instant) gsap.from($$('img', set), { x: () => dir * w * gsap.utils.random(0.8, 1.0), y: () => gsap.utils.random(-80, 80), rotation: () => dir * gsap.utils.random(16, 34), scale: 0.8, opacity: 0, duration: 0.95, ease: 'back.out(1.3)', stagger: 0.08, delay: old ? 0.16 : 0 });
      setAdd(added.has(i));
      dial.setAttribute('aria-valuenow', String(i + 1)); dial.setAttribute('aria-valuetext', DIAL[i].name);
    };
    const setAdd = on => {
      add.classList.toggle('added', on);
      addIn.innerHTML = on ? '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Added' : 'Add entire look';
    };

    /* spinning */
    const settle = (target, ms) => {
      gsap.to(st, { a: target, duration: (ms || 0.6) * D, ease: 'power3.out', overwrite: true, onUpdate: tick, onComplete: () => {
        st.a = target; render();
        const ni = mod(target, N);
        if (ni !== idx) { const dir = Math.sign(target - prevA) || 1; idx = ni; showLook(idx, dir); }
        prevA = target;
      } });
    };
    let prevA = 0, lastTick = 0;
    const tick = () => { render(); const r = Math.round(st.a); if (r !== lastTick) { lastTick = r; buzz(6); } };
    const markUsed = () => { if (!used) { used = true; stage.classList.add('used'); } };
    let x0 = 0, a0 = 0, lastX = 0, lastT = 0, v = 0, drag = false, pid = null;
    const segPx = () => win.clientWidth * 0.9;
    dial.addEventListener('pointerdown', e => {
      drag = true; pid = e.pointerId; x0 = lastX = e.clientX; lastT = performance.now(); a0 = st.a; v = 0;
      gsap.killTweensOf(st); dial.setPointerCapture(pid); markUsed();
    });
    dial.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== pid) return;
      const now = performance.now();
      v = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now;
      st.a = a0 - (e.clientX - x0) / segPx(); tick();
    });
    const up = e => {
      if (!drag || e.pointerId !== pid) return;
      drag = false;
      let target = Math.round(st.a - v * 220 / segPx());
      if (Math.abs(e.clientX - x0) < 6) { const r = dial.getBoundingClientRect(); target = Math.round(a0) + (e.clientX > r.left + r.width / 2 ? 1 : -1); }
      settle(target, 0.75);
    };
    dial.addEventListener('pointerup', up); dial.addEventListener('pointercancel', up);
    dial.addEventListener('keydown', e => {
      if (!/Arrow(Left|Right|Up|Down)/.test(e.key)) return;
      e.preventDefault(); markUsed();
      settle(Math.round(st.a) + (/Right|Down/.test(e.key) ? 1 : -1), 0.6);
    });

    /* add the entire look: each piece flies into the bag */
    add.addEventListener('click', () => {
      if (busy) return;
      markUsed();
      if (added.has(idx)) { if (D) gsap.fromTo(add, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,.3)' }); return; }
      busy = true; buzz(12);
      const pieces = $$('img', setEl), b = bag.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      let landed = 0;
      const arrive = () => {
        if (++landed < pieces.length) return;
        inBag += pieces.length; added.add(idx);
        badge.textContent = inBag; bag.setAttribute('aria-label', `Bag: ${inBag} pieces`);
        if (D) {
          gsap.fromTo(badge, { scale: 0.3 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
          gsap.fromTo(bag, { rotation: -14 }, { rotation: 0, duration: 0.8, ease: 'elastic.out(1,.3)' });
        } else gsap.set(badge, { scale: 1 });
        setAdd(true); buzz([10, 40, 14]); busy = false;
      };
      pieces.forEach((im, i) => {
        const r = im.getBoundingClientRect();
        if (!D) { arrive(); return; }
        const c = im.cloneNode(); c.className = 'fly';
        Object.assign(c.style, { width: r.width + 'px', height: r.height + 'px' });
        document.body.appendChild(c);
        gsap.set(c, { x: r.left, y: r.top });
        const tx = bx - r.width / 2, ty = by - r.height / 2;
        gsap.to(c, { x: tx, duration: 0.8, delay: i * 0.09, ease: 'power1.inOut' });
        gsap.to(c, { y: ty, duration: 0.8, delay: i * 0.09, ease: 'back.in(1.7)' });
        gsap.to(c, { scale: 0.08, rotation: gsap.utils.random(-40, 40), duration: 0.8, delay: i * 0.09, ease: 'power2.in', onComplete: () => { c.remove(); arrive(); } });
        gsap.fromTo(im, { scale: 0.92 }, { scale: 1, duration: 0.6, delay: i * 0.09, ease: 'back.out(3)' });
      });
    });

    const resize = () => { sizeLook(); render(); };
    addEventListener('resize', resize, { passive: true });
    sizeLook();

    if (RM) { render(); showLook(0, 1, true); return; }
    // tilt toward the pointer
    if (FINE) {
      const ry = gsap.quickTo(stage, 'rotationY', { duration: 1.2, ease: 'power3' }), rx = gsap.quickTo(stage, 'rotationX', { duration: 1.2, ease: 'power3' });
      addEventListener('pointermove', e => { if (scrollY > innerHeight) return; ry((e.clientX / innerWidth - 0.5) * 9); rx((e.clientY / innerHeight - 0.5) * -7); }, { passive: true });
    }
    st.a = -2; prevA = 0; render();
    gsap.timeline({ delay: 0.15 })
      .from(tw, { yPercent: 115, duration: 1.4, ease: 'expo.out', stagger: 0.09 })
      .from('.eyebrow span', { y: 20, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 0.2)
      .from(['.hero-sub', '.hero-try'], { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.55)
      .from(wrap, { y: 140, rotation: 6, opacity: 0, duration: 1.5, ease: 'expo.out' }, 0.2)
      .from('.hero-meta dl > div', { y: 20, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, 0.7)
      .to(st, { a: 0, duration: 1.4, ease: 'power3.inOut', onUpdate: tick }, 0.75)
      .add(() => { showLook(0, 1); }, 1.85);
    gsap.to(title, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(wrap, { y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------------- why: the feed where everything looks the same ---------------- */
  function feed() {
    const cols = $('.feed-cols');
    const NC = 5, NR = 9;
    for (let c = 0; c < NC; c++) {
      const col = document.createElement('div'); col.className = 'fcol';
      for (let r = 0; r < NR; r++) {
        const bn = (r + c) % 3 === 0;
        const card = document.createElement('div'); card.className = 'fcard' + (bn ? ' bn' : '');
        card.innerHTML = `<i class="im"></i><i class="ln"></i><i class="ln s"></i>`;
        col.appendChild(card);
      }
      cols.appendChild(col);
    }
    const odd = $('.odd-card');
    odd.innerHTML = ['top-vest', 'bot-skirt', 'shoe-sneaker'].map(k => `<img src="${G[k]}" alt="">`).join('') + '<b>PLAY</b>';
    if (RM) return;
    const colsEls = $$('.fcol', cols);
    gsap.set('.fc', { opacity: 0 });
    gsap.set(['.fc1', '.fc2'], { y: 40 }); gsap.set('.fc3', { y: () => innerHeight * 0.3 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#feed', start: 'top top', end: '+=260%', pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    colsEls.forEach((c, i) => tl.fromTo(c, { yPercent: i % 2 ? -18 : 0 }, { yPercent: i % 2 ? 0 : -18, ease: 'none', duration: 1 }, 0));
    tl.to('.fc1', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.04)
      .to('.fc2', { opacity: 1, y: 0, duration: 0.12, ease: 'power2.out' }, 0.2)
      .to(['.fc1', '.fc2'], { opacity: 0, y: '-=50', duration: 0.1, ease: 'power2.in' }, 0.44)
      .to(cols, { opacity: 0.22, duration: 0.15 }, 0.46)
      .fromTo('.feed-odd', { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.48)
      .fromTo(odd, { scale: 0.34, rotation: -14, y: 60 }, { scale: 1, rotation: 3, y: () => -innerHeight * 0.14, ease: 'back.out(1.6)', duration: 0.24 }, 0.48)
      .to('.fc3', { opacity: 1, y: () => innerHeight * 0.27, duration: 0.14, ease: 'power2.out' }, 0.7)
      .to({}, { duration: 0.12 });
  }

  /* ---------------- generic reveals ---------------- */
  function reveals() {
    $$('[data-reveal]').forEach(el => {
      const ws = splitWords(el);
      if (RM) return;
      gsap.from(ws, { yPercent: 118, duration: 1.25, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('[data-bright]').forEach(el => { el._words = splitWords(el); });
    if (RM) return;
    $$('.rv').forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: 1.15, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
    // the idea: mix, match and shop wobble in
    $$('.idea-q .pop').forEach((p, i) => gsap.fromTo(p, { rotation: 0 }, { rotation: [-6, 5, -4][i], duration: 0.9, ease: 'elastic.out(1,.4)', delay: 0.5 + i * 0.12, scrollTrigger: { trigger: '.idea-q', start: 'top 70%' } }));
    $$('.idea-q .pop').forEach(p => { p.style.display = 'inline-block'; });
  }

  /* ---------------- phase 1 scope ---------------- */
  function scope() {
    if (RM) return;
    gsap.from('.sc', { y: 70, opacity: 0, rotation: (i) => [-3, 2, -2, 3][i], duration: 1.2, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: '.scope-list', start: 'top 85%' } });
    gsap.fromTo('.sc-no s', { '--st': '0%' }, { '--st': '100%', duration: 0.8, ease: 'power3.inOut', scrollTrigger: { trigger: '.sc-no', start: 'top 70%' }, delay: 0.6 });
  }

  /* ---------------- process: from mess to order ---------------- */
  function mess() {
    if (RM) return;
    const arts = ['.a-roxie', '.a-rec', '.a-sizes', '.a-layouts', '.a-dev', '.a-hap'].map(s => $(s));
    const CHAOS = [[18, 9, -14], [-4, -10, 11], [-20, 7, -7], [-36, 16, 9], [-28, -22, -12], [-12, 20, 16]];
    const k = () => (small() ? 0.45 : 1);
    const from = i => ({ x: () => CHAOS[i][0] * innerWidth / 100 * k(), y: () => CHAOS[i][1] * innerHeight / 100 * k(), rotation: CHAOS[i][2], scale: 0.92 });
    const st = small()
      ? { trigger: '.desk', start: 'top 95%', end: 'center 50%', scrub: 0.6, invalidateOnRefresh: true }
      : { trigger: '#mess', start: 'top top', end: '+=140%', pin: true, scrub: 0.6, invalidateOnRefresh: true };
    const tl = gsap.timeline({ scrollTrigger: st });
    arts.forEach((a, i) => tl.fromTo(a, from(i), { x: 0, y: 0, rotation: 0, scale: 1, ease: 'power3.inOut', duration: 0.7 }, 0.05 + i * 0.04));
    tl.from('.desk figcaption', { opacity: 0, duration: 0.15 }, 0.75).to({}, { duration: 0.15 });
  }

  /* ---------------- system: Top + Bottom + Foot ⇄ Dress + Foot ---------------- */
  function system() {
    const stack = $('.stack');
    $$('.bi', stack).forEach(im => { im.src = G[im.dataset.g]; });
    const B = k => $('.s-' + k, stack);
    const seg = $('.seg'), btns = $$('.seg button');
    // spec heights in px with 24 gaps; a dress = top + gap + bottom, so both layouts are the same height
    const A = { head: [0, 100], top: [124, 160], bot: [308, 208], dress: [124, 392], foot: [540, 88], sw: [652, 100], nav: [764, 20] };
    const TOTAL = 784;
    let state = 0, touched = false;
    const lay = (s, anim) => {
      const u = stack.clientHeight / TOTAL, d = anim ? 0.8 * D : 0, ease = 'power3.inOut';
      ['head', 'foot', 'sw', 'nav'].forEach(k => gsap.set(B(k), { top: A[k][0] * u, height: A[k][1] * u }));
      if (s === 0) {
        gsap.to(B('top'), { top: A.top[0] * u, height: A.top[1] * u, opacity: 1, duration: d, ease });
        gsap.to(B('bot'), { top: A.bot[0] * u, height: A.bot[1] * u, opacity: 1, duration: d, ease });
        gsap.to(B('dress'), { top: A.dress[0] * u, height: A.dress[1] * u, opacity: 0, scale: 0.96, duration: d * 0.6, ease });
      } else {
        gsap.to(B('top'), { top: A.dress[0] * u, height: A.dress[1] * u, opacity: 0, duration: d, ease });
        gsap.to(B('bot'), { top: A.dress[0] * u, height: A.dress[1] * u, opacity: 0, duration: d, ease });
        gsap.to(B('dress'), { top: A.dress[0] * u, height: A.dress[1] * u, opacity: 1, scale: 1, duration: d * 0.8, delay: d * 0.25, ease: 'back.out(1.4)' });
      }
      if (anim && D) gsap.fromTo(B('foot'), { y: 0 }, { y: 8, duration: 0.16, yoyo: true, repeat: 1, delay: d * 0.5 });
    };
    const set = (s, user) => {
      if (user) touched = true;
      if (s === state) return;
      state = s; seg.dataset.l = s;
      btns.forEach((b, i) => { b.classList.toggle('on', i === s); b.setAttribute('aria-pressed', String(i === s)); });
      lay(s, true); buzz(10);
    };
    btns.forEach((b, i) => b.addEventListener('click', () => set(i, true)));
    lay(0, false);
    addEventListener('resize', () => lay(state, false), { passive: true });
    if (RM) return;
    // show it once on its own, unless the reader gets there first
    ScrollTrigger.create({ trigger: '.sys-fig', start: 'top 60%', once: true, onEnter: () => {
      gsap.delayedCall(0.9, () => { if (!touched) set(1); });
      gsap.delayedCall(3.4, () => { if (!touched) set(0); });
    } });
    gsap.from('.sys-fig', { y: 80, rotation: 4, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.sys-fig', start: 'top 90%' } });
  }

  /* ---------------- phase 1, screen by screen (pinned phone) ---------------- */
  function story(sec) {
    const screen = $('.screen', sec), hl = $('.hl', sec);
    const imgs = {};
    $$('.scr[data-k]', screen).forEach(el => { imgs[el.dataset.k] = el; });
    $$('video[data-same]', screen).forEach(v => { const s = $(v.dataset.same); if (s) v.src = s.getAttribute('src'); });
    const steps = $$('.step', sec).map(el => ({
      el, k: el.dataset.img, mode: el.dataset.mode || 'fade', hl: el.dataset.hl ? el.dataset.hl.split(',').map(Number) : null, crumb: el.dataset.crumb,
    }));
    const SW = 720;
    let cur = -1, curK = null;
    const playOnly = k => Object.entries(imgs).forEach(([kk, el]) => { const v = $('video', el); if (!v) return; if (kk === k && inView) v.play().catch(() => {}); else v.pause(); });
    let inView = false;
    const place = (st, animate) => {
      const k = screen.clientWidth / SW;
      if (st.hl) {
        const [x, y, w, h] = st.hl;
        gsap.to(hl, { x: x * k - 4, y: y * k - 4, width: w * k + 8, height: h * k + 8, opacity: 1, duration: animate ? 0.75 * D : 0, delay: animate ? 0.3 * D : 0, ease: 'power3.inOut', overwrite: true });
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
        curK = st.k; place(st, false); playOnly(st.k); return;
      }
      if (st.k !== curK) {
        const inEl = imgs[st.k], outEl = imgs[curK], fwd = i > prev;
        const mode = fwd ? st.mode : steps[prev].mode;
        gsap.killTweensOf([inEl, outEl]);
        Object.values(imgs).forEach(im => { if (im !== inEl && im !== outEl) gsap.set(im, { autoAlpha: 0, zIndex: 0 }); });
        gsap.set(inEl, { xPercent: 0, clipPath: 'inset(0% 0% 0% 0%)' });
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
        playOnly(st.k);
      }
      place(st, true);
    };
    const line = () => (small() ? '70%' : '58%');
    steps.forEach((st, i) => ScrollTrigger.create({
      trigger: st.el, start: () => 'top ' + line(), end: () => 'bottom ' + line(),
      onToggle: self => { if (self.isActive) show(i); },
    }));
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: self => { inView = self.isActive; playOnly(curK); } });
    show(0);
    addEventListener('resize', () => { if (cur >= 0) place(steps[cur], false); }, { passive: true });
  }

  /* ---------------- try it: build a look ---------------- */
  function play() {
    const card = $('.b-card'), rowsBox = $('.b-rows', card), name = $('.b-name-in', card), sw = $('#switchB');
    const pCount = $('#pCount'), pMade = $('#pMade');
    const unit = () => card.clientWidth / 470;
    let ci = 0, rows = [], busy = false;
    const made = new Set();
    rowsBox.style.display = 'grid';
    const lookKey = () => ci + ':' + rows.map(r => r.key).join('+');
    const bump = (el, v) => { el.textContent = v; if (D) gsap.fromTo(el, { scale: 1.35, color: '#FF5A1F' }, { scale: 1, color: '#121211', duration: 0.6, ease: 'back.out(3)' }); };
    const count = () => {
      const c = COLLECTIONS[ci].rows.reduce((a, [, ks]) => a * ks.length, 1);
      bump(pCount, c);
    };
    const record = () => { const k = lookKey(); if (!made.has(k)) { made.add(k); bump(pMade, made.size); } };
    const label = r => `${COLLECTIONS[ci].name}: ${r.kind === 'foot' ? 'footwear' : r.kind === 'bot' ? 'bottom' : r.kind}, ${NAMES[r.key]}. Use left and right arrows to change.`;
    const build = () => {
      rowsBox.textContent = '';
      const u = unit();
      rowsBox.style.gap = GAP * u + 'px';
      rows = COLLECTIONS[ci].rows.map(([kind, keys]) => {
        const r = new Row(rowsBox, kind, keys, u);
        r.el.tabIndex = 0; r.el.setAttribute('role', 'group'); r.el.setAttribute('aria-roledescription', 'carousel');
        r.el.setAttribute('aria-label', label(r));
        bindRow(r);
        return r;
      });
    };
    // drag, flick, wheel and arrow keys; a light haptic for every garment that passes
    const settle = (r, target) => {
      gsap.to(r, { pos: target, duration: 0.55 * D, ease: 'power3.out', overwrite: true, onUpdate: () => tick(r), onComplete: () => { r.pos = mod(Math.round(r.pos), r.n); r.render(); r.el.setAttribute('aria-label', label(r)); record(); } });
    };
    const tick = r => { r.render(); const i = Math.round(r.pos); if (i !== r._last) { r._last = i; buzz(6); } };
    function bindRow(r) {
      r._last = 0;
      let x0 = 0, p0 = 0, lastX = 0, lastT = 0, v = 0, drag = false, id = null;
      r.el.addEventListener('pointerdown', e => {
        if (busy) return;
        drag = true; id = e.pointerId; x0 = lastX = e.clientX; lastT = performance.now(); p0 = r.pos; v = 0;
        gsap.killTweensOf(r); r.el.setPointerCapture(id);
      });
      r.el.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== id) return;
        const now = performance.now();
        v = (e.clientX - lastX) / Math.max(1, now - lastT); lastX = e.clientX; lastT = now;
        r.pos = p0 - (e.clientX - x0) / r.step; tick(r);
      });
      const up = e => {
        if (!drag || e.pointerId !== id) return;
        drag = false;
        const moved = Math.abs(e.clientX - x0);
        let target = Math.round(r.pos - v * 180 / r.step);
        if (moved < 6) target = Math.round(p0) + (e.clientX - r.el.getBoundingClientRect().left > r.el.clientWidth / 2 ? 1 : -1);
        settle(r, target);
      };
      r.el.addEventListener('pointerup', up); r.el.addEventListener('pointercancel', up);
      r.el.addEventListener('wheel', e => {
        if (Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 4) return;
        e.preventDefault();
        if (r._wl && performance.now() - r._wl < 260) return;
        r._wl = performance.now(); settle(r, Math.round(r.pos) + Math.sign(e.deltaX));
      }, { passive: false });
      r.el.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault(); settle(r, Math.round(r.pos) + (e.key === 'ArrowRight' ? 1 : -1));
      });
    }
    const switchTo = dir => {
      if (busy) return; busy = true;
      press(sw, dir); buzz([10, 40, 10]);
      const h0 = card.offsetHeight;
      const old = rows.map(r => r.el);
      const next = mod(ci + dir, COLLECTIONS.length);
      const swap = () => {
        ci = next; build();
        name.textContent = COLLECTIONS[ci].name;
        const h1 = card.offsetHeight;
        if (D) {
          gsap.fromTo(card, { height: h0 }, { height: h1, duration: 0.6, ease: 'power3.inOut', clearProps: 'height' });
          gsap.fromTo(name, { yPercent: 100 * dir }, { yPercent: 0, duration: 0.5, ease: 'power3.out' });
          gsap.from(rows.map(r => r.el), { y: -40, opacity: 0, rotation: () => gsap.utils.random(-6, 6), duration: 0.8, ease: 'back.out(1.8)', stagger: 0.08, onComplete: () => { busy = false; } });
        } else busy = false;
        count(); record();
      };
      if (!D) { old.forEach(e => e.remove()); swap(); return; }
      gsap.to(name, { yPercent: -100 * dir, duration: 0.25, ease: 'power2.in' });
      gsap.to(old, { y: 50, opacity: 0, rotation: () => gsap.utils.random(-8, 8), duration: 0.3, ease: 'power2.in', stagger: 0.05, onComplete: swap });
    };
    sw.addEventListener('click', () => switchTo(1));
    $$('.b-arrow', card).forEach(b => b.addEventListener('click', () => switchTo(+b.dataset.d)));
    build(); count(); made.add(lookKey()); pMade.textContent = made.size;
    addEventListener('resize', () => { const u = unit(); rows.forEach(r => r.size(u)); rowsBox.style.gap = GAP * u + 'px'; }, { passive: true });
    if (!RM) gsap.from(card, { y: 90, rotation: -4, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.board', start: 'top 85%' } });
  }

  /* ---------------- phase 1 data: 100 people, under 8 found it, 90–95% of them ordered ---------------- */
  function data() {
    const crowd = $('.crowd');
    const LIT = [13, 26, 38, 44, 57, 71, 86];
    for (let i = 0; i < 100; i++) { const d = document.createElement('i'); if (LIT.includes(i)) d.className = 'lit-to'; crowd.appendChild(d); }
    const dots = $$('i', crowd), lit = dots.filter(d => d.classList.contains('lit-to')), rest = dots.filter(d => !d.classList.contains('lit-to'));
    if (RM) { lit.forEach(d => d.classList.add('lit')); return; }
    gsap.set(['.d1', '.d2'], { opacity: 0, y: 30 });
    gsap.set('.g-fill', { strokeDasharray: '0 100' });
    gsap.set('.g-band', { opacity: 0 });
    const fig = $('.data-fig');
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#data', start: 'top top', end: '+=230%', pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    tl.from(dots, { scale: 0, duration: 0.14, stagger: { each: 0.0012, from: 'center', grid: [10, 10] }, ease: 'back.out(2)' }, 0)
      .to('.d0', { opacity: 0.35, duration: 0.06 }, 0.2)
      .to('.d1', { opacity: 1, y: 0, duration: 0.08 }, 0.2)
      .to(lit, { backgroundColor: '#FF5A1F', boxShadow: '0 0 0 6px rgba(255,90,31,.2)', scale: 1.35, duration: 0.08, stagger: 0.01, ease: 'back.out(3)' }, 0.24)
      .to(rest, { opacity: 0.35, duration: 0.08 }, 0.26)
      .to(lit, { x: (i, el) => { const f = fig.getBoundingClientRect(), r = el.getBoundingClientRect(); return f.left + f.width / 2 - (r.left + r.width / 2); },
                 y: (i, el) => { const f = fig.getBoundingClientRect(), r = el.getBoundingClientRect(); return f.top + f.height / 2 - (r.top + r.height / 2); },
                 scale: 0.4, duration: 0.14, ease: 'power3.in', stagger: 0.006 }, 0.44)
      .to(rest, { opacity: 0, scale: 0.4, duration: 0.1, stagger: { each: 0.0006, from: 'center', grid: [10, 10] } }, 0.46)
      .to(lit, { opacity: 0, duration: 0.04 }, 0.58)
      .to('.gauge', { opacity: 1, duration: 0.05 }, 0.56)
      .to('.g-fill', { strokeDasharray: '90 10', duration: 0.18, ease: 'power2.out' }, 0.58)
      .to('.g-band', { opacity: 1, duration: 0.05 }, 0.74)
      .fromTo('.g-label', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.08, ease: 'back.out(2)' }, 0.66)
      .to('.d1', { opacity: 0.35, duration: 0.06 }, 0.68)
      .to('.d2', { opacity: 1, y: 0, duration: 0.08 }, 0.68)
      .to({}, { duration: 0.14 });
  }

  /* ---------------- phase 2 + the result ---------------- */
  function phase2() {
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(t, { offset: -30, duration: 1.4 }); else t.scrollIntoView();
    }));
    synced($('#p2-ftue'), '.fs');
    synced($('#p2-live'), '.ch');
    // Men / Women: swap the guide without losing its place
    const tog = $('#p2-ftue .gtog');
    $$('button', tog).forEach(b => b.addEventListener('click', () => {
      const g = b.dataset.g, cur = $('#p2-ftue .fv.on'), next = $(`#p2-ftue .fv[data-g="${g}"]`);
      if (cur === next) return;
      tog.dataset.g = g;
      $$('button', tog).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      try { next.currentTime = cur.currentTime; } catch (e) { /* not ready yet */ }
      next.classList.add('on'); cur.classList.remove('on');
      next.play().catch(() => {}); cur.pause();
    }));
    // cutouts on two belts
    const keys = Object.keys(G);
    $$('.cut-row').forEach((row, r) => {
      const ks = r ? keys.slice().reverse() : keys;
      row.innerHTML = ks.concat(ks).map(k => `<img src="${G[k]}" alt="" loading="lazy">`).join('');
    });
    if (RM) return;
    gsap.from('.p2i', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, scrollTrigger: { trigger: '.p2-list', start: 'top 85%' } });
    gsap.from('.duo-ph', { y: 120, rotation: (i) => (i ? 6 : -6), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.15, scrollTrigger: { trigger: '.duo', start: 'top 85%' } });
    // the viewfinder corners close in on the new look
    const vf = { tl: [-1, -1], tr: [1, -1], bl: [-1, 1], br: [1, 1] };
    Object.entries(vf).forEach(([k, [sx, sy]]) => gsap.fromTo(`.vf.${k}`, { x: sx * 90, y: sy * 70, opacity: 0 }, { x: 0, y: 0, opacity: 1, ease: 'power3.out', scrollTrigger: { trigger: '.b-new', start: 'top 85%', end: 'center 55%', scrub: 0.6 } }));
    gsap.fromTo('.b-new-v', { scale: 0.9, rotation: 2 }, { scale: 1, rotation: 0, ease: 'power3.out', scrollTrigger: { trigger: '.b-new', start: 'top 90%', end: 'center 55%', scrub: 0.6 } });
    gsap.from('.b-old', { x: -60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.brand-stage', start: 'top 80%' } });
    gsap.from('.ftue-ph', { y: 100, rotation: 4, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#p2-ftue', start: 'top 80%' } });
    gsap.from('.live-ph', { y: 100, rotation: -4, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#p2-live', start: 'top 80%' } });
    [['.fsteps > li', '.fsteps'], ['.chapters > li', '.chapters']].forEach(([el, tr]) => gsap.from(el, { x: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: tr, start: 'top 85%' } }));
  }
  // steps that follow a video: the current one lights up and its bar fills; tap one to jump there
  function synced(sec, sel) {
    if (!sec) return;
    const items = $$(sel, sec);
    const vid = () => $('video.fv.on', sec) || $('video', sec);
    items.forEach(it => it.addEventListener('click', () => { const v = vid(); try { v.currentTime = +it.dataset.a + 0.05; } catch (e) { /* not ready */ } v.play().catch(() => {}); }));
    let raf = 0;
    const loop = () => {
      const v = vid(), t = v.currentTime || 0;
      items.forEach(it => {
        const a = +it.dataset.a, b = +it.dataset.b, on = t >= a && t < b;
        if (it._on !== on) { it._on = on; it.classList.toggle('on', on); }
        $('.pbar b', it).style.transform = `scaleX(${clamp((t - a) / (b - a), 0, 1)})`;
      });
      raf = requestAnimationFrame(loop);
    };
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: self => { cancelAnimationFrame(raf); if (self.isActive) loop(); } });
  }
  function result() {
    const n = $('.big-n'), plus = $('.big-u i'), burst = $('.burst');
    const keys = ['top-vest', 'shoe-red', 'dress-green', 'bot-jeans', 'top-breton', 'shoe-gold', 'bot-skirt', 'top-polo'];
    burst.innerHTML = keys.map(k => `<img src="${G[k]}" alt="">`).join('');
    const ims = $$('img', burst);
    if (RM) { gsap.set(ims, { opacity: 1, x: (i) => Math.cos(i / ims.length * Math.PI * 2) * 300 - 50, y: (i) => Math.sin(i / ims.length * Math.PI * 2) * 170 - 50 }); return; }
    n.textContent = '0';
    ScrollTrigger.create({ trigger: '.big', start: 'top 75%', once: true, onEnter: () => {
      const o = { v: 0 };
      gsap.to(o, { v: 10, duration: 1.6, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(o.v); } });
      gsap.fromTo('.big', { scale: 0.86 }, { scale: 1, duration: 1.8, ease: 'elastic.out(1,.45)' });
      gsap.fromTo(plus, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.9, delay: 1.3, ease: 'back.out(3)' });
      // garments settle on the left and right of the number, never over the words
      const RX = Math.min(innerWidth / 2 - 70, innerWidth * 0.36), RY = $('.big-n').offsetHeight * 0.36;
      ims.forEach((im, i) => {
        const side = i % 2 ? 1 : -1, j = Math.floor(i / 2);
        const w = im.offsetWidth / 2;
        const tx = side * (RX - (j % 2) * 70) - w, ty = (j / 3 - 0.5) * 2 * RY - w;
        gsap.fromTo(im, { x: -w, y: -w, scale: 0.2, opacity: 0, rotation: 0 },
          { x: tx, y: ty, scale: 1, opacity: 1, rotation: gsap.utils.random(-18, 18), duration: 1.4, delay: 1.1 + i * 0.05, ease: 'expo.out',
            onComplete: () => gsap.to(im, { y: '+=14', rotation: '+=4', duration: 2 + i * 0.2, yoyo: true, repeat: -1, ease: 'sine.inOut' }) });
      });
      buzz([10, 60, 10, 60, 20]);
    } });
  }

  /* ---------------- end + chrome ---------------- */
  function end() {
    if (RM) return;
    $$('.statement').forEach(st => {
      gsap.set(st._words, { opacity: 0.14 });
      gsap.to(st._words, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 50%', scrub: true } });
    });
  }
  function videos() {
    $$('video[data-same]').forEach(v => { const src = $(v.dataset.same); if (src && !v.getAttribute('src')) v.src = src.getAttribute('src'); });
    const vids = $$('video.vid').filter(v => !v.closest('.story'));
    // tap a video to pause or play it; with reduced motion, nothing starts on its own
    vids.forEach(v => { v.title = 'Tap to pause or play'; v.style.cursor = 'pointer'; v.addEventListener('click', () => { if (v.paused) { v._held = false; v.play().catch(() => {}); } else { v._held = true; v.pause(); } }); });
    const go = v => { if (RM || v._held) return; if (v.classList.contains('fv') && !v.classList.contains('on')) return; v.play().catch(() => {}); };
    if (!('IntersectionObserver' in window)) { vids.forEach(go); return; }
    // a video plays whenever any part of it is on screen; a watchdog restarts any that stall
    const seen = new Set();
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); go(e.target); } else { seen.delete(e.target); e.target.pause(); } }), { threshold: 0 });
    vids.forEach(v => io.observe(v));
    setInterval(() => seen.forEach(v => {
      if (v._held || RM || (v.classList.contains('fv') && !v.classList.contains('on'))) return;
      if (v.paused) { go(v); return; }
      if (v.readyState >= 2 && v.currentTime === v._t) { try { v.currentTime = (v.currentTime + 0.05) % (v.duration || 1); } catch (e) { /* not ready */ } go(v); }
      v._t = v.currentTime;
    }), 1200);
  }
  function chrome() {
    if (!RM) gsap.to('.prog', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    $$('section[data-crumb]').forEach(sec => ScrollTrigger.create({
      trigger: sec.parentElement && sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec,
      start: 'top 55%', end: 'bottom 55%',
      onToggle: self => { if (self.isActive && !sec.classList.contains('story')) setCrumb(sec.dataset.crumb); },
    }));
    // leaving for the home page: a quick fade
    $$('a[href="index.html"]').forEach(a => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); document.body.style.transition = 'opacity .16s'; document.body.style.opacity = '0';
      setTimeout(() => { location.href = a.getAttribute('href'); }, 160);
    }));
    addEventListener('pageshow', e => { if (e.persisted) document.body.style.opacity = ''; });
  }

  const videos0 = () => $$('video[data-same]').forEach(v => { const src = $(v.dataset.same); if (src && !v.getAttribute('src')) v.src = src.getAttribute('src'); });
  const start = () => {
    videos0();
    reveals();
    hero();
    feed();
    scope();
    mess();
    system();
    $$('.story').forEach(story);
    play();
    data();
    phase2();
    result();
    end();
    videos();
    chrome();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    window.__ss = { lenis, ScrollTrigger };
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else addEventListener('load', start);
})();
