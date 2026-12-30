/* Block builder. Everything is made of separate stones so the shader can hide,
   weather, lift and drop each one on its own.
   Per vertex: position, normal, aC (centre of its stone), aE (face edge distances, or a colour),
   aM (material, random, arrival time, kind), aA (ambient light reaching it).
   Kinds: 0 structure (stands today if below the ruin line), 1 lost, 2 modern (leaves early),
          3 always there, 4 seating (only a small patch today), 5 people (pop up, no flight) */
{
const C = window.C;
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.m = []; this.a = []; this.i = []; this.xf = null; this.amb = null; }
  /* st: {mat, ord, kind, c:[x,y,z] shared centre, r shared random, a ambient, rgb} */
  start(st, cx, cy, cz) {
    const c = st.c || [cx, cy, cz];
    this.st = st; this.C = this.xf ? this.xf.p(c[0], c[1], c[2]) : c; this.R = st.r ?? rnd();
  }
  v(x, y, z, nx, ny, nz, e) {
    const s = this.st, a = (s.a ?? 1) * (this.amb ? this.amb(x, y, z, nx, ny, nz) : 1);
    if (this.xf) { [x, y, z] = this.xf.p(x, y, z); [nx, ny, nz] = this.xf.n(nx, ny, nz); }
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(...this.C);
    if (s.rgb) this.e.push(s.rgb[0], s.rgb[1], s.rgb[2], 0); else this.e.push(...(e || [0, 0, 0, 0]));
    this.m.push(s.mat, this.R, s.ord || 0, s.kind || 0); this.a.push(a);
    return this.p.length / 3 - 1;
  }
  face(a, b, c, d) {                                    // flat quad, counter-clockwise
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1; n = n.map(q => q / l);
    const su = Math.hypot(...u), sv = Math.hypot(...w);
    const i = this.v(...a, ...n, [0, 0, su, sv]); this.v(...b, ...n, [su, 0, su, sv]);
    this.v(...c, ...n, [su, sv, su, sv]); this.v(...d, ...n, [0, sv, su, sv]);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(x0, x1, y0, y1, z0, z1, st, skip = '') {
    this.start(st, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const s = f => !skip.includes(f);
    if (s('f')) this.face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (s('b')) this.face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    if (s('r')) this.face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (s('l')) this.face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (s('t')) this.face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (s('d')) this.face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  /* polygon in a plane, extruded. axis z: poly=[x,y]; axis x: poly=[z,y]; axis y: poly=[x,z] */
  prism(poly, a0, a1, axis, st) {
    let ar = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; ar += p[0] * q[1] - q[0] * p[1]; }
    if (ar < 0) poly = poly.slice().reverse();
    const f = axis !== 'z', map = axis === 'z' ? (u, v, w) => [u, v, w] : axis === 'x' ? (u, v, w) => [w, v, u] : (u, v, w) => [u, w, v];
    let cu = 0, cv = 0; for (const q of poly) { cu += q[0]; cv += q[1]; }
    this.start(st, ...map(cu / poly.length, cv / poly.length, (a0 + a1) / 2));
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(q => new THREE.Vector2(q[0], q[1])), []);
    for (const top of [1, 0]) {
      const n = map(0, 0, top ? 1 : -1), i0 = this.p.length / 3;
      for (const q of poly) this.v(...map(q[0], q[1], top ? a1 : a0), ...n);
      for (let [a, b, c] of tri) {
        const A = poly[a], B = poly[b], D = poly[c], s = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]);
        if ((s < 0) !== (!top !== f)) [b, c] = [c, b];
        this.i.push(i0 + a, i0 + b, i0 + c);
      }
    }
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-5) continue;
      const a = map(p[0], p[1], a0), b = map(q[0], q[1], a0), c = map(q[0], q[1], a1), d = map(p[0], p[1], a1);
      f ? this.face(b, a, d, c) : this.face(a, b, c, d);
    }
  }
  /* surface of revolution about a vertical axis; profile = [[radius,y],...] bottom to top */
  lathe(cx, cz, prof, seg, st, a0 = 0, a1 = Math.PI * 2) {
    this.start(st, cx, (prof[0][1] + prof[prof.length - 1][1]) / 2, cz);
    const nr = prof.map((q, i) => {
      const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    });
    const i0 = this.p.length / 3, k = seg + 1;
    prof.forEach((q, j) => { for (let s = 0; s <= seg; s++) { const a = a0 + (a1 - a0) * s / seg, S = Math.sin(a), K = Math.cos(a); this.v(cx + S * q[0], q[1], cz + K * q[0], S * nr[j][0], nr[j][1], K * nr[j][0]); } });
    for (let j = 0; j < prof.length - 1; j++) for (let s = 0; s < seg; s++) { const a = i0 + j * k + s; this.i.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); }
  }
  ball(x, y, z, rx, ry, rz, st, seg = 10, rg = 6, wob = 0) {
    this.start(st, x, y, z);
    const i0 = this.p.length / 3, k = seg + 1;
    for (let j = 0; j <= rg; j++) for (let s = 0; s <= seg; s++) {
      const t = j / rg * Math.PI, a = (s % seg) / seg * Math.PI * 2, X = Math.sin(t) * Math.sin(a), Y = -Math.cos(t), Z = Math.sin(t) * Math.cos(a);
      const w = 1 + (wob ? (C.hash((s % seg) * 3.1 + x, j * 7.7 + z) - .5) * wob : 0);
      const l = Math.hypot(X / rx, Y / ry, Z / rz) || 1;
      this.v(x + X * rx * w, y + Y * ry * w, z + Z * rz * w, X / rx / l, Y / ry / l, Z / rz / l);
    }
    for (let j = 0; j < rg; j++) for (let s = 0; s < seg; s++) { const a = i0 + j * k + s; this.i.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); }
  }
  rod(p, q, r0, r1, seg, st) {                          // tapered cylinder between two points
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u);
    this.start(st, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2);
    const i0 = this.p.length / 3;
    for (const [o, r] of [[p, r0], [q, r1]]) for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, K = Math.cos(a), S = Math.sin(a), n = [u.x * K + w.x * S, u.y * K + w.y * S, u.z * K + w.z * S];
      this.v(o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r, ...n);
    }
    for (let s = 0; s < seg; s++) { const a = i0 + s, b = a + seg + 1; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  /* wall of coursed blocks with rectangular holes [x0,x1,y0,y1] */
  wall(x0, x1, y0, y1, zb, zf, o) {
    const cut = new Set([y0, y1]); for (const h of o.holes || []) { if (h[2] > y0) cut.add(h[2]); if (h[3] < y1) cut.add(h[3]); }
    const ys = [...cut].sort((a, b) => a - b), rows = [];
    for (let i = 1; i < ys.length; i++) { const n = Math.max(1, Math.round((ys[i] - ys[i - 1]) / (o.course || .95))); for (let j = 0; j < n; j++) rows.push([ys[i - 1] + (ys[i] - ys[i - 1]) * j / n, ys[i - 1] + (ys[i] - ys[i - 1]) * (j + 1) / n]); }
    rows.forEach(([a, b], ri) => {
      let seg = [[x0, x1]];
      for (const h of o.holes || []) if (h[2] < b - .01 && h[3] > a + .01) seg = seg.flatMap(([p, q]) => [[p, Math.min(q, h[0])], [Math.max(p, h[1]), q]].filter(t => t[1] - t[0] > .02));
      for (const [p, q] of seg) {
        const n = Math.max(1, Math.round((q - p) / (o.len || 1.7))), off = n > 1 && ri % 2 ? .5 : 0, xs = [p];
        for (let k = 1; k <= n; k++) { const x = p + (q - p) * (k - off) / n; if (x < q - .15) xs.push(x); } xs.push(q);
        for (let k = 1; k < xs.length; k++) this.box(xs[k - 1], xs[k], a, b, zb, zf, o.st((a + b) / 2, a));
      }
    });
  }
  /* move everything that follows: bent onto the ellipse at bay b, or by a matrix */
  bendAt(b) {
    const e = C.at(b), t = C.at(b + .01), l = Math.hypot(t.x - e.x, t.z - e.z), T = [(t.x - e.x) / l, (t.z - e.z) / l];
    this.xf = { p: (x, y, z) => C.bend(b + x / C.W, y, z), n: (x, y, z) => [T[0] * x + e.nx * z, y, T[1] * x + e.nz * z] };
  }
  moveTo(x, y, z, rot = 0, s = 1) {
    const K = Math.cos(rot), S = Math.sin(rot);
    this.xf = { p: (a, b, c) => [x + (a * K + c * S) * s, y + b * s, z + (c * K - a * S) * s], n: (a, b, c) => [a * K + c * S, b, c * K - a * S] };
  }
  home() { this.xf = null; }
  get tris() { return this.i.length / 3; }

  /* bays: list of bay indices for instancing, or null for a one-off mesh in world space */
  mesh(bays, mat) {
    const g = bays ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry();
    const set = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    set('position', this.p, 3); set('normal', this.n, 3); set('aC', this.c, 3); set('aE', this.e, 4); set('aM', this.m, 4); set('aA', this.a, 1);
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1));
    if (bays) {
      const L = [], R = [], B = [];
      for (const i of bays) { const a = C.at(i - .5), b = C.at(i + .5); L.push(a.x, a.z, a.nx, a.nz); R.push(b.x, b.z, b.nx, b.nz); B.push(i, C.hash(i, 3.3)); }
      const ins = (k, a, n) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), n));
      ins('iL', L, 4); ins('iR', R, 4); ins('iB', B, 2); g.instanceCount = bays.length;
    }
    const m = new THREE.Mesh(g, bays ? mat.bent : mat.flat);
    m.customDepthMaterial = bays ? mat.bentDepth : mat.flatDepth;
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
    C.tris = (C.tris || 0) + this.tris * (bays ? bays.length : 1);
    return m;
  }
}
C.Geo = Geo; C.rnd = rnd;
C.bays = [...Array(80).keys()];
}
