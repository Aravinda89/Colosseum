/* Plan, section and ruin map of the Colosseum. Metres throughout.
   World: +x = east end of the long axis, -z = north side, y = up.
   A "bay" is one of the 80 arches. Bay 0 is centred on the east axis,
   20 on the north, 40 on the west, 60 on the south.
   Local bay coordinates: x along the wall, y up, z outward (so inside is z < 0). */
{
const C = window.C = {};
C.A = 94.5; C.B = 78; C.N = 80;

/* ---- outer ellipse, measured by arc length so every bay is equally wide ---- */
const M = 8192, arc = new Float64Array(M + 1);
{
  let px = C.A, pz = 0;
  for (let i = 1; i <= M; i++) {
    const f = i / M * Math.PI * 2, x = C.A * Math.cos(f), z = -C.B * Math.sin(f);
    arc[i] = arc[i - 1] + Math.hypot(x - px, z - pz); px = x; pz = z;
  }
}
C.perimeter = arc[M];
C.W = C.perimeter / C.N;                      // about 6.79 m
C.at = b => {
  const s = ((b % C.N) + C.N) % C.N * C.W;
  let lo = 0, hi = M;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arc[m] <= s) lo = m; else hi = m; }
  const f = (lo + (s - arc[lo]) / (arc[hi] - arc[lo])) / M * Math.PI * 2;
  let nx = Math.cos(f) / C.A, nz = -Math.sin(f) / C.B; const l = Math.hypot(nx, nz);
  return { x: C.A * Math.cos(f), z: -C.B * Math.sin(f), nx: nx / l, nz: nz / l };
};
C.bend = (b, y, out) => { const e = C.at(b); return [e.x + e.nx * out, y, e.z + e.nz * out]; };

/* ---- storeys of the outer wall: base steps, three arcades, attic = 48.5 m ---- */
C.S = [{ y: .6, h: 10.5 }, { y: 11.1, h: 11.85 }, { y: 22.95, h: 11.6 }, { y: 34.55, h: 13.95 }];
C.TOP = 48.5;

/* ---- ring walls, as distance in from the outer face ---- */
C.RING = { A: [0, 2.4], B: [7.6, 9.6], C: [13.4, 15.2], D: [26.3, 27.5], E: [37.6, 38.6], arena: 53 };

/* ---- seating. d = distance in from the outer face, falling as rows climb ---- */
C.rows = [];
{
  const add = (zone, n, d, y, dep, rise) => {
    for (let i = 0; i < n; i++) { y += rise; C.rows.push({ zone, i, d, dep, y, rise }); d -= dep; }
    return [d, y];
  };
  let d, y;
  [d, y] = add('podium', 4, 52.6, 3.2, 1.4, .4);       // senators
  C.balteus1 = { d, y }; y += 1.5; d -= 1.1;
  [d, y] = add('primum', 17, d, y, .72, .44);          // equestrians
  C.balteus2 = { d, y }; y += 1.7; d -= 1.2;
  [d, y] = add('secundum', 16, d, y, .72, .45);        // citizens
  C.balteus3 = { d, y }; y += 1.4; d -= 1.0;
  const n4 = Math.floor((d - 13.5) / .72);
  [d, y] = add('summum', n4, d, y, (d - 13.4) / n4, .53);
  C.seatTop = { d, y };
}
C.PORTICO = 35.5;                              // floor of the top gallery
C.seatY = d => {                               // height of the seating at depth d
  let y = 3.2;
  for (const r of C.rows) if (r.d >= d) y = r.y; else break;
  return y;
};

/* ---- noise helpers ---- */
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
C.hash = h2;
C.noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v;
};
C.rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const curve = pts => x => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a || 1);
  }
  return pts[pts.length - 1][1];
};

/* ---- how high the building still stands today, by bay and depth ----
   The outer wall survives on the north for 33 of 80 arches. West end: Valadier's
   stepped buttress. East end: Stern's brick wedge (modelled separately). */
C.outerToday = curve([[5.4, 0], [5.5, 34], [6.4, 36], [7.3, 48.9], [8, 60], [32.6, 60], [33.4, 46], [34.45, 35], [34.6, 34.4], [35.3, 23.2], [36.5, 22.9], [36.52, 11], [37.45, 11], [37.5, 0]]);
const ringB = curve([[0, 27], [4, 30], [7, 37], [20, 38], [32, 37], [36, 30], [36.6, 22.9], [38.4, 22.9], [38.7, 27], [40.4, 32.5], [48, 33.4], [54, 32], [56, 27], [60, 23], [66, 23.4], [70, 25.5], [73, 23], [77, 24], [80, 27]]);
const ringC = curve([[0, 21], [6, 25], [12, 29], [28, 29], [36, 25], [44, 23.5], [54, 22], [62, 17], [70, 18], [80, 21]]);
C.ruin = (b, d) => {
  b = ((b % 80) + 80) % 80;
  const n = C.noise(b * 1.1, d * .23), f = C.noise(b * 3.7 + 9, d * .6);
  if (d < 2.6) return C.outerToday(b);
  if (d < 7.4) return b > 6.6 && b < 34.6 ? 35.4 : b > 34.5 && b < 36.4 ? 11.5 : 0;
  if (d < 9.8) return ringB(b) + (n - .5) * 3.2 + (f - .5) * 1.6;
  if (d < 13.2) return ringB(b) * .8 + (n - .5) * 7;
  const c = ringC(b) + (n - .5) * 6;
  if (d < 15.4) return c;
  const t = Math.min(1, (d - 15.4) / 30);
  const wedge = C.noise(Math.floor(b + .5) * 5.3 + 2, 4) - .5;               // neighbouring wedges broke off at different heights
  return Math.max(c * (1 - t) ** 1.2 + 4.6 * t, 2.6) + wedge * 6 * (1 - t * .7) + (n - .5) * 5.5 * (1 - t * .5) + (f - .5) * 2.6;
};

/* offset curve of the ellipse at depth d: half-width in z at a given x */
C.offset = d => {
  const p = []; for (let i = 0; i < 1600; i++) p.push(C.bend(i / 20, 0, -d));
  const up = p.filter(q => q[2] <= 0).sort((a, b) => a[0] - b[0]);
  const X = up[up.length - 1][0];
  return { X, z: x => {
    if (Math.abs(x) >= X) return 0;
    let lo = 0, hi = up.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (up[m][0] <= x) lo = m; else hi = m; }
    const a = up[lo], b = up[hi], t = (x - a[0]) / (b[0] - a[0] || 1);
    return -(a[2] + (b[2] - a[2]) * t);
  } };
};
}
