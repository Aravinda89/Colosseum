/* Sky, sun, ground, awning and the surroundings. */
{
const C = window.C, { Geo, W, rnd } = C, hw = W / 2;

/* ================= sun and sky ================= */
const LAT = 41.9 * Math.PI / 180, DEC = 14 * Math.PI / 180, TURN = 22 * Math.PI / 180;    // the long axis runs WNW-ESE
C.sunAt = hour => {
  const H = (hour - 12.6) / 12 * Math.PI, y = Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * Math.cos(DEC) * Math.cos(H);
  const e = -Math.cos(DEC) * Math.sin(H), n = Math.cos(LAT) * Math.sin(DEC) - Math.sin(LAT) * Math.cos(DEC) * Math.cos(H);
  return new THREE.Vector3(e * Math.cos(TURN) - n * Math.sin(TURN), y, -(e * Math.sin(TURN) + n * Math.cos(TURN))).normalize();
};
const skyU = C.skyU = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uN: { value: null }, uTime: C.u.uTime, uDisc: { value: 1 }, uGr: { value: new THREE.Color('#8a7555') } };
const skyMat = () => new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: /* glsl */`
    varying vec3 d; uniform vec3 uSun, uZen, uHor, uGlow, uGr; uniform sampler2D uN; uniform float uTime, uDisc;
    void main(){
      vec3 v = normalize(d); float h = max(v.y, 0.), m = max(dot(v, uSun), 0.);
      vec3 c = mix(uHor, uZen, pow(h, .46));
      c += uGlow*(pow(m, 6.)*.28 + pow(m, 60.)*.5)*(1. - h*.5);
      vec2 q = v.xz/(v.y + .16); float t = uTime*.0012;
      float a = texture2D(uN, q*.045 + t).r, b = texture2D(uN, q*.17 - t).g, s = texture2D(uN, q*vec2(.05, .16) + .4).g;
      float cl = smoothstep(.5, .86, a*.72 + b*.3)*smoothstep(.02, .22, v.y);
      float th = smoothstep(.45, .8, s)*.35*smoothstep(.05, .3, v.y);
      vec3 lit = mix(uHor*1.05, vec3(1.) + uGlow*.35, .55 + .45*pow(m, 3.));
      c = mix(c, lit*(.82 + .3*b), max(cl*.85, th));
      c += uDisc*uGlow*smoothstep(.99965, .9998, m)*30.;
      if (v.y < 0.) c = mix(uHor, uGr*(.35 + .65*max(uSun.y, .1)), smoothstep(0., -.12, v.y));
      gl_FragColor = vec4(c, 1.);
    }`
});
C.sky = scene => { skyU.uN.value = C.u.uN.value; const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat()); m.frustumCulled = false; m.renderOrder = -1; scene.add(m); return m; };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
C.lightAt = hour => {
  const s = C.sunAt(hour), e = s.y, day = Math.min(1, Math.max(0, (e - .06) / .42)), warm = Math.min(1, Math.max(0, (e - .04) / .8));
  return { s, zen: mix('#46568c', '#2f6cb4', day), hor: mix('#f0ae78', '#c3d9ec', day), glow: mix('#ff9a4a', '#ffe9c4', day), sun: mix('#ff9648', '#fff3e2', warm ** .7), power: 1.6 + 3.9 * Math.min(1, e / .4), fog: mix('#e3b189', '#c5d6e4', day) };
};

/* ================= ground ================= */
const hill = (x, z) => {                                                // low hills around the valley
  const r = Math.hypot(x / 94.5, z / 78), k = Math.min(1, Math.max(0, (r - 2.1) / 2.6)), g = (a, b, s, h) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (s * s));
  return k * k * (3 - 2 * k) * (g(-430, 230, 190, 30) + g(170, 420, 230, 26) + g(210, -340, 220, 24) + g(-330, -60, 120, 11) + 26 * C.noise(x / 420 + 3, z / 420) * Math.min(1, r / 14));
};
C.hill = hill;
C.ground = scene => {
  const ds = [-53, -44, -34, -24, -15, -7.6, -2.5, 0, 6, 12, 18, 26, 36, 50, 66, 85, 110, 140, 180, 230, 290, 370, 470, 600, 800, 1100, 1600, 2400, 3600], n = 200, p = [], ix = [];
  ds.forEach(d => { for (let i = 0; i <= n; i++) { const q = C.bend(i / n * 80, 0, d); p.push(q[0], hill(q[0], q[2]), q[2]); } });
  for (let j = 0; j < ds.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, b + 1, a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix.reverse()); g.computeVertexNormals();
  if (g.attributes.normal.getY(5) < 0) { g.setIndex([...ix].reverse()); g.computeVertexNormals(); }
  const m = new THREE.MeshStandardMaterial({ roughness: .95 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, C.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vG; uniform sampler2D uN; uniform float uT, uShade; float gB, gIn;
      vec2 h22(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))))*43758.5453); }
      vec3 basalt(vec2 p, float px){                                     // worn polygonal paving stones
        vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 id = i;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = h22(i + g)*.7 + .15; float d = length(g + o - f); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; }
        float e = b - a, j = 1. - smoothstep(.04, .13 + px*2., e), fade = 1. - smoothstep(.1, .8, px); gB = (smoothstep(0., .35, e) - .5)*fade*2.;
        vec3 c = mix(vec3(.15, .135, .12), vec3(.31, .28, .245), h22(id + 4.).x); return mix(c, vec3(.22, .19, .13), j*fade);
      }
      vec3 floorPaint(){
        vec2 p = vG.xz; float r = length(p/vec2(94.5, 78.)), d = (r - 1.)*r/length(p/vec2(8930., 6084.)), ang = atan(-p.y/78., p.x/94.5)/6.2831853*80.;
        float px = length(fwidth(p)); vec4 a = texture2D(uN, p/61.), b = texture2D(uN, p/9.), c = texture2D(uN, p/2.3); float n = a.r, g = texture2D(uN, p/170.).r; gB = 0.;
        vec3 stones = basalt(p/.95 + n*.8, px/.95)*(.85 + .4*b.r);
        // travertine slabs, laid in rings
        vec2 q = vec2(ang*W_, d); q.x += floor(q.y/1.5)*.9; vec2 cell = q/vec2(1.9, 1.5), e = min(fract(cell), 1. - fract(cell))*vec2(1.9, 1.5);
        float jt = (1. - smoothstep(.015, .03 + px, min(e.x, e.y)))*min(1., .06/px + .2);
        vec3 slab = mix(vec3(.60, .52, .41), vec3(.74, .67, .55), h22(floor(cell)).x)*(.8 + .35*b.r)*(1. - .4*jt);
        // today: gravel and packed earth, lawns, basalt road, new pale paving along the south
        vec3 dirt = mix(vec3(.42, .32, .21), vec3(.55, .44, .31), n)*(.75 + .35*c.g + .2*b.r);
        vec3 lawn = mix(vec3(.075, .095, .03), vec3(.20, .195, .075), b.r*.55 + c.g*.35 + n*.2);
        float rough = b.g*.10 + c.g*.07;
        float road = smoothstep(9.5, 8.5, abs((p.y - 14.) - (p.x + 95.)*-.42 + sin(p.x*.02)*4.))*step(p.x, -60.);
        float ringRoad = smoothstep(21., 19., d + n*3.)*step(0., d);
        vec3 today = mix(dirt, lawn, smoothstep(.5, .66, g*.62 + a.g*.22 + rough)*smoothstep(26., 36., d + n*6.));
        today = mix(today, stones*vec3(1.1, 1.06, 1.), max(road, ringRoad));
        float s = step(0., p.y + 14.); vec3 fresh = vec3(.70, .64, .54)*(.88 + .16*b.r)*(1. - .35*jt);
        today = mix(today, fresh, s*step(-7.7, d)*step(d, 2.2));
        today = mix(today, dirt*.72, step(d, -7.7));
        // then: travertine court out to the boundary stones, basalt streets beyond
        vec3 then = mix(stones, slab, smoothstep(18.4, 18.2, d)); then = mix(then, mix(dirt*.92, lawn, smoothstep(.46, .7, n*.7 + rough + .12)*smoothstep(80., 130., d)), smoothstep(62., 84., d + n*22. + rough*30.)*(1. - road)); then = mix(then, dirt*.8, step(d, -13.));
        float k = smoothstep(.02, .2, uT + (n - .5)*.1 - max(d, 0.)*.0012); if (d < 2.2 && d > -7.7) k = smoothstep(.02, .05, uT);
        gB *= mix(max(road, ringRoad), step(18.3, d)*step(d, 66.), k); gIn = step(d, -2.4);
        return mix(today, then, k)*(d < 0. ? .85 : 1.);
      }`.replace('W_', C.W.toFixed(4)))
      .replace('#include <color_fragment>', 'diffuseColor.rgb = floorPaint();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = .93 - .25*max(gB, 0.);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(1.18, 1.03, .86)*.62, gIn);')
      .replace('#include <normal_fragment_maps>', '{ vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition); float hx = dFdx(gB), hy = dFdy(gB); vec3 r1 = cross(Y, normal), r2 = cross(normal, X); float dt = dot(X, r1); normal = normalize(abs(dt)*normal - .035*sign(dt)*(hx*r1 + hy*r2)); }');
  };
  const me = new THREE.Mesh(g, m); me.receiveShadow = true; me.frustumCulled = false; scene.add(me); return me;
};

/* ================= awning ================= */
C.velarium = scene => {
  const nu = 6, nr = 20, p = [], uv = [], ix = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= nu; i++) { p.push((i / nu - .5) * W, 0, 0); uv.push(i / nu, j / nr); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
  const L = [], R = [], B = []; for (const i of C.bays) { const a = C.at(i - .5), b = C.at(i + .5); L.push(a.x, a.z, a.nx, a.nz); R.push(b.x, b.z, b.nx, b.nz); B.push(i, C.hash(i, 9)); }
  g.setAttribute('iL', new THREE.InstancedBufferAttribute(new Float32Array(L), 4)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(R), 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 2)); g.instanceCount = 80;
  const u = C.velU = { uOpen: { value: 0 }, uTime: C.u.uTime, uN: C.u.uN, uSunV: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() } };
  const V = /* glsl */`
    attribute vec4 iL; attribute vec4 iR; attribute vec2 iB; uniform float uOpen, uTime; varying vec2 vC; varying float vB; varying float vCut;
    vec3 sail(vec2 q){
      float open = clamp(uOpen*1.6 - iB.y*.35 - .05, 0., 1.)*.97 + .03, t = q.y*open, d = -.4 + t*37.5;
      float y = 54. - t*9.5 - sin(t*3.1416)*2.2 - sin(q.x*3.1416)*(.35 + .9*t) + sin(uTime*1.3 + q.y*7. + iB.x*.9)*.22*t*sin(q.x*3.1416);
      vec2 w = mix(iL.xy - iL.zw*d, iR.xy - iR.zw*d, q.x); return vec3(w.x, y, w.y);
    }`;
  const patch = (s, depth) => {
    Object.assign(s.uniforms, u); s.uniforms.uCut = C.u.uCut;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uCut;\n' + V)
      .replace('#include <begin_vertex>', 'vec3 transformed = sail(uv); vC = uv; vB = iB.x; vCut = step(43.4, iB.x)*step(iB.x, 57.6)*step(.1, uCut); if (uOpen < .01 || vCut > .5) transformed = vec3(0., -900., 0.);');
    if (!depth) {
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(cross(sail(uv + vec2(0., .02)) - sail(uv - vec2(0., .02)), sail(uv + vec2(.05, 0.)) - sail(uv - vec2(.05, 0.)))); if (objectNormal.y < 0.) objectNormal = -objectNormal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; varying float vB; varying float vCut; uniform sampler2D uN; uniform vec3 uSunV, uSunC;')
        .replace('#include <color_fragment>', `float str = step(.5, fract(vB*.5 + .01)); vec3 linen = mix(vec3(.80, .72, .56), vec3(.46, .055, .05), str);
          float seam = smoothstep(.035, .0, abs(fract(vC.y*7.) - .5)*.14)*.35 + smoothstep(.03, 0., min(vC.x, 1. - vC.x))*.4;
          vec3 cl = linen*(.82 + .3*texture2D(uN, vC*vec2(1.2, 5.) + vB*.17).r)*(1. - seam); diffuseColor.rgb = cl;`)
        .replace('#include <opaque_fragment>', 'outgoingLight += cl*uSunC*max(uSunV.y, 0.)*(gl_FrontFacing ? .05 : .30);\n#include <opaque_fragment>');
    }
  };
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9 }); m.onBeforeCompile = s => patch(s, false);
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = s => patch(s, true);
  const me = new THREE.Mesh(g, m); me.customDepthMaterial = d; me.frustumCulled = false; me.castShadow = me.receiveShadow = true; scene.add(me);

  // ropes: three per bay from the masts to the ring over the arena
  const k = new Geo(), rope = { mat: 6, kind: 1, ord: .87 }, H = t => 54.1 - t * 9.5 - Math.sin(t * Math.PI) * 2.2;
  for (let i = 0; i < 3; i++) { const x = -hw + W * (i + .5) / 3; for (let j = 0; j < 10; j++) k.rod([x, H(j / 10), .4 - j * 3.75], [x, H((j + 1) / 10), .4 - (j + 1) * 3.75], .045, .045, 4, { ...rope, c: [x, 50, -18], r: .3 }); }
  k.rod([-hw, H(1), -37.1], [hw, H(1), -37.1], .16, .16, 6, { ...rope, c: [0, 45, -37], r: .3 });
  const ropes = k.mesh(C.bays, C.stone); ropes.castShadow = false; scene.add(ropes);
  return [me, ropes];
};

/* ================= surroundings ================= */
C.surroundings = scene => {
  const add = (g, sh = true) => { const m = g.mesh(null, C.stone); m.castShadow = sh; scene.add(m); return m; };
  let g = new Geo(); const LOST = 1, MODERN = 2, ALWAYS = 3, away = (x, z, r) => Math.hypot(x / 94.5, z / 78) > r;

  /* trees: umbrella pines and cypresses, kept clear of the western approach */
  const west = (x, z) => x < -90 && z > -88 && z < 125, tree = (x, z, kind, s) => {
    const y = hill(x, z), T = { mat: 18, kind, ord: .02 }, F = { mat: 16, kind, ord: .02 }; g.moveTo(x, y, z, rnd() * 6, s);
    if (rnd() < .62) { const h = 9 + rnd() * 4; g.rod([0, 0, 0], [.5, h, .2], .38, .24, 7, T); for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(); g.rod([.4, h - 1.5, .2], [Math.cos(a) * 2.6, h + 1.4, Math.sin(a) * 2.6], .16, .08, 5, T); } for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 1.2 + 2.9 * Math.sqrt(i / 9) : 0; g.ball(Math.cos(a) * r, h + 2.5 - r * .3 + rnd() * .6, Math.sin(a) * r, 2.0 + rnd() * .5, 1.5 + rnd() * .4, 2.0 + rnd() * .5, { ...F, a: .75 + rnd() * .3 }, 9, 6, .38); } }
    else { const h = 9 + rnd() * 5; g.rod([0, 0, 0], [0, 1.4, 0], .25, .25, 6, T); g.ball(0, h * .52 + .6, 0, 1.25, h * .52, 1.25, F, 10, 12, .28); g.ball(.2, h * .4 + .6, .1, 1.45, h * .36, 1.4, F, 10, 9, .3); }
    g.home();
  };
  for (let i = 0, n = 0; i < 900 && n < 150; i++) { const a = rnd() * 6.283, r = 1.62 + rnd() ** 1.4 * 3.4, x = Math.cos(a) * 94.5 * r, z = Math.sin(a) * 78 * r; if (west(x, z) || Math.hypot(x + 106, z - 90) < 26 || C.noise(x / 60 + 2, z / 60) < .44) continue; tree(x, z, r < 1.9 ? MODERN : ALWAYS, .85 + rnd() * .5); n++; }
  for (const [x, z, s] of [[-112, -98, 1.1], [-122, -106, 1], [-104, -108, 1.2], [-134, -100, .9], [-96, -118, 1.1]]) tree(x, z, MODERN, s);
  add(g);

  /* the city, as plain masses on the hills */
  g = new Geo();
  for (let i = 0, n = 0; i < 4000 && n < 900; i++) {
    const a = rnd() * 6.283, r = 3.0 + rnd() ** 1.25 * 11, x = Math.cos(a) * 94.5 * r, z = Math.sin(a) * 94.5 * r; if (C.noise(x / 120, z / 120 + 9) < .36 || (r < 4.4 && x < 0 && z > -60)) continue;
    const w = 14 + rnd() * 20, d = 10 + rnd() * 10, h = 8 + rnd() * 13, y = hill(x, z); g.moveTo(x, y - 4, z, Math.floor(rnd() * 4) * Math.PI / 2 + C.noise(x / 300, z / 300) * 2); const s = { mat: 14, kind: ALWAYS, r: rnd() };
    g.box(-w / 2, w / 2, 0, h + 4, -d / 2, d / 2, s, 'dt'); g.prism([[-d / 2 - .6, h + 4], [d / 2 + .6, h + 4], [0, h + 4 + d * .22]], -w / 2 - .6, w / 2 + .6, 'x', { mat: 9, kind: ALWAYS }); g.home(); n++;
  }
  add(g, false);

  g = new Geo();
  /* Arch of Constantine: AD 315, so it is here today and gone in the rebuilt scene */
  g.moveTo(-106, 0, 90, -.42);
  { const s = (m = 3, a) => ({ mat: m, kind: MODERN, ord: .03, a }), arc = (cx, r, sp) => { const q = []; for (let i = 0; i <= 10; i++) { const t = Math.PI - i / 10 * Math.PI; q.push([cx + r * Math.cos(t), sp + r * Math.sin(t)]); } return [[cx - r, 0], ...q, [cx + r, 0]]; };
    g.prism([[-12.85, 0], ...arc(-8.1, 1.7, 5.7), ...arc(0, 3.25, 8.2), ...arc(8.1, 1.7, 5.7), [12.85, 0], [12.85, 13.2], [-12.85, 13.2]], -3.3, 3.3, 'z', s());
    g.box(-13.3, 13.3, 13.2, 14.4, -3.9, 3.9, s()); g.box(-12.6, 12.6, 14.4, 20.2, -3.1, 3.1, s()); g.box(-13.1, 13.1, 20.2, 21, -3.6, 3.6, s());
    for (const f of [-1, 1]) { for (const x of [-11.6, -4.6, 4.6, 11.6]) { const z = f * 4.1; g.box(x - .8, x + .8, 0, 3.2, z - .8, z + .8, s()); g.lathe(x, z, [[.5, 3.2], [.46, 3.6], [.44, 7], [.38, 11.2], [.62, 12.2]], 12, s(8)); g.box(x - .75, x + .75, 12.2, 14.5, z - .8, z + .8, s()); g.box(x - .7, x + .7, 14.5, 15.1, z - .7, z + .4, s()); g.lathe(x, f * 3.7, [[.5, 15.1], [.42, 16.6], [.48, 17.6], [.14, 18.1]], 8, s()); g.ball(x, 18.4, f * 3.7, .24, .3, .24, s(), 8, 6); }
      for (const x of [-9.6, -6.6, 6.6, 9.6]) g.ball(x, 10.2, f * 3.3, 1.2, 1.2, .12, s(), 16, 8); g.box(-4.2, 4.2, 15.4, 19.2, f > 0 ? 3.1 : -3.2, f > 0 ? 3.2 : -3.1, s()); for (const x of [-8.1, 8.1]) g.box(x - 3, x + 3, 15, 19.4, f > 0 ? 3.1 : -3.2, f > 0 ? 3.2 : -3.1, s()); }
    g.home(); }

  /* Meta Sudans fountain (foundations only today) and the colossal bronze Sun, once Nero */
  g.moveTo(-102, 0, 48);
  { const s = (m, o = 0) => ({ mat: m, kind: LOST, ord: .78 + o }), P = [[8.2, 0], [8.2, 1.2], [7.6, 1.25], [7.6, .6], [3.6, .6]]; g.lathe(0, 0, P, 36, s(3)); g.lathe(0, 0, [[3.7, .6], [3.6, 4.4], [3.9, 4.6], [3.9, 5], [3.1, 5.1]], 24, s(3, .01)); g.lathe(0, 0, [[3.1, 5.1], [2.4, 8.5], [1.5, 12.5], [.8, 15.2], [.9, 15.6], [.4, 16.2], [0, 17]], 24, s(3, .02)); g.lathe(0, 0, [[8.4, .1], [8.4, .12]], 36, { mat: 0, kind: ALWAYS }); g.home(); }
  g.moveTo(-205, 0, -48, 1.15);
  { const s = (m = 19) => ({ mat: m, kind: LOST, ord: .79, c: [0, 15, 0], r: .5 }), b = s(); g.box(-6, 6, 0, 7, -5, 5, s(0)); g.box(-6.5, 6.5, 7, 7.8, -5.5, 5.5, s(0));
    const y = 7.8; for (const x of [-1.7, 1.7]) g.rod([x, y, x > 0 ? .8 : -.2], [x * .75, y + 14, 0], 1.0, 1.75, 14, b); g.lathe(0, 0, [[2.9, y + 13], [2.6, y + 16], [3.2, y + 20.5], [3.3, y + 23], [1.2, y + 24.6], [1.1, y + 25.6]], 18, b); g.ball(0, y + 27.4, .2, 1.55, 2.0, 1.7, b, 16, 12);
    g.rod([-3, y + 22.8, 0], [-4.4, y + 17, .6], 1.0, .75, 10, b); g.rod([-4.4, y + 17, .6], [-3.9, y + 13.5, 3], .72, .5, 10, b); g.rod([3, y + 22.8, 0], [5.4, y + 19, 1.4], 1.0, .75, 10, b); g.rod([5.4, y + 19, 1.4], [5.9, y + 23.8, 3], .72, .5, 10, b);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .5; g.rod([Math.sin(a) * 1.6, y + 28 + Math.cos(a) * 1.5, 0], [Math.sin(a) * 4.2, y + 28 + Math.cos(a) * 4.2, 0], .2, .03, 6, { ...b, mat: 5 }); } g.home(); }
  add(g);
};
}
