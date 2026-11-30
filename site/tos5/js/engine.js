/* =====================================================================
   TOS V engine — KTU AET301 (2021 scheme)
   Limit state design of steel to IS 800:2007, sections from SP 6(1):1964,
   working stress design of timber to IS 883:1994.
   Every function returns plain numbers (N, mm, kN, kN·m) plus the
   intermediate values used by the step-by-step solutions.
   Cross-checked by tools/tos5_verify.py (independent Python code).
   ===================================================================== */
(function (root) {
  'use strict';
  const sq = Math.sqrt, PI = Math.PI;
  const E = 2e5;                       // N/mm², IS 800 cl 2.2.4.1
  const G = { m0: 1.10, m1: 1.25, mb: 1.25, mwShop: 1.25, mwField: 1.50 }; // IS 800 Table 5
  const fmt = (x, d = 2) => {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    const v = Math.abs(x) < 1e-9 ? 0 : x;
    const s = v.toFixed(d);
    return d > 0 ? s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : s;
  };
  const up = (x, s) => Math.ceil(x / s - 1e-9) * s;     // round up to multiple of s
  const down = (x, s) => Math.floor(x / s + 1e-9) * s;

  /* ---------------- materials ---------------- */
  const STEEL = { fy: 250, fu: 410, name: 'Fe 410 (E 250)' };       // IS 2062, t < 20 mm
  const BOLT = { '4.6': { fub: 400, fyb: 240 }, '5.6': { fub: 500, fyb: 300 }, '8.8': { fub: 800, fyb: 640 } }; // IS 1367
  const holeDia = (d) => d + (d <= 14 ? 1 : d <= 24 ? 2 : 3);   // IS 800 Table 19 (standard clearance)

  /* ---------------- SP 6(1):1964 sections ----------------
     I-sections: w kg/m, A mm², D, B, tf, tw, R1 mm, Ixx, Iyy (×10⁴ mm⁴),
     rz, ry mm, Ze, Zp (×10³ mm³) */
  const ISMB = [
    ['ISMB 150', 14.9, 1900, 150, 80, 7.6, 4.8, 9, 726.4, 52.6, 61.8, 16.6, 96.9, 110.48],
    ['ISMB 175', 19.3, 2462, 175, 90, 8.6, 5.5, 10, 1271.8, 85.0, 71.9, 18.6, 145.4, 166.08],
    ['ISMB 200', 25.4, 3233, 200, 100, 10.8, 5.7, 11, 2235.4, 150.0, 83.2, 21.5, 223.5, 253.86],
    ['ISMB 225', 31.2, 3972, 225, 110, 11.8, 6.5, 12, 3441.8, 218.3, 93.1, 23.4, 305.9, 348.27],
    ['ISMB 250', 37.3, 4755, 250, 125, 12.5, 6.9, 13, 5131.6, 334.5, 103.9, 26.5, 410.5, 465.71],
    ['ISMB 300', 44.2, 5626, 300, 140, 12.4, 7.5, 14, 8603.6, 453.9, 123.7, 28.4, 573.6, 651.74],
    ['ISMB 350', 52.4, 6671, 350, 140, 14.2, 8.1, 14, 13630.3, 537.7, 142.9, 28.4, 778.9, 889.57],
    ['ISMB 400', 61.6, 7846, 400, 140, 16.0, 8.9, 14, 20458.4, 622.1, 161.5, 28.2, 1022.9, 1176.18],
    ['ISMB 450', 72.4, 9227, 450, 150, 17.4, 9.4, 15, 30390.8, 834.0, 181.5, 30.1, 1350.7, 1533.36],
    ['ISMB 500', 86.9, 11074, 500, 180, 17.2, 10.2, 17, 45218.3, 1369.8, 202.1, 35.2, 1808.7, 2074.67],
    ['ISMB 550', 103.7, 13211, 550, 190, 19.3, 11.2, 18, 64893.6, 1833.8, 221.6, 37.3, 2359.8, 2711.98],
    ['ISMB 600', 122.6, 15621, 600, 210, 20.8, 12.0, 20, 91813.0, 2651.0, 242.4, 41.2, 3060.4, 3510.63],
  ];
  // ISHB columns: name, kg/m, A, D, B, tf, tw, R1, Ixx, Iyy, rz, ry
  const ISHB = [
    ['ISHB 150', 27.1, 3448, 150, 150, 9.0, 5.4, 8, 1456.6, 431.7, 65.0, 35.4],
    ['ISHB 200', 37.3, 4754, 200, 200, 9.0, 6.1, 9, 3608.0, 967.1, 87.1, 45.1],
    ['ISHB 225', 43.1, 5494, 225, 225, 9.1, 6.5, 10, 5279.5, 1353.8, 98.0, 49.6],
    ['ISHB 250', 51.0, 6496, 250, 250, 9.7, 6.9, 10, 7736.5, 1961.3, 109.1, 54.9],
    ['ISHB 250', 54.7, 6971, 250, 250, 9.7, 8.8, 10, 7983.6, 2011.7, 107.0, 53.7],
    ['ISHB 300', 58.8, 7485, 300, 250, 10.6, 7.6, 11, 12545.2, 2193.6, 129.5, 54.1],
    ['ISHB 300', 63.0, 8025, 300, 250, 10.6, 9.4, 11, 12950.6, 2246.0, 127.0, 52.9],
    ['ISHB 350', 67.4, 8591, 350, 250, 11.6, 8.3, 12, 19159.7, 2451.4, 149.3, 53.4],
    ['ISHB 350', 72.4, 9221, 350, 250, 11.6, 10.1, 12, 19802.8, 2510.5, 146.5, 52.2],
    ['ISHB 400', 77.4, 9866, 400, 250, 12.7, 9.1, 14, 28083.5, 2727.6, 168.7, 52.6],
    ['ISHB 400', 82.2, 10466, 400, 250, 12.7, 10.6, 14, 28823.5, 2787.0, 165.9, 51.6],
    ['ISHB 450', 87.2, 11114, 450, 250, 13.7, 9.8, 15, 40349.9, 3045.0, 190.5, 52.3],
  ];
  // Angles: name, a (long leg), b, t, A mm², Cx (from back of short leg, i.e. centroid distance measured across the long leg), Cy, rvv mm, kg/m
  const ISA = [
    ['ISA 50×50×6', 50, 50, 6, 568, 14.5, 14.5, 9.6, 4.5],
    ['ISA 60×60×6', 60, 60, 6, 684, 16.9, 16.9, 11.6, 5.4],
    ['ISA 65×65×6', 65, 65, 6, 744, 18.1, 18.1, 12.6, 5.8],
    ['ISA 65×65×8', 65, 65, 8, 976, 18.9, 18.9, 12.5, 7.7],
    ['ISA 70×70×6', 70, 70, 6, 806, 19.4, 19.4, 13.6, 6.3],
    ['ISA 75×75×6', 75, 75, 6, 866, 20.6, 20.6, 14.6, 6.8],
    ['ISA 75×75×8', 75, 75, 8, 1138, 21.4, 21.4, 14.5, 8.9],
    ['ISA 80×80×6', 80, 80, 6, 929, 21.8, 21.8, 15.6, 7.3],
    ['ISA 80×80×8', 80, 80, 8, 1221, 22.7, 22.7, 15.5, 9.6],
    ['ISA 90×90×6', 90, 90, 6, 1047, 24.2, 24.2, 17.6, 8.2],
    ['ISA 90×90×8', 90, 90, 8, 1379, 25.1, 25.1, 17.5, 10.8],
    ['ISA 100×100×6', 100, 100, 6, 1167, 26.7, 26.7, 19.6, 9.2],
    ['ISA 100×100×8', 100, 100, 8, 1539, 27.6, 27.6, 19.5, 12.1],
    ['ISA 100×100×10', 100, 100, 10, 1903, 28.4, 28.4, 19.4, 14.9],
    ['ISA 75×50×6', 75, 50, 6, 716, 24.4, 11.9, 10.7, 5.6],
    ['ISA 75×50×8', 75, 50, 8, 938, 25.2, 12.7, 10.6, 7.4],
    ['ISA 90×60×6', 90, 60, 6, 865, 28.7, 14.0, 12.8, 6.8],
    ['ISA 90×60×8', 90, 60, 8, 1137, 29.6, 14.8, 12.7, 8.9],
    ['ISA 100×65×6', 100, 65, 6, 955, 32.0, 14.8, 14.0, 7.5],
    ['ISA 100×65×8', 100, 65, 8, 1259, 32.9, 15.7, 13.9, 9.9],
    ['ISA 100×75×6', 100, 75, 6, 1010, 30.5, 18.0, 16.0, 7.9],
    ['ISA 100×75×8', 100, 75, 8, 1336, 31.4, 18.9, 15.9, 10.5],
    ['ISA 125×75×8', 125, 75, 8, 1538, 41.4, 17.0, 16.3, 12.1],
    ['ISA 125×75×10', 125, 75, 10, 1902, 42.3, 17.9, 16.2, 14.9],
  ].map(([name, a, b, t, A, Cx, Cy, rvv, w]) => ({ name, a, b, t, A, Cx, Cy, rvv, w }));
  // SP 6 standard back marks (gauge from heel) for one line of fasteners
  const GAUGE = { 50: 28, 60: 35, 65: 35, 70: 40, 75: 40, 80: 45, 90: 50, 100: 60, 125: 75 };

  const beamSec = (row) => ({ name: row[0], w: row[1], A: row[2], D: row[3], B: row[4], tf: row[5], tw: row[6], R1: row[7], Ix: row[8] * 1e4, Iy: row[9] * 1e4, rz: row[10], ry: row[11], Ze: row[12] * 1e3, Zp: row[13] * 1e3 });
  const colSec = (row) => ({ name: row[0], w: row[1], label: `${row[0]} @ ${row[1]} kg/m`, A: row[2], D: row[3], B: row[4], tf: row[5], tw: row[6], R1: row[7], Ix: row[8] * 1e4, Iy: row[9] * 1e4, rz: row[10], ry: row[11] });
  const SECTIONS = { ISMB: ISMB.map(beamSec), ISHB: ISHB.map(colSec), ISA };
  const findCol = (name, w) => SECTIONS.ISHB.find((s) => s.name === name && Math.abs(s.w - w) < 0.05) || SECTIONS.ISMB.find((s) => s.name === name);
  const findAngle = (name) => ISA.find((s) => s.name === name);

  /* =================== MODULE 1 — connections =================== */
  // IS 800 cl 10.3.3 shear, 10.3.4 bearing. Returns kN.
  function boltStrength(o) {
    const d = o.d, grade = o.grade || '4.6', fub = BOLT[grade].fub, fu = o.fu || STEEL.fu;
    const d0 = holeDia(d);
    const Anb = 0.78 * PI * d * d / 4, Asb = PI * d * d / 4;
    const nn = o.nn === undefined ? 1 : o.nn, ns = o.ns || 0;
    const bpk = o.tpk && o.tpk > 6 ? 1 - 0.0125 * o.tpk : 1;          // cl 10.3.3.3 packing
    const Vnsb = fub / sq(3) * (nn * Anb + ns * Asb) * bpk;
    const Vdsb = Vnsb / G.mb / 1000;
    const e = o.e, p = o.p;
    const kbParts = { e: e / (3 * d0), p: p ? p / (3 * d0) - 0.25 : Infinity, f: fub / fu, one: 1 };
    const kb = Math.min(kbParts.e, kbParts.p, kbParts.f, 1);
    const Vdpb = 2.5 * kb * d * o.t * fu / G.mb / 1000;
    return { d, d0, grade, fub, fu, Anb, Asb, nn, ns, bpk, Vdsb, kb, kbParts, t: o.t, e, p, Vdpb, value: Math.min(Vdsb, Vdpb) };
  }
  // standard detailing used by this app: e = 1.5 d0, p = 2.5 d, both rounded up to 5 mm
  const detailing = (d) => { const d0 = holeDia(d); return { d0, e: up(1.5 * d0, 5), p: up(2.5 * d, 5) }; };

  // Lap joint design (plates b × t1 and b × t2, factored load P kN)
  function lapJoint(o) {
    const { b, t1, t2, d, P } = o; const grade = o.grade || '4.6';
    const det = { d0: holeDia(d), e: o.e || detailing(d).e, p: o.p || detailing(d).p };
    const t = Math.min(t1, t2);
    const bs = boltStrength({ d, grade, t, e: det.e, p: det.p, nn: 1 });
    const n = Math.ceil(P / bs.value - 1e-9);
    const perRow = Math.max(1, Math.floor((b - 2 * det.e) / det.p + 1e-9) + 1);
    const m = Math.min(perRow, n), rows = Math.ceil(n / m), nProv = m * rows;
    const An = (b - m * det.d0) * t;
    const Tdn = 0.9 * An * STEEL.fu / G.m1 / 1000;
    const Tdg = b * t * STEEL.fy / G.m0 / 1000;
    const joint = Math.min(nProv * bs.value, Tdn);
    const lj = (rows - 1) * det.p;
    return { ...o, grade, det, t, bolt: bs, n, perRow, m, rows, nProv, An, Tdn, Tdg, joint, eff: joint / Tdg * 100, lj, longJoint: lj > 15 * d };
  }
  // Strength & efficiency of a given lap joint
  function jointStrength(o) {
    const { b, t, d, nb, rowsAcross, e, p } = o; const grade = o.grade || '4.6';
    const bs = boltStrength({ d, grade, t, e, p, nn: 1 });
    const An = (b - rowsAcross * bs.d0) * t;
    const Tdn = 0.9 * An * STEEL.fu / G.m1 / 1000;
    const Tdg = b * t * STEEL.fy / G.m0 / 1000;
    const boltsT = nb * bs.value;
    const joint = Math.min(boltsT, Tdn, Tdg);
    return { ...o, grade, bolt: bs, An, Tdn, Tdg, boltsT, joint, eff: joint / Tdg * 100, effAlt: joint / (0.9 * b * t * STEEL.fu / G.m1 / 1000) * 100 };
  }
  // Single cover butt joint: bolts in single shear; packing on the thinner plate side
  function buttJoint(o) {
    const { d, tc, ta, tb, P } = o; const grade = o.grade || '4.6';
    const det = { d0: holeDia(d), e: detailing(d).e, p: detailing(d).p };
    const thin = Math.min(ta, tb), thick = Math.max(ta, tb), tpk = thick - thin;
    const sideThick = boltStrength({ d, grade, t: Math.min(tc, thick), e: det.e, p: det.p, nn: 1 });
    const sideThin = boltStrength({ d, grade, t: Math.min(tc, thin), e: det.e, p: det.p, nn: 1, tpk });
    const out = { ...o, grade, det, thin, thick, tpk, sideThick, sideThin };
    if (P) { out.nThick = Math.ceil(P / sideThick.value - 1e-9); out.nThin = Math.ceil(P / sideThin.value - 1e-9); }
    return out;
  }

  // Fillet weld: strength per mm, IS 800 cl 10.5.7
  const fwd = (field) => STEEL.fu / (sq(3) * (field ? G.mwField : G.mwShop));
  function minWeld(tThick) { return tThick <= 10 ? 3 : tThick <= 20 ? 5 : tThick <= 32 ? 6 : 8; } // IS 800 Table 21
  // angle (or flat) lapped on a gusset with side fillet welds, balanced about the centroid
  function weldAngle(o) {
    const field = !!o.field; const f = fwd(field);
    let P = o.P, full = null;
    if (o.fullStrength) { full = o.A * STEEL.fy / G.m0 / 1000; P = full; }
    const tThick = Math.max(o.t, o.tg), tThin = Math.min(o.t, o.tg);
    const sMinRaw = minWeld(tThick), sMin = Math.min(sMinRaw, tThin);
    const sMax = o.flat ? o.t - 1.5 : 0.75 * o.t;                       // square edge t − 1.5 ; rounded toe ¾ t (cl 10.5.8)
    let s = Math.floor(sMax + 1e-9); if (s < sMin) s = sMin;
    const q = 0.7 * s * f;                                              // N per mm
    const Lw = P * 1000 / q;
    const c = o.flat ? o.a / 2 : o.Cx;                                  // force line from heel
    const L1 = Lw * (o.a - c) / o.a, L2 = Lw * c / o.a;                // heel side, toe side
    return { ...o, field, fwd: f, P, full, tThick, tThin, sMinRaw, sMin, sMax, s, tt: 0.7 * s, q, Lw, c, L1, L2 };
  }
  // flat plate welded with side welds limited by overlap; returns required size
  function weldOverlap(o) {
    const f = fwd(o.field); const Lavail = 2 * o.Lov + (o.endWeld ? o.b : 0);
    const sReqSide = o.P * 1000 / (2 * o.Lov * 0.7 * f);
    const sReq = o.P * 1000 / (Lavail * 0.7 * f);
    const sMax = o.t - 1.5, sMin = Math.min(minWeld(Math.max(o.t, o.tg)), Math.min(o.t, o.tg));
    const s = Math.max(sMin, up(sReq, 0.5));
    return { ...o, fwd: f, Lavail, sReqSide, sReq, sMax, sMin, s, ok: s <= sMax + 1e-9 };
  }
  function buttWeld(o) { // full penetration: strength = Lw te fy / γmw (cl 10.5.7.1.1)
    const te = Math.min(o.t1, o.t2), gm = o.field ? G.mwField : G.mwShop;
    return { ...o, te, gm, Td: o.L * te * STEEL.fy / gm / 1000 };
  }

  /* =================== MODULE 2 — tension members =================== */
  const Tdg = (Ag) => Ag * STEEL.fy / G.m0 / 1000;
  function blockShear(Avg, Avn, Atg, Atn) {
    const t1 = (Avg * STEEL.fy / (sq(3) * G.m0) + 0.9 * Atn * STEEL.fu / G.m1) / 1000;
    const t2 = (0.9 * Avn * STEEL.fu / (sq(3) * G.m1) + Atg * STEEL.fy / G.m0) / 1000;
    return { t1, t2, Tdb: Math.min(t1, t2) };
  }
  // single angle, one line of n bolts in the connected leg (cl 6.3.3, 6.4)
  function angleBolted(o) {
    const ang = o.angle, d0 = holeDia(o.d), t = ang.t;
    const conn = o.connLong === false ? ang.b : ang.a, out = o.connLong === false ? ang.a : ang.b;
    const g = o.g !== undefined ? o.g : GAUGE[conn];
    const edge = conn - g;                                               // bolt line to toe of connected leg
    const e = o.e, p = o.p, n = o.n;
    const Lc = (n - 1) * p;
    const Anc = (conn - t / 2 - d0) * t, Ago = (out - t / 2) * t;
    const w = out, w1 = g, bs = w + w1 - t;
    let beta = 1.4 - 0.076 * (w / t) * (STEEL.fy / STEEL.fu) * (bs / Lc);
    const bmax = STEEL.fu * G.m0 / (STEEL.fy * G.m1);
    const betaRaw = beta; beta = Math.max(0.7, Math.min(beta, bmax));
    const tdg = Tdg(ang.A);
    const tdn = (0.9 * Anc * STEEL.fu / G.m1 + beta * Ago * STEEL.fy / G.m0) / 1000;
    const Avg = (Lc + e) * t, Avn = (Lc + e - (n - 0.5) * d0) * t, Atg = edge * t, Atn = (edge - 0.5 * d0) * t;
    const bsr = blockShear(Avg, Avn, Atg, Atn);
    const alpha = n <= 2 ? 0.6 : n === 3 ? 0.7 : 0.8;
    const An = Anc + Ago;
    const tdnAlpha = alpha * An * STEEL.fu / G.m1 / 1000;
    const Td = Math.min(tdg, tdn, bsr.Tdb);
    return { ...o, d0, conn, out, g, edge, Lc, Anc, Ago, An, w, w1, bs, betaRaw, beta, bmax, tdg, tdn, Avg, Avn, Atg, Atn, ...bsr, alpha, tdnAlpha, Td, gov: Td === tdg ? 'yielding of gross section' : Td === tdn ? 'rupture of net section' : 'block shear' };
  }
  // welded single angle (cl 6.3.3 with bs = w, block shear along weld)
  function angleWelded(o) {
    const ang = o.angle, t = ang.t, conn = ang.a, out = ang.b;
    const Lw = o.Lw;                                                      // length of side welds (each)
    const Anc = (conn - t / 2) * t, Ago = (out - t / 2) * t;
    const w = out, bs = w;
    let beta = 1.4 - 0.076 * (w / t) * (STEEL.fy / STEEL.fu) * (bs / Lw);
    const bmax = STEEL.fu * G.m0 / (STEEL.fy * G.m1); beta = Math.max(0.7, Math.min(beta, bmax));
    const tdg = Tdg(ang.A), tdn = (0.9 * Anc * STEEL.fu / G.m1 + beta * Ago * STEEL.fy / G.m0) / 1000;
    const bsr = blockShear(2 * Lw * t, 2 * Lw * t, conn * t, conn * t);
    const Td = Math.min(tdg, tdn, bsr.Tdb);
    return { ...o, Anc, Ago, bs, beta, bmax, tdg, tdn, ...bsr, Td };
  }
  // DESIGN of single angle tension member (bolted or welded)
  function designAngle(o) {
    const T = o.T, L = o.L;
    const AgReq = T * 1000 * G.m0 / STEEL.fy;
    if (o.welded) {
      const tg = o.tg;
      const cands = ISA.filter((a) => a.A >= AgReq).sort((x, y) => x.A - y.A || x.a - y.a);
      for (const ang of cands) {
        const wd = weldAngle({ P: T, a: ang.a, t: ang.t, tg, Cx: ang.Cx, A: ang.A });
        const Lw = Math.max(wd.L1, wd.L2);
        const chk = angleWelded({ angle: ang, Lw: up(Math.max(wd.L1, 4 * wd.s), 5) });
        const lam = L * 1000 / ang.rvv;
        if (chk.Td >= T && lam <= 400) return { mode: 'welded', T, L, AgReq, angle: ang, weld: wd, chk, lam, Lw };
      }
      return null;
    }
    const d = o.d, grade = o.grade || '4.6';
    const det = detailing(d);
    const cands = ISA.filter((a) => a.A >= AgReq && a.a - GAUGE[a.a] >= det.e - 1e-9 && GAUGE[a.a] >= det.e - 1e-9).sort((x, y) => x.A - y.A || y.a - x.a);
    for (const ang of cands) {
      const t = Math.min(ang.t, o.tg);
      const bolt = boltStrength({ d, grade, t, e: det.e, p: det.p, nn: 1 });
      const n = Math.max(2, Math.ceil(T / bolt.value - 1e-9));
      const chk = angleBolted({ angle: ang, d, n, e: det.e, p: det.p });
      const lam = L * 1000 / ang.rvv;
      if (chk.Td >= T && lam <= 400) return { mode: 'bolted', T, L, AgReq, angle: ang, det, bolt, n, chk, lam };
    }
    return null;
  }
  // plate with bolts: given pattern (rows across width, columns along load)
  function plateTension(o) {
    const { b, t, d } = o, d0 = holeDia(d);
    const nr = o.rows, nc = o.cols, g = o.g, edge = o.edge, e = o.e, p = o.p;
    const An = (b - nr * d0) * t, tdg = Tdg(b * t), tdn = 0.9 * An * STEEL.fu / G.m1 / 1000;
    const Lsh = e + (nc - 1) * p, Lshn = Lsh - (nc - 0.5) * d0;
    // pattern 1: two edge blocks tear out (tension from outer bolt lines to edges)
    const b1 = blockShear(2 * Lsh * t, 2 * Lshn * t, 2 * edge * t, 2 * (edge - 0.5 * d0) * t);
    // pattern 2: central block between the outer lines of bolts
    const span = (nr - 1) * g;
    const b2 = blockShear(2 * Lsh * t, 2 * Lshn * t, span * t, (span - (nr - 1) * d0) * t);
    const Tdb = Math.min(b1.Tdb, b2.Tdb);
    const Td = Math.min(tdg, tdn, Tdb);
    return { ...o, d0, An, tdg, tdn, Lsh, Lshn, b1, b2, span, Tdb, Td };
  }

  /* =================== MODULE 3 — compression =================== */
  const ALPHA = { a: 0.21, b: 0.34, c: 0.49, d: 0.76 };                 // IS 800 Table 7
  function fcd(KLr, cls, fy = STEEL.fy) {                                // cl 7.1.2.1
    const fcc = PI * PI * E / (KLr * KLr);
    const ln = sq(fy / fcc), a = ALPHA[cls];
    const phi = 0.5 * (1 + a * (ln - 0.2) + ln * ln);
    const chi = Math.min(1, 1 / (phi + sq(phi * phi - ln * ln)));
    return { KLr, fcc, ln, alpha: a, phi, chi, fcd: Math.min(chi * fy / G.m0, fy / G.m0) };
  }
  function fcdFromLambda(ln, cls, fy = STEEL.fy) {
    const a = ALPHA[cls]; const phi = 0.5 * (1 + a * (ln - 0.2) + ln * ln);
    const chi = Math.min(1, 1 / (phi + sq(phi * phi - ln * ln)));
    return { ln, alpha: a, phi, chi, fcd: chi * fy / G.m0 };
  }
  const KFACT = { 'fixed-fixed': 0.65, 'fixed-pinned': 0.8, 'pinned-pinned': 1.0, 'fixed-free': 2.0 }; // Table 11
  // rolled I-section buckling classes, Table 10
  function buckClass(s) {
    const hb = s.D / s.B;
    if (hb > 1.2 && s.tf <= 40) return { z: 'a', y: 'b', hb };
    return { z: 'b', y: 'c', hb };
  }
  function columnCapacity(o) {
    const s = o.sec, K = KFACT[o.ends], L = o.L * 1000, KL = K * L;
    const cls = buckClass(s);
    const zz = fcd(KL / s.rz, cls.z), yy = fcd(KL / s.ry, cls.y);
    const gov = yy.fcd <= zz.fcd ? 'y' : 'z';
    const f = Math.min(zz.fcd, yy.fcd);
    return { ...o, K, KL, cls, zz, yy, gov, fcd: f, Pd: f * s.A / 1000 };
  }
  // single angle strut loaded through one leg, cl 7.5.1.2
  function angleStrut(o) {
    const ang = o.angle, L = o.L * 1000, eps = sq(250 / STEEL.fy), den = eps * PI * sq(E / 250);
    const lvv = (L / ang.rvv) / den, lphi = ((ang.a + ang.b) / (2 * ang.t)) / den;
    const k = o.fixity === 'hinged' ? { k1: 0.70, k2: 0.60, k3: 5 } : { k1: 0.20, k2: 0.35, k3: 20 };  // Table 12, gusset fixity "fixed"
    const le = sq(k.k1 + k.k2 * lvv * lvv + k.k3 * lphi * lphi);
    const r = fcdFromLambda(le, 'c');
    return { ...o, den, Lr: L / ang.rvv, lvv, lphi, ...k, le, ...r, Pd: r.fcd * ang.A / 1000 };
  }
  // slab base, cl 7.4
  function slabBase(o) {
    const s = o.sec, P = o.P, fck = o.fck;
    const fb = 0.6 * fck;                                                // bearing strength of concrete (cl 7.4.1)
    const Areq = P * 1000 / fb;
    // equal projection c on all sides: (D + 2c)(B + 2c) = Areq
    const Bq = s.D + s.B, Cq = s.D * s.B - Areq;
    const cCalc = (-Bq + sq(Bq * Bq - 4 * Cq)) / 4;
    const cMin = 25;                                                     // practical minimum projection for the weld / holding-down bolts
    const c = Math.max(cCalc, cMin);
    const Lp = up(s.D + 2 * c, 10), Bp = up(s.B + 2 * c, 10);
    const a = (Lp - s.D) / 2, b = (Bp - s.B) / 2;                        // projections
    const w = P * 1000 / (Lp * Bp);
    const A = Math.max(a, b), Bm = Math.min(a, b);
    const tsReq = sq(2.5 * w * (A * A - 0.3 * Bm * Bm) * G.m0 / STEEL.fy);
    const ts = up(Math.max(tsReq, s.tf), 2);
    // weld between column end and base plate: all around the profile (both faces of flanges, both sides of web)
    const Lweld = 2 * s.B + 2 * (s.B - s.tw - 2 * s.R1) + 2 * (s.D - 2 * s.tf - 2 * s.R1);
    const f = fwd(true);                                                 // site weld assumed
    const sw = P * 1000 / (Lweld * 0.7 * f);
    const swAdopt = Math.max(up(sw, 1), minWeld(Math.max(ts, s.tf)));
    return { ...o, fb, Areq, cCalc, cMin, c, Lp, Bp, a, b, w, A, Bm, tsReq, ts, Lweld, fwd: f, sw, swAdopt };
  }

  /* =================== MODULE 4 — beams =================== */
  // laterally restrained (supported) simply supported beam, cl 8.2.1, 8.4, 8.7.3, 8.7.4, Table 6
  function beamCheck(sec, o) {
    const s = sec, fy = STEEL.fy;
    const eps = 1, bt = (s.B / 2) / s.tf, d = s.D - 2 * (s.tf + s.R1), dtw = d / s.tw;
    const plastic = bt <= 9.4 * eps && dtw <= 84 * eps;
    const Md1 = 1.0 * s.Zp * fy / G.m0 / 1e6, Mlim = 1.2 * s.Ze * fy / G.m0 / 1e6;
    const Md = Math.min(Md1, Mlim);
    const Vd = s.D * s.tw * fy / (sq(3) * G.m0) / 1000;
    const out = { sec: s, bt, d, dtw, plastic, Md1, Mlim, Md, Vd, lowShear: o.V <= 0.6 * Vd };
    if (o.b1 !== undefined && o.b1 !== null) {
      const n1 = s.D / 2, lam = 2.5 * d / s.tw;
      const wb = fcd(lam, 'c');
      out.web = { n1, lam, fcd: wb.fcd, Fcdw: (o.b1 + n1) * s.tw * wb.fcd / 1000, n2: 2.5 * (s.tf + s.R1) };
      out.web.Fw = (o.b1 + out.web.n2) * s.tw * fy / G.m0 / 1000;
    }
    if (o.wServ !== undefined && o.L) {
      const L = o.L * 1000;
      out.defl = 5 * o.wServ * L ** 4 / (384 * E * s.Ix);
      out.dlim = L / 300; out.dlim360 = L / 360;
    }
    return out;
  }
  function designBeam(o) {
    // o: L (m), wu factored kN/m OR (Mu, Vu) given; wServ kN/m (service) for deflection; b1 (mm) stiff bearing
    const Mu = o.Mu !== undefined ? o.Mu : o.wu * o.L * o.L / 8;
    const Vu = o.Vu !== undefined ? o.Vu : o.wu * o.L / 2;
    const ZpReq = Mu * 1e6 * G.m0 / STEEL.fy;
    let chosen = null, tries = [];
    for (const s of SECTIONS.ISMB) {
      if (s.Zp < ZpReq) continue;
      // include self weight in a re-check
      const swu = o.addSW ? 1.5 * s.w * 9.81 / 1000 : 0;
      const Mt = Mu + swu * o.L * o.L / 8, Vt = Vu + swu * o.L / 2;
      const wS = o.wServ !== undefined ? o.wServ + (o.addSW ? s.w * 9.81 / 1000 : 0) : undefined;
      const c = beamCheck(s, { V: Vt, b1: o.b1, wServ: wS, L: o.L });
      const ok = c.Md >= Mt && c.Vd >= Vt && c.lowShear && (!c.web || (c.web.Fcdw >= Vt && c.web.Fw >= Vt)) && (c.defl === undefined || c.defl <= c.dlim);
      tries.push({ s, ok, c });
      if (ok) { chosen = { s, c, Mt, Vt, swu }; break; }
    }
    return { ...o, Mu, Vu, ZpReq, chosen, tries };
  }

  /* =================== MODULE 5 — timber (IS 883:1994) =================== */
  // Table 1 rows (Grade I): E N/mm²; fb inside/outside/wet; H horizontal shear, along grain; fcp inside/outside/wet; fcn inside/outside/wet
  const TIMBER = {
    sal: { name: 'Sal (Shorea robusta)', src: 'IS 883 Table 1, Sal (M.P.)', group: 'B*', E: 12670, fb: [16.9, 14.0, 11.2], H: 0.94, sa: 1.34, fcp: [10.6, 9.4, 7.7], fcn: [4.6, 3.5, 2.9], rho: 805 },
    teak: { name: 'Teak (Tectona grandis)', src: 'IS 883 Table 1, Teak (U.P.)', group: 'B', E: 9970, fb: [15.5, 12.9, 10.3], H: 1.15, sa: 1.64, fcp: [9.4, 8.3, 6.8], fcn: [4.5, 3.5, 2.8], rho: 660 },
    deodar: { name: 'Deodar (Cedrus deodara)', src: 'IS 883 Table 1, Deodar (H.P.)', group: 'C', E: 9480, fb: [10.2, 8.7, 7.2], H: 0.70, sa: 1.00, fcp: [7.8, 6.9, 5.7], fcn: [2.7, 2.1, 1.7], rho: 557 },
    A: { name: 'Group A timber', src: 'IS 883 Table 3 (minimum limits)', group: 'A', E: 12600, fb: [18.0, 15.0, 12.0], H: 1.05, sa: 1.5, fcp: [11.7, 11.7 * 5 / 6, 11.7 * 2 / 3], fcn: [4.0, 4.0 * 5 / 6, 4.0 * 2 / 3], rho: 800 },
    B: { name: 'Group B timber', src: 'IS 883 Table 3 (minimum limits)', group: 'B', E: 9800, fb: [12.0, 10.0, 8.0], H: 0.64, sa: 0.91, fcp: [7.8, 7.8 * 5 / 6, 7.8 * 2 / 3], fcn: [2.5, 2.5 * 5 / 6, 2.5 * 2 / 3], rho: 700 },
    C: { name: 'Group C timber', src: 'IS 883 Table 3 (minimum limits)', group: 'C', E: 5600, fb: [8.5, 8.5 * 5 / 6, 8.5 * 2 / 3], H: 0.49, sa: 0.70, fcp: [4.9, 4.9 * 5 / 6, 4.9 * 2 / 3], fcn: [1.1, 1.1 * 5 / 6, 1.1 * 2 / 3], rho: 600 },
  };
  TIMBER.bakul = Object.assign({}, TIMBER.B, { name: 'Bakul (Group B)', src: 'Question states Group B → IS 883 Table 3' });
  const LOC = { inside: 0, outside: 1, wet: 2 };
  const K6 = (D) => D <= 300 ? 1 : 0.81 * (D * D + 89400) / (D * D + 55000);   // cl 7.5.4 (a)
  function timberBeam(o) {
    const tb = TIMBER[o.species], li = LOC[o.loc || 'inside'];
    const fb = tb.fb[li], H = tb.H, fcn = tb.fcn[li], Em = tb.E;
    const Le = o.Lc + o.bearing / 1000;                                    // c/c of bearings (cl 7.5.2)
    const w = o.w, M = w * Le * Le / 8, W = w * Le;
    const Zreq = M * 1e6 / fb;
    // proportion D ≈ 2b: b = (1.5 Z)^(1/3), rounded up to 10 mm
    let b = up(Math.cbrt(1.5 * Zreq), 10);
    b = Math.max(b, 50, up(o.Lc * 1000 / 50, 10));                        // cl 7.5.5 min width
    let D = up(sq(6 * Zreq / b), 10);
    const log = [];
    for (let k = 0; k < 200; k++) {
      const Z = b * D * D / 6, k6 = K6(D), fbEff = fb * k6;
      const fbAct = M * 1e6 / Z;
      const V = W / 2 * (1 - 2 * (D / 1000) / Le);                         // cl 7.5.7.2 (UDL)
      const Hact = 3 * V * 1000 / (2 * b * D);
      const I = b * D ** 3 / 12;
      const defl = 5 * w * (Le * 1000) ** 4 / (384 * Em * I);
      const dlim = Le * 1000 / (o.brittle ? 360 : 240);
      const R = W / 2, lbReq = R * 1000 / (b * fcn);
      const okB = fbAct <= fbEff + 1e-9, okH = Hact <= H + 1e-9, okD = defl <= dlim + 1e-9;
      log.push({ b, D, Z, k6, fbEff, fbAct, V, Hact, I, defl, dlim, R, lbReq, okB, okH, okD });
      if (okB && okH && okD && D <= 3 * b) break;
      if (D >= 3 * b) b += 10; else D += 10;
    }
    const fin = log[log.length - 1];
    return { ...o, tb, li, fb, H, fcn, E: Em, Le, M, W, Zreq, b0: log[0].b, D0: log[0].D, log, fin };
  }
  function timberColumn(o) {
    const tb = TIMBER[o.species], li = LOC[o.loc || 'inside'];
    const fcp = tb.fcp[li], Em = tb.E, S = o.Le * 1000, P = o.P;
    const K8 = 0.584 * sq(Em / fcp), K8old = 0.702 * sq(Em / fcp);
    const cap = (d, k8) => {
      const sd = S / d; let fc, kind;
      if (sd <= 11) { fc = fcp; kind = 'short'; }
      else if (sd <= k8) { fc = fcp * (1 - (1 / 3) * (sd / k8) ** 4); kind = 'intermediate'; }
      else { fc = 0.329 * Em / (sd * sd); kind = 'long'; }
      return { d, sd, fc, kind, Pc: fc * d * d / 1000 };
    };
    let d = up(sq(P * 1000 / fcp), 10), c = cap(d, K8);
    while (c.Pc < P || c.sd > 50) { d += 10; c = cap(d, K8); }
    const first = cap(up(sq(P * 1000 / fcp), 10), K8);
    // same section with the older K8 = 0.702√(E/fcp) (IS 883:1970 / some textbooks)
    const cOld = cap(d, K8old);
    let dOld = up(sq(P * 1000 / fcp), 10), cO = cap(dOld, K8old); while (cO.Pc < P) { dOld += 10; cO = cap(dOld, K8old); }
    return { ...o, tb, li, fcp, E: Em, S, K8, K8old, first, d, c, cOld, dOld, cO };
  }
  // flitched beam: timber b×D with steel plate bs×ts screwed at the bottom (transformed section, m = Es/Ew)
  function flitchBottom(o) {
    const { b, D, bs, ts, m, L, Pc } = o;
    const At = b * D, As = m * bs * ts;                                    // steel transformed to timber
    const yt = D / 2 + ts, ys = ts / 2;                                     // from the bottom of the plate
    const ybar = (At * yt + As * ys) / (At + As);
    const I = b * D ** 3 / 12 + At * (yt - ybar) ** 2 + m * bs * ts ** 3 / 12 + As * (ys - ybar) ** 2;
    const M = Pc * L / 4;                                                   // kN·m, central point load
    const ytop = D + ts - ybar;
    const sw = M * 1e6 * ytop / I;                                          // timber top fibre
    const swBot = M * 1e6 * (ybar - ts) / I;                                // timber at interface
    const ss = m * M * 1e6 * ybar / I;                                      // steel bottom fibre
    return { ...o, At, As, yt, ys, ybar, I, M, ytop, sw, swBot, ss };
  }

  root.TOS5 = { E, G, STEEL, BOLT, holeDia, detailing, SECTIONS, GAUGE, findCol, findAngle, fmt, up, down,
    boltStrength, lapJoint, jointStrength, buttJoint, fwd, minWeld, weldAngle, weldOverlap, buttWeld,
    Tdg, blockShear, angleBolted, angleWelded, designAngle, plateTension,
    ALPHA, fcd, fcdFromLambda, KFACT, buckClass, columnCapacity, angleStrut, slabBase,
    beamCheck, designBeam, TIMBER, LOC, K6, timberBeam, timberColumn, flitchBottom };
  if (typeof module !== 'undefined') module.exports = root.TOS5;
})(typeof window !== 'undefined' ? window : globalThis);
