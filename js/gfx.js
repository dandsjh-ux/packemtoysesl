// Graphics core: materials, geometry helpers, plush fur, dust, sparks, glow and the final film look.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const Q = { shells: 12, shadow: 1024, msaa: 4, bloom: true, dust: 900, pr: 1.5 };
export function setQuality(level) {
  Object.assign(Q, { high: { shells: 13, shadow: 1024, msaa: 4, bloom: true, dust: 900, pr: 1.6 }, medium: { shells: 8, shadow: 1024, msaa: 2, bloom: true, dust: 550, pr: 1.15 }, low: { shells: 4, shadow: 512, msaa: 0, bloom: false, dust: 260, pr: 0.85 } }[level]); Q.level = level;
}

// ---------- textures and materials ----------
const NAMES = ['brick', 'plaster', 'tile', 'epoxy', 'concrete', 'checker', 'rustpaint', 'metal', 'oilmetal', 'wood', 'burlap', 'cloth', 'plush', 'card', 'leather', 'porcelain', 'corrugated', 'slime'];
const T = {};
export async function loadTextures(onProgress) {
  const L = new THREE.TextureLoader(), jobs = []; let done = 0;
  const load = async (u, n = 0) => { try { return await L.loadAsync(u); } catch (e) { if (n > 4) throw e; await new Promise(r => setTimeout(r, 300 + n * 500)); return load(u, n + 1); } };
  const get = (key, url, srgb) => jobs.push(load(url).then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; T[key] = t; onProgress?.(++done / (NAMES.length * 3 + 1));
  }));
  for (const n of NAMES) { get(n + 'c', `tex/${n}_c.webp`, true); get(n + 'n', `tex/${n}_n.webp`); get(n + 'o', `tex/${n}_o.webp`); }
  get('fur', 'tex/fur.webp'); await Promise.all(jobs);
}
const cache = new Map();
// M('brick', {color, rough, metal, bump, ...}) gives one shared material
export function M(name, o = {}) {
  const key = name + JSON.stringify(o); if (cache.has(key)) return cache.get(key);
  const { color = 0xffffff, rough = 1, metal = 0.75, bump = 1, ...rest } = o;
  const m = name ? new THREE.MeshStandardMaterial({ map: T[name + 'c'], normalMap: T[name + 'n'], roughnessMap: T[name + 'o'], metalnessMap: T[name + 'o'], color, roughness: rough, metalness: metal, normalScale: new THREE.Vector2(bump, bump), ...rest })
    : new THREE.MeshStandardMaterial({ color, roughness: rough === 1 ? 0.6 : rough, metalness: metal === 0.75 ? 0 : metal, ...rest });
  m.userData.shared = true; cache.set(key, m); return m;
}
export const texture = k => T[k];

// ---------- geometry ----------
export function box(w, h, d, s = 0.5) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ox = Math.random(), oy = Math.random();
  for (let i = 0; i < uv.count; i++) { const f = dims[i >> 2]; uv.setXY(i, uv.getX(i) * f[0] * s + ox, uv.getY(i) * f[1] * s + oy); }
  return g;
}
export function scaleUV(g, u, v = u) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); return g; }
export const cyl = (r1, r2, h, n = 16, u = 1, v = 1, open = false) => scaleUV(new THREE.CylinderGeometry(r1, r2, h, n, 1, open), u, v);
export const sph = (r, a = 16, b = 12, s = 1) => scaleUV(new THREE.SphereGeometry(r, a, b), s);
export const lathe = (pts, n = 20, u = 1, v = 1) => scaleUV(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), u, v);
export const torus = (r, t, a = 8, b = 20, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, a, b, arc);
export function tube(pts, r, seg = 24, n = 7, u = 6) { return scaleUV(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p))), seg, r, n, false), u, 1); }
export function spring(r, h, turns, t = 0.008, seg = turns * 12) {
  const p = []; for (let i = 0; i <= seg; i++) { const a = i / seg * turns * Math.PI * 2; p.push(V(Math.cos(a) * r, i / seg * h, Math.sin(a) * r)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), seg, t, 5, false);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function mat4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const sc = Array.isArray(s) ? V(...s) : V(s, s, s); return new THREE.Matrix4().compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), sc); }
// one buffer from many: list of [geometry, matrix]. Keeps position, normal, uv plus any names in "extra".
export function merge(list, extra = []) {
  const parts = list.map(([g, m]) => { const n = g.index ? g.toNonIndexed() : g.clone(); if (m) n.applyMatrix4(m); return n; }), total = parts.reduce((s, g) => s + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ...extra.map(e => [e, 1])]) {
    const a = new Float32Array(total * size); let o = 0;
    for (const g of parts) { const at = g.attributes[name]; if (at) a.set(at.array.subarray(0, at.count * size), o); o += g.attributes.position.count * size; }
    out.setAttribute(name, new THREE.BufferAttribute(a, size));
  }
  return out;
}
// collects static scenery and turns it into one mesh for each material
export class Batch {
  constructor(parent, shadow = true) { this.parent = parent; this.shadow = shadow; this.map = new Map(); }
  add(mat, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { if (!this.map.has(mat)) this.map.set(mat, []); this.map.get(mat).push([g, mat4(x, y, z, rx, ry, rz, s)]); return this; }
  flush() { for (const [mat, l] of this.map) { const m = new THREE.Mesh(merge(l), mat); m.castShadow = this.shadow; m.receiveShadow = true; this.parent.add(m); } this.map.clear(); }
}
export function mesh(parent, g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
export function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; }

// a smooth organic lump: a sphere stretched by (rx,ry,rz) and pushed out along "lobes" [dx,dy,dz, amount, width]
export function blob(rx, ry, rz, detail = 6, lobes = []) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, nrm = g.attributes.normal, L = lobes.map(l => { const d = V(l[0], l[1], l[2]).normalize(); return [d.x, d.y, d.z, l[3], l[4]]; });
  const f = (x, y, z, o) => { let r = 1; for (const l of L) r += l[3] * Math.exp((x * l[0] + y * l[1] + z * l[2] - 1) / l[4]); return o.set(x * r * rx, y * r * ry, z * r * rz); };
  const d = V(), a = V(), b = V(), c = V(), u = V(), w = V(), e = 0.02;
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize(); u.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); w.copy(d).cross(u);
    f(d.x, d.y, d.z, a); const n1 = u.clone().multiplyScalar(e).add(d).normalize(), n2 = w.clone().multiplyScalar(e).add(d).normalize(); f(n1.x, n1.y, n1.z, b).sub(a); f(n2.x, n2.y, n2.z, c).sub(a); b.cross(c).normalize();
    p.setXYZ(i, a.x, a.y, a.z); nrm.setXYZ(i, b.x, b.y, b.z);
  }
  return g;
}

// ---------- plush fur: stacked shells with a strand map; "cut" tears ragged holes ----------
const shellCount = () => Q.shells;
export function furGeo(list, { tint, cut, uv = 5 } = {}) {
  const base = merge(list), pos = base.attributes.position, nor = base.attributes.normal, n = pos.count, fuv = base.attributes.uv, ti = new Float32Array(n), cu = new Float32Array(n), p = V();
  for (let i = 0; i < n; i += 3) {
    let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += nor.getX(i + k); ny += nor.getY(i + k); nz += nor.getZ(i + k); }
    nx = Math.abs(nx); ny = Math.abs(ny); nz = Math.abs(nz);
    for (let k = i; k < i + 3; k++) { p.fromBufferAttribute(pos, k); nx > ny && nx > nz ? fuv.setXY(k, p.z * uv, p.y * uv) : ny > nz ? fuv.setXY(k, p.x * uv, p.z * uv) : fuv.setXY(k, p.x * uv, p.y * uv); ti[k] = tint ? tint(p) : 0; cu[k] = cut ? cut(p) : 0; }
  }
  base.setAttribute('aTint', new THREE.BufferAttribute(ti, 1)); base.setAttribute('aCut', new THREE.BufferAttribute(cu, 1));
  return base;
}
export function furMat({ a = 0x9a6b3f, b = 0xd8b483, len = 0.03, dirt = 0 }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  m.uf = { uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uLen: { value: len }, uDirt: { value: dirt }, uFur: { value: T.fur }, uShells: { value: shellCount() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uf);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShell, aTint, aCut; uniform float uLen; varying float vShell, vTint, vCut; varying vec2 vFur;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShell = aShell; vTint = aTint; vCut = aCut; vFur = uv; transformed += objectNormal * uLen * aShell + vec3(0., -.45, 0.) * uLen * aShell * aShell;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uA, uB; uniform sampler2D uFur; uniform float uDirt; varying float vShell, vTint, vCut; varying vec2 vFur;')
      .replace('#include <map_fragment>', `vec3 fu = texture2D(uFur, vFur).rgb; float cl = texture2D(uFur, vFur * .23).g;
        if (vCut > .02 && vCut + (cl - .5) * .5 + (fu.g - .5) * .25 > .5) discard;
        if (vShell > .01 && fu.r < .12 + vShell * .78) discard;
        float ed = vCut > .02 ? smoothstep(.2, .5, vCut + (cl - .5) * .5) : 0.;
        diffuseColor.rgb = mix(uA, uB, smoothstep(.3, .7, vTint + (fu.g - .5) * .35)) * mix(.38, 1.12, vShell) * mix(.72, 1.12, cl);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .032, .02), clamp(uDirt * smoothstep(.45, .8, cl) + ed * .6, 0., .92));`);
  };
  m.customProgramCacheKey = () => 'fur'; return m;
}
export function furMesh(parent, geo, mat, shells = shellCount(), shadow = true) {
  const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const sh = new Float32Array(shells + 1); for (let i = 0; i <= shells; i++) sh[i] = i / shells; g.setAttribute('aShell', new THREE.InstancedBufferAttribute(sh, 1)); g.instanceCount = shells + 1;
  geo.boundingSphere || geo.computeBoundingSphere(); g.boundingSphere = geo.boundingSphere.clone(); g.boundingSphere.radius += 0.1;
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; parent.add(m);
  if (shadow) { const s = new THREE.Mesh(geo, shadowOnly); s.castShadow = true; m.add(s); }
  return m;
}
const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

// ---------- canvas pictures ----------
export function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
let glowT; export const glowTex = () => glowT ||= canvasTex(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
export function glow(parent, color, size, x = 0, y = 0, z = 0, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity })); s.position.set(x, y, z); s.scale.setScalar(size); parent.add(s); return s; }

// ---------- dust that floats in the light ----------
export class Dust {
  constructor(scene) {
    const n = Q.dust, p = new Float32Array(n * 3), r = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { p[i] = Math.random(); r[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 3)); g.boundingSphere = new THREE.Sphere(V(), 1e5);
    this.u = { uT: { value: 0 }, uBox: { value: V(8, 4, 8) }, uLP: { value: V() }, uLD: { value: V(0, 0, -1) }, uLI: { value: 0 }, uCone: { value: new THREE.Vector2(0.8, 0.95) }, uAmb: { value: 0 }, uPx: { value: 800 }, uEP: { value: V() }, uEC: { value: new THREE.Color(0, 0, 0) } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uT,uLI,uAmb,uPx; uniform vec3 uBox,uLP,uLD,uEP,uEC; uniform vec2 uCone; attribute vec3 aR; varying vec3 vC;
        void main(){ vec3 q=position*uBox+vec3(sin(uT*.11+aR.x*40.)*.35+uT*.03*(aR.y-.5),-uT*(.012+.03*aR.z)+sin(uT*.17+aR.y*30.)*.2,cos(uT*.13+aR.z*50.)*.35);
        vec3 w=mod(q-cameraPosition+uBox*.5,uBox)-uBox*.5+cameraPosition; vec3 L=w-uLP; float d=length(L); float c=smoothstep(uCone.x,uCone.y,dot(L/d,uLD))*uLI/(.35+d*d);
        vec3 E=w-uEP; float e=1./(.5+dot(E,E)*1.6); vec4 mv=viewMatrix*vec4(w,1.); float tw=.45+.55*sin(uT*(.6+aR.x*1.6)+aR.y*20.); float near=smoothstep(.12,.7,-mv.z)*smoothstep(4.,2.8,length(w-cameraPosition));
        vC=(vec3(.9,.95,1.)*c+vec3(1.,.93,.8)*uAmb+uEC*e)*near*(.4+.6*tw)*(.3+aR.z*aR.z); gl_Position=projectionMatrix*mv; gl_PointSize=clamp((.004+.011*aR.x*aR.x)*uPx/-mv.z,1.,26.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,r); if(a<.01) discard; gl_FragColor=vec4(vC*a*a,1.); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 5; scene.add(this.m);
  }
}

// ---------- sparks, stuffing and splinters ----------
export class Bits {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n); this.v = Array.from({ length: n }, () => V()); this.life = new Float32Array(n); this.max = new Float32Array(n); this.g = new Float32Array(n); this.col = Array.from({ length: n }, () => new THREE.Color()); this.sz = new Float32Array(n); this.floor = 0;
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 1)); g.boundingSphere = new THREE.Sphere(V(), 1e5); this.u = { uPx: { value: 800 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uPx; attribute vec3 aC; attribute float aS; varying vec3 vC; void main(){ vC=aC; vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=aS*uPx/max(.1,-mv.z); }', fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,r); gl_FragColor=vec4(vC*a*a,1.); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  emit(at, n, { color = 0xffb040, speed = 2.4, size = 0.02, life = 0.7, grav = 7, up = 1, gain = 4 } = {}) {
    for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n; this.p.set([at.x + rand(-.04, .04), at.y + rand(-.04, .04), at.z + rand(-.04, .04)], i * 3); this.v[i].set(rand(-1, 1), rand(-.6, 1) + up * .5, rand(-1, 1)).normalize().multiplyScalar(speed * rand(.3, 1)); this.life[i] = this.max[i] = life * rand(.4, 1); this.g[i] = grav; this.col[i].set(color).multiplyScalar(gain); this.sz[i] = size * rand(.5, 1.3); }
  }
  sparks(at, n = 22) { this.emit(at, n, { color: 0xffa438, speed: 3, size: 0.022, life: 0.75, gain: 7 }); }
  update(dt) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.s[i] = 0; continue; }
      this.life[i] -= dt; const v = this.v[i], j = i * 3; v.y -= this.g[i] * dt; v.multiplyScalar(1 - dt * 0.8); this.p[j] += v.x * dt; this.p[j + 1] += v.y * dt; this.p[j + 2] += v.z * dt; if (this.p[j + 1] < 0.015) { this.p[j + 1] = 0.015; v.y *= -0.35; v.x *= 0.6; v.z *= 0.6; }
      const f = clamp(this.life[i] / this.max[i]); this.s[i] = this.sz[i] * (0.5 + f * 0.5); this.c[j] = this.col[i].r * f; this.c[j + 1] = this.col[i].g * f * f; this.c[j + 2] = this.col[i].b * f * f;
    }
    for (const k of ['position', 'aC', 'aS']) this.geo.attributes[k].needsUpdate = true;
  }
}

// ---------- film look: bloom, tone, grain, vignette, colour split ----------
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: 'varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false });
    this.down = mk('uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i%2)-.5,float(i/2)-.5)*2.; c+=min(texture2D(t,vUv+o*px).rgb,vec3(24.)); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,th*2.5+.001,l),1.); }', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.7 } });
    this.blur = mk('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.u = { t: { value: null }, b1: { value: null }, b2: { value: null }, uBloom: { value: 1 }, uTime: { value: 0 }, uExp: { value: 1 }, uCA: { value: 0 }, uGlitch: { value: 0 }, uRed: { value: 0 }, uFade: { value: 1 }, uWhite: { value: 0 }, uVig: { value: 1 }, uGrain: { value: 1 }, uAsp: { value: 1 } };
    this.fin = mk(`uniform sampler2D t,b1,b2; uniform float uBloom,uTime,uExp,uCA,uGlitch,uRed,uFade,uWhite,uVig,uGrain,uAsp;
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 uv=vUv; float ln=floor(uv.y*90.); float g=step(1.-uGlitch*.35,h(vec2(ln,floor(uTime*24.)))); uv.x+=g*(h(vec2(ln,floor(uTime*31.)))-.5)*.08*uGlitch;
        vec2 c=uv-.5; float r2=dot(c,c); vec2 o=c*(.0022+uCA*.03)*(r2*4.+uCA); vec3 col=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);
        col+=(texture2D(b1,uv).rgb*.55+texture2D(b2,uv).rgb*.6)*uBloom; col*=uExp; vec2 v=c*vec2(mix(1.,uAsp,.35),1.); col*=mix(1.,smoothstep(.85,.18,length(v)),.85*uVig);
        col=mix(col,vec3(dot(col,vec3(.3,.6,.1)))*vec3(1.5,.12,.08),uRed*(.35+r2*1.6)); col=aces(col); col=mix(col*12.92,1.055*pow(max(col,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,col));
        float n=h(gl_FragCoord.xy+fract(uTime*7.13)*517.)-.5; col+=n*.055*uGrain*(1.-.5*col.g); col=mix(col,vec3(1.,.97,.9),uWhite); gl_FragColor=vec4(col*uFade,1.); }`, this.u);
  }
  size(w, h) {
    for (const k of ['main', 'a1', 'a2', 'c1', 'c2']) this[k]?.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: Q.msaa }); const q = d => new THREE.WebGLRenderTarget(Math.max(2, w / d | 0), Math.max(2, h / d | 0), o);
    this.a1 = q(4); this.a2 = q(4); this.c1 = q(12); this.c2 = q(12); this.u.uAsp.value = w / h;
  }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, vScene, vCam) {
    const r = this.r; r.setRenderTarget(this.main); r.autoClear = true; r.render(scene, cam); if (vScene) { r.autoClear = false; r.clearDepth(); r.render(vScene, vCam); } r.autoClear = false;
    if (Q.bloom) {
      const d = this.down.uniforms, b = this.blur.uniforms; d.t.value = this.main.texture; d.px.value.set(1 / this.main.width, 1 / this.main.height); d.th.value = 0.75; this.pass(this.down, this.a1);
      const two = (x, y) => { for (let i = 0; i < 2; i++) { b.t.value = x.texture; b.d.value.set(1 / x.width, 0); this.pass(this.blur, y); b.t.value = y.texture; b.d.value.set(0, 1 / x.height); this.pass(this.blur, x); } };
      two(this.a1, this.a2); d.t.value = this.a1.texture; d.px.value.set(1 / this.a1.width, 1 / this.a1.height); d.th.value = 0; this.pass(this.down, this.c1); two(this.c1, this.c2);
    }
    this.u.uBloom.value = Q.bloom ? 1 : 0; this.u.t.value = this.main.texture; this.u.b1.value = this.a1.texture; this.u.b2.value = this.c1.texture; this.pass(this.fin, null); r.autoClear = true;
  }
}
