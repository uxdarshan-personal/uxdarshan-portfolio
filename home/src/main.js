/* ==========================================================================
   Darshan — the pegboard engine
   Everything hangs on a peg. Everything swings. Everything comes off.
   ========================================================================== */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement, body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = () => innerWidth <= 900;
  const P = 40, HOLE = 19.5; // peg pitch and hole offset, matching the CSS board
  gsap.registerPlugin(ScrollTrigger);

  /* ---------------- assets (Higgsfield) ---------------- */
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_39F7TFnEBRKXyX1nCwkhH2ZGcc0/';
  const A = {
    // Darshan's own keychains (inlined into the page by the build from src/assets)
    slikk: { id: '', w: 533, h: 560, rx: .4747, pin: .012 },
    swish: { id: '', w: 600, h: 298, rx: .4975, pin: .014 },
    bright: { id: '', w: 600, h: 296, rx: .485, pin: .014 },
    bear: { id: '', w: 336, h: 560, rx: .5119, pin: .01 },
    chatbox: { id: '', w: 223, h: 560, rx: .5045, pin: .01 },
    fox: { id: '', w: 425, h: 560, rx: .4976, pin: .01 },
    years: { id: 'ef918f3a-bef6-4398-aa43-be3b8bcdba38', w: 440, h: 604, rx: .5034 },
    cmdz: { id: '0694f0c9-b389-411e-b557-a6a0020bb66f', w: 440, h: 806, rx: .5068 },
    lamp: { id: 'fbc74207-64a0-4105-80cb-482241e37a1c', w: 440, h: 766, rx: .5102 },
    taste: { id: '05c99ccd-465c-45e1-ac82-429a93bc8382', w: 520, h: 674, rx: .4952 },
    ease: { id: '2ab4fac8-6ed2-40e9-9aef-709bbc0682cc', w: 440, h: 691, rx: .4966 },
    mono: { id: '92146fd4-efc7-4c4b-9979-770de7f5ec4f', w: 300, h: 299, rx: .5 }
  };
  const KEYCAPS = { house: 'b5ed4a39-052b-4a03-ad58-673d2929ae9c', 'k-mail': 'ddc25ffa-2e86-4614-a5ec-eebf155acf7e', 'k-in': 'bd8520a4-b528-4e36-af12-dd495f1b5609', 'k-be': '0ce7c28e-9195-49f1-ab6f-081f49abd394', 'k-cv': '9d4d2aea-cda4-499f-ac89-52fb02da884d' };
  KEYCAPS['k-md'] = KEYCAPS['k-be']; // Medium sits on the same dark cap as Behance
  const src = (k) => (window.__ASSETS && window.__ASSETS[k]) || CDN + A[k].id + '.webp';

  /* ---------------- sound (synthesised, off until asked) ---------------- */
  const Sound = (() => {
    let ctx = null, out = null, noise = null; const last = {};
    let on = true; try { on = localStorage.getItem('dn-sound') !== 'off'; } catch (e) { /* ignore */ }
    const ok = () => ctx && on;
    const rate = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };
    function init() {
      if (ctx) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function tone(f, d, g, when = 0, type = 'sine', to = 0) {
      if (!ok()) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(gn); gn.connect(out); o.start(t); o.stop(t + d + 0.05);
    }
    function hiss(d, g, f, q = 1, when = 0, type = 'bandpass', to = 0) {
      if (!ok()) return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gn = ctx.createGain();
      s.buffer = noise; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d); fl.Q.value = q;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(g, t + 0.003); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(fl); fl.connect(gn); gn.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.05);
    }
    /* morning birds: a very quiet, never-repeating dawn chorus drawn in code.
       Sparrow chips, a little warbler, a bulbul-like two-note call and, now and then, a distant koel. */
    const Birds = (() => {
      let bus = null, lp = null, verb = null, air = null, timer = 0, live = false, lastKoel = -99;
      const R = (a, b) => a + Math.random() * (b - a);
      function build() {
        bus = ctx.createGain(); bus.gain.value = 0; bus.connect(out);
        lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6800; lp.connect(bus);
        const len = Math.floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, len, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.4); }
        verb = ctx.createConvolver(); verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = 0.42; verb.connect(vg); vg.connect(lp);
        // the faintest morning air underneath
        air = ctx.createBufferSource(); air.buffer = noise; air.loop = true;
        const af = ctx.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 380; const ag = ctx.createGain(); ag.gain.value = 0.012;
        air.connect(af); af.connect(ag); ag.connect(bus); air.start();
      }
      function note(t, f0, f1, d, g, dest, vr = 0, vd = 0) {
        const o = ctx.createOscillator(), e = ctx.createGain();
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
        if (vr) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vr; lg.gain.value = f0 * vd; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05); }
        e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, t + Math.min(0.014, d * 0.3));
        e.gain.setValueAtTime(g, t + d * 0.55); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(e); e.connect(dest); o.start(t); o.stop(t + d + 0.05);
        return t + d;
      }
      function call() {
        if (!live) return;
        const near = Math.random(), g = 0.01 + near * 0.02, now = ctx.currentTime;
        const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (pan.pan) pan.pan.value = R(-0.85, 0.85);
        const dry = ctx.createGain(), send = ctx.createGain(); dry.gain.value = 0.3 + near * 0.7; send.gain.value = 0.65 - near * 0.45;
        pan.connect(dry); dry.connect(lp); pan.connect(send); send.connect(verb);
        let t = now + 0.05; const r = Math.random();
        if (r < 0.14 && now - lastKoel > 28) { // distant koel: "ku-oo", each one a little higher
          lastKoel = now; const base = R(760, 860), n = 3 + Math.floor(R(0, 3));
          for (let k = 0; k < n; k++) { const f = base * (1 + 0.065 * k); note(t, f, f * 1.04, 0.09, g * 0.55, pan); t = note(t + 0.1, f * 1.02, f * 1.5, 0.3, g * 0.75, pan) + R(0.32, 0.42); }
        } else if (r < 0.5) { // warbler phrase
          const n = 5 + Math.floor(R(0, 5));
          for (let k = 0; k < n; k++) { const f = R(2500, 4300); t = note(t, f, f * R(0.72, 1.32), R(0.045, 0.1), g * R(0.7, 1), pan, R(38, 72), R(0.03, 0.08)) + R(0.022, 0.065); }
        } else if (r < 0.78) { // sparrow chips
          const n = 3 + Math.floor(R(0, 4)), f = R(3600, 4600);
          for (let k = 0; k < n; k++) t = note(t, f * R(0.97, 1.05), f * 0.74, 0.045, g * 0.8, pan) + R(0.06, 0.12);
        } else { // bulbul-ish two-note call
          const n = 2 + Math.floor(R(0, 2));
          for (let k = 0; k < n; k++) { t = note(t, 2700, 3450, 0.12, g, pan, 24, 0.02) + 0.05; t = note(t, 3300, 2550, 0.16, g * 0.9, pan) + 0.3; }
        }
        setTimeout(() => { try { pan.disconnect(); dry.disconnect(); send.disconnect(); } catch (e) { /* gone */ } }, (t - now + 2.6) * 1000);
        timer = setTimeout(call, R(1100, 5200));
      }
      return {
        start() { if (!ctx || live) return; if (!bus) build(); live = true; const n = ctx.currentTime; bus.gain.cancelScheduledValues(n); bus.gain.setValueAtTime(bus.gain.value, n); bus.gain.linearRampToValueAtTime(0.85, n + 3); clearTimeout(timer); timer = setTimeout(call, 700); },
        stop() { if (!bus) return; live = false; clearTimeout(timer); const n = ctx.currentTime; bus.gain.cancelScheduledValues(n); bus.gain.setValueAtTime(bus.gain.value, n); bus.gain.linearRampToValueAtTime(0, n + 0.6); }
      };
    })();
    // pause the birds while the tab is hidden
    document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) Birds.stop(); else Birds.start(); });
    // browsers keep audio silent until the first click, tap or key press, so sound wakes up then
    const wake = () => {
      ['pointerdown', 'keydown', 'touchend'].forEach((ev) => removeEventListener(ev, wake, true));
      init(); if (!ctx) return; if (ctx.state === 'suspended') ctx.resume();
      if (on && !document.hidden) Birds.start();
    };
    ['pointerdown', 'keydown', 'touchend'].forEach((ev) => addEventListener(ev, wake, { capture: true, passive: true }));
    return {
      toggle() { init(); on = !on; try { localStorage.setItem('dn-sound', on ? 'on' : 'off'); } catch (e) { /* ignore */ } if (ctx && ctx.state === 'suspended') ctx.resume(); if (on) Birds.start(); else Birds.stop(); return on; },
      get on() { return on; },
      jingle(i = 1) { if (!rate('j', 60)) return; const b = 2200 + Math.random() * 1800, g = 0.035 * clamp(i, 0.25, 1.3); [1, 2.71, 5.2].forEach((m, k) => tone(b * m, 0.6 - k * 0.15, g / (k + 1), k * 0.003)); tone(b * 1.41, 0.4, g * 0.5, 0.045); },
      click() { if (!rate('c', 40)) return; hiss(0.02, 0.12, 3800, 3); tone(420, 0.05, 0.05, 0, 'triangle', 200); },
      tick() { if (rate('t', 30)) tone(2600 + Math.random() * 900, 0.03, 0.012); },
      thud() { tone(140, 0.25, 0.14, 0, 'sine', 55); hiss(0.07, 0.05, 700, 1, 0, 'lowpass'); },
      paper() { hiss(0.32, 0.05, 1800, 0.6, 0, 'bandpass', 5200); },
      rustle() { if (rate('r', 900)) hiss(0.22, 0.022, 2600, 0.7, 0, 'bandpass', 4400); },
      // a mechanical switch: the sharp tick of the stem, then the deep thock of the cap bottoming out
      keyDown() { hiss(0.006, 0.24, 3400, 0.9); hiss(0.045, 0.34, 430, 2.4, 0.004); tone(172, 0.07, 0.17, 0.004, 'sine', 104); tone(1180, 0.022, 0.03, 0.003, 'triangle'); },
      keyUp() { hiss(0.005, 0.13, 4700, 1); hiss(0.024, 0.1, 1150, 2, 0.002); tone(640, 0.02, 0.02, 0.002, 'triangle', 420); }
    };
  })();

  /* ---------------- smooth scroll ---------------- */
  const lenis = new Lenis({ lerp: reduced ? 1 : 0.09, wheelMultiplier: 0.95, smoothWheel: !reduced });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  history.scrollRestoration = 'manual';
  lenis.stop();

  /* ---------------- sunlight through a tree ----------------
     One soft canopy leaning in from the top right, like light through a window.
     A small tree is grown once (seeded, so it is the same every visit) and posed every frame:
     each branch sits on a damped spring driven by a calm breeze and, every 15–25 s, a soft gust;
     each leaf cluster sways and turns on its own clock. Drawn small and blurred, so it reads as light. */
  const Canopy = (() => {
    const sun = $('.sun'), cv = sun && $('.sh', sun); if (!cv) return null;
    const ctx = cv.getContext('2d');
    const PAD = 80, TAU = Math.PI * 2, SHADE = 'rgb(44, 54, 80)', Q = 0.2;
    const seed = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let rnd = seed(5);
    const R = (a, b) => a + rnd() * (b - a), RR = (a, b) => a + Math.random() * (b - a);
    const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
    let vw = 0, vh = 0, u = 1, all = [], leaves = [], settle = true, last = 0, ms = 0;
    const wind = { start: 5, dur: 7, s: 0.8 };

    function leaf(b, j, side, sc) {
      const L = R(64, 116) * u * sc;
      leaves.push({ b, j, rel: side * R(0.35, 1.1), L, w: L * R(0.5, 0.66), off: L * R(0.02, 0.1),
        amp: R(0.05, 0.12), f: R(0.5, 1.2), ph: R(0, TAU), ff: R(0.3, 0.8), fph: R(0, TAU), fa: R(0.06, 0.16) });
    }
    function grow(o) {
      const seg = 18 * u, n = Math.max(2, Math.round(o.len / seg)), kind = o.depth === 0 ? 0 : o.depth === 1 ? 1 : 2;
      const b = Object.assign({}, o, {
        seg, n, kind, curv: new Float32Array(n), pts: new Float32Array((n + 1) * 2), angs: new Float32Array(n + 1),
        w0: [4.5, 2.6, 1.4][kind] * u, k2: 1.3 / (n * (n + 1)),
        fn: [R(0.28, 0.38), R(0.5, 0.75), R(0.9, 1.4)][kind], gain: [0.03, 0.06, 0.11][kind],
        tf1: R(0.11, 0.26), tf2: R(0.3, 0.55), tp1: R(0, TAU), tp2: R(0, TAU), phi: 0, v: 0, g: 0
      });
      all.push(b);
      for (let i = 0; i < n; i++) {
        b.curv[i] = R(-0.06, 0.06);
        const side = rnd() < 0.5 ? -1 : 1, j = i + 1;
        if (kind === 2) { if (i >= n - 3) leaf(b, j, side, o.sc); if (i === n - 1) leaf(b, j, -side, o.sc); continue; }
        if (i > 2 && rnd() < o.twig) grow({ len: R(46, 120) * u, sc: o.sc, parent: b, at: j, rel: side * R(0.5, 1.1), depth: 2, sign: o.sign, lag: o.lag + 0.12, twig: 0 });
        else if (kind === 0 && i > 3 && rnd() < 0.08) grow({ len: o.len * R(0.35, 0.55), sc: o.sc * 0.92, parent: b, at: j, rel: side * R(0.35, 0.8), depth: 1, sign: o.sign, lag: o.lag + 0.2, twig: o.twig * 1.1 });
        else if (rnd() < 0.07) leaf(b, j, side, o.sc * 0.9);
      }
      leaf(b, n, 1, o.sc); leaf(b, n, -1, o.sc * 0.9);
      return b;
    }
    function build() {
      vw = sun.clientWidth; vh = sun.clientHeight; if (!vw || !vh) return;
      u = clamp(Math.hypot(vw, vh) / 1700, 0.5, 1.2);
      rnd = seed(5); all = []; leaves = [];
      const PI = Math.PI, port = vw < vh;
      // [x, y, angle, length, twig chance, leaf scale]
      const specs = port ? [
        [vw + 40 * u, -30 * u, PI - 0.46, 560, 0.17, 1],
        [vw + 30 * u, vh * 0.12, PI - 0.1, 360, 0.2, 0.95],
        [vw * 0.9, -40 * u, PI * 0.56, 340, 0.2, 0.9]
      ] : [
        [vw + 50 * u, -40 * u, PI - 0.36, 660, 0.14, 1.05],
        [vw + 40 * u, vh * 0.18, PI - 0.1, 470, 0.16, 1],
        [vw * 0.94, -50 * u, PI * 0.56, 560, 0.15, 1],
        [vw + 40 * u, vh * 0.46, PI + 0.1, 320, 0.18, 0.95]
      ];
      specs.forEach(([x, y, ang, len, twig, sc]) => grow({ x, y, ang, len: len * u, twig, sc, parent: null, at: 0, rel: 0, depth: 0, sign: -1, lag: (1 - clamp(x / vw, 0, 1)) * 0.6 }));
      cv.width = Math.round((vw + PAD * 2) * Q); cv.height = Math.round((vh + PAD * 2) * Q);
      settle = true;
    }
    const gustAt = (t) => { const k = (t - wind.start) / wind.dur; return k <= 0 || k >= 1 ? 0 : wind.s * (k < 0.3 ? smooth(k / 0.3) : 1 - smooth((k - 0.3) / 0.7)); };
    function step(t, dt) {
      if (!reduced && t > wind.start + wind.dur + 2) { wind.start = t + RR(15, 25); wind.dur = RR(6, 9); wind.s = RR(0.6, 1); }
      const calm = reduced ? 0.45 : 1;
      const breeze = 0.55 * Math.sin(TAU * 0.045 * t + 1.3) + 0.3 * Math.sin(TAU * 0.11 * t + 0.4) + 0.15 * Math.sin(TAU * 0.23 * t + 2.1);
      for (const b of all) {
        const g = b.g = reduced ? 0 : gustAt(t - b.lag);
        const turb = (0.6 * Math.sin(TAU * b.tf1 * t + b.tp1) + 0.4 * Math.sin(TAU * b.tf2 * t + b.tp2)) * (0.4 + 0.5 * g) * calm;
        const target = b.gain * b.sign * ((0.3 + 0.3 * breeze) * calm + 1.3 * g + turb);
        if (settle) { b.phi = target; b.v = 0; continue; }
        const w = TAU * b.fn;
        b.v += (w * w * (target - b.phi) - 2 * 0.2 * w * b.v) * dt; b.phi += b.v * dt;
      }
      settle = false;
      if (!reduced) for (const l of leaves) { const g = l.b.g; l.ph += TAU * l.f * (1 + 0.4 * g) * dt; l.fph += TAU * l.ff * (1 + 0.5 * g) * dt; }
    }
    function pose(b) {
      let x, y, a;
      if (b.parent) { const p = b.parent; x = p.pts[b.at * 2]; y = p.pts[b.at * 2 + 1]; a = p.angs[b.at] + b.rel; } else { x = b.x; y = b.y; a = b.ang; }
      a += b.phi * 0.35; b.pts[0] = x; b.pts[1] = y;
      for (let i = 0; i < b.n; i++) {
        a += b.curv[i] + b.phi * b.k2 * (i + 1); b.angs[i] = a;
        x += Math.cos(a) * b.seg; y += Math.sin(a) * b.seg; b.pts[i * 2 + 2] = x; b.pts[i * 2 + 3] = y;
      }
      b.angs[b.n] = a;
    }
    function draw() {
      const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(Q, 0, 0, Q, PAD * Q, PAD * Q);
      c.fillStyle = c.strokeStyle = SHADE; c.lineCap = 'round'; c.lineJoin = 'round';
      for (const b of all) {
        const P = b.pts;
        c.lineWidth = b.w0; c.beginPath(); c.moveTo(P[0], P[1]);
        for (let m = 1; m <= b.n; m++) c.lineTo(P[m * 2], P[m * 2 + 1]);
        c.stroke();
      }
      c.beginPath();
      for (const l of leaves) {
        const b = l.b, g = b.g, px = b.pts[l.j * 2], py = b.pts[l.j * 2 + 1];
        const a = b.angs[l.j] + l.rel + (reduced ? 0 : l.amp * (0.8 + 1.5 * g) * Math.sin(l.ph));
        const ws = reduced ? 1 : 1 - l.fa * (0.6 + 0.9 * g) * (0.5 + 0.5 * Math.sin(l.fph));
        const ca = Math.cos(a), sa = Math.sin(a), Lx = ca * l.L, Ly = sa * l.L, Wx = -sa * l.w * ws, Wy = ca * l.w * ws;
        const ox = px + ca * l.off, oy = py + sa * l.off;
        c.moveTo(ox, oy);
        c.bezierCurveTo(ox + Lx * 0.12 - Wx * 0.72, oy + Ly * 0.12 - Wy * 0.72, ox + Lx * 0.78 - Wx * 0.62, oy + Ly * 0.78 - Wy * 0.62, ox + Lx, oy + Ly);
        c.bezierCurveTo(ox + Lx * 0.78 + Wx * 0.62, oy + Ly * 0.78 + Wy * 0.62, ox + Lx * 0.12 + Wx * 0.72, oy + Ly * 0.12 + Wy * 0.72, ox, oy);
      }
      c.fill();
    }
    const gap = reduced ? 1 / 20 : fine ? 0 : 1 / 30;
    gsap.ticker.add((time) => {
      if (!vw || time - last < gap) return;
      const t0 = performance.now();
      let dt = Math.min(time - last, 1 / 15); last = time;
      const sub = dt > 1 / 40 ? 2 : 1; dt /= sub;
      for (let i = 0; i < sub; i++) step(time - dt * (sub - 1 - i), dt);
      for (const b of all) pose(b);
      draw();
      ms = ms * 0.95 + (performance.now() - t0) * 0.05;
    });
    let rw = 0, rh = 0;
    const fit = () => { const w = sun.clientWidth, h = sun.clientHeight; if (Math.abs(w - rw) < 2 && Math.abs(h - rh) < 140) return; rw = w; rh = h; build(); };
    addEventListener('resize', () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 180); });
    fit();
    return { get ms() { return ms; }, get leaves() { return leaves.length; }, gust(s = 0.9) { wind.start = last + 0.01; wind.dur = 7; wind.s = s; } };
  })();

  /* ---------------- pointer + cursor ---------------- */
  const M = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, moved: false };
  const R = { x: M.x, y: M.y };
  let lmx = M.x, lmy = M.y, lmt = performance.now();
  addEventListener('pointermove', (e) => {
    const n = performance.now(), dt = Math.max(8, n - lmt);
    M.vx = lerp(M.vx, (e.clientX - lmx) / dt * 1000, 0.5); M.vy = lerp(M.vy, (e.clientY - lmy) / dt * 1000, 0.5);
    lmx = M.x = e.clientX; lmy = M.y = e.clientY; lmt = n; if (e.pointerType === 'mouse') M.moved = true;
  }, { passive: true });
  const Cur = window.Cursor ? window.Cursor.init({ grow: '.swatches button' }) : { hold() {}, release() {} };

  /* ---------------- scroll acceleration (the board moves, things swing) ---------------- */
  let sY = 0, sV = 0, sA = 0;

  /* ---------------- hangers ---------------- */
  const G = 2300;
  const hangers = [];
  const hostRects = new Map();
  function holeIn(host, x, y) {
    // nearest board hole, in the host's own coordinates
    const g = host._grid || 'doc';
    const r = hostRects.get(host) || host.getBoundingClientRect();
    if (g === 'doc') {
      const dx = r.left + scrollX, dy = r.top + scrollY;
      return [Math.round((x + dx - HOLE) / P) * P + HOLE - dx, Math.round((y + dy - HOLE) / P) * P + HOLE - dy];
    }
    const by = host._bgy || 0;
    return [Math.round((x - HOLE) / P) * P + HOLE, Math.round((y - HOLE - by) / P) * P + HOLE + by];
  }
  function freeHole(h, x, y) {
    let [hx, hy] = holeIn(h.host, x, y);
    const taken = (px, py) => hangers.some((o) => o !== h && o.host === h.host && Math.hypot(o.px - px, o.py - py) < P * 1.5);
    if (!taken(hx, hy)) return [hx, hy];
    for (let rad = 1; rad < 6; rad++) for (let i = -rad; i <= rad; i++) for (const [ax, ay] of [[i, -rad], [i, rad], [-rad, i], [rad, i]]) {
      const cx = hx + ax * P, cy = hy + ay * P; if (!taken(cx, cy)) return [cx, cy];
    }
    return [hx, hy];
  }

  class Hanger {
    constructor(host, key, o = {}) {
      this.host = host; this.key = key; this.o = o;
      const a = A[key] || o.asset;
      this.W = o.width; this.H = o.width * a.h / a.w;
      this.rx = a.rx; this.pin = (a.pin || o.pin || 0.013) * this.H;
      this.L = this.H * (o.lenK || 0.46);
      this.th = (Math.random() - 0.5) * 0.25; this.om = 0; this.by = 0;
      this.px = o.x || 0; this.py = o.y || 0; this.lpx = this.px; this.lpy = this.py; this.lvx = 0; this.lvy = 0;
      this.k = (Math.random() > 0.5 ? 1 : -1) * (0.07 + Math.random() * 0.1);
      this.hit = 0;
      const el = this.el = document.createElement('div'); el.className = 'hanger';
      const ox = -this.rx * this.W, oy = -this.pin, origin = `${this.rx * this.W}px ${this.pin}px`;
      const img = o.html ? o.html : `<img src="${src(key)}" alt="${o.alt || ''}" draggable="false" decoding="async">`;
      el.innerHTML = `<div class="hs" aria-hidden="true">${o.html ? '' : `<img src="${src(key)}" alt="" draggable="false" decoding="async">`}</div>` +
        `<div class="hb" data-cursor="${o.cursor || 'Drag'}"${o.label ? ` role="button" tabindex="0" aria-label="${o.label}"` : ''}>${img}</div><i class="peg" aria-hidden="true"></i>`;
      this.hs = $('.hs', el); this.hb = $('.hb', el);
      for (const n of [this.hs, this.hb]) Object.assign(n.style, { left: ox + 'px', top: oy + 'px', width: this.W + 'px', height: this.H + 'px', transformOrigin: origin });
      if (o.html) this.hs.style.display = 'none';
      const im = $('img', this.hb); if (im) im.addEventListener('error', () => this.hb.classList.add('noimg'));
      host.appendChild(el);
      hangers.push(this);
      this.bind();
      this.render();
    }
    bind() {
      const hb = this.hb;
      hb.addEventListener('pointerdown', (e) => {
        if (this.o.fixed) return;
        e.preventDefault();
        gsap.killTweensOf(this);
        this.drag = { sx: e.clientX, sy: e.clientY, ox: this.px, oy: this.py, moved: false };
        this.tx = this.px; this.ty = this.py;
        hb.setPointerCapture(e.pointerId);
        Cur.hold('Hold');
        this.el.style.zIndex = 20;
        Sound.click();
      });
      hb.addEventListener('pointermove', (e) => {
        if (!this.drag) return;
        const dx = e.clientX - this.drag.sx, dy = e.clientY - this.drag.sy;
        if (Math.hypot(dx, dy) > 5) { this.drag.moved = true; this.el.classList.add('is-off'); }
        const r = this.host.getBoundingClientRect();
        this.tx = clamp(this.drag.ox + dx, 20, r.width - 20);
        this.ty = clamp(this.drag.oy + dy, 20, Math.max(40, r.height - 40));
      });
      const end = () => {
        if (!this.drag) return;
        const moved = this.drag.moved; this.drag = null;
        Cur.release();
        this.el.classList.remove('is-off');
        if (!moved) { if (this.o.onClick) this.o.onClick(this); else { this.kick((Math.random() > 0.5 ? 1 : -1) * 3); Sound.jingle(0.7); } return; }
        const [hx, hy] = freeHole(this, this.px, this.py);
        gsap.to(this, { px: hx, py: hy, duration: 0.32, ease: 'power3.out', onComplete: () => { Sound.click(); Sound.jingle(0.5); this.el.style.zIndex = ''; } });
      };
      hb.addEventListener('pointerup', end);
      hb.addEventListener('pointercancel', end);
      hb.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && this.o.onClick) { e.preventDefault(); this.o.onClick(this); } });
    }
    kick(v) { this.om += v; }
    bounce() { gsap.fromTo(this, { by: 0 }, { keyframes: [{ by: 9, duration: 0.09, ease: 'power2.out' }, { by: -3, duration: 0.16, ease: 'power2.inOut' }, { by: 0, duration: 0.24, ease: 'power2.out' }] }); }
    drop(delay = 0, from = null) {
      const ty = this.py;
      this.py = from == null ? ty - (this.H + 260 + Math.random() * 160) : from;
      this.lpy = this.py; this.lvy = 0;
      this.el.style.visibility = 'visible';
      gsap.to(this, {
        py: ty, duration: reduced ? 0.01 : 0.62 + Math.random() * 0.12, delay, ease: 'power2.in',
        onComplete: () => { this.kick((Math.random() - 0.5) * 6); this.bounce(); Sound.jingle(0.9); }
      });
    }
    step(dt, rect) {
      if (this.drag) { const f = Math.min(1, dt * 28); this.px += (this.tx - this.px) * f; this.py += (this.ty - this.py) * f; }
      const vx = (this.px - this.lpx) / dt, vy = (this.py - this.lpy) / dt;
      let ax = clamp((vx - this.lvx) / dt, -9000, 9000), ay = clamp((vy - this.lvy) / dt, -9000, 9000);
      this.lpx = this.px; this.lpy = this.py; this.lvx = vx; this.lvy = vy;
      if (!this.o.noScroll) { ay -= sA; ax -= sA * this.k; }
      const geff = Math.max(300, G - ay);
      const sub = 2, h = dt / sub;
      for (let i = 0; i < sub; i++) {
        const al = (-ax * Math.cos(this.th) - geff * Math.sin(this.th)) / this.L;
        this.om += al * h; this.om *= Math.pow(this.o.damp || 0.987, h * 60); this.th += this.om * h;
      }
      this.th = clamp(this.th, -1.5, 1.5);
      // brushing past with the pointer
      if (!this.drag && M.moved && rect) {
        const cx = rect.left + this.px + Math.sin(this.th) * this.H * 0.5, cy = rect.top + this.py + Math.cos(this.th) * this.H * 0.5;
        if (Math.abs(M.x - cx) < this.W * 0.55 && Math.abs(M.y - cy) < this.H * 0.5 && performance.now() - this.hit > 90) {
          const vt = M.vx * Math.cos(this.th) - M.vy * Math.sin(this.th);
          if (Math.abs(vt) > 120) { this.kick(clamp(vt / this.L * 0.09, -5, 5)); this.hit = performance.now(); if (Math.abs(vt) > 500) Sound.jingle(Math.abs(vt) / 1500); }
        }
      }
      this.render(rect);
    }
    render(rect) {
      this.el.style.transform = `translate3d(${this.px.toFixed(2)}px, ${(this.py + this.by).toFixed(2)}px, 0)`;
      const r = `rotate(${this.th.toFixed(4)}rad)`;
      this.hb.style.transform = r;
      if (rect) {
        const sx = clamp((rect.left + this.px - R.x) * 0.018, -12, 12), sy = 9 + clamp((rect.top + this.py - R.y) * 0.01, -4, 7);
        this.hs.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) ${r}`;
      }
    }
  }

  // one loop for everything that hangs
  let lastScrollY = 0;
  gsap.ticker.add((time, dtMs) => {
    const dt = clamp(dtMs / 1000, 1 / 240, 1 / 30);
    const y = lenis.scroll || scrollY;
    const v = (y - lastScrollY) / dt; lastScrollY = y;
    sA = lerp(sA, clamp((v - sV) / dt, -8000, 8000), 0.25); sV = v;
    R.x = lerp(R.x, M.x, 0.22); R.y = lerp(R.y, M.y, 0.22);
    M.vx *= 0.9; M.vy *= 0.9;
    hostRects.clear();
    for (const h of hangers) {
      let r = hostRects.get(h.host);
      if (!r) { r = h.host.getBoundingClientRect(); hostRects.set(h.host, r); }
      if (r.bottom < -300 || r.top > innerHeight + 300) continue;
      h.step(dt, r);
    }
  });

  /* ---------------- text splitting ---------------- */
  function splitWords(el, cls = 'w') {
    const words = [];
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const s = document.createElement('span'); s.className = cls; s.textContent = t; frag.appendChild(s); words.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    return words;
  }
  function splitRise(el) {
    const out = [];
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
          const w = document.createElement('span'); w.className = 'split-w'; const s = document.createElement('span'); s.textContent = t; w.appendChild(s); frag.appendChild(w); out.push(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el); return out;
  }

  /* ---------------- ABOUT: the hero board ---------------- */
  const hAbout = $('#h-about');
  const aboutItems = [];
  const LEFT = [['slikk', 132, 0.3, 0.0], ['bright', 206, 0.56, 0.23], ['bear', 138, 0.27, 0.45], ['years', 114, 0.74, 0.77]];
  const RIGHT = [['swish', 214, 0.45, 0.0], ['chatbox', 82, 0.82, 0.21], ['fox', 154, 0.32, 0.46], ['taste', 148, 0.74, 0.79]];
  const MOB_TOP = [['slikk', 62, 0.12], ['bear', 64, 0.37], ['fox', 72, 0.63], ['years', 58, 0.88]];
  const MOB_BOT = [['swish', 104, 0.16], ['chatbox', 38, 0.4], ['taste', 70, 0.6], ['bright', 104, 0.84]];
  function aboutLayout(build) {
    const W = hAbout.clientWidth, H = hAbout.clientHeight;
    const pos = [];
    if (small()) {
      MOB_TOP.forEach(([k, w, xf]) => pos.push([k, w, xf * W, 100]));
      MOB_BOT.forEach(([k, w, xf]) => pos.push([k, w, xf * W, H - 300]));
    } else {
      const tw = Math.min(600, W * 0.44), pad = Math.max(40, W * 0.035);
      const zl = [pad + 20, (W - tw) / 2 - 40], zr = [(W + tw) / 2 + 40, W - pad - 20];
      const sc = clamp((zl[1] - zl[0]) / 270, 0.7, 1.15);
      const yAt = (f) => 130 + f * Math.max(700, H - 470);
      LEFT.forEach(([k, w, xf, yf]) => pos.push([k, w * sc, zl[0] + xf * (zl[1] - zl[0]), yAt(yf)]));
      RIGHT.forEach(([k, w, xf, yf]) => pos.push([k, w * sc, zr[0] + xf * (zr[1] - zr[0]), yAt(yf)]));
    }
    if (build) {
      aboutItems.forEach((h) => { h.el.remove(); hangers.splice(hangers.indexOf(h), 1); });
      aboutItems.length = 0;
      pos.forEach(([k, w, x, y]) => {
        const h = new Hanger(hAbout, k, { width: w, alt: k });
        const [hx, hy] = holeIn(hAbout, x, y); h.px = h.lpx = hx; h.py = h.lpy = hy; h.home = [hx, hy];
        h.el.style.visibility = 'hidden';
        aboutItems.push(h);
      });
    } else {
      pos.forEach(([k, w, x, y], i) => { const h = aboutItems[i]; if (!h) return; const [hx, hy] = holeIn(hAbout, x, y); h.px = hx; h.py = hy; });
    }
  }

  // story words light up as you read
  const storyWords = splitWords($('.story'));
  let lit = 0;
  ScrollTrigger.create({
    trigger: '.story', start: 'top 78%', end: 'bottom 52%', scrub: true,
    onUpdate: (s) => {
      const n = Math.round(s.progress * storyWords.length);
      if (n > lit) for (let i = lit; i < n; i++) storyWords[i].classList.add('is-lit');
      else for (let i = n; i < lit; i++) storyWords[i].classList.remove('is-lit');
      lit = n;
    }
  });
  // hero lettering: "Hi, I'm" rises, "Darshan" follows, the two sparkles pop and then twinkle now and then
  gsap.set('.hi-top', { y: 26, opacity: 0 });
  gsap.set('.hi-name', { y: 40, opacity: 0, scale: 0.96, transformOrigin: '50% 100%' });
  gsap.set('.hi-spark', { scale: 0, rotate: -40, transformOrigin: '50% 50%' });
  function heroIn() {
    gsap.to('.hi-top', { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', delay: 0.15 });
    gsap.to('.hi-name', { y: 0, opacity: 1, scale: 1, duration: 1.3, ease: 'expo.out', delay: 0.28 });
    gsap.to('.hi-spark', { scale: 1, rotate: 0, duration: 0.9, ease: 'back.out(2.4)', delay: 0.75, stagger: 0.12, onComplete: twinkle });
  }
  function twinkle() {
    if (reduced) return;
    $$('.hi-spark').forEach((el, i) => gsap.timeline({ repeat: -1, repeatDelay: 2.6 + i * 1.3, delay: 1.2 + i * 0.9 })
      .to(el, { scale: 1.16, rotate: 14, duration: 0.32, ease: 'sine.out' })
      .to(el, { scale: 1, rotate: 0, duration: 0.7, ease: 'elastic.out(1, 0.45)' }));
  }

  /* ---------------- WORK: one paper print that turns over ----------------
     A single print lies on the board, drawn in WebGL as a real sheet: a fine grid bent along a curve, lit from the window,
     with a soft shadow that lifts and blurs as the paper leaves the board. Each project is painted onto a canvas (white
     border plus the MP4, Lottie or the animated placeholder) and used as a face of the sheet.
     Scrolling on lifts the right edge first; the sheet curls into a C as it turns over about its centre, lands edge-first
     and flattens, and its other side is the next project. Scrolling back turns it the other way. A corner lifts on hover.
     media: { type: 'mp4' | 'lottie', src: 'path/or/url' }. Leave src empty for the animated placeholder. */
  const PROJECTS = [
    { co: 'Slikk', title: 'Super Slikk', line: 'Redesigned everything after you order: tracking, returns, refunds and feedback.', tags: ['Product designer', '2026', 'Mobile · iOS & Android'], url: 'super-slikk.html', tone: ['#111111', '#3a3a3a'], media: { type: 'mp4', src: (window.__ASSETS && window.__ASSETS.work1) || 'work-01.mp4' } },
    { co: 'Slikk', title: 'Redefining how users shop fashion', line: 'Shop the look: mix and match an outfit, then add the whole look to the bag in one tap.', tags: ['Product designer', '2026', 'Mobile · iOS & Android'], url: 'shop-the-look.html', tone: ['#f2600f', '#ffb36b'], media: { type: 'mp4', src: (window.__ASSETS && window.__ASSETS.work2) || 'work-02.mp4' } },
    { co: 'Slikk', title: 'Bringing Slikk to life with motion', line: 'Lottie animations I made for Slikk: seasonal headers, sale moments, transitions and brand teasers.', tags: ['Motion design', '2026', 'Mobile · iOS & Android'], url: 'motion.html', tone: ['#120f22', '#8b6cff'], media: { type: 'mp4', src: (window.__ASSETS && window.__ASSETS.work3) || 'work-03.mp4' } },
    { co: 'Swish Club', title: 'Making device leasing simple', line: 'A leasing flow losing 62% of users, rebuilt so employees see their price before any paperwork.', tags: ['UX designer', '2024–2025', 'Mobile · iOS & Android'], url: 'https://medium.com/@itsmedarshan2002/from-complexity-to-clarity-inside-swish-clubs-daas-redesign-70f7d671d653?sharedUserId=itsmedarshan2002', ext: true, cta: 'Read on Medium', tone: ['#e7a400', '#ffd86e'], media: { type: 'img', src: (window.__ASSETS && window.__ASSETS.work4) || '' } }
  ];
  const N = PROJECTS.length, pad2 = (n) => String(n).padStart(2, '0');
  const workScene = $('#work .work-scene'), stage = $('#work .work-stage'), info = $('#work-info');
  info.innerHTML = PROJECTS.map((p, i) => `
    <article class="wi${i === 0 ? ' is-on' : ''}">
      <div class="wi-num">${pad2(i + 1)}</div>
      <h3>${p.title}</h3>
      <p>${p.line}</p>
      <div class="wi-tags">${p.tags.map((t) => `<span>${t}</span>`).join('')}</div>
      <a class="btn" href="${p.url || '#'}" data-case="${i}" data-cursor="Read"${p.ext ? ' target="_blank" rel="noopener"' : ''}>${p.cta || 'Open the case study'}${p.ext ? ' <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true"><path d="M2 11L11 2M4 2h7v7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span class="sr-only"> (opens in a new tab)</span>' : ' <svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 6h13M9 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'}</a>
    </article>`).join('');
  stage.innerHTML = '<canvas class="paper-gl" aria-hidden="true"></canvas><div class="paper-dom" aria-hidden="true"></div><button class="paper-hit" type="button" data-cursor="Open" aria-label="Open the case study"></button><div class="paper-media" aria-hidden="true"></div>';
  const glCv = $('.paper-gl', stage), domFace = $('.paper-dom', stage), hit = $('.paper-hit', stage), mediaBox = $('.paper-media', stage);

  /* ---- painting the faces ---- */
  const hexRgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const rgba = (h, a) => `rgba(${hexRgb(h).join(',')},${a})`;
  const tint = (h, k) => `rgb(${hexRgb(h).map((v) => Math.round(v + (255 - v) * k)).join(',')})`;
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function cover(c, src, sw, sh, x, y, w, h) { if (!sw || !sh) return; const k = Math.max(w / sw, h / sh), dw = sw * k, dh = sh * k; c.drawImage(src, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
  const spaced = (c, px) => { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; };
  function drawFace(c, W, H, inner) {
    const b = Math.round(W * 0.024);
    c.fillStyle = '#fbf9f3'; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(b, b, W - 2 * b, H - 2 * b); c.clip(); inner(c, b, b, W - 2 * b, H - 2 * b); c.restore();
    c.strokeStyle = 'rgba(0,0,0,.07)'; c.lineWidth = Math.max(1, W / 1000); c.strokeRect(b + 0.5, b + 0.5, W - 2 * b - 1, H - 2 * b - 1);
  }
  function drawPlaceholder(c, p, i, t, x, y, w, h) {
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, p.tone[0]); g.addColorStop(1, p.tone[1]); c.fillStyle = g; c.fillRect(x, y, w, h);
    const blob = (bx, by, r, col, a) => { const rg = c.createRadialGradient(bx, by, 0, bx, by, r); rg.addColorStop(0, rgba(col, a)); rg.addColorStop(1, rgba(col, 0)); c.fillStyle = rg; c.fillRect(x, y, w, h); };
    blob(x + w * (0.12 + 0.08 * Math.sin(t * 0.5)), y + h * (0.12 + 0.1 * Math.cos(t * 0.42)), w * 0.42, p.tone[1], 0.8);
    blob(x + w * (0.9 + 0.06 * Math.sin(t * 0.37 + 1)), y + h * (0.92 + 0.07 * Math.cos(t * 0.5)), w * 0.36, '#ffffff', 0.38);
    blob(x + w * (0.48 + 0.1 * Math.sin(t * 0.6 + 2)), y + h * (0.45 + 0.1 * Math.cos(t * 0.33)), w * 0.2, p.tone[0], 0.55);
    const pw = w * 0.19, ph = pw * 18.5 / 9, a = Math.sin(t * 1.14);
    c.save(); c.translate(x + w / 2, y + h / 2 + a * h * 0.02); c.rotate(a * 0.035);
    c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = w * 0.04; c.shadowOffsetY = w * 0.018;
    rr(c, -pw / 2, -ph / 2, pw, ph, pw * 0.16); c.fillStyle = 'rgba(255,255,255,.94)'; c.fill();
    c.shadowColor = 'transparent';
    const ix = -pw / 2 + pw * 0.09, iw = pw * 0.82; let iy = -ph / 2 + pw * 0.12;
    const sh = c.createLinearGradient(ix - iw + ((t * 0.4) % 1) * iw * 3, 0, ix + ((t * 0.4) % 1) * iw * 3, 0);
    sh.addColorStop(0, tint(p.tone[0], 0.8)); sh.addColorStop(0.5, tint(p.tone[0], 0.62)); sh.addColorStop(1, tint(p.tone[0], 0.8));
    [[1, 0.55], [1, 0.14], [0.7, 0.14], [1, 0.14], [0.5, 0.14]].forEach(([fw, fh]) => { const bh = iw * fh; rr(c, ix, iy, iw * fw, bh, Math.min(bh / 2, pw * 0.06)); c.fillStyle = sh; c.fill(); iy += bh + pw * 0.07; });
    c.restore();
  }
  function drawFallback(c, p, i, x, y, w, h) {
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, p.tone[0]); g.addColorStop(1, p.tone[1]); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.92)'; c.font = `600 ${Math.round(w * 0.05)}px Outfit, sans-serif`; c.textAlign = 'center';
    c.fillText(p.co, x + w / 2, y + h * 0.5); c.font = `500 ${Math.round(w * 0.02)}px Outfit, sans-serif`; c.fillText('the video plays here', x + w / 2, y + h * 0.6); c.textAlign = 'left';
  }
  function drawBack(c, W, H) {
    c.fillStyle = '#f2ede1'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(-0.42); c.fillStyle = 'rgba(60,50,30,.085)'; c.font = `600 ${Math.round(W * 0.012)}px Outfit, sans-serif`; spaced(c, Math.round(W * 0.003));
    const line = 'DARSHAN · PRINT · TASTE IS MY CRAFT · '.repeat(9); for (let yy = -H * 1.2; yy < H * 1.2; yy += W * 0.03) c.fillText(line, -W * 1.2, yy);
    c.restore(); spaced(c, Math.round(W * 0.002));
    c.fillStyle = 'rgba(42,38,32,.55)'; c.font = `500 ${Math.round(W * 0.016)}px Outfit, sans-serif`; c.fillText(`NO. 01 — ${pad2(N)}`, W * 0.07, H * 0.17); spaced(c, 0);
    c.fillStyle = '#2a2620'; c.font = `700 ${Math.round(W * 0.06)}px Outfit, sans-serif`; c.fillText('Selected work', W * 0.07, H * 0.29);
    c.fillStyle = 'rgba(42,38,32,.7)'; c.font = `500 ${Math.round(W * 0.022)}px Outfit, sans-serif`; c.fillText([...new Set(PROJECTS.map((p) => p.co))].join(' · '), W * 0.07, H * 0.36);
    const acc = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#2f55e0').trim(), r = W * 0.1;
    c.save(); c.translate(W * 0.8, H * 0.7); c.rotate(-0.25); c.globalAlpha = 0.78; c.strokeStyle = acc; c.fillStyle = acc;
    c.lineWidth = W * 0.004; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); c.lineWidth = W * 0.0022; c.beginPath(); c.arc(0, 0, r * 0.84, 0, Math.PI * 2); c.stroke();
    c.textAlign = 'center'; c.font = `700 ${Math.round(W * 0.026)}px Outfit, sans-serif`; c.fillText('DARSHAN', 0, W * 0.004);
    c.font = `600 ${Math.round(W * 0.011)}px Outfit, sans-serif`; spaced(c, Math.round(W * 0.003)); c.fillText('SELECTED WORK', 0, r * 0.42); spaced(c, 0); c.textAlign = 'left'; c.restore();
  }
  function makeFace(kind, i) {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    const f = { kind, i, cv, ctx, el: null, lotCanvas: null, lot: null, tainted: false, fallback: null, last: -1, dirty: true,
      resize(w, h) { if (cv.width === w && cv.height === h) return; cv.width = w; cv.height = h; f.dirty = true; f.last = -1; if (f.fallback) f.fallback.resize(w, h); },
      paint(t, force) {
        const W = cv.width, H = cv.height; if (!W) return false;
        if (kind === 'back') { if (!force && !f.dirty) return false; drawBack(ctx, W, H); f.dirty = false; return true; }
        if (kind === 'fallback') { if (!force && !f.dirty) return false; drawFace(ctx, W, H, (c, x, y, w, h) => drawFallback(c, PROJECTS[i], i, x, y, w, h)); f.dirty = false; return true; }
        const p = PROJECTS[i];
        if (f.el && f.el.readyState >= 2) { if (!force && f.el.paused && !f.dirty) return false; drawFace(ctx, W, H, (c, x, y, w, h) => cover(c, f.el, f.el.videoWidth, f.el.videoHeight, x, y, w, h)); f.dirty = false; return true; }
        if (f.img && f.img.complete && f.img.naturalWidth) { if (!force && !f.dirty) return false; drawFace(ctx, W, H, (c, x, y, w, h) => cover(c, f.img, f.img.naturalWidth, f.img.naturalHeight, x, y, w, h)); f.dirty = false; return true; }
        if (f.lotCanvas && f.lot) { drawFace(ctx, W, H, (c, x, y, w, h) => cover(c, f.lotCanvas, f.lotCanvas.width, f.lotCanvas.height, x, y, w, h)); return true; }
        if (!force && t - f.last < 1 / 30) return false; f.last = t;
        drawFace(ctx, W, H, (c, x, y, w, h) => drawPlaceholder(c, p, i, t, x, y, w, h)); return true;
      },
      setPlaying(on) {
        if (f.el) { if (on && f.el.paused) f.el.play().catch(() => {}); if (!on && !f.el.paused) f.el.pause(); }
        if (f.lotReady && on) f.lotReady().then((a) => a.play()).catch(() => {}); else if (f.lot && !on) f.lot.pause();
      }
    };
    return f;
  }
  let lottieLib = null;
  const getLottie = () => lottieLib || (lottieLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie_light_canvas.min.js'; sc.onload = () => res(window.lottie); sc.onerror = rej; document.head.appendChild(sc); }));
  const faces = PROJECTS.map((p, i) => {
    const f = makeFace('face', i), m = p.media; if (!m.src) return f;
    if (m.type === 'img') {
      const im = new Image(); im.decoding = 'async'; im.onload = () => { f.dirty = true; f.paint(0, true); }; im.src = m.src; f.img = im;
    } else if (m.type === 'lottie') {
      f.lotReady = () => getLottie().then((L) => {
        if (f.lot) return f.lot;
        const box = document.createElement('div'); box.style.cssText = 'width:960px;height:600px'; mediaBox.appendChild(box);
        f.lot = L.loadAnimation({ container: box, renderer: 'canvas', loop: true, autoplay: false, path: m.src, rendererSettings: { clearCanvas: true } });
        f.lot.addEventListener('DOMLoaded', () => { f.lotCanvas = box.querySelector('canvas'); });
        return f.lot;
      });
    } else {
      const v = document.createElement('video'), abs = /^https?:/i.test(m.src) && !m.src.startsWith(location.origin);
      if (abs) v.crossOrigin = 'anonymous';
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.addEventListener('error', () => { if (v.crossOrigin) { v.removeAttribute('crossorigin'); v.src = m.src; v.load(); } }, { once: true });
      v.src = m.src; mediaBox.appendChild(v); f.el = v;
    }
    return f;
  });
  const paperBack = makeFace('back', -1);

  /* ---- geometry ---- */
  let PW = 0, PH = 0, CX = 0, CY = 0, SW = 0, SH = 0, DPR = 1;
  const TILT = -1.2 * Math.PI / 180;
  const S = { flipping: false, t: 0, dir: [1, 0], c: 0, cv: 0, ct: 0, corner: [1, -1], dz: 0, dx: 0, dy: 0, tilt: TILT, zoom: 1, anim: false };
  function layoutPaper() {
    SW = workScene.clientWidth; SH = workScene.clientHeight; const sm = small();
    PW = sm ? Math.min(SW - 40, 460) : Math.min(SW * 0.5, (SH - 300) * 1.52, 760); PH = PW / 1.55;
    CX = sm ? SW / 2 : Math.max(SW * 0.36, PW / 2 + 70); CY = sm ? Math.min(SH * 0.4, 160 + PH / 2 + 36) : SH * 0.54;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    glCv.width = Math.round(SW * DPR); glCv.height = Math.round(SH * DPR);
    const fw = Math.round(clamp(PW * DPR, 640, 1600)), fh = Math.round(fw / 1.55);
    faces.forEach((f) => f.resize(fw, fh)); paperBack.resize(fw, fh); paperBack.paint(0, true);
    const box = { left: CX - PW / 2 + 'px', top: CY - PH / 2 + 'px', width: PW + 'px', height: PH + 'px', transform: `rotate(${TILT}rad)` };
    Object.assign(hit.style, box); Object.assign(domFace.style, box);
    if (Paper) Paper.layout();
  }

  /* ---- the sheet ---- */
  const curve = new Float32Array(65 * 3);
  const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const FLIP_K = reduced ? 0.55 : 1.25;
  function buildCurve() {
    let dir, s0, s1, alpha = 0, K = 0, uc = 1, lift = 0;
    const flip = S.flipping;
    if (flip) {
      dir = S.dir; s0 = -PW / 2; s1 = PW / 2;
      const t = clamp(S.t, 0, 1), b = Math.sin(Math.PI * t);
      alpha = Math.PI * easeIO(clamp((t - 0.1) / 0.8, 0, 1));
      K = FLIP_K * Math.pow(b, 0.9); uc = 1 - 0.62 * Math.pow(b, 0.55); lift = PW * 0.1 * Math.pow(b, 1.2);
    } else {
      const L0 = Math.hypot(PW, PH) / 2; dir = [S.corner[0] * PW / 2 / L0, S.corner[1] * PH / 2 / L0]; s0 = -L0; s1 = L0;
      K = S.c * 1.2; uc = 1 - S.c * 0.2;
    }
    const L = s1 - s0, ds = L / 64, span = Math.max(1e-3, 1 - uc), th = (u) => alpha + K * Math.max(0, u - uc) / span;
    let a = 0, z = 0, amin = 1e9, amax = -1e9, zmin = 1e9;
    for (let i = 0; i <= 64; i++) {
      curve[i * 3] = a; curve[i * 3 + 1] = z; curve[i * 3 + 2] = th(i / 64);
      if (a < amin) amin = a; if (a > amax) amax = a; if (z < zmin) zmin = z;
      const m = th((i + 0.5) / 64); a += Math.cos(m) * ds; z += Math.sin(m) * ds;
    }
    const sa = flip ? -(amin + amax) / 2 : s0, sz = flip ? -zmin + lift : 0;
    for (let i = 0; i <= 64; i++) { curve[i * 3] += sa; curve[i * 3 + 1] += sz; }
    S.zoom = flip ? 1 + 0.05 * Math.sin(Math.PI * clamp(S.t, 0, 1)) : 1;
    return { dir, s0, s1 };
  }
  const Paper = (() => {
    let gl = null;
    try { gl = glCv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
    if (!gl) return null;
    const mm = gl.getExtension('EXT_blend_minmax');
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const program = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    const HEAD = `precision highp float;
      attribute vec2 a_uv;
      uniform vec2 u_res, u_center, u_size, u_rot, u_dir, u_eye;
      uniform float u_z, u_s0, u_s1, u_f, u_zoom;
      uniform vec3 u_curve[65];
      vec3 curveAt(float s) { float k = clamp((s - u_s0) / (u_s1 - u_s0), 0.0, 1.0) * 64.0; float i0 = floor(min(k, 63.999)); int a = int(i0); return mix(u_curve[a], u_curve[a + 1], k - i0); }
      vec2 rot(vec2 v) { return vec2(v.x * u_rot.x - v.y * u_rot.y, v.x * u_rot.y + v.y * u_rot.x); }
      vec2 clipXY(vec2 p) { return vec2(p.x / u_res.x * 2.0 - 1.0, 1.0 - p.y / u_res.y * 2.0); }`;
    let P1, P2;
    try {
      P1 = program(HEAD + `
        varying vec2 v_uv; varying vec3 v_n; varying vec3 v_w;
        void main() {
          vec2 p = (a_uv - 0.5) * u_size; vec2 pp = vec2(-u_dir.y, u_dir.x);
          float s = dot(p, u_dir), t = dot(p, pp); vec3 c = curveAt(s);
          vec2 q = rot((u_dir * c.x + pp * t) * u_zoom);
          vec3 w = vec3(u_center + q, u_z + c.y * u_zoom);
          float k = u_f / (u_f - w.z);
          gl_Position = vec4(clipXY(u_eye + (w.xy - u_eye) * k), -w.z / 4000.0, 1.0);
          v_uv = a_uv; v_n = vec3(rot(-sin(c.z) * u_dir), cos(c.z)); v_w = w;
        }`, `#ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform sampler2D u_front, u_back; uniform vec2 u_eye; uniform float u_f;
        varying vec2 v_uv; varying vec3 v_n; varying vec3 v_w;
        void main() {
          vec3 V = normalize(vec3(u_eye, u_f) - v_w), n = normalize(v_n), col;
          if (dot(n, V) >= 0.0) col = texture2D(u_front, v_uv).rgb; else { n = -n; col = texture2D(u_back, vec2(1.0 - v_uv.x, v_uv.y)).rgb; }
          vec3 L = normalize(vec3(-0.35, -0.55, 1.0));
          float shade = (0.5 + 0.5 * max(dot(n, L), 0.0)) / (0.5 + 0.5 * L.z);
          float bent = clamp(1.0 - n.z, 0.0, 1.0);
          float spec = pow(max(dot(n, normalize(L + V)), 0.0), 30.0) * 0.22 * bent;
          gl_FragColor = vec4(min(col * shade + spec, vec3(1.0)), 1.0);
        }`);
      P2 = program(HEAD + `
        varying float v_a;
        void main() {
          vec2 cuv = clamp(a_uv, 0.0, 1.0); vec2 p = (cuv - 0.5) * u_size; vec2 pp = vec2(-u_dir.y, u_dir.x);
          float s = dot(p, u_dir), t = dot(p, pp); vec3 c = curveAt(s);
          vec2 ext = (a_uv - cuv) * u_size;
          vec2 q = rot((u_dir * c.x + pp * t + ext) * u_zoom);
          float h = max(u_z + c.y * u_zoom, 0.0);
          vec2 e = min(cuv, 1.0 - cuv) * u_size; float dout = length(ext);
          float sd = dout > 0.0 ? dout : -min(e.x, e.y);
          float w = 6.0 + h * 0.22;
          v_a = (1.0 - smoothstep(-w, w, sd)) * 0.36 / (1.0 + h * 0.006);
          gl_Position = vec4(clipXY(u_center + q + vec2(0.24, 0.4) * h + vec2(0.0, 3.0)), 0.999, 1.0);
        }`, `precision mediump float; varying float v_a; void main() { gl_FragColor = vec4(0.11, 0.075, 0.02, 1.0) * v_a; }`);
    } catch (e) { console.warn('paper shader', e); return null; }
    const U = (p, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
    const names = ['u_res', 'u_center', 'u_size', 'u_rot', 'u_dir', 'u_eye', 'u_z', 'u_s0', 'u_s1', 'u_f', 'u_zoom', 'u_curve'];
    const u1 = U(P1, names.concat(['u_front', 'u_back'])), u2 = U(P2, names);
    function gridBuffers(us, vs) {
      const pos = [], idx = []; us.forEach((u) => vs.forEach(() => {}));
      for (let j = 0; j < vs.length; j++) for (let i = 0; i < us.length; i++) pos.push(us[i], vs[j]);
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < us.length - 1; i++) { const a = j * us.length + i, b = a + 1, c = a + us.length, d = c + 1; idx.push(a, c, b, b, c, d); }
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      return { vb, ib, n: idx.length };
    }
    const lin = (n) => Array.from({ length: n + 1 }, (_, k) => k / n);
    const paperGrid = gridBuffers(lin(72), lin(44));
    let shadowGrid = null;
    function edgeSteps(m) { const out = []; for (let k = 10; k >= 1; k--) out.push(-m * k / 10); [0, 0.006, 0.014, 0.026, 0.042, 0.065].forEach((v) => out.push(v)); for (let v = 0.1; v < 0.9001; v += 0.05) out.push(v); [0.935, 0.958, 0.974, 0.986, 0.994, 1].forEach((v) => out.push(v)); for (let k = 1; k <= 10; k++) out.push(1 + m * k / 10); return out; }
    function tex() { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([251, 249, 243])); return t; }
    const texPaper = tex(), faceTex = [tex(), tex()];
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    function upload(t, f) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (!f.tainted) { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f.cv); return; } catch (e) { f.tainted = true; } }
      if (!f.fallback) { f.fallback = makeFace('fallback', f.i); f.fallback.resize(f.cv.width, f.cv.height); f.fallback.paint(0, true); }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f.fallback.cv);
    }
    function bindGrid(g, p) { gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); const loc = gl.getAttribLocation(p, 'a_uv'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); }
    function common(u, geo) {
      gl.uniform2f(u.u_res, SW, SH); gl.uniform2f(u.u_center, CX + S.dx, CY + S.dy); gl.uniform2f(u.u_size, PW, PH);
      gl.uniform2f(u.u_rot, Math.cos(S.tilt), Math.sin(S.tilt)); gl.uniform2f(u.u_dir, geo.dir[0], geo.dir[1]); gl.uniform2f(u.u_eye, CX, CY);
      gl.uniform1f(u.u_z, S.dz); gl.uniform1f(u.u_s0, geo.s0); gl.uniform1f(u.u_s1, geo.s1); gl.uniform1f(u.u_f, 2300); gl.uniform1f(u.u_zoom, S.zoom);
      gl.uniform3fv(u.u_curve, curve);
    }
    return {
      texPaper, faceTex, upload,
      layout() { const mu = 90 / PW, mv = 90 / PH; shadowGrid = gridBuffers(edgeSteps(mu), edgeSteps(mv)); },
      draw(frontTex, backTex) {
        const geo = buildCurve();
        gl.viewport(0, 0, glCv.width, glCv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(P2); common(u2, geo); bindGrid(shadowGrid, P2);
        gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
        if (mm) { gl.blendEquation(mm.MAX_EXT); gl.blendFunc(gl.ONE, gl.ONE); } else { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
        gl.drawElements(gl.TRIANGLES, shadowGrid.n, gl.UNSIGNED_SHORT, 0);
        gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
        gl.useProgram(P1); common(u1, geo); bindGrid(paperGrid, P1);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, frontTex); gl.uniform1i(u1.u_front, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, backTex); gl.uniform1i(u1.u_back, 1);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        gl.drawElements(gl.TRIANGLES, paperGrid.n, gl.UNSIGNED_SHORT, 0);
      }
    };
  })();

  /* ---- state, flips and the loop ---- */
  let cur = -1, want = 0, landed = false, workVisible = false, frontFace = paperBack, incoming = null;
  let frontTex = Paper ? Paper.texPaper : null, incomingTex = null, fi = 0;
  const FLIP_D = reduced ? 0.75 : 1.4;
  function syncMedia() { faces.forEach((f) => f.setPlaying(workVisible && (f === frontFace || f === incoming))); }
  function setInfo(i) {
    $$('.wi', info).forEach((n, k) => {
      if (k === i) { n.classList.add('is-on'); gsap.fromTo(n.children, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: 'expo.out' }); }
      else n.classList.remove('is-on');
    });
  }
  function showDomFace(f) { if (domFace.firstChild !== f.cv) domFace.replaceChildren(f.cv); }
  function flipTo(c) {
    if (c === cur) return;
    const sign = c > cur ? 1 : -1;
    incoming = faces[c];
    if (Paper) { incomingTex = Paper.faceTex[fi]; fi ^= 1; incoming.paint(gsap.ticker.time, true); Paper.upload(incomingTex, incoming); }
    Object.assign(S, { flipping: true, t: 0, dir: [sign, 0], c: 0, cv: 0, ct: 0, anim: true });
    syncMedia(); Sound.paper();
    let infoSet = false;
    gsap.to(S, { t: 1, duration: FLIP_D, ease: 'none',
      onUpdate: () => { if (!infoSet && S.t > 0.42) { infoSet = true; setInfo(c); } if (S.t > 0.9 && !S.tapped) { S.tapped = true; Sound.tick(); } },
      onComplete: () => {
        frontFace = incoming; incoming = null; frontTex = incomingTex; incomingTex = null;
        Object.assign(S, { flipping: false, t: 0, anim: false, tapped: false }); cur = c; syncMedia();
        if (!Paper) showDomFace(frontFace);
        if (want !== cur) setTimeout(() => goTo(want), 80);
      } });
    if (!Paper) { gsap.fromTo(domFace, { opacity: 0.2 }, { opacity: 1, duration: 0.5 }); showDomFace(incoming); }
  }
  function goTo(c) { want = c; if (!landed || S.flipping || c === cur) return; flipTo(c); }
  function land() {
    if (landed || S.anim) return;
    layoutPaper(); S.anim = true;
    if (!Paper) { domFace.classList.add('is-on'); landed = true; S.anim = false; flipTo(want); return; }
    Paper.upload(Paper.texPaper, paperBack); frontTex = Paper.texPaper; frontFace = paperBack;
    Object.assign(S, { dz: 560, dx: -40, dy: -30, tilt: TILT - 0.18 });
    gsap.to(glCv, { opacity: 1, duration: 0.25 });
    gsap.timeline({ onComplete: () => { landed = true; S.anim = false; hit.style.pointerEvents = 'auto'; flipTo(want); } })
      .to(S, { dz: 0, dx: 0, dy: 0, tilt: TILT, duration: 0.8 * (reduced ? 0.5 : 1), ease: 'power3.in' })
      .add(() => Sound.thud())
      .to(S, { dz: 9, duration: 0.11, ease: 'power1.out' }).to(S, { dz: 0, duration: 0.15, ease: 'power1.in' })
      .to({}, { duration: 0.3 });
  }
  // hover: the corner nearest the cursor lifts a little
  if (fine && !reduced) {
    hit.addEventListener('pointermove', (e) => {
      if (!landed || S.flipping) return;
      const r = stage.getBoundingClientRect(), x = e.clientX - r.left - CX, y = e.clientY - r.top - CY;
      const lx = x * Math.cos(-TILT) - y * Math.sin(-TILT), ly = x * Math.sin(-TILT) + y * Math.cos(-TILT);
      const corner = [lx < 0 ? -1 : 1, ly < 0 ? -1 : 1];
      const d = Math.hypot(lx - corner[0] * PW / 2, ly - corner[1] * PH / 2) / (Math.min(PW, PH) * 0.62);
      const target = Math.pow(clamp(1 - d, 0, 1), 0.8) * 0.9;
      if ((corner[0] !== S.corner[0] || corner[1] !== S.corner[1]) && S.c > 0.04) { S.ct = 0; return; }
      S.corner = corner; S.ct = target;
    });
    hit.addEventListener('pointerleave', () => { S.ct = 0; });
  }
  hit.addEventListener('click', () => { if (landed && !S.flipping && cur >= 0) openCase(cur); });
  let rustled = false;
  gsap.ticker.add((time, dms) => {
    if (!Paper || !glCv.width || (!workVisible && !S.anim && S.c < 0.001)) return;
    const dt = Math.min(dms / 1000, 1 / 20);
    S.cv += ((S.ct - S.c) * 110 - S.cv * 15) * dt; S.c = clamp(S.c + S.cv * dt, 0, 1);
    if (S.c > 0.3 && !rustled) { rustled = true; Sound.rustle(); } else if (S.c < 0.08) rustled = false;
    if (frontFace !== paperBack && frontFace.paint(time)) Paper.upload(frontTex, frontFace);
    if (incoming && incoming.paint(time)) Paper.upload(incomingTex, incoming);
    const dom = frontFace.tainted && !S.flipping && S.c < 0.02 && landed;
    domFace.classList.toggle('is-on', dom); if (dom) showDomFace(frontFace);
    Paper.draw(frontTex, S.flipping ? incomingTex : Paper.texPaper);
  });
  let workST = null;
  function workTrigger() {
    workST && workST.kill();
    workST = ScrollTrigger.create({
      trigger: '#work', start: 'top top', end: () => '+=' + innerHeight * (N * 0.85), pin: workScene, invalidateOnRefresh: true, refreshPriority: 1,
      onUpdate: (s) => goTo(Math.min(N - 1, Math.floor(s.progress * N * 0.999))),
      onRefresh: () => {
        const top = $('#work').getBoundingClientRect().top + scrollY, g = ((-top % P) + P) % P;
        workScene.style.setProperty('--bgy', g + 'px');
      }
    });
  }
  ScrollTrigger.create({ trigger: '#work', start: 'top 62%', end: 'bottom top', onEnter: land, onEnterBack: land, onToggle: (s) => { workVisible = s.isActive; syncMedia(); } });
  function relayoutPrints() { layoutPaper(); }
  // a project with a url opens its case study (a page in the same folder); the rest say it's on the way
  function openCase(i) {
    const url = PROJECTS[i] && PROJECTS[i].url;
    Sound.click();
    if (url && PROJECTS[i].ext) { const a = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' }); document.body.appendChild(a); a.click(); a.remove(); return; }
    if (url) { document.documentElement.classList.add('is-leaving'); setTimeout(() => { location.href = url; }, 160); }
    else toast(`Case study ${i + 1} is on its way.`);
  }
  info.addEventListener('click', (e) => {
    const a = e.target.closest('[data-case]'); if (!a) return;
    if (a.getAttribute('href') !== '#' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return; // let new-tab clicks through
    if (PROJECTS[+a.dataset.case] && PROJECTS[+a.dataset.case].ext) { Sound.click(); return; } // an outside link opens itself in a new tab
    e.preventDefault(); openCase(+a.dataset.case);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) document.documentElement.classList.remove('is-leaving'); });
  if (document.fonts) document.fonts.ready.then(() => { paperBack.dirty = true; paperBack.paint(0, true); if (Paper && frontFace === paperBack) Paper.upload(Paper.texPaper, paperBack); });
  layoutPaper();
  if (!Paper) faces.length && showDomFace(paperBack);

  /* ---------------- EXPERIENCE ---------------- */
  // key: a keychain asset; tag: a kraft name tag until the company's logo keychain is made
  const XP = [
    { key: 'slikk', co: 'Slikk', role: 'Product Designer', when: 'Jun 2025 — Now', note: 'Gave the app a new look end to end, built the first version of its design language system, and own design and motion for every major sale.' },
    { key: 'swish', co: 'Swish Club', role: 'UX Designer', when: 'Oct 2024 — Jun 2025', note: 'Led the DaaS app redesign from a heuristic review. The business hit its targets within 3 months of launch, and support tickets fell by about 90%.' },
    { key: 'bright', co: 'BrightChamps', role: 'Product Designer', when: 'Feb — May 2024', note: 'Designed for a product used by 2 lakh+ people around the world, and helped build its design system.' },
    { tag: 'dd', co: 'Digital Dose', role: 'UX/UI Designer', when: 'Dec 2023 — Feb 2024', note: 'Led a team of 6 designers to design the agency’s client portal app from the ground up.' },
    { tag: 'ss', co: 'SmartServ', role: 'Graphic Designer', when: 'May 2022 — Jan 2023', note: 'Designed for US clients and built components for the SaaS product, working closely with the CEO on a new launch.' }
  ];
  const xpList = $('#xp-list');
  xpList.innerHTML = XP.map((x) => `
    <li class="xp-row">
      <div class="xp-peg"><div class="hangers"></div></div>
      <div><div class="xp-co">${x.co}</div><div class="xp-role">${x.role}</div><div class="xp-when mono">${x.when}</div></div>
      <p class="xp-note">${x.note}</p>
    </li>`).join('');
  const xpHangers = [];
  function buildXP() {
    xpHangers.forEach((h) => { h.el.remove(); hangers.splice(hangers.indexOf(h), 1); }); xpHangers.length = 0;
    $$('.xp-row', xpList).forEach((row, i) => {
      const x = XP[i], host = $('.hangers', row);
      let h;
      if (x.tag) {
        h = new Hanger(host, null, { asset: { w: 100, h: 150, rx: 0.5, pin: 0.004 }, width: small() ? 70 : 112, lenK: 0.5,
          html: `<div class="tag xp-tag"><i class="tag-string"></i><div class="tag-card"><b>${x.co}</b></div></div>`, alt: x.co });
      } else {
        const wide = x.key !== 'slikk', w = small() ? (wide ? 96 : 72) : (wide ? 214 : 128);
        h = new Hanger(host, x.key, { width: w, alt: x.co + ' keychain' });
      }
      const [hx, hy] = holeIn(host, host.clientWidth / 2, small() ? 40 : 34); h.px = h.lpx = hx; h.py = h.lpy = hy;
      h.el.style.visibility = row._seen ? 'visible' : 'hidden';
      xpHangers.push(h);
      whenSeen(row, () => { if (row._seen) return; row._seen = true; h.drop(0); });
    });
  }
  gsap.utils.toArray('.xp-row').forEach((row) => gsap.from(row.children, { opacity: 0, y: 40, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 80%' } }));
  ['.xp-head', '.mo-head', '.ct-head'].forEach((s) => gsap.from(`${s} > *`, { opacity: 0, y: 40, duration: 1.1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 80%' } }));
  gsap.from('.work-head > *', { opacity: 0, y: 40, duration: 1.1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '#work', start: 'top 60%' } });

  /* ---------------- MOMENTS: polaroids on bulldog clips ---------------- */
  // pos keeps faces inside the square polaroid crop; w/h let the lightbox show the whole photo
  const ph = (k) => (window.__ASSETS && window.__ASSETS[k]) || '';
  const PHOTOS = [
    { src: ph('m1'), pos: '66% 50%', w: 3, h: 2, cap: '', tint: ['#dfe6fb', '#b9c8f3'] },
    { src: ph('m2'), pos: '50% 42%', w: 2, h: 3, cap: '', tint: ['#fdeec6', '#f6d27c'] },
    { src: ph('m3'), pos: '50% 32%', w: 2, h: 3, cap: '', tint: ['#fbe0cc', '#f2ad80'] },
    { src: ph('m4'), pos: '50% 55%', w: 2, h: 3, cap: '', tint: ['#e8e2d4', '#cfc2a6'] },
    { src: ph('m5'), pos: '50% 64%', w: 3, h: 4, cap: '', tint: ['#d9e4ff', '#8fa7ef'] },
    { src: ph('m6'), pos: '45% 55%', w: 3, h: 2, cap: '', tint: ['#fff1cf', '#ffc94d'] }
  ];
  const CLIP_SVG = '<svg viewBox="0 0 46 40" aria-hidden="true"><path d="M15.5 17V9.5a7.5 7 0 0 1 15 0V17" fill="none" stroke="#7d838e" stroke-width="2.6" stroke-linecap="round"/><path d="M15.5 17V9.5a7.5 7 0 0 1 15 0V17" fill="none" stroke="#e6e9ee" stroke-width="1" stroke-linecap="round" transform="translate(-.6 -.4)"/><path d="M5 15.5h36l-3.2 21.5H8.2z" fill="#26292f"/><path d="M5 15.5h36l-.5 3.4H5.5z" fill="#4a4f59"/><path d="M9 21h28" stroke="rgba(255,255,255,.12)" stroke-width="1.2"/></svg>';
  const hMoments = $('#h-moments'), moItems = []; let moShown = false;
  const polHTML = (p, i) => `<div class="pol"><span class="clip">${CLIP_SVG}</span><div class="pol-card"><div class="pol-photo${p.src ? '' : ' is-ph'}">${p.src ? `<img src="${p.src}" alt="" draggable="false" decoding="async" style="object-position:${p.pos || '50% 50%'}">` : `Photo ${String(i + 1).padStart(2, '0')}`}</div><span class="pol-cap">${p.cap}</span></div></div>`;
  // reveal things when they come on screen; IntersectionObserver does not depend on pinned-section maths
  function whenSeen(el, fn, margin = '0px 0px -18% 0px') {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  }
  function buildMoments() {
    moItems.forEach((h) => { h.el.remove(); hangers.splice(hangers.indexOf(h), 1); }); moItems.length = 0;
    const W = hMoments.clientWidth, sm = small();
    const w = sm ? Math.min(158, W * 0.43) : clamp(W * 0.17, 200, 250);
    const spots = sm
      ? [[0.27, 20], [0.73, 64], [0.27, 300], [0.73, 344], [0.27, 580], [0.73, 624]]
      : [[0.17, 24], [0.5, 84], [0.83, 34], [0.3, 500], [0.62, 540], [0.88, 470]];
    PHOTOS.forEach((p, i) => {
      const h = new Hanger(hMoments, null, { asset: { w: 100, h: 138, rx: 0.5 }, width: w, html: polHTML(p, i), pin: 0.004, lenK: 0.55, damp: 0.982, cursor: 'Look', label: `Open photo ${i + 1}`, onClick: () => openPhoto(i) });
      h.hb.classList.add('is-pol');
      const [hx, hy] = holeIn(hMoments, spots[i][0] * W, spots[i][1]); h.px = h.lpx = hx; h.py = h.lpy = hy;
      h.th = (i % 2 ? 1 : -1) * (0.04 + Math.random() * 0.05);
      h.el.style.visibility = moShown ? 'visible' : 'hidden';
      moItems.push(h);
    });
  }
  const lb = $('#lightbox'), lbPhoto = $('#lb-photo'), lbCap = $('#lb-cap');
  function openPhoto(i) {
    const p = PHOTOS[i];
    lbPhoto.style.backgroundImage = p.src ? 'none' : `linear-gradient(140deg, ${p.tint[0]}, ${p.tint[1]})`;
    lbPhoto.innerHTML = p.src ? `<img src="${p.src}" alt="Photo ${i + 1} of 6" draggable="false">` : `Photo ${String(i + 1).padStart(2, '0')} · your photo goes here`;
    lbCap.textContent = p.cap;
    // the lightbox shows the whole photo, sized to fit the screen
    const r = p.src && p.w ? p.w / p.h : 1, fig = lbPhoto.parentNode;
    lbPhoto.style.aspectRatio = p.src && p.w ? `${p.w} / ${p.h}` : '';
    fig.style.width = Math.round(Math.min(innerWidth * 0.86, r >= 1 ? 820 : 560, (innerHeight * 0.8 - 70) * r + 36)) + 'px';
    lb.classList.add('is-on'); lb.setAttribute('aria-hidden', 'false');
    lenis.stop(); Sound.paper();
    setTimeout(() => $('#lb-x').focus({ preventScroll: true }), 50);
  }
  function closePhoto() {
    if (!lb.classList.contains('is-on')) return;
    lb.classList.remove('is-on'); lb.setAttribute('aria-hidden', 'true'); lenis.start(); Sound.click();
  }
  lb.addEventListener('click', (e) => { if (!e.target.closest('figure')) closePhoto(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closePhoto(); });
  whenSeen($('.mo-board'), () => { if (moShown) return; moShown = true; moItems.forEach((h, i) => h.drop(i * 0.09)); }, '0px 0px -25% 0px');

  /* ---------------- CONTACT: the macro pad ---------------- */
  const EMAIL = 'ux.darshan@gmail.com';
  const LINKS = { linkedin: 'https://www.linkedin.com/in/darshan-h-s/', behance: 'https://www.behance.net/darshanhs', medium: 'https://medium.com/@itsmedarshan2002', cv: 'Darshan-HS-Resume.pdf' }; // the PDF sits next to index.html
  const RESUME_SOON = 'Résumé coming soon. Until then, LinkedIn has the full story.';
  const go = (url) => { const a = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener' }); document.body.appendChild(a); a.click(); a.remove(); };
  const ACT = {
    email: () => { try { navigator.clipboard && navigator.clipboard.writeText(EMAIL); } catch (e) { /* ignore */ } toast('Email copied. Opening your mail app…'); setTimeout(() => { location.href = 'mailto:' + EMAIL; }, 250); },
    linkedin: () => go(LINKS.linkedin),
    behance: () => go(LINKS.behance),
    medium: () => go(LINKS.medium),
    cv: () => go(LINKS.cv)
  };
  const keys = $$('#pad .key');
  keys.forEach((k) => {
    $('.key-house', k).src = CDN + KEYCAPS.house + '.webp';
    $('.key-cap img', k).src = CDN + KEYCAPS[[...k.classList].find((c) => KEYCAPS[c])] + '.webp';
    $$('img', k).forEach((im) => { im.onerror = () => k.classList.add('no-img'); });
  });
  const press = (k) => { if (k.classList.contains('is-down')) return; k.classList.add('is-down'); Sound.keyDown(); };
  const lift = (k) => { if (!k.classList.contains('is-down')) return; k.classList.remove('is-down'); Sound.keyUp(); };
  keys.forEach((k) => {
    k.addEventListener('pointerdown', () => press(k));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => k.addEventListener(ev, () => lift(k)));
    k.addEventListener('click', (e) => {
      if (e.detail === 0) { press(k); setTimeout(() => lift(k), 120); } // keyboard Enter
      if (k.dataset.act === 'email') { try { navigator.clipboard && navigator.clipboard.writeText(EMAIL); } catch (err) { /* ignore */ } toast('Email copied. Opening your mail app…'); }
    });
  });
  let contactInView = false;
  ScrollTrigger.create({ trigger: '#contact', start: 'top 60%', end: 'bottom top', onToggle: (s) => { contactInView = s.isActive; } });
  addEventListener('keydown', (e) => {
    if (!contactInView || e.repeat || e.metaKey || e.ctrlKey || e.altKey || lb.classList.contains('is-on')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
    const k = keys.find((n) => n.dataset.k === e.key.toLowerCase()); if (!k) return;
    e.preventDefault(); press(k); k._kb = true;
  });
  addEventListener('keyup', (e) => {
    const k = keys.find((n) => n.dataset.k === e.key.toLowerCase()); if (!k || !k._kb) return;
    k._kb = false; lift(k); k.click();
  });
  gsap.from('.keys .key', { y: -40, rotate: () => gsap.utils.random(-8, 8), opacity: 0, duration: 0.9, stagger: 0.08, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.keys-wrap', start: 'top 85%' }, onComplete: () => Sound.tick() });

  /* ---------------- board paint ---------------- */
  function paint(c) {
    root.dataset.board = c;
    $$('[data-paint]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.paint === c)));
    try { localStorage.setItem('dn-board', c); } catch (e) { /* ignore */ }
  }
  $$('[data-paint]').forEach((b) => b.addEventListener('click', () => { paint(b.dataset.paint); Sound.click(); }));
  try { const s = localStorage.getItem('dn-board'); if (s) paint(s); } catch (e) { /* ignore */ }

  /* ---------------- nav, sound, toast ---------------- */
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('is-on'), 2400); }
  $$('[data-jump]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); const id = a.getAttribute('href');
    if (id === '#work' && workST) lenis.scrollTo(workST.start + 2, { duration: 1.6 });
    else lenis.scrollTo(id === '#about' ? 0 : id, { duration: 1.6 });
  }));
  $$('[data-email]').forEach((a) => a.addEventListener('click', () => { try { navigator.clipboard && navigator.clipboard.writeText(a.dataset.email); } catch (e) { /* ignore */ } }));
  $('#snd').addEventListener('click', () => {
    const on = Sound.toggle(), b = $('#snd');
    b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
    if (on) Sound.jingle(1);
  });
  { const b = $('#snd'), on = Sound.on; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on'); }
  // the dock follows you down the page
  const dockLinks = $$('#dock [data-nav]');
  const setNav = (k) => dockLinks.forEach((a) => { const on = a.dataset.nav === k; a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  setNav('about');
  const sbar = $('.sbar'), sthumb = $('.sbar i');
  const sizeBar = () => { const track = sbar.clientHeight, doc = document.documentElement.scrollHeight, th = Math.max(36, track * innerHeight / doc); sthumb.style.height = th + 'px'; sbar._th = th; };
  lenis.on('scroll', ({ scroll, limit }) => { if (!sbar._th) sizeBar(); sthumb.style.transform = `translateY(${(sbar.clientHeight - sbar._th) * (limit ? scroll / limit : 0)}px)`; sbar.classList.add('is-on'); clearTimeout(sbar._t); sbar._t = setTimeout(() => sbar.classList.remove('is-on'), 1200); });
  addEventListener('resize', () => { sbar._th = 0; });
  lenis.on('scroll', ({ scroll }) => body.classList.toggle('is-scrolled', scroll > innerHeight * 0.55));
  $('#brand-img').src = (window.__ASSETS && window.__ASSETS.logo) || src('mono');

  /* ---------------- boot ---------------- */
  aboutLayout(true);
  workTrigger();
  buildXP();
  buildMoments();
  $$('[data-sec]').forEach((sec) => ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (st) => { if (st.isActive) setNav(sec.dataset.sec); } }));
  ScrollTrigger.sort(); // measure the pinned work section first, so everything below it accounts for its scroll length

  const heroKeys = ['slikk', 'swish', 'bright', 'years', 'bear', 'chatbox', 'fox', 'taste', 'mono'];
  const preload = Promise.all(heroKeys.map((k) => new Promise((res) => { const im = new Image(); im.onload = im.onerror = res; im.src = src(k); })));
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const ld = { n: 0 };
  const counter = gsap.to(ld, { n: 92, duration: 1.6, ease: 'power2.out', onUpdate: () => { $('#ld-n').textContent = Math.round(ld.n); } });
  Promise.race([Promise.all([preload, fontsReady]), new Promise((r) => setTimeout(r, 6000))]).then(() => {
    counter.kill();
    gsap.to(ld, {
      n: 100, duration: 0.35, onUpdate: () => { $('#ld-n').textContent = Math.round(ld.n); },
      onComplete: () => {
        $('#loader').classList.add('is-done');
        body.classList.add('is-in');
        window.scrollTo(0, 0);
        lenis.start();
        ScrollTrigger.refresh();
        heroIn();
        aboutItems.forEach((h, i) => h.drop(0.25 + i * 0.07));
      }
    });
  });

  let rT = 0, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      const rebuild = Math.abs(innerWidth - lastW) > 60 || (lastW > 900) !== (innerWidth > 900);
      ScrollTrigger.refresh();
      relayoutPrints();
      if (rebuild) { aboutLayout(true); aboutItems.forEach((h) => { h.el.style.visibility = 'visible'; }); buildXP(); buildMoments(); moItems.forEach((h) => { h.el.style.visibility = 'visible'; }); lastW = innerWidth; }
      else aboutLayout(false);
    }, 200);
  });
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.__peg = { lenis, hangers, paint, goTo, Sound, openPhoto, closePhoto, Canopy, paperState: S, paperDraw: () => Paper && Paper.draw(frontTex, S.flipping ? incomingTex : Paper.texPaper) };
})();
