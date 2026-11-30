/* =====================================================================
   ISO — a tiny axonometric 3D renderer for clean vector drawings.
   World axes: x along a member (right), y into the page, z up.
   Faces carry analytic outward normals → back-face culling, simple
   Lambert shading, painter's sort. Output is plain SVG paths.
   ===================================================================== */
(function () {
  'use strict';
  const rad = (d) => d * Math.PI / 180;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const r1 = (x) => Math.round(x * 10) / 10;
  const subfix = (s) => String(s).replace(/<sub>(.*?)<\/sub>/g, '<tspan baseline-shift="sub" font-size="72%">$1</tspan>').replace(/<sup>(.*?)<\/sup>/g, '<tspan baseline-shift="super" font-size="72%">$1</tspan>');
  const esc = subfix;

  /* profiles (CCW in their own 2-D plane, centred) */
  const PROF = {
    rect: (b, d) => [[-b / 2, -d / 2], [b / 2, -d / 2], [b / 2, d / 2], [-b / 2, d / 2]],
    I: (h, b, tf, tw) => [[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, -h / 2 + tf], [tw / 2, -h / 2 + tf], [tw / 2, h / 2 - tf], [b / 2, h / 2 - tf], [b / 2, h / 2], [-b / 2, h / 2], [-b / 2, h / 2 - tf], [-tw / 2, h / 2 - tf], [-tw / 2, -h / 2 + tf], [-b / 2, -h / 2 + tf]],
    // channel: web at u = -b/2, flanges point +u
    C: (h, b, tf, tw) => [[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, -h / 2 + tf], [-b / 2 + tw, -h / 2 + tf], [-b / 2 + tw, h / 2 - tf], [b / 2, h / 2 - tf], [b / 2, h / 2], [-b / 2, h / 2]],
    // angle with heel at origin: leg a along +u, leg b along +v
    L: (a, b, t) => [[0, 0], [a, 0], [a, t], [t, t], [t, b], [0, b]],
  };

  function scene(opt) {
    opt = opt || {};
    const yaw = rad(opt.yaw === undefined ? -32 : opt.yaw), pitch = rad(opt.pitch === undefined ? 26 : opt.pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const W = opt.W || 840, H = opt.H || 360, pad = opt.pad === undefined ? 34 : opt.pad;
    const raw = ([x, y, z]) => { const x1 = x * cy - y * sy, y1 = x * sy + y * cy; return [x1, -(z * cp + y1 * sp), y1 * cp - z * sp]; };
    const DEPTH = [sy * cp, cy * cp, -sp];
    const LIGHT = norm(opt.light || [-0.35, -0.75, 0.95]);
    // fit bounds → viewBox
    let k = 1, ox = 0, oy = 0;
    if (opt.bounds) {
      const [a, b] = opt.bounds; let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) { const p = raw([x, y, z]); mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }
      k = Math.min((W - 2 * pad) / (mxx - mnx), (H - 2 * pad) / (mxy - mny));
      ox = (W - (mxx - mnx) * k) / 2 - mnx * k; oy = (H - (mxy - mny) * k) / 2 - mny * k;
    }
    const P = (p) => { const q = raw(p); return [q[0] * k + ox, q[1] * k + oy, q[2]]; };
    const faces = [], over = [], under = [];

    function face(pts, n, mat, o) {
      o = o || {};
      if (!o.both && n && dot(n, DEPTH) > -1e-6) return;           // back face
      const pr = pts.map(P);
      const depth = pr.reduce((s, p) => s + p[2], 0) / pr.length + (o.bias || 0);
      let b = 1; if (n) { const nn = o.both && dot(n, DEPTH) > 0 ? n.map((v) => -v) : n; b = 0.62 + 0.38 * Math.max(0, dot(norm(nn), LIGHT)); }
      faces.push({ pr, depth, mat, b, cls: o.cls || '', op: o.op, layer: o.layer || 0, edges: o.edges });
    }
    const api = {
      P, k, faces,
      face,
      quad(pts, mat, o) { const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); face(pts, n, mat, Object.assign({ both: true }, o)); return api; },
      box(x0, x1, y0, y1, z0, z1, mat, o) {
        const v = (x, y, z) => [x, y, z];
        face([v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1)], [0, -1, 0], mat, o);
        face([v(x1, y1, z0), v(x0, y1, z0), v(x0, y1, z1), v(x1, y1, z1)], [0, 1, 0], mat, o);
        face([v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1)], [0, 0, 1], mat, o);
        face([v(x0, y1, z0), v(x1, y1, z0), v(x1, y0, z0), v(x0, y0, z0)], [0, 0, -1], mat, o);
        face([v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), v(x1, y0, z1)], [1, 0, 0], mat, o);
        face([v(x0, y1, z0), v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1)], [-1, 0, 0], mat, o);
        return api;
      },
      /* member along x; profile in (y,z); stations + xform(x) → {dy, dz, rot} */
      extrudeX(prof, x0, x1, mat, o) {
        o = o || {}; const n = o.n || (o.xform ? 28 : 1);
        const xs = Array.from({ length: n + 1 }, (_, i) => x0 + (x1 - x0) * i / n);
        const tr = (x) => { const t = o.xform ? o.xform(x) : { dy: 0, dz: 0, rot: 0 }; const c = Math.cos(t.rot || 0), s = Math.sin(t.rot || 0); return { pt: ([u, w]) => [x, (o.y || 0) + (t.dy || 0) + u * c - w * s, (o.z || 0) + (t.dz || 0) + u * s + w * c], rot: t.rot || 0 }; };
        const T = xs.map(tr);
        for (let e = 0; e < prof.length; e++) {
          const a = prof[e], b = prof[(e + 1) % prof.length];
          for (let i = 0; i < n; i++) {
            const ta = T[i], tb = T[i + 1], c = Math.cos(ta.rot), s = Math.sin(ta.rot);
            const du = b[0] - a[0], dw = b[1] - a[1], nu = dw, nw = -du;
            const nn = norm([0, nu * c - nw * s, nu * s + nw * c]);
            const ed = n === 1 ? null : [[0, 1], [2, 3]].concat(i === 0 ? [[3, 0]] : [], i === n - 1 ? [[1, 2]] : []);
            face([ta.pt(a), tb.pt(a), tb.pt(b), ta.pt(b)], nn, mat, Object.assign({}, o, { edges: ed }));
          }
        }
        face(prof.map(T[n].pt), [1, 0, 0], mat, o);
        face(prof.slice().reverse().map(T[0].pt), [-1, 0, 0], mat, o);
        return api;
      },
      /* member along z; profile in (x,y); xform(z) → {dx, dy} */
      extrudeZ(prof, z0, z1, mat, o) {
        o = o || {}; const n = o.n || (o.xform ? 28 : 1);
        const zs = Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * i / n);
        const tr = (z) => { const t = o.xform ? o.xform(z) : {}; const c = Math.cos(t.rot || 0), sn = Math.sin(t.rot || 0); return ([u, v]) => [(o.x || 0) + (t.dx || 0) + u * c - v * sn, (o.y || 0) + (t.dy || 0) + u * sn + v * c, z]; };
        const T = zs.map(tr);
        for (let e = 0; e < prof.length; e++) {
          const a = prof[e], b = prof[(e + 1) % prof.length];
          const nn0 = [b[1] - a[1], -(b[0] - a[0])];
          for (let i = 0; i < n; i++) {
            const rt = (o.xform ? (o.xform(zs[i]).rot || 0) : 0), nn = norm([nn0[0] * Math.cos(rt) - nn0[1] * Math.sin(rt), nn0[0] * Math.sin(rt) + nn0[1] * Math.cos(rt), 0]); const ed = n === 1 ? null : [[1, 2], [3, 0]].concat(i === 0 ? [[0, 1]] : [], i === n - 1 ? [[2, 3]] : []); face([T[i](a), T[i](b), T[i + 1](b), T[i + 1](a)], nn, mat, Object.assign({}, o, { edges: ed }));
          }
        }
        face(prof.map(T[n]), [0, 0, 1], mat, o);
        face(prof.slice().reverse().map(T[0]), [0, 0, -1], mat, o);
        return api;
      },
      /* rectangular bar between two points (lacing, struts) */
      bar(p0, p1, w, t, mat, o) {
        const d = norm(sub(p1, p0)); let up = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
        const s = norm(cross(d, up)), u = norm(cross(s, d));
        const c = (p, a, b) => [p[0] + s[0] * a + u[0] * b, p[1] + s[1] * a + u[1] * b, p[2] + s[2] * a + u[2] * b];
        const q = [[-w / 2, -t / 2], [w / 2, -t / 2], [w / 2, t / 2], [-w / 2, t / 2]];
        const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2];
        const out = (pts) => { let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); const cc = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length, m[2] + p[2] / pts.length], [0, 0, 0]); if (dot(n, sub(cc, mid)) < 0) n = n.map((v) => -v); face(pts, n, mat, o); };
        for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; out([c(p0, ...a), c(p1, ...a), c(p1, ...b), c(p0, ...b)]); }
        out(q.map((x) => c(p1, ...x))); out(q.map((x) => c(p0, ...x)));
        return api;
      },
      /* vertical cylinder (bolt shank / head) */
      cylZ(x, y, z0, z1, r, mat, o) {
        const n = 18, ring = (z) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n), z]);
        const A = ring(z0), B = ring(z1);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = 2 * Math.PI * (i + 0.5) / n; face([A[i], A[j], B[j], B[i]], [Math.cos(m), Math.sin(m), 0], mat, Object.assign({}, o, { edges: [[0, 1], [2, 3]] })); }
        face(B, [0, 0, 1], mat, o); face(A.slice().reverse(), [0, 0, -1], mat, o);
        return api;
      },
      /* hexagonal prism (bolt head / nut) */
      hexZ(x, y, z0, z1, r, mat, o) {
        const n = 6, ring = (z) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(Math.PI / 6 + 2 * Math.PI * i / n), y + r * Math.sin(Math.PI / 6 + 2 * Math.PI * i / n), z]);
        const A = ring(z0), B = ring(z1);
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = Math.PI / 6 + 2 * Math.PI * (i + 0.5) / n; face([A[i], A[j], B[j], B[i]], [Math.cos(m), Math.sin(m), 0], mat, o); }
        face(B, [0, 0, 1], mat, o); face(A.slice().reverse(), [0, 0, -1], mat, o);
        return api;
      },
      /* a whole bolt: head on top, shank, nut below */
      bolt(x, y, zb, zt, r, mat, o) { o = o || {}; const L = o.layer === undefined ? 2 : o.layer; api.hexZ(x, y, zt, zt + r * 0.75, r * 1.75, mat || 'bolt', Object.assign({}, o, { layer: L })); if (o.nut !== false) { api.cylZ(x, y, zb - r * 0.9, zb, r, mat || 'bolt', Object.assign({}, o, { layer: -1 })); api.hexZ(x, y, zb - r * 0.9 - r * 0.8, zb - r * 0.9, r * 1.75, mat || 'bolt', Object.assign({}, o, { layer: -1 })); } return api; },
      /* overlays drawn on top of the solids */
      arrow(p0, p1, cls, o) { const a = P(p0), b = P(p1); (o && o.under ? under : over).push(`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" class="i-arr ${cls || 'load'}" marker-end="url(#im-${cls || 'load'})"/>`); return api; },
      line(p0, p1, cls) { const a = P(p0), b = P(p1); over.push(`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" class="i-line ${cls || ''}"/>`); return api; },
      poly(pts, cls, closed) { const d = pts.map((p, i) => { const q = P(p); return (i ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1]); }).join(' ') + (closed ? ' Z' : ''); over.push(`<path d="${d}" class="i-line ${cls || ''}"/>`); return api; },
      label(p, text, cls, o) {
        o = o || {}; const q = P(p); const x = q[0] + (o.dx || 0), y = q[1] + (o.dy || 0);
        const w = (o.w || text.replace(/<[^>]+>/g, '').length * 8.6) + 16;
        const ax = o.anchor === 'start' ? x : o.anchor === 'end' ? x - w : x - w / 2;
        over.push(`<g class="i-tag ${cls || ''}"><rect x="${r1(ax)}" y="${r1(y - 14)}" width="${r1(w)}" height="24" rx="8"/><text x="${r1(ax + w / 2)}" y="${r1(y + 3)}" text-anchor="middle">${esc(text)}</text></g>`);
        return api;
      },
      raw(svgStr, top) { (top === false ? under : over).push(svgStr); return api; },
      svg() {
        faces.sort((a, b) => (a.layer - b.layer) || (b.depth - a.depth));
        const pth = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + r1(p[0]) + ' ' + r1(p[1])).join(' ');
        const body = faces.map((f) => {
          const st = `--b:${f.b.toFixed(3)}${f.op !== undefined ? ';fill-opacity:' + f.op : ''}`;
          if (!f.edges) return `<path d="${pth(f.pr)} Z" class="f m-${f.mat} ${f.cls}" style="${st}"/>`;
          const e = f.edges.map(([i, j]) => `M${r1(f.pr[i][0])} ${r1(f.pr[i][1])} L${r1(f.pr[j][0])} ${r1(f.pr[j][1])}`).join(' ');
          return `<g class="m-${f.mat} ${f.cls}" style="${st}"><path d="${pth(f.pr)} Z" class="f seam"/>${e ? `<path d="${e}" class="fe"/>` : ''}</g>`;
        }).join('');
        return `${under.join('')}<g class="solids">${body}</g>${over.join('')}`;
      },
    };
    return api;
  }

  const DEFS = `<defs>${['load', 'ten', 'react', 'acc', 'good', 'comp', 'ink'].map((k) => `<marker id="im-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="imk-${k}"/></marker>`).join('')}</defs>`;
  const wrap = (inner, W, H) => `<svg class="isov" viewBox="0 0 ${W || 840} ${H || 360}" preserveAspectRatio="xMidYMid meet" role="img">${DEFS}${subfix(inner)}</svg>`;
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  window.ISO = { scene, PROF, wrap, ease, clamp, lerp, subfix };
})();
