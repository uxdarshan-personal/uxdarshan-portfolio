/* Portfolio cursor, shared by every page.
   A small glossy pin head that lifts off the page as it moves and presses in on click.
   Over a link or button a halo snaps round it, and for links with an action a label slides out
   beside it ("Open ↗", "Email", "Drag"). Fine pointers only; touch screens keep their own behaviour.
   Use: Cursor.init({ drag, grow, labels: [[selector, label, icon]] }), Cursor.hold(label), Cursor.release(). */
(function () {
  if (window.Cursor) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON = {
    go: '<svg viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5h11M8 1l4 4-4 4"/></svg>',
    ext: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 9.5l7-7M4 2.5h5.5V8"/></svg>',
    drag: '<svg viewBox="0 0 18 10" aria-hidden="true"><path d="M5 1.5L1.5 5 5 8.5M13 1.5L16.5 5 13 8.5M2 5h14"/></svg>',
    up: '<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M5 13V2M1 5.5L5 1.5l4 4"/></svg>',
    down: '<svg viewBox="0 0 10 14" aria-hidden="true"><path d="M5 1v11M1 8.5l4 4 4-4"/></svg>',
    play: '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M1.5 1.5v9l7-4.5z" fill="currentColor" stroke="none"/></svg>',
    none: ''
  };
  const CSS = `
html.cu-on, html.cu-on * { cursor: none !important; }
html.cu-on input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),
html.cu-on textarea, html.cu-on [contenteditable=""], html.cu-on [contenteditable="true"] { cursor: text !important; }
.cu { position: fixed; left: 0; top: 0; z-index: 2147483000; pointer-events: none; opacity: 0; transition: opacity .25s; }
.cu.is-on { opacity: 1; }
.cu.is-native, .cu.is-hide { opacity: 0; }
.cu > * { position: absolute; left: 0; top: 0; will-change: transform; }
.cu-sh { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: rgba(18, 14, 6, .42); filter: blur(2.2px); }
.cu-head { width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%;
  background: radial-gradient(circle at 34% 30%, #fff 0 9%, #a9bcff 20%, #4b72f2 46%, #1f45d6 72%, #12298f 100%);
  box-shadow: 0 0 0 1.25px rgba(255, 255, 255, .92), inset 0 -1px 1.5px rgba(0, 0, 30, .35); }
.cu-halo { width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; border: 1.5px solid #2f55e0;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, .55), inset 0 0 0 1px rgba(255, 255, 255, .55); }
.cu-chip { display: flex; align-items: center; gap: 7px; height: 30px; padding: 0 12px 0 13px; border-radius: 99px;
  background: #12141c; color: #fff; font: 500 13px/1 Outfit, "Outfit", system-ui, -apple-system, sans-serif; letter-spacing: -.005em; white-space: nowrap;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, .16), 0 8px 18px -6px rgba(0, 0, 0, .35); transform-origin: 0 0; }
.cu-chip svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; flex: none; }
.cu-chip svg:empty, .cu-chip i:empty { display: none; }
.cu-chip i { display: contents; }
`;
  const S = {
    on: false, x: -200, y: -200, lx: -200, ly: -200, vx: 0, vy: 0, sp: 0,
    lift: 0, press: 0, grow: 0, chip: 0, cx: -200, cy: -200, hx: -200, hy: -200, ang: 0, rip: 1, down: false,
    state: null, held: null, seen: false, pend: false
  };
  let o = { drag: '', grow: '', labels: [] }, root, head, sh, halo, chip, txt, ico;

  const isExt = (a) => {
    if (!a || !a.getAttribute) return false;
    if (a.target === '_blank') return true;
    const h = a.getAttribute('href') || '';
    if (/^https?:/i.test(h)) { try { return new URL(h, location.href).host !== location.host; } catch (e) { return true; } }
    return false;
  };
  function linkState(a) {
    const h = a.getAttribute('href') || '';
    if (/^mailto:/i.test(h)) return { label: 'Email', icon: 'none' };
    if (/^tel:/i.test(h)) return { label: 'Call', icon: 'none' };
    if (/\.pdf($|[?#])/i.test(h)) return { label: 'PDF', icon: 'ext' };
    if (isExt(a)) return { label: 'Open', icon: 'ext' };
    if (h.charAt(0) === '#') return { grow: true }; // in-page jumps: the link text already says where
    if (/(^|\/)(index\.html)?$/i.test(h.split(/[?#]/)[0]) || h === './') return { label: 'Home', icon: 'go' };
    return { label: 'Open', icon: 'go' };
  }
  function stateFor(t) {
    if (!t || !t.closest) return null;
    if (t.closest('[data-cursor-hide]')) return { hide: true };
    if (t.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,[contenteditable=""],[contenteditable="true"]')) return { native: true };
    const d = t.closest('[data-cursor]');
    if (d) {
      const label = d.dataset.cursor;
      if (!label) return { grow: true };
      const a = d.closest('a[href]') || (d.matches('a[href]') ? d : null);
      const icon = d.dataset.cursorIcon || (/^(drag|hold)$/i.test(label) ? 'drag' : (a && isExt(a)) ? 'ext' : /^(email|look|top)$/i.test(label) ? (label.toLowerCase() === 'top' ? 'up' : 'none') : 'go');
      return { label, icon };
    }
    for (const [sel, label, icon] of o.labels) { if (sel && t.closest(sel)) return { label, icon: icon || 'go' }; }
    if (o.drag && t.closest(o.drag)) return { label: 'Drag', icon: 'drag' };
    const a = t.closest('a[href]'); if (a) return linkState(a);
    if (t.closest('button,[role=button],[role=tab],[role=slider],[role=switch],summary,label[for],select,input[type=range],input[type=checkbox],input[type=radio],input[type=button],input[type=submit]' + (o.grow ? ',' + o.grow : ''))) return { grow: true };
    return null;
  }
  function apply(s) {
    S.state = s;
    const st = S.held || s || {};
    root.classList.toggle('is-native', !!st.native);
    root.classList.toggle('is-hide', !!st.hide);
    if (st.label) { txt.textContent = st.label; ico.innerHTML = ICON[st.icon] != null ? ICON[st.icon] : ICON.go; }
  }
  function recheck() {
    S.pend = false;
    if (!S.seen) return;
    apply(stateFor(document.elementFromPoint(S.x, S.y)));
  }
  const lerp = (a, b, k) => a + (b - a) * k;
  function frame(t) {
    requestAnimationFrame(frame);
    if (!S.on) return;
    const st = S.held || S.state || {};
    const k = RM ? 1 : 0.32;
    // speed in px/s from the smoothed pointer velocity
    S.vx *= 0.86; S.vy *= 0.86;
    S.sp = lerp(S.sp, Math.hypot(S.vx, S.vy), 0.25);
    const wantLift = RM ? 0 : Math.min(1, S.sp / 1600);
    S.lift = lerp(S.lift, wantLift, 0.18);
    S.press = lerp(S.press, S.down ? 1 : 0, 0.35);
    S.grow = lerp(S.grow, (st.grow || st.label) ? 1 : 0, 0.22);
    S.chip = lerp(S.chip, st.label ? 1 : 0, 0.26);
    // the halo and label trail the pointer a touch, the head never does
    S.hx = lerp(S.hx, S.x, RM ? 1 : 0.42); S.hy = lerp(S.hy, S.y, RM ? 1 : 0.42);
    S.cx = lerp(S.cx, S.x + 18, k); S.cy = lerp(S.cy, S.y + 16, k);
    if (S.sp > 40) S.ang = Math.atan2(S.vy, S.vx);
    const stretch = RM ? 1 : 1 + Math.min(0.22, S.sp / 6000);
    const hs = (1 + S.lift * 0.14 + S.grow * 0.12) * (1 - S.press * 0.22);
    head.style.transform = `translate3d(${S.x}px, ${S.y}px, 0) rotate(${S.ang}rad) scale(${(hs * stretch).toFixed(3)}, ${(hs / Math.sqrt(stretch)).toFixed(3)})`;
    const off = (1.5 + S.lift * 7) * (1 - S.press * 0.85);
    sh.style.transform = `translate3d(${S.x + off * 0.55}px, ${S.y + off}px, 0) scale(${(1 + S.lift * 0.45 - S.press * 0.1).toFixed(3)})`;
    sh.style.opacity = (0.75 - S.lift * 0.3).toFixed(3);
    // a click sends a small ripple out from the pin
    if (S.rip < 1) S.rip = Math.min(1, S.rip + (RM ? 1 : 0.055));
    const ripA = S.rip < 1 ? (1 - S.rip) * 0.85 : 0, ripS = 0.3 + S.rip * 0.95;
    const hl = Math.max(S.grow * (1 - S.press * 0.16), ripA > 0.01 ? ripS : 0);
    halo.style.transform = `translate3d(${S.hx}px, ${S.hy}px, 0) scale(${hl.toFixed(3)})`;
    halo.style.opacity = Math.max(S.grow, ripA).toFixed(3);
    chip.style.transform = `translate3d(${S.cx}px, ${S.cy}px, 0) scale(${(0.6 + S.chip * 0.4).toFixed(3)})`;
    chip.style.opacity = S.chip.toFixed(3);
  }
  function init(opts = {}) {
    if (S.inited || !fine) return api;
    S.inited = true;
    o = Object.assign(o, opts);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.className = 'cu'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="cu-sh"></div><div class="cu-halo"></div><div class="cu-head"></div><div class="cu-chip"><span></span><i></i></div>';
    (document.body || document.documentElement).appendChild(root);
    [sh, halo, head, chip] = root.children; txt = chip.firstChild; ico = chip.lastChild;
    let lt = performance.now();
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') { root.classList.remove('is-on'); return; }
      const n = performance.now(), dt = Math.max(8, n - lt); lt = n;
      if (!S.seen) { S.seen = true; S.hx = S.cx = e.clientX; S.hy = S.cy = e.clientY; document.documentElement.classList.add('cu-on'); }
      S.vx = lerp(S.vx, (e.clientX - S.x) / dt * 1000, 0.5); S.vy = lerp(S.vy, (e.clientY - S.y) / dt * 1000, 0.5);
      S.x = e.clientX; S.y = e.clientY; S.on = true; root.classList.add('is-on');
    }, { passive: true });
    document.addEventListener('pointerover', (e) => { if (!e.pointerType || e.pointerType === 'mouse') apply(stateFor(e.target)); }, { passive: true });
    document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) root.classList.remove('is-on'); });
    addEventListener('blur', () => root.classList.remove('is-on'));
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; S.down = true; if (!(S.held || S.state || {}).label) S.rip = 0; }, { passive: true, capture: true });
    addEventListener('pointerup', () => { S.down = false; }, { passive: true, capture: true });
    // when the page moves under a still pointer, what's beneath it changes
    addEventListener('scroll', () => { if (!S.pend) { S.pend = true; requestAnimationFrame(recheck); } }, { passive: true, capture: true });
    requestAnimationFrame(frame);
    return api;
  }
  const api = {
    init,
    hold(label = 'Hold', icon = 'drag') { if (!root) return; S.held = { label, icon }; apply(S.state); },
    release() { if (!root) return; S.held = null; recheck(); },
    refresh() { if (root) recheck(); },
    get active() { return !!root; }
  };
  window.Cursor = api;
  // pages that only include this file get it with defaults; a page can call init itself with options first
  const auto = () => setTimeout(() => { if (!S.inited && !window.__cursorManual) init(window.__cursorOpts || {}); }, 0);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
