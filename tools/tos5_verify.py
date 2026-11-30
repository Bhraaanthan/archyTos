#!/usr/bin/env python3
"""Independent check of the TOS V (AET301) app.

Recomputes every KTU past-paper answer from the code clauses (IS 800:2007,
IS 883:1994) with section data from SP 6(1):1964, written separately from
site/tos5/js/engine.js, and compares with the answers the app produces
(tools/tos5_answers.json, exported from the browser: open site/tos5/ and run
`copy(JSON.stringify(window.__exportAnswers()))` in the console).

Also checks a few well-known textbook values and the internal consistency of
the section tables (r = sqrt(I/A)).

Usage:  python3 tools/tos5_verify.py
"""
import json, math, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
fy, fu, E = 250.0, 410.0, 2e5
gm0, gm1, gmb = 1.10, 1.25, 1.25
FUB = {'4.6': 400.0, '5.6': 500.0, '8.8': 800.0}

def d0_of(d):
    return d + 1 if d <= 14 else d + 2 if d <= 24 else d + 3

def ceil_to(x, s):
    return math.ceil(x / s - 1e-9) * s

# ---------------- SP 6 data (inputs) ----------------
# ISHB: (name, kg/m) -> A, D, B, tf, tw, R1, rz, ry
ISHB = {
    ('ISHB 200', 37.3): (4754, 200, 200, 9.0, 6.1, 9, 87.1, 45.1),
    ('ISHB 250', 54.7): (6971, 250, 250, 9.7, 8.8, 10, 107.0, 53.7),
    ('ISHB 300', 58.8): (7485, 300, 250, 10.6, 7.6, 11, 129.5, 54.1),
    ('ISHB 300', 63.0): (8025, 300, 250, 10.6, 9.4, 11, 127.0, 52.9),
    ('ISHB 350', 67.4): (8591, 350, 250, 11.6, 8.3, 12, 149.3, 53.4),
    ('ISHB 350', 72.4): (9221, 350, 250, 11.6, 10.1, 12, 146.5, 52.2),
    ('ISHB 400', 82.2): (10466, 400, 250, 12.7, 10.6, 14, 165.9, 51.6),
}
# ISMB: name -> w, A, D, B, tf, tw, R1, Ix(cm4), Ze(cm3), Zp(cm3), rz, ry
ISMB = {
    'ISMB 150': (14.9, 1900, 150, 80, 7.6, 4.8, 9, 726.4, 96.9, 110.48, 61.8, 16.6),
    'ISMB 175': (19.3, 2462, 175, 90, 8.6, 5.5, 10, 1271.8, 145.4, 166.08, 71.9, 18.6),
    'ISMB 200': (25.4, 3233, 200, 100, 10.8, 5.7, 11, 2235.4, 223.5, 253.86, 83.2, 21.5),
    'ISMB 225': (31.2, 3972, 225, 110, 11.8, 6.5, 12, 3441.8, 305.9, 348.27, 93.1, 23.4),
    'ISMB 250': (37.3, 4755, 250, 125, 12.5, 6.9, 13, 5131.6, 410.5, 465.71, 103.9, 26.5),
    'ISMB 300': (44.2, 5626, 300, 140, 12.4, 7.5, 14, 8603.6, 573.6, 651.74, 123.7, 28.4),
    'ISMB 350': (52.4, 6671, 350, 140, 14.2, 8.1, 14, 13630.3, 778.9, 889.57, 142.9, 28.4),
    'ISMB 400': (61.6, 7846, 400, 140, 16.0, 8.9, 14, 20458.4, 1022.9, 1176.18, 161.5, 28.2),
    'ISMB 450': (72.4, 9227, 450, 150, 17.4, 9.4, 15, 30390.8, 1350.7, 1533.36, 181.5, 30.1),
    'ISMB 500': (86.9, 11074, 500, 180, 17.2, 10.2, 17, 45218.3, 1808.7, 2074.67, 202.1, 35.2),
}
ANG = {  # a, b, t, A, C (from heel across long leg), rvv
    'ISA 65×65×6': (65, 65, 6, 744, 18.1, 12.6), 'ISA 75×75×6': (75, 75, 6, 866, 20.6, 14.6),
    'ISA 75×75×8': (75, 75, 8, 1138, 21.4, 14.5), 'ISA 90×60×6': (90, 60, 6, 865, 28.7, 12.8),
    'ISA 100×75×6': (100, 75, 6, 1010, 30.5, 16.0), 'ISA 100×100×6': (100, 100, 6, 1167, 26.7, 19.6),
}

# ---------------- clause implementations ----------------
def bolt(d, grade, t, e, p, planes=1, tpk=0):
    d0 = d0_of(d)
    Anb = 0.78 * math.pi * d ** 2 / 4
    beta_pk = 1 - 0.0125 * tpk if tpk > 6 else 1.0
    Vdsb = FUB[grade] * planes * Anb / (math.sqrt(3) * gmb) * beta_pk / 1e3
    kb = min(e / (3 * d0), p / (3 * d0) - 0.25, FUB[grade] / fu, 1.0)
    Vdpb = 2.5 * kb * d * t * fu / gmb / 1e3
    return Vdsb, Vdpb

def euler_fcd(slend, alpha):
    lam = math.sqrt(fy / (math.pi ** 2 * E / slend ** 2))
    return fcd_lam(lam, alpha)

def fcd_lam(lam, alpha):
    phi = 0.5 * (1 + alpha * (lam - 0.2) + lam ** 2)
    return min(fy / gm0, (fy / gm0) / (phi + math.sqrt(phi ** 2 - lam ** 2)))

def blocks(Avg, Avn, Atg, Atn):
    a = Avg * fy / (math.sqrt(3) * gm0) + 0.9 * Atn * fu / gm1
    b = 0.9 * Avn * fu / (math.sqrt(3) * gm1) + Atg * fy / gm0
    return min(a, b) / 1e3

checks = []
def chk(name, got, want, tol=0.01):
    ok = abs(got - want) <= max(0.02, tol * abs(want))
    checks.append((ok, name, got, want))

def main():
    app = {(r['g'], r['i']): r for r in json.loads((HERE / 'tos5_answers.json').read_text())}
    A = lambda g, i: app[(g, i)]['ans']

    # ---- textbook reference values ----
    vs, _ = bolt(20, '4.6', 10, 35, 50)
    chk('ref: M20 grade 4.6 single shear = 45.3 kN', vs, 45.27)
    chk('ref: fillet weld fwd (shop) = 189.4 N/mm2', fu / (math.sqrt(3) * 1.25), 189.37)
    chk('ref: ISMB 400, 3.8 m pin ended ≈ 600 kN', euler_fcd(3800 / 28.2, 0.34) * 7846 / 1e3, 599.6)

    # ---- M1 lap joints ----
    for i, (b, t1, t2, d, load, fac) in enumerate([(300, 16, 16, 20, 375, False), (160, 12, 10, 20, 100, False), (120, 16, 12, 20, 160, True)]):
        P = load if fac else 1.5 * load
        t = min(t1, t2); e = ceil_to(1.5 * d0_of(d), 5); p = ceil_to(2.5 * d, 5)
        vs, vb = bolt(d, '4.6', t, e, p)
        n = math.ceil(P / min(vs, vb) - 1e-9)
        per_row = int((b - 2 * e) / p + 1e-9) + 1
        m = min(per_row, n); rows = math.ceil(n / m)
        Tdn = 0.9 * (b - m * d0_of(d)) * t * fu / gm1 / 1e3; Tdg = b * t * fy / gm0 / 1e3
        eff = min(m * rows * min(vs, vb), Tdn) / Tdg * 100
        a = A('m1-lap', i)
        chk(f'lap#{i} Vdsb', a['vs'], vs); chk(f'lap#{i} Vdpb', a['vb'], vb); chk(f'lap#{i} n', a['n'], n); chk(f'lap#{i} eff', a['eff'], eff)
    # strength of given joint (Nov 2025 Q6)
    vs, vb = bolt(20, '4.6', 12, 50, 100)
    j = min(6 * min(vs, vb), 0.9 * (300 - 3 * 22) * 12 * fu / gm1 / 1e3, 300 * 12 * fy / gm0 / 1e3)
    a = A('m1-strength', 0); chk('N25 Q6 joint strength', a['j'], j); chk('N25 Q6 efficiency', a['eff'], j / (300 * 12 * fy / gm0 / 1e3) * 100)
    # butt joint (May 2026 Q6): packing 8 mm
    vs, vb = bolt(20, '4.6', 8, 35, 50); vs2, vb2 = bolt(20, '4.6', 8, 35, 50, tpk=8)
    a = A('m1-butt', 1); chk('M26 Q6 bolts thick side', a['n1'], math.ceil(180 / min(vs, vb))); chk('M26 Q6 bolts packing side', a['n2'], math.ceil(180 / min(vs2, vb2)))
    # welds
    fw = fu / (math.sqrt(3) * 1.25)
    for i, (name, P, s) in enumerate([('ISA 75×75×6', 100, 4), ('ISA 75×75×8', 250, 6), ('ISA 65×65×6', None, 4)]):
        a_, b_, t, Ag, C, _ = ANG[name]
        if P is None: P = Ag * fy / gm0 / 1e3
        Lw = P * 1e3 / (0.7 * s * fw)
        a = A('m1-weld', i)
        chk(f'weld#{i} s', a['s'], s); chk(f'weld#{i} Lw', a['Lw'], Lw); chk(f'weld#{i} heel', a['L1'], Lw * (a_ - C) / a_); chk(f'weld#{i} toe', a['L2'], Lw * C / a_)
    a = A('m1-weld', 3); chk('N25 Q7 flat Lw (s = 6)', a['Lw'], 250e3 / (0.7 * 6 * fw))
    fwf = fu / (math.sqrt(3) * 1.5)
    a = A('m1-weld-overlap', 0); chk('M25 Q7 size with end weld', a['s'], 900e3 / ((2 * 350 + 300) * 0.7 * fwf))
    a = A('m1-buttweld', 0); chk('M26 Q7 butt weld 640 kN', a['Td'], 200 * 16 * fy / 1.25 / 1e3)

    # ---- M2 given angle (Nov 2024 Q8) ----
    a_, b_, t, Ag, _, _ = ANG['ISA 90×60×6']; d0 = 18; n = 5; p = 50; e = 30; edge = 30; g = a_ - edge
    Lc = (n - 1) * p
    beta = 1.4 - 0.076 * (b_ / t) * (fy / fu) * ((b_ + g - t) / Lc)
    beta = max(0.7, min(beta, fu * gm0 / (fy * gm1)))
    Tdn = (0.9 * (a_ - t / 2 - d0) * t * fu / gm1 + beta * (b_ - t / 2) * t * fy / gm0) / 1e3
    Tdb = blocks((Lc + e) * t, (Lc + e - (n - 0.5) * d0) * t, edge * t, (edge - d0 / 2) * t)
    x = A('m2-angle-strength', 0)
    chk('N24 Q8 Tdg', x['tdg'], Ag * fy / gm0 / 1e3); chk('N24 Q8 Tdn', x['tdn'], Tdn); chk('N24 Q8 Tdb', x['tdb'], Tdb); chk('N24 Q8 Td', x['td'], min(Ag * fy / gm0 / 1e3, Tdn, Tdb))
    # plate (May 2025 Q9): 150x14, 2 rows (g 60, edge 45) x 2 cols, p 50, e 30, d 16
    t = 14; d0 = 18; Lsh = 30 + 50; Lshn = Lsh - 1.5 * d0
    edge_blk = blocks(2 * Lsh * t, 2 * Lshn * t, 2 * 45 * t, 2 * (45 - d0 / 2) * t)
    mid_blk = blocks(2 * Lsh * t, 2 * Lshn * t, 60 * t, (60 - d0) * t)
    x = A('m2-plate', 0); chk('M25 Q9 Tdn', x['tdn'], 0.9 * (150 - 2 * d0) * t * fu / gm1 / 1e3); chk('M25 Q9 Tdb', x['tdb'], min(edge_blk, mid_blk))

    # ---- M3 columns ----
    for i, (key, K) in enumerate([(('ISHB 400', 82.2), 0.65), (('ISHB 250', 54.7), 1.0)]):
        Aa, D, B, tf, tw, R1, rz, ry = ISHB[key]; L = [3500, 3000][i]
        cz, cy = ('a', 'b') if D / B > 1.2 else ('b', 'c')
        al = {'a': 0.21, 'b': 0.34, 'c': 0.49}
        f = min(euler_fcd(K * L / rz, al[cz]), euler_fcd(K * L / ry, al[cy]))
        x = A('m3-column', i); chk(f'column#{i} fcd', x['fcd'], f); chk(f'column#{i} Pd', x['Pd'], f * Aa / 1e3)
    a_, b_, t, Ag, _, rvv = ANG['ISA 100×100×6']
    den = math.pi * math.sqrt(E / 250)
    lvv = 3000 / rvv / den; lph = (a_ + b_) / (2 * t) / den
    le = math.sqrt(0.2 + 0.35 * lvv ** 2 + 20 * lph ** 2)
    x = A('m3-strut', 0); chk('M26 Q10 lambda_e', x['le'], le); chk('M26 Q10 Pd', x['Pd'], fcd_lam(le, 0.49) * Ag / 1e3)
    # slab base (Nov 2024 Q11)
    Aa, D, B, tf, tw, R1, rz, ry = ISHB[('ISHB 350', 72.4)]
    Areq = 1600e3 / (0.6 * 20)
    c = max(25, (-(D + B) + math.sqrt((D + B) ** 2 - 4 * (D * B - Areq))) / 4)
    Lp, Bp = ceil_to(D + 2 * c, 10), ceil_to(B + 2 * c, 10)
    w = 1600e3 / (Lp * Bp); aa, bb = (Lp - D) / 2, (Bp - B) / 2
    ts = math.sqrt(2.5 * w * (max(aa, bb) ** 2 - 0.3 * min(aa, bb) ** 2) * gm0 / fy)
    x = A('m3-base', 2); chk('N24 Q11 area', x['A'], Areq); chk('N24 Q11 pressure', x['w'], w); chk('N24 Q11 ts', x['ts'], ts)

    # ---- M4 beams ----
    def lightest(Mu, Vu, wserv=None, L=None, b1=None, sw=False):
        for name, (wkg, Aa, D, B, tf, tw, R1, Ix, Ze, Zp, rz, ry) in ISMB.items():
            if Zp * 1e3 < Mu * 1e6 * gm0 / fy: continue
            swu = 1.5 * wkg * 9.81 / 1e3 if sw else 0
            M, V = Mu + swu * L * L / 8, Vu + swu * L / 2
            Md = min(Zp * 1e3, 1.2 * Ze * 1e3) * fy / gm0 / 1e6
            Vd = D * tw * fy / (math.sqrt(3) * gm0) / 1e3
            ok = Md >= M and V <= 0.6 * Vd
            dl = None
            if wserv is not None:
                ws = wserv + (wkg * 9.81 / 1e3 if sw else 0)
                dl = 5 * ws * (L * 1e3) ** 4 / (384 * E * Ix * 1e4); ok = ok and dl <= L * 1e3 / 300
            if b1:
                d = D - 2 * (tf + R1)
                Fcdw = (b1 + D / 2) * tw * euler_fcd(2.5 * d / tw, 0.49) / 1e3
                Fw = (b1 + 2.5 * (tf + R1)) * tw * fy / gm0 / 1e3
                ok = ok and Fcdw >= V and Fw >= V
            if ok: return name, Md, dl
    for i, (L, wu, ws, b1, sw) in enumerate([(5, 60, 40, None, False), (5, 60, 40, None, True), (4, 30, 20, 100, True), (4, 57, 38, None, True), (4, 16.875, 11.25, None, False), (4, 15, 10, None, False)]):
        name, Md, dl = lightest(wu * L * L / 8, wu * L / 2, ws, L, b1, sw)
        x = A('m4-beam', i)
        chk(f'beam#{i} {name} Md', x['Md'], Md); chk(f'beam#{i} {name} deflection', x['d'], dl, 0.02)
        if name not in app[('m4-beam', i)]['chosen']: checks.append((False, f'beam#{i} section {name} vs app {app[("m4-beam", i)]["chosen"]}', 0, 0))

    # ---- M5 timber ----
    TB = {'teak': (15.5, 1.15, 9970), 'sal': (16.9, 0.94, 12670), 'deodar': (10.2, 0.70, 9480)}
    for i, (sp, w, Lc, brg) in enumerate([('teak', 10, 5, 250), ('sal', 16, 5, 150), ('sal', 16, 5, 250), ('deodar', 16, 6.5, 150), ('deodar', 20, 5.6, 150)]):
        fb, H, Ew = TB[sp]; Le = Lc + brg / 1e3; M = w * Le ** 2 / 8
        x = A('m5-tbeam', i); chk(f'tbeam#{i} M', x['M'], M); chk(f'tbeam#{i} Z', x['Z'], M * 1e6 / fb / 1e3)
    # timber columns
    for i, (fcp, Ew, P, S) in enumerate([(7.8, 9480, 650, 4000), (7.8 * 5 / 6, 9800, 600, 3200)]):
        K8 = 0.584 * math.sqrt(Ew / fcp)
        d = ceil_to(math.sqrt(P * 1e3 / fcp), 10)
        while True:
            sd = S / d
            fc = fcp if sd <= 11 else fcp * (1 - (sd / K8) ** 4 / 3) if sd <= K8 else 0.329 * Ew / sd ** 2
            if fc * d * d / 1e3 >= P: break
            d += 10
        x = A('m5-tcol', i); chk(f'tcol#{i} K8', x['K8'], K8); chk(f'tcol#{i} fc', x['fc'], fc); chk(f'tcol#{i} load', x['Pc'], fc * d * d / 1e3)
    # flitched beam (Dec 2023 Q15)
    At, As = 50 * 150, 15 * 50 * 6
    yb = (At * 81 + As * 3) / (At + As)
    I = 50 * 150 ** 3 / 12 + At * (81 - yb) ** 2 + 15 * 50 * 6 ** 3 / 12 + As * (yb - 3) ** 2
    M = 1 * 3 / 4 * 1e6
    x = A('m5-flitch', 0); chk('D23 Q15 NA', x['y'], yb); chk('D23 Q15 timber stress', x['sw'], M * (156 - yb) / I); chk('D23 Q15 steel stress', x['ss'], 15 * M * yb / I)

    # ---- table consistency ----
    for key, (Aa, D, B, tf, tw, R1, rz, ry) in ISHB.items():
        geomA = 2 * B * tf + (D - 2 * tf) * tw
        checks.append((abs(geomA - Aa) / Aa < 0.03, f'{key} area vs plate geometry ({geomA:.0f})', Aa, geomA))

    bad = [c for c in checks if not c[0]]
    for ok, name, got, want in checks:
        print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  app={got:.4f} independent={want:.4f}'))
    print(f'\n{len(checks) - len(bad)}/{len(checks)} checks pass')
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
