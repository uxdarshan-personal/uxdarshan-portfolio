(() => {
  'use strict';
  /*@SEQ@*/
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(pointer: fine)').matches;
  const D = RM ? 0 : 1;
  const small = () => innerWidth < 800;
  const pad2 = n => String(n).padStart(2, '0');
  const root = document.documentElement;
  root.classList.add(RM ? 'rm' : 'motion');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- the work ---------- */
  const W = [
    { k: 'santa', src: 'media/santa.mp4', name: 'Secret Santa', cat: 'For you header · Christmas', d: 'A knitted curtain parts, Santa steps out with a shopping bag, and gifts and a sleigh slide in around him. The snow never stops.' },
    { k: 'navratri-w', src: 'media/navratri-w.mp4', name: 'Navratri Picks', sub: 'Women', cat: 'For you header · Navratri', d: 'The poster opens on Super Duper Sale, then flips through outfits under Navratri Picks. Every model brings a new colour, and the whole frame changes with her.' },
    { k: 'navratri-m', src: 'media/navratri-m.mp4', name: 'Navratri Picks', sub: 'Men', cat: 'For you header · Navratri', d: 'The menswear version: the same poster, flipping through kurtas and colours under Navratri Picks.' },
    { k: 'diwali', src: 'media/diwali.mp4', name: 'Diwali Dress Code', cat: 'For you header · Diwali', d: 'Diwali Dress Code glows on red, then a gold frame drops in and flips through festive looks before the title comes back.' },
    { k: 'halloween', src: 'media/halloween.mp4', name: 'The Halloween Edit', cat: 'For you header · Halloween', d: 'A haunted room with clothes racks and pumpkins. The old TV flickers, switches on, and fills with Halloween Edit in slime green.' },
    { k: 'monster', seg: [0.45, 1.85], src: 'media/monster.mp4', name: 'Monster mouth', cat: 'Transition', d: 'Jaws open from the edges, two orange eyes blink in the dark, then the whole screen gets bitten.' },
    { k: 'pumabox', seg: [0.5, 3.3], src: 'media/pumabox.mp4', name: 'Puma boxes', cat: 'Transition', d: 'Red Puma shoe boxes tumble in, stack up until they fill the screen, then fall away.' },
    { k: 'pumaday', src: 'media/pumaday.mp4', name: 'Puma Day', cat: 'Tab header · Puma Day', d: 'A red curtain stage where the sneakers keep changing: Speedcat, Palermo, Nitro and Mostro, each with its own price.' },
    { k: 'premium', src: 'media/premium.mp4', name: 'Slikk Premium', cat: 'Brand teaser', d: 'Brand logos fly in and glitch, then fold into the SliKK wordmark. Premium, coming soon.' },
    { k: 'look-home', src: 'media/look-home.mp4', name: 'Create your LOOK', cat: 'Entry card · Shop the look', d: 'The NEW card on Home. A model tries on look after look inside camera corners, and the background changes with every outfit.' },
    { k: 'ftue', src: 'media/ftue.mp4', name: 'Shop the look guide', cat: 'First-time guide · Shop the look', d: 'Three story-style steps: spin the dial to pick a vibe, swipe the rows to mix and match, then bag the whole look. A touch cue shows each move, and the pieces fly into a bag at the end.' },
  ];
  const POSTER = { santa: 'img/poster/santa.webp', 'navratri-w': 'img/poster/navratri-w.webp', 'navratri-m': 'img/poster/navratri-m.webp', diwali: 'img/poster/diwali.webp', halloween: 'img/poster/halloween.webp', monster: 'img/poster/monster.webp', pumabox: 'img/poster/pumabox.webp', pumaday: 'img/poster/pumaday.webp', premium: 'img/poster/premium.webp', 'look-home': 'img/poster/look-home.webp', ftue: 'img/poster/ftue.webp' };
  const byK = Object.fromEntries(W.map((w, i) => [w.k, i]));
  const label = w => w.name + (w.sub ? ' · ' + w.sub : '');

  // each video is embedded once; every <video> on the page shares one blob URL
  const URLS = {};
  const ready = Promise.all(W.map(w => fetch(w.src).then(r => r.blob()).then(b => { URLS[w.k] = URL.createObjectURL(b); }).catch(() => { URLS[w.k] = w.src; }))).then(() => { $$('video[data-v]').forEach(attach); LIVE.forEach(startV); });
  const LIVE = new Set();
  const attach = v => {
    const k = v.dataset.v;
    if (POSTER[k] && !v.poster) v.poster = POSTER[k];
    if (URLS[k] && v.src !== URLS[k]) { v.src = URLS[k]; if (LIVE.has(v)) startV(v); }
  };
  const startV = v => { if (RM) return; if (!v.src) attach(v); if (!v.src) return; const p = v.play(); if (p) p.catch(() => {}); };
  const play = startV;
  // want(v, true): this video is on screen and should move; false: pause it
  const want = (v, on) => {
    if (on) { if (!LIVE.has(v)) { LIVE.add(v); v._t = -1; v._stuck = 0; } if (v.paused) startV(v); }
    else if (LIVE.has(v)) { LIVE.delete(v); v.pause(); }
  };
  // a watchdog: anything that should be moving but isn't gets restarted
  setInterval(() => LIVE.forEach(v => {
    if (!v.isConnected) { LIVE.delete(v); return; }
    if (v.paused) { startV(v); return; }
    if (v.readyState >= 2 && v.currentTime === v._t) { if (++v._stuck >= 2) { v._stuck = 0; try { v.currentTime = (v.currentTime + 0.05) % (v.duration || 1); } catch (e) { /* not seekable yet */ } startV(v); } }
    else v._stuck = 0;
    v._t = v.currentTime;
  }), 1000);
  // an element counts as on screen while any of it is in the viewport (works for pinned sections too)
  const onScreen = (el, cb, margin = '0px') => {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: margin }).observe(el);
  };
  // small cards of the white-edged pieces loop their middle only
  const SEG = Object.fromEntries(W.filter(w => w.seg).map(w => [w.k, w.seg]));
  const segVids = [];
  const segment = v => { const s = SEG[v.dataset.v]; if (!s) return; segVids.push(v); v.addEventListener('loadedmetadata', () => { if (v.currentTime < s[0]) v.currentTime = s[0]; }); };
  gsap.ticker.add(() => segVids.forEach(v => { const s = SEG[v.dataset.v]; if (!v.paused && (v.currentTime > s[1] || v.currentTime < s[0] - 0.05)) v.currentTime = s[0]; }));

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!RM && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- helpers ---------- */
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
  const crumbEl = $('#crumb');
  let crumbNow = crumbEl.textContent;
  function setCrumb(t) {
    if (!t || t === crumbNow) return;
    crumbNow = t;
    if (RM) { crumbEl.textContent = t; return; }
    gsap.to(crumbEl, { opacity: 0, y: -6, duration: 0.18, onComplete: () => { crumbEl.textContent = t; gsap.fromTo(crumbEl, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3 }); } });
  }
  // a rolling label: old text slides up, new text comes in from below
  function roll(el, text, dir = 1) {
    if (el.textContent === text) return;
    if (RM) { el.textContent = text; return; }
    gsap.killTweensOf(el);
    gsap.to(el, { yPercent: -110 * dir, duration: 0.22, ease: 'power2.in', onComplete: () => { el.textContent = text; gsap.fromTo(el, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.45, ease: 'expo.out' }); } });
  }

  /* ---------- lights: a circle of light spreads from the switch ---------- */
  function lights() {
    const btn = $('#lights'), meta = $('meta[name="theme-color"]');
    const sync = () => {
      const on = root.classList.contains('light');
      btn.setAttribute('aria-pressed', String(on));
      meta.setAttribute('content', on ? '#ECECE8' : '#0A0A0A');
    };
    sync();
    btn.addEventListener('click', () => {
      const on = !root.classList.contains('light');
      const apply = () => { root.classList.toggle('light', on); sync(); try { localStorage.setItem('motion-lights', on ? 'on' : 'off'); } catch (e) { /* private mode */ } };
      if (RM || !document.startViewTransition) { apply(); return; }
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const t = document.startViewTransition(apply);
      t.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    });
  }

  /* ---------- cursor ---------- */
  function cursor() {
    if (!FINE || RM) return;
    const c = $('.cur'), t = $('.cur-t', c);
    const qx = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), qy = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', e => { root.classList.add('has-cur'); qx(e.clientX); qy(e.clientY); }, { passive: true });
    document.addEventListener('mouseleave', () => root.classList.remove('has-cur'));
    document.addEventListener('pointerover', e => {
      const open = e.target.closest('.vc, .rc, .sea, .lk');
      const drag = !open && e.target.closest('.hero-stage');
      const txt = open ? 'Open' : drag ? 'Drag' : '';
      c.classList.toggle('big', !!txt); t.textContent = txt;
    });
  }

  /* ---------------- viewer ---------------- */
  const viewer = (() => {
    const vw = $('#vw'), dev = $('.vw-dev', vw), vid = $('.vw-vid', vw), txt = $('.vw-txt', vw);
    const track = $('.vw-track', vw), fill = $('.vw-fill', vw), knob = $('.vw-knob', vw);
    const playB = $('.vw-play', vw), slowB = $('.vw-slow', vw), closeB = $('.vw-x', vw);
    let cur = 0, isOpen = false, from = null, opener = null, raf = 0, scrub = false;
    const fill1 = () => {
      const d = vid.duration || 1, p = clamp(vid.currentTime / d, 0, 1);
      fill.style.transform = `scaleX(${p})`; knob.style.left = (p * 100) + '%';
      track.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      raf = requestAnimationFrame(fill1);
    };
    const setPaused = p => { vw.classList.toggle('paused', p); playB.setAttribute('aria-label', p ? 'Play' : 'Pause'); };
    const fillText = i => {
      const w = W[i];
      $('#vwI').textContent = pad2(i + 1); $('#vwT').textContent = pad2(W.length);
      $('#vwCat').textContent = w.cat; $('#vwName').textContent = label(w); $('#vwD').textContent = w.d;
      $('#vwLen').textContent = '…';
      vw.classList.toggle('wide', !!w.wide);
    };
    const load = i => {
      cur = i; fillText(i);
      vid.dataset.v = W[i].k; attach(vid); vid.currentTime = 0;
      vid.playbackRate = slowB.getAttribute('aria-pressed') === 'true' ? 0.25 : 1;
      vid.onloadedmetadata = () => { $('#vwLen').textContent = vid.duration.toFixed(1) + ' s'; };
      if (vid.readyState >= 1) $('#vwLen').textContent = vid.duration.toFixed(1) + ' s';
      if (!RM) play(vid); setPaused(RM);
    };
    function open(i, el) {
      if (isOpen) return;
      isOpen = true; opener = el || document.activeElement; from = el;
      load(i);
      vw.hidden = false;
      if (lenis) lenis.stop();
      root.style.overflow = 'hidden';
      cancelAnimationFrame(raf); fill1();
      gsap.fromTo('.vw-bg', { opacity: 0 }, { opacity: 1, duration: 0.45 * D });
      const tr = dev.getBoundingClientRect();
      if (el && D) {
        const fr = el.getBoundingClientRect();
        gsap.fromTo(dev, { x: fr.left + fr.width / 2 - (tr.left + tr.width / 2), y: fr.top + fr.height / 2 - (tr.top + tr.height / 2), scale: fr.width / tr.width, rotation: -6 },
          { x: 0, y: 0, scale: 1, rotation: 0, duration: 0.85, ease: 'expo.out' });
      } else gsap.fromTo(dev, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 * D });
      gsap.fromTo(txt.children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 * D, ease: 'expo.out', stagger: 0.05 * D, delay: 0.12 * D });
      gsap.fromTo(['.vw-x', '.vw-ctrl'], { opacity: 0 }, { opacity: 1, duration: 0.4 * D, delay: 0.3 * D });
      closeB.focus({ preventScroll: true });
    }
    function close() {
      if (!isOpen) return;
      isOpen = false;
      const done = () => { vw.hidden = true; vid.pause(); cancelAnimationFrame(raf); gsap.set([dev, txt.children], { clearProps: 'all' }); root.style.overflow = ''; if (lenis) lenis.start(); if (opener && opener.focus) opener.focus({ preventScroll: true }); };
      if (!D) { done(); return; }
      const el = from && from.isConnected ? from : null, tr = dev.getBoundingClientRect();
      gsap.to(txt.children, { y: 20, opacity: 0, duration: 0.25, stagger: 0.02 });
      gsap.to(['.vw-x', '.vw-ctrl'], { opacity: 0, duration: 0.2 });
      if (el) {
        const fr = el.getBoundingClientRect();
        gsap.to(dev, { x: fr.left + fr.width / 2 - (tr.left + tr.width / 2), y: fr.top + fr.height / 2 - (tr.top + tr.height / 2), scale: fr.width / tr.width, rotation: 4, duration: 0.6, ease: 'expo.inOut' });
      } else gsap.to(dev, { scale: 0.9, opacity: 0, duration: 0.4 });
      gsap.to('.vw-bg', { opacity: 0, duration: 0.5, delay: 0.15, onComplete: done });
    }
    function go(dir) {
      const i = (cur + dir + W.length) % W.length;
      from = null;
      if (!D) { load(i); return; }
      gsap.timeline()
        .to(dev, { x: -dir * 120, opacity: 0, rotation: -dir * 6, duration: 0.28, ease: 'power2.in' })
        .to(txt.children, { x: -dir * 40, opacity: 0, duration: 0.22, stagger: 0.02 }, 0)
        .add(() => load(i))
        .fromTo(dev, { x: dir * 140, rotation: dir * 8, opacity: 0 }, { x: 0, rotation: 0, opacity: 1, duration: 0.7, ease: 'expo.out' })
        .fromTo(txt.children, { x: dir * 50, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'expo.out', stagger: 0.04 }, '<');
    }
    // scrubbing
    const seekAt = cx => { const r = track.getBoundingClientRect(); const p = clamp((cx - r.left) / r.width, 0, 1); if (vid.duration) vid.currentTime = p * vid.duration; };
    track.addEventListener('pointerdown', e => { scrub = true; track.setPointerCapture(e.pointerId); vid.pause(); setPaused(true); seekAt(e.clientX); });
    track.addEventListener('pointermove', e => { if (scrub) seekAt(e.clientX); });
    track.addEventListener('pointerup', () => { scrub = false; });
    track.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); e.stopPropagation(); vid.pause(); setPaused(true);
      vid.currentTime = clamp(vid.currentTime + (e.key === 'ArrowRight' ? 1 / 30 : -1 / 30), 0, vid.duration || 0);
    });
    playB.addEventListener('click', () => { if (vid.paused) { play(vid); setPaused(false); } else { vid.pause(); setPaused(true); } });
    slowB.addEventListener('click', () => { const on = slowB.getAttribute('aria-pressed') !== 'true'; slowB.setAttribute('aria-pressed', String(on)); vid.playbackRate = on ? 0.25 : 1; });
    closeB.addEventListener('click', close);
    $('.vw-bg', vw).addEventListener('click', close);
    $('.vw-prev', vw).addEventListener('click', () => go(-1));
    $('.vw-next', vw).addEventListener('click', () => go(1));
    vw.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && e.target !== track) go(1);
      else if (e.key === 'ArrowLeft' && e.target !== track) go(-1);
      else if (e.key === 'Tab') {
        const f = $$('button, [tabindex="0"]', vw).filter(x => x.offsetParent !== null);
        const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    });
    // swipe between pieces on touch
    let sx = 0, sy = 0;
    $('.vw-dev', vw).addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    $('.vw-dev', vw).addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); }, { passive: true });
    return { open };
  })();

  /* ---------------- hero: the vortex ---------------- */
  function vortex() {
    const stage = $('.hero-stage'), box = $('#vortex');
    const nowI = $('#nowI'), nowN = $('#nowN');
    const N = W.length;
    const cards = W.map((w, i) => {
      const c = document.createElement('div'); c.className = 'vc' + (w.wide ? ' wide' : '');
      c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-label', 'Open ' + label(w));
      const v = document.createElement('video'); v.className = 'vid'; v.muted = true; v.loop = true; v.playsInline = true; v.dataset.v = w.k; v.preload = 'auto';
      c.appendChild(v); box.appendChild(c); segment(v);
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); viewer.open(i, c); } });
      return { el: c, v, i, base: i / N * Math.PI * 2, wob: (i % 3 - 1) * 0.11 + Math.sin(i * 2.3) * 0.04, rr: 0.84 + 0.16 * Math.sin(i * 1.7) };
    });
    const st = { spin: -Math.PI / 2, vel: 0, dive: 0, intro: RM ? 1 : 0, mx: 0, my: 0 };
    let front = -1, frame = 0, inView = true;
    const AUTO = RM ? 0 : 0.0022;
    const tick = () => {
      if (!inView) return;
      frame++;
      const w = stage.clientWidth, h = stage.clientHeight, sm = w < 800;
      const cw = sm ? w * 0.23 : clamp(w * 0.098, 110, 165);
      const R = (sm ? w * 0.66 : Math.min(w * 0.4, h * 0.86)) * (0.2 + 0.8 * st.intro) * (1 + st.dive * 2.4);
      const tilt = 0.36 + st.my * 0.16, P = 1500;
      const cx = w / 2 + st.mx * 30, cy = h * (sm ? 0.5 : 0.53);
      st.spin += AUTO + st.vel; st.vel *= 0.94;
      let best = -1e9, bi = 0;
      cards.forEach(c => {
        const a = c.base + st.spin;
        const r = R * c.rr;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const s = P / (P - z * 0.9);
        const y = z * Math.sin(tilt) * 0.9 + c.wob * h + Math.sin(a * 2 + c.i) * h * 0.02;
        const ch = c.el.offsetHeight || cw * 2.17;
        const ry = -Math.cos(a) * 50, rz = Math.cos(a) * 10 + c.wob * 30;
        const depth = z / Math.max(1, r);
        c.el.style.width = (c.el.classList.contains('wide') ? cw * 1.6 : cw) + 'px';
        c.el.style.transform = `translate3d(${cx + x * s - cw / 2}px,${cy + y * s - ch / 2}px,0) scale(${s * (0.8 + 0.2 * st.intro)}) perspective(900px) rotateY(${ry}deg) rotateZ(${rz}deg)`;
        c.el.style.opacity = String(clamp((0.25 + 0.75 * (depth + 1) / 2 * 1.25) * st.intro * (1 - st.dive * 0.9), 0, 1));
        c.el.style.zIndex = String(Math.round(1000 + z));
        if (z > best) { best = z; bi = c.i; }
        // every card you can see plays
        if (frame % 10 === 0) want(c.v, +c.el.style.opacity > 0.08);
      });
      if (bi !== front) {
        const dir = front < 0 ? 1 : (bi - front + N) % N <= N / 2 ? 1 : -1;
        front = bi; nowI.textContent = pad2(bi + 1); roll(nowN, label(W[bi]), dir);
      }
    };
    cards.forEach(c => attach(c.v));
    gsap.ticker.add(tick);
    onScreen(stage, v => { inView = v; if (!v) cards.forEach(c => want(c.v, false)); else tick(); });

    // drag to spin; a click (no drag) opens the card
    let dragging = false, x0 = 0, lastX = 0, moved = 0, downCard = null;
    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      dragging = true; x0 = lastX = e.clientX; moved = 0; downCard = e.target.closest('.vc');
    });
    addEventListener('pointermove', e => {
      if (!RM) { st.mx = e.clientX / innerWidth - 0.5; st.my = e.clientY / innerHeight - 0.5; }
      if (!dragging) return;
      const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
      st.vel = -dx * 0.0016 * (small() ? 1.6 : 1);
      st.spin += -dx * 0.004 * (small() ? 1.4 : 1);
    }, { passive: true });
    addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      if (moved < 6 && downCard) viewer.open(cards.find(c => c.el === downCard).i, downCard);
    });

    if (RM) { st.intro = 1; tick(); return; }
    // entrance: cards burst out of the light
    gsap.timeline({ delay: 0.1 })
      .from('.mega-in', { yPercent: 70, scale: 0.8, opacity: 0, duration: 1.6, ease: 'expo.out' }, 0)
      .to(st, { intro: 1, duration: 2.2, ease: 'expo.out' }, 0.15)
      .fromTo(st, { vel: 0.16 }, { vel: 0, duration: 2.2, ease: 'power3.out' }, 0.15)
      .from('.hero-sub', { y: 20, opacity: 0, duration: 1, ease: 'expo.out' }, 0.45)
      .from('.eyebrow span', { y: 16, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'expo.out' }, 0.5)
      .from(['.now', '.hero-hint'], { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.9);
    // scroll: the vortex speeds up and flies past the camera
    let lastP = 0;
    ScrollTrigger.create({
      trigger: '.hero', start: 'top top', end: '+=130%', pin: true, scrub: true,
      onUpdate: s => { st.vel += (s.progress - lastP) * 0.9; lastP = s.progress; st.dive = gsap.parseEase('power2.in')(s.progress); },
    });
    gsap.to(['.hero-top', '.hero-bot'], { opacity: 0, y: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=55%', scrub: true } });
    gsap.to('.mega', { scale: 2.4, opacity: 0, ease: 'power2.in', scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=110%', scrub: true } });
  }

  /* ---------------- the reel: a concave strip ---------------- */
  function reel() {
    const sec = $('#reel'), row = $('#reelRow'), kEl = $('#reelK'), nEl = $('#reelN');
    const cards = W.map((w, i) => {
      const c = document.createElement('div'); c.className = 'rc' + (w.wide ? ' wide' : '');
      c.setAttribute('role', 'button'); c.tabIndex = 0; c.setAttribute('aria-label', 'Open ' + label(w));
      c.innerHTML = `<video class="vid" data-v="${w.k}" muted loop playsinline preload="auto"></video>`;
      row.appendChild(c);
      c.addEventListener('click', () => viewer.open(i, c));
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); viewer.open(i, c); } });
      segment($('video', c));
      return { el: c, v: $('video', c) };
    });
    cards.forEach(c => attach(c.v));
    let o = 0, near = -1, live = false;
    const render = () => {
      const w = innerWidth, sm = w < 800;
      const cw = sm ? w * 0.5 : clamp(w * 0.19, 200, 300), gap = sm ? 14 : 26;
      cards.forEach((c, i) => {
        const d = i - o, ad = Math.abs(d);
        const wd = c.el.classList.contains('wide') ? cw * 1.55 : cw;
        c.el.style.width = wd + 'px';
        const ch = c.el.offsetHeight;
        const x = d * (cw + gap) + Math.sign(d) * Math.max(0, ad - 1) * cw * 0.05;
        const z = Math.min(Math.pow(ad, 1.5) * (sm ? 40 : 70), 520);
        const ry = -d * (sm ? 22 : 16);
        c.el.style.transform = `translate3d(${x - wd / 2}px,${-ch / 2}px,${z}px) rotateY(${ry}deg)`;
        c.el.style.zIndex = String(100 - Math.round(ad * 10));
        c.el.style.opacity = String(clamp(1.35 - ad * 0.16, 0, 1));
        c._vis = Math.abs(x) - wd < w * 0.75 && ad < 6;
      });
      // play what actually shows on screen
      cards.forEach(c => { let on = live && c._vis; if (on) { const r = c.el.getBoundingClientRect(); on = r.right > 0 && r.left < innerWidth && +c.el.style.opacity > 0.05; } want(c.v, on); });
      const ni = clamp(Math.round(o), 0, W.length - 1);
      if (ni !== near) { const dir = ni > near ? 1 : -1; near = ni; kEl.textContent = pad2(ni + 1); roll(nEl, label(W[ni]), dir); }
    };
    render();
    addEventListener('resize', render, { passive: true });
    onScreen($('.reel-stage', sec), v => { live = v; render(); });
    if (RM) { o = 4; render(); return; }
    ScrollTrigger.create({
      trigger: sec, start: 'top top', end: () => '+=' + innerHeight * 2.6, pin: true, scrub: 0.6,
      onUpdate: s => { o = s.progress * (W.length - 1); render(); },
    });
    gsap.fromTo('.rt-a', { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 75%', end: 'top 20%', scrub: true } });
    gsap.fromTo(row, { scale: 0.6, rotationX: 20 }, { scale: 1, rotationX: 0, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } });
  }

  /* ---------------- scrubbed stages ---------------- */
  function stages() {
    $$('.stage').forEach(sec => {
      const cv = $('.st-cv', sec), name = cv.dataset.seq, fit = cv.dataset.fit;
      const frames = (window.__SEQ && window.__SEQ[name]) || [];
      const imgs = frames.map(src => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; });
      const ctx = cv.getContext('2d');
      let cur = -1, want = 0;
      const size = () => { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr); cur = -1; draw(want); };
      function draw(f) {
        want = f;
        const im = imgs[f];
        if (!im || !im.complete || !im.naturalWidth) { if (im) im.onload = () => { if (want === f) draw(f); }; return; }
        if (f === cur) return;
        cur = f;
        const cw = cv.width, ch = cv.height, iw = im.naturalWidth, ih = im.naturalHeight;
        const s = fit === 'cover' ? Math.max(cw / iw, ch / ih) : Math.min(ch / ih, cw / iw * (small() ? 1 : 3));
        const dw = iw * s, dh = ih * s, dy = (ch - dh) / 2;
        const dx = fit === 'cover' || small() ? (cw - dw) / 2 : Math.max(0, cw * 0.34 - dw / 2);
        ctx.imageSmoothingQuality = 'high';
        if (fit !== 'cover') {
          // stretch the edge columns and rows so the frame runs to the screen edges
          if (dx > 0) ctx.drawImage(im, 0, 0, 1, ih, 0, dy, dx + 1, dh);
          if (dx + dw < cw) ctx.drawImage(im, iw - 1, 0, 1, ih, dx + dw - 1, dy, cw - dx - dw + 1, dh);
          if (dy > 0) { ctx.drawImage(im, 0, 0, iw, 1, 0, 0, cw, dy + 1); ctx.drawImage(im, 0, ih - 1, iw, 1, 0, dy + dh - 1, cw, dy + 1); }
        }
        ctx.drawImage(im, dx, dy, dw, dh);
      }
      sec._draw = draw; sec._n = imgs.length;
      imgs[0] && (imgs[0].onload = () => size());
      addEventListener('resize', size, { passive: true });
      requestAnimationFrame(size);
      const copy = $('.st-copy', sec), bar = $('.st-scrub b', sec);
      if (RM) { draw({ premium: imgs.length - 1, pumabox: imgs.length - 1, monster: 20 }[name] || 0); return; }
      // the stage arrives as a card that grows to fill the screen
      gsap.fromTo($('.st-pin', sec), { scale: 0.86, borderRadius: 48 }, { scale: 1, borderRadius: 0, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top top', scrub: true } });
      const len = { premium: 1.9, pumabox: 2.3, monster: 2.1 }[name] || 2;
      const tl = gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + innerHeight * len, pin: true, scrub: 0.4, invalidateOnRefresh: true } });
      const o = { f: 0 };
      tl.to(o, { f: imgs.length - 1, ease: 'none', duration: 1, onUpdate: () => draw(Math.round(o.f)) }, 0);
      tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 }, 0);
      if (name === 'premium') tl.from(copy.children, { y: 40, opacity: 0, stagger: 0.03, duration: 0.15 }, 0.02);
      if (name === 'pumabox') {
        tl.from(copy.children, { y: 40, opacity: 0, stagger: 0.02, duration: 0.1 }, 0)
          .to(copy, { opacity: 0, duration: 0.08 }, 0.2)
          .to(copy, { opacity: 1, duration: 0.1 }, 0.78)
          .to('.puma-ph', { scale: 0.6, opacity: 0, rotation: 10, duration: 0.1, ease: 'power2.in' }, 0.12)
          .fromTo('.puma-ph', { scale: 0.6, opacity: 0, rotation: -10 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.3, ease: 'back.out(1.6)', immediateRender: false }, 0.64);
      }
      if (name === 'monster') {
        // the words only show while the mouth is open and the screen is dark
        gsap.set(copy, { opacity: 0 });
        tl.to(copy, { opacity: 1, duration: 0.08 }, 0.2).from(copy.children, { y: 30, stagger: 0.02, duration: 0.12 }, 0.2)
          .to(copy, { opacity: 0, duration: 0.06 }, 0.6)
          .to(cv, { opacity: 0, duration: 0.1 }, 0.92)
          .to($('.st-pin', sec), { backgroundColor: () => getComputedStyle(root).getPropertyValue('--bg').trim() || '#0A0A0A', duration: 0.1 }, 0.92);
      }
    });
    // Puma Day phone plays while its stage is on screen
    const pv = $('.puma-ph video');
    attach(pv); onScreen($('.st-pin', $('#puma')), on => want(pv, on));
  }

  /* ---------------- seasons + look ---------------- */
  function seasons() {
    $$('.sea').forEach(b => b.addEventListener('click', () => viewer.open(byK[b.dataset.v], $('.dev', b))));
    $$('.lk').forEach(b => b.addEventListener('click', () => viewer.open(byK[b.dataset.v], $('.dev', b))));
    if (RM) return;
    gsap.from('.sea .dev', { y: 160, rotationX: 40, rotationZ: (i) => [-6, -3, 0, 3, 6][i], opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.1, transformOrigin: '50% 100%', scrollTrigger: { trigger: '.sea-row', start: 'top 85%' } });
    $$('.sea').forEach((s, i) => gsap.to(s, { y: [-30, 20, -50, 10, -20][i], ease: 'none', scrollTrigger: { trigger: '.sea-row', start: 'top bottom', end: 'bottom top', scrub: true } }));
    gsap.from('.lk .dev', { y: 140, rotation: (i) => (i ? 6 : -6), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.15, scrollTrigger: { trigger: '.lk-row', start: 'top 85%' } });
  }

  /* ---------------- reveals, videos, chrome ---------------- */
  function reveals() {
    $$('[data-reveal]').forEach(el => {
      const ws = splitWords(el);
      if (RM) return;
      gsap.from(ws, { yPercent: 118, duration: 1.25, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('[data-bright]').forEach(el => {
      const ws = splitWords(el);
      if (RM) return;
      gsap.set(ws, { opacity: 0.14 });
      gsap.to(ws, { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true } });
    });
    if (RM) return;
    $$('.rv').forEach(el => gsap.from(el, { y: 40, opacity: 0, duration: 1.15, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
    $$('.cnt').forEach(el => { const o = { v: 0 }; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => gsap.to(o, { v: +el.dataset.to, duration: 1.4, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); } }) }); el.textContent = '0'; });
    gsap.from('.end-tools b', { y: 30, opacity: 0, rotation: (i) => [-8, 6, -4][i], duration: 1, ease: 'back.out(2)', stagger: 0.08, scrollTrigger: { trigger: '.end-tools', start: 'top 90%' } });
  }
  function videos() {
    $$('.seasons .vid, .look .vid').forEach(v => { attach(v); onScreen(v, on => want(v, on)); });
  }
  function chrome() {
    if (!RM) gsap.to('.prog', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    $$('section[data-crumb]').forEach(sec => ScrollTrigger.create({
      trigger: sec.parentElement && sec.parentElement.classList.contains('pin-spacer') ? sec.parentElement : sec,
      start: 'top 55%', end: 'bottom 55%',
      onToggle: s => { if (s.isActive) setCrumb(sec.dataset.crumb); },
    }));
    $$('a[href="index.html"]').forEach(a => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault(); document.body.style.transition = 'opacity .16s'; document.body.style.opacity = '0';
      setTimeout(() => { location.href = a.getAttribute('href'); }, 160);
    }));
    addEventListener('pageshow', e => { if (e.persisted) document.body.style.opacity = ''; });
  }

  const start = () => {
    lights();
    cursor();
    reveals();
    vortex();
    reel();
    seasons();
    stages();
    chrome();
    videos();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    window.__ss = { lenis, ScrollTrigger };
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else addEventListener('load', start);
})();
