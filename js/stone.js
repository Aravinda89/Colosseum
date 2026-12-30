/* The one material the building is made of. The vertex shader decides, stone by stone,
   whether it stands at time uT (0 = today, 1 = complete); the fragment shader paints
   weathered or fresh surfaces. */
{
const C = window.C;

/* ---- tileable noise: r = broad, g = medium, b = fine, a = pits ---- */
function noiseTexture() {
  const n = 512, out = new Uint8Array(n * n * 4);
  const layer = (base, oct, sd) => {
    const f = new Float32Array(n * n); let amp = 1;
    for (let o = 0; o < oct; o++, base *= 2, amp *= .55) {
      const g = new Float32Array(base * base); for (let i = 0; i < g.length; i++) g[i] = C.hash(i * .731 + sd, o * 5.17 + sd * 2.3);
      for (let y = 0; y < n; y++) {
        const v = y / n * base, j = v | 0, t = v - j, ty = t * t * (3 - 2 * t), a = j % base * base, b = (j + 1) % base * base;
        for (let x = 0; x < n; x++) {
          const u = x / n * base, i = u | 0, s = u - i, tx = s * s * (3 - 2 * s), p = i % base, q = (i + 1) % base;
          f[y * n + x] += amp * ((g[a + p] * (1 - tx) + g[a + q] * tx) * (1 - ty) + (g[b + p] * (1 - tx) + g[b + q] * tx) * ty);
        }
      }
    }
    let lo = 1e9, hi = -1e9; for (const q of f) { if (q < lo) lo = q; if (q > hi) hi = q; }
    return f.map(q => (q - lo) / (hi - lo));
  };
  const L = [layer(4, 5, 1), layer(16, 4, 2), layer(64, 2, 3), layer(40, 2, 4)];
  for (let i = 0; i < n * n; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = L[k][i] * 255; out[i * 4 + 3] = Math.max(0, L[3][i] - .62) / .38 * 255; }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/* ---- ruin height map, bay by depth ---- */
function ruinTexture() {
  const w = 1280, h = 112, a = new Uint16Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = THREE.DataUtils.toHalfFloat(C.ruin((i + .5) / w * 80, (j + .5) / h * 56));
  const t = new THREE.DataTexture(a, w, h, THREE.RedFormat, THREE.HalfFloatType);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/* id: [fresh colour, colour today, roughness, metalness] */
const MATS = [
  ['#decdac', '#cab291', .82, 0],   // 0 travertine
  ['#a97861', '#a8836c', .95, 0],   // 1 brick
  ['#b59c7a', '#a38d71', .97, 0],   // 2 tuff and concrete
  ['#ebe3d3', '#cbbda4', .5, 0],    // 3 marble
  ['#efe3cd', '#c4a988', .88, 0],   // 4 stuccoed inner walls
  ['#e8a93a', '#7d6a45', .3, 1],    // 5 gilded bronze
  ['#8f6138', '#8b7355', .85, 0],   // 6 timber
  ['#dfc08a', '#9b8262', .95, 0],   // 7 arena floor
  ['#8fa08c', '#8f8a7a', .4, 0],    // 8 coloured marble columns
  ['#b9552f', '#a5623f', .9, 0],    // 9 roof tile
  ['#d9cbb0', '#b7a78b', .85, 0],   // 10 paving
  ['#1c1512', '#1c1512', 1, 0],     // 11 darkness
  ['#e9e0cf', '#e4dac6', .8, 0],    // 12 travertine laid in 2026
  ['#e6d9c0', '#9c8262', .95, 0],   // 13 vaults
  ['#dcb98a', '#dcb98a', .95, 0],   // 14 distant houses
  ['#ffffff', '#ffffff', .8, 0],    // 15 own colour
  ['#5c6b34', '#5c6b34', .95, 0],   // 16 foliage
  ['#7a1f3d', '#7a1f3d', .8, 0],    // 17 imperial cloth
  ['#6d5240', '#6d5240', .95, 0],   // 18 tree trunk
  ['#a8783c', '#a8783c', .42, 1]    // 19 plain bronze
];

const VERT = /* glsl */`
uniform float uT, uTime, uCut, uW, uPeople; uniform sampler2D uH;
attribute vec3 aC; attribute vec4 aE; attribute vec4 aM; attribute float aA;
#ifdef BENT
attribute vec4 iL; attribute vec4 iR; attribute vec2 iB;
#endif
varying vec3 vL; varying vec3 vF; varying vec4 vE; varying vec4 vM; varying float vA; varying float vWasBrick; varying float vIn;
float sat(float x){ return clamp(x, 0., 1.); }
vec3 spin(vec3 v, vec3 a, float t){ return v*cos(t) + cross(a, v)*sin(t) + a*dot(a, v)*(1. - cos(t)); }
void placeStone(out vec3 P, out vec3 Nw){
  float bay, sd = 0.;
#ifdef BENT
  bay = mod(iB.x + aC.x/uW + 80., 80.); sd = iB.y;
#else
  bay = mod(atan(-aC.z/78., aC.x/94.5)/6.2831853*80. + 80., 80.);
#endif
  float r = fract(aM.y + sd*(3.7 + aM.y*5.3)), kind = aM.w, mat = aM.x, ord = aM.z, surv = 0., broken = 0.;
  float south = sat(1. - abs(mod(bay - 20., 80.) - 40.)/24.);
#ifdef BENT
  ord += south*.055;
  float D = -aC.z;
  if (kind < .5) {
    float H = texture2D(uH, vec2(bay/80., clamp(D, 0., 55.)/56.)).r, y0 = aC.y + (r - .5)*1.7 + step(.1, kind)*3.4;
    surv = step(y0, H)*step(.5, H);                                        // sloping vaults (kind .25) fell first
    broken = surv*(1. - smoothstep(.3, 2.3, H - y0));                      // stones along the broken edge are worn down
  } else if (kind > 3.5 && kind < 4.5) surv = step(1.5, bay)*step(bay, 4.5)*step(aC.y, 12.4)*step(5.2, aC.y);
#endif
  ord += r*.018; if (kind > 4.5) ord = min(ord, .955);
  if (kind > 2.5 && kind < 3.5) surv = 1.;
  float p = sat((uT - ord)/.04), k = surv > .5 ? 1. : p, clean = 1.;
  if (kind > 1.5 && kind < 2.5) { k = 1. - p; clean = 0.; }
  if (surv > .5) clean = smoothstep(0., .07, uT - (.07 + max(aC.y, 0.)/48.*.42 + r*.03));
  if (kind > 4.5) k *= uPeople;
  // section cut: lift a wedge of bays away
  float inside = step(43.5, bay)*step(bay, 57.5);
#ifndef BENT
  { float rr = length(aC.xz/vec2(94.5, 78.)); inside *= step(rr, 1.02)*step(.34, rr)*step(.1, aC.y); }   // leave the arena floor and cellars alone
#endif
  float w = sat(uCut*2.2 - (1. - aC.y/50.)*.8 - r*.2);
  k = min(k, 1. - inside*w);

  float e = 1. - k; e *= e;
  vec3 q = position - aC, c = aC, n = normal;
  if (k < .999) {
    if (kind > 4.5) { q = position - aC; q *= k; }
    else {
      vec3 ax = normalize(vec3(r - .5, .6, fract(r*7.) - .5));
      q = spin(q, ax, e*2.4)*smoothstep(0., .35, k); n = spin(n, ax, e*2.4);
      c.y += e*(13. + 16.*r);
#ifdef BENT
      c.x += (fract(r*13.) - .5)*7.*e;
      if (aC.z > -11.) c.z += e*(5. + 9.*r);
#endif
    }
  }
  if (kind > 4.5) c.y += max(0., sin(uTime*(3. + r*3.) + r*50. + bay*.6))*.16*step(.55, fract(r*17.));
  // old stones sit a little loose
  if (surv > .5 && kind < .5) {
    q *= 1. - .014*(1. - clean); broken *= 1. - clean;
    vec3 hv = fract(sin(vec3(dot(position, vec3(12.99, 78.23, 37.72)), dot(position, vec3(39.35, 11.14, 83.16)), dot(position, vec3(73.16, 52.24, 9.15))) + sd*19.)*43758.5453);
    if (q.y > 0.) q.y *= 1. - broken*hv.y*1.55;
    q.xz *= 1. - broken*hv.xz*vec2(.34, .3)*step(0., q.y);
    n = normalize(n + broken*(hv - .5)*.9);
  }
  vec3 l = c + q;
  if (k < .002) { P = vec3(0., -900., 0.); Nw = vec3(0., 1., 0.); vM = vec4(0.); vL = vF = vec3(0.); vE = vec4(0.); vA = 0.; vWasBrick = 0.; vIn = 0.; return; }
  float amb = aA;
#ifdef BENT
  float u = l.x/uW + .5;
  vec2 L = iL.xy + iL.zw*l.z, R = iR.xy + iR.zw*l.z, W2 = mix(L, R, u);
  vec2 T = normalize(iR.xy - iL.xy), O = normalize(iL.zw + iR.zw);
  P = vec3(W2.x, l.y, W2.y);
  Nw = normalize(vec3(T.x*n.x + O.x*n.z, n.y, T.y*n.x + O.y*n.z));
  vL = vec3(position.x + iB.x*uW, position.y, position.z);
  if (D > 2.2 && D < 13.4 && aC.y < 34.) {           // corridors lose the sky once roofed
    float roofed = max(step(aC.y, texture2D(uH, vec2(bay/80., .02)).r), smoothstep(.1, .3, uT - south*.05));
    amb *= mix(1., .56, roofed);
  }
  if (kind < .5 && D > 15.3) amb *= mix(1., .25, smoothstep(.42, .56, uT));
  vIn = step(2.2, D);
  vWasBrick = D < 2.6 && bay > 34.35 && bay < 37.6 ? 1. - clean : 0.;
#else
  P = l; Nw = normalize(n); vL = position; vWasBrick = 0.; vIn = step(length(aC.xz/vec2(94.5, 78.)), .97);
#endif
  vF = normal; vE = aE; vM = vec4(mat, r, clean, kind); vA = amb;
}
`;

const FRAG = /* glsl */`
uniform vec3 uNew[20]; uniform vec3 uOld[20]; uniform vec2 uRM[20];
uniform sampler2D uN; uniform float uT, uShade;
varying vec3 vL; varying vec3 vF; varying vec4 vE; varying vec4 vM; varying float vA; varying float vWasBrick; varying float vIn;
float gH, gRough, gMetal;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
vec3 paint(){
  int id = int(vM.x + .5); float r = vM.y, clean = vM.z; vec3 an = abs(vF);
  vec2 f = an.z > max(an.x, an.y) ? vL.xy : an.x > an.y ? vL.zy : vL.xz;
  vec4 a = texture2D(uN, f/8.3), b = texture2D(uN, f/2.1 + .37), g = texture2D(uN, f/37.), s = texture2D(uN, f*vec2(.09, .62));
  float px = max(length(fwidth(f)), .0005), old = 1. - clean;
  gRough = uRM[id].x; gMetal = uRM[id].y; gH = b.g*.5 + b.b*.25;
  if (id == 15) { gH = 0.; return vE.rgb; }
  if (id == 5 || id == 19) gH = 0.; else if (id == 3 || id == 8) gH *= mix(.12, 1., old); else if (id == 4 || id == 13) gH *= mix(.3, 1., old);
  vec3 cn = uNew[id], co = uOld[id];
  if (id == 12) return cn*(.9 + .16*a.r)*(.94 + .1*fract(r*9.7));
  float tint = .9 + .2*fract(r*9.7);
  // fresh stone
  cn *= tint*(.93 + .14*a.r)*(.96 + .08*s.g);
  // weathered stone
  float brickish = id == 1 ? 1. : vWasBrick;
  if (vWasBrick > .5) co = uOld[1]*1.06;
  vec3 warm = co*(.62 + .66*mix(a.r, g.r, .5))*mix(.84 + .32*fract(r*9.7), .94 + .12*fract(r*9.7), brickish);
  warm = mix(warm, warm*vec3(1.12, .98, .8), smoothstep(.45, .8, g.g));
  warm *= .8 + .36*s.g;                                                  // travertine bedding
  float soot = smoothstep(.5, .92, texture2D(uN, f*vec2(.21, .022) + .13).r*.75 + a.g*.4);
  warm = mix(warm, warm*vec3(.44, .41, .4), soot*(id == 0 || id == 4 ? .62 : .35));
  warm *= 1. - .5*b.a*(1. - smoothstep(.02, .2, px));                    // pits
  // holes left where iron clamps were robbed out
  if (id == 0 || id == 4) {
    vec2 cell = vec2(1.13, .87), ip = floor(f/cell), fp = (fract(f/cell) - .5)*cell; float hh = h21(ip + 3.7);
    vec2 o = (vec2(h21(ip + 1.3), h21(ip + 8.1)) - .5)*.55; float rad = .04 + .08*h21(ip + 5.5)*h21(ip + 9.2);
    float worn = texture2D(uN, f/.9).g*.09 + texture2D(uN, f/.31).b*.035, soft = max(px, .012);
    float hole = step(.45, hh)*(1. - smoothstep(rad - soft, rad + soft, length((fp - o)*vec2(1., .72)) + worn - .055));
    warm *= 1. - .66*hole*old*(1. - vWasBrick)*step(an.y, .5); gH -= hole*old*.8;
  }
  if (brickish > .5) {                                                   // brick courses
    float fy = 1. - smoothstep(.02, .09, px), ln = smoothstep(.0, .02, abs(fract(f.y/.13) - .5)*.13 - .045);
    warm *= 1. - .24*ln*fy; cn *= 1. - .16*ln*fy;
    warm = mix(warm, uOld[2]*(.7 + .5*a.r), smoothstep(.52, .74, a.g)*.6);
  }
  if (id == 4 && an.y < .5) {                                            // painted dado in the corridors
    float y = vL.y, lv = y < 11.1 ? .6 : y < 22.95 ? 11.1 : y < 34.5 ? 22.95 : 34.55, h = y - lv;
    float red = 1. - smoothstep(2.3 - px, 2.3 + px, h), line = 1. - smoothstep(.05, .05 + px, abs(h - 2.42));
    float inl = step(vL.z, -7.); cn = mix(cn, vec3(.36, .055, .035)*(.8 + .4*a.r), red*inl); cn = mix(cn, vec3(.12, .03, .03), line*inl);
  }
  if (id == 7) {                                                         // boards, then sand
    float ln = 1. - smoothstep(.0, .03 + px, abs(fract(f.x/.4) - .5)*.4 - .17);
    vec3 wood = uOld[7]*(.75 + .5*texture2D(uN, f*vec2(1.1, .06)).g);
    float sandy = smoothstep(.77, .84, uT)*step(.5, vF.y); vec3 sand = uNew[7]*(.86 + .22*a.r)*(.94 + .12*b.g);
    gH = mix(b.g*.3, b.g*.9 + a.g, sandy); return mix(wood*(.7 + .3*ln), sand, sandy);
  }
  if (id == 8) { cn *= .75 + .6*texture2D(uN, vec2(f.x*.4 + a.r*.6, f.y*.13)).r; if (fract(r*3.) > .5) cn = cn.brr*vec3(1.05, 1., 1.02); }
  if (id == 9) { float ln = abs(fract(f.x/.36) - .5)*2.; cn *= mix(.86, .6 + .5*ln, 1. - smoothstep(.05, .3, px)); }
  if (id == 14) {                                                        // distant houses with windows
    vec3 w = mix(vec3(.80, .60, .39), vec3(.86, .74, .56), fract(r*5.)); w = mix(w, vec3(.74, .45, .32), step(.72, fract(r*11.)));
    vec2 q = vE.xy/vec2(3.4, 3.6), c = abs(fract(q) - .5);
    float win = step(c.x, .17)*step(c.y, .25)*step(.5, 1. - an.y)*step(8., vE.w)*step(vE.y, vE.w - .8);
    return w*(.8 + .3*a.r)*(1. - .62*win);
  }
  if (id == 16) { gH = b.g*2.; return uNew[16]*(.55 + .9*b.r)*(.7 + .6*fract(r*9.7)); }
  // joints between blocks
  if (vE.z > .01) {
    vec2 m = min(vE.xy, vE.zw - vE.xy); float d = min(m.x, m.y);
    float wd = mix(.01, .004 + .034*b.g*b.g, old), j = 1. - smoothstep(wd, wd + max(px, .012), d);
    j *= min(1., .05/px + .25);
    j *= mix(1., .3, brickish)*(id == 4 || id == 13 ? mix(.12, 1., old) : 1.);
    cn *= 1. - .34*j; warm *= 1. - .5*j; gH -= j*.55;
  }
  gRough = mix(gRough, .96, old); gMetal = mix(gMetal, gMetal*.4, old);
  return mix(warm, cn, clean);
}
`;

const T0 = { value: 0 };
C.u = {
  uT: T0, uTime: { value: 0 }, uCut: { value: 0 }, uW: { value: C.W }, uPeople: { value: 1 }, uShade: { value: 1 },
  uNew: { value: [] }, uOld: { value: [] }, uRM: { value: [] }, uN: { value: null }, uH: { value: null }
};

C.makeStone = () => {
  C.u.uN.value = noiseTexture(); C.u.uH.value = ruinTexture();
  for (const [n, o, r, m] of MATS) { C.u.uNew.value.push(new THREE.Color(n)); C.u.uOld.value.push(new THREE.Color(o)); C.u.uRM.value.push(new THREE.Vector2(r, m)); }
  const std = bent => {
    const m = new THREE.MeshStandardMaterial({ envMapIntensity: 1 });
    m.defines = { ...m.defines, ...(bent ? { BENT: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, C.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
        .replace('#include <beginnormal_vertex>', 'vec3 sP, objectNormal; placeStone(sP, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = sP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
        .replace('#include <color_fragment>', 'diffuseColor.rgb = paint();')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
        .replace('#include <normal_fragment_maps>', `
          { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = dFdx(gH), hy = dFdy(gH);
            vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
            float amt = .05*(1. - smoothstep(.05, .5, length(dx)));
            normal = normalize(abs(det)*normal - amt*sign(det)*(hx*r1 + hy*r2)); }`)
        .replace('#include <aomap_fragment>', '{ vec3 bounce = mix(vec3(1.), vec3(1.18, 1.03, .86)*(1. + .5*uShade), vIn); reflectedLight.indirectDiffuse *= vA*bounce; reflectedLight.indirectSpecular *= vA*vA; }');   // sand, stone and linen warm the shade inside
    };
    m.customProgramCacheKey = () => 'stone' + bent;
    return m;
  };
  const dep = bent => {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.defines = { ...m.defines, ...(bent ? { BENT: 1 } : {}) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, C.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
        .replace('#include <begin_vertex>', 'vec3 sP, sN; placeStone(sP, sN); vec3 transformed = sP;');
    };
    m.customProgramCacheKey = () => 'stoneDepth' + bent;
    return m;
  };
  return C.stone = { bent: std(true), flat: std(false), bentDepth: dep(true), flatDepth: dep(false) };
};
}
