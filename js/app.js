/* Renderer, camera, timeline and controls. */
{
const C = window.C, $ = id => document.getElementById(id), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const stage = $('stage'), canvas = $('view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 560;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = t => t * t * (3 - 2 * t);

/* ================= chapters ================= */
const CH = [
  { t: 0, name: 'Today', text: 'Thirty-three of the 80 arches still have their outer wall, all on the north side. Brick buttresses from the 1800s prop up its two broken ends. On the south you are looking at what used to be an inside wall.' },
  { t: .35, name: 'Travertine frame', text: 'Work began in the early 70s under Vespasian. Three storeys of arches rise again, Doric, then Ionic, then Corinthian. The building took more than 100,000 cubic metres of travertine and about 300 tons of iron clamps.' },
  { t: .47, name: 'Vaults', text: 'Concrete, brick and tuff fill the stone frame. Eighty entrances lead into ring corridors and stairs, and 76 of them carried a number so people could find their section.' },
  { t: .61, name: 'Seats', text: 'Marble rows climb at about 37 degrees and sort Rome by rank: senators beside the arena, then knights, then citizens. Estimates of the capacity run from 50,000 to 80,000.' },
  { t: .77, name: 'Attic and gallery', text: 'Domitian completes the solid top storey, which brings the wall to 48.5 metres. Behind it a columned gallery shelters wooden benches, the highest and furthest seats.' },
  { t: .84, name: 'Arena', text: 'A timber floor covered with sand closes over the service cellars, where Domitian later added two levels of cells and lifts that raised animals and scenery through trapdoors.' },
  { t: 1, name: 'Day of the games', text: 'Statues fill the arches, gilded shields catch the sun and 240 masts hold up the awning. Titus opened the building in AD 80. With his brother’s additions it stood complete about ten years later.' }
];
const LABELS = [
  ['Surviving outer wall', C.bend(27, 50, 0), 0, .1], ['Valadier’s buttress, 1820s', C.bend(35.5, 26, 1), 0, .06], ['Stern’s buttress, 1807', C.bend(4.4, 24, 1), 0, .06],
  ['Inner ring, now the outside', C.bend(47, 34.5, -7.4), 0, .1], ['Blocks mark the lost piers', C.bend(45, 1.5, -1), 0, .06], ['Service cellars', [-6, 0, 0], 0, .7], ['Modern stage floor', [32, .5, 0], 0, .1], ['Arch of Constantine, AD 315', [-106, 22, 90], 0, .04],
  ['Doric', C.bend(37, 6, 1), .2, 1.1], ['Ionic', C.bend(37, 17, 1), .28, 1.1], ['Corinthian', C.bend(37, 28.5, 1), .33, 1.1], ['Attic with gilded shields', C.bend(37, 43, 1), .9, 1.1],
  ['Senators', C.bend(63, 5.2, -50), .55, 1.1], ['Knights', C.bend(63, 10.5, -40), .56, 1.1], ['Citizens', C.bend(63, 21, -27), .57, 1.1], ['Top gallery', C.bend(63, 40, -13.5), .74, 1.1],
  ['Emperor’s box', C.bend(20, 13.5, -50), .83, 1.1], ['Awning', C.bend(44, 53, -8), .97, 1.1], ['Meta Sudans fountain', [-102, 18, 48], .84, 1.1], ['Colossus of the Sun', [-205, 41, -48], .84, 1.1],
  ['Ring corridors', C.bend(57.5, 19, -5), .36, 1.1, 1], ['Walls and vaults carry the seats', C.bend(57.5, 9, -27), .5, 1.1, 1]
].map(([text, p, a, b, cut]) => { const el = document.createElement('span'); el.textContent = text; $('labels').append(el); return { el, p: V3(...p), a, b, cut, on: false }; });

/* ================= renderer ================= */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('wait').textContent = 'This page needs WebGL, which this browser has turned off.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 9000);
scene.fog = new THREE.Fog('#c5d6e4', 260, 2600);

C.makeStone(); C.build(scene); C.surroundings(scene); C.ground(scene); const sky = C.sky(scene), awning = C.velarium(scene);

const sun = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.HemisphereLight(0xffffff, 0x8a7050, .5);
sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .12;
Object.assign(sun.shadow.camera, { left: -128, right: 128, top: 112, bottom: -112, near: 10, far: 700 });
scene.add(sun, sun.target, fill);
const pmrem = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(); { const m = sky.clone(); m.material = sky.material; envScene.add(m); }
let env, envDue = 0;
function setHour(h) {
  const L = C.lightAt(h); C.hour = h;
  sun.position.copy(L.s).multiplyScalar(330); sun.color.copy(L.sun); sun.intensity = L.power; scene.fog.color.copy(L.fog);
  const S = C.skyU; S.uSun.value.copy(L.s); S.uZen.value.copy(L.zen); S.uHor.value.copy(L.hor); S.uGlow.value.copy(L.glow);
  C.velU.uSunV.value.copy(L.s); C.velU.uSunC.value.copy(L.sun).multiplyScalar(L.power);
  fill.color.copy(L.zen).lerp(L.hor, .8); envDue = 1; shadowDue = true; dirty = 2;
}
function refreshEnv() {                                                  // light from the sky, with haze and sunlit ground mixed in so shade is not blue
  const S = C.skyU, keep = [S.uZen.value.clone(), S.uHor.value.clone(), S.uGr.value.clone()];
  S.uDisc.value = 0; S.uZen.value.lerp(new THREE.Color('#b8b2a6'), .5).multiplyScalar(.8); S.uHor.value.lerp(new THREE.Color('#ecd9b8'), .5).multiplyScalar(.8); S.uGr.value.set('#d9b98a');
  const n = pmrem.fromScene(envScene, .02, .1, 100);
  S.uDisc.value = 1; S.uZen.value.copy(keep[0]); S.uHor.value.copy(keep[1]); S.uGr.value.copy(keep[2]);
  scene.environment = n.texture; env?.dispose(); env = n; envDue = 0;
}

/* ---- targets: scene with depth, then ambient occlusion, then grading ---- */
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
const ao = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); tri.frustumCulled = false;
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadV = 'varying vec2 u; void main(){ u = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
const DEPTH = 'uniform sampler2D tD; uniform mat4 iP; uniform vec2 px; float dz(vec2 p){ return texture2D(tD, p).x; } vec3 pos(vec2 p){ vec4 q = iP*vec4(vec3(p, dz(p))*2. - 1., 1.); return q.xyz/q.w; }';
const aoMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tD: { value: rt.depthTexture }, iP: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, foc: { value: 1 } }, vertexShader: quadV, fragmentShader: `varying vec2 u; uniform float foc; ${DEPTH}
  void main(){
    float z = dz(u); if (z > .99999) { gl_FragColor = vec4(1.); return; }
    vec3 P = pos(u), a = pos(u + vec2(px.x, 0.)) - P, a2 = P - pos(u - vec2(px.x, 0.)), b = pos(u + vec2(0., px.y)) - P, b2 = P - pos(u - vec2(0., px.y));
    vec3 N = normalize(cross(abs(a.z) < abs(a2.z) ? a : a2, abs(b.z) < abs(b2.z) ? b : b2));
    float R = 2.6, rs = clamp(foc*R/-P.z, 3.*px.y, .16), ph = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))*6.2832, s = 0.;
    for (int i = 0; i < 14; i++) { float t = (float(i) + .5)/14., an = ph + float(i)*2.39996; vec3 v = pos(u + vec2(cos(an)*px.x/px.y, sin(an))*rs*t) - P; float q = dot(v, v); s += max(0., dot(v, N) - .02 + P.z*.0009)/(q + .12)*step(q, R*R*2.)*sqrt(q); }
    gl_FragColor = vec4(vec3(clamp(1. - s*2.1/14., 0., 1.)), 1.);
  }` });
const outMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: { value: rt.texture }, tA: { value: ao.texture }, tD: { value: rt.depthTexture }, iP: aoMat.uniforms.iP, px: { value: new THREE.Vector2() }, split: { value: -1 }, useAO: { value: 1 }, expo: { value: .82 } }, vertexShader: quadV, fragmentShader: `varying vec2 u; uniform sampler2D tC, tA; uniform float split, useAO, expo; ${DEPTH}
  vec3 aces(vec3 v){ v = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a = v*(v + .0245786) - .000090537, b = v*(.983729*v + .4329510) + .238081; v = a/b; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v, 0., 1.); }
  float lin(vec2 p){ return -pos(p).z; }
  void main(){
    vec3 c = texture2D(tC, u).rgb;
    if (useAO > .5) { float z = lin(u), s = 0., w = 0.; for (int y = -2; y <= 1; y++) for (int x = -2; x <= 1; x++) { vec2 q = u + (vec2(x, y) + .5)*px*2.; float k = exp(-abs(lin(q) - z)/(z*.012 + .05)) + 1e-4; s += texture2D(tA, q).r*k; w += k; } float o = s/w; c *= mix(vec3(o), vec3(1.), .12 + .10*vec3(1., .6, .35)*o); }
    vec3 g = vec3(0.); for (int i = 0; i < 8; i++) { float a = float(i)*.7854; g += max(texture2D(tC, u + vec2(cos(a), sin(a))*px*(i % 2 == 0 ? 5. : 11.)).rgb - 1.6, 0.); } c += min(g/8., vec3(2.))*.22;
    c = aces(c*expo*1.5); c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.1); vec2 v = u - .5; c *= 1. - dot(v, v)*.32;
    c = mix(12.92*c, 1.055*pow(max(c, 0.), vec3(1./2.4)) - .055, step(.0031308, c));
    gl_FragColor = vec4(c + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)/255., 1.);
  }` });
const pass = (m, to) => { tri.material = m; renderer.setRenderTarget(to); renderer.render(tri, flat); };

/* ================= camera ================= */
/* orbit about a target; with a tiny radius it becomes standing still and looking around */
const view = { t: V3(0, 14, 0), r: 180, th: 0, ph: 1.4, fov: 42 }, goal = { ...view, t: view.t.clone() };
const VIEWS = {
  outside: { p: [-194, 5.5, 3], t: [-24, 35, -1], fov: 42 }, above: { p: [-128, 122, 138], t: [2, 6, 2], fov: 40 }, gallery: { p: C.bend(31, 38.6, -14), t: C.bend(66, 8, -34), look: 1, fov: 62 },
  box: { p: C.bend(20, 7.4, -52.1), t: [3, 14, 34], look: 1, fov: 66 }, arena: { p: [-30, 1.9, 5], t: [16, 15, -11], look: 1, fov: 66 }, corridor: { p: C.bend(30, 2.2, -4.7), t: C.bend(27.2, 4.2, -5.5), look: 1, fov: 68 },
  section: { p: [-116, 42, 118], t: [-20, 17, 16], fov: 42 }
};
const toOrbit = v => { const p = V3(...v.p), t = V3(...v.t), d = p.clone().sub(t); if (v.look) { d.setLength(.05); t.copy(p).sub(d); } const r = d.length(); return { t, r, th: Math.atan2(d.x, d.z), ph: Math.acos(clamp(d.y / r, -1, 1)), fov: v.fov }; };
const place = (v, c = cam) => { const s = Math.sin(v.ph); c.position.set(v.t.x + v.r * s * Math.sin(v.th), v.t.y + v.r * Math.cos(v.ph), v.t.z + v.r * s * Math.cos(v.th)); c.lookAt(v.t); };
const assign = v => { for (const o of [view, goal]) { o.t.copy(v.t); o.r = v.r; o.th = v.th; o.ph = v.ph; o.fov = v.fov; } };
let fly = null, viewName = 'outside', tour = false;
const probe = new THREE.PerspectiveCamera(), narrow = () => clamp(1.25 / cam.aspect, 1, 2.1);
function fit(v) {                                                        // step back on narrow screens, staying above the ground
  if (v.look) { const o = toOrbit(v); o.fov = Math.min(88, o.fov * narrow() ** .35); return o; }
  const f = narrow() ** .9, x = v.t[0] + (v.p[0] - v.t[0]) * f, z = v.t[2] + (v.p[2] - v.t[2]) * f, y = v.p[1] < 12 ? C.hill(x, z) + v.p[1] : v.t[1] + (v.p[1] - v.t[1]) * f;
  return toOrbit({ p: [x, y, z], t: [v.t[0], f > 1.05 && v.p[1] < 12 ? 26 : v.t[1], v.t[2]], fov: v.fov });
}
function goTo(name, quick) {
  const v = VIEWS[name], o = fit(v); viewName = name; tour = false; mark('views', name);
  if (quick || calm) { assign(o); fly = null; dirty = 3; return; }
  place(o, probe); const a = cam.position.clone(), b = probe.position.clone(), inA = Math.hypot(a.x / 94.5, a.z / 78) < 1.02 && a.y < 60, inB = !!v.look;
  fly = { a, b, qa: cam.quaternion.clone(), qb: probe.quaternion.clone(), fa: cam.fov, o, s: performance.now(), d: 1500 + Math.min(1600, a.distanceTo(b) * 7), lift: inA !== inB || inA ? Math.max(0, 74 - Math.max(a.y, b.y)) : 14 };
  if (name === 'corridor' || viewWas === 'corridor') fly.cut = true; viewWas = name;
}
let viewWas = 'outside';
/* camera path that goes with the rebuild */
const TOUR = [[0, [-194, 5.5, 3], [-24, 35, -1]], [.12, [-164, 18, 66], [-24, 24, 10]], [.3, [-70, 44, 178], [0, 16, 10]], [.45, [40, 92, 150], [2, 6, 6]], [.6, [84, 88, 92], [-4, 4, -2]], [.74, [116, 74, 6], [-14, 14, -2]], [.84, [18, 84, 122], [-2, 4, -4]], [.93, [-110, 66, 126], [-4, 18, 2]], [1, [-172, 34, 44], [-12, 22, 0]]];
const path = (k, t) => { let i = 0; while (i < TOUR.length - 2 && TOUR[i + 1][0] < t) i++; const g = j => TOUR[clamp(j, 0, TOUR.length - 1)], a = g(i), b = g(i + 1), u = clamp((t - a[0]) / (b[0] - a[0])), P = [g(i - 1), a, b, g(i + 2)].map(q => q[k]); return [0, 1, 2].map(j => { const [p, q, r, s] = P.map(v => v[j]); return .5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u ** 3); }); };

/* pointer control */
const ptr = new Map(); let pinch = 0, lastTouch = -1e9;
canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch {} ptr.set(e.pointerId, [e.clientX, e.clientY]); grab(); });
const grab = () => { tour = false; lastTouch = performance.now(); if (fly) { fly = null; const d = V3(); cam.getWorldDirection(d); const look = VIEWS[viewName].look, r = look ? .05 : clamp(cam.position.length(), 30, 320), t = cam.position.clone().addScaledVector(d, r), q = d.multiplyScalar(-1); assign({ t, r, th: Math.atan2(q.x, q.z), ph: Math.acos(clamp(q.y, -1, 1)), fov: cam.fov }); } $('hint').hidden = true; };
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; dirty = 3; lastTouch = performance.now();
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; if (goal.r > 1) pan(dx / 2, dy / 2); return; }
  if ((e.buttons & 2 || e.shiftKey) && goal.r > 1) return pan(dx, dy);
  const k = goal.r > 1 ? .0052 : -.0034 * cam.fov / 60; goal.th -= dx * k; goal.ph = clamp(goal.ph - dy * k, .08, goal.r > 1 ? 1.62 : 2.9);
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
const zoom = f => { dirty = 3; if (goal.r > 1) goal.r = clamp(goal.r * f, 9, 520); else goal.fov = clamp(goal.fov * f, 24, 88); };
const pan = (dx, dy) => { const s = goal.r / stage.clientHeight * .8, r = V3(Math.cos(view.th), 0, -Math.sin(view.th)), f = V3(Math.sin(view.th), 0, Math.cos(view.th)); goal.t.addScaledVector(r, -dx * s).addScaledVector(f, -dy * s); goal.t.x = clamp(goal.t.x, -130, 130); goal.t.z = clamp(goal.t.z, -120, 120); };
canvas.addEventListener('wheel', e => { e.preventDefault(); grab(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0012)); }, { passive: false });
canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (k) { grab(); goal.th += k[0] * .09; goal.ph = clamp(goal.ph + k[1] * .05, .08, 1.62); } else if (e.key === '+' || e.key === '=') { grab(); zoom(.9); } else if (e.key === '-') { grab(); zoom(1.1); } else return; dirty = 3; e.preventDefault(); });

/* ================= state and interface ================= */
let T = 0, playing = false, dirty = 3, shadowDue = true, split = .5, cutNow = 0, chapter = -1, scale = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5), useAO = true;
const opt = { compare: false, cut: false, labels: true, awning: true, crowd: true };
const range = $('time');
function setT(t, from) {
  T = clamp(t); shadowDue = true; dirty = 3; if (from !== 'range') range.value = Math.round(T * 1000); range.style.setProperty('--p', T * 100 + '%');
  let i = 0; while (i < CH.length - 1 && T > CH[i].t + .004) i++;
  if (i !== chapter) { chapter = i; $('name').textContent = CH[i].name; $('text').textContent = CH[i].text; mark('stops', i); }
  range.setAttribute('aria-valuetext', CH[i].name); $('play').textContent = playing ? 'Pause' : T > .995 ? 'Replay' : 'Rebuild it';
}
const mark = (id, v) => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };
let glide = null;
const stop = () => { playing = false; glide = null; $('play').textContent = T > .995 ? 'Replay' : 'Rebuild it'; };
function play() { if (playing) return stop(); if (T > .995) setT(0); if (opt.compare) toggle('compare'); playing = true; tour = !calm; fly = null; tourFrom = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov, s: performance.now() }; $('play').textContent = 'Pause'; $('hint').hidden = true; mark('views', ''); }
let tourFrom = null;
$('play').onclick = play;
range.oninput = () => { stop(); setT(range.value / 1000, 'range'); };
$('stops').innerHTML = CH.map((c, i) => `<button type="button" data-v="${i}">${c.name}</button>`).join('');
$('stops').onclick = e => { const b = e.target.closest('button'); if (!b) return; stop(); if (opt.compare) toggle('compare'); const to = CH[b.dataset.v].t; if (calm) setT(to); else glide = { a: T, b: to, s: performance.now(), d: 500 + Math.abs(to - T) * 6500 }; };
$('views').onclick = e => { const b = e.target.closest('button'); if (b) goTo(b.dataset.v); };
function toggle(k) {
  opt[k] = !opt[k]; $('layers').querySelector(`[data-v=${k}]`).setAttribute('aria-pressed', opt[k]); dirty = 3; shadowDue = true;
  if (k === 'cut' && opt.cut && !playing) goTo('section');
  if (k === 'compare') { $('split').hidden = !opt.compare; stage.classList.toggle('two', opt.compare); if (opt.compare) { stop(); setSplit(split); } }
}
$('layers').onclick = e => { const b = e.target.closest('button'); if (b) toggle(b.dataset.v); };
$('hour').oninput = e => setHour(+e.target.value);
const setSplit = x => { split = clamp(x, .04, .96); $('split').style.left = split * 100 + '%'; $('split').setAttribute('aria-valuenow', Math.round(split * 100)); dirty = 3; };
$('split').addEventListener('pointerdown', e => { e.preventDefault(); const h = $('split'); h.focus(); try { h.setPointerCapture(e.pointerId); } catch {} const mv = q => { const r = stage.getBoundingClientRect(); setSplit((q.clientX - r.left) / r.width); }; h.addEventListener('pointermove', mv); const up = () => h.removeEventListener('pointermove', mv); h.addEventListener('pointerup', up, { once: true }); h.addEventListener('pointercancel', up, { once: true }); });
$('split').addEventListener('keydown', e => { if (e.key === 'ArrowLeft') setSplit(split - .03); if (e.key === 'ArrowRight') setSplit(split + .03); });
$('about').onclick = () => { $('notes').showModal(); $('notes-title').focus(); $('notes').scrollTop = 0; }; $('notes').onclick = e => { if (e.target === $('notes')) $('notes').close(); };

/* ================= drawing ================= */
function size() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; const was = cam.aspect;
  renderer.setPixelRatio(scale); renderer.setSize(w, h, false); const W = Math.max(2, Math.floor(w * scale)), H = Math.max(2, Math.floor(h * scale));
  rt.setSize(W, H); ao.setSize(W >> 1, H >> 1); outMat.uniforms.px.value.set(1 / W, 1 / H); aoMat.uniforms.px.value.set(2 / W, 2 / H); cam.aspect = w / h;
  if (Math.abs(was - cam.aspect) > .01 && lastTouch < 0 && !fly && !tour) assign(fit(VIEWS[viewName])); dirty = 3;
}
new ResizeObserver(size).observe(stage);

const setScene = t => { C.u.uT.value = t; const on = opt.awning ? ease(clamp((t - .87) / .11)) : 0; C.velU.uOpen.value = on; awning[0].visible = awning[1].visible = on > .01; C.u.uShade.value = on; C.u.uPeople.value = opt.crowd ? 1 : 0; for (const m of C.crowd) m.visible = opt.crowd && t > .87; fill.intensity = .25 + on * .25; };
function draw(t, x0, x1) {
  setScene(t); if (shadowDue || opt.compare) renderer.shadowMap.needsUpdate = true;
  rt.scissorTest = x0 > 0 || x1 < 1; const W = rt.width; rt.scissor.set(Math.round(x0 * W), 0, Math.round(x1 * W) - Math.round(x0 * W), rt.height);
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
}
function frame() {
  if (envDue) refreshEnv(); renderer.info.reset(); cam.updateMatrixWorld();
  if (opt.compare) { draw(0, 0, split); draw(1, split, 1); } else draw(T, 0, 1); shadowDue = false;
  aoMat.uniforms.iP.value.copy(cam.projectionMatrixInverse); aoMat.uniforms.foc.value = .5 / Math.tan(cam.fov * Math.PI / 360); outMat.uniforms.useAO.value = useAO ? 1 : 0;
  if (useAO) pass(aoMat, ao); pass(outMat, null);
}

/* labels hide when the building is in the way */
const blocked = (p, t) => {
  const a = cam.position, q = V3();
  for (let i = 1; i < 34; i++) {
    q.lerpVectors(p, a, .012 + i / 34 * .95); if (q.y > 55) return false; const r = Math.hypot(q.x / 94.5, q.z / 78); if (r > 1.0 || r < .44) continue;
    const d = (1 - r) * 88, b = Math.atan2(-q.z / 78, q.x / 94.5) / 6.28318 * 80, wall = Math.max(C.ruin(b, Math.max(.1, d)), t > .3 ? (d < 14 ? (t > .72 ? 47 : t > .33 ? 34 : 0) : t > .5 ? C.seatY(d) : 0) : 0);
    if (q.y < wall - 1.2 && d > .6 && q.distanceTo(p) > 3) return true;
  } return false;
};
const sp = V3(); let lastL = 0;
function label(now) {
  const w = stage.clientWidth, h = stage.clientHeight, headW = Math.min(w, 540), check = now - lastL > 160; if (check) lastL = now; const taken = [];
  for (const l of LABELS) {
    sp.copy(l.p).project(cam); const x = (sp.x + 1) / 2 * w, y = (1 - sp.y) / 2 * h, t = opt.compare ? (x < split * w ? 0 : 1) : T;
    if (check) l.free = l.cut ? cutNow > .9 && cam.position.z > 40 && cam.position.x < 60 : !blocked(l.p, t);
    if (!l.w) l.w = l.el.offsetWidth; const half = l.w / 2 + 6;
    let on = opt.labels && !fly && l.free && t >= l.a && t <= l.b && sp.z < 1 && x > half && x < w - half && y > (x - half < headW || x + half > w - 200 ? 142 : 40) && y < h - 12;
    if (on && taken.some(q => Math.abs(q[0] - x) < q[2] + half && Math.abs(q[1] - y) < 34)) on = false;
    if (on) { taken.push([x, y, half]); l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    if (on !== l.on) { l.on = on; l.el.className = on ? 'on' : ''; }
  }
}

let last = performance.now(), slow = 0, count = 0, strikes = 0, level = 0;
function lighter() {                                                     // one step down each time it stays slow
  level++;
  if (level === 1) scale = Math.min(scale, 1); else if (level === 2) for (const m of C.crowd) m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count / 6) * 3);
  else if (level === 3) { sun.shadow.mapSize.setScalar(2048); sun.shadow.map?.dispose(); sun.shadow.map = null; shadowDue = true; } else if (level === 4) useAO = false; else if (level === 5) scale = .7; else return;
  size();
}
if (small) for (const m of C.crowd) m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count / 6) * 3);
function step(now) {
  const dt = clamp((now - last) / 1000, 0, .1); last = now;
  if (playing) { setT(T + dt / 30); if (T >= 1) { stop(); tour = false; } }
  if (glide) { const u = clamp((now - glide.s) / glide.d); setT(glide.a + (glide.b - glide.a) * ease(u)); if (u >= 1) { glide = null; stop(); } }
  const want = opt.cut ? 1 : 0; if (Math.abs(cutNow - want) > .001) { cutNow = calm ? want : cutNow + clamp(want - cutNow, -dt * .8, dt * .8); C.u.uCut.value = cutNow; shadowDue = true; dirty = 3; }
  if (tour) {
    assign(fit({ p: path(1, T), t: path(2, T), fov: 42 })); place(view); cam.fov = 42;
    if (tourFrom) { const u = ease(clamp((now - tourFrom.s) / 2200)); cam.position.lerpVectors(tourFrom.p, cam.position.clone(), u); cam.quaternion.slerpQuaternions(tourFrom.q, cam.quaternion.clone(), u); if (u >= 1) tourFrom = null; } dirty = 3;
  } else if (fly) {
    const u = clamp((now - fly.s) / fly.d), k = ease(u); cam.position.lerpVectors(fly.a, fly.b, k); cam.position.y += Math.sin(Math.PI * k) * fly.lift; cam.quaternion.slerpQuaternions(fly.qa, fly.qb, k); cam.fov = fly.fa + (fly.o.fov - fly.fa) * k; dirty = 3;
    if (u >= 1) { assign(fly.o); fly = null; }
  } else {
    if (!calm && !ptr.size && now - lastTouch > 9000 && view.r > 1 && !document.hidden) { goal.th += dt * .006; dirty = Math.max(dirty, 1); }
    const k = 1 - Math.exp(-dt * 11); view.th += (goal.th - view.th) * k; view.ph += (goal.ph - view.ph) * k; view.r += (goal.r - view.r) * k; view.fov += (goal.fov - view.fov) * k; view.t.lerp(goal.t, k); place(view); cam.fov = view.fov;
    if (view.r > 1) { const low = C.hill(cam.position.x, cam.position.z) + 1.7; if (cam.position.y < low) { cam.position.y = low; cam.lookAt(view.t); } }
  }
  cam.updateProjectionMatrix();
  const lively = !calm && (T > .88 || opt.compare); C.u.uTime.value = calm ? 0 : now / 1000;
  if (dirty > 0 || lively || playing) {
    frame(); label(now); dirty--;
    // drop quality if the machine cannot keep up
    if (!document.hidden && document.hasFocus() && dt < .099 && now > 4000) { slow += dt; if (++count === 50) { strikes = slow / 50 > .034 ? strikes + 1 : 0; slow = count = 0; if (strikes === 2) { strikes = 0; lighter(); } } }
  }
}
C.debug = { step, frame, setT, outMat, sun, fill, goTo, setHour, toggle, cam, scene, renderer, assign, toOrbit, get state() { return { T, scale, useAO, tris: C.tris, calls: renderer.info.render.calls, drawn: renderer.info.render.triangles }; } };

size(); setHour(+$('hour').value); setT(0); goTo('outside', true); step(performance.now());
$('wait').remove(); document.body.classList.add('ready');
renderer.setAnimationLoop(step);
}
