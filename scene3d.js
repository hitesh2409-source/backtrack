/* BackTrack 3D: real WebGL scenes built with three.js (free, loaded from a CDN).
   - Home: a 3D lost-and-found tag with a key, magnifier, phone and ID card orbiting it.
   - Campus map: an interactive 3D campus. Drag to rotate, use + / - to zoom, click a building.
   If WebGL or three.js is not available the page keeps the CSS tag and the flat SVG map. */
(function () {
'use strict';
const API = window.BT3D = { ok: false, initHero() { return false }, initMap() { return false }, updateMap() {}, setView() {} };
const T = window.THREE;
if (!T) return;
let gl = false;
try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch (e) {}
if (!gl) return;
API.ok = true;

const REDUCE = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const col = n => new T.Color(css(n) || '#888888');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
const easeOut = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3) };
const easeBack = t => { t = clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2) };
let curView = 'home';

/* ---------- one shared animation loop; a scene only draws while it is on screen ---------- */
const scenes = [];
let running = false, last = 0;
function loop(now) {
  const t = now / 1000, dt = Math.min(.05, t - last); last = t;
  let any = false;
  scenes.forEach(s => { if (s.active()) { any = true; s.draw(t, dt) } });
  if (any && !REDUCE) requestAnimationFrame(loop); else running = false;
}
function kick() {
  if (document.hidden) return;
  if (REDUCE) { scenes.forEach(s => { if (s.active()) s.draw(0, 0) }); return }
  if (!running) { running = true; last = performance.now() / 1000; requestAnimationFrame(loop) }
}
document.addEventListener('visibilitychange', kick);
API.setView = v => { curView = v; scenes.forEach(s => s.onView && s.onView(v)); kick() };

function mkRenderer(el, shadows) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  r.setClearColor(0x000000, 0);
  r.outputEncoding = T.sRGBEncoding;
  if (shadows) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap }
  const c = r.domElement;
  c.style.cssText = 'display:block;width:100%;height:100%';
  el.appendChild(c);
  return r;
}
function watchSize(el, renderer, camera, after) {
  const fit = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (after) after();
    kick();
  };
  if (window.ResizeObserver) new ResizeObserver(fit).observe(el); else window.addEventListener('resize', fit);
  fit();
}
function rr(x, a, b, w, h, r) {
  x.beginPath(); x.moveTo(a + r, b); x.lineTo(a + w - r, b); x.quadraticCurveTo(a + w, b, a + w, b + r);
  x.lineTo(a + w, b + h - r); x.quadraticCurveTo(a + w, b + h, a + w - r, b + h); x.lineTo(a + r, b + h);
  x.quadraticCurveTo(a, b + h, a, b + h - r); x.lineTo(a, b + r); x.quadraticCurveTo(a, b, a + r, b); x.closePath();
}
const std = (color, o) => new T.MeshStandardMaterial(Object.assign({ color, roughness: .5, metalness: .1 }, o || {}));

/* ======================================================================
   HOME: the tag
   ====================================================================== */
function faceTex(word, color, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 740;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 740);
  x.fillStyle = '#14232F'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 34px system-ui,Arial,sans-serif'; x.fillText('BackTrack', 256, 225);
  x.fillRect(120, 262, 272, 4);
  x.save(); x.translate(256, 430); x.rotate(-.14);
  x.lineWidth = 14; x.strokeStyle = color; x.fillStyle = 'rgba(255,255,255,.45)';
  rr(x, -190, -88, 380, 176, 26); x.fill(); x.stroke();
  x.fillStyle = color; x.font = '800 118px system-ui,Arial,sans-serif'; x.fillText(word, 0, 6);
  x.restore();
  x.fillStyle = '#14232F';
  let px = 140; const seq = [4, 8, 4, 4, 10, 4, 8, 4, 4, 8, 10, 4, 4, 8, 4, 10, 4, 4, 8, 4];
  for (const w of seq) { if (px > 372) break; x.fillRect(px, 585, w, 72); px += w + 7 }
  x.font = '600 30px system-ui,Arial,sans-serif'; x.fillText(sub, 256, 700);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 4;
  return tx;
}
function tagMesh() {
  const w = 1.15, h = 1.65, r = .24, s = new T.Shape();
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r);
  s.lineTo(w, h - .55); s.lineTo(w - .55, h); s.lineTo(-w + .55, h); s.lineTo(-w, h - .55);
  s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const hole = new T.Path(); hole.absarc(0, h - .5, .2, 0, Math.PI * 2, true); s.holes.push(hole);
  const geo = new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 3, curveSegments: 18 });
  geo.translate(0, 0, -.1);
  const g = new T.Group();
  g.add(new T.Mesh(geo, std(0xFFC93C, { roughness: .42, metalness: .05 })));
  const mk = (word, color, sub, z, ry) => {
    const m = new T.Mesh(new T.PlaneGeometry(2.0, 2.89), new T.MeshStandardMaterial({ map: faceTex(word, color, sub), transparent: true, roughness: .6, metalness: 0 }));
    m.position.set(0, -.05, z); m.rotation.y = ry; return m;
  };
  g.add(mk('LOST', '#B3261E', 'Tag no. 0417', .156, 0));
  g.add(mk('FOUND', '#0E6B4B', 'Back with you', -.156, Math.PI));
  const ring = new T.Mesh(new T.TorusGeometry(.36, .035, 12, 40), std(0x8896A3, { metalness: .6, roughness: .3 }));
  ring.position.set(0, h - .5 + .31, 0); ring.rotation.y = Math.PI / 2; g.add(ring);
  return g;
}
function mkKey() {
  const g = new T.Group(), m = std(0xE8B923, { metalness: .5, roughness: .32 });
  const ring = new T.Mesh(new T.TorusGeometry(.22, .06, 12, 28), m); ring.position.x = -.35; g.add(ring);
  const sh = new T.Mesh(new T.CylinderGeometry(.045, .045, .8, 10), m); sh.rotation.z = Math.PI / 2; sh.position.x = .2; g.add(sh);
  [[.5, -.1], [.32, -.09]].forEach(p => { const b = new T.Mesh(new T.BoxGeometry(.1, .16, .06), m); b.position.set(p[0], p[1], 0); g.add(b) });
  g.scale.setScalar(1.15); return g;
}
function mkLens() {
  const g = new T.Group();
  const ring = new T.Mesh(new T.TorusGeometry(.4, .065, 14, 36), std(0x2B6CB0, { metalness: .3, roughness: .35 })); g.add(ring);
  const glass = new T.Mesh(new T.CircleGeometry(.4, 32), new T.MeshStandardMaterial({ color: 0x9BD4FF, transparent: true, opacity: .38, roughness: .1, side: T.DoubleSide })); g.add(glass);
  const hd = new T.Mesh(new T.CylinderGeometry(.055, .07, .62, 12), std(0x14232F, { roughness: .6 })); hd.rotation.z = Math.PI / 4; hd.position.set(.5, -.5, 0); g.add(hd);
  g.scale.setScalar(1.15); return g;
}
function mkPhone() {
  const g = new T.Group();
  g.add(new T.Mesh(new T.BoxGeometry(.56, 1.0, .07), std(0x1F2A44, { roughness: .35, metalness: .3 })));
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, 64, 128); gr.addColorStop(0, '#4F8CFF'); gr.addColorStop(1, '#FF6FA5'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128);
  x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '700 22px system-ui'; x.textAlign = 'center'; x.fillText('9:41', 32, 40);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
  const scr = new T.Mesh(new T.PlaneGeometry(.48, .88), new T.MeshBasicMaterial({ map: tx })); scr.position.z = .037; g.add(scr);
  g.scale.setScalar(1.15); return g;
}
function mkCard() {
  const g = new T.Group();
  g.add(new T.Mesh(new T.BoxGeometry(.98, .64, .04), std(0xF4F7FA, { roughness: .5 })));
  const band = new T.Mesh(new T.BoxGeometry(.98, .13, .045), std(0x16805A)); band.position.y = .255; g.add(band);
  const ph = new T.Mesh(new T.BoxGeometry(.24, .3, .05), std(0x9AA9B5)); ph.position.set(-.3, -.04, 0); g.add(ph);
  [0, 1, 2].forEach(i => { const l = new T.Mesh(new T.BoxGeometry(.4 - i * .08, .045, .05), std(0xC4CFD8)); l.position.set(.18 - i * .04, .02 - i * .11, 0); g.add(l) });
  g.scale.setScalar(1.15); return g;
}
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
}

API.initHero = function () {
  const stage = document.getElementById('stage'), wrap = document.getElementById('hero3d');
  if (!stage || !wrap) return false;
  let renderer; try { renderer = mkRenderer(stage, false) } catch (e) { return false }
  stage.classList.add('webgl');
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60);
  camera.position.set(0, .3, 11.2);
  scene.add(new T.HemisphereLight(0xffffff, 0x8a9bb0, .62));
  const dl = new T.DirectionalLight(0xffffff, .8); dl.position.set(3, 5, 7); scene.add(dl);
  const rim = new T.PointLight(0xffd36b, .5, 30); rim.position.set(-5, 2, -3); scene.add(rim);
  const root = new T.Group(); scene.add(root);
  const tag = tagMesh(); tag.scale.setScalar(.92); const tagWrap = new T.Group(); tagWrap.add(tag); root.add(tagWrap);
  const orbit = new T.Group(); root.add(orbit);
  const things = [mkKey(), mkLens(), mkPhone(), mkCard()]; things.forEach(t => orbit.add(t));
  const blob = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = -2.35; scene.add(blob);
  watchSize(stage, renderer, camera);
  let tx = 0, ty = 0, cx = 0, cy = 0;
  wrap.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    tx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1.3, 1.3); ty = clamp((e.clientY - r.top) / r.height * 2 - 1, -1.3, 1.3); kick();
  });
  wrap.addEventListener('pointerleave', () => { tx = 0; ty = 0; kick() });
  const D = Math.PI / 180;
  scenes.push({
    active: () => curView === 'home' && !document.hidden,
    draw(t, dt) {
      cx += (tx - cx) * Math.min(1, dt * 5 + (REDUCE ? 1 : 0)); cy += (ty - cy) * Math.min(1, dt * 5 + (REDUCE ? 1 : 0));
      const p = (t % 9) / 9;
      const k = p < .38 ? 0 : p < .5 ? ease((p - .38) / .12) : p < .88 ? 1 : 1 + ease((p - .88) / .12);
      tag.rotation.y = (-18 + k * 180) * D;
      tag.rotation.x = 6 * D; tag.rotation.z = Math.sin(t * .7) * 3 * D;
      tagWrap.position.y = Math.sin(t * 1.4) * .13;
      root.rotation.y = cx * .32; root.rotation.x = cy * .16;
      things.forEach((it, i) => {
        const a = t * .32 + i * Math.PI / 2;
        it.position.set(Math.cos(a) * 2.8, Math.sin(t * .9 + i * 1.7) * .32 + (i % 2 ? .75 : -.55), Math.sin(a) * 1.75);
        it.rotation.set(Math.sin(t * .6 + i) * .4, t * .7 + i, Math.cos(t * .5 + i) * .25);
      });
      const s = 1 - Math.sin(t * 1.4) * .06; blob.scale.set(s, s, s); blob.material.opacity = .85 - Math.sin(t * 1.4) * .12;
      renderer.render(scene, camera);
    }
  });
  kick();
  return true;
};

/* ======================================================================
   MAP: the 3D campus
   ====================================================================== */
const OUTDOOR = ['Central Lawn', 'Open-air Amphitheatre', 'Sports Complex'];
const ROADS = [[347, 17, 347, 436], [0, 180, 693, 180], [0, 254, 347, 254], [347, 262, 693, 262], [347, 352, 693, 352], [193, 53, 193, 346]];
const S = 1 / 50, CX = 346.5, CY = 255;   // map pixels -> scene units, and the map centre
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h };
function heightOf(name, w, d) {
  if (OUTDOOR.includes(name)) return .1;
  if (/^Gate/.test(name)) return .4;
  if (name === 'Central Library') return 1.9;
  if (name === 'University Hostels') return 1.6;
  return +(.75 + (hash(name) % 6) * .16 + (w * d) / 90000).toFixed(2);
}
function labelTex(text) {
  const c = document.createElement('canvas'); c.width = 360; c.height = 80; const x = c.getContext('2d');
  let size = 32; x.font = '700 ' + size + 'px system-ui,Arial,sans-serif';
  while (x.measureText(text).width > 330 && size > 16) { size -= 2; x.font = '700 ' + size + 'px system-ui,Arial,sans-serif' }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 8;
  x.strokeStyle = css('--card') || '#fff'; x.strokeText(text, 180, 42);
  x.fillStyle = css('--ink') || '#000'; x.fillText(text, 180, 42);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; return tx;
}
function numTex(n) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.font = '800 40px system-ui,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = 7; x.strokeStyle = 'rgba(10,18,25,.85)'; x.strokeText(String(n), 32, 35);
  x.fillStyle = '#fff'; x.fillText(String(n), 32, 35);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; return tx;
}

API.initMap = function (MAP, onPick) {
  const host = document.getElementById('mapbox');
  if (!host || !MAP) return false;
  host.innerHTML = '';
  const box = document.createElement('div'); box.className = 'map3d'; host.appendChild(box);
  let renderer; try { renderer = mkRenderer(box, true) } catch (e) { return false }
  const cvs = renderer.domElement; cvs.setAttribute('role', 'img'); cvs.setAttribute('aria-label', '3D campus map. Use the Choose a place list to pick a building.');
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1.5, .1, 100);
  scene.add(new T.HemisphereLight(0xffffff, 0x6f7f90, .5));
  const sun = new T.DirectionalLight(0xffffff, .7); sun.position.set(-6, 12, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -10; sc.right = 10; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
  sun.shadow.bias = -.0006; scene.add(sun);

  const world = new T.Group(); scene.add(world);
  const ground = new T.Mesh(new T.BoxGeometry(14.6, .3, 11), new T.MeshStandardMaterial({ roughness: .9, metalness: 0 }));
  ground.position.y = -.15; ground.receiveShadow = true; world.add(ground);
  const roads = ROADS.map(r => {
    const dx = (r[2] - r[0]) * S, dz = (r[3] - r[1]) * S, len = Math.hypot(dx, dz);
    const m = new T.Mesh(new T.BoxGeometry(Math.abs(dx) > Math.abs(dz) ? len : .14, .02, Math.abs(dx) > Math.abs(dz) ? .14 : len), new T.MeshStandardMaterial({ roughness: 1 }));
    m.position.set(((r[0] + r[2]) / 2 - CX) * S, .011, ((r[1] + r[3]) / 2 - CY) * S); m.receiveShadow = true; world.add(m); return m;
  });

  const blds = [];
  Object.keys(MAP).forEach((name, idx) => {
    const [x, y, w, d] = MAP[name], bw = w * S - .08, bd = d * S - .08, h = heightOf(name, w, d);
    const geo = new T.BoxGeometry(bw, h, bd); geo.translate(0, h / 2, 0);
    const side = new T.MeshStandardMaterial({ roughness: .75 }), top = new T.MeshStandardMaterial({ roughness: .6 });
    const mesh = new T.Mesh(geo, [side, side, top, side, side, side]);
    mesh.position.set((x + w / 2 - CX) * S, 0, (y + d / 2 - CY) * S);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.name = name;
    world.add(mesh);
    const label = new T.Sprite(new T.SpriteMaterial({ map: labelTex(name), transparent: true, depthTest: false }));
    label.scale.set(2.3, .51, 1); label.renderOrder = 20; world.add(label);
    const b = { name, mesh, h, top, side, label, outdoor: OUTDOOR.includes(name), idx, hov: 0, sel: 0, lift: 0 };
    blds.push(b);
  });
  const meshes = blds.map(b => b.mesh), byName = {}; blds.forEach(b => byName[b.name] = b);

  let tagCol = col('--tag');
  function applyTheme() {
    tagCol = col('--tag');
    const soft = col('--soft'), card = col('--card'), ink = col('--ink'), line = col('--line');
    ground.material.color.copy(soft).lerp(line, .9);
    if (ink.r + ink.g + ink.b < 1.5) ground.material.color.lerp(ink, .16); else ground.material.color.lerp(new T.Color(0x000000), .1);
    roads.forEach(r => r.material.color.copy(soft).lerp(ink, .03));
    blds.forEach(b => {
      b.side.color.copy(card).lerp(ink, .42);
      b.base = b.outdoor ? col('--found').lerp(card, .3) : card.clone();
      b.label.material.map.dispose(); b.label.material.map = labelTex(b.name); b.label.material.needsUpdate = true;
    });
    kick();
  }
  applyTheme();
  if (window.matchMedia) { const mq = matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener('change', applyTheme) : mq.addListener(applyTheme)) }
  new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* pins: one red (lost) and one green (found) per building that has open reports */
  const pins = {}; let counts = {}, selName = '';
  const sphereGeo = new T.SphereGeometry(.17, 20, 16), coneGeo = new T.ConeGeometry(.12, .3, 16);
  function syncPins() {
    const want = {};
    Object.keys(counts).forEach(p => ['lost', 'found'].forEach(tp => { const n = counts[p][tp]; if (n) want[p + '|' + tp] = n }));
    Object.keys(pins).forEach(k => { if (!want[k]) { world.remove(pins[k].g); delete pins[k] } });
    Object.keys(want).forEach(k => {
      const [p, tp] = k.split('|'), n = want[k];
      if (!byName[p]) return;
      let pin = pins[k];
      if (!pin) {
        const g = new T.Group(), color = col(tp === 'lost' ? '--lost' : '--found');
        const mat = std(color, { roughness: .35, metalness: .1, emissive: color.clone().multiplyScalar(.12) });
        const head = new T.Mesh(sphereGeo, mat); head.position.y = .2;
        const tip = new T.Mesh(coneGeo, mat); tip.rotation.x = Math.PI; tip.position.y = -.02;
        const sp = new T.Sprite(new T.SpriteMaterial({ map: numTex(n), transparent: true, depthTest: true }));
        sp.scale.set(.3, .3, 1); sp.renderOrder = 25;
        g.add(tip, head, sp); world.add(g);
        pin = pins[k] = { g, head, sp, p, tp, n, born: null };
      }
      if (pin.n !== n) { pin.sp.material.map.dispose(); pin.sp.material.map = numTex(n); pin.sp.material.needsUpdate = true; pin.n = n }
    });
    kick();
  }

  /* camera: orbit around the middle of the campus */
  const target = new T.Vector3(0, .6, -.5), view = { yaw: -.3, pitch: 1.0, dist: 21 }, goal = { yaw: -.3, pitch: 1.0, dist: 21 };
  let t0 = null;
  const placeCam = () => {
    const cp = Math.cos(view.pitch);
    camera.position.set(target.x + Math.sin(view.yaw) * cp * view.dist, target.y + Math.sin(view.pitch) * view.dist, target.z + Math.cos(view.yaw) * cp * view.dist);
    camera.lookAt(target);
  };
  let zoomed = false;
  const baseDist = () => camera.aspect < 1.15 ? 15.5 : 18.5;
  watchSize(box, renderer, camera, () => { camera.fov = camera.aspect < 1.15 ? 46 : 36; camera.updateProjectionMatrix(); if (!zoomed) { goal.dist = baseDist(); view.dist = goal.dist } });

  /* controls (buttons for zoom/reset so mouse, touch and keyboard users can all use them) */
  const ctl = document.createElement('div'); ctl.className = 'map3d-ctl';
  [['+', 'Zoom in', () => { zoomed = true; goal.dist = clamp(goal.dist - 3, 8, 30) }], ['−', 'Zoom out', () => { zoomed = true; goal.dist = clamp(goal.dist + 3, 8, 30) }],
   ['⟲', 'Rotate left', () => goal.yaw -= .5], ['⟳', 'Rotate right', () => goal.yaw += .5],
   ['Reset', 'Reset view', () => { zoomed = false; goal.yaw = -.3; goal.pitch = 1.0; goal.dist = baseDist() }]].forEach(([t, l, fn]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = t; b.setAttribute('aria-label', l);
    b.addEventListener('click', () => { fn(); kick() }); ctl.appendChild(b);
  });
  box.appendChild(ctl);

  /* pointer: hover, click and drag-to-rotate */
  const ray = new T.Raycaster(), ndc = new T.Vector2(); let hover = null, drag = null;
  const pick = e => {
    const r = cvs.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(meshes, false)[0]; return hit ? byName[hit.object.userData.name] : null;
  };
  cvs.style.touchAction = 'pan-y';
  cvs.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false }; try { cvs.setPointerCapture(e.pointerId) } catch (x) {} });
  cvs.addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      if (drag.moved) { goal.yaw -= dx * .008; if (e.pointerType === 'mouse') goal.pitch = clamp(goal.pitch + dy * .005, .45, 1.35); view.yaw = goal.yaw; view.pitch = goal.pitch }
    } else if (e.pointerType === 'mouse') { const b = pick(e); hover = b; cvs.style.cursor = b ? 'pointer' : 'grab' }
    kick();
  });
  const end = e => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved && performance.now() - d.t < 600) { const b = pick(e); if (b && onPick) onPick(b.name) }
    kick();
  };
  cvs.addEventListener('pointerup', end);
  cvs.addEventListener('pointercancel', () => { drag = null });
  cvs.addEventListener('pointerleave', () => { hover = null; kick() });

  const tmp = new T.Vector3(), cam2 = new T.Vector3();
  scenes.push({
    active: () => curView === 'map' && !document.hidden,
    onView(v) { if (v !== 'map') t0 = null },
    draw(t, dt) {
      if (t0 === null) t0 = t;
      const age = REDUCE ? 9 : t - t0;
      /* intro: the campus rises and the camera swings in */
      const intro = easeOut(age / 1.6);
      if (!drag) { const k = Math.min(1, dt * 7 + (REDUCE ? 1 : 0)); view.yaw += (goal.yaw - view.yaw) * k; view.pitch += (goal.pitch - view.pitch) * k }
      view.dist += (goal.dist - view.dist) * Math.min(1, dt * 7 + (REDUCE ? 1 : 0));
      const yawSave = view.yaw, distSave = view.dist;
      view.yaw = yawSave + (1 - intro) * -1.2; view.dist = distSave + (1 - intro) * 7;
      placeCam(); view.yaw = yawSave; view.dist = distSave;
      cam2.copy(camera.position);
      blds.forEach(b => {
        const rise = easeBack((age - b.idx * .05) / .7);
        b.hov += ((hover === b ? 1 : 0) - b.hov) * Math.min(1, dt * 10 + (REDUCE ? 1 : 0));
        b.sel += ((selName === b.name ? 1 : 0) - b.sel) * Math.min(1, dt * 8 + (REDUCE ? 1 : 0));
        const lift = 1 + (b.outdoor ? 0 : .15 * b.hov + .18 * b.sel);
        const sy = Math.max(.001, rise * lift);
        b.mesh.scale.y = sy;
        if (b.outdoor) b.mesh.position.y = (b.hov + b.sel) * .08;
        b.top.color.copy(b.base).lerp(tagCol, Math.max(b.hov * .55, b.sel));
        const topY = b.h * sy + b.mesh.position.y;
        b.label.position.set(b.mesh.position.x, topY + .3, b.mesh.position.z);
        b.label.material.opacity = clamp(rise, 0, 1);
        b.topY = topY;
      });
      Object.keys(pins).forEach(k => {
        const pin = pins[k], b = byName[pin.p]; if (pin.born === null) pin.born = age;
        const grow = REDUCE ? 1 : easeBack((age - pin.born - 1) / .6);
        const off = pin.tp === 'lost' ? -.28 : .28;
        pin.g.position.set(b.mesh.position.x + off, b.topY + .78 + Math.sin(t * 2.2 + b.idx) * .06 * (REDUCE ? 0 : 1), b.mesh.position.z);
        pin.g.scale.setScalar(Math.max(.001, grow));
        tmp.copy(cam2).sub(pin.g.position).normalize().multiplyScalar(.2); pin.sp.position.set(tmp.x, tmp.y + .2, tmp.z);
      });
      renderer.render(scene, camera);
    }
  });
  API.updateMap = function (c, sel) { counts = c || {}; selName = sel || ''; syncPins(); kick() };
  kick();
  return true;
};
})();
