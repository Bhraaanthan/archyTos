/* =====================================================================
   Problem generators for every repeating KTU AET301 question family.
   make(params) → { scene, answers, steps, data }
   steps: { t, say, why, eq: [[formula, substitution, result]], vis }
   All numbers come from engine.js (IS 800:2007, SP 6(1):1964, IS 883:1994).
   ===================================================================== */
(function () {
  'use strict';
  const T = window.TOS5, f = (x, d = 2) => T.fmt(x, d);
  const trim = (x) => String(+(+x).toFixed(3));
  const g = (x, u) => `<b class="g">${typeof x === 'number' ? trim(x) : x}${u ? ' ' + u : ''}</b>`;
  const c = (x, u, d) => `<b class="c">${typeof x === 'number' ? f(x, d === undefined ? 2 : d) : x}${u ? ' ' + u : ''}</b>`;
  const A = (x, u, d) => `<b class="ans">${typeof x === 'number' ? f(x, d === undefined ? 2 : d) : x}${u ? ' ' + u : ''}</b>`;
  const ans = (id, label, unit, value, extra) => Object.assign({ id, label, unit, value, tolRel: 0.02, tolAbs: 0.05 }, extra || {});
  const rnd = { int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)), step: (a, b, s) => +(a + s * Math.floor(Math.random() * (Math.round((b - a) / s) + 1))).toFixed(3), pick: (arr) => arr[Math.floor(Math.random() * arr.length)] };
  const S = T.STEEL, Gm = T.G;
  const P = {};
  const sqrt3 = '√3';

  /* ================================================================ MODULE 1 */
  P['m1-lap'] = {
    module: 1, title: 'Design a bolted lap joint', method: 'IS 800 cl 10.3 · bearing type bolts',
    presets: [
      { label: 'KTU Dec 2023 · Q6', params: { b: 300, t1: 16, t2: 16, d: 20, grade: '4.6', load: 375, factored: false } },
      { label: 'KTU Jun 2024 · Q6', params: { b: 160, t1: 12, t2: 10, d: 20, grade: '4.6', load: 100, factored: false, assumeD: true } },
      { label: 'KTU May 2025 · Q6', params: { b: 120, t1: 16, t2: 12, d: 20, grade: '4.6', load: 160, factored: true, assumeD: true } },
    ],
    random: () => ({ b: rnd.pick([150, 180, 200, 240, 300]), t1: rnd.pick([10, 12, 16]), t2: rnd.pick([8, 10, 12]), d: rnd.pick([16, 20]), grade: '4.6', load: rnd.step(80, 300, 10), factored: rnd.pick([true, false]) }),
    statement: (p) => `Design a lap joint between two plates of width ${g(p.b, 'mm')}, thickness ${g(p.t1, 'mm')} and ${g(p.t2, 'mm')}, to transfer a ${p.factored ? 'factored (design)' : 'working (service)'} load of ${g(p.load, 'kN')}. Plates are Fe 410. Use ${g(p.d, 'mm')} diameter bolts of grade ${g(p.grade)}${p.assumeD ? ' <span class="muted small">(bolt size not given in the paper: assumed)</span>' : ''}.`,
    make(p) {
      const Pu = p.factored ? p.load : 1.5 * p.load;
      const r = T.lapJoint({ b: p.b, t1: p.t1, t2: p.t2, d: p.d, grade: p.grade, P: Pu });
      const bt = r.bolt;
      return {
        scene: { kind: 'lap', b: p.b, t1: p.t1, t2: p.t2, d: p.d, m: r.m, rows: r.rows, e: r.det.e, p: r.det.p, P: Pu },
        data: [['Fe 410', 'f<sub>y</sub> = 250, f<sub>u</sub> = 410 N/mm²'], [`Bolt ${p.grade}`, `f<sub>ub</sub> = ${bt.fub} N/mm²`], ['γ<sub>mb</sub>, γ<sub>m0</sub>, γ<sub>m1</sub>', '1.25, 1.10, 1.25 (IS 800 Table 5)']],
        answers: [
          ans('vs', 'Shear strength of one bolt V<sub>dsb</sub>', 'kN', bt.Vdsb),
          ans('vb', 'Bearing strength of one bolt V<sub>dpb</sub>', 'kN', bt.Vdpb),
          ans('n', 'Number of bolts required', 'nos', r.n, { tolRel: 0, tolAbs: 0.01, integer: true }),
          ans('eff', 'Efficiency of the joint', '%', r.eff, { tolRel: 0.03 }),
        ],
        steps: [
          { t: 'Factored load', say: 'IS 800 is a limit state code: design for the factored load.', why: 'Bolts are checked against their design strength, which already has the material safety factor γmb. The load gets its own factor γf = 1.5.', eq: [[p.factored ? 'Given load is already factored' : 'P<sub>u</sub> = 1.5 × working load', p.factored ? '' : `1.5 × ${g(p.load)}`, A(Pu, 'kN')]], vis: { load: true } },
          { t: 'Hole size, edge distance and pitch', say: 'Fix the bolt spacing first; the bearing strength depends on it.', why: 'IS 800 cl 10.2: pitch ≥ 2.5d, edge/end distance ≥ 1.5d₀ (machine-cut edges). Too close and the plate tears out in front of the bolt.', eq: [['d₀ = d + 2 (Table 19)', `${g(p.d)} + 2`, c(r.det.d0, 'mm', 0)], ['e ≥ 1.5 d₀ → adopt', `1.5 × ${c(r.det.d0, '', 0)} = ${f(1.5 * r.det.d0, 1)}`, c(r.det.e, 'mm', 0)], ['p ≥ 2.5 d → adopt', `2.5 × ${g(p.d)} = ${f(2.5 * p.d, 1)}`, c(r.det.p, 'mm', 0)]], vis: { dims: true } },
          { t: 'Shear strength of one bolt (single shear)', say: 'In a lap joint each bolt is cut by one plane: single shear. Threads are assumed in the shear plane.', why: 'Lap joint = 1 shear plane per bolt. Net tensile stress area A<sub>nb</sub> = 0.78 πd²/4 because the threads may cross the plane.', eq: [['A<sub>nb</sub> = 0.78 × πd²/4', `0.78 × π × ${g(p.d)}²/4`, c(bt.Anb, 'mm²', 1)], [`V<sub>dsb</sub> = f<sub>ub</sub>·n<sub>n</sub>·A<sub>nb</sub> / (${sqrt3} γ<sub>mb</sub>)`, `${g(bt.fub)} × 1 × ${c(bt.Anb, '', 1)} / (${sqrt3} × 1.25)`, A(bt.Vdsb, 'kN')]], vis: { hl: 'shear' } },
          { t: 'Bearing strength of one bolt', say: 'The bolt can also crush the thinner plate around the hole.', why: 'Bearing is checked on the thinner plate (it crushes first). k<sub>b</sub> is the smallest of e/3d₀, p/3d₀ − 0.25, f<sub>ub</sub>/f<sub>u</sub> and 1.', eq: [['k<sub>b</sub> = min(e/3d₀, p/3d₀ − 0.25, f<sub>ub</sub>/f<sub>u</sub>, 1)', `min(${f(bt.kbParts.e, 3)}, ${f(bt.kbParts.p, 3)}, ${f(bt.kbParts.f, 3)}, 1)`, c(bt.kb, '', 3)], ['V<sub>dpb</sub> = 2.5 k<sub>b</sub> d t f<sub>u</sub> / γ<sub>mb</sub>', `2.5 × ${c(bt.kb, '', 3)} × ${g(p.d)} × ${g(r.t)} × 410 / 1.25`, A(bt.Vdpb, 'kN')]], vis: { hl: 'bearing' } },
          { t: 'Bolt value and number of bolts', say: 'The bolt value is the smaller of shear and bearing.', why: 'A bolt fails by whichever mode is weaker, so the joint is designed with the minimum.', eq: [['Bolt value = min(V<sub>dsb</sub>, V<sub>dpb</sub>)', `min(${c(bt.Vdsb)}, ${c(bt.Vdpb)})`, c(bt.value, 'kN')], ['n = P<sub>u</sub> / bolt value', `${c(Pu)} / ${c(bt.value)} = ${f(Pu / bt.value, 2)}`, A(r.n, 'bolts', 0)]], vis: { count: true } },
          { t: 'Arrange the bolts', say: `Across the ${p.b} mm width only ${r.perRow} bolt${r.perRow > 1 ? 's' : ''} fit at this pitch and edge distance.`, why: 'Number per row = (b − 2e)/p + 1. Rows = n ÷ bolts per row (rounded up). More rows across the load = shorter joint.', eq: [['Bolts per row = (b − 2e)/p + 1', `(${g(p.b)} − 2×${c(r.det.e, '', 0)})/${c(r.det.p, '', 0)} + 1`, c(r.perRow, '', 0)], ['Provide', `${r.rows} row${r.rows > 1 ? 's' : ''} × ${r.m}`, A(r.nProv, 'bolts', 0)]], vis: { count: true, dims: true } },
          { t: 'Efficiency of the joint', say: 'Compare the joint with a solid plate.', why: 'The plate is weakest across the first row of holes (net section). Efficiency = joint strength ÷ design strength of the solid plate.', eq: [['T<sub>dn</sub> = 0.9 (b − n<sub>r</sub>d₀) t f<sub>u</sub>/γ<sub>m1</sub>', `0.9 × (${g(p.b)} − ${r.m}×${c(r.det.d0, '', 0)}) × ${g(r.t)} × 410/1.25`, c(r.Tdn, 'kN')], ['Bolts: n × bolt value', `${r.nProv} × ${c(bt.value)}`, c(r.nProv * bt.value, 'kN')], ['T<sub>dg</sub> (solid plate) = b t f<sub>y</sub>/γ<sub>m0</sub>', `${g(p.b)} × ${g(r.t)} × 250/1.1`, c(r.Tdg, 'kN')], ['η = min(bolts, T<sub>dn</sub>) / T<sub>dg</sub>', `${c(r.joint)} / ${c(r.Tdg)}`, A(r.eff, '%', 1)]], vis: { hl: 'net' } },
        ],
      };
    },
  };

  P['m1-strength'] = {
    module: 1, title: 'Strength & efficiency of a bolted joint', method: 'IS 800 cl 10.3, 6.3',
    presets: [{ label: 'KTU Nov 2025 · Q6 (figure)', params: { b: 300, t: 12, d: 20, cols: 2, rowsAcross: 3, e: 50, p: 100 } }],
    random: () => ({ b: rnd.pick([200, 240, 300]), t: rnd.pick([10, 12, 16]), d: rnd.pick([16, 20]), cols: rnd.pick([2, 3]), rowsAcross: rnd.pick([2, 3]), e: 50, p: rnd.pick([60, 80, 100]) }),
    statement: (p) => `Determine the strength and efficiency of the bolted lap joint: ${g(p.rowsAcross * p.cols)} bolts (${g(p.cols)} lines of ${g(p.rowsAcross)}), ${g(p.d, 'mm')} diameter grade 4.6, in plates ${g(p.b, 'mm')} wide and ${g(p.t, 'mm')} thick, Fe 410. End distance ${g(p.e, 'mm')}, pitch ${g(p.p, 'mm')}.`,
    make(p) {
      const r = T.jointStrength({ b: p.b, t: p.t, d: p.d, nb: p.cols * p.rowsAcross, rowsAcross: p.rowsAcross, e: p.e, p: p.p });
      const bt = r.bolt;
      return {
        scene: { kind: 'lap', b: p.b, t1: p.t, t2: p.t, d: p.d, m: p.rowsAcross, rows: p.cols, e: p.e, p: p.p, P: r.joint },
        data: [['Plate', `${p.b} × ${p.t} mm, Fe 410`], ['Bolt', `M${p.d}, grade 4.6, d₀ = ${bt.d0} mm`]],
        answers: [
          ans('vs', 'V<sub>dsb</sub> (one bolt, single shear)', 'kN', bt.Vdsb),
          ans('vb', 'V<sub>dpb</sub> (one bolt, bearing)', 'kN', bt.Vdpb),
          ans('j', 'Strength of the joint', 'kN', r.joint),
          ans('eff', 'Efficiency', '%', r.eff, { tolRel: 0.03, alt: [r.effAlt] }),
        ],
        steps: [
          { t: 'Shear strength of one bolt', say: 'Lap joint → each bolt is in single shear.', why: 'One shear plane per bolt between the two plates.', eq: [[`V<sub>dsb</sub> = 400 × 0.78π${'d²'}/4 / (${sqrt3} × 1.25)`, `400 × ${c(bt.Anb, '', 1)} / 2.165`, A(bt.Vdsb, 'kN')]], vis: { hl: 'shear' } },
          { t: 'Bearing strength', say: 'k<sub>b</sub> uses the actual end distance and pitch from the drawing.', why: 'Larger end distance and pitch → the plate in front of the bolt is stronger → bigger k<sub>b</sub> (capped at 1 and f<sub>ub</sub>/f<sub>u</sub>).', eq: [['k<sub>b</sub>', `min(${f(bt.kbParts.e, 3)}, ${f(bt.kbParts.p, 3)}, ${f(bt.kbParts.f, 3)}, 1)`, c(bt.kb, '', 3)], ['V<sub>dpb</sub> = 2.5 k<sub>b</sub> d t f<sub>u</sub>/γ<sub>mb</sub>', `2.5 × ${c(bt.kb, '', 3)} × ${g(p.d)} × ${g(p.t)} × 410/1.25`, A(bt.Vdpb, 'kN')]], vis: { hl: 'bearing' } },
          { t: 'Strength of the bolt group', say: '', why: 'All bolts share the load equally in a short joint.', eq: [['n × bolt value', `${p.cols * p.rowsAcross} × ${c(bt.value)}`, c(r.boltsT, 'kN')]], vis: { count: true } },
          { t: 'Strength of the plate', say: 'The plate is weakest through the first row of holes.', why: 'Rupture of the net section (0.9 A<sub>n</sub> f<sub>u</sub>/γ<sub>m1</sub>) and yielding of the gross section (A<sub>g</sub> f<sub>y</sub>/γ<sub>m0</sub>) are both checked.', eq: [['A<sub>n</sub> = (b − n d₀) t', `(${g(p.b)} − ${p.rowsAcross}×${bt.d0}) × ${g(p.t)}`, c(r.An, 'mm²', 0)], ['T<sub>dn</sub>', `0.9 × ${c(r.An, '', 0)} × 410/1.25`, c(r.Tdn, 'kN')], ['T<sub>dg</sub>', `${g(p.b)} × ${g(p.t)} × 250/1.1`, c(r.Tdg, 'kN')]], vis: { hl: 'net' } },
          { t: 'Strength and efficiency', say: 'The joint is as strong as its weakest part.', why: 'Efficiency compares the joint with the solid plate (gross yielding). Some books divide by 0.9 A<sub>g</sub> f<sub>u</sub>/γ<sub>m1</sub> instead; both are accepted here.', eq: [['Joint = min(bolts, T<sub>dn</sub>, T<sub>dg</sub>)', `min(${c(r.boltsT)}, ${c(r.Tdn)}, ${c(r.Tdg)})`, A(r.joint, 'kN')], ['η = joint / T<sub>dg</sub>', `${c(r.joint)} / ${c(r.Tdg)}`, A(r.eff, '%', 1)]], vis: { count: true } },
        ],
      };
    },
  };

  P['m1-butt'] = {
    module: 1, title: 'Single cover butt joint', method: 'IS 800 cl 10.3.3 (incl. packing)',
    presets: [
      { label: 'KTU Nov 2024 · Q7 (bolt strength)', params: { d: 20, tc: 10, ta: 12, tb: 12, P: 0 } },
      { label: 'KTU May 2026 · Q6 (design)', params: { d: 20, tc: 8, ta: 10, tb: 18, P: 180, b: 200, assumeD: true } },
    ],
    random: () => ({ d: rnd.pick([16, 20]), tc: rnd.pick([8, 10]), ta: rnd.pick([10, 12]), tb: rnd.pick([12, 16, 18]), P: rnd.step(100, 250, 10), b: 200 }),
    statement: (p) => p.P ? `Design a single cover butt joint with a cover plate of ${g(p.tc, 'mm')} using ordinary black bolts (${g(p.d, 'mm')}, grade 4.6${p.assumeD ? ', assumed' : ''}) between two plates of width ${g(p.b || 200, 'mm')} and thickness ${g(p.ta, 'mm')} and ${g(p.tb, 'mm')}, to transmit a factored load of ${g(p.P, 'kN')}. Fe 410 plates.` : `Calculate the strength of a ${g(p.d, 'mm')} diameter bolt of grade 4.6 for a single cover butt joint, cover plate ${g(p.tc, 'mm')} thick, main plates ${g(p.ta, 'mm')} thick. Fe 410.`,
    make(p) {
      const r = T.buttJoint({ d: p.d, tc: p.tc, ta: p.ta, tb: p.tb, P: p.P });
      const A1 = r.sideThick, A2 = r.sideThin;
      const answers = [ans('vs', 'V<sub>dsb</sub> (single shear, no packing)', 'kN', A1.Vdsb), ans('vb', `V<sub>dpb</sub> (bearing on ${Math.min(p.tc, r.thick)} mm)`, 'kN', A1.Vdpb), ans('bv', 'Bolt value (thicker plate side)', 'kN', A1.value)];
      if (p.P) { answers.push(ans('n1', 'Bolts on the thicker plate side', 'nos', r.nThick, { tolRel: 0, tolAbs: 0.01 })); if (r.tpk) answers.push(ans('n2', `Bolts through the ${r.tpk} mm packing`, 'nos', r.nThin, { tolRel: 0, tolAbs: 0.01 })); }
      const steps = [
        { t: 'Why a single cover joint is in single shear', say: 'Each plate is bolted to one cover plate: one shear plane per bolt.', why: 'A double cover joint would put each bolt in double shear (two planes) and halve the bolts needed. One cover also bends the joint (eccentric load), which is why it is used only for light loads.', eq: [], vis: { section: true } },
        { t: 'Shear strength of one bolt', say: '', why: 'f<sub>ub</sub> = 400 N/mm² for grade 4.6; threads assumed in the shear plane.', eq: [[`V<sub>dsb</sub> = f<sub>ub</sub> A<sub>nb</sub>/(${sqrt3} γ<sub>mb</sub>)`, `400 × ${c(A1.Anb, '', 1)} / (${sqrt3} × 1.25)`, A(A1.Vdsb, 'kN')]], vis: { hl: 'shear', section: true } },
        { t: 'Bearing strength', say: `Bearing is checked on the thinner of the cover (${p.tc} mm) and the main plate.`, why: 'The thinnest plate the bolt presses against crushes first.', eq: [['k<sub>b</sub> (e = ' + r.det.e + ', p = ' + r.det.p + ')', `min(${f(A1.kbParts.e, 3)}, ${f(A1.kbParts.p, 3)}, ${f(A1.kbParts.f, 3)}, 1)`, c(A1.kb, '', 3)], ['V<sub>dpb</sub>', `2.5 × ${c(A1.kb, '', 3)} × ${g(p.d)} × ${g(Math.min(p.tc, r.thick))} × 410/1.25`, A(A1.Vdpb, 'kN')], ['Bolt value', `min(${c(A1.Vdsb)}, ${c(A1.Vdpb)})`, A(A1.value, 'kN')]], vis: { hl: 'bearing', section: true } },
      ];
      if (p.P) {
        steps.push({ t: 'Bolts on the thicker plate side', say: '', why: 'Each side of the butt must carry the full load into the cover.', eq: [['n = P / bolt value', `${g(p.P)} / ${c(A1.value)}`, A(r.nThick, 'bolts', 0)]], vis: { count: true, section: true } });
        if (r.tpk) steps.push({ t: 'Packing on the thinner plate side', say: `The plates differ by ${r.tpk} mm, so a ${r.tpk} mm packing fills the gap under the cover.`, why: 'IS 800 cl 10.3.3.3: packing thicker than 6 mm bends the bolt, so the shear strength is reduced by β<sub>pk</sub> = 1 − 0.0125 t<sub>pk</sub>.', eq: [['β<sub>pk</sub> = 1 − 0.0125 t<sub>pk</sub>', `1 − 0.0125 × ${c(r.tpk, '', 0)}`, c(A2.bpk, '', 3)], ['V<sub>dsb</sub> × β<sub>pk</sub>', `${c(A1.Vdsb)} × ${c(A2.bpk, '', 3)}`, c(A2.Vdsb)], ['Bolt value', `min(${c(A2.Vdsb)}, ${c(A2.Vdpb)})`, c(A2.value)], ['n', `${g(p.P)} / ${c(A2.value)}`, A(r.nThin, 'bolts', 0)]], vis: { count: true, section: true, packing: true } });
      }
      return { scene: { kind: 'butt', d: p.d, tc: p.tc, ta: p.ta, tb: p.tb, tpk: r.tpk, n1: r.nThick || 2, n2: r.nThin || 2 }, data: [['Bolt', `M${p.d} grade 4.6, d₀ = ${r.det.d0}`], ['Spacing adopted', `e = ${r.det.e}, p = ${r.det.p} mm`]], answers, steps };
    },
  };

  P['m1-weld'] = {
    module: 1, title: 'Fillet weld: angle / flat on a gusset', method: 'IS 800 cl 10.5 · balanced side welds',
    presets: [
      { label: 'KTU Dec 2023 · Q7', params: { sec: 'ISA 75×75×6', P: 100, tg: 8, full: false, assumeTg: true } },
      { label: 'KTU Jun 2024 · Q7', params: { sec: 'ISA 75×75×8', P: 250, tg: 10, full: false } },
      { label: 'KTU Nov 2024 · Q6 (full strength)', params: { sec: 'ISA 65×65×6', P: 0, tg: 8, full: true } },
      { label: 'KTU Nov 2025 · Q7 (flat 100×8)', params: { sec: 'flat', a: 100, t: 8, P: 250, tg: 10, full: false } },
    ],
    random: () => { const s = rnd.pick(['ISA 65×65×6', 'ISA 75×75×6', 'ISA 75×75×8', 'ISA 90×90×8', 'ISA 100×100×8']); return { sec: s, P: rnd.step(80, 260, 10), tg: rnd.pick([8, 10, 12]), full: false }; },
    statement: (p) => p.sec === 'flat' ? `A tie member ${g(p.a + ' × ' + p.t, 'mm')}, designed to transfer a factored axial load of ${g(p.P, 'kN')}, is to be welded to a gusset plate ${g(p.tg, 'mm')} thick with side fillet welds, at a shop. Design the weld and sketch the weld lengths.` : `The tie member of a truss, ${g(p.sec)}, ${p.full ? 'is to be welded to a ' + g(p.tg, 'mm') + ' gusset plate. Design a weld to carry a load equal to the <b>full strength of the member</b>' : 'carries a factored load of ' + g(p.P, 'kN') + ' and is welded to a ' + g(p.tg, 'mm') + ' gusset' + (p.assumeTg ? ' <span class="muted small">(gusset thickness assumed)</span>' : '')}. Shop weld. Design the welded joint.`,
    make(p) {
      const flat = p.sec === 'flat';
      const ang = flat ? null : T.findAngle(p.sec);
      const r = T.weldAngle(flat ? { P: p.P, a: p.a, t: p.t, tg: p.tg, flat: true } : { P: p.P, a: ang.a, t: ang.t, tg: p.tg, Cx: ang.Cx, A: ang.A, fullStrength: p.full });
      const answers = [ans('s', 'Size of weld adopted s', 'mm', r.s, { tolAbs: 0.01, tolRel: 0 }), ans('q', 'Strength of weld per mm length', 'N/mm', r.q), ans('Lw', 'Total effective length required', 'mm', r.Lw), ans('L1', 'Length at the heel side (near the centroid)', 'mm', r.L1), ans('L2', 'Length at the toe side', 'mm', r.L2)];
      if (p.full) answers.unshift(ans('Pf', 'Full strength of member (A<sub>g</sub>f<sub>y</sub>/γ<sub>m0</sub>)', 'kN', r.full));
      const steps = [];
      if (p.full) steps.push({ t: 'Load = full strength of the angle', say: 'Design the weld so that the member, not the weld, is the weakest link.', why: 'Full-strength welds make sure the joint never governs: yielding of the gross area is the member\'s design strength.', eq: [['T<sub>dg</sub> = A<sub>g</sub> f<sub>y</sub>/γ<sub>m0</sub>', `${g(ang.A)} × 250 / 1.1`, A(r.full, 'kN')]], vis: {} });
      steps.push(
        { t: 'Choose the weld size', say: 'The size is limited both ways.', why: `Minimum size (IS 800 Table 21) depends on the thicker part (${r.tThick} mm → ${r.sMinRaw} mm) to avoid cracking from fast cooling; maximum is ${flat ? 't − 1.5 for a square edge' : '¾ of the thickness at the rounded toe of an angle'} so the edge is not melted away.`, eq: [['s<sub>min</sub> (Table 21)', `thicker part ${c(r.tThick, 'mm', 0)}`, c(r.sMin, 'mm', 1)], [flat ? 's<sub>max</sub> = t − 1.5' : 's<sub>max</sub> = ¾ t', flat ? `${g(p.t)} − 1.5` : `0.75 × ${g(ang.t)}`, c(r.sMax, 'mm', 1)], ['Adopt', '', A(r.s, 'mm', 1)]], vis: { size: true } },
        { t: 'Strength of the weld per mm', say: 'Only the throat (0.7 s) carries the stress, in shear.', why: `Design strength of a fillet weld f<sub>wd</sub> = f<sub>u</sub>/(${sqrt3} γ<sub>mw</sub>), γ<sub>mw</sub> = 1.25 for shop welds (1.5 at site).`, eq: [[`f<sub>wd</sub> = 410/(${sqrt3} × 1.25)`, '', c(r.fwd, 'N/mm²')], ['q = 0.7 s × f<sub>wd</sub>', `0.7 × ${c(r.s, '', 1)} × ${c(r.fwd)}`, A(r.q, 'N/mm')]], vis: { throat: true } },
        { t: 'Total length of weld', say: '', why: 'Total weld strength must at least equal the load.', eq: [['L<sub>w</sub> = P / q', `${c(r.P)} × 1000 / ${c(r.q)}`, A(r.Lw, 'mm', 1)]], vis: { welds: true } },
        { t: 'Balance the welds about the centroid', say: flat ? 'For a flat bar the force is on the centre line, so the two welds are equal.' : `The force acts at the centroid, ${f(r.c, 1)} mm from the heel, so the heel weld must be longer.`, why: 'Taking moments about the line of force: P₁ × c = P₂ × (a − c). Otherwise the joint would rotate and one weld would be overloaded.', eq: [['L₁ (heel) = L<sub>w</sub>(a − c)/a', `${c(r.Lw, '', 1)} × (${g(r.a)} − ${c(r.c, '', 1)})/${g(r.a)}`, A(r.L1, 'mm', 1)], ['L₂ (toe) = L<sub>w</sub> c / a', `${c(r.Lw, '', 1)} × ${c(r.c, '', 1)}/${g(r.a)}`, A(r.L2, 'mm', 1)]], vis: { welds: true, force: true } },
        { t: 'Provide', say: `Add 2s to each weld for end craters (effective length = overall length − 2s, cl 10.5.4).`, why: 'The ends of a fillet weld are not full size, so they do not count.', eq: [['Overall lengths', `${f(r.L1 + 2 * r.s, 0)} mm (heel), ${f(r.L2 + 2 * r.s, 0)} mm (toe)`, `<b class="ans">${f(Math.ceil((r.L1 + 2 * r.s) / 5) * 5, 0)} & ${f(Math.ceil((r.L2 + 2 * r.s) / 5) * 5, 0)} mm</b>`]], vis: { welds: true, force: true, dims: true } },
      );
      return { scene: { kind: 'weld', a: flat ? p.a : ang.a, b: flat ? 0 : ang.b, t: flat ? p.t : ang.t, flat, c: r.c, L1: r.L1, L2: r.L2, s: r.s, P: r.P, name: flat ? `Flat ${p.a}×${p.t}` : ang.name }, data: flat ? [['Flat', `${p.a} × ${p.t} mm`]] : [[ang.name, `A = ${ang.A} mm², C = ${ang.Cx} mm (SP 6)`]], answers, steps };
    },
  };

  P['m1-weld-overlap'] = {
    module: 1, title: 'Fillet weld with limited overlap', method: 'IS 800 cl 10.5 · site weld',
    presets: [{ label: 'KTU May 2025 · Q7', params: { b: 300, t: 10, tg: 12, P: 900, Lov: 350 } }],
    random: () => ({ b: rnd.pick([200, 250, 300]), t: rnd.pick([10, 12]), tg: 12, P: rnd.step(400, 900, 50), Lov: rnd.pick([250, 300, 350]) }),
    statement: (p) => `A steel plate ${g(p.b, 'mm')} wide and ${g(p.t, 'mm')} thick carries a factored tension of ${g(p.P, 'kN')}. It is welded <b>at site</b> to a gusset ${g(p.tg, 'mm')} thick. Design a fillet weld if the overlap is limited to ${g(p.Lov, 'mm')}.`,
    make(p) {
      const r = T.weldOverlap({ b: p.b, t: p.t, tg: p.tg, P: p.P, Lov: p.Lov, field: true, endWeld: true });
      return {
        scene: { kind: 'weld', a: p.b, b: 0, t: p.t, flat: true, overlap: p.Lov, c: p.b / 2, L1: p.Lov, L2: p.Lov, s: r.s, P: p.P, endWeld: true, name: `Plate ${p.b}×${p.t}` },
        data: [['Site weld', 'γ<sub>mw</sub> = 1.5'], ['Plate', `${p.b} × ${p.t} mm`]],
        answers: [ans('f', 'f<sub>wd</sub> for a site weld', 'N/mm²', r.fwd), ans('side', 'Size needed with side welds only', 'mm', r.sReqSide), ans('L', 'Weld length available (2 sides + end)', 'mm', r.Lavail), ans('s', 'Size required with end weld', 'mm', r.sReq)],
        steps: [
          { t: 'Site weld strength', say: 'Site welding is harder to control, so its safety factor is larger.', why: 'γ<sub>mw</sub> = 1.5 for field welds (IS 800 Table 5).', eq: [[`f<sub>wd</sub> = 410/(${sqrt3} × 1.5)`, '', A(r.fwd, 'N/mm²')]], vis: {} },
          { t: 'Try side welds only', say: `Two side welds, each ${p.Lov} mm long.`, why: 'Side welds alone are preferred (simple), but the overlap limits their length.', eq: [['s = P / (2L × 0.7 f<sub>wd</sub>)', `${g(p.P)}×1000 / (2 × ${g(p.Lov)} × 0.7 × ${c(r.fwd)})`, A(r.sReqSide, 'mm')], ['s<sub>max</sub> = t − 1.5', `${g(p.t)} − 1.5`, c(r.sMax, 'mm', 1)]], vis: { welds: true } },
          { t: 'Add an end weld across the plate', say: r.sReqSide > r.sMax ? 'Too big: add a transverse weld across the end.' : 'Side welds would do; an end weld reduces the size further.', why: 'The end (transverse) weld adds the plate width to the weld length without needing more overlap.', eq: [['L = 2 L<sub>ov</sub> + b', `2 × ${g(p.Lov)} + ${g(p.b)}`, A(r.Lavail, 'mm', 0)], ['s = P / (L × 0.7 f<sub>wd</sub>)', `${g(p.P)}×1000 / (${c(r.Lavail, '', 0)} × 0.7 × ${c(r.fwd)})`, A(r.sReq, 'mm')], ['Adopt (≤ s<sub>max</sub>)', `${r.ok ? 'OK' : 'exceeds s<sub>max</sub>: add slot welds'}`, A(r.s, 'mm', 1)]], vis: { welds: true, end: true } },
        ],
      };
    },
  };

  P['m1-buttweld'] = {
    module: 1, title: 'Strength of a butt weld', method: 'IS 800 cl 10.5.7.1',
    presets: [{ label: 'KTU May 2026 · Q7', params: { t1: 18, t2: 16, L: 200, field: false } }],
    random: () => ({ t1: rnd.pick([12, 16, 18, 20]), t2: rnd.pick([10, 12, 16]), L: rnd.step(150, 300, 10), field: rnd.pick([false, true]) }),
    statement: (p) => `An ${g(p.t1, 'mm')} thick plate is joined to a ${g(p.t2, 'mm')} plate by a ${g(p.L, 'mm')} long double-V butt weld (complete penetration). Find the strength of the joint. Fe 410, weld made ${p.field ? 'at site' : 'in the shop'}.`,
    make(p) {
      const r = T.buttWeld({ t1: p.t1, t2: p.t2, L: p.L, field: p.field });
      return {
        scene: { kind: 'buttweld', t1: p.t1, t2: p.t2, L: p.L },
        data: [['Throat', 'complete penetration → thinner plate']],
        answers: [ans('te', 'Effective throat t<sub>e</sub>', 'mm', r.te), ans('Td', 'Design strength of the joint', 'kN', r.Td)],
        steps: [
          { t: 'Effective throat', say: 'A full-penetration butt weld is as thick as the thinner plate.', why: 'The weld cannot carry more than the thinner plate it joins.', eq: [['t<sub>e</sub> = thinner plate', `min(${g(p.t1)}, ${g(p.t2)})`, A(r.te, 'mm', 0)]], vis: {} },
          { t: 'Strength', say: 'Butt welds are treated as the parent metal.', why: `IS 800 cl 10.5.7.1.1: T<sub>dw</sub> = L<sub>w</sub> t<sub>e</sub> f<sub>y</sub>/γ<sub>mw</sub>, with γ<sub>mw</sub> = ${r.gm}.`, eq: [['T<sub>dw</sub> = L<sub>w</sub> t<sub>e</sub> f<sub>y</sub>/γ<sub>mw</sub>', `${g(p.L)} × ${c(r.te, '', 0)} × 250 / ${r.gm}`, A(r.Td, 'kN')]], vis: { force: true } },
        ],
      };
    },
  };

  /* ================================================================ MODULE 2 */
  const angleLabel = (a) => a.name;
  P['m2-design-bolted'] = {
    module: 2, title: 'Design a single angle tie (bolted)', method: 'IS 800 cl 6.2–6.4',
    presets: [
      { label: 'KTU Dec 2023 · Q8', params: { T: 210, L: 3, tg: 16, d: 20, grade: '4.6' } },
      { label: 'KTU Jun 2024 · Q8', params: { T: 300, L: 3, tg: 12, d: 20, grade: '4.6' } },
      { label: 'KTU Nov 2024 · Q9 / May 2026 · Q9', params: { T: 250, L: 3, tg: 12, d: 20, grade: '4.6', assumeL: true } },
      { label: 'KTU May 2025 · Q8', params: { T: 200, L: 4, tg: 16, d: 20, grade: '4.6' } },
      { label: 'KTU Nov 2025 · Q8 (grade 5.6)', params: { T: 300, L: 3, tg: 12, d: 20, grade: '5.6' } },
    ],
    random: () => ({ T: rnd.step(120, 300, 10), L: rnd.step(2, 4, 0.5), tg: rnd.pick([10, 12, 16]), d: 20, grade: rnd.pick(['4.6', '4.6', '5.6']) }),
    statement: (p) => `Design a single angle tension member to carry a factored tensile load of ${g(p.T, 'kN')}. Length ${g(p.L, 'm')}${p.assumeL ? ' <span class="muted small">(assumed)</span>' : ''}. It is connected to a ${g(p.tg, 'mm')} gusset plate with one line of ${g(p.d, 'mm')} bolts of grade ${g(p.grade)}. Fe 410.`,
    make(p) {
      const r = T.designAngle({ T: p.T, L: p.L, tg: p.tg, d: p.d, grade: p.grade });
      const k = r.chk, ang = r.angle, bt = r.bolt;
      return {
        scene: { kind: 'angleT', a: ang.a, b: ang.b, t: ang.t, n: r.n, e: r.det.e, p: r.det.p, g: k.g, d: p.d, name: ang.name, T: p.T },
        data: [[ang.name + ' (SP 6)', `A = ${ang.A} mm², r<sub>vv</sub> = ${ang.rvv} mm`], ['Gauge (SP 6)', `${k.g} mm from heel`]],
        answers: [
          ans('Ag', 'Gross area required (yielding)', 'mm²', r.AgReq),
          ans('bv', 'Bolt value', 'kN', bt.value),
          ans('n', 'Number of bolts', 'nos', r.n, { tolRel: 0, tolAbs: 0.01 }),
          ans('Td', `Design strength of ${ang.name} (adopted)`, 'kN', k.Td),
        ],
        steps: [
          { t: 'Area needed against yielding', say: 'Start from yielding of the gross area: it gives the minimum size.', why: 'T<sub>dg</sub> = A<sub>g</sub> f<sub>y</sub>/γ<sub>m0</sub> must be ≥ T. Rupture and block shear are checked once the holes are known.', eq: [['A<sub>g</sub> ≥ T γ<sub>m0</sub>/f<sub>y</sub>', `${g(p.T)} × 1000 × 1.1 / 250`, A(r.AgReq, 'mm²', 1)]], vis: {} },
          { t: 'Pick a trial angle', say: `Lightest angle in SP 6 with enough area whose connected leg fits an M${p.d} bolt line: <b>${ang.name}</b>.`, why: `The connected leg must leave at least 1.5d₀ = ${f(1.5 * r.det.d0, 1)} mm from the bolt line to the toe. Connecting the longer leg reduces shear lag.`, eq: [[ang.name, `A = ${g(ang.A)} mm² ≥ ${c(r.AgReq, '', 0)}`, A('OK')]], vis: { section: true } },
          { t: 'Bolt value', say: `Single shear; bearing on the thinner of the angle (${ang.t}) and gusset (${p.tg}).`, why: 'Same as a lap joint: the angle and the gusset overlap.', eq: [['V<sub>dsb</sub>', `${bt.fub} × ${c(bt.Anb, '', 1)} / (${sqrt3} × 1.25)`, c(bt.Vdsb)], ['V<sub>dpb</sub>', `2.5 × ${c(bt.kb, '', 3)} × ${g(p.d)} × ${c(bt.t, '', 0)} × 410/1.25`, c(bt.Vdpb)], ['Bolt value', '', A(bt.value, 'kN')], ['n = T / bolt value (≥ 2)', `${g(p.T)} / ${c(bt.value)}`, A(r.n, 'bolts', 0)]], vis: { bolts: true } },
          { t: 'Rupture of the net section (shear lag)', say: 'Only the connected leg is gripped by the bolts; the outstanding leg is loaded through it, less effectively.', why: 'IS 800 cl 6.3.3: T<sub>dn</sub> = 0.9 A<sub>nc</sub> f<sub>u</sub>/γ<sub>m1</sub> + β A<sub>go</sub> f<sub>y</sub>/γ<sub>m0</sub>. β accounts for shear lag: longer connections (bigger L<sub>c</sub>) spread the load better.', eq: [['A<sub>nc</sub> = (a − t/2 − d₀) t', `(${g(ang.a)} − ${g(ang.t / 2)} − ${r.det.d0}) × ${g(ang.t)}`, c(k.Anc, 'mm²', 1)], ['A<sub>go</sub> = (b − t/2) t', `(${g(ang.b)} − ${g(ang.t / 2)}) × ${g(ang.t)}`, c(k.Ago, 'mm²', 1)], ['β = 1.4 − 0.076 (w/t)(f<sub>y</sub>/f<sub>u</sub>)(b<sub>s</sub>/L<sub>c</sub>)', `w = ${k.w}, b<sub>s</sub> = ${f(k.bs, 0)}, L<sub>c</sub> = ${f(k.Lc, 0)}`, c(k.beta, '', 3)], ['T<sub>dn</sub>', `0.9×${c(k.Anc, '', 0)}×410/1.25 + ${c(k.beta, '', 3)}×${c(k.Ago, '', 0)}×250/1.1`, c(k.tdn, 'kN')]], vis: { lag: true } },
          { t: 'Block shear', say: 'A block of the leg can tear out along the bolt line and across to the toe.', why: 'IS 800 cl 6.4: the smaller of (shear yield + tension rupture) and (shear rupture + tension yield).', eq: [['A<sub>vg</sub>, A<sub>vn</sub>', `(${f(k.Lc, 0)} + ${r.det.e})×${ang.t}, (… − ${r.n - 0.5}×${r.det.d0})×${ang.t}`, c(`${f(k.Avg, 0)}, ${f(k.Avn, 0)} mm²`)], ['A<sub>tg</sub>, A<sub>tn</sub>', `${f(k.edge, 0)}×${ang.t}, (${f(k.edge, 0)} − ${f(r.det.d0 / 2, 1)})×${ang.t}`, c(`${f(k.Atg, 0)}, ${f(k.Atn, 0)} mm²`)], ['T<sub>db</sub> = min(T<sub>db1</sub>, T<sub>db2</sub>)', `min(${c(k.t1)}, ${c(k.t2)})`, c(k.Tdb, 'kN')]], vis: { block: true } },
          { t: 'Design strength and slenderness', say: `Governing mode: ${k.gov}.`, why: 'The member is as strong as its weakest mode. IS 800 Table 3: a tension member should have λ ≤ 400 so it does not sag or vibrate.', eq: [['T<sub>dg</sub>', `${g(ang.A)} × 250/1.1`, c(k.tdg, 'kN')], ['T<sub>d</sub> = min(T<sub>dg</sub>, T<sub>dn</sub>, T<sub>db</sub>)', `min(${c(k.tdg)}, ${c(k.tdn)}, ${c(k.Tdb)})`, A(k.Td, 'kN')], ['λ = L / r<sub>vv</sub> ≤ 400', `${g(p.L * 1000)} / ${g(ang.rvv)}`, c(r.lam, '', 0)]], vis: { lag: true } },
        ],
      };
    },
  };

  P['m2-design-welded'] = {
    module: 2, title: 'Design a single angle tie (welded)', method: 'IS 800 cl 6.3.3 · welded end',
    presets: [{ label: 'KTU Jun 2024 · Q9 / Nov 2025 · Q9', params: { T: 250, L: 3, tg: 12, assumeL: true } }],
    random: () => ({ T: rnd.step(120, 300, 10), L: rnd.step(2, 4, 0.5), tg: rnd.pick([10, 12]) }),
    statement: (p) => `Design a welded single-angle tension member to carry a factored tensile load of ${g(p.T, 'kN')}. The angle is connected to a ${g(p.tg, 'mm')} thick gusset plate. Length ${g(p.L, 'm')}${p.assumeL ? ' <span class="muted small">(assumed)</span>' : ''}. Shop welds, Fe 410.`,
    make(p) {
      const r = T.designAngle({ T: p.T, L: p.L, tg: p.tg, welded: true });
      const ang = r.angle, w = r.weld, k = r.chk;
      return {
        scene: { kind: 'weld', a: ang.a, b: ang.b, t: ang.t, c: w.c, L1: w.L1, L2: w.L2, s: w.s, P: p.T, name: ang.name },
        data: [[ang.name + ' (SP 6)', `A = ${ang.A} mm², C = ${ang.Cx} mm, r<sub>vv</sub> = ${ang.rvv} mm`]],
        answers: [ans('Ag', 'Gross area required', 'mm²', r.AgReq), ans('s', 'Weld size', 'mm', w.s, { tolRel: 0, tolAbs: 0.01 }), ans('Lw', 'Total weld length', 'mm', w.Lw), ans('Td', `Design strength of ${ang.name}`, 'kN', k.Td)],
        steps: [
          { t: 'Area needed', say: '', why: 'Yielding of the gross section sets the minimum area. A welded end has no holes, so the net area is the full area.', eq: [['A<sub>g</sub> = T γ<sub>m0</sub>/f<sub>y</sub>', `${g(p.T)}×1000×1.1/250`, A(r.AgReq, 'mm²', 1)], ['Trial', ang.name, c(`A = ${ang.A} mm²`)]], vis: {} },
          { t: 'Weld size and length', say: `Long leg (${ang.a} mm) connected with two side welds.`, why: `s between ${w.sMin} mm (Table 21) and ¾t = ${f(w.sMax, 1)} mm.`, eq: [['q = 0.7 s f<sub>wd</sub>', `0.7 × ${c(w.s, '', 0)} × ${c(w.fwd)}`, c(w.q, 'N/mm')], ['L<sub>w</sub> = T/q', `${g(p.T)}×1000/${c(w.q)}`, A(w.Lw, 'mm', 1)], ['L₁, L₂ (balanced)', `${f(w.L1, 1)}, ${f(w.L2, 1)}`, c('mm')]], vis: { welds: true, force: true } },
          { t: 'Rupture with shear lag', say: 'For welded ends, b<sub>s</sub> = w (the outstanding leg).', why: 'IS 800 cl 6.3.3; L<sub>c</sub> is the length of the welds.', eq: [['β', `1.4 − 0.076 × (${ang.b}/${ang.t}) × 0.61 × (${ang.b}/${f(k.Lw, 0)})`, c(k.beta, '', 3)], ['T<sub>dn</sub> = 0.9 A<sub>nc</sub>f<sub>u</sub>/γ<sub>m1</sub> + β A<sub>go</sub>f<sub>y</sub>/γ<sub>m0</sub>', `0.9×${c(k.Anc, '', 0)}×328 + ${c(k.beta, '', 3)}×${c(k.Ago, '', 0)}×227.3`, c(k.tdn, 'kN')]], vis: { welds: true } },
          { t: 'Design strength', say: '', why: 'Minimum of yielding, rupture and block shear; λ ≤ 400.', eq: [['T<sub>d</sub>', `min(${c(k.tdg)}, ${c(k.tdn)}, ${c(k.Tdb)})`, A(k.Td, 'kN')], ['λ = L/r<sub>vv</sub>', `${p.L * 1000}/${ang.rvv}`, c(r.lam, '', 0)]], vis: { welds: true, force: true } },
        ],
      };
    },
  };

  P['m2-angle-strength'] = {
    module: 2, title: 'Tensile strength of a given angle', method: 'IS 800 cl 6.2–6.4',
    presets: [
      { label: 'KTU Nov 2024 · Q8', params: { sec: 'ISA 90×60×6', n: 5, d: 16, p: 50, e: 30, edge: 30 } },
      { label: 'KTU May 2026 · Q8', params: { sec: 'ISA 100×75×6', n: 6, d: 16, p: 40, e: 30, edge: 40, assumeSp: true } },
    ],
    random: () => ({ sec: rnd.pick(['ISA 75×50×6', 'ISA 90×60×6', 'ISA 100×65×6', 'ISA 100×75×8', 'ISA 75×75×6']), n: rnd.int(3, 6), d: 16, p: 50, e: 30, edge: 30 }),
    statement: (p) => { const a = T.findAngle(p.sec); return `A single angle ${g(p.sec)} is connected to a gusset plate through the ${g(a.a, 'mm')} leg with ${g(p.n)} bolts of ${g(p.d, 'mm')} diameter in a single line. Pitch ${g(p.p, 'mm')}, end distance ${g(p.e, 'mm')}, edge distance ${g(p.edge, 'mm')}${p.assumeSp ? ' <span class="muted small">(spacing assumed)</span>' : ''}. f<sub>y</sub> = 250, f<sub>u</sub> = 410 N/mm². Determine the design tensile strength.`; },
    make(p) {
      const ang = T.findAngle(p.sec);
      const k = T.angleBolted({ angle: ang, d: p.d, n: p.n, e: p.e, p: p.p, g: ang.a - p.edge });
      return {
        scene: { kind: 'angleT', a: ang.a, b: ang.b, t: ang.t, n: p.n, e: p.e, p: p.p, g: k.g, d: p.d, name: ang.name, T: k.Td },
        data: [[ang.name, `A = ${ang.A} mm² (SP 6)`], ['d₀', `${k.d0} mm`]],
        answers: [ans('tdg', 'T<sub>dg</sub> (yielding)', 'kN', k.tdg), ans('tdn', 'T<sub>dn</sub> (rupture, cl 6.3.3)', 'kN', k.tdn), ans('tdb', 'T<sub>db</sub> (block shear)', 'kN', k.Tdb), ans('td', 'Design tensile strength', 'kN', k.Td)],
        steps: [
          { t: 'Yielding of gross section', say: '', why: 'The whole angle yields over its length: large deformation, so γ<sub>m0</sub> = 1.10.', eq: [['T<sub>dg</sub> = A<sub>g</sub>f<sub>y</sub>/γ<sub>m0</sub>', `${g(ang.A)} × 250/1.1`, A(k.tdg, 'kN')]], vis: {} },
          { t: 'Rupture of net section', say: 'Shear lag: the outstanding leg lags behind.', why: 'β depends on the outstanding leg width w, shear lag distance b<sub>s</sub> = w + w₁ − t (w₁ = gauge) and the connection length L<sub>c</sub>.', eq: [['A<sub>nc</sub>, A<sub>go</sub>', `(${ang.a} − ${ang.t / 2} − ${k.d0})×${ang.t}, (${ang.b} − ${ang.t / 2})×${ang.t}`, c(`${f(k.Anc, 0)}, ${f(k.Ago, 0)} mm²`)], ['b<sub>s</sub> = w + w₁ − t', `${ang.b} + ${f(k.g, 0)} − ${ang.t}`, c(k.bs, 'mm', 0)], ['β', `1.4 − 0.076×(${ang.b}/${ang.t})×(250/410)×(${f(k.bs, 0)}/${f(k.Lc, 0)})`, c(k.beta, '', 3)], ['T<sub>dn</sub>', `0.9×${f(k.Anc, 0)}×410/1.25 + ${f(k.beta, 3)}×${f(k.Ago, 0)}×250/1.1`, A(k.tdn, 'kN')]], vis: { lag: true } },
          { t: 'Block shear', say: '', why: 'Shear planes run along the bolt line (end distance + (n−1) pitches); the tension plane runs from the bolt line to the toe.', eq: [['A<sub>vg</sub> = (L<sub>c</sub> + e) t', `(${f(k.Lc, 0)} + ${p.e}) × ${ang.t}`, c(k.Avg, 'mm²', 0)], ['A<sub>vn</sub>', `(${f(k.Lc + p.e, 0)} − ${p.n - 0.5}×${k.d0}) × ${ang.t}`, c(k.Avn, 'mm²', 0)], ['A<sub>tg</sub>, A<sub>tn</sub>', `${p.edge}×${ang.t}, (${p.edge} − ${k.d0 / 2})×${ang.t}`, c(`${f(k.Atg, 0)}, ${f(k.Atn, 0)}`)], ['T<sub>db1</sub>, T<sub>db2</sub>', '', c(`${f(k.t1)}, ${f(k.t2)} kN`)], ['T<sub>db</sub>', '', A(k.Tdb, 'kN')]], vis: { block: true } },
          { t: 'Design strength', say: `Governs: ${k.gov}.`, why: 'Smallest of the three.', eq: [['T<sub>d</sub>', `min(${c(k.tdg)}, ${c(k.tdn)}, ${c(k.Tdb)})`, A(k.Td, 'kN')]], vis: { lag: true, block: true } },
        ],
      };
    },
  };

  P['m2-plate'] = {
    module: 2, title: 'Tensile strength of a bolted plate', method: 'IS 800 cl 6.2–6.4',
    presets: [{ label: 'KTU May 2025 · Q9 (figure)', params: { b: 150, t: 14, d: 16, rows: 2, cols: 2, g: 60, edge: 45, e: 30, p: 50, assumeSp: true } }],
    random: () => ({ b: rnd.pick([150, 180, 200]), t: rnd.pick([10, 12, 14]), d: rnd.pick([16, 20]), rows: 2, cols: rnd.pick([2, 3]), g: 60, edge: 45, e: 35, p: 50 }),
    statement: (p) => `Determine the design tensile strength of a ${g(p.b + ' × ' + p.t, 'mm')} plate connected with ${g(p.d, 'mm')} bolts: ${g(p.rows)} lines (gauge ${g(p.g, 'mm')}, edge ${g(p.edge, 'mm')}) of ${g(p.cols)} bolts, pitch ${g(p.p, 'mm')}, end distance ${g(p.e, 'mm')}${p.assumeSp ? ' <span class="muted small">(pitch and end distance not given: assumed)</span>' : ''}. Fe 410.`,
    make(p) {
      const r = T.plateTension(p);
      return {
        scene: { kind: 'plateT', b: p.b, t: p.t, d: p.d, rows: p.rows, cols: p.cols, g: p.g, edge: p.edge, e: p.e, p: p.p },
        data: [['Plate', `${p.b} × ${p.t} mm`], ['d₀', `${r.d0} mm`]],
        answers: [ans('tdg', 'T<sub>dg</sub> (gross yielding)', 'kN', r.tdg), ans('tdn', 'T<sub>dn</sub> (net rupture)', 'kN', r.tdn), ans('tdb', 'T<sub>db</sub> (block shear)', 'kN', r.Tdb), ans('td', 'Design strength', 'kN', r.Td)],
        steps: [
          { t: 'Gross yielding', say: '', why: 'Whole plate yields.', eq: [['T<sub>dg</sub> = b t f<sub>y</sub>/γ<sub>m0</sub>', `${p.b}×${p.t}×250/1.1`, A(r.tdg, 'kN')]], vis: {} },
          { t: 'Net section rupture', say: `Section through ${p.rows} holes.`, why: 'A plate (no shear lag) uses T<sub>dn</sub> = 0.9 A<sub>n</sub> f<sub>u</sub>/γ<sub>m1</sub>.', eq: [['A<sub>n</sub> = (b − n d₀) t', `(${p.b} − ${p.rows}×${r.d0}) × ${p.t}`, c(r.An, 'mm²', 0)], ['T<sub>dn</sub>', `0.9 × ${f(r.An, 0)} × 410/1.25`, A(r.tdn, 'kN')]], vis: { net: true } },
          { t: 'Block shear: two patterns', say: 'Either both edge strips tear out, or the middle block between the bolt lines.', why: 'Check every possible block; the weakest governs.', eq: [['Edge strips', `A<sub>vg</sub> = 2×${f(r.Lsh, 0)}×${p.t}, A<sub>tg</sub> = 2×${p.edge}×${p.t}`, c(r.b1.Tdb, 'kN')], ['Middle block', `A<sub>vg</sub> = 2×${f(r.Lsh, 0)}×${p.t}, A<sub>tg</sub> = ${f(r.span, 0)}×${p.t}`, c(r.b2.Tdb, 'kN')], ['T<sub>db</sub>', '', A(r.Tdb, 'kN')]], vis: { block: true } },
          { t: 'Design strength', say: '', why: 'Minimum of all modes.', eq: [['T<sub>d</sub>', `min(${c(r.tdg)}, ${c(r.tdn)}, ${c(r.Tdb)})`, A(r.Td, 'kN')]], vis: { net: true, block: true } },
        ],
      };
    },
  };

  /* ================================================================ MODULE 3 */
  const ENDS = { 'fixed-fixed': 'both ends restrained against rotation and translation (fixed)', 'pinned-pinned': 'both ends hinged (restrained in position but not in direction)', 'fixed-pinned': 'one end fixed, the other hinged' };
  P['m3-column'] = {
    module: 3, title: 'Design axial capacity of a column', method: 'IS 800 cl 7.1.2 · buckling curves',
    presets: [
      { label: 'KTU Dec 2023 · Q10', params: { sec: 'ISHB 400', w: 82.2, L: 3.5, ends: 'fixed-fixed' } },
      { label: 'KTU Jun 2024 · Q10 / Nov 2025 · Q10', params: { sec: 'ISHB 250', w: 54.7, L: 3, ends: 'pinned-pinned' } },
      { label: 'KTU Nov 2024 · Q10 / May 2026 · Q11', params: { sec: 'ISMB 400', w: 61.6, L: 3.8, ends: 'pinned-pinned' } },
      { label: 'KTU May 2025 · Q10', params: { sec: 'ISHB 300', w: 58.8, L: 3, ends: 'fixed-fixed' } },
    ],
    random: () => { const s = rnd.pick(T.SECTIONS.ISHB.concat(T.SECTIONS.ISMB.slice(4, 9))); return { sec: s.name, w: s.w, L: rnd.step(3, 6, 0.5), ends: rnd.pick(['fixed-fixed', 'pinned-pinned', 'fixed-pinned']) }; },
    statement: (p) => `Determine the design axial load capacity of a column ${g(p.sec + ' @ ' + p.w + ' kg/m')}, ${g(p.L, 'm')} long, with ${ENDS[p.ends]}. f<sub>y</sub> = 250 N/mm², E = 2 × 10⁵ N/mm².`,
    make(p) {
      const s = T.findCol(p.sec, p.w), r = T.columnCapacity({ sec: s, L: p.L, ends: p.ends });
      const gv = r.gov === 'y' ? r.yy : r.zz;
      return {
        scene: { kind: 'column', L: p.L, ends: p.ends, K: r.K, sec: s },
        data: [[`${s.name} @ ${s.w} kg/m (SP 6)`, `A = ${s.A} mm², r<sub>z</sub> = ${s.rz}, r<sub>y</sub> = ${s.ry} mm`], ['h/b<sub>f</sub>, t<sub>f</sub>', `${f(s.D / s.B, 2)}, ${s.tf} mm`]],
        answers: [ans('KL', 'Effective length KL', 'mm', r.KL), ans('lam', 'Governing slenderness KL/r', '', gv.KLr, { tolRel: 0.015 }), ans('fcd', 'Design compressive stress f<sub>cd</sub>', 'N/mm²', r.fcd), ans('Pd', 'Design axial load P<sub>d</sub>', 'kN', r.Pd)],
        steps: [
          { t: 'Effective length', say: 'How the ends are held decides how long the column "feels".', why: 'IS 800 Table 11: fixed–fixed 0.65L, fixed–hinged 0.8L, hinged–hinged 1.0L. A column buckles between points of contraflexure, so better end restraint = shorter buckling length.', eq: [['KL', `${r.K} × ${g(p.L * 1000)}`, A(r.KL, 'mm', 0)]], vis: { buckle: true } },
          { t: 'Buckling class', say: `h/b<sub>f</sub> = ${f(r.cls.hb, 2)} ${r.cls.hb > 1.2 ? '> 1.2' : '≤ 1.2'}, t<sub>f</sub> ≤ 40 mm.`, why: 'IS 800 Table 10: residual stresses from rolling make some sections buckle earlier. Rolled I-sections: z-z → ' + r.cls.z + ', y-y → ' + r.cls.y + '. Imperfection factor α from Table 7.', eq: [['z-z axis', `curve ${r.cls.z}`, c(`α = ${T.ALPHA[r.cls.z]}`)], ['y-y axis', `curve ${r.cls.y}`, c(`α = ${T.ALPHA[r.cls.y]}`)]], vis: { section: true } },
          { t: 'Slenderness about both axes', say: 'The weak axis (y-y) usually governs.', why: 'A column buckles about the axis with the smaller radius of gyration, unless its curve is much better about the other axis. Check both.', eq: [['KL/r<sub>z</sub>', `${f(r.KL, 0)} / ${g(s.rz)}`, c(r.zz.KLr, '', 2)], ['KL/r<sub>y</sub>', `${f(r.KL, 0)} / ${g(s.ry)}`, c(r.yy.KLr, '', 2)]], vis: { buckle: true, section: true } },
          { t: 'Non-dimensional slenderness', say: `About the governing ${r.gov}-${r.gov} axis.`, why: 'λ = √(f<sub>y</sub>/f<sub>cc</sub>) compares yield with the Euler buckling stress f<sub>cc</sub> = π²E/(KL/r)².', eq: [['f<sub>cc</sub> = π²E/(KL/r)²', `π² × 2×10⁵ / ${f(gv.KLr, 2)}²`, c(gv.fcc, 'N/mm²')], ['λ = √(f<sub>y</sub>/f<sub>cc</sub>)', `√(250/${f(gv.fcc, 2)})`, c(gv.ln, '', 3)]], vis: { buckle: true } },
          { t: 'Design compressive stress', say: 'The Perry–Robertson formula of IS 800.', why: 'φ = 0.5[1 + α(λ − 0.2) + λ²]; f<sub>cd</sub> = (f<sub>y</sub>/γ<sub>m0</sub>)/(φ + √(φ² − λ²)) ≤ f<sub>y</sub>/γ<sub>m0</sub>.', eq: [['φ', `0.5[1 + ${gv.alpha}(${f(gv.ln, 3)} − 0.2) + ${f(gv.ln, 3)}²]`, c(gv.phi, '', 3)], ['f<sub>cd</sub>', `227.27 / (${f(gv.phi, 3)} + √(${f(gv.phi, 3)}² − ${f(gv.ln, 3)}²))`, A(r.fcd, 'N/mm²')]], vis: { buckle: true } },
          { t: 'Design load', say: '', why: 'P<sub>d</sub> = A<sub>e</sub> f<sub>cd</sub> (plastic/compact section: A<sub>e</sub> = A<sub>g</sub>).', eq: [['P<sub>d</sub> = A f<sub>cd</sub>', `${g(s.A)} × ${c(r.fcd)}`, A(r.Pd, 'kN')]], vis: { buckle: true, load: true } },
        ],
      };
    },
  };

  P['m3-strut'] = {
    module: 3, title: 'Single angle strut (welded / bolted)', method: 'IS 800 cl 7.5.1.2',
    presets: [{ label: 'KTU May 2026 · Q10', params: { sec: 'ISA 100×100×6', L: 3, fixity: 'fixed' } }],
    random: () => ({ sec: rnd.pick(['ISA 75×75×6', 'ISA 80×80×8', 'ISA 90×90×8', 'ISA 100×100×8', 'ISA 100×100×6']), L: rnd.step(1.5, 3.5, 0.5), fixity: rnd.pick(['fixed', 'hinged']) }),
    statement: (p) => `Find the factored strength of a truss strut ${g(p.L, 'm')} long, made of a single ${g(p.sec)} connected to a 12 mm gusset ${p.fixity === 'fixed' ? 'by <b>welding</b> (or ≥ 2 bolts)' : 'by a <b>single bolt</b>'}. Fe 410.`,
    make(p) {
      const ang = T.findAngle(p.sec), r = T.angleStrut({ angle: ang, L: p.L, fixity: p.fixity });
      return {
        scene: { kind: 'strut', L: p.L, a: ang.a, t: ang.t, name: ang.name, fixity: p.fixity },
        data: [[ang.name, `A = ${ang.A} mm², r<sub>vv</sub> = ${ang.rvv} mm (SP 6)`], ['Table 12', p.fixity === 'fixed' ? 'k₁ = 0.20, k₂ = 0.35, k₃ = 20' : 'k₁ = 0.70, k₂ = 0.60, k₃ = 5']],
        answers: [ans('lvv', 'λ<sub>vv</sub>', '', r.lvv), ans('lphi', 'λ<sub>φ</sub>', '', r.lphi), ans('le', 'Equivalent slenderness λ<sub>e</sub>', '', r.le), ans('Pd', 'Design strength P<sub>d</sub>', 'kN', r.Pd)],
        steps: [
          { t: 'Why a special rule for angles', say: 'A single angle is loaded through one leg only, so it is loaded eccentrically and buckles about its weakest (v-v) axis with some twisting.', why: 'IS 800 cl 7.5.1.2 replaces KL/r by an equivalent slenderness λ<sub>e</sub> that includes the eccentricity (λ<sub>φ</sub>) and end fixity (k₁, k₂, k₃).', eq: [], vis: { buckle: true } },
          { t: 'λ<sub>vv</sub> and λ<sub>φ</sub>', say: '', why: 'Both are divided by επ√(E/250) = 88.86 so they become non-dimensional.', eq: [['λ<sub>vv</sub> = (L/r<sub>vv</sub>)/(επ√(E/250))', `(${g(p.L * 1000)}/${g(ang.rvv)}) / 88.86`, c(r.lvv, '', 3)], ['λ<sub>φ</sub> = ((b₁+b₂)/2t)/(επ√(E/250))', `((${ang.a}+${ang.b})/(2×${ang.t})) / 88.86`, c(r.lphi, '', 3)]], vis: { section: true } },
          { t: 'Equivalent slenderness', say: `${p.fixity === 'fixed' ? 'Welded or ≥ 2 bolts' : 'Single bolt'} at each end.`, why: 'Table 12: welded/two-bolt ends restrain the angle better (smaller k).', eq: [['λ<sub>e</sub> = √(k₁ + k₂λ<sub>vv</sub>² + k₃λ<sub>φ</sub>²)', `√(${r.k1} + ${r.k2}×${f(r.lvv, 3)}² + ${r.k3}×${f(r.lphi, 3)}²)`, A(r.le, '', 3)]], vis: { buckle: true } },
          { t: 'f<sub>cd</sub> from curve c', say: 'Angles use buckling class c.', why: 'IS 800 Table 10: angles → curve c (α = 0.49).', eq: [['φ', `0.5[1 + 0.49(${f(r.le, 3)} − 0.2) + ${f(r.le, 3)}²]`, c(r.phi, '', 3)], ['f<sub>cd</sub>', '', c(r.fcd, 'N/mm²')], ['P<sub>d</sub> = A f<sub>cd</sub>', `${g(ang.A)} × ${c(r.fcd)}`, A(r.Pd, 'kN')]], vis: { buckle: true, load: true } },
        ],
      };
    },
  };

  P['m3-base'] = {
    module: 3, title: 'Design a slab base', method: 'IS 800 cl 7.4',
    presets: [
      { label: 'KTU Dec 2023 · Q11', params: { sec: 'ISHB 300', w: 63.0, P: 1000, fck: 25 } },
      { label: 'KTU Jun 2024 · Q11', params: { sec: 'ISHB 200', w: 37.3, P: 500, fck: 20 } },
      { label: 'KTU Nov 2024 · Q11', params: { sec: 'ISHB 350', w: 72.4, P: 1600, fck: 20 } },
      { label: 'KTU May 2025 · Q11', params: { sec: 'ISHB 350', w: 67.4, P: 1500, fck: 25 } },
      { label: 'KTU Nov 2025 · Q11', params: { sec: 'ISHB 300', w: 58.8, P: 400, fck: 20 } },
    ],
    random: () => { const s = rnd.pick(T.SECTIONS.ISHB); return { sec: s.name, w: s.w, P: rnd.step(400, 1800, 50), fck: rnd.pick([20, 25]) }; },
    statement: (p) => `Design a slab base for a column ${g(p.sec + ' @ ' + p.w + ' kg/m')} carrying a factored axial load of ${g(p.P, 'kN')}. The base plate rests on a concrete pedestal of grade ${g('M' + p.fck)}. The load is transferred to the base plate by a welded connection. Fe 410.`,
    make(p) {
      const s = T.findCol(p.sec, p.w), r = T.slabBase({ sec: s, P: p.P, fck: p.fck });
      return {
        scene: { kind: 'base', sec: s, Lp: r.Lp, Bp: r.Bp, ts: r.ts, a: r.a, b: r.b },
        data: [[`${s.name} @ ${s.w} kg/m`, `h = ${s.D}, b<sub>f</sub> = ${s.B}, t<sub>f</sub> = ${s.tf}, t<sub>w</sub> = ${s.tw} mm`], ['Concrete', `M${p.fck}: bearing 0.6 f<sub>ck</sub> = ${0.6 * p.fck} N/mm²`]],
        answers: [ans('A', 'Area of base plate required', 'mm²', r.Areq), ans('w', 'Pressure under the adopted plate w', 'N/mm²', r.w), ans('ts', 'Thickness required t<sub>s</sub> (formula)', 'mm', r.tsReq, { tolAbs: 0.3 }), ans('sw', 'Weld size required (column to plate)', 'mm', r.sw)],
        steps: [
          { t: 'Area from concrete bearing', say: 'The plate spreads the column load so the concrete is not crushed.', why: 'IS 800 cl 7.4.1: bearing strength of concrete = 0.6 f<sub>ck</sub>.', eq: [['A = P/(0.6 f<sub>ck</sub>)', `${g(p.P)}×1000/(0.6 × ${g(p.fck)})`, A(r.Areq, 'mm²', 0)]], vis: { pressure: true } },
          { t: 'Size of plate (equal projections)', say: 'Make the plate stick out the same distance c on all four sides.', why: 'Equal projections give equal cantilever moments, so the plate thickness is used efficiently. A minimum projection (25 mm adopted here) leaves room for the fillet weld and holding-down bolts.', eq: [['(h + 2c)(b<sub>f</sub> + 2c) = A', `(${s.D} + 2c)(${s.B} + 2c) = ${f(r.Areq, 0)}`, c(r.cCalc, 'mm', 1)], ...(r.cCalc < r.cMin ? [['c < 25 mm', r.cCalc <= 0 ? 'the column footprint alone already gives enough area' : 'too small to weld / fix bolts', c('adopt c = 25 mm')]] : []), ['Adopt (round up to 10 mm)', '', A(`${r.Lp} × ${r.Bp} mm`)], ['Projections a, b', `(${r.Lp} − ${s.D})/2, (${r.Bp} − ${s.B})/2`, c(`${f(r.a, 1)}, ${f(r.b, 1)} mm`)]], vis: { plan: true, dims: true } },
          { t: 'Actual pressure', say: '', why: 'The adopted plate is a little bigger than needed, so the real pressure is a little lower.', eq: [['w = P/(L × B)', `${g(p.P)}×1000/(${r.Lp}×${r.Bp})`, A(r.w, 'N/mm²', 3)]], vis: { pressure: true } },
          { t: 'Thickness of slab base', say: 'The projecting plate is a cantilever pushed up by the concrete.', why: 'IS 800 cl 7.4.3.1: t<sub>s</sub> = √(2.5 w (a² − 0.3 b²) γ<sub>m0</sub>/f<sub>y</sub>) and t<sub>s</sub> ≥ t<sub>f</sub>. a, b = larger and smaller projections.', eq: [['t<sub>s</sub>', `√(2.5 × ${f(r.w, 3)} × (${f(r.A, 1)}² − 0.3×${f(r.Bm, 1)}²) × 1.1/250)`, A(r.tsReq, 'mm')], ['Adopt (≥ t<sub>f</sub> = ' + s.tf + ', round up to 2 mm)', '', A(r.ts, 'mm', 0)]], vis: { elev: true, pressure: true } },
          { t: 'Weld: column to base plate', say: 'The column end is not machined, so welds carry the whole load.', why: 'Fillet weld all round the profile: flanges (outer and inner faces) and both sides of the web. Site weld, γ<sub>mw</sub> = 1.5.', eq: [['Weld length', `2×${s.B} + 2×(${s.B} − ${s.tw} − 2×${s.R1}) + 2×(${s.D} − 2×${s.tf} − 2×${s.R1})`, c(r.Lweld, 'mm', 0)], ['s = P/(L × 0.7 × f<sub>wd</sub>)', `${g(p.P)}×1000/(${f(r.Lweld, 0)} × 0.7 × ${f(r.fwd, 1)})`, A(r.sw, 'mm')], ['Adopt', '', c(r.swAdopt, 'mm', 0)]], vis: { elev: true, weld: true } },
        ],
      };
    },
  };

  /* ================================================================ MODULE 4 */
  P['m4-beam'] = {
    module: 4, title: 'Design a laterally supported beam (UDL)', method: 'IS 800 cl 8.2.1, 8.4, 8.7, Table 6',
    presets: [
      { label: 'KTU Dec 2023 · Q12 / May 2025 · Q12', params: { L: 5, mode: 'factored', wu: 60 } },
      { label: 'KTU Dec 2023 · Q13 / May 2025 · Q13', params: { L: 5, mode: 'dlll', DL: 20, LL: 20 } },
      { label: 'KTU Jun 2024 · Q12 / Nov 2025 · Q12', params: { L: 4, mode: 'working', w: 20, b1: 100 } },
      { label: 'KTU Nov 2024 · Q12', params: { L: 4, mode: 'dlll', DL: 20, LL: 18 } },
      { label: 'KTU Nov 2024 · Q13', params: { L: 4, mode: 'total', W: 45 } },
      { label: 'KTU May 2026 · Q12', params: { L: 4, mode: 'total', W: 40 } },
    ],
    random: () => rnd.pick([{ L: rnd.step(4, 7, 0.5), mode: 'factored', wu: rnd.step(30, 70, 5) }, { L: rnd.step(4, 7, 0.5), mode: 'dlll', DL: rnd.step(10, 25, 1), LL: rnd.step(10, 25, 1) }, { L: rnd.step(3, 6, 0.5), mode: 'working', w: rnd.step(15, 35, 1), b1: 100 }]),
    statement: (p) => {
      const ld = p.mode === 'factored' ? `a factored load of ${g(p.wu, 'kN/m')} (inclusive of self-weight)` : p.mode === 'dlll' ? `a UDL made up of ${g(p.LL, 'kN/m')} imposed load and ${g(p.DL, 'kN/m')} dead load` : p.mode === 'working' ? `a working load of ${g(p.w, 'kN/m')}` : `a total UDL of ${g(p.W, 'kN')} inclusive of self-weight`;
      return `Design a simply supported steel beam of ${g(p.L, 'm')} effective span carrying ${ld}. The compression flange is laterally supported throughout${p.b1 ? `; stiff end bearing ${g(p.b1, 'mm')}` : ' (section stiff against bearing)'}. Fe 410.`;
    },
    make(p) {
      let wu, ws, sw = false;
      if (p.mode === 'factored') { wu = p.wu; ws = p.wu / 1.5; }
      else if (p.mode === 'dlll') { ws = p.DL + p.LL; wu = 1.5 * ws; sw = true; }
      else if (p.mode === 'working') { ws = p.w; wu = 1.5 * p.w; sw = true; }
      else { ws = p.W / p.L; wu = 1.5 * ws; }
      const r = T.designBeam({ L: p.L, wu, wServ: ws, b1: p.b1, addSW: sw });
      const ch = r.chosen, s = ch.s, k = ch.c;
      const steps = [
        { t: 'Factored load', say: '', why: 'Limit state of strength: γ<sub>f</sub> = 1.5 for DL + LL (IS 800 Table 4). Serviceability (deflection) uses the unfactored load.', eq: [['w<sub>u</sub>', p.mode === 'factored' ? 'given' : `1.5 × ${f(ws, 2)}`, A(wu, 'kN/m')], ['w (service)', '', c(ws, 'kN/m')]], vis: { load: true } },
        { t: 'Design moment and shear', say: 'Simply supported beam with UDL.', why: 'M is largest at mid-span, V at the supports.', eq: [['M<sub>u</sub> = w<sub>u</sub>L²/8', `${c(wu)} × ${g(p.L)}²/8`, A(r.Mu, 'kN·m')], ['V<sub>u</sub> = w<sub>u</sub>L/2', `${c(wu)} × ${g(p.L)}/2`, A(r.Vu, 'kN')]], vis: { load: true, bmd: true } },
        { t: 'Plastic modulus required', say: 'A laterally supported beam can reach its plastic moment.', why: 'IS 800 cl 8.2.1.2: M<sub>d</sub> = β<sub>b</sub> Z<sub>p</sub> f<sub>y</sub>/γ<sub>m0</sub>, β<sub>b</sub> = 1 for plastic/compact sections.', eq: [['Z<sub>p</sub> = M<sub>u</sub> γ<sub>m0</sub>/f<sub>y</sub>', `${c(r.Mu)}×10⁶ × 1.1/250`, A(r.ZpReq / 1000, '×10³ mm³', 1)], ['Try (lightest ISMB)', s.name, c(`Z<sub>p</sub> = ${f(s.Zp / 1000, 2)}×10³`)]], vis: { section: true } },
        { t: 'Section classification', say: '', why: 'IS 800 Table 2: plastic if b/t<sub>f</sub> ≤ 9.4ε and d/t<sub>w</sub> ≤ 84ε. Then the full plastic moment can develop without local buckling.', eq: [['b/t<sub>f</sub>', `(${s.B}/2)/${s.tf}`, c(k.bt, '', 2)], ['d/t<sub>w</sub>', `(${s.D} − 2(${s.tf} + ${s.R1}))/${s.tw}`, c(k.dtw, '', 2)], ['Class', '', A(k.plastic ? 'Plastic' : 'not plastic')]], vis: { section: true } },
        { t: 'Shear check', say: sw ? `Self-weight ${s.w} kg/m added: V = ${f(ch.Vt)} kN, M = ${f(ch.Mt)} kN·m.` : '', why: 'V<sub>d</sub> = A<sub>v</sub> f<sub>yw</sub>/(√3 γ<sub>m0</sub>), A<sub>v</sub> = h t<sub>w</sub>. If V ≤ 0.6V<sub>d</sub> (low shear) the moment capacity is not reduced.', eq: [['V<sub>d</sub> = h t<sub>w</sub> f<sub>y</sub>/(√3 γ<sub>m0</sub>)', `${s.D} × ${s.tw} × 250/(${sqrt3} × 1.1)`, c(k.Vd, 'kN')], ['0.6 V<sub>d</sub>', '', c(0.6 * k.Vd, 'kN')], ['V<sub>u</sub> ≤ 0.6V<sub>d</sub>', f(ch.Vt), A('low shear')]], vis: { section: true, sfd: true } },
        { t: 'Moment capacity', say: '', why: 'M<sub>d</sub> ≤ 1.2 Z<sub>e</sub> f<sub>y</sub>/γ<sub>m0</sub> for a simply supported beam (limits the irreversible deformation under service loads).', eq: [['Z<sub>p</sub>f<sub>y</sub>/γ<sub>m0</sub>', `${f(s.Zp / 1000, 2)}×10³ × 250/1.1`, c(k.Md1, 'kN·m')], ['1.2 Z<sub>e</sub> f<sub>y</sub>/γ<sub>m0</sub>', `1.2 × ${f(s.Ze / 1000, 1)}×10³ × 250/1.1`, c(k.Mlim, 'kN·m')], ['M<sub>d</sub> ≥ M<sub>u</sub>', `${f(ch.Mt)} kN·m`, A(k.Md, 'kN·m')]], vis: { bmd: true, stress: true } },
      ];
      if (k.web) steps.push({ t: 'Web buckling and crippling', say: `At the support, bearing length b₁ = ${p.b1} mm.`, why: 'The reaction can buckle the thin web like a column (cl 8.7.3.1, 45° dispersion to mid-depth, λ = 2.5 d/t<sub>w</sub>) or crush it at the root of the flange (cl 8.7.4, 1:2.5 dispersion).', eq: [['λ = 2.5 d/t<sub>w</sub>', `2.5 × ${f(k.d, 1)}/${s.tw}`, c(k.web.lam, '', 1)], ['F<sub>cdw</sub> = (b₁ + n₁) t<sub>w</sub> f<sub>cd</sub>', `(${p.b1} + ${f(k.web.n1, 0)}) × ${s.tw} × ${f(k.web.fcd, 1)}`, c(k.web.Fcdw, 'kN')], ['F<sub>w</sub> = (b₁ + n₂) t<sub>w</sub> f<sub>y</sub>/γ<sub>m0</sub>', `(${p.b1} + ${f(k.web.n2, 1)}) × ${s.tw} × 227.27`, c(k.web.Fw, 'kN')]], vis: { web: true } });
      steps.push({ t: 'Deflection', say: 'Under service (unfactored) load.', why: 'IS 800 Table 6: span/300 for floors with elements not susceptible to cracking (span/360 if brittle finishes).', eq: [['δ = 5wL⁴/(384EI)', `5 × ${f(ws + (sw ? s.w * 0.00981 : 0), 3)} × ${p.L * 1000}⁴/(384 × 2×10⁵ × ${f(s.Ix / 1e4, 1)}×10⁴)`, A(k.defl, 'mm')], ['Limit L/300', `${p.L * 1000}/300`, c(k.dlim, 'mm')]], vis: { defl: true } });
      return {
        scene: { kind: 'beam', L: p.L, wu, sec: s, b1: p.b1 },
        data: [[`${s.name} (SP 6)`, `Z<sub>p</sub> = ${s.Zp / 1000}, Z<sub>e</sub> = ${s.Ze / 1000} ×10³ mm³, I<sub>z</sub> = ${s.Ix / 1e4} ×10⁴ mm⁴`], ['', `h = ${s.D}, b<sub>f</sub> = ${s.B}, t<sub>f</sub> = ${s.tf}, t<sub>w</sub> = ${s.tw}, R₁ = ${s.R1} mm, ${s.w} kg/m`]],
        answers: [ans('Mu', 'Design moment M<sub>u</sub>', 'kN·m', r.Mu), ans('Vu', 'Design shear V<sub>u</sub>', 'kN', r.Vu), ans('Zp', 'Z<sub>p</sub> required', '×10³ mm³', r.ZpReq / 1000), ans('Md', `M<sub>d</sub> of ${s.name} (adopted)`, 'kN·m', k.Md), ans('d', `Deflection of ${s.name}`, 'mm', k.defl, { tolRel: 0.03 })],
        steps,
      };
    },
  };

  P['m4-beam-mv'] = {
    module: 4, title: 'Design a beam for given M and V', method: 'IS 800 cl 8.2.1, 8.4, 8.7.3, 8.7.4',
    presets: [{ label: 'KTU Nov 2025 · Q13', params: { L: 6, Mu: 150, Vu: 210, b1: 100 } }, { label: 'KTU May 2026 · Q13', params: { L: 6.5, Mu: 160, Vu: 220, b1: 100 } }],
    random: () => ({ L: rnd.step(4, 7, 0.5), Mu: rnd.step(80, 250, 10), Vu: rnd.step(100, 260, 10), b1: 100 }),
    statement: (p) => `Design a laterally supported beam of effective span ${g(p.L, 'm')} to resist a factored bending moment of ${g(p.Mu, 'kN·m')} and shear force of ${g(p.Vu, 'kN')}. Stiff bearing length ${g(p.b1, 'mm')}. Fe 410.`,
    make(p) {
      const r = T.designBeam({ L: p.L, Mu: p.Mu, Vu: p.Vu, b1: p.b1 });
      const ch = r.chosen, s = ch.s, k = ch.c;
      return {
        scene: { kind: 'beam', L: p.L, wu: 8 * p.Mu / (p.L * p.L), sec: s, b1: p.b1 },
        data: [[`${s.name} (SP 6)`, `Z<sub>p</sub> = ${s.Zp / 1000}×10³, h = ${s.D}, t<sub>w</sub> = ${s.tw}, t<sub>f</sub> = ${s.tf}, R₁ = ${s.R1} mm`]],
        answers: [ans('Zp', 'Z<sub>p</sub> required', '×10³ mm³', r.ZpReq / 1000), ans('Vd', `V<sub>d</sub> of ${s.name}`, 'kN', k.Vd), ans('Fcdw', 'Web buckling resistance F<sub>cdw</sub>', 'kN', k.web.Fcdw, { tolRel: 0.03 }), ans('Fw', 'Web bearing (crippling) F<sub>w</sub>', 'kN', k.web.Fw)],
        steps: [
          { t: 'Plastic modulus required', say: '', why: 'M<sub>d</sub> = Z<sub>p</sub> f<sub>y</sub>/γ<sub>m0</sub> ≥ M<sub>u</sub>.', eq: [['Z<sub>p</sub>', `${g(p.Mu)}×10⁶ × 1.1/250`, A(r.ZpReq / 1000, '×10³ mm³', 1)], ['Adopt', s.name, c(`${f(s.Zp / 1000, 2)}×10³`)]], vis: { section: true } },
          { t: 'Moment capacity', say: '', why: 'Also ≤ 1.2 Z<sub>e</sub>f<sub>y</sub>/γ<sub>m0</sub>.', eq: [['M<sub>d</sub>', `min(${f(k.Md1)}, ${f(k.Mlim)})`, c(k.Md, 'kN·m')]], vis: { stress: true } },
          { t: 'Shear capacity', say: '', why: 'If V > 0.6V<sub>d</sub> the moment capacity must be reduced (high shear).', eq: [['V<sub>d</sub> = h t<sub>w</sub> f<sub>y</sub>/(√3γ<sub>m0</sub>)', `${s.D}×${s.tw}×250/(${sqrt3}×1.1)`, A(k.Vd, 'kN')], ['0.6V<sub>d</sub> vs V<sub>u</sub>', `${f(0.6 * k.Vd)} vs ${g(p.Vu)}`, c(k.lowShear ? 'low shear' : 'HIGH shear')]], vis: { sfd: true } },
          { t: 'Web buckling', say: 'The web under the support acts like a short column.', why: 'cl 8.7.3.1: effective width b₁ + n₁ (n₁ = h/2, 45°), slenderness 2.5 d/t<sub>w</sub>, f<sub>cd</sub> from curve c.', eq: [['d = h − 2(t<sub>f</sub> + R₁)', `${s.D} − 2(${s.tf} + ${s.R1})`, c(k.d, 'mm', 1)], ['λ = 2.5 d/t<sub>w</sub>', '', c(k.web.lam, '', 1)], ['f<sub>cd</sub> (curve c)', '', c(k.web.fcd, 'N/mm²')], ['F<sub>cdw</sub>', `(${p.b1} + ${f(k.web.n1, 0)}) × ${s.tw} × ${f(k.web.fcd, 1)}`, A(k.web.Fcdw, 'kN')]], vis: { web: true } },
          { t: 'Web bearing (crippling)', say: '', why: 'cl 8.7.4: n₂ = 2.5(t<sub>f</sub> + R₁), a 1:2.5 slope through the flange and root.', eq: [['F<sub>w</sub> = (b₁ + n₂) t<sub>w</sub> f<sub>y</sub>/γ<sub>m0</sub>', `(${p.b1} + ${f(k.web.n2, 1)}) × ${s.tw} × 250/1.1`, A(k.web.Fw, 'kN')]], vis: { web: true } },
        ],
      };
    },
  };

  /* ================================================================ MODULE 5 */
  const SPN = { sal: 'Sal', teak: 'Teak', deodar: 'Deodar', B: 'Group B', bakul: 'Bakul (Group B)', A: 'Group A', C: 'Group C' };
  P['m5-tbeam'] = {
    module: 5, title: 'Design a timber beam', method: 'IS 883:1994 cl 7.5 · working stress',
    presets: [
      { label: 'KTU Jun 2024 · Q14 (Teak)', params: { species: 'teak', w: 10, Lc: 5, bearing: 250 } },
      { label: 'KTU Nov 2024 · Q14 (Sal)', params: { species: 'sal', w: 16, Lc: 5, bearing: 150, assumeB: true } },
      { label: 'KTU Nov 2025 · Q14 (Sal)', params: { species: 'sal', w: 16, Lc: 5, bearing: 250 } },
      { label: 'KTU May 2025 · Q14 (Deodar)', params: { species: 'deodar', w: 16, Lc: 6.5, bearing: 150, assumeB: true } },
      { label: 'KTU May 2026 · Q14 (Deodar)', params: { species: 'deodar', w: 20, Lc: 5.6, bearing: 150, assumeB: true } },
      { label: 'KTU Dec 2023 · Q14 (room, Sal)', params: { species: 'sal', w: 16.1, Lc: 4.2, bearing: 300, room: true } },
    ],
    random: () => ({ species: rnd.pick(['sal', 'teak', 'deodar']), w: rnd.step(6, 20, 1), Lc: rnd.step(3, 6, 0.5), bearing: rnd.pick([150, 200, 250]) }),
    statement: (p) => p.room ? `The roof of a room of clear size 4.2 × 11.7 m is supported on two <b>Sal</b> beams equally spaced (spacing 11.7/3 = 3.9 m). Walls are 300 mm thick. Roof covering ${g(2.5, 'kN/m²')}, live load ${g(1.5, 'kN/m²')}. Design the beam. <span class="muted small">(w = 4.0 × 3.9 + 0.5 self-weight (assumed) = ${g(p.w, 'kN/m')})</span>` : `Design a ${g(SPN[p.species])} beam to carry a UDL of ${g(p.w, 'kN/m')} including self-weight. Simply supported over a clear span of ${g(p.Lc, 'm')}, end bearing ${g(p.bearing, 'mm')}${p.assumeB ? ' <span class="muted small">(assumed)</span>' : ''}. Inside location, Grade I.`,
    make(p) {
      const r = T.timberBeam({ species: p.species, w: p.w, Lc: p.Lc, bearing: p.bearing });
      const z = r.fin, tb = r.tb;
      const steps = [
        { t: 'Permissible stresses (IS 883 Table 1)', say: `${tb.name}, inside location, Grade I.`, why: 'Timber is designed by the working stress method: actual stresses under service load must stay below permissible values that already contain the safety margin.', eq: [['f<sub>b</sub> (bending)', tb.src, c(r.fb, 'N/mm²')], ['H (horizontal shear)', '', c(r.H, 'N/mm²')], ['f<sub>c⊥</sub> (bearing)', '', c(r.fcn, 'N/mm²')], ['E', '', c(r.E, 'N/mm²', 0)]], vis: {} },
        { t: 'Effective span and moment', say: 'Effective span = clear span + bearing (centre to centre of bearings).', why: 'IS 883 cl 7.5.2: distance between supports plus half the bearing at each end.', eq: [['L<sub>e</sub>', `${g(p.Lc)} + ${g(p.bearing / 1000)}`, A(r.Le, 'm', 3)], ['M = wL<sub>e</sub>²/8', `${g(p.w)} × ${f(r.Le, 3)}²/8`, A(r.M, 'kN·m', 3)]], vis: { load: true, bmd: true } },
        { t: 'Section modulus required', say: '', why: 'f = M/Z ≤ f<sub>b</sub>.', eq: [['Z = M/f<sub>b</sub>', `${f(r.M, 3)}×10⁶/${g(r.fb)}`, A(r.Zreq / 1000, '×10³ mm³', 1)], ['Try D ≈ 2b → b = ∛(1.5Z)', `round up`, c(`b = ${r.b0} mm`)], ['D = √(6Z/b)', `√(6 × ${f(r.Zreq, 0)}/${r.b0})`, c(`${r.D0} mm`)]], vis: { section: true } },
        { t: 'Form factor and bending check', say: z.D > 300 ? `D = ${z.D} mm > 300 mm, so the form factor K₆ reduces f<sub>b</sub>.` : 'D ≤ 300 mm: no form factor.', why: 'IS 883 cl 7.5.4: deep rectangular beams are relatively weaker; K₆ = 0.81(D² + 89400)/(D² + 55000) for D > 300 mm.', eq: [['Adopt b × D', '', A(`${z.b} × ${z.D} mm`)], ['K₆', '', c(z.k6, '', 3)], ['f<sub>b,actual</sub> = M/Z', `${f(r.M, 3)}×10⁶/(${z.b}×${z.D}²/6)`, c(z.fbAct, 'N/mm²', 3)], ['≤ K₆ f<sub>b</sub>', '', c(z.fbEff, 'N/mm²', 3)]], vis: { section: true, stress: true } },
        { t: 'Horizontal shear', say: 'Loads within D of the support go straight into it.', why: 'IS 883 cl 7.5.7: for a UDL, V = (W/2)(1 − 2D/L); H = 3V/(2bD) ≤ permissible horizontal shear.', eq: [['V = (W/2)(1 − 2D/L)', `(${f(r.W, 2)}/2)(1 − 2×${z.D / 1000}/${f(r.Le, 3)})`, c(z.V, 'kN', 3)], ['H = 3V/(2bD)', `3×${f(z.V, 3)}×1000/(2×${z.b}×${z.D})`, A(z.Hact, 'N/mm²', 3)], ['≤ H<sub>perm</sub>', '', c(r.H, 'N/mm²')]], vis: { shear: true } },
        { t: 'Bearing', say: '', why: 'The end reaction must not crush the fibres across the grain: length ≥ R/(b f<sub>c⊥</sub>), and ≥ 75 mm (cl 7.5.8.1).', eq: [['Length needed = R/(b f<sub>c⊥</sub>)', `${f(z.R, 2)}×1000/(${z.b}×${r.fcn})`, c(z.lbReq, 'mm', 1)], ['Provided', '', c(p.bearing, 'mm', 0)]], vis: { bearing: true } },
        { t: 'Deflection', say: '', why: 'IS 883 cl 7.5.9: ≤ L/240 (L/360 with brittle finishes).', eq: [['δ = 5wL⁴/(384EI)', `5×${g(p.w)}×${f(r.Le * 1000, 0)}⁴/(384×${r.E}×${z.b}×${z.D}³/12)`, A(z.defl, 'mm')], ['L/240', '', c(z.dlim, 'mm')]], vis: { defl: true } },
      ];
      return {
        scene: { kind: 'tbeam', Lc: p.Lc, Le: r.Le, w: p.w, b: z.b, D: z.D, species: SPN[p.species] },
        data: [[tb.name, `${tb.src}`], ['Inside, Grade I', `f<sub>b</sub> ${r.fb}, H ${r.H}, f<sub>c⊥</sub> ${r.fcn}, E ${r.E} N/mm²`]],
        answers: [ans('Le', 'Effective span', 'm', r.Le, { tolRel: 0.005 }), ans('M', 'Maximum bending moment', 'kN·m', r.M), ans('Z', 'Section modulus required', '×10³ mm³', r.Zreq / 1000), ans('H', `Shear stress H for ${z.b}×${z.D}`, 'N/mm²', z.Hact, { tolRel: 0.03 }), ans('d', `Deflection of ${z.b}×${z.D}`, 'mm', z.defl, { tolRel: 0.03 })],
        steps,
      };
    },
  };

  P['m5-tcol'] = {
    module: 5, title: 'Design a solid timber column', method: 'IS 883:1994 cl 7.6.1',
    presets: [
      { label: 'KTU Jun 2024 · Q15 / Nov 2025 · Q15 (Deodar)', params: { species: 'deodar', P: 650, Le: 4, loc: 'inside' } },
      { label: 'KTU Nov 2024 · Q15 (Group B, open shed)', params: { species: 'B', P: 600, Le: 3.2, loc: 'outside' } },
      { label: 'KTU May 2025 · Q15 (Bakul, Group B)', params: { species: 'bakul', P: 550, Le: 3, loc: 'outside' } },
      { label: 'KTU May 2026 · Q15 (Group B, open shed)', params: { species: 'B', P: 550, Le: 3.5, loc: 'outside' } },
    ],
    random: () => ({ species: rnd.pick(['sal', 'teak', 'deodar', 'B']), P: rnd.step(150, 700, 50), Le: rnd.step(2.5, 5, 0.5), loc: rnd.pick(['inside', 'outside']) }),
    statement: (p) => `Design a square solid column of ${g(SPN[p.species])} timber to carry an axial load of ${g(p.P, 'kN')}. Effective length ${g(p.Le, 'm')}. Location: ${p.loc === 'outside' ? 'open shed (outside location)' : 'inside'}.`,
    make(p) {
      const r = T.timberColumn({ species: p.species, P: p.P, Le: p.Le, loc: p.loc });
      const cc = r.c, tb = r.tb;
      const fcpTxt = p.loc === 'outside' && tb.src.includes('Table 3') ? `${tb.fcp[0]} × 5/6` : tb.src;
      return {
        scene: { kind: 'tcol', Le: p.Le, d: r.d, sd: cc.sd, K8: r.K8, kind2: cc.kind, fcp: r.fcp, E: r.E },
        data: [[tb.name, tb.src], [p.loc === 'outside' ? 'Outside location' : 'Inside location', `f<sub>c∥</sub> = ${f(r.fcp, 2)} N/mm², E = ${r.E} N/mm²`]],
        answers: [ans('fcp', 'Permissible f<sub>c∥</sub>', 'N/mm²', r.fcp), ans('K8', 'K₈', '', r.K8, { alt: [r.K8old] }), ans('sd', `S/d for ${r.d} × ${r.d}`, '', cc.sd), ans('fc', 'Permissible stress f<sub>c</sub>', 'N/mm²', cc.fc, { alt: [r.cOld.fc] }), ans('Pc', 'Safe load of the column', 'kN', cc.Pc, { alt: [r.cOld.Pc] })],
        steps: [
          { t: 'Permissible stress parallel to grain', say: '', why: 'IS 883 Table 1 (species) or Table 3 (group). For outside locations the inside value × 5/6; wet × 2/3.', eq: [['f<sub>c∥</sub>', fcpTxt, A(r.fcp, 'N/mm²', 3)], ['E', '', c(r.E, 'N/mm²', 0)]], vis: {} },
          { t: 'Trial size (as a short column)', say: '', why: 'Start from P/f<sub>c∥</sub>; slenderness will reduce the stress, so the size may grow.', eq: [['d = √(P/f<sub>c∥</sub>)', `√(${g(p.P)}×1000/${f(r.fcp, 3)})`, c(`${f(Math.sqrt(p.P * 1000 / r.fcp), 1)} → ${r.first.d} mm`)]], vis: { section: true } },
          { t: 'Slenderness class', say: 'S/d decides which formula applies.', why: 'IS 883 cl 7.6.1: short S/d ≤ 11; intermediate 11 < S/d ≤ K₈; long S/d > K₈ (max 50). K₈ = 0.584√(E/f<sub>c∥</sub>) as printed in IS 883:1994 (0.702 in IS 883:1970; both accepted here).', eq: [['K₈ = 0.584√(E/f<sub>c∥</sub>)', `0.584√(${r.E}/${f(r.fcp, 3)})`, A(r.K8, '', 2)], ['S/d', `${p.Le * 1000}/${r.d}`, A(cc.sd, '', 2)], ['Class', '', c(cc.kind)]], vis: { chart: true } },
          { t: 'Permissible compressive stress', say: '', why: cc.kind === 'short' ? 'Short: f<sub>c</sub> = f<sub>c∥</sub>.' : cc.kind === 'intermediate' ? 'Intermediate: f<sub>c</sub> = f<sub>c∥</sub>[1 − ⅓(S/(K₈d))⁴].' : 'Long: f<sub>c</sub> = 0.329E/(S/d)².', eq: [['f<sub>c</sub>', cc.kind === 'intermediate' ? `${f(r.fcp, 3)}[1 − ⅓(${f(cc.sd, 2)}/${f(r.K8, 2)})⁴]` : cc.kind === 'long' ? `0.329 × ${r.E}/${f(cc.sd, 2)}²` : '', A(cc.fc, 'N/mm²', 3)]], vis: { chart: true } },
          { t: 'Safe load', say: r.d > r.first.d ? `The trial ${r.first.d} mm section was not enough; increased to ${r.d} mm.` : '', why: 'P = f<sub>c</sub> × d².', eq: [['P = f<sub>c</sub> d²', `${f(cc.fc, 3)} × ${r.d}²`, A(cc.Pc, 'kN')], ['≥ applied', '', c(p.P, 'kN', 0)], ['Adopt', '', A(`${r.d} × ${r.d} mm`)]], vis: { section: true, load: true } },
        ],
      };
    },
  };

  P['m5-flitch'] = {
    module: 5, title: 'Flitched beam stresses', method: 'Transformed section (m = E<sub>s</sub>/E<sub>w</sub>)',
    presets: [{ label: 'KTU Dec 2023 · Q15', params: { b: 50, D: 150, bs: 50, ts: 6, m: 15, L: 3, Pc: 1 } }],
    random: () => ({ b: rnd.pick([50, 75, 100]), D: rnd.pick([150, 200, 250]), bs: rnd.pick([50, 75]), ts: rnd.pick([6, 8, 10]), m: rnd.pick([15, 20]), L: rnd.step(2, 4, 0.5), Pc: rnd.step(1, 6, 0.5) }),
    statement: (p) => `A rectangular wooden beam ${g(p.b, 'mm')} wide and ${g(p.D, 'mm')} deep is reinforced by screwing a steel plate ${g(p.ts, 'mm')} thick and ${g(p.bs, 'mm')} wide at the bottom. The beam is simply supported over ${g(p.L, 'm')} and loaded at the centre by ${g(p.Pc, 'kN')}. Find the maximum stress in the steel plate and the timber. E<sub>s</sub>/E<sub>w</sub> = ${g(p.m)}.`,
    make(p) {
      const r = T.flitchBottom(p);
      return {
        scene: { kind: 'flitch', b: p.b, D: p.D, bs: p.bs, ts: p.ts, m: p.m, ybar: r.ybar, sw: r.sw, ss: r.ss },
        data: [['m', `${p.m}`]],
        answers: [ans('y', 'Neutral axis height from the bottom of the plate', 'mm', r.ybar), ans('I', 'I of the equivalent timber section', '×10⁶ mm⁴', r.I / 1e6), ans('sw', 'Max stress in timber (top)', 'N/mm²', r.sw), ans('ss', 'Max stress in steel (bottom)', 'N/mm²', r.ss)],
        steps: [
          { t: 'Turn the steel into equivalent timber', say: `Steel is ${p.m}× stiffer, so a strip of steel acts like a ${p.m}× wider strip of timber.`, why: 'Both materials bend together (same strain at the same level), so steel carries m times the stress of timber at that level. Widening the plate by m makes one material that ordinary bending theory can handle.', eq: [['Equivalent width of plate = m b<sub>s</sub>', `${g(p.m)} × ${g(p.bs)}`, c(p.m * p.bs, 'mm', 0)], ['Equivalent area', `${p.m * p.bs} × ${g(p.ts)}`, c(r.As, 'mm²', 0)]], vis: { trans: true } },
          { t: 'Neutral axis', say: 'Measured from the bottom of the plate.', why: 'NA passes through the centroid of the transformed section.', eq: [['ȳ = ΣAy/ΣA', `(${r.At}×${f(r.yt, 1)} + ${r.As}×${f(r.ys, 1)})/(${r.At} + ${r.As})`, A(r.ybar, 'mm')]], vis: { trans: true, na: true } },
          { t: 'Moment of inertia', say: '', why: 'Parallel axis theorem: I = Σ(I<sub>own</sub> + A d²).', eq: [['I', `${p.b}×${p.D}³/12 + ${r.At}×${f(r.yt - r.ybar, 2)}² + ${p.m * p.bs}×${p.ts}³/12 + ${r.As}×${f(r.ybar - r.ys, 2)}²`, A(r.I / 1e6, '×10⁶ mm⁴', 3)]], vis: { trans: true, na: true } },
          { t: 'Bending moment', say: '', why: 'Central point load: M = PL/4.', eq: [['M = PL/4', `${g(p.Pc)} × ${g(p.L)}/4`, c(r.M, 'kN·m', 3)]], vis: { na: true } },
          { t: 'Stresses', say: 'Timber is highest at the top; steel at the bottom (then multiply by m).', why: 'f = My/I; for steel f<sub>s</sub> = m × My/I.', eq: [['f<sub>w</sub> = M y<sub>top</sub>/I', `${f(r.M, 3)}×10⁶ × ${f(r.ytop, 2)} / ${f(r.I, 0)}`, A(r.sw, 'N/mm²', 3)], ['f<sub>s</sub> = m M ȳ/I', `${p.m} × ${f(r.M, 3)}×10⁶ × ${f(r.ybar, 2)} / ${f(r.I, 0)}`, A(r.ss, 'N/mm²', 3)]], vis: { na: true, stress: true } },
        ],
      };
    },
  };

  /* ---------------- problem factory ---------------- */
  window.PROBLEMS = P;
  window.makeProblem = (gen, params) => {
    const def = P[gen]; const p = params || def.random();
    const pr = def.make(p);
    pr.id = gen; pr.def = def; pr.params = p; pr.statement = def.statement(p);
    return pr;
  };
})();
