/* =====================================================================
   Draw: animated SVG scenes for TOS V.
   Stage.create(el, scene).show(vis) → draws one frame of a problem scene.
   DEMOS[key]() → { frames: [{ svg(), cap }] } for Learn cards and Part A.
   Motion: SMIL <animate> for shapes that bend/buckle/slide, CSS for fades.
   ===================================================================== */
(function () {
  'use strict';
  const T = window.TOS5, f = (x, d = 1) => T.fmt(x, d);
  const W = 840, H = 300;
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEFS = `<defs>
    ${['load', 'ten', 'comp', 'react', 'dim', 'acc', 'good'].map((k) => `<marker id="m-${k}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="mk-${k}"/></marker>`).join('')}
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" class="hatchline"/></pattern>
    <pattern id="grain" width="40" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 q10 -3 20 0 t20 0" class="grainline"/></pattern>
    <pattern id="conc" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1.3" class="concdot"/><circle cx="12" cy="11" r="1" class="concdot"/><path d="M9 3 l2 2 -3 1z" class="concdot"/></pattern>
    <linearGradient id="lagG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="lag0"/><stop offset="1" class="lag1"/></linearGradient>
  </defs>`;
  const svg = (inner, vb) => `<svg class="stage viz" viewBox="${vb || `0 0 ${W} ${H}`}" preserveAspectRatio="xMidYMid meet" role="img">${DEFS}${inner}</svg>`;
  const tx = (x, y, s, cls = 'lbl', a = 'middle', extra = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}" ${extra}>${s}</text>`;
  const ar = (x1, y1, x2, y2, k = 'load', cls = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="arr a-${k} ${cls}" marker-end="url(#m-${k})"/>`;
  const dim = (x1, y1, x2, y2, lab, off = 0, cls = '') => {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    const lx = mx - 7 + off;
    return `<g class="dimg ${cls}"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dimline" marker-start="url(#m-dim)" marker-end="url(#m-dim)"/>${vert ? tx(lx, my, lab, 'dimt', 'middle', `transform="rotate(-90 ${lx} ${my})"`) : tx(mx, my - 6 + off, lab, 'dimt')}</g>`;
  };
  const tag = (x, y, s, cls = '') => { const w = Math.max(40, s.replace(/<[^>]+>/g, '').length * 9.4 + 22); return `<g class="tagg a-in ${cls}"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="30" rx="9" class="tagbg"/>${tx(x, y + 4, s, 'tagt')}</g>`; };
  const anim = (attr, vals, dur = 2.4, extra = '') => reduced() ? '' : `<animate attributeName="${attr}" values="${vals}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="${vals.split(';').slice(1).map(() => '.45 0 .55 1').join(';')}" ${extra}/>`;
  const animT = (vals, dur = 2.4, type = 'translate') => reduced() ? '' : `<animateTransform attributeName="transform" type="${type}" values="${vals}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines="${vals.split(';').slice(1).map(() => '.45 0 .55 1').join(';')}"/>`;
  const bolt = (x, y, r, cls = '') => `<g class="bolt ${cls}"><circle cx="${x}" cy="${y}" r="${r}" class="bolthead"/><path d="M${x - r * .55} ${y} h${r * 1.1} M${x} ${y - r * .55} v${r * 1.1}" class="boltx"/></g>`;
  // I-section outline centred at (cx, cy), depth h, width b (px), tf, tw (px)
  const isec = (cx, cy, h, b, tf, tw, cls = 'steel') => `<path class="${cls}" d="M${cx - b / 2} ${cy - h / 2} h${b} v${tf} h${-(b - tw) / 2} v${h - 2 * tf} h${(b - tw) / 2} v${tf} h${-b} v${-tf} h${(b - tw) / 2} v${-(h - 2 * tf)} h${-(b - tw) / 2} z"/>`;
  const angleSec = (x, y, a, b, t, cls = 'steel') => `<path class="${cls}" d="M${x} ${y} h${a} v${-t} h${-(a - t)} v${-(b - t)} h${-t} z"/>`; // heel at (x,y), long leg to the right, short leg up
  const support = (x, y, type) => type === 'pin' ? `<path d="M${x} ${y} l-12 20 h24 z" class="sup"/><line x1="${x - 18}" y1="${y + 20}" x2="${x + 18}" y2="${y + 20}" class="ink"/>` : `<path d="M${x} ${y} l-12 16 h24 z" class="sup"/><circle cx="${x - 7}" cy="${y + 20}" r="3.5" class="sup"/><circle cx="${x + 7}" cy="${y + 20}" r="3.5" class="sup"/>`;
  const udl = (x1, x2, y, lab, n) => { n = n || Math.max(5, Math.round((x2 - x1) / 40)); let s = `<rect x="${x1}" y="${y - 26}" width="${x2 - x1}" height="26" class="udlfill"/><line x1="${x1}" y1="${y - 26}" x2="${x2}" y2="${y - 26}" class="loadline"/>`; for (let i = 0; i <= n; i++) { const x = x1 + (x2 - x1) * i / n; s += ar(x, y - 26, x, y - 2, 'load'); } return s + (lab ? tx((x1 + x2) / 2, y - 32, lab, 'lbl load-t') : ''); };
  const sinPath = (x1, y1, x2, y2, amp, half = 1) => { const n = 24; let d = ''; for (let i = 0; i <= n; i++) { const t = i / n; const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; const off = amp * Math.sin(Math.PI * t * half); d += (i ? ' L' : 'M') + (x + off).toFixed(1) + ' ' + y.toFixed(1); } return d; };

  /* ================= problem scenes ================= */
  const SC = {};
  SC.lap = (s, v) => {
    const Lo = 2 * s.e + (s.rows - 1) * s.p;
    const k = Math.min(160 / s.b, 230 / Lo), hb = s.b * k, lo = Lo * k;
    const cy = 150, y0 = cy - hb / 2, cx = 290, xo1 = cx - lo / 2, xo2 = cx + lo / 2;
    const r = Math.max(5, Math.min(12, s.d * k * 0.55));
    const across = s.m === 1 ? [s.b / 2] : Array.from({ length: s.m }, (_, i) => s.e + i * (s.b - 2 * s.e) / (s.m - 1));
    let g = '';
    g += `<rect x="40" y="${y0}" width="${xo2 - 40}" height="${hb}" class="plate p1 ${v.hl === 'net' ? 'dim2' : ''}"/>`;
    g += `<rect x="${xo1}" y="${y0}" width="${540 - xo1}" height="${hb}" class="plate p2"/>`;
    g += tx(70, y0 - 8, `${s.t1} mm plate`, 'dimt', 'start') + tx(520, y0 - 8, `${s.t2} mm plate`, 'dimt', 'end');
    let idx = 0;
    for (let j = 0; j < s.rows; j++) for (let i = 0; i < s.m; i++) {
      const x = xo1 + (s.e + j * s.p) * k, y = y0 + across[i] * k; idx++;
      g += `<g class="a-in" style="animation-delay:${idx * 0.05}s">${bolt(x, y, r, v.hl === 'bearing' ? 'hot' : '')}${v.count ? tx(x, y - r - 4, idx, 'tiny') : ''}${v.hl === 'bearing' ? `<path d="M${x + r} ${y - r} a${r} ${r} 0 0 1 0 ${2 * r}" class="crush a-pulse"/>` : ''}</g>`;
    }
    if (v.hl === 'net') { const xn = xo1 + s.e * k; g += `<line x1="${xn}" y1="${y0 - 14}" x2="${xn}" y2="${y0 + hb + 14}" class="cutline a-draw" pathLength="1"/>${tx(xn, y0 + hb + 30, 'net section through first row', 'lbl ten-t')}`; }
    if (v.dims) { g += dim(xo1, y0 + hb + 16, xo1 + s.e * k, y0 + hb + 16, `e=${s.e}`); if (s.rows > 1) g += dim(xo1 + s.e * k, y0 + hb + 16, xo1 + (s.e + s.p) * k, y0 + hb + 16, `p=${s.p}`, 24); g += dim(30, y0, 30, y0 + hb, `${s.b}`); }
    g += ar(110, cy, 46, cy, 'load') + ar(470, cy, 536, cy, 'load') + tx(70, cy - 10, `${f(s.P, 0)} kN`, 'lbl load-t') + tx(505, cy - 10, `${f(s.P, 0)} kN`, 'lbl load-t');
    // section at right
    const sx = 620, sw = 190, t1 = Math.max(10, s.t1 * 1.6), t2 = Math.max(10, s.t2 * 1.6), sy = 150;
    const slide = v.hl === 'shear' ? animT('0 0;-7 0;0 0', 2.2) : '';
    const slide2 = v.hl === 'shear' ? animT('0 0;7 0;0 0', 2.2) : '';
    g += `<g><rect x="${sx}" y="${sy - t1}" width="${sw * .7}" height="${t1}" class="plate p1">${slide}</rect><rect x="${sx + sw * .3}" y="${sy}" width="${sw * .7}" height="${t2}" class="plate p2">${slide2}</rect>`;
    g += `<rect x="${sx + sw / 2 - 6}" y="${sy - t1 - 10}" width="12" height="${t1 + t2 + 20}" class="boltshank ${v.hl === 'shear' ? 'hot' : ''}"/>`;
    if (v.hl === 'shear') g += `<line x1="${sx - 6}" y1="${sy}" x2="${sx + sw + 6}" y2="${sy}" class="shearplane a-pulse"/>${tx(sx + sw / 2, sy + t2 + 34, 'single shear', 'lbl acc-t')}`;
    g += tx(sx + sw / 2, sy - t1 - 22, 'section', 'dimt') + '</g>';
    return g;
  };
  SC.butt = (s, v) => {
    const k = 5, ta = s.ta * k, tb = s.tb * k, tc = s.tc * k, base = 210;
    let g = `<rect x="40" y="${base - ta}" width="378" height="${ta}" class="plate p1"/><rect x="422" y="${base - tb}" width="378" height="${tb}" class="plate p2"/>`;
    const top = base - Math.max(ta, tb);
    if (s.tpk) { const thinLeft = s.ta < s.tb; g += `<rect x="${thinLeft ? 230 : 422}" y="${top}" width="188" height="${Math.abs(ta - tb)}" class="plate pk ${v.packing ? 'hot' : ''}"/>` + (v.packing ? tx(thinLeft ? 324 : 516, top - tc - 14, `packing ${s.tpk} mm`, 'lbl ten-t') : ''); }
    g += `<rect x="230" y="${top - tc}" width="380" height="${tc}" class="plate cover"/>` + tx(420, top - tc - 32, `cover plate ${s.tc} mm`, 'dimt');
    const xs = [270, 330, 380, 470, 520, 580];
    xs.forEach((x, i) => { g += `<rect x="${x - 5}" y="${top - tc - 9}" width="10" height="${base - top + tc + 18}" class="boltshank ${v.hl === 'shear' ? 'hot' : ''} a-in" style="animation-delay:${i * .06}s"/>`; });
    if (v.hl === 'shear') g += `<line x1="225" y1="${top}" x2="615" y2="${top}" class="shearplane a-pulse"/>` + tx(420, base + 40, 'each bolt is cut on one plane (cover / plate): single shear', 'lbl acc-t');
    if (v.hl === 'bearing') g += tx(420, base + 40, `bearing on the thinner part: ${Math.min(s.tc, Math.max(s.ta, s.tb))} mm`, 'lbl ten-t');
    g += tx(229, base + 18, `${s.ta} mm`, 'dimt') + tx(611, base + 18, `${s.tb} mm`, 'dimt');
    g += ar(110, base - ta / 2, 30, base - ta / 2, 'load') + ar(730, base - tb / 2, 812, base - tb / 2, 'load');
    return g;
  };
  SC.weld = (s, v) => {
    // plan: gusset trapezoid, angle leg (width a) on it, welds along heel (top) and toe (bottom)
    const k = Math.min(1.5, 150 / s.a), aw = s.a * k, y0 = 150 - aw / 2, xEnd = 470;
    const L1 = Math.min(380, s.L1 * k * 0.9 + 20), L2 = Math.min(380, s.L2 * k * 0.9 + 20);
    let g = `<path d="M${xEnd - 40} 30 L${xEnd + 230} 60 L${xEnd + 230} 240 L${xEnd - 40} 270 z" class="plate gusset"/>` + tx(xEnd + 150, 52, 'gusset', 'dimt');
    g += `<rect x="40" y="${y0}" width="${xEnd + 60 - 40}" height="${aw}" class="plate p1"/>`;
    if (!s.flat) g += `<line x1="40" y1="${y0 + s.t * k}" x2="${xEnd + 60}" y2="${y0 + s.t * k}" class="ink thin dash"/>` + tx(232, y0 + 17, 'heel edge', 'tiny', 'start') + tx(232, y0 + aw - 7, 'toe edge', 'tiny', 'start');
    const wcls = v.welds ? 'weldbead a-draw' : 'weldbead faint';
    const yH = y0, yT = y0 + aw;
    g += `<line x1="${xEnd + 60 - L1}" y1="${yH}" x2="${xEnd + 60}" y2="${yH}" class="${wcls}" pathLength="1"/>`;
    g += `<line x1="${xEnd + 60 - L2}" y1="${yT}" x2="${xEnd + 60}" y2="${yT}" class="${wcls}" pathLength="1" style="animation-delay:.3s"/>`;
    if (s.endWeld && v.end) g += `<line x1="${xEnd + 60}" y1="${yH}" x2="${xEnd + 60}" y2="${yT}" class="weldbead a-draw" pathLength="1" style="animation-delay:.6s"/>`;
    if (v.welds) g += tx(xEnd + 60 - L1 / 2, yH - 10, `L₁ = ${f(s.L1, 0)} mm`, 'lbl acc-t') + tx(xEnd + 60 - L2 / 2, yT + 22, `L₂ = ${f(s.L2, 0)} mm`, 'lbl acc-t');
    const yc = y0 + s.c * k;
    if (v.force) g += `<line x1="40" y1="${yc}" x2="${xEnd + 50}" y2="${yc}" class="ink dash"/>` + ar(150, yc, 50, yc, 'load') + tx(100, yc - 8, `${f(s.P, 0)} kN`, 'lbl load-t') + dim(xEnd + 90, y0, xEnd + 90, yc, `c=${f(s.c, 1)}`, 0);
    if (v.dims) g += dim(28, y0, 28, y0 + aw, `${s.a}`);
    g += tx(200, y0 + aw / 2 + 5, s.name, 'name');
    // throat detail (right bottom)
    if (v.size || v.throat) {
      const bx = 690, by = 250, sz = 60;
      g += `<g class="a-in"><rect x="${bx - 70}" y="${by}" width="140" height="18" class="plate gusset"/><rect x="${bx - 70}" y="${by - 18}" width="70" height="18" class="plate p1"/><path d="M${bx} ${by} L${bx} ${by - sz} L${bx + sz} ${by} z" class="weldfill"/>`;
      if (v.throat) g += `<line x1="${bx}" y1="${by}" x2="${bx + sz / 2}" y2="${by - sz / 2}" class="throat a-draw" pathLength="1"/>`;
      g += tx(bx, by + 34, v.throat ? `s = ${f(s.s, 1)}, throat = ${f(0.7 * s.s, 2)} mm` : `s = ${f(s.s, 1)} mm`, 'lbl acc-t') + '</g>';
    }
    return g;
  };
  SC.buttweld = (s, v) => {
    const k = 5, t1 = s.t1 * k, t2 = s.t2 * k, cy = 150;
    let g = `<path d="M60 ${cy - t1 / 2} H400 L420 ${cy} L400 ${cy + t1 / 2} H60 z" class="plate p1"/><path d="M780 ${cy - t2 / 2} H460 L440 ${cy} L460 ${cy + t2 / 2} H780 z" class="plate p2"/>`;
    g += `<path d="M400 ${cy - t1 / 2} L460 ${cy - t2 / 2} L440 ${cy} L460 ${cy + t2 / 2} L400 ${cy + t1 / 2} L420 ${cy} z" class="weldfill a-in"/>`;
    g += tx(230, cy - t1 / 2 - 12, `${s.t1} mm`, 'dimt') + tx(620, cy - t2 / 2 - 12, `${s.t2} mm`, 'dimt') + tx(430, cy + t1 / 2 + 30, `double-V, t<tspan baseline-shift="sub" font-size="9">e</tspan> = ${Math.min(s.t1, s.t2)} mm, L = ${s.L} mm`, 'lbl acc-t');
    if (v.force) g += ar(140, cy, 50, cy, 'load') + ar(700, cy, 800, cy, 'load');
    return g;
  };
  SC.angleT = (s, v) => {
    const k = Math.min(1.6, 140 / s.a), aw = s.a * k, y0 = 150 - aw / 2;
    const Lc = s.e * 2 + (s.n - 1) * s.p, lc = Math.min(340, Lc * k * 0.95), sp = (lc - 2 * s.e * k * 0.95) / Math.max(1, s.n - 1);
    const xEnd = 520, x1 = xEnd - lc;
    let g = `<path d="M${x1 - 30} 40 L${xEnd + 140} 64 L${xEnd + 140} 236 L${x1 - 30} 260 z" class="plate gusset"/>`;
    g += `<rect x="40" y="${y0}" width="${xEnd - 40}" height="${aw}" class="plate p1"/>`;
    if (v.lag) g += `<rect x="40" y="${y0}" width="${xEnd - 40}" height="${aw}" fill="url(#lagG)" class="a-in"/>` + tx(44, y0 - 12, 'stress in the leg fades towards the joint (shear lag)', 'lbl acc-t', 'start');
    const yb = y0 + s.g * k;
    g += `<line x1="${x1 - 20}" y1="${yb}" x2="${xEnd + 10}" y2="${yb}" class="ink thin dash"/>`;
    for (let i = 0; i < s.n; i++) g += `<g class="a-in" style="animation-delay:${i * .07}s">${bolt(x1 + s.e * k * 0.95 + i * sp, yb, Math.max(5, s.d * k * 0.45))}</g>`;
    if (v.block) {
      const xa = x1, xb = xEnd, yt = y0 + s.a * k;
      g += `<g class="blockpath">${reduced() ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;-12 0;0 0" dur="2.6s" repeatCount="indefinite"/>'}<path d="M${xb} ${yb} H${xa + 4} V${yt} H${xb}" class="cutline"/><rect x="${xa + 4}" y="${yb}" width="${xb - xa - 4}" height="${yt - yb}" class="blockfill"/></g>`;
      g += tx((xa + xb) / 2, yt + 22, 'shear plane along bolts + tension plane to the toe', 'lbl ten-t');
    }
    g += tx(Math.max(150, (40 + x1) / 2 + 40), y0 + aw - 10, s.name, 'name') + ar(150, y0 + 22, 46, y0 + 22, 'load') + tx(150, y0 + 16, `${f(s.T, 0)} kN`, 'lbl load-t', 'end');
    // section with gauge
    const sx = 735, sy = 200, kk = 0.95;
    g += `<g>${angleSec(sx - 40, sy, s.a * kk * .9, s.b * kk * .9, Math.max(5, s.t * kk), 'steel')}${tx(sx + 10, sy + 20, `${s.a} leg connected`, 'dimt')}<line x1="${sx - 40 + s.g * kk * .9}" y1="${sy - 18}" x2="${sx - 40 + s.g * kk * .9}" y2="${sy + 6}" class="ink thick"/>${tx(sx - 40 + s.g * kk * .9, sy - 24, `g = ${f(s.g, 0)}`, 'dimt')}</g>`;
    return g;
  };
  SC.plateT = (s, v) => {
    const k = Math.min(1.2, 170 / s.b), hb = s.b * k, y0 = 150 - hb / 2, Lsh = s.e + (s.cols - 1) * s.p;
    const xEnd = 520, x1 = xEnd - Lsh * k * 1.4 - 20;
    let g = `<rect x="${x1 - 20}" y="30" width="${xEnd + 240 - x1}" height="240" class="plate gusset"/><rect x="40" y="${y0}" width="${xEnd - 40}" height="${hb}" class="plate p1"/>`;
    const ys = Array.from({ length: s.rows }, (_, i) => y0 + (s.edge + i * s.g) * k);
    for (let j = 0; j < s.cols; j++) ys.forEach((y, i) => { g += `<g class="a-in" style="animation-delay:${(j * s.rows + i) * .06}s">${bolt(xEnd - s.e * k * 1.4 - j * s.p * k * 1.4, y, Math.max(5, s.d * k * .5))}</g>`; });
    if (v.net) { const xn = xEnd - s.e * k * 1.4 - (s.cols - 1) * s.p * k * 1.4; g += `<line x1="${xn}" y1="${y0 - 12}" x2="${xn}" y2="${y0 + hb + 12}" class="cutline a-draw" pathLength="1"/>`; }
    if (v.block) {
      const xa = xEnd - s.e * k * 1.4 - (s.cols - 1) * s.p * k * 1.4;
      g += `<g>${reduced() ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;-10 0;0 0" dur="2.6s" repeatCount="indefinite"/>'}<rect x="${xa}" y="${ys[0]}" width="${xEnd - xa}" height="${ys[ys.length - 1] - ys[0]}" class="blockfill"/><path d="M${xEnd} ${ys[0]} H${xa} V${ys[ys.length - 1]} H${xEnd}" class="cutline"/></g>`;
      g += tx(300, y0 + hb + 30, 'middle block tears out (also check the two edge strips)', 'lbl ten-t');
    }
    g += dim(28, y0, 28, y0 + hb, `${s.b}`) + ar(120, 150, 46, 150, 'load');
    return g;
  };
  SC.column = (s, v) => {
    const x = 220, top = 40, bot = 260, hgt = bot - top;
    const ends = s.ends.split('-');
    const amp = v.buckle ? 34 : 0;
    let shape;
    if (s.ends === 'fixed-fixed') shape = (a) => { let d = ''; for (let i = 0; i <= 30; i++) { const t = i / 30; d += (i ? ' L' : 'M') + (x + a * (1 - Math.cos(2 * Math.PI * t)) / 2).toFixed(1) + ' ' + (top + hgt * t).toFixed(1); } return d; };
    else if (s.ends === 'fixed-pinned') shape = (a) => { let d = ''; for (let i = 0; i <= 30; i++) { const t = i / 30; d += (i ? ' L' : 'M') + (x + a * 1.3 * Math.sin(Math.PI * t) * Math.sin(Math.PI * t / 2)).toFixed(1) + ' ' + (top + hgt * t).toFixed(1); } return d; };
    else shape = (a) => sinPath(x, top, x, bot, a);
    let g = '';
    const endSym = (y, type, up) => type === 'fixed' ? `<rect x="${x - 40}" y="${up ? y - 12 : y}" width="80" height="12" fill="url(#hatch)" class="wallbox"/>` : `<circle cx="${x}" cy="${y}" r="6" class="hinge"/><path d="M${x - 14} ${up ? y - 16 : y + 16} h28" class="ink thick"/>`;
    g += endSym(top, ends[0], true) + endSym(bot, ends[1], false);
    g += `<path d="${shape(0)}" class="member ghostm"/>`;
    g += `<path d="${shape(amp)}" class="member colm">${v.buckle ? anim('d', `${shape(0)};${shape(amp)};${shape(amp)};${shape(0)}`, 3.2) : ''}</path>`;
    g += ar(x, 4, x, top - 4, 'load') + tx(x + 12, 16, 'P', 'lbl load-t', 'start');
    if (v.buckle) g += dim(x + 90, s.ends === 'fixed-fixed' ? top + hgt * .25 : s.ends === 'fixed-pinned' ? top : top, x + 90, s.ends === 'fixed-fixed' ? top + hgt * .75 : s.ends === 'fixed-pinned' ? top + hgt * 0.7 : bot, `KL = ${s.K}L`, 84) + tx(x - 60, 150, `L = ${s.L} m`, 'dimt', 'end');
    if (v.load) g += tag(x, 286, `P<tspan baseline-shift="sub" font-size="10">d</tspan> = A × f<tspan baseline-shift="sub" font-size="10">cd</tspan>`);
    // section
    const sc = s.sec, kk = 0.42, cx = 600, cy = 150;
    g += `<g class="a-in">${isec(cx, cy, sc.D * kk, sc.B * kk, Math.max(4, sc.tf * kk), Math.max(3, sc.tw * kk))}<line x1="${cx - sc.B * kk / 2 - 30}" y1="${cy}" x2="${cx + sc.B * kk / 2 + 30}" y2="${cy}" class="axisl"/><line x1="${cx}" y1="${cy - sc.D * kk / 2 - 24}" x2="${cx}" y2="${cy + sc.D * kk / 2 + 24}" class="axisl"/>${tx(cx + sc.B * kk / 2 + 40, cy + 4, 'z', 'dimt', 'start')}${tx(cx + 8, cy - sc.D * kk / 2 - 12, 'y', 'dimt', 'start')}${tx(cx, cy + sc.D * kk / 2 + 44, `${sc.name}${sc.w ? ' @ ' + sc.w : ''}`, 'name')}</g>`;
    if (v.buckle) g += tx(cx, 18, 'buckles about y-y (the weak axis)', 'lbl ten-t');
    return g;
  };
  SC.strut = (s, v) => {
    const x1 = 80, x2 = 560, y = 150, amp = v.buckle ? 30 : 0;
    const p = (a) => { let d = ''; for (let i = 0; i <= 30; i++) { const t = i / 30; d += (i ? ' L' : 'M') + (x1 + (x2 - x1) * t).toFixed(1) + ' ' + (y - a * Math.sin(Math.PI * t)).toFixed(1); } return d; };
    let g = `<rect x="${x1 - 40}" y="${y - 50}" width="40" height="100" class="plate gusset"/><rect x="${x2}" y="${y - 50}" width="40" height="100" class="plate gusset"/>`;
    g += `<path d="${p(amp)}" class="member colm">${v.buckle ? anim('d', `${p(0)};${p(amp)};${p(amp)};${p(0)}`, 3) : ''}</path>`;
    g += ar(x1 - 70, y, x1 - 44, y, 'load') + ar(x2 + 70, y, x2 + 44, y, 'load') + tx((x1 + x2) / 2, y + 60, `L = ${s.L} m, ${s.fixity === 'fixed' ? 'welded / ≥ 2 bolts' : 'single bolt'} at each end`, 'dimt');
    const cx = 700, cy = 190, kk = 1.1;
    g += `<g class="a-in">${angleSec(cx - 50, cy, s.a * kk, s.a * kk, Math.max(5, s.t * kk))}<line x1="${cx - 90}" y1="${cy + 40}" x2="${cx + 50}" y2="${cy - 100}" class="axisl"/>${tx(cx + 44, cy - 106, 'v-v (weakest axis)', 'dimt', 'end')}${tx(cx, cy + 34, s.name, 'name')}</g>`;
    if (v.section) g += tag(700, 40, `λ<tspan baseline-shift="sub" font-size="10">e</tspan> = √(k₁ + k₂λ²<tspan baseline-shift="sub" font-size="10">vv</tspan> + k₃λ²<tspan baseline-shift="sub" font-size="10">φ</tspan>)`);
    return g;
  };
  SC.base = (s, v) => {
    const sc = s.sec;
    let g = '';
    // plan (left)
    const k = Math.min(200 / s.Lp, 230 / s.Bp), cx = 170, cy = 150;
    g += `<rect x="${cx - s.Bp * k / 2}" y="${cy - s.Lp * k / 2}" width="${s.Bp * k}" height="${s.Lp * k}" class="plate base a-in"/>`;
    g += `<g transform="rotate(90 ${cx} ${cy})">${isec(cx, cy, sc.B * k, sc.D * k, Math.max(3, sc.tf * k), Math.max(2.5, sc.tw * k), 'steel')}</g>`;
    if (v.dims) g += dim(cx - s.Bp * k / 2, cy + s.Lp * k / 2 + 14, cx + s.Bp * k / 2, cy + s.Lp * k / 2 + 14, `${s.Bp}`) + dim(cx + s.Bp * k / 2 + 14, cy - s.Lp * k / 2, cx + s.Bp * k / 2 + 14, cy + s.Lp * k / 2, `${s.Lp}`, 46) + tx(cx, cy - s.Lp * k / 2 - 8, `projections a = ${f(s.a, 0)}, b = ${f(s.b, 0)}`, 'dimt');
    g += tx(cx, 20, 'plan', 'dimt');
    // elevation (right)
    const ex = 600, base = 200, pw = 260, ts = Math.max(8, s.ts * 0.6);
    g += `<rect x="${ex - 160}" y="${base + ts}" width="320" height="70" fill="url(#conc)" class="concrete"/>` + tx(ex, base + ts + 44, 'concrete pedestal', 'dimt');
    g += `<rect x="${ex - pw / 2}" y="${base}" width="${pw}" height="${ts}" class="plate base"/>`;
    g += `<rect x="${ex - 60}" y="40" width="120" height="${base - 40}" class="steel"/><line x1="${ex - 50}" y1="40" x2="${ex - 50}" y2="${base}" class="ink thin"/><line x1="${ex + 50}" y1="40" x2="${ex + 50}" y2="${base}" class="ink thin"/>`;
    if (v.weld) g += `<path d="M${ex - 60} ${base} l-9 0 l9 -9 z M${ex + 60} ${base} l9 0 l-9 -9 z" class="weldfill a-pulse"/>` + tx(ex - 72, base - 12, 'fillet weld all round', 'lbl acc-t', 'end');
    if (v.pressure) for (let i = 0; i <= 10; i++) { const x = ex - pw / 2 + 8 + i * (pw - 16) / 10; g += ar(x, base + ts + 30, x, base + ts + 4, 'react', 'a-pulse'); }
    if (v.elev || v.pressure) g += tx(ex + pw / 2 - 30, base + ts + 62, `w = P/(LB)`, 'lbl react-t');
    if (v.elev) g += tx(ex + pw / 2, base - 10, `t<tspan baseline-shift="sub" font-size="10">s</tspan> = ${s.ts} mm`, 'lbl acc-t', 'end');
    g += ar(ex, 8, ex, 38, 'load') + tx(ex + 12, 20, 'P', 'lbl load-t', 'start');
    return g;
  };
  SC.beam = (s, v) => {
    const x1 = 70, x2 = 540, y = 130;
    const defl = (a) => { let d = ''; for (let i = 0; i <= 30; i++) { const t = i / 30; d += (i ? ' L' : 'M') + (x1 + (x2 - x1) * t).toFixed(1) + ' ' + (y + a * Math.sin(Math.PI * t)).toFixed(1); } return d; };
    let g = '';
    if (v.load || !Object.keys(v).length) g += udl(x1, x2, y - 10, `w<tspan baseline-shift="sub" font-size="9">u</tspan> = ${f(s.wu, 1)} kN/m`);
    g += `<rect x="${x1}" y="${y - 10}" width="${x2 - x1}" height="20" class="steel ${v.defl ? 'faint' : ''}"/>`;
    if (v.defl) g += `<path d="${defl(18)}" class="defl">${anim('d', `${defl(0)};${defl(18)};${defl(18)};${defl(0)}`, 3)}</path>` + tx((x1 + x2) / 2, y + 48, 'δ = 5wL⁴/384EI ≤ L/300', 'lbl acc-t');
    g += support(x1, y + 10, 'pin') + support(x2, y + 10, 'roller');
    g += tx((x1 + x2) / 2, y + 64 + (v.defl ? 14 : 0), `L = ${s.L} m`, 'dimt');
    if (v.bmd) { let d = `M${x1} 220`; for (let i = 0; i <= 30; i++) { const t = i / 30; d += ` L${(x1 + (x2 - x1) * t).toFixed(1)} ${(220 + 56 * 4 * t * (1 - t)).toFixed(1)}`; } d += ` L${x2} 220 z`; g += `<path d="${d}" class="bmdfill a-in"/>` + tx((x1 + x2) / 2, 268, 'M<tspan baseline-shift="sub" font-size="9">max</tspan> = wL²/8 at mid-span', 'lbl acc-t'); }
    if (v.sfd) g += `<path d="M${x1} 240 L${x1} 205 L${x2} 275 L${x2} 240 z" class="sfdfill a-in"/>` + tx(x1 + 6, 198, 'V = wL/2', 'lbl react-t', 'start');
    if (v.web) {
      const bx = x1 + 4; g += `<g class="a-in"><rect x="${bx - 24}" y="${y + 10}" width="48" height="10" class="plate base"/><path d="M${bx - 24} ${y + 10} L${bx - 24 - 22} ${y - 10} M${bx + 24} ${y + 10} L${bx + 24 + 22} ${y - 10}" class="disp"/></g>` + tx(bx + 70, y + 96, 'b₁ = ' + (s.b1 || '—') + ' mm: web checked here', 'lbl ten-t', 'start');
    }
    // section
    const sc = s.sec, kk = Math.min(0.42, 170 / sc.D), cx = 700, cy = 150;
    g += `<g class="a-in">${isec(cx, cy, sc.D * kk, sc.B * kk * 1.3, Math.max(4, sc.tf * kk * 1.3), Math.max(3, sc.tw * kk * 1.3))}${tx(cx, cy + sc.D * kk / 2 + 22, sc.name, 'name')}</g>`;
    if (v.stress) { const hh = sc.D * kk / 2; g += `<path d="M${cx + 70} ${cy - hh} h40 v${hh} h-80 v${hh} h40 z" class="stressblock a-in"/>` + `<line x1="${cx + 70}" y1="${cy - hh - 6}" x2="${cx + 70}" y2="${cy + hh + 6}" class="ink thin"/>` + tx(cx + 64, cy - hh + 14, 'C', 'tiny', 'end') + tx(cx + 76, cy + hh - 4, 'T', 'tiny', 'start') + tx(cx + 70, cy - hh - 12, 'f<tspan baseline-shift="sub" font-size="9">y</tspan> block', 'dimt'); }
    if (v.section) g += tag(cx, 34, `Z<tspan baseline-shift="sub" font-size="10">p</tspan> = ${f(sc.Zp / 1000, 1)}×10³ mm³`);
    return g;
  };
  SC.tbeam = (s, v) => {
    const x1 = 70, x2 = 540, y = 130;
    const defl = (a) => { let d = ''; for (let i = 0; i <= 30; i++) { const t = i / 30; d += (i ? ' L' : 'M') + (x1 + (x2 - x1) * t).toFixed(1) + ' ' + (y + a * Math.sin(Math.PI * t)).toFixed(1); } return d; };
    let g = `<rect x="${x1 - 36}" y="${y + 10}" width="44" height="100" fill="url(#hatch)" class="wallbox"/><rect x="${x2 - 8}" y="${y + 10}" width="44" height="100" fill="url(#hatch)" class="wallbox"/>`;
    if (v.load || !Object.keys(v).length) g += udl(x1 - 10, x2 + 10, y - 12, `w = ${s.w} kN/m`);
    g += `<rect x="${x1 - 22}" y="${y - 12}" width="${x2 - x1 + 44}" height="24" fill="url(#grain)" class="timber ${v.defl ? 'faint' : ''}"/>`;
    if (v.defl) g += `<path d="${defl(16)}" class="defl">${anim('d', `${defl(0)};${defl(16)};${defl(16)};${defl(0)}`, 3)}</path>` + tx((x1 + x2) / 2, y + 44, 'δ ≤ L/240', 'lbl acc-t');
    if (v.bmd) { let d = `M${x1} 230`; for (let i = 0; i <= 30; i++) { const t = i / 30; d += ` L${(x1 + (x2 - x1) * t).toFixed(1)} ${(230 + 50 * 4 * t * (1 - t)).toFixed(1)}`; } g += `<path d="${d} L${x2} 230 z" class="bmdfill a-in"/>`; }
    if (v.shear) { g += `<g class="a-in"><line x1="${x1}" y1="${y}" x2="${x1 + 120}" y2="${y}" class="shearplane a-pulse"/></g>` + tx(x1 + 150, y + 46, 'layers try to slide at the neutral axis near supports', 'lbl ten-t', 'start'); }
    if (v.bearing) g += `<rect x="${x1 - 22}" y="${y + 12}" width="30" height="8" class="crush a-pulse"/>` + tx(x1 - 30, y + 126, 'bearing (across grain)', 'lbl ten-t', 'start');
    g += dim(x1 - 14, y + 120, x2 + 14, y + 120, `L<tspan baseline-shift="sub" font-size="9">e</tspan> = ${f(s.Le, 2)} m`);
    const cx = 710, cy = 150, kk = Math.min(0.35, 200 / s.D);
    g += `<g class="a-in"><rect x="${cx - s.b * kk / 2}" y="${cy - s.D * kk / 2}" width="${s.b * kk}" height="${s.D * kk}" fill="url(#grain)" class="timber"/>${tx(cx, cy + s.D * kk / 2 + 20, `${s.b} × ${s.D} mm`, 'name')}${tx(cx, cy - s.D * kk / 2 - 10, s.species, 'dimt')}</g>`;
    if (v.stress) { const hh = s.D * kk / 2; g += `<path d="M${cx + 60} ${cy - hh} l30 0 L${cx + 60} ${cy} l-30 ${hh} L${cx + 60} ${cy + hh} z" class="stressblock a-in"/>` + tx(cx + 75, cy - hh - 8, 'f = M/Z', 'tiny'); }
    return g;
  };
  SC.tcol = (s, v) => {
    let g = '';
    const x = 110, top = 40, bot = 260;
    g += `<rect x="${x - 16}" y="${top}" width="32" height="${bot - top}" class="timber tcolfill"/>` + ar(x, 6, x, top - 4, 'load') + tx(x, bot + 22, `S = ${s.Le} m, d = ${s.d} mm`, 'dimt');
    // chart fc vs S/d
    const cx0 = 260, cy0 = 260, cw = 540, ch = 200, sdMax = 50;
    const fc = (sd) => sd <= 11 ? s.fcp : sd <= s.K8 ? s.fcp * (1 - (1 / 3) * (sd / s.K8) ** 4) : 0.329 * s.E / (sd * sd);
    const X = (sd) => cx0 + cw * sd / sdMax, Y = (q) => cy0 - ch * q / (s.fcp * 1.05);
    g += `<line x1="${cx0}" y1="${cy0}" x2="${cx0 + cw}" y2="${cy0}" class="axisl"/><line x1="${cx0}" y1="${cy0}" x2="${cx0}" y2="${cy0 - ch - 10}" class="axisl"/>` + tx(cx0 + cw, cy0 + 18, 'S/d', 'dimt', 'end') + tx(cx0 - 6, cy0 - ch, 'f<tspan baseline-shift="sub" font-size="9">c</tspan>', 'dimt', 'end');
    g += `<rect x="${X(0)}" y="${cy0 - ch - 10}" width="${X(11) - X(0)}" height="${ch + 10}" class="zone-a"/><rect x="${X(11)}" y="${cy0 - ch - 10}" width="${X(Math.min(s.K8, 50)) - X(11)}" height="${ch + 10}" class="zone-b"/><rect x="${X(Math.min(s.K8, 50))}" y="${cy0 - ch - 10}" width="${X(50) - X(Math.min(s.K8, 50))}" height="${ch + 10}" class="zone-c"/>`;
    g += tx((X(0) + X(11)) / 2, cy0 - 8, 'short', 'tiny') + tx((X(11) + X(s.K8)) / 2, cy0 - 8, 'intermediate', 'tiny') + tx((X(s.K8) + X(50)) / 2, cy0 - 8, 'long', 'tiny');
    const K8b = s.K8 * 0.702 / 0.584;
    const fc2 = (sd) => sd <= 11 ? s.fcp : sd <= K8b ? s.fcp * (1 - (1 / 3) * (sd / K8b) ** 4) : 0.329 * s.E / (sd * sd);
    let d = '', d2 = ''; for (let i = 0; i <= 120; i++) { const sd = 0.5 + i * 49.5 / 120; d += (i ? ' L' : 'M') + X(sd).toFixed(1) + ' ' + Y(fc(sd)).toFixed(1); d2 += (i ? ' L' : 'M') + X(sd).toFixed(1) + ' ' + Y(fc2(sd)).toFixed(1); }
    g += `<path d="${d2}" class="ghostcurve"/><path d="${d}" class="defl a-draw" pathLength="1"/>`;
    g += tx(cx0 + cw, 16, 'solid: K₈ = 0.584√(E/f<tspan baseline-shift="sub" font-size="9">c∥</tspan>), IS 883:1994 as printed', 'tiny', 'end') + tx(cx0 + cw, 38, 'dashed: K₈ = 0.702√(E/f<tspan baseline-shift="sub" font-size="9">c∥</tspan>), textbooks', 'tiny', 'end');
    g += tx(X(11), cy0 + 16, '11', 'tiny') + tx(X(s.K8), cy0 + 16, `K₈ = ${f(s.K8, 1)}`, 'tiny');
    if (v.chart || v.load) g += `<circle cx="${X(s.sd)}" cy="${Y(fc(s.sd))}" r="7" class="dotpt a-pulse"/>` + tx(X(s.sd) + (X(s.sd) > 560 ? -12 : 12), Y(fc(s.sd)) + 26, `S/d = ${f(s.sd, 1)}, f<tspan baseline-shift="sub" font-size="9">c</tspan> = ${f(fc(s.sd), 2)}`, 'lbl acc-t', X(s.sd) > 560 ? 'end' : 'start');
    return g;
  };
  SC.flitch = (s, v) => {
    const k = Math.min(1.1, 190 / (s.D + s.ts)), cx = 250, top = 60;
    const D = s.D * k, b = s.b * k, ts = Math.max(5, s.ts * k), bs = s.bs * k;
    let g = `<rect x="${cx - b / 2}" y="${top}" width="${b}" height="${D}" fill="url(#grain)" class="timber"/>`;
    const tw = v.trans ? bs * s.m : bs;
    g += `<rect x="${cx - bs / 2}" y="${top + D}" width="${bs}" height="${ts}" class="steel">${v.trans && !reduced() ? `<animate attributeName="width" values="${bs};${Math.min(500, tw)};${Math.min(500, tw)}" dur="2.4s" fill="freeze"/><animate attributeName="x" values="${cx - bs / 2};${cx - Math.min(500, tw) / 2};${cx - Math.min(500, tw) / 2}" dur="2.4s" fill="freeze"/>` : ''}</rect>`;
    if (v.trans) g += tx(cx, top + D + ts + 22, `steel ${s.bs} mm wide × m = ${s.m} → ${s.bs * s.m} mm of "timber"`, 'lbl acc-t');
    const yNA = top + D + ts - s.ybar * k;
    if (v.na) g += `<line x1="${cx - 160}" y1="${yNA}" x2="${cx + 160}" y2="${yNA}" class="naline a-draw" pathLength="1"/>` + tx(cx + 164, yNA + 4, `NA, ȳ = ${f(s.ybar, 1)} mm`, 'lbl acc-t', 'start');
    if (v.stress) {
      const sx = 600, sTop = top, sBot = top + D + ts, sc = 60 / Math.max(s.sw, s.ss / s.m);
      g += `<line x1="${sx}" y1="${sTop - 10}" x2="${sx}" y2="${sBot + 10}" class="ink thin"/><path d="M${sx} ${yNA} L${sx - s.sw * sc} ${sTop} L${sx} ${sTop} z" class="compfill a-in"/><path d="M${sx} ${yNA} L${sx + (s.ss / s.m) * sc} ${sBot} L${sx} ${sBot} z" class="tenfill a-in"/>`;
      g += tx(sx - s.sw * sc - 6, sTop + 4, `timber ${f(s.sw, 2)}`, 'lbl', 'end') + tx(sx + 14 + (s.ss / s.m) * sc, sBot, `steel ${f(s.ss, 2)} N/mm²`, 'lbl ten-t', 'start');
    }
    return g;
  };

  const Stage = {
    create(el, scene) {
      return { show(vis) { el.innerHTML = svg((SC[scene.kind] || (() => ''))(scene, vis || {})); } };
    },
    draw: (scene, vis) => svg((SC[scene.kind] || (() => ''))(scene, vis || {})),
  };

  /* ================= theory / Part A animations ================= */
  const fr = (cap, inner) => ({ cap, svg: () => svg(inner()) });
  const fromProblem = (gen, preset, pick) => () => {
    const def = window.PROBLEMS[gen]; const pr = window.makeProblem(gen, def.presets[preset].params);
    let st = pr.steps; if (pick) st = pick(st);
    return { frames: st.map((s) => ({ cap: `<b>${s.t}.</b> ${s.say || ''}`, svg: () => Stage.draw(pr.scene, s.vis) })) };
  };
  const I = (cx, cy, h, b, tf, tw, cls) => isec(cx, cy, h, b, tf, tw, cls);
  const D = {};
  D.adv = () => ({ frames: [
    fr('Same load, two materials: a steel I-beam is far lighter and slimmer than a concrete beam of equal strength.', () => `<rect x="90" y="90" width="260" height="120" class="concblock" fill="url(#conc)"/>${tx(220, 236, 'RCC: ~ 600 kg/m', 'lbl')}${I(560, 150, 150, 80, 10, 6)}${tx(560, 250, 'Steel ISMB: ~ 60 kg/m', 'lbl acc-t')}${tag(420, 40, 'high strength / weight')}`),
    fr('Ductile: steel stretches and bends a lot before it breaks, giving warning.', () => { const p = (a) => `M100 150 Q420 ${150 + a} 740 150`; return `<path d="${p(0)}" class="member colm">${anim('d', `${p(0)};${p(60)};${p(60)};${p(0)}`, 3)}</path>${support(100, 150, 'pin')}${support(740, 150, 'roller')}${tag(420, 50, 'yields, sags, warns')}`; }),
    fr('Factory made and bolted on site: fast to build, easy to alter, dismantle and recycle.', () => `${[0, 1, 2].map((i) => `<g class="a-in" style="animation-delay:${i * .3}s">${I(240 + i * 180, 160, 120, 70, 10, 6)}${bolt(240 + i * 180 + 50, 110, 7)}</g>`).join('')}${tag(420, 40, 'prefabricated → speed')}${tx(420, 270, 'Limits: corrosion (paint), fire (protection), buckling of slender parts', 'lbl ten-t')}`),
  ] });
  D.ss = () => {
    // strain axis not to scale: the elastic part is stretched so every point can be seen
    const P = { O: [90, 260], A: [146, 138], B: [152, 127], C: [166, 110], D: [178, 122], E: [330, 122], F: [560, 34], G: [722, 104] };
    const curve = `M${P.O} L${P.A} L${P.B} L${P.C} L${P.D} L${P.E} C400 122 470 40 ${P.F} C620 30 680 70 ${P.G}`.replace(/,/g, ' ');
    const axes = `<line x1="90" y1="260" x2="800" y2="260" class="axisl"/><line x1="90" y1="260" x2="90" y2="16" class="axisl"/>${tx(800, 284, 'strain ε (not to scale)', 'dimt', 'end')}${tx(84, 24, 'stress', 'dimt', 'end')}`;
    const lab = [
      ['A', 'A  proportional limit', 236, 190, 'start'], ['B', 'B  elastic limit', 236, 216, 'start'],
      ['C', 'C  upper yield point', 212, 70, 'start'], ['D', 'D  lower yield point, f<tspan baseline-shift="sub" font-size="10">y</tspan> = 250', 212, 98, 'start'],
      ['E', 'E  strain hardening begins', 340, 160, 'start'], ['F', 'F  ultimate stress, f<tspan baseline-shift="sub" font-size="10">u</tspan> = 410', 560, 18, 'middle'],
      ['G', 'G  fracture', 732, 112, 'start'],
    ];
    const leader = (k, lx, ly) => { const [x, y] = P[k]; return `<line x1="${x}" y1="${y}" x2="${lx - 4}" y2="${ly - 5}" class="leader"/>`; };
    return { frames: [
      fr('Pull a mild steel bar and plot stress against strain.', () => `${axes}<path d="${curve}" class="sscurve a-draw" pathLength="1"/>`),
      fr('Elastic line (slope E = 2×10⁵ N/mm²), yield points, a long yield plateau, strain hardening up to f<sub>u</sub>, then necking and fracture.', () => `${axes}<path d="${curve}" class="sscurve"/>${tx(254, 140, 'yield plateau', 'tiny')}${tx(530, 120, 'strain hardening', 'tiny')}${tx(690, 62, 'necking', 'tiny')}<rect x="90" y="122" width="88" height="138" class="zone-el"/>${tx(136, 250, 'elastic', 'tiny')}${lab.map(([k, t, lx, ly, a], i) => `<g class="a-in" style="animation-delay:${i * .22}s">${k === 'F' || k === 'G' ? '' : leader(k, lx, ly)}<circle cx="${P[k][0]}" cy="${P[k][1]}" r="5" class="dotpt"/>${tx(lx, ly, t, 'lbl', a)}</g>`).join('')}`),
    ] };
  };
  D.sections = () => ({ frames: [fr('Standard hot-rolled sections from SP 6.', () => `${I(120, 150, 150, 70, 10, 6)}${tx(120, 250, 'ISMB (beam)', 'lbl')}${I(300, 150, 140, 130, 11, 7)}${tx(300, 250, 'ISHB (column)', 'lbl')}<path d="M440 80 h60 v12 h-46 v116 h46 v12 h-60 z" class="steel a-in"/>${tx(470, 250, 'ISMC (channel)', 'lbl')}${angleSec(600, 210, 110, 110, 12)}${tx(650, 250, 'ISA (angle)', 'lbl')}`)] });
  D.limit = () => ({ frames: [
    fr('<b>Strength:</b> factored load (× 1.5) must not exceed the design strength (material strength ÷ γ<sub>m</sub>).', () => `<rect x="160" y="80" width="200" height="120" class="barload a-in"/>${tx(260, 230, 'γ<tspan baseline-shift="sub" font-size="9">f</tspan> × load', 'lbl load-t')}<rect x="480" y="50" width="200" height="150" class="bargood a-in" style="animation-delay:.3s"/>${tx(580, 230, 'R / γ<tspan baseline-shift="sub" font-size="9">m</tspan>', 'lbl acc-t')}${tx(420, 150, '≤', 'name')}`),
    fr('<b>Serviceability:</b> under the real (unfactored) load, deflection and vibration stay within limits.', () => { const p = (a) => `M100 150 Q420 ${150 + a} 740 150`; return `<path d="${p(30)}" class="member colm">${anim('d', `${p(0)};${p(30)};${p(30)};${p(0)}`, 3)}</path>${support(100, 150, 'pin')}${support(740, 150, 'roller')}${tag(420, 250, 'δ ≤ span/300')}`; }),
  ] });
  D.bolts = () => ({ frames: [
    fr('Black (unfinished) bolt in a 2 mm oversize hole: load passes by <b>bearing</b> on the shank and <b>shear</b> across it.', () => `<rect x="250" y="110" width="340" height="40" class="plate p1"/><rect x="250" y="150" width="340" height="40" class="plate p2"/><rect x="408" y="92" width="24" height="116" class="boltshank"/><rect x="392" y="80" width="56" height="14" class="bolthead"/><rect x="392" y="206" width="56" height="12" class="bolthead"/>${ar(330, 130, 260, 130, 'load')}${ar(510, 170, 580, 170, 'load')}${tag(420, 260, 'bearing type (grade 4.6)')}`),
    fr('HSFG bolt tightened to a high tension: the plates are clamped so hard that <b>friction</b> carries the load — no slip.', () => `<rect x="250" y="110" width="340" height="40" class="plate p1"/><rect x="250" y="150" width="340" height="40" class="plate p2"/><rect x="408" y="92" width="24" height="116" class="boltshank hot"/><rect x="392" y="80" width="56" height="14" class="bolthead"/><rect x="392" y="206" width="56" height="12" class="bolthead"/>${ar(420, 60, 420, 84, 'react')}${ar(420, 250, 420, 222, 'react')}<line x1="260" y1="150" x2="580" y2="150" class="shearplane a-pulse"/>${tag(420, 270, 'friction grip (8.8, 10.9)')}`),
  ] });
  D.terms = () => ({ frames: [fr('Pitch p along the force, gauge g across it, end distance e to the end, edge distance to the side edge.', () => { let g = '<rect x="140" y="60" width="560" height="180" class="plate p1"/>'; [0, 1, 2].forEach((j) => [0, 1].forEach((i) => { g += bolt(560 - j * 120, 110 + i * 80, 11); })); g += dim(560, 260, 680, 260, '') + tx(620, 280, 'end distance', 'lbl acc-t') + dim(320, 40, 440, 40, '') + tx(380, 30, 'pitch p', 'lbl acc-t') + dim(110, 110, 110, 190, '') + tx(100, 155, 'gauge g', 'lbl acc-t', 'end') + dim(740, 60, 740, 110, '') + tx(836, 48, 'edge distance', 'lbl acc-t', 'end') + `<line x1="560" y1="110" x2="700" y2="110" class="ink thin dash"/>` + ar(770, 150, 830, 150, 'load'); return g; })] });
  D.boltfail = () => {
    const base = (inner) => `<rect x="150" y="100" width="300" height="100" class="plate p1"/><rect x="390" y="100" width="300" height="100" class="plate p2"/>${inner}`;
    return { frames: [
      fr('<b>Shear failure of bolt:</b> the plates slide and cut the shank along the shear plane.', () => `<g>${animT('0 0;-10 0;-10 0', 2.4)}<rect x="150" y="90" width="300" height="50" class="plate p1"/></g><g>${animT('0 0;10 0;10 0', 2.4)}<rect x="390" y="140" width="300" height="50" class="plate p2"/></g><rect x="408" y="80" width="24" height="120" class="boltshank hot"/><line x1="380" y1="140" x2="460" y2="140" class="crack a-draw" pathLength="1"/>${tag(420, 250, 'bolt sheared')}`),
      fr('<b>Bearing failure of plate:</b> the bolt crushes the plate material behind it and the hole elongates.', () => base(`${bolt(420, 150, 16)}<path d="M436 134 q22 16 0 32" class="crush a-pulse"/><ellipse cx="428" cy="150" rx="22" ry="16" class="holeel">${anim('rx', '16;26;26;16', 3)}</ellipse>${tag(420, 250, 'plate crushed (bearing)')}`)),
      fr('<b>Tearing of plate</b> across the net section through the holes.', () => base(`${[120, 180].map((y) => bolt(420, y - 10, 12)).join('')}<path d="M420 96 L424 130 L416 160 L424 204" class="crack a-draw" pathLength="1"/>${tag(420, 250, 'net section tears')}`)),
      fr('<b>Shear-out / splitting</b> of the plate end when the end distance is too small.', () => base(`${bolt(670, 150, 12)}<path d="M670 138 L700 130 M670 162 L700 170" class="crack a-draw" pathLength="1"/>${tag(560, 250, 'end distance too small')}`)),
    ] };
  };
  D.weld = () => ({ frames: [
    fr('Fillet weld in the corner between two plates. The weakest line is the <b>throat</b>, 0.7 × size.', () => `<rect x="200" y="200" width="440" height="40" class="plate gusset"/><rect x="200" y="160" width="220" height="40" class="plate p1"/><path d="M420 200 L420 120 L500 200 z" class="weldfill a-in"/><line x1="420" y1="200" x2="460" y2="160" class="throat a-draw" pathLength="1"/>${tx(560, 112, 'throat = 0.7 s', 'lbl acc-t', 'start')}${dim(520, 120, 520, 200, 's', 26)}`),
    fr('Butt weld: plates joined edge to edge; full penetration → strength of the thinner plate.', () => `<path d="M140 120 H400 L420 150 L400 180 H140 z" class="plate p1"/><path d="M700 130 H460 L440 150 L460 170 H700 z" class="plate p2"/><path d="M400 120 L460 130 L440 150 L460 170 L400 180 L420 150 z" class="weldfill a-in"/>${tag(420, 240, 'double-V butt weld')}`),
    fr('An angle is welded along its heel and toe; the longer weld goes on the heel side, nearer the centroid.', () => Stage.draw({ kind: 'weld', a: 75, b: 75, t: 8, c: 21.4, L1: 236, L2: 94, s: 6, P: 250, name: 'ISA 75×75×8' }, { welds: true, force: true })),
  ] });
  D.boltweld = () => ({ frames: [fr('Bolted: holes, cover plates, simple tools. Welded: no holes, neat, rigid, but needs skilled welding and inspection.', () => `<rect x="60" y="100" width="300" height="60" class="plate p1"/><rect x="200" y="80" width="140" height="100" class="plate cover"/>${[0, 1].map((i) => [0, 1].map((j) => bolt(230 + i * 80, 110 + j * 40, 9)).join('')).join('')}${tx(210, 230, 'bolted: holes cut the area', 'lbl')}<rect x="480" y="100" width="300" height="60" class="plate p1"/><rect x="640" y="80" width="140" height="100" class="plate gusset"/><line x1="640" y1="80" x2="640" y2="180" class="weldbead a-draw" pathLength="1"/>${tx(630, 230, 'welded: full section works', 'lbl acc-t')}`)] });
  D.tie = () => ({ frames: [fr('A tie is pulled from both ends: it cannot buckle, so the full strength is usable.', () => { const p = (a) => `M120 150 H${720 + a}`; return `<path d="${p(0)}" class="member tenm">${anim('d', `${p(0)};${p(14)};${p(0)}`, 2.6)}</path>${ar(180, 150, 70, 150, 'ten')}${ar(680, 150, 800, 150, 'ten')}${tag(420, 90, 'tension: stretches, never bows')}${tx(420, 240, 'flats, rods, angles, tees, cables', 'dimt')}`; })] });
  D.net = () => ({ frames: [
    fr('Holes in one line: the plate tears straight across.', () => `<rect x="160" y="60" width="520" height="180" class="plate p1"/>${[100, 200].map((y) => bolt(420, y, 14)).join('')}<line x1="420" y1="56" x2="420" y2="244" class="cutline a-draw" pathLength="1"/>${tag(420, 276, 'A<tspan baseline-shift="sub" font-size="10">n</tspan> = (b − n d₀) t')}`),
    fr('Staggered holes: the zig-zag path gains p<sub>s</sub>²/4g for every diagonal step.', () => `<rect x="160" y="60" width="520" height="180" class="plate p1"/>${bolt(380, 100, 13)}${bolt(460, 160, 13)}${bolt(380, 220, 13)}<path d="M380 56 L380 100 L460 160 L380 220 L380 244" class="cutline a-draw" pathLength="1"/>${tag(420, 276, '+ Σ p<tspan baseline-shift="sub" font-size="10">s</tspan>²/(4g)')}`),
  ] });
  D.tfail = () => ({ frames: [
    fr('<b>Yielding of gross section:</b> the whole member stretches too much (T<sub>dg</sub> = A<sub>g</sub>f<sub>y</sub>/γ<sub>m0</sub>).', () => { const p = (a) => `M120 130 H${650 + a} V170 H120 z`; return `<path d="${p(0)}" class="plate p1">${anim('d', `${p(0)};${p(60)};${p(60)};${p(0)}`, 3)}</path>${bolt(160, 150, 10)}${ar(700, 150, 800, 150, 'ten')}`; }),
    fr('<b>Rupture of net section:</b> it snaps through the bolt holes (T<sub>dn</sub> = 0.9A<sub>n</sub>f<sub>u</sub>/γ<sub>m1</sub>).', () => `<rect x="120" y="110" width="560" height="80" class="plate p1"/>${bolt(260, 130, 10)}${bolt(260, 170, 10)}<path d="M260 106 L262 132 L258 168 L262 194" class="crack a-draw" pathLength="1"/>${ar(700, 150, 800, 150, 'ten')}`),
    fr('<b>Block shear:</b> a block tears out along the bolts and across to the edge (T<sub>db</sub>).', () => Stage.draw({ kind: 'angleT', a: 90, b: 60, t: 6, n: 5, e: 30, p: 50, g: 60, d: 16, name: 'ISA 90×60×6', T: 193 }, { block: true })),
  ] });
  D.lag = () => ({ frames: [
    fr('Only the connected leg is bolted. Stress flows round the corner into the outstanding leg.', () => Stage.draw({ kind: 'angleT', a: 90, b: 60, t: 6, n: 5, e: 30, p: 50, g: 60, d: 16, name: 'ISA 90×60×6', T: 193 }, { lag: true })),
    fr('Near the joint the stress is not uniform: the outstanding leg "lags". Far from the joint it evens out.', () => { let g = `<rect x="80" y="60" width="680" height="60" class="plate p1"/><rect x="80" y="120" width="680" height="120" fill="url(#lagG)" class="plate"/>`; for (let i = 0; i < 9; i++) { const x = 120 + i * 75, l = 90 - 70 * (i / 8); g += ar(x, 250 - 6, x, 250 - 6 - l, 'ten', 'a-in'); } return g + tx(150, 280, 'far from the joint: uniform', 'dimt') + tx(830, 280, 'at the bolts: outstanding leg lags', 'dimt', 'end') + tag(420, 40, 'β reduces the outstanding leg contribution'); }),
  ] });
  D.block = () => ({ frames: [
    fr('In an angle: shear along the bolt line + tension from the bolt line to the toe.', () => Stage.draw({ kind: 'angleT', a: 90, b: 60, t: 6, n: 5, e: 30, p: 50, g: 60, d: 16, name: 'ISA 90×60×6', T: 193 }, { block: true })),
    fr('In a gusset or plate: a whole block between the bolt lines can be pulled out.', () => Stage.draw({ kind: 'plateT', b: 150, t: 14, d: 16, rows: 2, cols: 3, g: 60, edge: 45, e: 30, p: 50 }, { block: true })),
    fr('T<sub>db</sub> = smaller of (shear yield + tension rupture) and (shear rupture + tension yield).', () => `${tag(420, 110, 'A<tspan baseline-shift="sub" font-size="10">vg</tspan>f<tspan baseline-shift="sub" font-size="10">y</tspan>/(√3γ<tspan baseline-shift="sub" font-size="10">m0</tspan>) + 0.9A<tspan baseline-shift="sub" font-size="10">tn</tspan>f<tspan baseline-shift="sub" font-size="10">u</tspan>/γ<tspan baseline-shift="sub" font-size="10">m1</tspan>')}${tag(420, 190, '0.9A<tspan baseline-shift="sub" font-size="10">vn</tspan>f<tspan baseline-shift="sub" font-size="10">u</tspan>/(√3γ<tspan baseline-shift="sub" font-size="10">m1</tspan>) + A<tspan baseline-shift="sub" font-size="10">tg</tspan>f<tspan baseline-shift="sub" font-size="10">y</tspan>/γ<tspan baseline-shift="sub" font-size="10">m0</tspan>', 'alt')}`),
  ] });
  D.tdesign = fromProblem('m2-design-bolted', 0);
  const colScene = (ends, K) => ({ kind: 'column', L: 3, ends, K, sec: T.SECTIONS.ISHB[9] });
  D.colfail = () => ({ frames: [
    fr('<b>Short, stocky column: crushing.</b> The whole section yields.', () => { const p = (a) => `M370 ${60 + a} H470 V240 H370 z`; return `<path d="${p(0)}" class="steel">${anim('d', `${p(0)};${p(18)};${p(18)};${p(0)}`, 3)}</path>${ar(420, 10, 420, 56, 'load')}${tag(420, 276, 'P = A f<tspan baseline-shift="sub" font-size="10">y</tspan>')}`; }),
    fr('<b>Long, slender column: Euler buckling</b> — it bows sideways at a much smaller load.', () => Stage.draw(colScene('pinned-pinned', 1), { buckle: true })),
    fr('<b>Local buckling:</b> a thin flange wrinkles before the whole column fails.', () => { let d = 'M300 80'; for (let i = 1; i <= 12; i++) d += ` L${300 + (i % 2 ? 12 : -12) * (i > 3 && i < 9 ? 1 : 0.2)} ${80 + i * 14}`; return `<rect x="300" y="80" width="240" height="170" class="steel faint"/><path d="${d}" class="crack a-draw" pathLength="1"/>${ar(420, 20, 420, 76, 'load')}${tag(420, 280, 'thin plate wrinkles')}`; }),
    fr('<b>Torsional / flexural-torsional buckling:</b> open sections like angles and tees twist.', () => `${angleSec(380, 200, 90, 90, 12)}<g>${animT('0 420 160;14 420 160;14 420 160;0 420 160', 3, 'rotate')}${angleSec(380, 200, 90, 90, 12, 'ghostsec')}</g>${tag(420, 260, 'twists about its shear centre')}`),
  ] });
  D.keff = () => ({ frames: [
    fr('Both ends hinged: the whole length bows — KL = 1.0 L.', () => Stage.draw(colScene('pinned-pinned', 1), { buckle: true })),
    fr('Both ends fixed: only the middle half bows — KL = 0.65 L (theory 0.5 L, IS 800 adds for imperfect fixity).', () => Stage.draw(colScene('fixed-fixed', 0.65), { buckle: true })),
    fr('One fixed, one hinged — KL = 0.8 L. Fixed–free (flagpole) — KL = 2.0 L.', () => Stage.draw(colScene('fixed-pinned', 0.8), { buckle: true })),
  ] });
  D.curves = () => ({ frames: [fr('IS 800 buckling curves: f<sub>cd</sub> falls as KL/r grows; sections with more imperfection (larger α) fall faster.', () => {
    const X = (l) => 100 + l * 3.2, Y = (q) => 260 - q * 0.95;
    let g = `<line x1="100" y1="260" x2="790" y2="260" class="axisl"/><line x1="100" y1="260" x2="100" y2="30" class="axisl"/>${tx(790, 280, 'KL/r', 'dimt', 'end')}${tx(94, 36, 'f<tspan baseline-shift="sub" font-size="9">cd</tspan>', 'dimt', 'end')}`;
    ['a', 'b', 'c', 'd'].forEach((cl, i) => { let d = ''; for (let l = 1; l <= 210; l += 3) d += (l === 1 ? 'M' : ' L') + X(l).toFixed(1) + ' ' + Y(T.fcd(l, cl).fcd).toFixed(1); g += `<path d="${d}" class="curve c${i} a-draw" pathLength="1" style="animation-delay:${i * .3}s"/>` + tx(X(60 + i * 8) + 4, Y(T.fcd(60 + i * 8, cl).fcd) - 6, cl, 'lbl', 'start'); });
    return g + tag(560, 60, 'α: a 0.21, b 0.34, c 0.49, d 0.76');
  })] });
  D.strutangle = fromProblem('m3-strut', 0);
  D.builtup = () => ({ frames: [
    fr('One channel: weak about its y-axis (small r<sub>y</sub>).', () => `<path d="M390 70 h60 v14 h-46 v132 h46 v14 h-60 z" class="steel a-in"/>${tag(420, 270, 'r<tspan baseline-shift="sub" font-size="10">y</tspan> small')}`),
    fr('Two channels spaced apart and laced: r<sub>y</sub> grows until it matches r<sub>z</sub>.', () => `<g>${animT('20 0;0 0;0 0', 2, 'translate')}<path d="M300 70 h60 v14 h-46 v132 h46 v14 h-60 z" class="steel"/></g><g>${animT('-20 0;0 0;0 0', 2, 'translate')}<path d="M540 70 h-60 v14 h46 v132 h-46 v14 h60 z" class="steel"/></g><path d="M360 90 L480 150 L360 210" class="lacebar a-draw" pathLength="1"/>${tag(420, 270, 'r<tspan baseline-shift="sub" font-size="10">y</tspan> ≈ r<tspan baseline-shift="sub" font-size="10">z</tspan>')}`),
  ] });
  D.lacing = () => {
    const col = (inner) => `<rect x="320" y="20" width="26" height="260" class="steel"/><rect x="494" y="20" width="26" height="260" class="steel"/>${inner}`;
    let zig = 'M346 40'; for (let i = 1; i <= 7; i++) zig += ` L${i % 2 ? 494 : 346} ${40 + i * 32}`;
    let dbl = zig; let zig2 = 'M494 40'; for (let i = 1; i <= 7; i++) zig2 += ` L${i % 2 ? 346 : 494} ${40 + i * 32}`;
    return { frames: [
      fr('<b>Single lacing:</b> a zig-zag of flats at 40°–70° to the axis ties the two channels into one column.', () => col(`<path d="${zig}" class="lacebar a-draw" pathLength="1"/><rect x="346" y="20" width="148" height="18" class="plate cover"/><rect x="346" y="262" width="148" height="18" class="plate cover"/>${tx(560, 60, 'tie plates at ends', 'lbl', 'start')}${tx(560, 120, 'angle 40°–70°', 'lbl acc-t', 'start')}${tx(560, 160, 'λ of lacing ≤ 145', 'lbl acc-t', 'start')}${tx(560, 200, 'flat t ≥ l/40 (l/60 double)', 'lbl acc-t', 'start')}${tx(560, 240, 'designed for V = 2.5% P', 'lbl acc-t', 'start')}`)),
      fr('<b>Double lacing:</b> two crossing systems — stiffer, for heavier columns.', () => col(`<path d="${dbl}" class="lacebar a-draw" pathLength="1"/><path d="${zig2}" class="lacebar a-draw" pathLength="1" style="animation-delay:.4s"/>`)),
      fr('<b>Battens:</b> plates at intervals. Simpler, but the column is less stiff in shear (KL increased about 10%).', () => col(`${[50, 120, 190, 250].map((y, i) => `<rect x="346" y="${y - 12}" width="148" height="24" class="plate cover a-in" style="animation-delay:${i * .15}s"/>`).join('')}${tx(560, 140, 'at least 4 bays', 'lbl acc-t', 'start')}${tx(560, 180, 'λ of component ≤ 50', 'lbl acc-t', 'start')}`)),
    ] };
  };
  D.bases = () => ({ frames: [
    fr('<b>Slab base:</b> a thick plate spreads an axial load over the concrete.', () => Stage.draw({ kind: 'base', sec: T.SECTIONS.ISHB[5], Lp: 520, Bp: 460, ts: 32, a: 110, b: 105 }, { pressure: true, elev: true })),
    fr('<b>Gusseted base:</b> gusset plates and angles stiffen a thinner base plate, for heavy loads or moments.', () => `<rect x="260" y="200" width="320" height="16" class="plate base"/><rect x="380" y="40" width="80" height="160" class="steel"/><path d="M380 110 L280 200 L380 200 z M460 110 L560 200 L460 200 z" class="plate gusset a-in"/><rect x="220" y="216" width="400" height="60" fill="url(#conc)" class="concrete"/>${[300, 540].map((x) => `<rect x="${x - 4}" y="196" width="8" height="60" class="boltshank"/>`).join('')}${tag(420, 30, 'gussets + anchor bolts')}`),
  ] });
  const beamDemo = { kind: 'beam', L: 5, wu: 60, sec: T.SECTIONS.ISMB[6], b1: 100 };
  D.restraint = () => ({ frames: [
    fr('<b>Restrained:</b> the slab holds the compression flange — no sideways movement, full plastic moment.', () => `<rect x="120" y="70" width="600" height="40" fill="url(#conc)" class="concblock"/>${I(420, 180, 140, 90, 12, 8)}<path d="M330 110 h180" class="weldbead"/>${tag(420, 280, 'M<tspan baseline-shift="sub" font-size="10">d</tspan> = Z<tspan baseline-shift="sub" font-size="10">p</tspan> f<tspan baseline-shift="sub" font-size="10">y</tspan> / γ<tspan baseline-shift="sub" font-size="10">m0</tspan>')}`),
    fr('<b>Unrestrained:</b> the compression flange can kick sideways and the beam twists (lateral torsional buckling).', () => `<g>${animT('0 420 180;-14 420 180;-14 420 180;0 420 180', 3, 'rotate')}${I(420, 180, 140, 90, 12, 8)}</g>${I(420, 180, 140, 90, 12, 8, 'ghostsec')}${tag(420, 280, 'M<tspan baseline-shift="sub" font-size="10">d</tspan> = Z<tspan baseline-shift="sub" font-size="10">p</tspan> f<tspan baseline-shift="sub" font-size="10">bd</tspan>, f<tspan baseline-shift="sub" font-size="10">bd</tspan> < f<tspan baseline-shift="sub" font-size="10">y</tspan>/γ<tspan baseline-shift="sub" font-size="10">m0</tspan>')}`),
  ] });
  D.ltb = () => ({ frames: [
    fr('Seen from above: the squeezed top flange buckles sideways like a column between supports.', () => { const p = (a) => `M100 150 Q420 ${150 - a} 740 150`; return `<path d="${p(0)}" class="member ghostm"/><path d="${p(60)}" class="member colm">${anim('d', `${p(0)};${p(60)};${p(60)};${p(0)}`, 3)}</path>${tx(420, 60, 'compression flange (plan view)', 'dimt')}<rect x="92" y="135" width="16" height="30" class="sup"/><rect x="732" y="135" width="16" height="30" class="sup"/>${tag(420, 260, 'lateral deflection + twist')}`; }),
    fr('Section at mid-span: it moves sideways and rotates. Bracing the top flange stops it.', () => `<g>${animT('0 0;-30 0;-30 0;0 0', 3)}<g>${animT('0 420 160;-16 420 160;-16 420 160;0 420 160', 3, 'rotate')}${I(420, 160, 150, 90, 12, 8)}</g></g>${I(420, 160, 150, 90, 12, 8, 'ghostsec')}${tag(420, 270, 'longer unbraced length → lower capacity')}`),
  ] });
  D.classes = () => ({ frames: [fr('Plastic: b/t<sub>f</sub> ≤ 9.4ε, d/t<sub>w</sub> ≤ 84ε — the whole section yields before any plate buckles.', () => Stage.draw(beamDemo, { stress: true, section: true }))] });
  D.bdesign = fromProblem('m4-beam', 0);
  D.compound = () => ({ frames: [fr('Compound beam: cover plates added to the flanges increase Z where the moment is large.', () => `${I(300, 150, 150, 90, 12, 8)}${tx(300, 250, 'rolled beam', 'lbl')}${I(560, 150, 150, 90, 12, 8)}<rect x="505" y="61" width="110" height="14" class="plate cover a-in"/><rect x="505" y="225" width="110" height="14" class="plate cover a-in"/>${tx(560, 268, '+ flange plates', 'lbl acc-t')}`)] });
  D.tclass = () => ({ frames: [
    fr('IS 883 strength groups by E and bending stress (Grade I, inside).', () => { const gr = [['A', 12.6, 18.0], ['B', 9.8, 12.0], ['C', 5.6, 8.5]]; return gr.map(([n, e, fb], i) => `<g class="a-in" style="animation-delay:${i * .2}s"><rect x="${150 + i * 200}" y="${250 - fb * 10}" width="70" height="${fb * 10}" class="bargood"/><rect x="${225 + i * 200}" y="${250 - e * 12}" width="40" height="${e * 12}" class="barload"/>${tx(205 + i * 200, 275, 'Group ' + n, 'name')}${tx(185 + i * 200, 240 - fb * 10, 'f<tspan baseline-shift="sub" font-size="9">b</tspan> ' + fb, 'tiny')}${tx(245 + i * 200, 240 - e * 12, 'E ' + e, 'tiny')}</g>`).join('') + tx(420, 30, 'E in kN/mm², f<tspan baseline-shift="sub" font-size="9">b</tspan> in N/mm² (minimum limits, Table 3)', 'dimt'); }),
    fr('Also: grade (Select / I / II), location (inside, outside × 5/6, wet × 2/3), durability class I–III, treatability a–e.', () => [['Grade', 'Select ×1.16 · I ×1 · II ×0.84'], ['Location', 'inside · outside ×5/6 · wet ×2/3'], ['Durability', 'I > 120 · II 60–120 · III < 60 months'], ['Treatability', 'a easy … e very refractory']].map(([k, v], i) => `<g class="a-in" style="animation-delay:${i * .2}s"><rect x="120" y="${40 + i * 60}" width="600" height="46" rx="12" class="tagbg"/>${tx(140, 70 + i * 60, k, 'name', 'start')}${tx(300, 70 + i * 60, v, 'lbl', 'start')}</g>`).join('')),
  ] });
  D.wsm = () => ({ frames: [fr('Working stress: actual stress under service load ≤ permissible stress (strength ÷ factor of safety).', () => `<rect x="200" y="120" width="160" height="110" class="barload a-in"/>${tx(280, 256, 'actual f = M/Z', 'lbl load-t')}<rect x="480" y="70" width="160" height="160" class="bargood a-in"/>${tx(560, 256, 'permissible f<tspan baseline-shift="sub" font-size="9">b</tspan>', 'lbl acc-t')}${tx(420, 160, '≤', 'name')}`)] });
  D.tbeam = fromProblem('m5-tbeam', 0);
  D.flitch = () => {
    const sec = (inner) => inner;
    return { frames: [
      fr('Types: steel plate sandwiched between timbers; timber between two plates.', () => sec(`<rect x="140" y="70" width="60" height="160" fill="url(#grain)" class="timber"/><rect x="200" y="70" width="12" height="160" class="steel a-in"/><rect x="212" y="70" width="60" height="160" fill="url(#grain)" class="timber"/>${[110, 190].map((y) => `<line x1="130" y1="${y}" x2="282" y2="${y}" class="boltline"/>`).join('')}${tx(206, 260, 'plate sandwiched', 'lbl')}<rect x="420" y="70" width="12" height="160" class="steel a-in"/><rect x="432" y="70" width="90" height="160" fill="url(#grain)" class="timber"/><rect x="522" y="70" width="12" height="160" class="steel a-in"/>${tx(477, 260, 'plates on both sides', 'lbl')}${tx(700, 150, 'bolted together →', 'dimt')}${tx(700, 170, 'bend as one', 'dimt')}`)),
      fr('Plates on the top and bottom faces, or at the bottom only (where tension is largest).', () => sec(`<rect x="180" y="66" width="100" height="12" class="steel a-in"/><rect x="180" y="78" width="100" height="150" fill="url(#grain)" class="timber"/><rect x="180" y="228" width="100" height="12" class="steel a-in"/>${tx(230, 268, 'top + bottom plates', 'lbl')}<rect x="480" y="78" width="100" height="150" fill="url(#grain)" class="timber"/><rect x="480" y="228" width="100" height="12" class="steel a-in"/>${tx(530, 268, 'bottom plate', 'lbl')}`)),
      fr('Analysis: widen the steel m = E<sub>s</sub>/E<sub>w</sub> times to get an all-timber equivalent section.', () => Stage.draw({ kind: 'flitch', b: 50, D: 150, bs: 50, ts: 6, m: 15, ybar: 51.75, sw: 2.51, ss: 18.67 }, { trans: true, na: true })),
    ] };
  };
  D.tcol = () => {
    const mk = (Le, d) => { const tb = T.TIMBER.deodar; const r = T.timberColumn({ species: 'deodar', P: 200, Le, loc: 'inside' }); return { kind: 'tcol', Le, d, sd: Le * 1000 / d, K8: r.K8, fcp: tb.fcp[0], E: tb.E }; };
    return { frames: [
      fr('<b>Short</b> (S/d ≤ 11): crushes; f<sub>c</sub> = f<sub>c∥</sub>.', () => Stage.draw(mk(2, 250), { chart: true })),
      fr('<b>Intermediate</b> (11 < S/d ≤ K₈): f<sub>c</sub> = f<sub>c∥</sub>[1 − ⅓(S/K₈d)⁴].', () => Stage.draw(mk(4, 250), { chart: true })),
      fr('<b>Long</b> (S/d > K₈, ≤ 50): buckles; f<sub>c</sub> = 0.329E/(S/d)².', () => Stage.draw(mk(7, 200), { chart: true })),
    ] };
  };
  // aliases used by Part A
  D.weldvsbolt = D.boltweld;

  window.Draw = { Stage, DEMOS: D, svg, tx };
  window.Stage = Stage;
})();
