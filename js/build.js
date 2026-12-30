/* The amphitheatre itself. Arrival times (ord) follow the real building order:
   piers and rings, vaults, seats, attic and gallery, arena, ornament, awning and crowd. */
{
const C = window.C, { Geo, S, W, rnd } = C, hw = W / 2;
const T = 0, BR = 1, TU = 2, MA = 3, ST = 4, GI = 5, WO = 6, FL = 7, CI = 8, TI = 9, PA = 10, DK = 11, NEW = 12, VA = 13, RGB = 15, CL = 17, BZ = 19;
const LOST = 1, MODERN = 2, ALWAYS = 3, SEAT = 4, PEOPLE = 5;
const sq = Math.sqrt;

/* one arcaded storey for one bay */
function arcade(g, o) {
  const { y, h, sill, r, crown, ent, zf, zb, mat, t0, dt } = o, sp = y + crown - r, eb = y + h - ent, kind = o.kind || 0;
  const st = q => ({ mat, kind, ord: t0 + (q - y) / h * dt });
  const plain = o.order === 'pil';
  // solid parapet below the arch
  if (sill > .05) { const k = sill > 1.2 ? 2 : 1; for (let j = 0; j < k; j++) { const a = y + sill * j / k, b = y + sill * (j + 1) / k, c = j % 2 ? .9 : 0; g.box(-hw, -1.1 - c, a, b, zb, zf, st(a)); g.box(-1.1 - c, 1.6 - c, a, b, zb, zf, st(a)); g.box(1.6 - c, hw, a, b, zb, zf, st(a)); } }
  // piers
  const n = Math.round((sp - y - sill) / .82);
  for (let i = 0; i < n; i++) { const a = y + sill + (sp - y - sill) * i / n, b = y + sill + (sp - y - sill) * (i + 1) / n; g.box(-hw, -r, a, b, zb, zf, st(a)); g.box(r, hw, a, b, zb, zf, st(a)); }
  // arch stones, with the raised moulding on the face
  const nv = 11, Re = r + .8, P = (R, a) => [R * Math.cos(a), sp + R * Math.sin(a)];
  for (let i = 0; i < nv; i++) {
    const a = Math.PI * i / nv, b = Math.PI * (i + 1) / nv, m = (a + b) / 2, s = st(sp + r * Math.sin(m) + 1);
    s.c = [...P(r + .4, m), (zf + zb) / 2]; s.r = rnd();
    g.prism([P(r, a), P(Re, a), P(Re, m), P(Re, b), P(r, b), P(r, m)], zb, zf, 'z', s);
    if (!plain) { g.prism([P(r, a), P(r + .58, a), P(r + .58, m), P(r + .58, b), P(r, b), P(r, m)], zf, zf + .1, 'z', s); g.prism([P(r + .4, a), P(r + .58, a), P(r + .58, m), P(r + .58, b), P(r + .4, b), P(r + .4, m)], zf + .1, zf + .16, 'z', s); }
  }
  // wall between arch and entablature
  const m = Math.max(1, Math.round((eb - sp) / .82)), F = q => q - sp < Re ? sq(Re * Re - (q - sp) ** 2) : 0;
  for (let i = 0; i < m; i++) {
    const a = sp + (eb - sp) * i / m, b = sp + (eb - sp) * (i + 1) / m;
    if (a - sp >= Re) { const c = i % 2 ? .8 : 0; g.box(-hw, -1.2 + c, a, b, zb, zf, st(a)); g.box(-1.2 + c, 1.3 + c, a, b, zb, zf, st(a)); g.box(1.3 + c, hw, a, b, zb, zf, st(a)); continue; }
    const a0 = Math.asin((a - sp) / Re), a1 = b - sp >= Re ? Math.PI / 2 : Math.asin((b - sp) / Re), pts = [[hw, a], [hw, b]];
    if (b - sp > Re) pts.push([0, b]);
    for (let k = 0; k <= 3; k++) pts.push(P(Re, a1 + (a0 - a1) * k / 3));
    g.prism(pts, zb, zf, 'z', st(a)); g.prism(pts.map(q => [-q[0], q[1]]), zb, zf, 'z', st(a));
  }
  // imposts
  if (!plain) for (const s of [-1, 1]) g.box(s < 0 ? -hw + .5 : r - .1, s < 0 ? -r + .1 : hw - .5, sp - .36, sp, zf - .4, zf + .16, st(sp), 'b');
  // entablature
  const e = q => eb + q * ent, pf = plain
    ? [[zb, eb], [zf + .16, eb], [zf + .16, e(.6)], [zf + .42, e(.72)], [zf + .45, e(1)], [zb, e(1)]]
    : [[zb, eb], [zf + .47, eb], [zf + .47, e(.17)], [zf + .52, e(.17)], [zf + .52, e(.34)], [zf + .6, e(.36)], [zf + .6, e(.41)], [zf + .46, e(.42)], [zf + .46, e(.68)], [zf + .62, e(.72)], [zf + .62, e(.8)], [zf + .98, e(.84)], [zf + 1.04, e(.95)], [zf + .98, e(1)], [zb, e(1)]];
  for (let i = 0; i < 3; i++) {
    const a = -hw + W * i / 3, b = a + W / 3, s = st(eb); s.c = [(a + b) / 2, eb + ent * .5, zf - .6]; s.r = rnd();
    g.prism(pf, a, b, 'x', s);
    if (o.dentil) for (let k = 0; k < 5; k++) { const x = a + W / 3 * (k + .5) / 5; g.box(x - .13, x + .13, e(.72), e(.83), zf + .5, zf + .84, s, 'bt'); }
  }
  order(g, o, st, eb);
}

/* engaged column or pilaster on the left edge of the bay */
function order(g, o, st, eb) {
  const { y, sill, zf } = o, x = -hw, A = Math.PI / 2 + .12, y0 = y + sill, H = eb - y0, z = zf + .02;
  const fix = (s, cy) => { s.c = [x, cy, z]; s.r = rnd(); return s; };
  if (sill > .05 && o.order !== 'pil') { g.box(x - .7, x + .7, y, y0 - .22, zf, zf + .62, st(y), 'b'); g.box(x - .76, x + .76, y0 - .22, y0, zf, zf + .7, st(y), 'b'); g.box(x - .76, x + .76, y, y + .2, zf, zf + .7, st(y), 'b'); }
  if (o.order === 'pil') {
    g.box(x - .55, x + .55, y0, y0 + .35, zf, zf + .26, st(y0), 'b');
    const n = 5; for (let i = 0; i < n; i++) g.box(x - .45, x + .45, y0 + .35 + (H - .85) * i / n, y0 + .35 + (H - .85) * (i + 1) / n, zf, zf + .17, st(y0 + H * i / n), 'b');
    g.box(x - .56, x + .56, eb - .5, eb, zf, zf + .27, st(eb), 'b'); return;
  }
  const cap = o.order === 'doric' ? .62 : o.order === 'ionic' ? .62 : 1.1, r = .47;
  if (o.order === 'doric') g.lathe(x, z, [[.6, y0], [.6, y0 + .2], [.5, y0 + .3]], 12, st(y0), -A, A);
  else { g.box(x - .62, x + .62, y0, y0 + .16, zf, zf + .64, st(y0), 'b'); g.lathe(x, z, [[.6, y0 + .16], [.62, y0 + .24], [.6, y0 + .32], [.5, y0 + .36], [.52, y0 + .42], [.56, y0 + .46], [.48, y0 + .52]], 12, st(y0), -A, A); }
  const b0 = y0 + (o.order === 'doric' ? .3 : .52), sh = eb - cap - b0, n = 5, R = t => r - .075 * t * t;
  for (let i = 0; i < n; i++) g.lathe(x, z, [[R(i / n), b0 + sh * i / n], [R((i + 1) / n), b0 + sh * (i + 1) / n]], 12, st(b0 + sh * i / n), -A, A);
  const c0 = eb - cap, s = fix(st(eb), eb - cap / 2);
  if (o.order === 'doric') { g.lathe(x, z, [[.4, c0], [.43, c0 + .05], [.4, c0 + .1], [.4, c0 + .22], [.6, c0 + .4]], 12, s, -A, A); g.box(x - .64, x + .64, c0 + .4, eb, zf, zf + .66, s, 'b'); }
  else if (o.order === 'ionic') {
    g.lathe(x, z, [[.4, c0], [.44, c0 + .05], [.42, c0 + .12], [.52, c0 + .3]], 12, s, -A, A);
    for (const k of [-1, 1]) { g.rod([x + k * .5, c0 + .24, zf], [x + k * .5, c0 + .24, zf + .62], .25, .25, 10, s); g.ball(x + k * .5, c0 + .24, zf + .62, .17, .17, .06, s, 8, 4); }
    g.box(x - .62, x + .62, c0 + .42, eb, zf, zf + .62, s, 'b');
  } else {
    g.lathe(x, z, [[.4, c0], [.45, c0 + .06], [.4, c0 + .1], [.41, c0 + .5], [.5, c0 + .8], [.62, c0 + .95]], 12, s, -A, A);
    for (let t = 0; t < 2; t++) for (let k = 0; k < 5 - t; k++) { const a = (k - (4 - t) / 2) * .72, q = .47 + t * .06; g.ball(x + Math.sin(a) * q, c0 + .3 + t * .33, z + Math.cos(a) * q, .13, .2, .1, s, 6, 4); }
    g.box(x - .66, x + .66, eb - .16, eb, zf, zf + .68, s, 'b');
  }
}

const face = (zf, zb, dark) => (x, y, z, nx, ny, nz) => z > zf - .05 ? 1 : nz < -.5 ? dark : .66;

/* ================= outer wall ================= */
C.build = scene => {
  const add = (g, bays) => { const m = g.mesh(bays, C.stone); scene.add(m); return m; };
  const even = C.bays.filter(i => i % 2 === 0), odd = C.bays.filter(i => i % 2);
  let g;

  g = new Geo(); g.amb = face(0, -2.4, .4);
  for (let k = 0; k < 4; k++) for (const [z0, z1] of [[-2.7, -.8], [-.8, 1.3]]) { const a = -hw + W * k / 4, b = a + W / 4; g.box(a, b, 0, .32, z0, z1, { mat: T, kind: 0, ord: .045 }); g.box(a, b, .32, .6, Math.max(z0, -2.6), Math.min(z1, .85), { mat: T, kind: 0, ord: .055 }); }
  arcade(g, { ...S[0], sill: 0, r: 2.1, crown: 7.05, ent: 2.1, zf: 0, zb: -2.4, mat: T, order: 'doric', t0: .055, dt: .07 });
  arcade(g, { ...S[1], sill: 1.85, r: 2.1, crown: 8.3, ent: 2.0, zf: 0, zb: -2.3, mat: T, order: 'ionic', t0: .125, dt: .06, dentil: 1 });
  arcade(g, { ...S[2], sill: 1.85, r: 2.1, crown: 8.3, ent: 2.0, zf: 0, zb: -2.2, mat: T, order: 'corinthian', t0: .185, dt: .06, dentil: 1 });
  C.mA = add(g, C.bays);

  // attic: windows in every other bay, gilded shields between them
  const attic = win => {
    const g = new Geo(), y = S[3].y, st = q => ({ mat: T, ord: .565 + (q - y) / 14 * .08 }); g.amb = face(0, -1.9, .5);
    const eb = y + 11.6, ent = 2.35, e = q => eb + q * ent;
    g.wall(-hw, hw, y, y + 1.9, -1.9, 0, { st, holes: win ? [] : [[-.45, .45, y + .55, y + 1.35]] });
    g.wall(-hw, hw, y + 1.9, eb, -1.9, 0, { st, holes: win ? [[-.8, .8, y + 3.6, y + 6.1]] : [] });
    if (win) { g.box(-1.08, -.8, y + 3.4, y + 6.3, 0, .14, st(y + 4), 'b'); g.box(.8, 1.08, y + 3.4, y + 6.3, 0, .14, st(y + 4), 'b'); g.box(-1.2, 1.2, y + 6.3, y + 6.62, 0, .28, st(y + 6), 'b'); g.box(-1.1, 1.1, y + 3.2, y + 3.4, 0, .22, st(y + 3), 'b'); }
    g.box(-hw, hw, y + 1.72, y + 1.95, 0, .26, st(y + 1.9), 'b');
    for (let i = 0; i < 3; i++) {
      const a = -hw + W * i / 3, b = a + W / 3, s = st(eb); s.c = [(a + b) / 2, eb + ent * .5, -.5]; s.r = rnd();
      g.prism([[-1.9, eb], [.24, eb], [.24, e(.3)], [.32, e(.32)], [.24, e(.36)], [.24, e(.64)], [.46, e(.72)], [.95, e(.78)], [1.02, e(.92)], [.95, e(1)], [-1.9, e(1)]], a, b, 'x', s);
      const x = -hw + W * (i + .5) / 3;                                 // brackets that carried the masts
      g.box(x - .3, x + .3, y + 8.35, y + 8.75, 0, .5, st(y + 8.4), 'b'); g.box(x - .34, x + .34, y + 8.75, y + 9.2, 0, .9, st(y + 8.8), 'b');
    }
    const x = -hw;                                                       // flat Corinthian pilaster
    g.box(x - .72, x + .72, y, y + 1.9, 0, .34, st(y), 'b'); g.box(x - .6, x + .6, y + 1.95, y + 2.4, 0, .3, st(y + 2), 'b');
    for (let i = 0; i < 8; i++) g.box(x - .47, x + .47, y + 2.4 + i * 1.0, y + 3.4 + i * 1.0, 0, .2, st(y + 2.4 + i), 'b');
    g.prism([[x - .45, y + 10.4], [x + .45, y + 10.4], [x + .7, y + 11.45], [x - .7, y + 11.45]], 0, .3, 'z', st(y + 10.5)); g.box(x - .74, x + .74, y + 11.45, eb, 0, .4, st(eb), 'b');
    if (!win) {
      const s = { mat: GI, kind: LOST, ord: .86, c: [0, y + 6.2, .2], r: rnd() };
      g.ball(0, y + 6.2, .06, 1.25, 1.25, .3, s, 28, 14); g.ball(0, y + 6.2, .3, .34, .34, .2, s, 12, 8);
      for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, b = (k + 1) / 28 * Math.PI * 2; g.rod([Math.cos(a) * 1.36, y + 6.2 + Math.sin(a) * 1.36, .12], [Math.cos(b) * 1.36, y + 6.2 + Math.sin(b) * 1.36, .12], .14, .14, 6, s); }
    }
    return g;
  };
  add(attic(1), even); add(attic(0), odd);

  // masts
  g = new Geo();
  for (let i = 0; i < 3; i++) { const x = -hw + W * (i + .5) / 3, s = { mat: WO, kind: LOST, ord: .85, c: [x, 48, .62], r: rnd() }; g.rod([x, 43.75, .64], [x, 54.4, .64], .19, .13, 8, s); g.ball(x, 54.5, .64, .24, .3, .24, { ...s, mat: GI }, 8, 6); }
  add(g, C.bays);

  /* ================= inner rings ================= */
  g = new Geo(); g.amb = face(-7.6, -9.6, .45);
  arcade(g, { ...S[0], y: 0, h: 11.1, sill: 0, r: 1.95, crown: 7.4, ent: 1.5, zf: -7.6, zb: -9.6, mat: ST, order: 'pil', t0: .06, dt: .08 });
  arcade(g, { ...S[1], sill: 1.1, r: 1.85, crown: 7.6, ent: 1.4, zf: -7.6, zb: -9.5, mat: ST, order: 'pil', t0: .13, dt: .07 });
  const s3 = q => ({ mat: BR, ord: .2 + (q - 23) / 15.5 * .1 });
  g.wall(-hw, hw, 22.95, 34.55, -9.4, -7.7, { st: s3, course: .72, len: 1.35, holes: [[-.95, .95, 23.2, 27.1], [-.65, .65, 30.2, 32]] });
  g.wall(-hw, hw, 34.55, 38.6, -9.3, -7.8, { st: s3, course: 1.05, len: 2, holes: [[-.7, .7, 34.7, 37.1]] });
  add(g, C.bays);

  // corridor vaults
  g = new Geo(); g.amb = (x, y, z, nx, ny) => ny > .5 ? 1 : .55;
  const vault = (zo, zi, top, ord) => {
    const c = (zo + zi) / 2, r = (zo - zi) / 2, rise = r * .9, sp = top - .5 - rise, n = 6, P = a => [c + r * Math.cos(a), sp + rise * Math.sin(a)];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * i / n, b = Math.PI * (i + 1) / n, m = (a + b) / 2, p = P(a), q = P(b), poly = [p, P((a + m) / 2), P(m), P((b + m) / 2), q, [q[0], top], [p[0], top]];
      for (let k = 0; k < 3; k++) g.prism(poly, -hw + W * k / 3, -hw + W * (k + 1) / 3, 'x', { mat: VA, ord: ord + .02 * Math.sin(m) });
    }
  };
  vault(-2.4, -7.6, 11.1, .2); vault(-2.3, -7.6, 22.95, .27); vault(-2.2, -7.7, 34.55, .33);
  vault(-9.6, -13.4, 11.1, .22); vault(-9.5, -13.4, 22.95, .29);
  add(g, C.bays);

  g = new Geo(); g.amb = face(-13.4, -15.2, .7);
  arcade(g, { ...S[0], y: 0, h: 11.1, sill: 0, r: 1.7, crown: 6.6, ent: 1.4, zf: -13.4, zb: -15.2, mat: TU, order: 'pil', t0: .07, dt: .09 });
  arcade(g, { ...S[1], sill: .5, r: 1.6, crown: 6.6, ent: 1.4, zf: -13.4, zb: -15.1, mat: BR, order: 'pil', t0: .15, dt: .08 });
  g.wall(-hw, hw, 22.95, 29, -15, -13.4, { st: q => ({ mat: BR, ord: .24 + (q - 23) / 80 }), course: 1.05, len: 2, holes: [[-.8, .8, 23, 26]] });
  // tall painted wall above the seats, with doors
  const hi = q => ({ mat: q > 34.7 || q < C.seatTop.y + .6 ? MA : ST, kind: LOST, ord: .60 + (q - 28) * .003 });
  g.wall(-hw, hw, C.seatTop.y - 1.2, C.PORTICO, -14.6, -13.41, { st: hi, course: 1.1, len: 2.2, holes: [[-.75, .75, C.seatTop.y, C.seatTop.y + 2.6]] });
  add(g, C.bays);

  /* ================= fan of radial walls and sloping vaults ================= */
  g = new Geo(); g.amb = (x, y, z, nx, ny) => ny > .5 ? 1 : .55 + .4 * Math.min(1, y / 20);
  for (let d = 15.2, i = 0; d < 46; d += 2.05, i++) {
    const d1 = Math.min(46.2, d + 2.05), top = C.seatY((d + d1) / 2) - 1.35, n = Math.max(1, Math.round(top / 1.3));
    for (let k = 0; k < n; k++) {
      const a = top * k / n, b = top * (k + 1) / n, m = (d + d1) / 2;
      if ((m > 27.4 && m < 30.4 && a < 4.2) || (m > 38.5 && m < 41 && a < 2.6)) continue;
      g.box(-hw - .55, -hw + .55, a, b, -d1, -d, { mat: d < 21 && a < 20 ? T : a < 9 ? TU : BR, ord: .08 + a / 30 * .2 });
    }
  }
  for (let d = 15.4; d < 46; d += 1.55) {
    const y = C.seatY(d + .8) - 1.25; for (let k = 0; k < 2; k++) g.box(-hw + .5 + (W - 1) * k / 2, -hw + .5 + (W - 1) * (k + 1) / 2, y - .85, y, -d - 1.6, -d, { mat: TU, kind: .25, ord: .32 + (46 - d) / 31 * .08 });
  }
  const ring = (d0, d1, door) => { const top = C.seatY((d0 + d1) / 2) - 1.3; g.wall(-hw + .5, hw - .5, 0, top, -d1, -d0, { st: q => ({ mat: q < 6 ? TU : BR, ord: .1 + q / 20 * .15 }), course: 1.2, len: 1.9, holes: [[-.85, .85, 0, door]] }); };
  ring(26.3, 27.5, 3.4); ring(37.6, 38.6, 2.6); ring(45.4, 46.2, 2.2);
  // low walkway around the arena and the arena-side wall, still there
  g.box(-hw, 0, 2.55, 3.05, -52.5, -41.4, { mat: TU, kind: ALWAYS }); g.box(0, hw, 2.55, 3.05, -52.5, -41.4, { mat: TU, kind: ALWAYS });
  g.wall(-hw, hw, 0, 3.05, -53, -52.1, { st: () => ({ mat: BR, kind: ALWAYS }), course: 1, len: 1.7, holes: [[-.5, .5, .2, 2.2]] });
  add(g, C.bays);

  /* ================= seats ================= */
  const seats = vom => {
    const g = new Geo(); g.amb = (x, y, z, nx, ny, nz) => ny > .5 ? 1 : .8;
    const n = C.rows.length, V = r => vom && ((r.zone === 'primum' && r.i >= 5 && r.i <= 9) || (r.zone === 'secundum' && r.i >= 5 && r.i <= 9));
    C.rows.forEach((r, i) => {
      const s = () => ({ mat: MA, kind: SEAT, ord: .43 + i / n * .11 + rnd() * .008 }), z0 = -r.d, z1 = -r.d + r.dep + .02, y0 = r.y - r.rise - .5, xs = V(r) ? [[-hw, -1.05], [1.05, hw]] : [[-hw, -hw + W / 3], [-hw + W / 3, -hw + 2 * W / 3], [-hw + 2 * W / 3, hw]];
      for (const [a, b] of xs) g.box(a, b, y0, r.y, z0, z1, s(), 'fd');
      if (r.zone !== 'podium') g.box(-hw - .05, -hw + .85, r.y - .3, r.y + r.rise * .5, z0 + r.dep * .5, z1, { mat: PA, kind: SEAT, ord: .45 + i / n * .11 }, 'fd');
    });
    const wall = (q, h, z) => { for (let k = 0; k < 3; k++) { const a = -hw + W * k / 3; g.box(a, a + W / 3, q.y - .5, q.y + h, -q.d - z, -q.d + .3, { mat: MA, kind: SEAT, ord: .47 + q.y / 300 }); } g.box(-hw, hw, q.y + h, q.y + h + .14, -q.d - z - .08, -q.d + .4, { mat: MA, kind: SEAT, ord: .49 + q.y / 300 }); };
    wall(C.balteus1, 1.35, .1); wall(C.balteus2, 1.5, .1); wall(C.balteus3, 1.25, .1);
    for (const [q, dy, dd] of [[C.balteus1, 1.5, 1.1], [C.balteus2, 1.7, 1.2], [C.balteus3, 1.4, 1.0]]) g.box(-hw, hw, q.y + dy - .9, q.y + dy, -q.d + .28, -q.d + dd + .02, { mat: PA, kind: SEAT, ord: .5 }, 'fd');
    if (vom) for (const z of ['primum', 'secundum']) {                    // mouths of the stairways
      const R = C.rows.filter(r => r.zone === z && r.i >= 5 && r.i <= 9), a = R[0], b = R[4], y = a.y - a.rise, st = m => ({ mat: m, kind: SEAT, ord: .52 });
      g.box(-1.05, 1.05, y - .5, y, -a.d, -b.d + b.dep, st(PA), 'f');
      g.box(-1.05, 1.05, y, b.y, -b.d + b.dep - .06, -b.d + b.dep, st(DK), 'f');
      for (const k of [-1, 1]) g.prism([[-a.d, y], [-b.d + b.dep, y], [-b.d + b.dep, b.y + .75], [-b.d - .5, b.y + .75], [-a.d, y + 1.1]], k * 1.05 - .1, k * 1.05 + .1, 'x', st(MA));
      g.box(-1.25, 1.25, b.y + .5, b.y + .8, -b.d + b.dep - .35, -b.d + b.dep + .08, st(MA));
    }
    // arena wall faced with marble, with a parapet
    g.box(-hw, 0, 0, 3.6, -53.3, -52.98, { mat: MA, kind: LOST, ord: .72 }); g.box(0, hw, 0, 3.6, -53.3, -52.98, { mat: MA, kind: LOST, ord: .725 });
    g.box(-hw, hw, 3.6, 3.8, -53.42, -52.85, { mat: MA, kind: LOST, ord: .74 }); g.box(-hw, hw, 0, .4, -53.42, -53.3, { mat: CI, kind: LOST, ord: .74 });
    for (let k = 0; k < 4; k++) g.box(-hw + W * k / 4, -hw + W * k / 4 + .16, 3.8, 4.5, -53.2, -53.04, { mat: GI, kind: LOST, ord: .75 });
    g.box(-hw, hw, 4.5, 4.62, -53.22, -53.02, { mat: GI, kind: LOST, ord: .755 });
    return g;
  };
  add(seats(1), even); add(seats(0), odd);

  /* ================= top gallery ================= */
  g = new Geo(); g.amb = (x, y, z) => z > -12.5 && y < 45 ? .5 : 1;
  { const x = -hw, z = -13.9, y = C.PORTICO, s = o => ({ mat: CI, kind: LOST, ord: .645 + o });
    g.box(-hw, hw, y - .02, y + .25, -14.7, -12.6, { mat: MA, kind: LOST, ord: .64 });
    g.box(x - .55, x + .55, y + .25, y + .5, z - .55, z + .55, { mat: MA, kind: LOST, ord: .645 }); g.lathe(x, z, [[.52, y + .5], [.54, y + .62], [.44, y + .78]], 14, { mat: MA, kind: LOST, ord: .65 });
    g.lathe(x, z, [[.42, y + .78], [.42, y + 3], [.4, y + 5], [.35, y + 7]], 14, s(.008));
    const c = { mat: MA, kind: LOST, ord: .665, c: [x, y + 7.4, z], r: rnd() };
    g.lathe(x, z, [[.36, y + 7], [.4, y + 7.06], [.38, y + 7.5], [.58, y + 7.9]], 14, c); g.box(x - .6, x + .6, y + 7.9, y + 8.1, z - .6, z + .6, c);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.ball(x + Math.sin(a) * .44, y + 7.45, z + Math.cos(a) * .44, .13, .26, .13, c, 6, 4); }
    const q = y + 8.1; for (let k = 0; k < 2; k++) g.prism([[-14.4, q], [-13.4, q], [-13.4, q + 1.4], [-14.85, q + 1.4], [-14.8, q + 1.1], [-14.45, q + .9]], -hw + hw * k, hw * k, 'x', { mat: MA, kind: LOST, ord: .68 });
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const z0 = -15 + 13.2 * i / 4, z1 = z0 + 3.3, h = t => q + 1.35 + (t + 15) / 13.2 * 2.1; g.prism([[z0, h(z0)], [z1, h(z1)], [z1, h(z1) + .28], [z0, h(z0) + .28]], -hw + W * k / 3, -hw + W * (k + 1) / 3, 'x', { mat: TI, kind: LOST, ord: .69 + i * .006 }); }
    for (let i = 0; i < 9; i++) g.box(-hw, hw, y + i * .5 - .1, y + i * .5 + .4, -12.6 + i * 1.02, -11.5 + i * 1.02, { mat: WO, kind: LOST, ord: .655 + i * .003 });
  }
  add(g, C.bays);

  /* ================= statues in the upper arches ================= */
  const statue = (g, y, v) => {
    const s = { mat: MA, kind: LOST, ord: .83, c: [0, y + 1.6, -1.1], r: rnd() }, z = -1.1, Y = y + .9;
    g.box(-.62, .62, y, y + .9, z - .5, z + .5, s);
    g.lathe(0, z, v ? [[.5, Y], [.46, Y + .3], [.38, Y + 1.1], [.42, Y + 1.5], [.33, Y + 1.9], [.42, Y + 2.35], [.38, Y + 2.55], [.13, Y + 2.68], [.12, Y + 2.8]] : [[.2, Y], [.24, Y + .5], [.3, Y + 1.1], [.36, Y + 1.45], [.3, Y + 1.8], [.42, Y + 2.35], [.38, Y + 2.55], [.13, Y + 2.68], [.12, Y + 2.8]], 10, s);
    g.ball(0, Y + 2.98, z + .02, .19, .25, .21, s, 10, 8);
    if (v) { g.rod([.4, Y + 2.45, z], [.72, Y + 1.9, z + .25], .13, .1, 7, s); g.rod([.72, Y + 1.9, z + .25], [.6, Y + 2.2, z + .6], .1, .08, 7, s); g.rod([-.4, Y + 2.45, z], [-.46, Y + 1.5, z + .1], .13, .09, 7, s); }
    else { g.rod([-.4, Y + 2.45, z], [-.85, Y + 2.7, z + .1], .13, .1, 7, s); g.rod([-.85, Y + 2.7, z + .1], [-.9, Y + 3.3, z + .1], .1, .07, 7, s); g.rod([-.9, Y - .0, z + .1], [-.9, Y + 3.9, z + .1], .035, .035, 6, { ...s, mat: GI }); g.rod([.4, Y + 2.45, z], [.5, Y + 1.5, z + .12], .13, .09, 7, s); g.prism([[-.42, Y + .3], [.4, Y + .5], [.42, Y + 2.4], [-.38, Y + 2.4]], z - .34, z - .18, 'z', s); }
  };
  for (const v of [0, 1]) { g = new Geo(); statue(g, S[1].y + 1.85, v); statue(g, S[2].y + 1.85, 1 - v); add(g, v ? odd : even); }

  /* ================= monumental porches on the four axes ================= */
  g = new Geo();
  { const s = (o, m = MA) => ({ mat: m, kind: LOST, ord: .84 + o });
    for (const x of [-3.05, 3.05]) { g.box(x - .75, x + .75, 0, 1.3, 1.6, 3.1, s(0)); g.lathe(x, 2.35, [[.58, 1.3], [.6, 1.45], [.48, 1.6]], 14, s(.005)); g.lathe(x, 2.35, [[.46, 1.6], [.46, 4], [.39, 7.6]], 14, s(.008, CI)); g.lathe(x, 2.35, [[.4, 7.6], [.42, 8], [.62, 8.5]], 14, s(.012)); g.box(x - .66, x + .66, 8.5, 8.7, 1.69, 3.01, s(.013)); }
    g.box(-3.9, 3.9, 8.7, 10.2, .4, 3.1, s(.018)); g.box(-4.2, 4.2, 10.2, 10.6, .4, 3.5, s(.02)); g.box(-3.6, 3.6, 10.6, 11.9, .4, 2.9, s(.022)); g.box(-1.5, 1.5, 8.95, 9.95, 3.1, 3.16, s(.02, GI));
    const b = { mat: GI, kind: LOST, ord: .875, c: [0, 13, 1.7], r: .4 }, Y = 11.9;            // four-horse chariot
    for (const x of [-1.95, -.7, .7, 1.95]) {
      g.ball(x, Y + 1.5, 2.1, .36, .42, .85, b, 10, 7); g.rod([x, Y + 1.7, 2.7], [x, Y + 2.5, 3.15], .26, .17, 8, b); g.ball(x, Y + 2.58, 3.35, .14, .17, .36, b, 8, 6);
      for (const [p, q, l] of [[-.2, 1.5, 0], [.2, 1.5, 0], [-.2, 2.7, .25], [.2, 2.7, x > 0 ? .7 : .1]]) g.rod([x + p, Y + 1.4, q], [x + p, Y + l, q + l * .8], .12, .06, 6, b); g.rod([x, Y + 1.7, 1.3], [x, Y + .9, .95], .09, .04, 6, b);
    }
    g.box(-.75, .75, Y + .7, Y + 1.7, .5, 1.1, b); g.lathe(0, .8, [[.3, Y + .9], [.26, Y + 1.9], [.34, Y + 2.5], [.1, Y + 2.7]], 10, b); g.ball(0, Y + 2.95, .8, .18, .22, .18, b, 8, 6);
  }
  add(g, [0, 20, 40, 60]);

  /* ================= crowd ================= */
  const pal = { podium: [[.92, .9, .86], [.9, .88, .84], [.5, .08, .2]], primum: [[.9, .87, .8], [.86, .82, .74], [.8, .7, .55]], secundum: [[.82, .76, .64], [.7, .55, .38], [.62, .3, .2], [.5, .55, .55], [.85, .8, .7]], summum: [[.42, .32, .24], [.5, .4, .3], [.35, .3, .3], [.55, .35, .2]], wood: [[.4, .3, .24], [.6, .5, .4], [.55, .25, .22]] };
  const sit = (g, x, y, z, rgb) => {
    const s = { mat: RGB, kind: PEOPLE, ord: .88, c: [x, y, z], r: rnd(), rgb }, a = .24, h = .72, d = -1;
    g.start(s, x, y, z);
    g.face([x + a, y, z - .22], [x - a, y, z - .22], [x - a * .8, y + h, z - .1], [x + a * .8, y + h, z - .1]); g.face([x - a, y, z - .22], [x - a, y, z + .2], [x - a * .8, y + h, z + .12], [x - a * .8, y + h, z - .1]);
    g.face([x + a, y, z + .2], [x + a, y, z - .22], [x + a * .8, y + h, z - .1], [x + a * .8, y + h, z + .12]); g.face([x - a * .8, y + h, z - .1], [x - a * .8, y + h, z + .12], [x + a * .8, y + h, z + .12], [x + a * .8, y + h, z - .1]);
    g.st = { ...s, rgb: [.45 + rnd() * .2, .28 + rnd() * .12, .18 + rnd() * .08] }; const q = y + h + .15, r = .12, i = g.p.length / 3;
    for (const n of [[0, 1, 0], [r * 8, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]]) { const l = Math.hypot(...n); g.v(x + n[0] / l * r, q + n[1] / l * r * 1.2, z + n[2] / l * r, n[0] / l, n[1] / l, n[2] / l); }
    g.i.push(i, i + 1, i + 2, i, i + 2, i + 3, i, i + 3, i + 4, i, i + 4, i + 1);
  };
  for (const k of [0, 1]) {
    g = new Geo();
    const list = [...C.rows, ...Array.from({ length: 8 }, (_, i) => ({ zone: 'wood', i, d: 12.5 - i * 1.02, dep: 1, y: C.PORTICO + .42 + i * .5 }))];
    const who = [];
    for (const r of list) for (let x = -hw + (r.zone === 'podium' ? .4 : 1.2); x < hw - .3; x += r.zone === 'podium' ? .95 : .64) {
      if (rnd() < .16 || (!k && (r.zone === 'primum' || r.zone === 'secundum') && r.i >= 4 && r.i <= 10 && Math.abs(x) < 1.5)) continue;
      who.push([r, x, rnd()]);
    }
    who.sort((a, b) => a[2] - b[2]);                                     // shuffled, so drawing only part of the list thins the crowd evenly
    for (const [r, x] of who) { const p = pal[r.zone]; sit(g, x + rnd() * .14, r.y, -r.d + r.dep * .55, p[rnd() * p.length | 0].map(q => q * q * (.8 + rnd() * .4))); }
    const m = add(g, k ? odd : even); m.castShadow = false; (C.crowd = C.crowd || []).push(m);
  }

  arenaAndGuests(scene, add);
};

/* standing figure, feet at the origin of the current transform */
function person(g, x, y, z, rgb, kind, ord, o = {}) {
  const s = { mat: RGB, kind, ord, c: [x, y + .9, z], r: rnd(), rgb }, sk = { ...s, rgb: [.42 + rnd() * .2, .25 + rnd() * .12, .16 + rnd() * .06] }, k = o.s || 1, L = o.long;
  if (L) g.lathe(x, z, [[.26 * k, y], [.2 * k, y + .9 * k], [.24 * k, y + 1.35 * k], [.07 * k, y + 1.5 * k]], 7, s);
  else { for (const q of [-.1, .1]) g.rod([x + q * k, y, z], [x + q * k, y + .85 * k, z], .07 * k, .1 * k, 5, { ...(o.legs ? { ...s, rgb: o.legs } : sk) }); g.lathe(x, z, [[.2 * k, y + .75 * k], [.17 * k, y + 1.0 * k], [.24 * k, y + 1.38 * k], [.07 * k, y + 1.5 * k]], 7, s); }
  g.ball(x, y + 1.64 * k, z, .11 * k, .14 * k, .12 * k, sk, 7, 5);
  for (const q of [-1, 1]) g.rod([x + q * .23 * k, y + 1.36 * k, z], [x + q * .3 * k, y + .85 * k, z + (o.arm || .05) * k], .06 * k, .045 * k, 5, sk);
}
C.person = person;

/* ================= arena, service cellars and modern additions (world space) ================= */
function arenaAndGuests(scene, add) {
  let g = new Geo();
  const edge = C.offset(53.05), cell = C.offset(61.6), bottom = -6.2;
  const chunk = (p, q, th, y0, top, o = {}) => {                       // masonry wall from p to q in blocks
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.5)), a = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
      const gap = o.gap && C.noise(x * .37 + 5, z * .37) > .66, tp = top - C.noise(x * .31, z * .31 + 7) * (o.ragged ?? 1.6);
      g.moveTo(x, 0, z, a);
      for (let y = y0, k = 0; y < tp - .2; y += 1.15, k++) if (!(gap && y < y0 + 2.6)) g.box(-L / n / 2 - .01, L / n / 2 + .01, y, Math.min(tp, y + 1.15), -th / 2, th / 2, { mat: k < 2 ? TU : BR, kind: ALWAYS, a: .16 + .8 * k / 5 });
    }
    g.home();
  };
  // straight walls either side of the central passage
  for (const s of [-1, 1]) for (const [z, m] of [[2.0, 0], [4.5, 1], [6.9, 2], [9.4, 3]]) {
    let x = cell.X - 1; while (x > 2 && cell.z(x) < z + .3) x -= .5;
    chunk([-x, s * z], [x, s * z], .62, bottom, -.25, { gap: m > 0, ragged: 2.4 + m * .4 });
    if (m) for (let q = -x + 2; q < x - 1; q += 4.6) chunk([q, s * (z - 1.9)], [q, s * (z - .4)], .5, bottom, -2, { ragged: 3 });
  }
  // curved walls that follow the arena edge, and the outer retaining wall
  for (const [d, rg] of [[60.2, 2.4], [57, 2.1], [53.4, 0]]) for (let i = 0; i < 160; i++) { const a = C.bend(i / 2, 0, -d), b = C.bend(i / 2 + .5, 0, -d); chunk([a[0], a[2]], [b[0], b[2]], d < 54 ? 1 : .62, bottom, d < 54 ? -.02 : -.2, { gap: d > 54, ragged: rg }); }
  for (let i = 0; i < 80; i += 2) { const a = C.bend(i, 0, -54.2), b = C.bend(i, 0, -56.6); chunk([a[0], a[2]], [b[0], b[2]], .5, bottom, -1.2, { ragged: 2 }); }
  // cellar floor
  for (let x = -edge.X; x < edge.X; x += 2) { const a = Math.max(x, -edge.X + .01), b = Math.min(x + 2, edge.X - .01), za = edge.z(a), zb = edge.z(b); g.prism([[a, -za], [b, -zb], [b, zb], [a, za]], bottom - .4, bottom, 'y', { mat: TU, kind: ALWAYS, a: .5 }); }

  // arena floor: the eastern strip is the modern stage, the rest returns with the rebuild
  for (let x = -edge.X, k = 0; x < edge.X - .02; x += 1.2, k++) {
    const a = x + .01, b = Math.min(x + 1.2, edge.X - .01), za = edge.z(a), zb = edge.z(b), kept = x > 27.2;
    for (let i = 0; i < 3; i++) { const f = t => -1 + 2 * t / 3; g.prism([[a, f(i) * za], [b, f(i) * zb], [b, f(i + 1) * zb], [a, f(i + 1) * za]], -.32, 0, 'y', { mat: FL, kind: kept ? ALWAYS : LOST, ord: .70 + (1 - (x + edge.X) / (2 * edge.X)) * .05 }); }
  }

  /* ---- Stern's wedge of brick at the east end (1807) and blocked arches ---- */
  const wedge = b => 37 * Math.max(0, Math.min(1, (b - 2.9) / 2.9));
  for (let i = 2; i < 7; i++) {
    g.bendAt(i);
    for (let k = 0; k < 4; k++) for (let y = 0; y < 38; y += 1.3) {
      const x0 = -hw + W * k / 4, b = i + (x0 + W / 8) / W; if (b < 2.9 || b > 6.6) continue;
      if (b < 5.5 ? y < wedge(b) : y < 22 && y % 11.3 > .4 && Math.abs(x0 + W / 8) < 2.4) g.box(x0, x0 + W / 4, y, y + 1.3, b < 5.5 ? -2.7 : -1.7, b < 5.5 ? .15 : -.7, { mat: BR, kind: MODERN, ord: .015 + .03 * (1 - y / 38) });
    }
  }
  /* ---- 2026: travertine blocks on the footprint of the lost southern piers ---- */
  for (let i = 38; i < 83; i++) if (i !== 60 && i !== 40) { g.bendAt(i - .5); g.box(-1.2, 1.2, 0, .4, -2.1, -.1, { mat: NEW, kind: MODERN, ord: .02 }); }
  g.home();
  // cross on the north side
  { const p = C.bend(21.4, 0, -50); g.moveTo(p[0], 3.05, p[2]); const s = { mat: WO, kind: MODERN, ord: .02, c: [0, 3, 0], r: .3 }; g.box(-.5, .5, 0, 1, -.5, .5, { ...s, mat: PA }); g.box(-.16, .16, 1, 6.4, -.12, .12, s); g.box(-1.3, 1.3, 4.6, 4.92, -.12, .12, s); g.home(); }
  // stone posts around the precinct; five still stand on the east
  for (let i = 0; i < 160; i++) { const b = i / 2, stands = i >= 4 && i <= 8, p = C.bend(b, 0, 17.6), e = C.at(b); g.moveTo(p[0], 0, p[2], Math.atan2(e.nx, e.nz)); g.box(-.36, .36, 0, 1.75, -.28, .28, { mat: T, kind: stands ? ALWAYS : LOST, ord: .8 }); g.home(); }

  /* ---- emperor's box (north) and magistrates' box (south) ---- */
  for (const [b, m] of [[20, 1], [60, 0]]) {
    g.bendAt(b); const o = .765, q = (r, mat = MA) => ({ mat, kind: LOST, ord: o + r });
    g.box(-4.6, 4.6, 3.4, 5.4, -53.1, -46.8, q(0)); g.box(-4.8, 4.8, 5.4, 5.6, -53.4, -46.8, q(.003));
    for (const x of [-4.1, -1.5, 1.5, 4.1]) for (const z of [-52.6, -47.6]) { g.lathe(x, z, [[.3, 5.6], [.32, 5.75], [.24, 5.9], [.23, 8.6], [.19, 9.8]], 10, q(.01, CI)); g.lathe(x, z, [[.2, 9.8], [.32, 10.3]], 10, q(.015, GI)); }
    g.box(-4.6, 4.6, 10.3, 10.9, -53.1, -47.1, q(.02)); g.prism([[-4.8, 10.9], [4.8, 10.9], [0, 12.6]], -53.3, -46.9, 'z', q(.025, m ? GI : MA));
    if (m) { for (const x of [-4.1, 4.1]) g.box(x - .3, x + .3, 5.7, 10.2, -52.2, -48, q(.03, CL)); g.box(-3.9, 3.9, 8.9, 10.3, -52.75, -52.66, q(.03, CL)); g.box(-.6, .6, 5.6, 6.5, -50.4, -49.4, q(.03, GI)); g.box(-.6, .6, 6.5, 7.6, -49.6, -49.4, q(.03, GI)); }
    g.home();
    for (let k = 0; k < (m ? 7 : 5); k++) { const x = -3 + k * (m ? 1 : 1.5), p = C.bend(b + x / W, 0, -51.4); g.moveTo(p[0], 5.6, p[2], b === 20 ? 0 : Math.PI); person(g, 0, 0, 0, m && k === 3 ? [.3, .03, .12] : [.78, .75, .7], PEOPLE, .945, { long: 1, s: 1.05 }); g.home(); }
  }

  /* ---- the games: pairs of gladiators, referees, musicians ---- */
  const arms = (x, z, rot, helmet, shield, tall) => {
    g.moveTo(x, 0, z, rot); const s = { mat: GI, kind: PEOPLE, ord: .95, c: [0, 1, 0], r: rnd() };
    person(g, 0, 0, 0, [.45, .28, .17], PEOPLE, .95, { arm: .35, s: 1.06 });
    if (helmet) { g.ball(0, 1.76, 0, .17, .19, .19, s, 8, 6); g.ball(0, 1.95, -.02, .03, .13, .2, s, 6, 4); }
    if (tall) g.box(-.55, .02, .35, 1.4, .38, .45, { ...s, mat: RGB, rgb: [.42, .03, .03] }); else g.ball(-.34, 1.05, .42, .32, .32, .07, s, 10, 6);
    g.box(-.24, .24, .78, 1.0, -.18, .2, { ...s, mat: RGB, rgb: [.6, .5, .35] }); g.rod([.3, .95, .35], [.32, 1.15, .95], .03, .012, 5, { ...s, mat: BZ }); g.home();
  };
  [[-13, -8, .4], [-5, 4, 2.1], [9, -7, 1.1], [18, 4, 2.7], [6, 12, 1.7], [3, -14, .2]].forEach(([x, z, a], i) => { const c = Math.sin(a) * .95, k = Math.cos(a) * .95; arms(x - c, z - k, a, 1, 1, i % 2); arms(x + c, z + k, a + Math.PI, i !== 1, 1, 0); g.moveTo(x + k * 3, 0, z - c * 3, a); person(g, 0, 0, 0, [.85, .82, .76], PEOPLE, .95, { long: 1 }); g.rod([.3, 0, .1], [.3, 2.1, .1], .02, .02, 5, { mat: WO, kind: PEOPLE, ord: .95, c: [0, 1, 0], r: .2 }); g.home(); });

  /* ---- visitors today, Romans then ---- */
  const now = [[.05, .09, .22], [.5, .06, .05], [.7, .68, .62], [.03, .03, .035], [.1, .28, .3], [.62, .45, .08], [.22, .22, .24]], then = [[.82, .78, .7], [.6, .42, .25], [.5, .15, .1], [.72, .66, .5], [.2, .26, .32]];
  for (let i = 0; i < 420; i++) {
    const old = i >= 170, b = rnd() * 80, out = old ? 3 + rnd() ** 1.5 * 34 : 4 + rnd() ** 1.3 * 40, p = C.bend(b, 0, out), P = old ? then : now;
    g.moveTo(p[0], 0, p[2], rnd() * 6.28); person(g, 0, 0, 0, P[rnd() * P.length | 0], old ? PEOPLE : MODERN, old ? .92 : .012, { long: old && rnd() < .7, legs: old ? null : [.04, .05, .09], arm: .05 + rnd() * .15 }); g.home();
  }
  for (let i = 0; i < 90; i++) { const b = rnd() * 80, p = C.bend(b, 0, -42.5 - rnd() * 8.5); g.moveTo(p[0], 3.05, p[2], rnd() * 6.28); person(g, 0, 0, 0, now[rnd() * now.length | 0], MODERN, .012, { legs: [.05, .06, .1] }); g.home(); }
  for (let i = 0; i < 20; i++) { g.moveTo(29 + rnd() * 8, 0, (rnd() - .5) * 16, rnd() * 6); person(g, 0, 0, 0, now[rnd() * now.length | 0], MODERN, .012, { legs: [.05, .06, .1] }); g.home(); }

  add(g, null);
}
}
