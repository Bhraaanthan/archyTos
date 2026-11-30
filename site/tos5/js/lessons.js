/* =====================================================================
   LESSONS — teacher-style 3D lessons for every TOS V theory topic.
   Each lesson: notes (exam-note lines) + beats. A beat is one spoken
   sentence: { say, note, draw(t, time), eq? }. t eases 0 → 1 while the
   model moves; the matching exam-note line lights up. Words marked
   *like this* are highlighted. Equations come with plain-word meanings.
   ===================================================================== */
(function () {
  'use strict';
  const { scene, PROF, wrap, clamp, lerp } = window.ISO;
  const T5 = window.TOS5;
  const W = 840, H = 360;
  const sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const beat = (say, note, draw, eq, opt) => Object.assign({ say, note, draw, eq }, opt || {});
  const EQ = (f, parts, why) => ({ f, parts, why });
  const sub = (s) => `<sub>${s}</sub>`;

  /* ------------------------------------------------------------ builders */
  function lap(o) {
    o = Object.assign({ L: 240, Wd: 130, t: 14, ov: 140, rows: 2, cols: 2, slide: 0, plane: 0, crush: 0, tear: 0, split: 0, cut: 0, drop: 0, clamp: 0, loads: 1, tags: [], cam: {} }, o);
    const xB0 = o.L - o.ov, xB1 = 2 * o.L - o.ov, t = o.t, r = 9;
    const S = scene(Object.assign({ pitch: 32, bounds: [[-45, -10, -30], [xB1 + 45, o.Wd + 10, 2 * t + 55]] }, o.cam));
    const bx = (j) => xB0 + o.ov * (j + 0.5) / o.cols, by = (i) => o.Wd * (i + 0.5) / o.rows;
    S.box(-o.slide, o.L - o.slide, 0, o.Wd, 0, t, 'plate');
    const xs = bx(o.cols - 1);
    if (o.tear > 0.001) { S.box(xB0 + o.slide, xs, 0, o.Wd, t, 2 * t, 'plate2'); S.box(xs + o.tear * 40, xB1 + o.tear * 40, 0, o.Wd, t, 2 * t, 'plate2'); }
    else S.box(xB0 + o.slide, xB1 + o.slide, 0, o.Wd, t, 2 * t, 'plate2', { cls: o.split ? '' : '' });
    for (let j = 0; j < o.cols; j++) for (let i = 0; i < o.rows; i++) {
      const x = bx(j), y = by(i), up = o.drop * 90;
      if (o.drop > 0.001) S.cylZ(x, y, 2 * t, 2 * t + up, r, 'bolt', { layer: 2 });
      S.hexZ(x + o.slide, y, 2 * t + up, 2 * t + up + 7, r * 1.75, o.slide > 0.5 ? 'red' : 'bolt', { layer: 3 });
      if (o.drop < 0.99) { S.cylZ(x - o.slide, y, -8, 0, r, 'bolt', { layer: -1 }); S.hexZ(x - o.slide, y, -15, -8, r * 1.75, 'bolt', { layer: -1 }); }
      if (o.crush > 0.01) { const c = o.crush; const pts = []; for (let a = 0; a <= 8; a++) { const th = PI / 2 + PI * a / 8; pts.push([x + (r + 2 + 9 * c) * cos(th), y + (r + 2 + 5 * c) * sin(th), 2 * t + 0.6]); } for (let a = 8; a >= 0; a--) { const th = PI / 2 + PI * a / 8; pts.push([x + (r + 1) * cos(th), y + (r + 1) * sin(th), 2 * t + 0.6]); } S.quad(pts, 'red', { layer: 2 }); }
      if (o.split > 0.01 && j === 0) { S.line([xB0 + o.slide, y - r, 2 * t + 0.5], [x - r + o.slide, y - r, 2 * t + 0.5], 'cut'); S.line([xB0 + o.slide, y + r, 2 * t + 0.5], [x - r + o.slide, y + r, 2 * t + 0.5], 'cut'); S.box(xB0 - o.split * 30, x - r - o.split * 30, y - r, y + r, t, 2 * t, 'red', { layer: 1 }); }
    }
    if (o.plane > 0.01) S.quad([[xB0 - 30, -12, t], [o.L + 30, -12, t], [o.L + 30, o.Wd + 12, t], [xB0 - 30, o.Wd + 12, t]], 'glass', { layer: 1, op: 0.25 * o.plane });
    if (o.cut > 0.01) S.line([xs, -14, 2 * t + 0.6], [xs, -14 + (o.Wd + 28) * o.cut, 2 * t + 0.6], 'cut');
    if (o.clamp > 0.01) for (let j = 0; j < o.cols; j++) { S.arrow([bx(j), by(0), 2 * t + 70], [bx(j), by(0), 2 * t + 14], 'react'); S.arrow([bx(j), by(0), -70], [bx(j), by(0), -22], 'react'); }
    if (o.loads) { S.arrow([60 - o.slide, o.Wd / 2, t / 2], [-40 - o.slide - o.tear * 0, o.Wd / 2, t / 2], 'load'); S.arrow([xB1 - 60 + o.slide + o.tear * 40, o.Wd / 2, 1.5 * t], [xB1 + 40 + o.slide + o.tear * 40, o.Wd / 2, 1.5 * t], 'load'); }
    o.tags.forEach(([p, txt, cls, opt]) => S.label(p, txt, cls, opt));
    return S;
  }
  function beam(o) {
    o = Object.assign({ L: 600, h: 100, b: 70, tf: 10, tw: 7, defl: 0, sway: 0, twist: 0, slab: 0, udl: 1, sup: 1, mat: 'steel', tags: [], extra: null, cam: {}, z0: 0 }, o);
    const S = scene(Object.assign({ bounds: [[-40, -110, -o.h / 2 - 70], [o.L + 40, 110, o.h / 2 + 90]] }, o.cam));
    if (o.sup) { S.box(-30, 40, -45, 45, -o.h / 2 - 50, -o.h / 2, 'conc'); S.box(o.L - 40, o.L + 30, -45, 45, -o.h / 2 - 50, -o.h / 2, 'conc'); }
    const sh = (x) => sin(PI * x / o.L);
    S.extrudeX(PROF.I(o.h, o.b, o.tf, o.tw), 0, o.L, o.mat, { xform: (x) => ({ dz: -o.defl * sh(x), dy: o.sway * sh(x), rot: o.twist * sh(x) }), n: 32 });
    if (o.slab > 0.01) S.box(-20, o.L + 20, -100, 100, o.h / 2 - o.defl * 0 + 2 + (1 - o.slab) * 120, o.h / 2 + 32 + (1 - o.slab) * 120, 'conc', { op: Math.min(1, o.slab * 1.4) });
    if (o.udl) { const top = o.h / 2 + (o.slab ? 34 : 2); for (let i = 0; i <= 8; i++) { const x = o.L * i / 8; S.arrow([x, o.sway * sh(x), top + 62], [x, o.sway * sh(x), top + 6 - o.defl * sh(x)], 'load'); } }
    if (o.extra) o.extra(S);
    o.tags.forEach(([p, txt, cls, opt]) => S.label(p, txt, cls, opt));
    return S;
  }
  function column(o) {
    o = Object.assign({ Hc: 420, prof: PROF.I(80, 80, 8, 6), mode: 'pp', amp: 0, squash: 0, twist: 0, x: 0, mat: 'steel', ends: ['pin', 'pin'], load: 1, tags: [], S: null, cam: {} }, o);
    const S = o.S || scene(Object.assign({ yaw: -38, pitch: 20, bounds: [[-120, -80, -30], [120, 80, o.Hc + 70]] }, o.cam));
    const shape = (z) => { const s = z / o.Hc; if (o.mode === 'ff') return (1 - cos(2 * PI * s)) / 2; if (o.mode === 'fp') return 1.3 * sin(PI * (1 - s)) * sin(PI * (1 - s) / 2); if (o.mode === 'cant') return 1 - cos(PI * s / 2); return sin(PI * s); };
    const Hc = o.Hc * (1 - 0.12 * o.squash);
    S.extrudeZ(o.prof, 0, Hc, o.mat, { x: o.x, xform: (z) => ({ dx: o.amp * shape(z * o.Hc / Hc), rot: o.twist * sin(PI * z / Hc) }), n: 30 });
    const endSym = (z, type, top) => {
      if (type === 'fix') S.box(o.x - 70, o.x + 70, -60, 60, top ? z : z - 18, top ? z + 18 : z, 'conc');
      else if (type === 'pin') { S.box(o.x - 30, o.x + 30, -30, 30, top ? z + 10 : z - 22, top ? z + 22 : z - 10, 'gusset'); S.cylZ(o.x, 0, top ? z : z - 10, top ? z + 10 : z, 9, 'bolt'); }
    };
    endSym(0, o.ends[0], false); if (o.ends[1] !== 'free') endSym(Hc, o.ends[1], true);
    if (o.load) S.arrow([o.x + (o.mode === 'cant' ? o.amp : 0), 0, Hc + 90], [o.x + (o.mode === 'cant' ? o.amp : 0), 0, Hc + (o.ends[1] === 'free' ? 4 : 28)], 'load');
    o.tags.forEach(([p, txt, cls, opt]) => S.label(p, txt, cls, opt));
    return S;
  }
  // single angle lying on a gusset: connected leg (width a) flat, outstanding leg (b) up at the heel (y = 0)
  function angle(o) {
    o = Object.assign({ L: 520, a: 90, b: 60, t: 8, gus: 1, bolts: 4, g: 55, block: 0, lag: 0, welds: 0, weldL: [0, 0], pull: 1, tags: [], cam: {} }, o);
    const x0 = o.L - 170;
    const S = scene(Object.assign({ bounds: [[x0 - 190, -40, -30], [o.L + 190, o.a + 60, o.b + 40]] }, o.cam));
    if (o.gus) S.quad([[x0 - 40, -40, -0.5], [o.L + 200, -60, -0.5], [o.L + 200, o.a + 80, -0.5], [x0 - 40, o.a + 60, -0.5]], 'gusset', { layer: -2 });
    if (o.gus) S.box(x0 - 40, o.L + 200, -40, o.a + 60, -12, -1, 'gusset', { layer: -3 });
    const blk = o.block * 46;
    // connected leg (split when block shear)
    if (o.block > 0.001) {
      const xb = x0 + 25;
      S.box(0, o.L, 0, o.g, 0, o.t, 'steel');
      S.box(0, xb, o.g, o.a, 0, o.t, 'steel');
      S.box(xb - blk, o.L - blk, o.g + 1, o.a, 0, o.t, 'red', { layer: 1 });
    } else S.box(0, o.L, 0, o.a, 0, o.t, 'steel');
    // outstanding leg, optionally coloured for shear lag (fades toward the joint)
    const nseg = o.lag ? 10 : 1;
    for (let k = 0; k < nseg; k++) { const xa = o.L * k / nseg, xb2 = o.L * (k + 1) / nseg; const fade = o.lag ? clamp((xa - (x0 - 140)) / 260) * o.lag : 0; S.box(xa, xb2, 0, o.t, o.t, o.b, fade > 0.55 ? 'plate' : 'steel', { op: 1 - 0.55 * fade }); }
    for (let i = 0; i < o.bolts; i++) { const x = x0 + 25 + i * ((o.L - x0 - 50) / Math.max(1, o.bolts - 1)); S.hexZ(x - (o.block > 0.001 && o.g ? 0 : 0), o.g, o.t, o.t + 6, 12, 'bolt', { layer: 3 }); }
    if (o.welds > 0.01) {
      const tri = [[0, 0], [9, 0], [0, 9]];
      const L1 = o.weldL[0] * o.welds, L2 = o.weldL[1] * o.welds;
      S.extrudeX([[0, 0], [0, 10], [-10, 0]], o.L - L1, o.L, 'weld', { y: 0, z: 0, layer: 2 });
      S.extrudeX(tri, o.L - L2, o.L, 'weld', { y: o.a, z: 0, layer: 2 });
    }
    if (o.pull) S.arrow([x0 - 90, o.a / 2, o.t + 4], [x0 - 185, o.a / 2, o.t + 4], 'load');
    o.tags.forEach(([p, txt, cls, opt]) => S.label(p, txt, cls, opt));
    return S;
  }
  // 2-D chart helper in SVG units
  const chart = (x0, y0, w, h, xl, yl) => `<line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0}" class="c-axis"/><line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 - h}" class="c-axis"/><text x="${x0 + w}" y="${y0 + 20}" class="c-t" text-anchor="end">${xl}</text><text x="${x0 - 8}" y="${y0 - h + 4}" class="c-t" text-anchor="end">${yl}</text>`;
  const pathOf = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const ctag = (x, y, s, cls, anchor) => { const w = s.replace(/<[^>]+>/g, '').length * 8.6 + 16; const ax = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2; return `<g class="i-tag ${cls || ''}"><rect x="${ax.toFixed(1)}" y="${(y - 14).toFixed(1)}" width="${w.toFixed(1)}" height="24" rx="8"/><text x="${(ax + w / 2).toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle">${s}</text></g>`; };

  const L = {};

  /* ================================================================ MODULE 1 */
  L.adv = {
    notes: ['High strength-to-weight ratio: light, slender members and small foundations.', 'Ductile: yields and bends a lot before breaking, so it gives warning.', 'Made in a factory: uniform quality, fast erection, easy to alter, dismantle and recycle.', 'Limits: rusts (needs paint), loses strength in fire, slender parts can buckle, needs skilled labour.'],
    beats: [
      beat('Both of these beams can carry the *same load*. The concrete one on the left is big and heavy; the *steel* I-beam on the right is slim and light.', 0, (t) => { const S = scene({ bounds: [[-30, -150, -90], [700, 150, 120]] }); S.box(0, 300, -60, 60, -60, 60 * t + 0.1, 'conc'); S.extrudeX(PROF.I(110, 70, 10, 7), 400, 400 + 300 * t + 0.1, 'steel', { z: 0 }); if (t > .6) { S.label([150, 0, 110], 'RCC ≈ 600 kg/m', 'load'); S.label([550, 0, 110], 'steel ≈ 60 kg/m', 'acc'); } return wrap(S.svg()); },
        EQ('strength-to-weight = strength ÷ weight', [['steel', `f${sub('y')} = 250 N/mm² ÷ 78.5 kN/m³ → about 3.2`], ['concrete', `25 N/mm² ÷ 24 kN/m³ → about 1.0`]], 'In plain words: for every kilogram you lift into the building, steel gives about <b>three times</b> more strength. So the structure is lighter, and the columns and foundations under it can be smaller.')),
      beat('Now load the steel beam too much. It does not snap: it *bends and sags* a lot first. That visible sag is a *warning* to everyone below.', 1, (t, tm) => beam({ defl: 45 * t, tags: t > .5 ? [[[300, 0, -150], 'ductile: bends, warns, then fails', 'good']] : [] }).svg ? wrap(beam({ defl: 45 * t, tags: t > .5 ? [[[300, 0, -130], 'ductile: bends and warns', 'good']] : [] }).svg()) : ''),
      beat('Steel parts are made in a *factory*, brought to site and simply *bolted* together. That is why steel buildings go up so fast.', 2, (t) => { const S = scene({ bounds: [[-30, -100, -80], [760, 100, 120]] }); const g = 60 * (1 - t); S.extrudeX(PROF.I(100, 70, 10, 7), 0, 240 - g, 'steel'); S.extrudeX(PROF.I(100, 70, 10, 7), 250 + 0, 490, 'steel', { y: 0, z: g }); S.extrudeX(PROF.I(100, 70, 10, 7), 500 + g, 740, 'steel'); if (t > .7) { S.box(236, 254, -30, 30, -45, 45, 'plate', { layer: 1 }); S.box(486, 504, -30, 30, -45, 45, 'plate', { layer: 1 }); S.label([370, 0, 115], 'prefabricated → quick to erect', 'acc'); } return wrap(S.svg()); }),
      beat('But steel has *weak points*: it *rusts* if not painted, it loses strength in a *fire*, and thin parts can *buckle*. Good design protects against all three.', 3, (t, tm) => { const S = beam({ defl: 0, mat: t > .3 ? 'red' : 'steel', udl: 0, tags: t > .5 ? [[[300, 0, 110], 'fire: strength drops above ~500 °C', 'ten'], [[300, 0, -140], 'rust → paint · fire → protection', 'load']] : [] }); return wrap(S.svg()); }),
    ],
  };
  L.adv.beats[1].draw = (t) => wrap(beam({ defl: 45 * t, tags: t > .5 ? [[[300, 0, -140], 'ductile: bends and warns', 'good']] : [] }).svg());

  L.ss = {
    notes: ['O–A: straight line (elastic). Stress ∝ strain; slope E = 2×10⁵ N/mm².', 'C/D: upper and lower yield points; f' + sub('y') + ' = 250 N/mm² (Fe 410).', 'D–E: yield plateau — stretches a lot at the same stress (ductility).', 'E–F: strain hardening up to ultimate stress f' + sub('u') + ' = 410 N/mm².', 'F–G: necking, then fracture at about 20–23 % elongation.'],
    beats: (() => {
      const P = [[60, 300], [120, 170], [126, 158], [136, 140], [146, 152], [300, 152], [530, 64], [700, 128]];
      const curve = (u) => { // point along the curve, u in 0..1
        const pts = []; const seg = (a, b, n) => { for (let i = 0; i <= n; i++) pts.push([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); };
        seg(P[0], P[1], 10); seg(P[1], P[2], 2); seg(P[2], P[3], 3); seg(P[3], P[4], 3); seg(P[4], P[5], 14);
        for (let i = 0; i <= 24; i++) { const s = i / 24; pts.push([lerp(P[5][0], P[6][0], s), P[5][1] - (P[5][1] - P[6][1]) * Math.sin(s * PI / 2)]); }
        for (let i = 0; i <= 14; i++) { const s = i / 14; pts.push([lerp(P[6][0], P[7][0], s), P[6][1] + (P[7][1] - P[6][1]) * s * s]); }
        return pts.slice(0, Math.max(2, Math.round(pts.length * u)));
      };
      const draw = (u, show, neck, stretch) => (t) => {
        const uu = lerp(u[0], u[1], t), pts = curve(uu), last = pts[pts.length - 1];
        const S = scene({ W: 260, H: 360, yaw: -30, pitch: 18, bounds: [[-40, -40, -20], [40, 40, 330]] });
        const st = lerp(stretch[0], stretch[1], t), nk = lerp(neck[0], neck[1], t);
        const len = 230 + st * 60;
        S.box(-22, 22, -22, 22, 0, 30, 'steel'); S.box(-22, 22, -22, 22, len + 30, len + 60, 'steel');
        S.extrudeZ(PROF.rect(24, 24), 30, len + 30, 'steel', { xform: (z) => { const m = 1 - nk * Math.exp(-Math.pow((z - (len / 2 + 30)) / 30, 2)); return { dx: 0 }; }, n: 1 });
        if (nk > 0.05) S.extrudeZ(PROF.rect(24 * (1 - nk * .6), 24 * (1 - nk * .6)), len / 2, len / 2 + 60, 'red', { layer: 1 });
        S.arrow([0, 0, len + 70], [0, 0, len + 130], 'ten'); S.arrow([0, 0, -10], [0, 0, -70], 'ten');
        const left = `<g>${S.svg()}</g>`;
        const lab = show.map(([x, y, s, a]) => ctag(x, y, s, 'acc', a)).join('');
        const right = `<g transform="translate(260,0)">${chart(60, 300, 640, 270, 'strain (stretch ÷ length)', 'stress')}<path d="${pathOf(curve(1))}" class="i-line dim"/><path d="${pathOf(pts)}" class="i-line curve2"/><circle cx="${last[0]}" cy="${last[1]}" r="7" class="c-dot"/>${lab}</g>`;
        return `<svg class="isov" viewBox="0 0 ${W + 120} ${H}" preserveAspectRatio="xMidYMid meet">${window.ISO.wrap('').match(/<defs>.*<\/defs>/)[0]}${left}${right}</svg>`;
      };
      return [
        beat('We pull a steel bar and plot *how hard we pull* (stress) against *how much it stretches* (strain). At first the line is *straight*: double the pull, double the stretch, and it springs back when released.', 0, draw([0, .14], [[220, 190, 'A proportional limit', 'start']], [0, 0], [0, .05]),
          EQ(`E = stress ÷ strain`, [['stress', 'pull ÷ area of the bar (N/mm²)'], ['strain', 'extra length ÷ original length (no unit)'], ['E', 'the slope of the straight part: how stiff steel is, 2 × 10⁵ N/mm²']], 'In plain words: E tells you how much force it takes to stretch steel a little. Steel is about <b>8 times stiffer</b> than concrete, which is why steel beams bend so little.')),
        beat('Suddenly the bar *gives way* a little: this is the *yield point*. For Fe 410 steel it happens at about *250 N/mm²*, and designers use this value as the limit.', 1, draw([.14, .24], [[230, 132, 'C upper yield', 'start'], [300, 176, 'D lower yield, fᵧ = 250', 'start']], [0, 0], [.05, .1])),
        beat('Now the bar keeps *stretching at almost the same stress*. This long flat part is the *yield plateau*; it is what makes steel *ductile*.', 2, draw([.24, .43], [[300, 176, 'yield plateau', 'start']], [0, 0], [.1, .45])),
        beat('After that the steel gets *harder* again and needs more pull, until it reaches its *ultimate stress* of about *410 N/mm²*.', 3, draw([.43, .78], [[530, 40, 'F ultimate, fᵤ = 410', 'middle']], [0, .15], [.45, .8])),
        beat('Finally the bar becomes *thinner at one spot* (necking) and then *breaks*. Mild steel stretches about one fifth of its length before it breaks.', 4, draw([.78, 1], [[700, 164, 'G fracture', 'end']], [.15, 1], [.8, 1])),
      ];
    })(),
  };

  L.sections = {
    notes: ['ISMB (I-beam): deep, efficient in bending → beams.', 'ISHB (wide flange H): good stiffness both ways → columns.', 'ISMC (channel): purlins, built-up columns, lintels.', 'ISA (angle): truss members, bracing, lacing, cleats. Properties from SP 6(1):1964.'],
    beats: [['ISMB', 'I-beam', 0, PROF.I(120, 60, 10, 6), 'The *I-beam* (ISMB) is tall and narrow. Most of its steel is far from the middle, at the top and bottom, which makes it *very good at bending*: perfect for beams.'], ['ISHB', 'H-section', 1, PROF.I(110, 100, 10, 7), 'The *H-section* (ISHB) has *wide flanges*. It is stiff in both directions, so it does not easily bow sideways: perfect for *columns*.'], ['ISMC', 'channel', 2, PROF.C(110, 55, 10, 7), 'The *channel* (ISMC) is like half an I. Two channels joined together make *built-up columns*; single channels make purlins and lintels.'], ['ISA', 'angle', 3, PROF.L(70, 70, 9), 'The *angle* (ISA) is an L shape. It is light and easy to bolt, so trusses, bracing and lacing are made from angles.']].map(([nm, d, ni, prof, say], k) => beat(say, ni, (t) => {
      const S = scene({ bounds: [[-20, -90, -80], [820, 90, 110]] });
      const profs = [PROF.I(120, 60, 10, 6), PROF.I(110, 100, 10, 7), PROF.C(110, 55, 10, 7), PROF.L(70, 70, 9).map(([u, v]) => [u - 25, v - 25])];
      profs.forEach((p, i) => { if (i > k) return; const rise = i === k ? (1 - t) * 60 : 0; S.extrudeX(p, i * 210, i * 210 + 150, i === k ? 'steel' : 'gusset', { z: rise }); });
      if (t > .5) S.label([k * 210 + 75, 0, 100], nm + ' · ' + d, 'acc');
      return wrap(S.svg());
    })),
  };

  L.limit = {
    notes: ['Limit state = a condition beyond which the structure is no longer fit for use.', 'Strength: factored load (× γ' + sub('f') + ' = 1.5) ≤ design strength (strength ÷ γ' + sub('m') + ').', 'γ' + sub('m0') + ' = 1.10 (yielding), γ' + sub('m1') + ' = 1.25 (rupture), γ' + sub('mb') + ' = 1.25 bolts, γ' + sub('mw') + ' = 1.25 / 1.50 welds.', 'Serviceability: under the real load, deflection and vibration stay within limits (span/300).'],
    beats: [
      beat('A *limit state* is the point where a structure stops doing its job: either it is *no longer safe*, or it is *no longer comfortable* to use.', 0, (t) => wrap(beam({ defl: 10 * t, tags: t > .5 ? [[[300, 0, 120], 'safe?  usable?', 'acc']] : [] }).svg())),
      beat('For safety we make the load *1.5 times bigger* on paper, and we make the steel *a little weaker* on paper. If it still holds, it is safe.', 1, (t) => {
        const hL = 100 + 70 * t, hR = 230 - 40 * t;
        const S1 = `<rect x="200" y="${300 - hL}" width="140" height="${hL}" class="f m-plate" style="--b:1"/><rect x="500" y="${300 - hR}" width="140" height="${hR}" class="f m-good" style="--b:1"/><line x1="160" y1="300" x2="680" y2="300" class="c-axis"/>`;
        return `<svg class="isov" viewBox="0 0 840 360">${S1}${ctag(270, 330, 'load × 1.5', 'load')}${ctag(570, 330, 'strength ÷ γₘ', 'good')}<text x="420" y="${300 - Math.max(hL, hR) / 2}" class="c-tb" text-anchor="middle" style="font-size:40px">${hL <= hR ? '≤' : '>'}</text></svg>`;
      }, EQ(`S${sub('d')} = 1.5 × load  ≤  R${sub('d')} = strength ÷ γ${sub('m')}`, [['1.5', 'safety factor on loads: real loads can be bigger than we expect'], ['γₘ', 'safety factor on material: 1.10 for yielding, 1.25 for breaking, bolts and welds'], ['≤', 'the bigger imagined load must still be less than the smaller imagined strength']], 'In plain words: we are pessimistic twice, about the load and about the material. That double margin is why a well-designed building does not fail.')),
      beat('The two safety factors are different because *breaking is worse than yielding*: steel that yields still bends and warns, but a bolt or weld that snaps gives no warning, so it gets a bigger factor.', 2, (t) => wrap(lap({ slide: 8 * t, plane: t, tags: t > .5 ? [[[300, 65, 80], 'bolts & welds: γ = 1.25', 'load']] : [] }).svg())),
      beat('*Serviceability* checks the real, everyday load: the beam must not sag more than about *span ÷ 300*, or plaster cracks and floors feel bouncy.', 3, (t) => wrap(beam({ defl: 28 * t, tags: t > .6 ? [[[300, 0, -140], 'δ ≤ span / 300', 'acc']] : [] }).svg())),
    ],
  };

  L.bolts = {
    notes: ['Black (unfinished) bolts, grade 4.6, hole d₀ = d + 2 mm: bearing type.', 'Turned and fitted bolts: close-fitting holes, little slip.', 'HSFG bolts (8.8, 10.9): tightened very hard; friction between plates carries the load (no slip).', 'Bearing type → shear + bearing; friction type → slip resistance.'],
    beats: [
      beat('Two plates are placed one over the other, and a *bolt* is dropped through the holes and tightened with a nut.', 0, (t) => wrap(lap({ drop: 1 - t, loads: 0, cols: 2, rows: 1 }).svg())),
      beat('An ordinary *black bolt* sits loosely in a hole 2 mm bigger. When the plates are pulled, they slide until the hole *presses on the bolt*: the bolt works in *shear* and *bearing*.', 0, (t) => wrap(lap({ slide: 5 * t, plane: t, rows: 1, tags: t > .5 ? [[[300, 65, 80], 'bearing type (grade 4.6)', 'acc']] : [] }).svg())),
      beat('A *high-strength friction grip bolt* is tightened so hard that it *clamps* the plates together. *Friction* between the plates carries the load, so they never slip.', 2, (t) => wrap(lap({ clamp: t, rows: 1, plane: .5 * t, tags: t > .5 ? [[[300, 65, 100], 'HSFG: friction, no slip', 'react']] : [] }).svg())),
      beat('*Turned and fitted* bolts are machined to fit the hole tightly, so there is very little slip, but they are costly and used only where needed.', 1, (t) => wrap(lap({ rows: 2, cols: 3, loads: 0, tags: t > .3 ? [[[300, 65, 70], 'close tolerance holes', 'acc']] : [] }).svg())),
    ],
  };

  L.terms = {
    notes: ['Pitch p: centre-to-centre of bolts along the force; p ≥ 2.5d.', 'Gauge g: distance between bolt lines across the force.', 'End distance: hole centre to the end of the plate, along the force; ≥ 1.5d₀.', 'Edge distance: hole centre to the side edge; ≥ 1.5d₀ (machine cut) or 1.7d₀ (sheared).'],
    beats: (() => {
      const base = (show, t) => { const S = scene({ yaw: -20, pitch: 50, bounds: [[200, -30, -10], [560, 220, 20]] }); S.box(200, 480, 0, 190, 0, 12, 'plate2'); const xs = [330, 390, 450], ys = [50, 140]; xs.forEach((x) => ys.forEach((y) => S.hexZ(x, y, 12, 18, 12, 'bolt', { layer: 2 }))); S.arrow([470, 95, 6], [550, 95, 6], 'load');
        const D = (a, b, txt, k, o) => { if (!show.includes(k)) return; S.line(a, b, 'acc'); S.label([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 14], txt, 'acc', o); };
        D([330, 18, 13], [390, 18, 13], 'pitch p', 'p', { dy: 20 }); D([250, 50, 13], [250, 140, 13], 'gauge g', 'g', { anchor: 'end', dx: -8 }); D([450, 168, 13], [480, 168, 13], 'end distance', 'e', { anchor: 'start', dx: 26, dy: 10 }); D([300, 140, 13], [300, 190, 13], 'edge distance', 'd', { anchor: 'end', dx: -8, dy: 14 }); return wrap(S.svg()); };
      return [
        beat('The *pitch* is the gap between two bolts measured *along the pull*. It must be at least *2.5 times* the bolt diameter, so the steel between the holes does not tear.', 0, (t) => base(['p'], t), EQ('p ≥ 2.5 d', [['p', 'pitch, centre to centre along the force'], ['d', 'bolt diameter']], 'In plain words: leave room for about one and a half bolts of solid steel between two holes, so the plate between them can carry the load and you can still get a spanner in.')),
        beat('The *gauge* is the gap between two *lines* of bolts, measured *across* the pull.', 1, (t) => base(['p', 'g'], t)),
        beat('The *end distance* is from the last hole to the *end of the plate*. If it is too small, the bolt simply *tears the end out*.', 2, (t) => base(['p', 'g', 'e'], t), EQ('e ≥ 1.5 d₀', [['e', 'end or edge distance'], ['d₀', 'hole diameter (d + 2 mm for 16–24 mm bolts)']], 'In plain words: keep one and a half holes of steel in front of the bolt so the bolt cannot push its way out of the plate.')),
        beat('The *edge distance* is from a hole to the *side edge*. Machine-cut edges need 1.5 d₀; rougher sheared edges need *1.7 d₀*.', 3, (t) => base(['p', 'g', 'e', 'd'], t)),
      ];
    })(),
  };

  L.boltfail = {
    notes: ['Shear failure of the bolt: the shank is cut along the shear plane(s).', 'Bearing failure: the bolt crushes the plate behind the hole (hole elongates).', 'Tearing of the plate across the net section through the holes.', 'Shear-out / splitting of the plate end when the end distance is too small.', 'Bolt value = smaller of shear and bearing strength; the plate is checked separately.'],
    beats: [
      beat('Mode one: the two plates slide in opposite directions and *cut the bolt* across, like scissors. This is *shear failure* of the bolt.', 0, (t) => wrap(lap({ slide: 14 * t, plane: t, rows: 1, tags: t > .5 ? [[[300, 65, 90], 'bolt sheared', 'ten']] : [] }).svg()),
        EQ(`V${sub('dsb')} = f${sub('ub')} × A${sub('nb')} ÷ (√3 × γ${sub('mb')})`, [['f' + sub('ub'), 'how strong the bolt metal is (400 N/mm² for grade 4.6)'], ['A' + sub('nb'), 'the area actually cut: 0.78 × πd²/4, because the thread grooves make it thinner'], ['√3', 'steel is weaker when sliced than when pulled; shear strength is about pull strength ÷ 1.73'], ['γ' + sub('mb'), '1.25 safety factor for bolts']], 'In plain words: a bolt\'s shear strength is "how strong the metal is" × "how much metal is cut", reduced because slicing is easier than pulling, and reduced again for safety. For an M20 bolt of grade 4.6 this gives about 45 kN.')),
      beat('Mode two: the bolt is strong but the plate is thin, so the bolt *crushes* the plate behind the hole and the hole becomes *oval*. This is *bearing failure*.', 1, (t) => wrap(lap({ crush: t, rows: 1, tags: t > .5 ? [[[330, 65, 80], 'plate crushed behind the bolt', 'ten']] : [] }).svg()),
        EQ(`V${sub('dpb')} = 2.5 × k${sub('b')} × d × t × f${sub('u')} ÷ γ${sub('mb')}`, [['d × t', 'the area the bolt presses on: its diameter times the plate thickness'], ['f' + sub('u'), 'how strong the plate is (410 N/mm²)'], ['k' + sub('b'), 'a reduction if the bolt is close to the end or to another bolt (≤ 1)'], ['2.5', 'steel can take about 2.5 times its strength when it is squeezed locally']], 'In plain words: thicker plates and wider bolts resist crushing better, and a bolt too near the edge gets less help from the steel around it.')),
      beat('Mode three: the plate itself *tears straight across* through the line of holes, because the holes have removed some of its steel. This is *tearing of the net section*.', 2, (t) => wrap(lap({ cut: clamp(t * 2), tear: clamp(t * 2 - 1), rows: 2, tags: t > .6 ? [[[440, 65, 80], 'net section tears', 'ten']] : [] }).svg())),
      beat('Mode four: the bolt is too close to the end, so it *pushes a strip of steel out* of the end of the plate. This is *shear-out* or splitting.', 3, (t) => wrap(lap({ split: t, rows: 2, tags: t > .5 ? [[[190, 65, 80], 'end distance too small', 'ten']] : [] }).svg())),
      beat('So a joint is designed for the *weakest* mode: the *bolt value* is the smaller of its shear and bearing strength, and the plate is checked for tearing.', 4, (t) => wrap(lap({ rows: 2, cols: 2, tags: t > .3 ? [[[300, 65, 80], 'bolt value = min(shear, bearing)', 'acc']] : [] }).svg())),
    ],
  };

  L.weld = {
    notes: ['Fillet weld: a triangle of weld in the corner; the weakest line is the throat = 0.7 × size.', 'Strength per mm = 0.7 s × f' + sub('wd') + '; f' + sub('wd') + ' = f' + sub('u') + '/(√3 γ' + sub('mw') + ') = 189 N/mm² shop, 158 N/mm² site.', 'Size limits: min by Table 21 (thicker part); max t − 1.5 (square edge) or ¾t (rounded toe).', 'Butt weld: plates edge to edge; strength = length × thinner plate × f' + sub('y') + '/γ' + sub('mw') + '.', 'Angle on gusset: welds balanced about the centroid; longer weld at the heel.'],
    beats: [
      beat('A *fillet weld* is a small triangle of melted metal laid in the *corner* between two plates. Watch it being laid along the edge.', 0, (t) => { const S = scene({ bounds: [[-20, -40, -20], [520, 160, 80]] }); S.box(0, 500, 0, 150, 0, 14, 'gusset'); S.box(0, 500, 0, 70, 14, 28, 'plate'); if (t > 0.01) S.extrudeX([[0, 0], [16, 0], [0, 16]], 0, 500 * t, 'weld', { y: 70, z: 14, layer: 2 }); return wrap(S.svg()); }),
      beat('Look at the end of the weld. It always breaks along its *shortest line*, the *throat*, which is about *0.7 times* the weld size.', 0, (t) => { const S = scene({ yaw: -64, pitch: 14, bounds: [[380, -20, -10], [520, 160, 80]] }); S.box(0, 500, 0, 150, 0, 14, 'gusset'); S.box(0, 500, 0, 70, 14, 28, 'plate'); S.extrudeX([[0, 0], [40, 0], [0, 40]], 0, 500, 'weld', { y: 70, z: 14, layer: 2 }); S.quad([[500.5, 70, 14], [500.5, 70 + 20 * t, 14 + 20 * t], [500.5, 70 + 20 * t + 1, 14 + 20 * t - 1]], 'red'); S.line([500.5, 70, 14], [500.5, 70 + 20 * t, 14 + 20 * t], 'acc'); if (t > .6) S.label([500, 100, 60], 'throat = 0.7 s', 'acc', { anchor: 'start', dx: 20 }); return wrap(S.svg()); },
        EQ(`strength per mm = 0.7 × s × f${sub('wd')}`, [['s', 'weld size: the short side of the triangle'], ['0.7 s', 'the throat: for a 45° triangle the shortest line across is s × 0.707'], ['f' + sub('wd'), 'f' + sub('u') + ' ÷ (√3 × γ' + sub('mw') + '): welds fail by sliding, so ÷ √3; γ = 1.25 in a shop, 1.5 at site']], 'In plain words: the weld is only as strong as its thinnest slice. Multiply that thickness by the shear strength and you know how many newtons each millimetre of weld can carry. Then length = load ÷ strength per mm.')),
      beat('A *butt weld* joins two plates *edge to edge*. When it fills the full thickness, it is as strong as the *thinner plate*.', 3, (t) => { const S = scene({ bounds: [[-20, -20, -20], [620, 120, 60]] }); S.box(0, 290 - 20 * (1 - t), 0, 100, 0, 22, 'plate'); S.box(310 + 20 * (1 - t), 600, 0, 100, 2, 20, 'plate2'); if (t > .4) S.box(290, 310, 0, 100, 0, 22, 'weld', { op: clamp((t - .4) * 2) }); S.arrow([60, 50, 11], [-30, 50, 11], 'load'); S.arrow([540, 50, 11], [630, 50, 11], 'load'); return wrap(S.svg()); }),
      beat('When an *angle* is welded to a gusset, the pull acts through its *centroid*, closer to the heel. So the weld at the *heel* is made *longer* than the weld at the toe, so the joint does not twist.', 4, (t) => wrap(angle({ bolts: 0, welds: t, weldL: [230, 95], tags: t > .6 ? [[[440, 0, 70], 'L₁ (heel) longer', 'acc'], [[470, 90, -10], 'L₂ (toe) shorter', 'acc']] : [] }).svg())),
    ],
  };

  L.boltweld = {
    notes: ['Bolted: holes reduce the area; may slip; simple tools; easy to inspect; easy to dismantle.', 'Welded: no holes, full area works, rigid and neat; needs skilled welders, power and inspection.', 'Welds bring residual stresses and distortion; bolts suit temporary and site work.'],
    beats: [
      beat('A *bolted* joint needs *holes*, and every hole removes steel. Cover plates and nuts make it bulky, but anyone with a spanner can make it, check it and undo it.', 0, (t) => wrap(lap({ drop: 1 - t, rows: 2, cols: 2 }).svg())),
      beat('A *welded* joint has *no holes*, so the full plate works. It is rigid and neat, but it needs a *skilled welder*, electricity on site and careful inspection.', 1, (t) => { const S = scene({ bounds: [[-50, -10, -40], [520, 140, 80]] }); S.box(0, 300, 0, 130, 0, 14, 'plate'); S.box(170, 470, 0, 130, 14, 28, 'plate2'); S.box(158, 170, 0, 130 * t, 14, 26, 'weld', { layer: 2 }); S.arrow([60, 65, 7], [-40, 65, 7], 'load'); S.arrow([410, 65, 21], [510, 65, 21], 'load'); return wrap(S.svg()); }),
      beat('Welding heats the steel, so it can *distort* and keep *hidden stresses*. Bolts are better for *temporary* or *site* work; welds are better in the *shop*.', 2, (t) => wrap(lap({ rows: 1, cols: 2, loads: 0, tags: t > .3 ? [[[150, 65, 60], 'site → bolts', 'acc'], [[420, 65, 60], 'shop → welds', 'load']] : [] }).svg())),
    ],
  };

  /* ================================================================ MODULE 2 */
  L.tie = {
    notes: ['Tension member: pulled at both ends (ties, hangers, bracing, cables).', 'It cannot buckle, so the full strength of the steel can be used.', 'Sections: flats, rods, single/double angles, tees, channels, cables.'],
    beats: [
      beat('A *tie* is pulled from both ends, like a rope in a tug of war. Watch it get *slightly longer*.', 0, (t) => { const S = scene({ bounds: [[-80, -40, -20], [720, 120, 80]] }); const s = 30 * t; S.box(-s, 640 + s, 0, 80, 0, 14, 'steel'); S.arrow([40 - s, 40, 7], [-70 - s, 40, 7], 'ten'); S.arrow([600 + s, 40, 7], [710 + s, 40, 7], 'ten'); return wrap(S.svg()); },
        EQ(`T${sub('dg')} = A${sub('g')} × f${sub('y')} ÷ γ${sub('m0')}`, [['A' + sub('g'), 'the full cross-section area of the member'], ['f' + sub('y'), 'the stress at which steel starts to give (250 N/mm²)'], ['γ' + sub('m0'), '1.10 safety factor']], 'In plain words: every square millimetre of steel can safely hold about 227 N before it starts to stretch for ever. More area, more pull.')),
      beat('A pulled member *straightens itself*, so it can never bow sideways. That is why ties can be *slim*: the whole strength of the steel is usable.', 1, (t) => { const S = scene({ bounds: [[-80, -40, -40], [720, 120, 80]] }); const bow = 30 * (1 - t); S.extrudeX(PROF.rect(80, 14), 0, 640, 'steel', { y: 40, z: 7, xform: (x) => ({ dz: bow * sin(PI * x / 640) }), n: 24 }); S.arrow([40, 40, 7], [-70, 40, 7], 'ten'); S.arrow([600, 40, 7], [710, 40, 7], 'ten'); if (t > .6) S.label([320, 40, 60], 'pulled → becomes straight', 'good'); return wrap(S.svg()); }),
      beat('Ties can be made from *flats*, *rods*, *angles* or *cables*. In roof trusses, single and double *angles* are the most common.', 2, (t) => { const S = scene({ bounds: [[-20, -60, -60], [760, 60, 80]] }); S.extrudeX(PROF.rect(70, 12), 0, 200, 'steel'); S.extrudeX(PROF.L(60, 60, 8).map(([u, v]) => [u - 20, v - 20]), 270, 270 + 220 * t + .1, 'steel'); S.extrudeX(PROF.L(60, 40, 8).map(([u, v]) => [u - 20, v - 15]), 540, 540 + 200 * t + .1, 'plate'); if (t > .6) { S.label([100, 0, 60], 'flat', 'acc'); S.label([380, 0, 70], 'equal angle', 'acc'); S.label([640, 0, 70], 'unequal angle', 'acc'); } return wrap(S.svg()); }),
    ],
  };
  const holePlate = (holes, cutPts, t, tagTxt) => { const S = scene({ yaw: -18, pitch: 50, bounds: [[-20, -20, -10], [560, 200, 20]] }); S.box(0, 540, 0, 180, 0, 12, 'steel'); holes.forEach(([x, y]) => S.cylZ(x, y, 12, 12.5, 12, 'ink', { layer: 2 })); if (t > .05) S.poly(cutPts.slice(0, Math.max(2, Math.ceil(cutPts.length * t))).map(([x, y]) => [x, y, 12.6]), 'cut'); S.arrow([500, 90, 6], [600, 90, 6], 'ten'); S.arrow([40, 90, 6], [-60, 90, 6], 'ten'); if (t > .7) S.label([270, 90, 14], tagTxt, 'ten', { dy: -70 }); return wrap(S.svg()); };
  L.net = {
    notes: ['A hole removes steel: net area A' + sub('n') + ' = (b − n d₀) t for holes in one line.', 'Staggered holes: add p' + sub('s') + '²/(4g) for each diagonal step of the zig-zag path.', 'Check every possible path; the smallest net area governs.'],
    beats: [
      beat('Holes in *one line* across the plate: the plate tears *straight across*, and the steel left over is the *net area*.', 0, (t) => holePlate([[270, 50], [270, 130]], [[270, -10], [270, 50], [270, 130], [270, 190]], t, 'net section'),
        EQ(`A${sub('n')} = (b − n × d₀) × t`, [['b', 'full width of the plate'], ['n × d₀', 'how much width the holes take away'], ['t', 'plate thickness']], 'In plain words: start with the full plate, subtract the width eaten by the holes, and what is left is the steel that actually carries the pull at that cut.')),
      beat('With *staggered* holes the tear can *zig-zag*. A zig-zag path is longer, so it gets a little bonus: add *p² ÷ 4g* for every diagonal step.', 1, (t) => holePlate([[230, 50], [310, 100], [230, 150]], [[230, -10], [230, 50], [310, 100], [230, 150], [230, 190]], t, 'zig-zag path'),
        EQ(`A${sub('n')} = (b − n d₀ + Σ p${sub('s')}² ÷ 4g) × t`, [['p' + sub('s'), 'stagger: how far the holes are shifted along the pull'], ['g', 'gauge: how far apart the lines are across the pull']], 'In plain words: a slanted tear has to rip through more steel than a straight one, so the formula gives back a little area for every slanted step.')),
      beat('The plate always breaks along the *weakest path*, so we check *all* the possible paths and use the *smallest* net area.', 2, (t) => holePlate([[230, 50], [310, 100], [230, 150]], [[230, -10], [230, 50], [230, 150], [230, 190]], t, 'smallest area wins')),
    ],
  };
  L.tfail = {
    notes: ['Yielding of the gross section: T' + sub('dg') + ' = A' + sub('g') + 'f' + sub('y') + '/γ' + sub('m0') + ' (stretches too much).', 'Rupture of the net section: T' + sub('dn') + ' = 0.9 A' + sub('n') + 'f' + sub('u') + '/γ' + sub('m1') + ' (snaps through the holes).', 'Block shear: a block tears out at the joint: T' + sub('db') + '.', 'Design strength T' + sub('d') + ' = smallest of the three.'],
    beats: [
      beat('Mode one: the *whole member stretches* too much along its length. This is *yielding of the gross section*; it uses the full area and f' + sub('y') + '.', 0, (t) => { const S = scene({ bounds: [[-80, -40, -20], [760, 120, 80]] }); const s = 60 * t; S.box(0, 640 + s, 8 * t, 80 - 8 * t, 0, 14, 'steel'); S.hexZ(40, 40, 14, 20, 14, 'bolt', { layer: 2 }); S.arrow([600 + s, 40, 7], [720 + s, 40, 7], 'ten'); if (t > .5) S.label([340, 40, 60], 'stretches everywhere', 'ten'); return wrap(S.svg()); }),
      beat('Mode two: it *snaps* where the holes are, because there is less steel there. This is *rupture of the net section*; it uses f' + sub('u') + ' and a factor 0.9.', 1, (t) => { const S = scene({ bounds: [[-80, -40, -20], [760, 120, 80]] }); const g = 50 * clamp(t * 1.5 - .3); S.box(0, 160, 0, 80, 0, 14, 'steel'); S.box(160 + g, 640 + g, 0, 80, 0, 14, 'steel'); [20, 60].forEach((y) => S.cylZ(140, y, 14, 14.5, 8, 'ink', { layer: 2 })); S.line([160, -10, 14.6], [160, 90, 14.6], 'cut'); S.arrow([600 + g, 40, 7], [720 + g, 40, 7], 'ten'); return wrap(S.svg()); },
        EQ(`T${sub('dn')} = 0.9 × A${sub('n')} × f${sub('u')} ÷ γ${sub('m1')}`, [['A' + sub('n'), 'net area: what is left after the holes'], ['f' + sub('u'), 'breaking stress 410 N/mm²: rupture is final, so we use the breaking value'], ['0.9, γ' + sub('m1') + ' = 1.25', 'extra caution, because snapping gives no warning']], 'In plain words: at the holes the member is thinner, so it is checked at its breaking strength, but with more caution than for stretching.')),
      beat('Mode three: a whole *block* of steel around the bolts *tears out*: sheared along the bolt line and pulled apart across it. This is *block shear*.', 2, (t) => wrap(angle({ block: t, lag: 0, tags: t > .5 ? [[[430, 80, 40], 'block tears out', 'ten']] : [] }).svg())),
      beat('The member is only as strong as its *weakest mode*, so the design strength is the *smallest* of the three.', 3, (t) => { const v = [196.6, 210.5, 193.3]; const mx = 220; return `<svg class="isov" viewBox="0 0 840 360">${['yielding T' + sub('dg'), 'rupture T' + sub('dn'), 'block shear T' + sub('db')].map((l, i) => { const w = 480 * v[i] / mx * t; const gov = i === 2; return `<rect x="250" y="${70 + i * 80}" width="${w}" height="44" rx="8" class="f ${gov ? 'm-red' : 'm-steel'}" style="--b:1"/><text x="236" y="${98 + i * 80}" class="c-tb" text-anchor="end">${l}</text><text x="${262 + w}" y="${98 + i * 80}" class="c-t">${t > .9 ? v[i] + ' kN' : ''}</text>`; }).join('')}${t > .9 ? ctag(420, 330, 'design strength = smallest = 193.3 kN', 'ten') : ''}</svg>`; }),
    ],
  };
  L.lag = {
    notes: ['Only the connected leg is bolted; stress must travel round the corner into the outstanding leg.', 'Near the joint the outstanding leg is under-used (stress not uniform): shear lag.', 'T' + sub('dn') + ' = 0.9A' + sub('nc') + 'f' + sub('u') + '/γ' + sub('m1') + ' + β A' + sub('go') + 'f' + sub('y') + '/γ' + sub('m0') + '; β = 1.4 − 0.076 (w/t)(f' + sub('y') + '/f' + sub('u') + ')(b' + sub('s') + '/L' + sub('c') + ').', 'Reduce shear lag: longer connection, connect the longer leg, lug angles.'],
    beats: [
      beat('The bolts grip only the *flat leg* of the angle. The *upright leg* is not bolted, so its load has to *travel round the corner* first.', 0, (t) => wrap(angle({ lag: 0, tags: t > .4 ? [[[200, 0, 75], 'outstanding leg (not bolted)', 'acc'], [[430, 100, 30], 'connected leg', 'load']] : [] }).svg())),
      beat('Near the joint that upright leg *lags behind*: it carries *less* than its share. The fading colour shows where it is under-used.', 1, (t) => wrap(angle({ lag: t, tags: t > .5 ? [[[420, 0, 75], 'under-used near the bolts', 'acc']] : [] }).svg())),
      beat('So IS 800 counts the *connected leg fully* and the *outstanding leg reduced* by a factor β. A *longer* joint with more bolts gives it time to share, and β grows.', 2, (t) => wrap(angle({ lag: 1 - .6 * t, bolts: Math.round(lerp(3, 7, t)) }).svg()),
        EQ(`β = 1.4 − 0.076 × (w ÷ t) × (f${sub('y')} ÷ f${sub('u')}) × (b${sub('s')} ÷ L${sub('c')})`, [['w ÷ t', 'how wide and thin the outstanding leg is: wide thin legs lag more'], ['b' + sub('s') + ' ÷ L' + sub('c'), 'how far the load has to travel across, compared with the length of the joint'], ['1.4 − …', 'starts generous and is reduced for the effects above (kept between 0.7 and 1.44)']], 'In plain words: the longer the joint compared with the leg width, the more evenly the pull spreads, and the more of the outstanding leg we are allowed to count.')),
    ],
  };
  L.block = {
    notes: ['A block of steel tears out: shear along the bolt line + tension across to the edge.', 'One plane yields while the other ruptures.', 'T' + sub('db') + ' = smaller of [A' + sub('vg') + 'f' + sub('y') + '/(√3γ' + sub('m0') + ') + 0.9A' + sub('tn') + 'f' + sub('u') + '/γ' + sub('m1') + '] and [0.9A' + sub('vn') + 'f' + sub('u') + '/(√3γ' + sub('m1') + ') + A' + sub('tg') + 'f' + sub('y') + '/γ' + sub('m0') + '].', 'Common with short connections, thin plates and gussets.'],
    beats: [
      beat('Watch the angle near the bolts. A whole *block* of steel, from the bolt line to the edge, starts to *slide out*.', 0, (t) => wrap(angle({ block: t * .4 }).svg())),
      beat('Along the bolts the steel is *sheared* (sliced), and across to the edge it is *pulled apart*. Two planes fail together.', 1, (t) => wrap(angle({ block: .4 + .6 * t, tags: t > .5 ? [[[440, 60, 30], 'shear along bolts', 'ten'], [[350, 120, 25], 'tension across', 'load']] : [] }).svg())),
      beat('The code takes two combinations: *shear yields while tension breaks*, or *shear breaks while tension yields*. The *smaller* one is the block shear strength.', 2, (t) => wrap(angle({ block: 1, tags: t > .3 ? [[[300, 60, 95], 'T' + sub('db') + ' = smaller of two combinations', 'acc', { w: 290 }]] : [] }).svg()),
        EQ(`T${sub('db')} = A${sub('vg')}·f${sub('y')}/(√3·γ${sub('m0')}) + 0.9·A${sub('tn')}·f${sub('u')}/γ${sub('m1')}`, [['A' + sub('vg') + ', A' + sub('vn'), 'area along the bolt line (gross, and net after holes): the sliced faces'], ['A' + sub('tg') + ', A' + sub('tn'), 'area across to the edge: the pulled-apart face'], ['÷ √3', 'slicing is easier than pulling'], ['second form', '0.9A' + sub('vn') + 'f' + sub('u') + '/(√3γ' + sub('m1') + ') + A' + sub('tg') + 'f' + sub('y') + '/γ' + sub('m0')]], 'In plain words: add up the resistance of the faces that must fail for the block to come out. One face usually gives (yields) before the other breaks, so both orders are checked and the weaker is used.')),
    ],
  };

  /* ================================================================ MODULE 3 */
  L.colfail = {
    notes: ['Short, stocky column: crushing / yielding, P = A f' + sub('y') + '.', 'Long, slender column: elastic (Euler) buckling, bows sideways: f' + sub('cr') + ' = π²E/(KL/r)².', 'Intermediate column: inelastic buckling (part yielded, then bows).', 'Local buckling of thin flanges/webs; torsional buckling of angles and tees.'],
    beats: [
      beat('A *short, fat* column just gets *squashed*. It fails when the whole section yields.', 0, (t) => wrap(column({ Hc: 180, prof: PROF.I(110, 110, 12, 9), squash: t, mat: t > .5 ? 'red' : 'steel', ends: ['fix', 'free'], cam: { bounds: [[-120, -80, -30], [120, 80, 300]] } }).svg())),
      beat('A *long, thin* column does something different: long before it is squashed, it suddenly *bows sideways*. This is *buckling*.', 1, (t) => wrap(column({ amp: 60 * t }).svg()),
        EQ(`f${sub('cr')} = π² × E ÷ (KL ÷ r)²`, [['KL', 'effective length: the part of the column that actually bows'], ['r', 'radius of gyration: how far the steel is spread from the centre'], ['(KL ÷ r)', 'slenderness: long and thin → big number']], 'In plain words: double the slenderness and the buckling stress drops to one quarter. Spreading the steel out (bigger r) or holding the column in the middle (shorter KL) makes it much stronger.')),
      beat('Columns in between first *yield a little*, then bow. Real columns are mostly in this middle range, so IS 800 uses *curves* that blend both effects.', 2, (t) => wrap(column({ Hc: 300, amp: 30 * t, mat: t > .5 ? 'plate' : 'steel', cam: { bounds: [[-120, -80, -30], [120, 80, 390]] } }).svg())),
      beat('Thin *open* sections like angles can also *twist* as they buckle. Thin flanges can *wrinkle* locally before the whole column fails.', 3, (t) => wrap(column({ prof: PROF.L(90, 90, 9).map(([u, v]) => [u - 25, v - 25]), twist: 0.6 * t, ends: ['pin', 'pin'] }).svg())),
    ],
  };
  const threeCols = (hi, t) => { const S = scene({ yaw: -20, pitch: 14, bounds: [[-110, -80, -40], [700, 80, 500]] }); const set = [['pp', ['pin', 'pin'], '1.0 L'], ['ff', ['fix', 'fix'], '0.65 L'], ['fp', ['pin', 'fix'], '0.8 L']]; set.forEach(([m, e, lab], i) => column({ S, x: i * 290, mode: m, ends: e, amp: (i === hi ? 55 * t : 55), prof: PROF.I(60, 60, 7, 5), mat: i === hi ? 'steel' : 'gusset', tags: i === hi && t > .5 ? [[[i * 290, 0, 470], 'KL = ' + lab, 'acc']] : [] })); return wrap(S.svg()); };
  L.keff = {
    notes: ['Effective length KL = length between points of contraflexure of the buckled shape.', 'Both ends hinged: KL = 1.0 L.', 'Both ends fixed: KL = 0.65 L (IS 800 Table 11).', 'Fixed–hinged: 0.8 L; fixed–free (flagpole): 2.0 L. Smaller KL → stronger column.'],
    beats: [
      beat('*Effective length* is the length of column that actually *bows* in one smooth curve. The better the ends are held, the shorter it is.', 0, (t) => threeCols(-1, t)),
      beat('With *both ends hinged*, the whole length bows: *KL = 1.0 L*.', 1, (t) => threeCols(0, t)),
      beat('With *both ends fixed*, only the *middle part* bows; the ends stay straight. IS 800 takes *KL = 0.65 L*.', 2, (t) => threeCols(1, t)),
      beat('*Fixed at one end, hinged at the other* gives *0.8 L*. A *flagpole*, fixed at the base and free at the top, behaves as if it were *twice* as long: *2.0 L*.', 3, (t) => threeCols(2, t)),
    ],
  };
  L.curves = {
    notes: ['Non-dimensional slenderness λ = √(f' + sub('y') + '/f' + sub('cc') + '), f' + sub('cc') + ' = π²E/(KL/r)².', 'φ = 0.5[1 + α(λ − 0.2) + λ²]; f' + sub('cd') + ' = (f' + sub('y') + '/γ' + sub('m0') + ')/(φ + √(φ² − λ²)).', 'α (imperfection): curve a 0.21, b 0.34, c 0.49, d 0.76.', 'Rolled I: h/b' + sub('f') + ' > 1.2 → z-z a, y-y b; ≤ 1.2 → z-z b, y-y c. Angles → c.'],
    beats: (() => {
      const X = (l) => 140 + l * 3.1, Y = (q) => 310 - q * 1.12;
      const curve = (cl, upto) => { const p = []; for (let l = 1; l <= upto; l += 2) p.push([X(l), Y(T5.fcd(l, cl).fcd)]); return p; };
      const draw = (cls, upto, dot) => (t) => `<svg class="isov" viewBox="0 0 840 360">${chart(140, 310, 660, 280, 'slenderness KL/r', 'f' + sub('cd'))}${['a', 'b', 'c', 'd'].map((c, i) => cls.includes(c) ? `<path d="${pathOf(curve(c, Math.max(3, upto * (cls[cls.length - 1] === c ? t : 1))))}" class="i-line" style="stroke:${['var(--good)', 'var(--accent)', 'var(--load)', 'var(--bad)'][i]};stroke-width:3"/>` : '').join('')}${cls.map((c, i) => t > .7 ? ctag(X(64 + i * 8) + 40, Y(T5.fcd(64 + i * 8, c).fcd) - 6, 'curve ' + c, '', 'start') : '').join('')}${dot ? `<circle cx="${X(dot)}" cy="${Y(T5.fcd(dot, 'b').fcd)}" r="8" class="c-dot"/>` + ctag(X(dot) + 16, Y(T5.fcd(dot, 'b').fcd) - 20, `KL/r = ${dot} → f${sub('cd')} = ${Math.round(T5.fcd(dot, 'b').fcd)}`, 'acc', 'start') : ''}</svg>`;
      return [
        beat('This graph shows how the *safe stress* of a column falls as it gets *more slender*. Short columns reach the full yield stress; long ones much less.', 0, draw(['b'], 200, 0), EQ(`λ = √(f${sub('y')} ÷ f${sub('cc')})`, [['f' + sub('cc'), 'the buckling stress of a perfect column: π²E ÷ (KL/r)²'], ['λ', 'compares "squash strength" with "buckling strength": below about 0.2 buckling does not matter']], 'In plain words: λ tells you which danger is bigger. Small λ → the column crushes. Big λ → it buckles.')),
        beat('Real columns are never perfectly straight and have *built-in stresses* from rolling. So IS 800 gives *four curves*, a to d: the more imperfect the section, the *lower* its curve.', 2, draw(['a', 'b', 'c', 'd'], 200, 0), EQ(`f${sub('cd')} = (f${sub('y')}/γ${sub('m0')}) ÷ (φ + √(φ² − λ²))`, [['φ', '0.5[1 + α(λ − 0.2) + λ²]: mixes slenderness with imperfection'], ['α', 'imperfection factor: 0.21 (a, best) … 0.76 (d, worst)']], 'In plain words: start from the yield strength and reduce it by a factor that grows with slenderness and with how crooked or stressed the section already is.')),
        beat('For a rolled I-section, the *buckling class* depends on its shape: deep narrow sections buckle about the weak axis on curve *b*, squat H-sections on curve *c*.', 3, draw(['b', 'c'], 200, 0)),
        beat('Find your slenderness on the curve and read the *design stress*. Multiply by the area and you have the *column capacity*.', 1, draw(['b'], 200, 90), EQ(`P${sub('d')} = A × f${sub('cd')}`, [['A', 'area of the section'], ['f' + sub('cd'), 'safe stress read from the curve']], 'In plain words: safe load = how much steel × how hard each part may be pushed.')),
      ];
    })(),
  };
  const builtCol = (o) => { o = Object.assign({ gap: 110, lace: 0, dbl: 0, batten: 0, t: 1, tag: [] }, o); const S = scene({ yaw: -30, pitch: 18, bounds: [[-160, -90, -20], [160, 90, 470]] }); const ch = PROF.C(80, 45, 8, 6); const g = o.gap / 2; S.extrudeZ(ch.map(([u, v]) => [u - g, v]), 0, 440, 'steel'); S.extrudeZ(ch.map(([u, v]) => [-u + g, v]).reverse(), 0, 440, 'steel'); const n = 7; const zs = Array.from({ length: n + 1 }, (_, i) => 30 + i * 380 / n);
    if (o.lace > 0.01) for (let i = 0; i < n * o.lace; i++) { const a = [i % 2 ? g - 6 : -g + 6, -42, zs[i]], b = [i % 2 ? -g + 6 : g - 6, -42, zs[i + 1]]; S.bar(a, b, 12, 4, 'weld', { layer: 1 }); }
    if (o.dbl > 0.01) for (let i = 0; i < n * o.dbl; i++) { const a = [i % 2 ? -g + 6 : g - 6, -44, zs[i]], b = [i % 2 ? g - 6 : -g + 6, -44, zs[i + 1]]; S.bar(a, b, 12, 4, 'weld', { layer: 2 }); }
    if (o.batten > 0.01) [40, 160, 280, 400].forEach((z, i) => { if (i < 4 * o.batten) S.box(-g + 4, g - 4, -46, -40, z - 18, z + 18, 'plate', { layer: 1 }); });
    o.tag.forEach(([p, s, c]) => S.label(p, s, c)); return wrap(S.svg()); };
  L.builtup = {
    notes: ['Two or more sections (channels, angles, plates) joined to act as one column.', 'Used for heavy loads, long columns (need bigger r) and equal stiffness both ways.', 'Components are tied by lacing or battens so they buckle together.'],
    beats: [
      beat('A single channel is *weak sideways*: it would bow about its thin direction.', 0, (t) => builtCol({ gap: 6, tag: t > .4 ? [[[0, 0, 470], 'channels together: weak sideways', 'ten']] : [] })),
      beat('Now *move the two channels apart*. The farther the steel is from the centre, the *stiffer* the column becomes sideways.', 1, (t) => builtCol({ gap: lerp(6, 120, t), tag: t > .6 ? [[[0, 0, 470], 'spread apart → r grows', 'acc']] : [] }), EQ('r = √(I ÷ A)', [['I', 'stiffness of the shape: grows with distance² from the centre'], ['A', 'area of steel (unchanged when we move the channels)']], 'In plain words: the same amount of steel placed farther apart resists bowing much better, so r and the column strength go up without adding weight.')),
      beat('Finally *tie them together* with lacing bars so they work as *one column* instead of two separate ones.', 2, (t) => builtCol({ gap: 120, lace: t, tag: t > .8 ? [[[0, 0, 470], 'laced → acts as one', 'good']] : [] })),
    ],
  };
  L.lacing = {
    notes: ['Purpose: make the parts act as one; resist transverse shear V' + sub('t') + ' = 2.5 % of P.', 'Single or double lacing at 40°–70° to the column axis; tie plates at the ends.', 'Lacing bar slenderness ≤ 145; flat thickness ≥ L/40 (single), L/60 (double); width ≥ 3d.', 'Component slenderness between connections ≤ 50 or 0.7 × that of the column.', 'Battens: plates at intervals; at least 4 bays; effective length about 10 % more.'],
    beats: [
      beat('*Lacing* is a zig-zag of small flat bars that ties the two channels together, like the diagonals of a truss.', 0, (t) => builtCol({ gap: 120, lace: t }), EQ(`V${sub('t')} = 2.5 % × P`, [['P', 'axial load on the column'], ['2.5 %', 'the sideways force that appears when a slightly crooked column is loaded']], 'In plain words: no column is perfectly straight, so when it is pushed, a small sideways force appears. The lacing is designed to carry that force so the two halves do not slide past each other.')),
      beat('Each bar is set at *40° to 70°* to the column. Too flat and it gets too long; too steep and it does little.', 1, (t) => builtCol({ gap: 120, lace: 1, tag: t > .3 ? [[[0, -60, 470], 'angle 40°–70°', 'acc']] : [] })),
      beat('The lacing bars must not buckle themselves: their *slenderness ≤ 145*, and the flat must be *thick* enough, at least length ÷ 40.', 2, (t) => builtCol({ gap: 120, lace: 1, tag: t > .3 ? [[[0, -60, 470], 'λ ≤ 145 · t ≥ L/40', 'acc']] : [] })),
      beat('*Double lacing* crosses two systems for heavier columns. The channels between two lacing points must also not buckle: slenderness ≤ 50.', 3, (t) => builtCol({ gap: 120, lace: 1, dbl: t })),
      beat('*Battens* are plain plates at intervals instead of diagonals. They are simpler and neater, but the column is *less stiff*, so its effective length is taken about *10 % longer*.', 4, (t) => builtCol({ gap: 120, batten: t })),
    ],
  };
  const baseScene = (o) => { o = Object.assign({ drop: 0, press: 0, bend: 0, gus: 0, weld: 0 }, o); const S = scene({ yaw: -34, pitch: 22, bounds: [[-200, -170, -130], [200, 170, 330]] }); S.box(-190, 190, -160, 160, -130, -24, 'conc'); const z0 = -24 + o.drop * 120; const pl = 150, pb = 130, tp = 22;
    S.extrudeX(PROF.rect(2 * pb, tp), -pl, pl, 'plate', { z: z0 + tp / 2, xform: o.bend ? (x) => ({ dz: o.bend * 10 * Math.pow(Math.abs(x) / pl, 2) }) : null, n: o.bend ? 16 : 1 });
    S.extrudeZ(PROF.I(130, 120, 12, 9), z0 + tp, z0 + tp + 280, 'steel');
    if (o.gus) [[-1], [1]].forEach(([s]) => S.box(s > 0 ? 66 : -150, s > 0 ? 150 : -66, -6, 6, z0 + tp, z0 + tp + 120 * o.gus, 'weld'));
    if (o.weld) S.box(-62, 62, -62, 62, z0 + tp, z0 + tp + 4, 'weld', { layer: 1, op: o.weld });
    if (o.press) for (let i = -3; i <= 3; i++) for (const y of [-100, 0, 100]) S.arrow([i * 45, y, -120], [i * 45, y, -120 + 80 * o.press], 'react');
    S.arrow([0, 0, z0 + tp + 360], [0, 0, z0 + tp + 290], 'load'); return S; };
  L.bases = {
    notes: ['A column base spreads the column load over the concrete so it is not crushed.', 'Concrete bearing strength = 0.6 f' + sub('ck') + '; area A = P ÷ (0.6 f' + sub('ck') + ').', 'Slab base: thick plate; t' + sub('s') + ' = √(2.5 w (a² − 0.3 b²) γ' + sub('m0') + '/f' + sub('y') + ') ≥ t' + sub('f') + '.', 'Gusseted base: thinner plate stiffened by gussets, for heavy loads or moments.'],
    beats: [
      beat('A steel column would *punch into* the concrete like a knife. So we put a thick *base plate* under it.', 0, (t) => wrap(baseScene({ drop: 1 - t }).svg())),
      beat('The plate *spreads the load* over a big area, so the pressure on the concrete stays below its safe limit of *0.6 f' + sub('ck') + '*.', 1, (t) => wrap(baseScene({ press: t }).svg()), EQ(`A = P ÷ (0.6 × f${sub('ck')})`, [['P', 'column load'], ['f' + sub('ck'), 'concrete grade, e.g. 20 N/mm² for M20'], ['0.6', 'concrete may safely take 60 % of its grade under a steel plate']], 'In plain words: divide the load by what each square millimetre of concrete can take, and you get how big the plate must be.')),
      beat('The parts of the plate that stick out are pushed *up* by the concrete, like *small cantilevers*. They must be *thick* enough not to bend.', 2, (t) => wrap(baseScene({ press: 1, bend: t }).svg()), EQ(`t${sub('s')} = √(2.5 × w × (a² − 0.3 b²) × γ${sub('m0')} ÷ f${sub('y')})`, [['w', 'pressure under the plate'], ['a, b', 'how far the plate sticks out beyond the column (larger and smaller)'], ['√', 'bending strength grows with thickness², so thickness grows with the square root']], 'In plain words: the longer the overhang and the higher the pressure, the more the overhang wants to bend up, so the plate must be thicker. It must never be thinner than the column flange.')),
      beat('For very heavy loads, *gusset plates* are added to stiffen a thinner base plate. This is a *gusseted base*.', 3, (t) => wrap(baseScene({ press: .6, gus: t }).svg())),
    ],
  };

  /* ================================================================ MODULE 4 */
  L.restraint = {
    notes: ['Laterally restrained: compression flange held sideways (slab, close bracing).', 'No lateral torsional buckling → full plastic moment: M' + sub('d') + ' = β' + sub('b') + 'Z' + sub('p') + 'f' + sub('y') + '/γ' + sub('m0') + '.', 'Laterally unrestrained: compression flange free; beam buckles sideways and twists.', 'Unrestrained: M' + sub('d') + ' = β' + sub('b') + 'Z' + sub('p') + 'f' + sub('bd') + ', f' + sub('bd') + ' < f' + sub('y') + '/γ' + sub('m0') + ' (gantry girders, unbraced beams).'],
    beats: [
      beat('When a beam bends, its *top flange is squeezed*. A squeezed thin plate *wants to buckle sideways*, just like a column.', 0, (t) => wrap(beam({ defl: 14 * t }).svg())),
      beat('If a *concrete slab* sits on the top flange, the flange *cannot move sideways*. The beam is *laterally restrained* and can use its full strength.', 1, (t) => wrap(beam({ slab: t, defl: 0 }).svg()), EQ(`M${sub('d')} = Z${sub('p')} × f${sub('y')} ÷ γ${sub('m0')}`, [['Z' + sub('p'), 'plastic modulus: how much bending the shape can take when fully yielded'], ['f' + sub('y') + ' ÷ γ' + sub('m0'), 'safe stress of the steel: 250 ÷ 1.10']], 'In plain words: if nothing can buckle, the beam is limited only by the steel yielding, so we get the most out of it.')),
      beat('Without anything holding it, a long beam *kicks sideways and twists* before reaching its full strength. That is a *laterally unrestrained* beam.', 2, (t) => wrap(beam({ sway: 60 * t, twist: 0.5 * t, defl: 8 * t }).svg())),
      beat('So for an unrestrained beam we use a *lower* bending stress f' + sub('bd') + ', which falls as the unbraced length grows. Typical example: a *gantry girder*.', 3, (t) => wrap(beam({ sway: 60, twist: .5, defl: 8, tags: t > .3 ? [[[300, 0, 140], 'f' + sub('bd') + ' < fᵧ/γₘ₀', 'ten']] : [] }).svg())),
    ],
  };
  L.ltb = {
    notes: ['The compression flange acts like a column and buckles sideways.', 'The tension flange resists, so the section both moves sideways and twists.', 'Depends on unbraced length, I' + sub('y') + ', torsion and warping stiffness, load position, end restraint.', 'Prevent it: brace the compression flange, use wide flanges or box sections.'],
    beats: [
      beat('Load a long, deep, narrow beam that nothing holds sideways. Watch the *top flange* closely.', 0, (t) => wrap(beam({ defl: 6 * t, cam: { yaw: -24, pitch: 34 } }).svg())),
      beat('The squeezed top flange *bows sideways*, while the stretched bottom flange tries to stay straight. So the beam *moves sideways and twists* at the same time.', 1, (t) => wrap(beam({ sway: 70 * t, twist: .6 * t, defl: 6, cam: { yaw: -24, pitch: 34 } }).svg())),
      beat('A *longer* unbraced span, a *narrower* flange, or a load placed on *top* of the beam all make it worse.', 2, (t) => wrap(beam({ L: lerp(600, 760, t), sway: 80, twist: .7, defl: 6, cam: { yaw: -24, pitch: 34 } }).svg())),
      beat('The cure is simple: *brace the top flange*, for example with a slab or cross beams, and the twisting cannot start.', 3, (t) => wrap(beam({ sway: 70 * (1 - t), twist: .6 * (1 - t), slab: t, cam: { yaw: -24, pitch: 34 } }).svg())),
    ],
  };
  L.classes = {
    notes: ['Plastic: b/t' + sub('f') + ' ≤ 9.4ε and d/t' + sub('w') + ' ≤ 84ε — whole section can yield, full M' + sub('p') + '.', 'Compact ≤ 10.5ε / 105ε; semi-compact ≤ 15.7ε / 126ε (IS 800 Table 2).', 'Plastic/compact: β' + sub('b') + ' = 1 (use Z' + sub('p') + '); semi-compact: β' + sub('b') + ' = Z' + sub('e') + '/Z' + sub('p') + '.', 'Shape factor Z' + sub('p') + '/Z' + sub('e') + ' ≈ 1.14 for I-sections.'],
    beats: [
      beat('As the moment grows, the *outer fibres* (the flanges) yield first.', 0, (t) => { const S = scene({ bounds: [[-20, -90, -90], [320, 90, 90]] }); S.extrudeX(PROF.I(140, 100, 14, 9), 0, 300, 'steel'); S.box(0, 300, -50, 50, 56, 70, t > .3 ? 'weld' : 'steel', { layer: 1 }); S.box(0, 300, -50, 50, -70, -56, t > .3 ? 'weld' : 'steel', { layer: 1 }); return wrap(S.svg()); }),
      beat('If the flanges and web are *thick enough*, the yielding spreads through the *whole* section without anything wrinkling. That is a *plastic* section.', 0, (t) => { const S = scene({ bounds: [[-20, -90, -90], [320, 90, 90]] }); S.extrudeX(PROF.I(140, 100, 14, 9), 0, 300, t > .5 ? 'weld' : 'steel'); return wrap(S.svg()); }, EQ(`b ÷ t${sub('f')} ≤ 9.4ε ;  d ÷ t${sub('w')} ≤ 84ε`, [['b ÷ t' + sub('f'), 'how wide and thin each half-flange is'], ['d ÷ t' + sub('w'), 'how deep and thin the web is'], ['ε', '√(250/f' + sub('y') + ') = 1 for Fe 410']], 'In plain words: a thin wide plate wrinkles when squeezed. If the plates are stocky enough, the steel can yield fully before wrinkling, so the beam reaches its plastic moment.')),
      beat('A plastic section carries its *plastic moment*, about *14 % more* than the moment at first yield. That bonus is the *shape factor*.', 2, (t) => { const S = scene({ bounds: [[-20, -90, -90], [320, 90, 90]] }); S.extrudeX(PROF.I(140, 100, 14, 9), 0, 300, 'weld'); if (t > .3) S.label([150, 0, 100], 'Z' + sub('p') + ' ≈ 1.14 Z' + sub('e'), 'acc', { w: 130 }); return wrap(S.svg()); }, EQ(`M${sub('p')} = Z${sub('p')} × f${sub('y')}`, [['Z' + sub('e'), 'elastic modulus: only the outer fibres at f' + sub('y')], ['Z' + sub('p'), 'plastic modulus: every fibre at f' + sub('y')]], 'In plain words: at first yield only the edges are working hard. When everything is yielded, the beam takes about 14 % more moment.')),
    ],
  };
  L.compound = {
    notes: ['Simple beam: one rolled section (ISLB / ISMB / ISWB).', 'Compound beam: rolled section + cover plates on the flanges (or two beams side by side).', 'Used when the moment exceeds the largest rolled section or depth is limited; plates can be curtailed.'],
    beats: [
      beat('A *simple beam* is just one rolled I-section.', 0, (t) => { const S = scene({ bounds: [[-20, -90, -100], [620, 90, 100]] }); S.extrudeX(PROF.I(140, 90, 12, 8), 0, 600 * t + .1, 'steel'); return wrap(S.svg()); }),
      beat('When it is not strong enough, *cover plates* are welded to the flanges. Steel far from the centre adds a lot of bending strength.', 1, (t) => { const S = scene({ bounds: [[-20, -90, -100], [620, 90, 120]] }); S.extrudeX(PROF.I(140, 90, 12, 8), 0, 600, 'steel'); S.box(100, 500, -60, 60, 70 + 60 * (1 - t), 84 + 60 * (1 - t), 'plate', { layer: 1 }); S.box(100, 500, -60, 60, -84 - 60 * (1 - t), -70 - 60 * (1 - t), 'plate'); return wrap(S.svg()); }),
      beat('The plates are only needed where the moment is large, near *mid-span*, so they can stop short of the supports (curtailment).', 2, (t) => { const S = scene({ bounds: [[-20, -90, -100], [620, 90, 120]] }); S.extrudeX(PROF.I(140, 90, 12, 8), 0, 600, 'steel'); S.box(100, 500, -60, 60, 70, 84, 'plate', { layer: 1 }); if (t > .3) S.label([300, 0, 110], 'plates only where M is large', 'acc'); return wrap(S.svg()); }),
    ],
  };

  /* ================================================================ MODULE 5 */
  L.tclass = {
    notes: ['Group A: E > 12.6 kN/mm², f' + sub('b') + ' > 18 N/mm² (IS 883 cl 5.1.1).', 'Group B: E 9.8–12.6 kN/mm², f' + sub('b') + ' 12–18 N/mm².', 'Group C: E 5.6–9.8 kN/mm², f' + sub('b') + ' 8.5–12 N/mm².', 'Grade: Select ×1.16, Grade I ×1, Grade II ×0.84. Location: inside, outside ×5/6, wet ×2/3.', 'Durability class I/II/III; treatability a–e; seasoning A/B/C.'],
    beats: [['A', 18, 12.6, 0, 'IS 883 sorts timber into three *strength groups*. *Group A* is the strongest: bending stress above *18 N/mm²* and stiffness above *12.6 kN/mm²*.'], ['B', 12, 9.8, 1, '*Group B* is in the middle: bending *12 to 18*, stiffness *9.8 to 12.6*. Teak and many common woods fall here.'], ['C', 8.5, 5.6, 2, '*Group C* is the weakest: bending *8.5 to 12*. Deodar, for example, is in Group C by its stiffness.']].map(([g, fb, e, ni, say], k) => beat(say, ni, (t) => { const S = scene({ yaw: -28, pitch: 24, bounds: [[-30, -60, -10], [700, 60, 240]] }); [[18, 'A'], [12, 'B'], [8.5, 'C']].forEach(([v, n], i) => { const h = v * 11 * (i < k ? 1 : i === k ? t : 0) + 0.1; S.box(i * 240, i * 240 + 120, -50, 50, 0, h, i === k ? 'timber' : 'gusset'); if (i <= k && (i < k || t > .6)) S.label([i * 240 + 60, 0, h + 30], 'Group ' + n + ': f' + sub('b') + ' ' + v, i === k ? 'load' : '', { w: 130 }); }); return wrap(S.svg()); })).concat([beat('Pieces are also *graded* by defects like knots: Select, Grade I and Grade II. And timber used *outside* or in *wet* places is weaker, so its stresses are reduced to 5/6 and 2/3.', 3, (t) => { const S = scene({ bounds: [[-30, -60, -40], [700, 60, 120]] }); [['inside × 1', 1], ['outside × 5/6', .83], ['wet × 2/3', .67]].forEach(([n, f], i) => { S.box(i * 240, i * 240 + 160, -40, 40, 0, 60 * (1 - (1 - f) * t), 'timber'); S.label([i * 240 + 80, 0, 100], n, 'acc'); }); return wrap(S.svg()); }), beat('Finally, timber is classed by *durability* (how long it lasts in the ground), *treatability* (how well preservative soaks in) and how easily it *seasons* without cracking.', 4, (t) => { const S = scene({ bounds: [[-30, -60, -40], [700, 60, 120]] }); ['durability I–III', 'treatability a–e', 'seasoning A–C'].forEach((n, i) => { S.box(i * 240, i * 240 + 160, -40, 40, 0, 50, 'timber', { op: i / 3 < t ? 1 : .3 }); S.label([i * 240 + 80, 0, 90], n, 'acc'); }); return wrap(S.svg()); })]),
  };
  const tBeam = (o) => { o = Object.assign({ L: 600, b: 60, d: 120, defl: 0, slide: 0, crush: 0, udl: 1, plate: 0, tags: [] }, o); const S = scene({ bounds: [[-60, -90, -150], [o.L + 60, 90, 130]] }); S.box(-50, 40, -60, 60, -o.d / 2 - 100, -o.d / 2, 'conc'); S.box(o.L - 40, o.L + 50, -60, 60, -o.d / 2 - 100, -o.d / 2, 'conc');
    if (o.slide > 0.01) { S.extrudeX(PROF.rect(o.b, o.d / 2), 0, o.L, 'timber', { z: o.d / 4, xform: (x) => ({ dz: -o.defl * sin(PI * x / o.L), dy: 0 }), n: 24 }); S.extrudeX(PROF.rect(o.b, o.d / 2), 0, o.L, 'timber', { z: -o.d / 4, xform: (x) => ({ dz: -o.defl * sin(PI * x / o.L), dy: 0 }), n: 24 }); S.box(-o.slide * 20, 0, -o.b / 2, o.b / 2, 0, o.d / 2, 'red', { layer: 1 }); S.box(o.L, o.L + o.slide * 20, -o.b / 2, o.b / 2, 0, o.d / 2, 'red', { layer: 1 }); }
    else S.extrudeX(PROF.rect(o.b, o.d), 0, o.L, 'timber', { xform: (x) => ({ dz: -o.defl * sin(PI * x / o.L) }), n: 24 });
    if (o.crush > 0.01) { S.box(-10, 40, -o.b / 2, o.b / 2, -o.d / 2 - .5, -o.d / 2 + 14 * o.crush, 'red', { layer: 2 }); }
    if (o.udl) for (let i = 0; i <= 8; i++) { const x = o.L * i / 8; S.arrow([x, 0, o.d / 2 + 70], [x, 0, o.d / 2 + 6 - o.defl * sin(PI * x / o.L)], 'load'); }
    o.tags.forEach(([p, s, c]) => S.label(p, s, c)); return wrap(S.svg()); };
  L.wsm = {
    notes: ['Working stress method: actual stress under service load ≤ permissible stress.', 'Permissible stress = material strength ÷ factor of safety (IS 883 Table 1 / Table 3).', 'Modified for grade, slope of grain (K₁), load duration (K₂: wind/EQ ×1.33), form factor, bearing length.'],
    beats: [
      beat('Timber is designed by the *working stress method*. We use the *real* load, with no 1.5 factor, and find the actual stress in the wood.', 0, (t) => tBeam({ defl: 10 * t })),
      beat('That stress must stay below a *permissible stress*, which already has the safety margin built in. IS 883 lists it for every species.', 1, (t) => tBeam({ defl: 10, tags: t > .3 ? [[[300, 0, 110], 'f = M/Z ≤ f' + sub('b'), 'acc']] : [] }), EQ(`f = M ÷ Z  ≤  f${sub('b')}`, [['M', 'bending moment from the real load'], ['Z', 'section modulus: b d² ÷ 6 for a rectangle'], ['f' + sub('b'), 'permissible bending stress from IS 883']], 'In plain words: a deeper beam has a much bigger Z (depth is squared), so the same moment causes a much smaller stress.')),
      beat('The permissible stress is *adjusted*: up for short loads like wind (×1.33), down for sloping grain, wet use or deep beams.', 2, (t) => tBeam({ defl: 10, tags: t > .3 ? [[[300, 0, 110], 'wind ×1.33 · wet ×2/3', 'load']] : [] })),
    ],
  };
  L.tbeam = {
    notes: ['Effective span = clear span + bearing (centre to centre of bearings).', 'Bending: f = M/Z ≤ f' + sub('b') + ' × K₆ (form factor for D > 300 mm).', 'Horizontal shear: H = 3V/(2bD) ≤ permissible; V = (W/2)(1 − 2D/L) for a UDL.', 'Bearing: length ≥ R/(b f' + sub('c⊥') + '), at least 75 mm.', 'Deflection ≤ L/240 (L/360 with brittle finishes).'],
    beats: [
      beat('A timber beam is checked four ways. First, *bending*: the wood fibres at the top are squeezed and at the bottom stretched.', 1, (t) => tBeam({ defl: 14 * t }), EQ(`Z = b × d² ÷ 6`, [['b', 'width'], ['d²', 'depth squared: doubling the depth makes it four times stronger']], 'In plain words: always make timber beams deep and narrow, never wide and flat.')),
      beat('Second, *horizontal shear*: the layers of wood try to *slide over each other* near the supports, like the pages of a bent book.', 2, (t) => tBeam({ defl: 14, slide: t, tags: t > .5 ? [[[300, 0, 110], 'layers slide', 'ten']] : [] }), EQ(`H = 3V ÷ (2 b D)`, [['V', 'shear force near the support'], ['b D', 'area of the beam'], ['3 ÷ 2', 'shear is 1.5 times the average at the middle of a rectangular section']], 'In plain words: timber splits easily along its grain, so this check often decides the size of short, heavily loaded beams.')),
      beat('Third, *bearing*: at the supports the beam presses on the wall *across the grain*, where wood is soft. The bearing must be long enough not to crush it.', 3, (t) => tBeam({ defl: 6, crush: t, tags: t > .5 ? [[[40, 0, -100], 'crushing across grain', 'ten']] : [] })),
      beat('Fourth, *deflection*: the beam must not sag more than *span ÷ 240*. Wood is much less stiff than steel, so this often controls long spans.', 4, (t) => tBeam({ defl: 30 * t, tags: t > .5 ? [[[300, 0, -150], 'δ ≤ L/240', 'acc']] : [] }), EQ(`δ = 5 w L⁴ ÷ (384 E I)`, [['L⁴', 'span to the fourth power: a span 20 % longer sags about twice as much'], ['E I', 'stiffness of the wood × stiffness of the shape']], 'In plain words: sag grows very fast with span, so long timber beams are usually decided by deflection, not strength.')),
      beat('And the *effective span* is measured *centre to centre of the bearings*, slightly longer than the clear opening.', 0, (t) => tBeam({ tags: t > .3 ? [[[300, 0, -150], 'L' + sub('e') + ' = clear span + bearing', 'acc']] : [] })),
    ],
  };
  const flitchScene = (o) => { o = Object.assign({ gap: 0, kind: 'sand', wide: 0, bolts: 1 }, o); const S = scene({ yaw: -52, pitch: 22, bounds: [[-30, -150, -130], [520, 150, 130]] }); const g = o.gap * 60;
    if (o.kind === 'sand') { S.box(0, 500, -70 - g, -6 - g, -100, 100, 'timber'); S.box(0, 500, -6, 6, -100, 100, 'steel'); S.box(0, 500, 6 + g, 70 + g, -100, 100, 'timber'); if (o.bolts) [100, 250, 400].forEach((x) => { S.bar([x, -90, 0], [x, 90, 0], 10, 10, 'bolt', { layer: 2 }); }); }
    else { S.box(0, 500, -40, 40, -100, 100, 'timber'); const wd = lerp(80, 80 * 4, o.wide); S.box(0, 500, -wd / 2, wd / 2, -110 - g, -100 - g, 'steel'); }
    return S; };
  L.flitch = {
    notes: ['Flitched beam: timber and steel plates bolted together so they bend as one.', 'Types: plate sandwiched between timbers; timber between plates; plates top/bottom; plate at bottom only.', 'Same strain at the same level → steel stress = m × timber stress, m = E' + sub('s') + '/E' + sub('w') + '.', 'Analyse by the equivalent (transformed) section: steel width × m.'],
    beats: [
      beat('A *flitched beam* is timber with a *steel plate* bolted in. Here the plate is *sandwiched* between two timber pieces.', 1, (t) => wrap(flitchScene({ gap: 1 - t, bolts: t > .8 }).svg())),
      beat('The bolts make them *bend together*, so at any height the steel and timber *stretch the same amount*.', 2, (t) => wrap(flitchScene({ bolts: 1 }).svg())),
      beat('But steel is about *15 to 20 times stiffer*, so for the same stretch it carries *15 to 20 times more stress*. The steel does most of the work.', 2, (t) => wrap(flitchScene({ bolts: 1 }).label([250, 0, 130], 'stress in steel = m × stress in wood', 'acc', { w: 320 }).svg()), EQ(`f${sub('steel')} = m × f${sub('timber')}`, [['m', 'E' + sub('steel') + ' ÷ E' + sub('timber') + ', the modular ratio, about 15–20']], 'In plain words: stiffer material + same stretch = more stress. That is why a thin steel plate adds so much strength.')),
      beat('To calculate it, we pretend the steel plate is *m times wider* and made of wood. Then the whole thing is one material and the usual beam formula works.', 3, (t) => wrap(flitchScene({ kind: 'bottom', wide: t }).svg())),
    ],
  };
  const tCols = (hi, t) => { const S = scene({ yaw: -20, pitch: 14, bounds: [[-120, -80, -40], [720, 80, 520]] }); [[180, 110, 0], [330, 80, 25], [480, 50, 60]].forEach(([h, w, a], i) => { column({ S, x: i * 300, Hc: h, prof: PROF.rect(w, w), mat: i === hi ? 'timber' : 'gusset', amp: i === hi ? a * t : a, squash: i === 0 && hi === 0 ? .5 * t : 0, ends: ['pin', 'pin'] }); }); return wrap(S.svg()); };
  L.tcol = {
    notes: ['Short: S/d ≤ 11 → crushes; f' + sub('c') + ' = f' + sub('c∥') + '.', 'Intermediate: 11 < S/d ≤ K₈ → f' + sub('c') + ' = f' + sub('c∥') + '[1 − ⅓(S/(K₈d))⁴].', 'Long: S/d > K₈ → buckles; f' + sub('c') + ' = 0.329E/(S/d)²; S/d ≤ 50.', 'K₈ = 0.584√(E/f' + sub('c∥') + ') as printed in IS 883:1994 (0.702 in textbooks).'],
    beats: [
      beat('For timber columns, IS 883 looks at *S ÷ d*: the length divided by the *smaller side*. A *short* post, S/d up to 11, simply *crushes*.', 0, (t) => tCols(0, t), EQ(`short:  f${sub('c')} = f${sub('c∥')}`, [['f' + sub('c∥'), 'permissible stress along the grain from IS 883']], 'In plain words: if the post is stubby, it cannot bow, so the full crushing strength of the wood is used.')),
      beat('An *intermediate* column bows a little before it crushes, so its stress is *reduced* by a smooth formula.', 1, (t) => tCols(1, t), EQ(`f${sub('c')} = f${sub('c∥')} × [1 − ⅓ × (S ÷ K₈d)⁴]`, [['S ÷ K₈d', 'how slender it is compared with the limit K₈'], ['⁴', 'the reduction is tiny at first and grows quickly near K₈']], 'In plain words: a bit of slenderness costs little, a lot of slenderness costs a lot.')),
      beat('A *long* column *buckles* like a long steel column. Its stress depends on stiffness E, not crushing strength. And S/d may never exceed *50*.', 2, (t) => tCols(2, t), EQ(`f${sub('c')} = 0.329 × E ÷ (S ÷ d)²`, [['E', 'stiffness of the wood'], ['(S ÷ d)²', 'twice as slender → one quarter the stress']], 'In plain words: the same Euler idea as steel columns, with a safety factor built into 0.329.')),
    ],
  };

  /* problem-based worked examples (2-D, from the solver) */
  const fromProblem = (gen, preset) => { const def = window.PROBLEMS[gen]; const pr = window.makeProblem(gen, def.presets[preset].params); return { notes: pr.steps.map((s) => s.t.replace(/<[^>]+>/g, '')), beats: pr.steps.map((s, i) => beat((s.say ? s.say + ' ' : '') + (s.why || '').replace(/<(?!\/?(sub|sup|b)>)[^>]+>/g, ''), i, () => window.Stage.draw(pr.scene, s.vis), s.eq && s.eq.length ? { f: s.eq[0][0], parts: s.eq.map((e) => [e[0], (e[1] ? e[1] + ' = ' : '') + e[2]]), why: '' } : null, { plain: true })) }; };
  L.tdesign = () => fromProblem('m2-design-bolted', 0);
  L.strutangle = () => fromProblem('m3-strut', 0);
  L.bdesign = () => fromProblem('m4-beam', 0);

  window.LESSONS = L;
})();
