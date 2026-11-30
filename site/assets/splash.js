/* =====================================================================
   Archy TOS — loading screen
   1. the roof mark draws itself, the name is revealed
   2. the blue bar hangs as a sagging string and swings
   3. two little cursors fly in, grab both ends and pull: the string goes
      taut, its middle pinches thinner under tension, then it snaps into
      the solid bar of the logo
   4. "made by a student" types out underneath, then the screen fades
   Shown once per browser session (add ?splash to the URL to replay).
   Click, tap or any key skips it.
   ===================================================================== */
(function () {
  'use strict';
  const MARK = 'M0 200 L130 0 L196 0 L326 200 L262 200 L168 52 L158 52 L64 200 Z';
  const BAR = { x1: 108, x2: 220, y: 182, t: 28 };
  const CURSOR = 'M6 3 L6 44 L16 35 L23 51 L31 47.5 L24 32 L38 32 Z';
  window.ArchyLogo = { MARK, BAR };

  let show = true, holdT = null;
  try {
    const qh = new URLSearchParams(location.search).get('splashT'); if (qh !== null) holdT = +qh;  // test only: freeze at this time (ms)
    const q = new URLSearchParams(location.search);
    if (!q.has('splash') && holdT === null && sessionStorage.getItem('archy-splash')) show = false;
    sessionStorage.setItem('archy-splash', '1');
  } catch (e) { /* storage blocked: show it */ }
  if (!show) return;

  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = `
  #archy-splash { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; background: var(--bg, #070b14); color: var(--ink, #e9eefb); transition: opacity .45s ease, visibility .45s; cursor: pointer; --archy-blue: #36c2f0; }
  :root[data-theme="light"] #archy-splash { --archy-blue: #1597cf; }
  @media (prefers-color-scheme: light) { :root:not([data-theme]) #archy-splash { --archy-blue: #1597cf; } }
  #archy-splash.out { opacity: 0; visibility: hidden; }
  #archy-splash .as-box { width: min(880px, 90vw); display: grid; justify-items: center; gap: 18px; }
  #archy-splash svg { width: 100%; height: auto; overflow: visible; display: block; }
  #archy-splash .as-mark { fill: currentColor; }
  #archy-splash .as-edge { fill: none; stroke: currentColor; stroke-width: 3; stroke-linejoin: round; }
  #archy-splash .as-name { font: 700 196px 'Sora', 'Segoe UI', system-ui, sans-serif; letter-spacing: -6px; fill: currentColor; }
  #archy-splash .as-string { fill: var(--archy-blue); }
  #archy-splash .as-glow { fill: var(--archy-blue); filter: blur(14px); opacity: 0; }
  #archy-splash .as-cur path { fill: var(--archy-blue); stroke: var(--bg, #070b14); stroke-width: 3; stroke-linejoin: round; }
  #archy-splash .as-cur circle.e { fill: var(--bg, #070b14); }
  #archy-splash .as-by { margin: 0; min-height: 1.4em; font: 500 13px/1.4 'JetBrains Mono', ui-monospace, Menlo, monospace; letter-spacing: .08em; color: var(--muted, #95a3bf); text-transform: lowercase; }
  #archy-splash .as-caret { display: inline-block; width: 7px; height: 1.05em; margin-left: 2px; vertical-align: -2px; background: var(--archy-blue); animation: asBlink .8s steps(1) infinite; }
  #archy-splash .as-skip { position: absolute; bottom: max(18px, env(safe-area-inset-bottom, 0px)); font: 500 11px 'JetBrains Mono', monospace; color: var(--muted, #95a3bf); opacity: .55; letter-spacing: .06em; }
  @keyframes asBlink { 50% { opacity: 0; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div');
  root.id = 'archy-splash'; root.setAttribute('role', 'status'); root.setAttribute('aria-label', 'Archy TOS is loading');
  root.innerHTML = `<div class="as-box">
    <svg viewBox="-40 -60 1640 330" aria-hidden="true">
      <defs><clipPath id="asReveal"><rect class="as-rev" x="380" y="-60" width="0" height="330"/></clipPath></defs>
      <path class="as-edge" d="${MARK}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>
      <path class="as-mark" d="${MARK}" fill-opacity="0"/>
      <ellipse class="as-glow" cx="164" cy="182" rx="70" ry="18"/>
      <path class="as-string" d=""/>
      <g clip-path="url(#asReveal)"><text class="as-name" x="392" y="200">Archy TOS</text></g>
      <g class="as-cur as-l" opacity="0"><g transform="scale(-1 1) scale(1.7) translate(-6 -3)"><path d="${CURSOR}"/><circle class="e" cx="13" cy="22" r="2.6"/><circle class="e" cx="20" cy="25" r="2.6"/></g></g>
      <g class="as-cur as-r" opacity="0"><g transform="scale(1.7) translate(-6 -3)"><path d="${CURSOR}"/><circle class="e" cx="13" cy="22" r="2.6"/><circle class="e" cx="20" cy="25" r="2.6"/></g></g>
    </svg>
    <p class="as-by"><span class="as-type"></span><i class="as-caret"></i></p>
  </div><span class="as-skip">tap to skip</span>`;
  const mount = () => document.body.appendChild(root);
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  const $ = (s) => root.querySelector(s);
  const edge = $('.as-edge'), mark = $('.as-mark'), str = $('.as-string'), glow = $('.as-glow'), rev = $('.as-rev');
  const curL = $('.as-l'), curR = $('.as-r'), typeEl = $('.as-type');
  const svgEl = root.querySelector('svg');
  // fit the name to the mark once the font is ready
  const fit = () => { try { const tb = $('.as-name').getBBox(); const w = Math.max(1640, tb.x + tb.width + 50); svgEl.setAttribute('viewBox', `-40 -60 ${w} 330`); rev.setAttribute('height', 330); fullRev = tb.x + tb.width - 380 + 20; } catch (e) { /* not rendered yet */ } };
  let fullRev = 1200;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); setTimeout(fit, 60);

  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const back = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  // filled string: end thickness te, mid thickness tm, sag s (all in mark units)
  const shape = (xL, xR, y, s, te, tm) => {
    const xc = (xL + xR) / 2, top = y - te / 2, bot = y + te / 2;
    const ct = 2 * (y + s - tm / 2) - top, cb = 2 * (y + s + tm / 2) - bot;
    return `M${xL} ${top} Q${xc} ${ct} ${xR} ${top} L${xR} ${bot} Q${xc} ${cb} ${xL} ${bot} Z`;
  };
  const putCursor = (g, x, y, op, tilt) => { g.setAttribute('transform', `translate(${x} ${y}) rotate(${tilt || 0})`); g.setAttribute('opacity', op); };
  const TEXT = 'made by a student';
  const T = reduced ? { end: 900 } : { end: 4300 };
  let t0 = null, done = false;

  function frame(now) {
    if (done) return;
    if (t0 === null) t0 = now;
    const t = holdT !== null ? holdT : reduced ? 99999 : now - t0;
    // 1. mark and name
    edge.setAttribute('stroke-dashoffset', 1 - ease(seg(t, 0, 700)));
    edge.setAttribute('opacity', 1 - seg(t, 700, 1000));
    mark.setAttribute('fill-opacity', ease(seg(t, 380, 900)));
    rev.setAttribute('width', fullRev * ease(seg(t, 300, 1150)));
    // 2–3. string
    const { x1, x2, y, t: TH } = BAR;
    let xL = x1, xR = x2, sag = 0, te = TH, tm = TH, op = 1;
    const appear = seg(t, 650, 1000);
    if (t < 1750) { // hanging and swinging
      const sw = Math.sin((t - 650) / 150) * 8 * (1 - seg(t, 900, 1750));
      sag = 58 + sw; te = 14; tm = 14; op = appear;
      sag *= ease(appear);
    } else if (t < 2550) { // pulled taut
      const p = ease(seg(t, 1750, 2550));
      xL = x1 - 16 * p; xR = x2 + 16 * p; sag = lerp(58, 0, p);
      te = lerp(14, 11, p); tm = lerp(14, 4.5, Math.sin(p * Math.PI / 2));
    } else { // snap into the bar
      const p = seg(t, 2550, 3000), b = back(p);
      xL = lerp(x1 - 16, x1, ease(p)); xR = lerp(x2 + 16, x2, ease(p));
      sag = 0; te = lerp(11, TH, b); tm = lerp(4.5, TH, b);
      glow.setAttribute('opacity', (0.85 * Math.sin(clamp(p * 1.3) * Math.PI)).toFixed(3));
    }
    str.setAttribute('d', shape(xL, xR, y, sag, Math.max(1, te), Math.max(1, tm)));
    str.setAttribute('opacity', op);
    // cursors: fly in, grab, pull, then leave
    const inP = ease(seg(t, 1250, 1700)), outP = ease(seg(t, 3000, 3450));
    const tug = t > 1750 && t < 2550 ? Math.sin((t - 1750) / 45) * 1.6 : 0;
    const cop = Math.min(inP, 1 - outP);
    putCursor(curL, lerp(-260, xL, inP) - outP * 220 + tug, y + lerp(120, 0, inP) + outP * 60, cop, lerp(-25, 0, inP));
    putCursor(curR, lerp(590, xR, inP) + outP * 220 - tug, y + lerp(120, 0, inP) + outP * 60, cop, lerp(25, 0, inP));
    // 4. typing
    const n = reduced ? TEXT.length : Math.floor(clamp((t - 2700) / 55, 0, TEXT.length));
    if (typeEl.textContent.length !== n) typeEl.textContent = TEXT.slice(0, n);
    if (reduced || holdT !== null) return;
    if (t >= T.end) return finish();
    requestAnimationFrame(frame);
  }
  function finish() {
    if (done) return; done = true;
    root.classList.add('out');
    setTimeout(() => { root.remove(); st.remove(); }, 500);
  }
  if (holdT !== null) { setTimeout(() => { fit(); frame(performance.now()); }, 400); return; }
  root.addEventListener('click', finish);
  document.addEventListener('keydown', finish, { once: true });
  if (reduced) { requestAnimationFrame(frame); setTimeout(finish, T.end); } else requestAnimationFrame(frame);
})();
