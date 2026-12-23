// Every toy, built from code. A Toy is a set of joints that move like cheap servo motors.
import { THREE, V, M, merge, mat4, box, cyl, sph, lathe, torus, tube, spring, blob, furGeo, furMat, furMesh, mesh, group, glow, canvasTex, clamp, lerp, damp, rand, Q } from './gfx.js';

const PI = Math.PI, G = new Map(), geo = (k, f) => { if (!G.has(k)) G.set(k, f()); return G.get(k); };
const ivory = () => M('', { color: 0xd9cba6, rough: 0.35 }), black = () => M('', { color: 0x050404, rough: 0.14 }), dark = () => M('', { color: 0x120405, rough: 0.5 }), brass = () => M('metal', { color: 0xe0a83c, rough: 0.55, metal: 0.9 }), steel = () => M('metal', { color: 0xb9bcc2, rough: 0.8 }), oily = () => M('oilmetal', { color: 0xd0c8c0 });
const wireR = () => M('', { color: 0x7a1010, rough: 0.4 });

export const part = k => { if (!G.has(k)) finish(doll({ broken: false })); return G.get(k); };
export class Toy {
  constructor(name) { this.name = name; this.root = new THREE.Group(); this.base = group(this.root); this.j = {}; this.tg = {}; this.eyes = []; this.red = 0; this.redT = 0; this.k = 7; this.shake = 0; this.follow = 0; this.t = rand(20); this.baseY = 0; this.y = 0; this.jaw0 = 0; this.jawT = 0; this.jawK = 14; this.talk = 0; this.yaw = 0; this.pitch = 0; this.gait = 0; }
  joint(n, parent, x, y, z) { const g = group(parent, x, y, z); this.j[n] = g; this.tg[n] = [0, 0, 0]; return g; }
  pose(p, k) { if (k) this.k = k; for (const n in p) { if (n === 'y') this.baseY = p.y; else if (n === 'jaw') this.jawT = p.jaw; else if (this.tg[n]) this.tg[n] = p[n]; } return this; }
  snap() { for (const n in this.tg) this.j[n].rotation.set(...this.tg[n]); this.y = this.baseY; this.base.position.y = this.y; this.jaw0 = this.jawT; if (this.j.jaw) this.j.jaw.rotation.x = this.jaw0; this.red = this.redT; this.lit(); return this; }
  at(x, y, z, ry = 0, s) { this.root.position.set(x, y, z); this.root.rotation.y = ry; if (s) this.root.scale.setScalar(s); return this; }
  eyesOn(v, now) { this.redT = v; if (now) { this.red = v; this.lit(); } return this; }
  lit() { for (const e of this.eyes) { e.mat.emissiveIntensity = this.red * 3.6; e.mat.color.setRGB(lerp(e.c.r, 0.25, clamp(this.red)), lerp(e.c.g, 0, clamp(this.red)), lerp(e.c.b, 0, clamp(this.red))); e.glow.material.opacity = this.red * 0.75; e.glow.visible = this.red > 0.02; } }
  headPos(o = V()) { return (this.j.head || this.root).getWorldPosition(o); }
  update(dt, cam) {
    this.t += dt; const s = this.shake;
    for (const n in this.tg) {
      if (n === 'jaw') continue; const r = this.j[n].rotation, a = this.tg[n]; let ax = a[0], ay = a[1], az = a[2];
      if (n === 'head' && this.follow && cam) {
        const h = this.headPos(_a), d = _b.copy(cam).sub(h), yaw = Math.atan2(d.x, d.z) - this.root.rotation.y - (this.j.body ? this.tg.body[1] : 0) - (this.twist || 0), w = Math.atan2(Math.sin(yaw), Math.cos(yaw)), pit = -Math.atan2(d.y, Math.hypot(d.x, d.z)), lim = this.lim || 1.25;
        // servo steps: the head clicks round instead of gliding
        const ty = clamp(w, -lim, lim), tp = clamp(pit, -0.7, 0.7); if (Math.abs(ty - this.yaw) > 0.09) this.yaw = damp(this.yaw, ty, this.follow, dt); if (Math.abs(tp - this.pitch) > 0.06) this.pitch = damp(this.pitch, tp, this.follow, dt); ay = this.yaw; ax = this.pitch + a[0] * 0.3;
        r.x = damp(r.x, ax, 12, dt); r.y = damp(r.y, ay, 12, dt); r.z = damp(r.z, az, this.k, dt);
      } else { r.x = damp(r.x, ax, this.k, dt); r.y = damp(r.y, ay, this.k, dt); r.z = damp(r.z, az, this.k, dt); }
      if (s) { r.x += rand(-s, s) * 0.35; r.z += rand(-s, s) * 0.35; r.y += rand(-s, s) * 0.2; }
    }
    this.y = damp(this.y, this.baseY, this.k, dt); this.base.position.y = this.y;
    if (this.j.jaw) { const tk = this.talk ? Math.abs(Math.sin(this.t * 13) * Math.sin(this.t * 5.3)) * 0.42 * this.talk : 0; this.jaw0 = damp(this.jaw0, Math.max(this.jawT, tk), this.jawK, dt); this.j.jaw.rotation.x = this.jaw0; }
    if (this.red !== this.redT) { this.red = Math.abs(this.red - this.redT) < 0.02 ? this.redT : damp(this.red, this.redT, 9, dt); this.lit(); }
    this.tick?.(dt);
  }
}
const _a = V(), _b = V();
// joins the still parts of each joint into one mesh for each shared material (fewer draw calls)
export function finish(t) {
  const joints = new Set([t.base, ...Object.values(t.j)]), inv = new THREE.Matrix4(); t.root.updateMatrixWorld(true);
  for (const j of joints) {
    const by = new Map(), walk = o => { for (const c of o.children) { if (joints.has(c)) continue; if (c.isMesh && c.material.userData.shared && !c.userData.keep && !c.children.length) { const k = c.material; by.has(k) || by.set(k, []); by.get(k).push(c); } walk(c); } }; walk(j); inv.copy(j.matrixWorld).invert();
    for (const [mat, l] of by) { const m = l.length > 1 ? new THREE.Mesh(merge(l.map(c => [c.geometry, inv.clone().multiply(c.matrixWorld)])), mat) : null; if (m) { m.receiveShadow = true; for (const c of l) c.parent.remove(c); j.add(m); } const q = m || l[0]; q.geometry.computeBoundingSphere(); q.castShadow = q.geometry.boundingSphere.radius * (m ? 1 : q.scale.x) > 0.06; }
  }
  return t;
}

function eye(t, parent, x, y, z, r, { iris = 0x3a2412, look = [0, 0], big = 0.62, white = 0xf2ece0 } = {}) {
  const g = group(parent, x, y, z); g.rotation.set(look[0], look[1], 0); mesh(g, geo('eyeW', () => sph(1, 18, 14)), M('', { color: white, rough: 0.12 }), 0, 0, 0, 0, 0, 0, r).castShadow = false;
  const mat = new THREE.MeshStandardMaterial({ color: iris, roughness: 0.15, emissive: 0xff1408, emissiveIntensity: 0 });
  mesh(g, geo('iris', () => new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, 0.72).rotateX(PI / 2)), mat, 0, 0, r * 0.05, 0, 0, 0, r * 1.0).scale.set(r * big * 1.5, r * big * 1.5, r * 1.0);
  mesh(g, geo('pupil', () => sph(1, 12, 8)), black(), 0, 0, r * 0.93, 0, 0, 0, [r * big * 0.42, r * big * 0.42, r * 0.16]);
  mesh(g, geo('spark', () => sph(1, 6, 5)), M('', { color: 0xffffff, rough: 0.2, emissive: 0xffffff, emissiveIntensity: 0.25 }), r * 0.26, r * 0.3, r * 0.93, 0, 0, 0, r * 0.12);
  t.eyes.push({ mat, c: new THREE.Color(iris), glow: glow(g, 0xff2010, r * 6.5, 0, 0, r * 1.2, 0) }); t.lit(); return g;
}
const teethRow = (n, w, r, len, up, curve = 0.1) => geo(`teeth${n}${w}${r}${len}${up}${curve}`, () => merge(Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - 0.5) * 2, l = len * (0.75 + ((i * 7) % 5) * 0.12); return [new THREE.ConeGeometry(r, l, 5), mat4(a * w, up * l * 0.4, -a * a * curve, up > 0 ? 0 : PI, 0, a * 0.12)]; })));
const cutBall = (x, y, z, R) => p => clamp(1 - Math.hypot(p.x - x, p.y - y, p.z - z) / R);

function claw(parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z); g.scale.setScalar(s);
  mesh(g, geo('claw', () => { const l = [[cyl(0.018, 0.022, 0.17, 8), mat4(0.02, -0.08, 0)], [cyl(0.012, 0.012, 0.17, 6), mat4(-0.025, -0.08, 0.01)], [torus(0.036, 0.01, 6, 12), mat4(0, -0.03, 0, PI / 2)], [torus(0.033, 0.009, 6, 12), mat4(0, -0.13, 0, PI / 2)], [box(0.085, 0.045, 0.045, 4), mat4(0, -0.18, 0)]];
    for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.026; l.push([cyl(0.009, 0.008, 0.06, 6), mat4(f, -0.225, 0.008, -0.15, 0, f * 4)], [sph(0.011, 6, 5), mat4(f * 1.25, -0.255, 0.014)], [new THREE.ConeGeometry(0.009, 0.075, 6), mat4(f * 1.35, -0.29, 0.03, PI - 0.5, 0, 0)]); }
    return merge(l); }), steel());
  mesh(g, geo('clawW', () => merge([[tube([[0.03, 0.03, 0.02], [0.07, -0.05, 0.03], [0.03, -0.15, 0.03]], 0.005, 12, 5), null], [tube([[-0.03, 0.02, 0.01], [-0.08, -0.07, -0.01], [-0.03, -0.17, 0.01]], 0.005, 12, 5), null]])), wireR()); return g;
}
function wires(t, parent, x, y, z, s = 1) {
  const m = new THREE.MeshStandardMaterial({ color: 0x3a0a04, emissive: 0xff5a18, emissiveIntensity: 0.0, roughness: 0.5 }), g = group(parent, x, y, z); g.scale.setScalar(s);
  mesh(g, geo('guts', () => merge(Array.from({ length: 6 }, (_, i) => [tube([[-0.1 + i * 0.035, 0.11, 0], [-0.12 + i * 0.05, 0.03, 0.06], [0.1 - i * 0.04, -0.03, 0.05], [-0.06 + i * 0.03, -0.12, 0]], 0.006, 18, 5), null]))), m); (t.guts ||= []).push(m); return g;
}

// ---- plush toys: bear, monster, rabbit, monkey ----
const HEAD = {
  bear: { r: [0.25, 0.235, 0.225], l: [[0, -0.34, 1, 0.3, 0.05], [0.8, -0.3, 0.6, 0.06, 0.15], [-0.8, -0.3, 0.6, 0.06, 0.15]], mz: 0.3, eye: [0.092, 0.035, 0.195, 0.034] },
  monster: { r: [0.27, 0.25, 0.235], l: [[0, -0.45, 1, 0.12, 0.12], [0.9, -0.3, 0.5, 0.1, 0.2], [-0.9, -0.3, 0.5, 0.1, 0.2]], mz: 0.255, eye: [0.085, 0.09, 0.185, 0.066] },
  rabbit: { r: [0.215, 0.235, 0.205], l: [[0, -0.32, 1, 0.28, 0.06], [0.6, -0.4, 0.8, 0.14, 0.06], [-0.6, -0.4, 0.8, 0.14, 0.06]], mz: 0.27, eye: [0.085, 0.045, 0.175, 0.042] },
  monkey: { r: [0.22, 0.225, 0.205], l: [[0, -0.42, 1, 0.32, 0.09]], mz: 0.265, eye: [0.066, 0.045, 0.175, 0.046] },
};
export function plush(kind, { a = 0x8a5a30, b = 0xc9a06a, broken = false, len = 0.03, iris, horns = 0xf0d060, dirt = broken ? 0.75 : 0, wear = broken } = {}) {
  const t = new Toy(kind), H = HEAD[kind], hi = Q.shells > 6, D = hi ? 7 : 5, d = hi ? 4 : 3, fur = furMat({ a, b, len, dirt }), K = kind + broken + D, skin = kind === 'monkey';
  const body = t.joint('body', t.base, 0, 0.24, 0), by = 0.18;
  const torsoTint = p => (p.z > 0.05 && Math.hypot(p.x, (p.y - by + 0.02) * 0.85) < 0.16 ? 1 : 0);
  furMesh(body, geo('torso' + K, () => furGeo([[blob(0.225, 0.265, 0.2, D, [[0, -0.6, 0.5, 0.16, 0.3], [0, 1, 0, -0.12, 0.2]]), mat4(0, by, 0)], ...(kind === 'rabbit' || kind === 'bear' ? [[blob(0.06, 0.06, 0.06, 3), mat4(0, by - 0.13, -0.21)]] : [])], { tint: torsoTint, cut: broken ? cutBall(0.04, by + 0.02, 0.22, 0.3) : null })), fur);
  if (broken) { mesh(body, geo('ribs', () => { const l = [[sph(0.15, 14, 10), mat4(0, by, 0, 0, 0, 0, [1, 1.25, 0.85])]]; for (let i = 0; i < 4; i++) l.push([torus(0.155 - i * 0.004, 0.011, 6, 20), mat4(0, by - 0.1 + i * 0.07, 0.01, PI / 2, 0, 0)]); return merge(l); }), oily()); wires(t, body, 0.04, by + 0.02, 0.15, 0.95); }
  const head = t.joint('head', body, 0, 0.42, 0), hy = 0.185;
  const face = p => kind === 'monkey' ? (p.z > 0.07 && Math.hypot(p.x * 0.9, (p.y - hy + 0.02) * 0.9) < 0.17 ? 1 : 0) : (p.z > 0.15 && p.y < hy + 0.005 && Math.abs(p.x) < 0.13 ? 1 : 0);
  const ears = kind === 'bear' ? [1, -1].map(s => [blob(0.082, 0.082, 0.045, 4, [[0, 0, 1, -0.35, 0.3]]), mat4(s * 0.185, hy + 0.185, -0.01, 0, s * 0.25, 0)]) : kind === 'monkey' ? [1, -1].map(s => [blob(0.075, 0.09, 0.03, 4, [[0, 0, 1, -0.4, 0.3]]), mat4(s * 0.225, hy + 0.02, 0, 0, s * 0.35, 0)]) : kind === 'monster' ? [1, -1].map(s => [blob(0.05, 0.12, 0.03, 4), mat4(s * 0.24, hy + 0.15, -0.02, 0, 0, -s * 0.7)]) : [];
  furMesh(head, geo('head' + K, () => furGeo([[blob(...H.r, D + 1, H.l), mat4(0, hy, 0)], ...ears], { tint: face, cut: broken ? (kind === 'bear' ? p => Math.max(cutBall(-0.13, hy + 0.08, 0.16, 0.36)(p), cutBall(-0.2, hy + 0.23, 0, 0.12)(p)) : p => Math.max(cutBall(0.12, hy + 0.17, 0.1, 0.19)(p), cutBall(-0.14, hy - 0.05, 0.17, 0.16)(p))) : null })), skin ? furMat({ a, b, len: len * 0.6, dirt }) : fur);
  if (broken) {
    mesh(head, geo('skull' + kind, () => { const l = [[blob(H.r[0] * 0.9, H.r[1] * 0.9, H.r[2] * 0.9, 6, H.l.map(q => [q[0], q[1], q[2], q[3] * 0.85, q[4]])), mat4(0, hy, 0)]]; for (let i = 0; i < 7; i++) l.push([sph(0.011, 6, 5), mat4(-0.05 - (i % 3) * 0.055, hy + 0.2 - i * 0.022, 0.135 + (i % 2) * 0.03)]); return merge(l); }), M('metal', { color: 0x8f9298, rough: 0.7 }));
    mesh(head, geo('scar' + kind, () => merge([[tube([[-0.02, hy + 0.2, 0.11], [-0.06, hy + 0.12, 0.2], [-0.03, hy + 0.02, 0.23], [-0.09, hy - 0.06, 0.21]], 0.008, 18, 5), null], [tube([[-0.19, hy + 0.12, 0.07], [-0.17, hy, 0.15], [-0.12, hy - 0.09, 0.18]], 0.007, 14, 5), null], [torus(0.05, 0.012, 6, 16), mat4(-H.eye[0], hy + H.eye[1], H.eye[2] - 0.004)]])), wireR());
  }
  const [ex, ey, ez, er] = H.eye, ir = iris ?? (kind === 'monster' ? 0x2a7fd0 : kind === 'rabbit' ? 0x2c9a78 : 0x3a1f0d), e2 = kind === 'monster' || kind === 'rabbit' || kind === 'monkey' || broken;
  for (const s of [1, -1]) eye(t, head, s * ex, hy + ey, ez + (broken && s < 0 ? 0.004 : 0), er * (broken && s < 0 ? 1.12 : 1), { iris: ir, look: [0.02, s * 0.22], white: e2 ? 0xefe8dc : 0x1b0f08, big: e2 ? 0.6 : 0.8 });
  if (kind !== 'monster') mesh(head, geo('nose' + kind, () => blob(kind === 'bear' ? 0.042 : 0.024, kind === 'bear' ? 0.029 : 0.019, 0.022, 4)), kind === 'bear' ? black() : M('', { color: kind === 'rabbit' ? 0xb05a62 : 0x2a1510, rough: 0.3 }), 0, hy - 0.035, H.mz - 0.005);
  else { mesh(head, geo('horn', () => { const g = new THREE.ConeGeometry(0.042, 0.15, 14, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + 0.075) / 0.15, r = 1 + 0.12 * Math.sin(y * 26); p.setXYZ(i, p.getX(i) * r + y * y * 0.05, p.getY(i), p.getZ(i) * r); } g.computeVertexNormals(); return merge([[g, mat4(0.13, hy + 0.27, 0.02, 0, 0, -0.45)], [g, mat4(-0.13, hy + 0.27, 0.02, 0, PI, 0.45)]]); }), M('porcelain', { color: horns })); mesh(head, geo('mnose', () => blob(0.032, 0.026, 0.026, 4)), M('', { color: 0xff8fb0, rough: 0.35 }), 0, hy + 0.012, 0.245); }
  // mouth
  const mw = kind === 'monster' ? 0.125 : kind === 'monkey' ? 0.12 : 0.085, jz = H.mz - 0.13;
  mesh(head, geo('gum' + kind, () => blob(mw, 0.05, 0.1, 4)), dark(), 0, hy - 0.125, jz + 0.02);
  mesh(head, teethRow(kind === 'rabbit' ? 6 : 9, mw * 0.86, 0.011, kind === 'rabbit' ? 0.03 : 0.036, -1, 0.05), ivory(), 0, hy - 0.115, jz + 0.108);
  if (kind === 'rabbit') mesh(head, geo('buck', () => merge([[box(0.024, 0.055, 0.01), mat4(0.014, 0, 0)], [box(0.024, 0.055, 0.01), mat4(-0.014, 0, 0)]])), ivory(), 0, hy - 0.14, jz + 0.118);
  const jaw = t.joint('jaw', head, 0, hy - 0.125, jz - 0.05); mesh(jaw, geo('jawM' + kind, () => blob(mw * 0.95, 0.03, 0.09, 4)), dark(), 0, -0.012, 0.075); mesh(jaw, teethRow(8, mw * 0.78, 0.011, 0.032, 1, 0.05), ivory(), 0, 0.0, 0.145);
  if (broken && kind === 'bear') mesh(jaw, geo('jawS', () => merge([[torus(mw, 0.014, 6, 16, PI), mat4(0, -0.03, 0.06, PI / 2, 0, 0)], [box(0.02, 0.05, 0.05), mat4(mw, 0, 0.03)], [box(0.02, 0.05, 0.05), mat4(-mw, 0, 0.03)]])), steel()); else furMesh(jaw, geo('jawF' + K, () => furGeo([[blob(mw * 1.06, 0.042, 0.105, 4), mat4(0, -0.034, 0.066)]], { tint: () => 1 })), fur);
  if (kind === 'rabbit') for (const s of [1, -1]) {
    const e = t.joint(s > 0 ? 'earL' : 'earR', head, s * 0.085, hy + 0.2, -0.02); t.tg[s > 0 ? 'earL' : 'earR'] = [0, 0, -s * 0.18];
    if (broken && s < 0) { mesh(e, geo('earSp', () => spring(0.022, 0.3, 8, 0.005)), steel()); furMesh(e, geo('earStub', () => furGeo([[blob(0.05, 0.07, 0.028, 3), mat4(0, 0.03, 0)]], { cut: p => clamp((p.y - 0.02) / 0.09) })), fur); }
    else { furMesh(e, geo('earA', () => furGeo([[blob(0.056, 0.17, 0.026, 5, [[0, 0, 1, -0.3, 0.2]]), mat4(0, 0.15, 0)]], { tint: p => (p.z > 0.004 && Math.abs(p.x) < 0.03 ? 1 : 0) })), fur); if (broken) t.tg.earL = [0.5, 0, -0.55]; }
  }
  // limbs
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', arm = t.joint('arm' + n, body, s * 0.2, 0.33, 0), el = t.joint('el' + n, arm, 0, -0.19, 0), long = kind === 'monkey' ? 1.18 : 1; t.tg['arm' + n] = [0, 0, s * 0.35]; el.position.y *= long;
    furMesh(arm, geo('up' + K, () => furGeo([[blob(0.068, 0.125, 0.068, d), mat4(0, -0.09, 0, 0, 0, 0, [1, long, 1])]])), fur);
    if (broken && s > 0 && kind !== 'monkey') claw(el, 0, 0.02, 0, 1.05);
    else { const pawT = p => (p.z > 0.045 && p.y < -0.17 ? 1 : 0); furMesh(el, geo('fore' + kind, () => furGeo([[blob(0.064, 0.115, 0.064, d), mat4(0, -0.08, 0, 0, 0, 0, [1, long, 1])], [blob(0.076, 0.07, 0.072, d), mat4(0, -0.185 * long, 0.01)]], { tint: pawT })), fur); }
    const leg = t.joint('leg' + n, body, s * 0.115, 0, 0); furMesh(leg, geo('leg' + K, () => furGeo([[blob(0.092, 0.145, 0.092, d), mat4(0, -0.07, 0)], [blob(0.09, 0.062, 0.135, d), mat4(0, -0.18, 0.05)]], { tint: p => (p.y < -0.222 ? 1 : 0) })), fur);
    if (broken && s < 0) mesh(leg, geo('knee', () => merge([[sph(0.055, 10, 8), mat4(0, -0.05, 0.055)], [torus(0.045, 0.01, 6, 14), mat4(0, -0.05, 0.09)]])), steel());
  }
  if (kind === 'monkey') {
    mesh(body, geo('vest', () => { const g = lathe([[0.17, 0.02], [0.235, 0.1], [0.245, 0.18], [0.225, 0.28], [0.16, 0.38]], 26, 3, 1.5); g.scale(1.03, 1, 0.94); return g; }), M('leather', { color: broken ? 0xc99a50 : 0xd03030 })); for (let i = 0; i < 3; i++) mesh(body, geo('btn', () => sph(0.016, 8, 6)), brass(), 0, 0.12 + i * 0.08, 0.225 + (i === 1 ? 0.012 : 0));
    for (const n of ['L', 'R']) { const s = n === 'L' ? 1 : -1; mesh(t.j['el' + n], geo('cym', () => lathe([[0, 0.022], [0.03, 0.026], [0.045, 0.01], [0.15, -0.004], [0.152, -0.008], [0.045, 0.002], [0, 0.012]], 30, 2, 1).rotateZ(PI / 2)), brass(), -s * 0.075, -0.225, 0.02, 0, 0, s > 0 ? PI : 0); }
    mesh(head, geo('fez', () => merge([[cyl(0.062, 0.082, 0.09, 18, 3, 1), mat4(0.03, hy + 0.24, 0, 0, 0, -0.18)]])), M('cloth', { color: 0x9a1616 }));
  }
  if (broken) { t.pose({ head: [0, 0, 0.12] }); t.snap(); }
  return t;
}
export const POSE = {
  stand: { y: 0, body: [0, 0, 0], head: [0, 0, 0], armL: [0, 0, 0.35], armR: [0, 0, -0.35], elL: [-0.25, 0, 0], elR: [-0.25, 0, 0], legL: [0, 0, 0.03], legR: [0, 0, -0.03], jaw: 0 },
  sit: { y: -0.13, body: [0, 0, 0], head: [0, 0, 0], armL: [-0.35, 0, 0.35], armR: [-0.35, 0, -0.35], elL: [-0.5, 0, 0], elR: [-0.5, 0, 0], legL: [-1.45, 0, 0.35], legR: [-1.45, 0, -0.35], jaw: 0 },
  slump: { y: -0.15, body: [0.32, 0, 0.12], head: [0.6, 0.2, 0.2], armL: [-0.1, 0, 0.3], armR: [-0.1, 0, -0.2], elL: [-0.1, 0, 0], elR: [0, 0, 0], legL: [-1.5, 0, 0.45], legR: [-1.4, 0, -0.2], jaw: 0.35 },
  reach: { y: 0, body: [0.25, 0, 0], head: [-0.2, 0, 0], armL: [-1.6, 0, 0.15], armR: [-1.6, 0, -0.15], elL: [-0.25, 0, 0], elR: [-0.25, 0, 0], legL: [-0.2, 0, 0], legR: [0.25, 0, 0], jaw: 0.7 },
  up: { y: 0, body: [0, 0, 0], head: [-0.15, 0, 0], armL: [0, 0, 2.6], armR: [0, 0, -2.6], elL: [-0.3, 0, 0], elR: [-0.3, 0, 0], jaw: 0.3 },
  limp: { body: [0.5, 0, 0.2], head: [0.75, 0.1, 0.25], armL: [0.1, 0, 0.1], armR: [0.05, 0, -0.1], elL: [0, 0, 0], elR: [0, 0, 0], jaw: 0.5 },
};

// ---- porcelain doll ----
export function doll({ broken = true, dress = 0xe8dcc0, hair = 0x8a5a26, hairB = 0xc08a45 } = {}) {
  const t = new Toy('doll'), skin = M('porcelain', { color: broken ? 0xf4e6da : 0xfff0e6, rough: 1 }), cloth = M('cloth', { color: dress, side: THREE.DoubleSide }), body = t.joint('body', t.base, 0, 0.4, 0), hi = Q.shells > 6;
  mesh(body, geo('dress', () => { const g = lathe([[0.075, 0.36], [0.1, 0.3], [0.105, 0.2], [0.085, 0.11], [0.12, 0.05], [0.19, -0.06], [0.245, -0.17], [0.235, -0.175], [0.1, 0]], 56, 4, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = clamp((0.12 - y) / 0.28), a = Math.atan2(p.getZ(i), p.getX(i)), r = 1 + k * 0.1 * Math.sin(a * 13) + k * 0.05 * Math.sin(a * 5 + 1); p.setXYZ(i, p.getX(i) * r, y + k * 0.02 * Math.sin(a * 13 + 2), p.getZ(i) * r * 0.9); } g.computeVertexNormals(); return g; }), cloth);
  mesh(body, geo('sash', () => torus(0.09, 0.016, 8, 26).rotateX(PI / 2).scale(1, 1.6, 0.92)), M('cloth', { color: broken ? 0x6a1f22 : 0xd04a6a }), 0, 0.115, 0); mesh(body, geo('collar', () => lathe([[0.03, 0.375], [0.075, 0.372], [0.115, 0.335], [0.11, 0.33], [0.03, 0.36]], 30, 3, 1)), M('cloth', { color: 0xf6efe0, side: THREE.DoubleSide }));
  const head = t.joint('head', body, 0, 0.375, 0), hy = 0.165;
  mesh(head, geo('dhead', () => merge([[blob(0.145, 0.168, 0.145, 9, [[0, -0.12, 1, 0.09, 0.008], [0.62, -0.32, 0.8, 0.07, 0.06], [-0.62, -0.32, 0.8, 0.07, 0.06], [0, -0.75, 0.62, 0.06, 0.03], [0.42, 0.12, 0.9, -0.09, 0.02], [-0.42, 0.12, 0.9, -0.09, 0.02]]), mat4(0, hy, 0)], [cyl(0.045, 0.055, 0.08, 14), mat4(0, 0.01, 0)]])), skin);
  for (const s of [1, -1]) { eye(t, head, s * 0.056, hy + 0.018, 0.114, 0.029, { iris: 0x4a86b8, look: [0, s * 0.12], big: 0.68 }); mesh(head, geo('lid', () => new THREE.SphereGeometry(0.0315, 16, 6, 0, PI * 2, 0, 1.1)), skin, s * 0.056, hy + 0.018, 0.111, 0.28, 0, 0); mesh(head, geo('lash', () => merge(Array.from({ length: 7 }, (_, i) => [new THREE.ConeGeometry(0.0016, 0.017, 4), mat4((i - 3) * 0.0065, 0.018 - Math.abs(i - 3) * 0.0012, 0.026, 0.9, 0, -(i - 3) * 0.16)]))), black(), s * 0.056, hy + 0.012, 0.114); mesh(head, geo('blush', () => sph(1, 12, 8)), M('', { color: 0xd98a80, rough: 0.5, transparent: true, opacity: 0.45 }), s * 0.078, hy - 0.04, 0.108, 0, s * 0.5, 0, [0.026, 0.021, 0.008]); }
  mesh(head, geo('dgum', () => blob(0.032, 0.026, 0.02, 3)), dark(), 0, hy - 0.076, 0.118); mesh(head, teethRow(6, 0.022, 0.005, 0.014, -1, 0.004), ivory(), 0, hy - 0.066, 0.135); mesh(head, geo('lipU', () => torus(0.02, 0.0062, 6, 12, PI).scale(1.2, 0.5, 1)), M('', { color: 0xa01c22, rough: 0.25 }), 0, hy - 0.07, 0.139);
  const jaw = t.joint('jaw', head, 0, hy - 0.06, 0.06); mesh(jaw, geo('dchin', () => blob(0.044, 0.026, 0.036, 5)), skin, 0, -0.036, 0.048); mesh(jaw, geo('lipL', () => torus(0.018, 0.0066, 6, 12, PI).scale(1.1, 0.55, 1)), M('', { color: 0xa01c22, rough: 0.25 }), 0, -0.015, 0.08, 0, 0, PI);
  if (broken) mesh(head, geo('crackhole', () => { const s = new THREE.Shape(); [[-0.006, 0.036], [0.012, 0.026], [0.018, 0.008], [0.032, 0.002], [0.022, -0.016], [0.01, -0.02], [0.004, -0.04], [-0.012, -0.03], [-0.016, -0.012], [-0.027, -0.004], [-0.02, 0.016]].forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return new THREE.ShapeGeometry(s); }), new THREE.MeshBasicMaterial({ color: 0x020101, side: THREE.DoubleSide }), -0.052, hy + 0.088, 0.1235, -0.5, -0.4, 0.3);
  const hm = furMat({ a: hair, b: hairB, len: 0.022, dirt: broken ? 0.5 : 0 }), open = p => clamp((p.z - 0.035 - Math.max(0, p.y - hy - 0.075) * 1.1) / 0.09) * (p.y < hy + 0.125 ? 1 : 0);
  furMesh(head, geo('dhair' + hi, () => { const l = [[blob(0.162, 0.176, 0.162, hi ? 7 : 5), mat4(0, hy + 0.014, -0.012)]]; for (let i = 0; i < 11; i++) { const a = PI * 0.3 + (i / 10) * PI * 1.4; for (let k = 0; k < 2; k++) l.push([blob(0.036, 0.05, 0.036, 3), mat4(Math.sin(a) * 0.158 * 1.02, hy - 0.05 - k * 0.062, Math.cos(a) * 0.15 - 0.01, 0, 0, 0)]); } return furGeo(l, { uv: 7, tint: p => (Math.sin(p.x * 60) + Math.sin(p.y * 90) > 0.6 ? 1 : 0), cut: p => (p.y > hy - 0.03 ? open(p) : Math.abs(p.x) < 0.121 ? clamp((p.z - 0.01) / 0.05) : 0) }); }), hm);
  mesh(head, geo('bow', () => merge([[blob(0.05, 0.034, 0.016, 4), mat4(0.045, 0, 0, 0, 0, 0.3)], [blob(0.05, 0.034, 0.016, 4), mat4(-0.045, 0, 0, 0, 0, -0.3)], [sph(0.017, 8, 6), null]])), M('cloth', { color: broken ? 0x6a1f22 : 0xd04a6a }), 0.07, hy + 0.17, 0.05, -0.3, 0.2, -0.3);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', arm = t.joint('arm' + n, body, s * 0.105, 0.315, 0), el = t.joint('el' + n, arm, 0, -0.145, 0); t.tg['arm' + n] = [0, 0, s * 0.25];
    mesh(arm, geo('puff', () => blob(0.052, 0.05, 0.052, 5)), cloth, 0, -0.02, 0); mesh(arm, geo('darm', () => merge([[cyl(0.022, 0.019, 0.11, 12), mat4(0, -0.085, 0)], [sph(0.023, 10, 8), mat4(0, -0.145, 0)]])), skin);
    if (broken && s > 0) { mesh(el, geo('armw', () => merge(Array.from({ length: 6 }, (_, i) => [tube([[0, 0, 0], [(i - 2.5) * 0.008, -0.05, 0.01 * (i % 3)], [(i - 2.5) * 0.017, -0.1 - (i % 3) * 0.02, 0.02 * (i % 2)]], 0.0025, 10, 4), null]))), wireR()); }
    else mesh(el, geo('dfore', () => { const l = [[cyl(0.0195, 0.0145, 0.12, 12), mat4(0, -0.065, 0)], [blob(0.019, 0.026, 0.012, 4), mat4(0, -0.142, 0.002)]]; for (let i = 0; i < 4; i++) l.push([cyl(0.0046, 0.0036, 0.036, 6), mat4((i - 1.5) * 0.0092, -0.178, 0.006, -0.25, 0, 0)]); l.push([cyl(0.0046, 0.0036, 0.028, 6), mat4(s * -0.022, -0.148, 0.01, -0.3, 0, -s * 0.6)]); return merge(l); }), skin);
    const leg = t.joint('leg' + n, body, s * 0.052, -0.06, 0); mesh(leg, geo('dleg', () => merge([[cyl(0.032, 0.026, 0.14, 12), mat4(0, -0.07, 0)], [sph(0.028, 10, 8), mat4(0, -0.14, 0)], [cyl(0.026, 0.02, 0.13, 12), mat4(0, -0.21, 0)]])), skin); mesh(leg, geo('sock', () => lathe([[0.0225, -0.31], [0.0235, -0.24], [0.034, -0.228], [0.0235, -0.222]], 16, 2, 1)), M('cloth', { color: 0xf2ead8 }));
    mesh(leg, geo('shoe', () => merge([[blob(0.032, 0.024, 0.052, 4, [[0, -1, 0, -0.3, 0.3]]), mat4(0, -0.318, 0.02)], [torus(0.026, 0.0048, 5, 14), mat4(0, -0.297, 0.006, PI / 2 - 0.3)]])), M('leather', { color: 0xc23030, rough: 0.6 }));
  }
  return t;
}

// ---- jester ----
const harl = () => geo('harl', () => canvasTex(256, 256, (x, w) => { const c = ['#a3262b', '#27418a', '#d2a02c', '#27418a']; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.fillStyle = c[(i + j) % 4]; const px = i * 64 + (j % 2) * 32, py = j * 32; for (const o of [0, -256]) { x.beginPath(); x.moveTo(px + o + 32, py - 32); x.lineTo(px + o + 64, py); x.lineTo(px + o + 32, py + 32); x.lineTo(px + o, py); x.fill(); } } x.globalAlpha = 0.18; x.fillStyle = '#1a0d05'; for (let i = 0; i < 160; i++) x.fillRect(rand(w), rand(w), rand(3, 26), rand(1, 5)); }));
const harlMat = () => geo('harlM', () => { const b = M('cloth', {}).clone(), m = harl(); m.wrapS = m.wrapT = THREE.RepeatWrapping; b.map = m; b.side = THREE.DoubleSide; return b; });
const plain = c => M('cloth', { color: c, side: THREE.DoubleSide });
function jesterHead(t, head) {
  const face = M('porcelain', { color: 0xffffff }), hy = 0.15, red = M('', { color: 0xb01218, rough: 0.3 });
  mesh(head, geo('jface', () => blob(0.14, 0.165, 0.135, 8, [[0, -0.85, 0.5, 0.18, 0.03], [0.62, -0.2, 0.75, 0.13, 0.05], [-0.62, -0.2, 0.75, 0.13, 0.05], [0.4, 0.25, 0.9, -0.1, 0.02], [-0.4, 0.25, 0.9, -0.1, 0.02]]).translate(0, hy, 0)), face); mesh(head, geo('jnose', () => sph(0.033, 14, 10)), red, 0, hy - 0.005, 0.152);
  for (const s of [1, -1]) { mesh(head, geo('jdia', () => { const h = new THREE.Shape(); h.moveTo(0, 0.072); h.quadraticCurveTo(0.008, 0.01, 0.03, 0); h.quadraticCurveTo(0.008, -0.01, 0, -0.075); h.quadraticCurveTo(-0.008, -0.01, -0.03, 0); h.quadraticCurveTo(-0.008, 0.01, 0, 0.072); return new THREE.ShapeGeometry(h, 6); }), M('', { color: 0x8a0f14, rough: 0.5, side: THREE.DoubleSide }), s * 0.056, hy + 0.045, 0.128, -0.12, s * 0.35, 0); eye(t, head, s * 0.056, hy + 0.045, 0.108, 0.027, { iris: 0xd0a020, look: [0, s * 0.15], big: 0.5 }); mesh(head, geo('jcheek', () => sph(1, 12, 8)), M('', { color: 0xc84040, rough: 0.5, transparent: true, opacity: 0.6 }), s * 0.095, hy - 0.035, 0.112, 0, s * 0.6, 0, [0.03, 0.03, 0.008]); }
  mesh(head, geo('jmouth', () => blob(0.075, 0.036, 0.03, 5, [[1, 0.8, 0, 0.35, 0.08], [-1, 0.8, 0, 0.35, 0.08]])), dark(), 0, hy - 0.072, 0.112); mesh(head, geo('jlip', () => tube([[-0.088, hy - 0.035, 0.105], [-0.045, hy - 0.062, 0.143], [0, hy - 0.066, 0.153], [0.045, hy - 0.062, 0.143], [0.088, hy - 0.035, 0.105]], 0.0085, 22, 7)), red); mesh(head, teethRow(11, 0.06, 0.0085, 0.026, -1, 0.028), ivory(), 0, hy - 0.069, 0.148);
  const jaw = t.joint('jaw', head, 0, hy - 0.06, 0.03); mesh(jaw, geo('jchin', () => blob(0.072, 0.036, 0.058, 5, [[0, -0.7, 0.7, 0.35, 0.1]])), face, 0, -0.057, 0.068); mesh(jaw, geo('jlipL', () => tube([[-0.066, -0.026, 0.094], [0, -0.044, 0.132], [0.066, -0.026, 0.094]], 0.0085, 16, 7)), red); mesh(jaw, teethRow(9, 0.05, 0.008, 0.02, 1, 0.022), ivory(), 0, -0.034, 0.122);
  const cols = [0xa3262b, 0x27418a, 0xc99a2a]; [[0.0, 0.3, -1], [1, 0.12, 0], [-1, 0.12, 0]].forEach(([dx, up, dz], i) => {
    const pts = [[dx * 0.03, hy + 0.09, dz * 0.03], [dx * 0.11, hy + 0.23 + up * 0.3, dz * 0.1], [dx * 0.24, hy + 0.23 + up * 0.2, dz * 0.22 - 0.01], [dx * 0.29, hy + 0.09, dz * 0.28]];
    mesh(head, geo('hat' + i, () => { const g = tube(pts, 0.085, 22, 14, 3), p = g.attributes.position, c = new THREE.CatmullRomCurve3(pts.map(q => V(...q))); for (let r = 0; r <= 22; r++) { const o = c.getPointAt(r / 22), k = 1.12 * (1 - r / 22) ** 0.75 + 0.1; for (let q = 0; q <= 14; q++) { const n = r * 15 + q; p.setXYZ(n, o.x + (p.getX(n) - o.x) * k, o.y + (p.getY(n) - o.y) * k, o.z + (p.getZ(n) - o.z) * k); } } g.computeVertexNormals(); return g; }), plain(cols[i])); mesh(head, geo('bell', () => sph(0.026, 12, 10)), brass(), ...pts[3]);
  });
  mesh(head, geo('band', () => torus(0.136, 0.018, 8, 28).rotateX(PI / 2 - 0.12).translate(0, hy + 0.088, -0.004)), plain(0xc99a2a));
}
const ruff = () => geo('ruff', () => { const g = new THREE.RingGeometry(0.05, 0.19, 90, 3).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, Math.sin(a * 16) * 0.03 * (r / 0.19) - (r - 0.05) * 0.2); } g.computeVertexNormals(); return g; });
export function jester() {
  const t = new Toy('jester'), body = t.joint('body', t.base, 0, 0.52, 0), hm = harlMat(), white = plain(0xe8e0cc);
  mesh(body, geo('jtorso', () => { const g = lathe([[0.02, 0.36], [0.09, 0.34], [0.125, 0.26], [0.1, 0.12], [0.105, 0.04], [0.16, -0.05], [0.15, -0.055], [0.09, 0.02]], 24, 2, 1.4), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.03) p.setY(i, p.getY(i) - 0.05 * Math.abs(Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 4))); g.computeVertexNormals(); return g; }), hm); mesh(body, geo('jspine', () => spring(0.028, 0.16, 6, 0.007)), steel(), 0, 0.3, 0); mesh(body, ruff(), white, 0, 0.4, 0);
  const head = t.joint('head', body, 0, 0.44, 0); jesterHead(t, head);
  for (const s of [1, -1]) {
    const n = s > 0 ? 'L' : 'R', arm = t.joint('arm' + n, body, s * 0.125, 0.3, 0), el = t.joint('el' + n, arm, 0, -0.21, 0), leg = t.joint('leg' + n, body, s * 0.06, -0.02, 0), kn = t.joint('kn' + n, leg, 0, -0.24, 0); t.tg['arm' + n] = [0, 0, s * 0.35];
    mesh(arm, geo('jarm', () => merge([[cyl(0.036, 0.042, 0.15, 12, 1, 1, true), mat4(0, -0.08, 0)]])), plain(s > 0 ? 0xa3262b : 0x27418a)); mesh(arm, geo('jsp', () => spring(0.017, 0.07, 4, 0.004).translate(0, -0.225, 0)), steel());
    mesh(el, geo('jfore', () => merge([[cyl(0.015, 0.013, 0.16, 8), mat4(0, -0.09, 0)], [sph(0.022, 8, 6), null]])), M('wood', { color: 0xc89a60 })); mesh(el, geo('jglove', () => { const l = [[blob(0.035, 0.04, 0.02, 4), mat4(0, -0.2, 0)], [torus(0.027, 0.011, 6, 14), mat4(0, -0.165, 0, PI / 2)]]; for (let i = 0; i < 4; i++) l.push([cyl(0.0095, 0.008, 0.075, 7), mat4((i - 1.5) * 0.019, -0.262, 0.01, -0.35, 0, (i - 1.5) * 0.12)]); l.push([cyl(0.009, 0.008, 0.055, 7), mat4(-s * 0.042, -0.21, 0.014, -0.3, 0, -s * 0.8)]); return merge(l); }), white);
    mesh(leg, geo('jleg', () => cyl(0.052, 0.045, 0.2, 14, 1.4, 1, true).translate(0, -0.1, 0)), hm); mesh(leg, geo('jsp2', () => spring(0.019, 0.08, 4, 0.0045).translate(0, -0.265, 0)), steel()); mesh(kn, geo('jshin', () => merge([[cyl(0.016, 0.014, 0.22, 8), mat4(0, -0.12, 0)]])), M('wood', { color: 0xc89a60 }));
    mesh(kn, geo('jshoe', () => { const g = tube([[0, -0.225, -0.04], [0, -0.23, 0.05], [0, -0.22, 0.13], [0, -0.17, 0.17], [0, -0.14, 0.14]], 0.03, 18, 10, 2); return g; }), plain(s > 0 ? 0x27418a : 0xa3262b)); mesh(kn, geo('bell', () => sph(0.026, 12, 10)), brass(), 0, -0.13, 0.13, 0, 0, 0, 0.7);
  }
  return t;
}

// ---- jack-in-the-box ----
export function jack() {
  const t = new Toy('jack'), B = 0.5, side = i => geo('jbs' + i, () => { const m = M('wood', {}).clone(); m.map = canvasTex(256, 256, (x) => { x.fillStyle = ['#8f2323', '#234a86', '#b8882a', '#2f6e45'][i]; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#e8d6a0'; x.lineWidth = 12; x.strokeRect(14, 14, 228, 228); x.fillStyle = '#e8d6a0'; x.font = '150px "Luckiest Guy", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★?★!'[i], 128, 140); x.globalAlpha = 0.35; x.fillStyle = '#1d1008'; for (let k = 0; k < 240; k++) x.fillRect(rand(256), rand(256), rand(1, 34), rand(1, 3)); }); return m; });
  for (let i = 0; i < 4; i++) { const g = group(t.base); g.rotation.y = i * PI / 2; mesh(g, geo('jbp', () => new THREE.BoxGeometry(B, B, 0.03)), side(i), 0, B / 2, B / 2 - 0.015); }
  mesh(t.base, geo('jbf', () => box(B, 0.03, B, 2)), M('wood', {}), 0, 0.015, 0); const lid = t.joint('lid', t.base, 0, B, -B / 2); mesh(lid, geo('jbl', () => new THREE.BoxGeometry(B + 0.02, 0.03, B + 0.02)), side(0), 0, 0.015, B / 2); mesh(t.base, geo('jcrank', () => merge([[cyl(0.012, 0.012, 0.12, 8), mat4(0.06, 0, 0, 0, 0, PI / 2)], [cyl(0.012, 0.012, 0.1, 8), mat4(0.115, 0.05, 0)], [sph(0.025, 10, 8), mat4(0.15, 0.1, 0)]])), steel(), B / 2, B * 0.5, 0);
  const sp = mesh(t.base, geo('jspr', () => spring(0.13, 1, 9, 0.012, 130)), steel(), 0, 0.03, 0), slv = mesh(t.base, geo('jslv', () => { const p = []; for (let i = 0; i <= 26; i++) p.push([i % 2 ? 0.125 : 0.095, i / 26]); return lathe(p, 22, 3, 4); }), harlMat(), 0, 0.03, 0), head = t.joint('head', t.base, 0, 0.3, 0); mesh(head, ruff(), plain(0xe8e0cc), 0, 0.02, 0); jesterHead(t, head);
  sp.userData.keep = slv.userData.keep = true; t.ext = 0; t.extT = 0; t.vel = 0; t.tick = dt => { dt = Math.min(dt, 0.033); t.vel += ((t.extT - t.ext) * 190 - t.vel * 7) * dt; t.ext += t.vel * dt; const h = 0.12 + Math.max(0, t.ext) * 0.95; sp.scale.y = slv.scale.y = h; const sw = t.vel * 0.03; head.position.set(Math.sin(t.t * 7) * 0.05 * t.ext, 0.03 + h, clamp(t.ext, 0, 1.4) * 0.18); sp.rotation.x = slv.rotation.x = Math.atan2(head.position.z, h); head.scale.setScalar(0.92 + clamp(t.ext) * 0.5); head.rotation.z += sw * 0.1; head.visible = sp.visible = slv.visible = t.ext > 0.02; }; t.tick(0.001); return t;
}

// ---- wooden string puppet ----
export function puppet() {
  const t = new Toy('puppet'), w = M('wood', { color: 0xf0c890 }), w2 = M('wood', { color: 0x9a6a40 }), body = t.joint('body', t.base, 0, 0.5, 0), shirt = plain(0x5a6b52);
  mesh(body, geo('ptorso', () => merge([[blob(0.1, 0.15, 0.075, 5), mat4(0, 0.16, 0)], [blob(0.085, 0.07, 0.07, 4), mat4(0, -0.01, 0)]])), w); mesh(body, geo('pshirt', () => { const g = lathe([[0.05, 0.31], [0.12, 0.28], [0.13, 0.16], [0.14, 0.02], [0.135, 0.02], [0.1, 0.2]], 24, 3, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.08) p.setY(i, p.getY(i) - 0.07 * Math.abs(Math.sin(i * 2.3))); g.scale(1, 1, 0.8); g.computeVertexNormals(); return g; }), shirt);
  const head = t.joint('head', body, 0, 0.36, 0), hy = 0.12; mesh(head, geo('phead', () => merge([[blob(0.11, 0.135, 0.11, 7, [[0.4, 0.15, 0.9, -0.12, 0.03], [-0.4, 0.15, 0.9, -0.12, 0.03]]), mat4(0, hy, 0)], [cyl(0.009, 0.022, 0.13, 10), mat4(0, hy, 0.165, PI / 2 - 0.1, 0, 0)], [cyl(0.03, 0.03, 0.07, 10), mat4(0, -0.02, 0)]])), w);
  for (const s of [1, -1]) { eye(t, head, s * 0.045, hy + 0.028, 0.086, 0.029, { iris: 0x101010, big: 0.32, look: [0, s * 0.15] }); mesh(head, geo('blushP', () => cyl(0.021, 0.021, 0.004, 14).rotateX(PI / 2)), M('', { color: 0xa83028, rough: 0.6 }), s * 0.066, hy - 0.022, 0.0875, 0, s * 0.62, 0); mesh(head, geo('brow', () => box(0.05, 0.01, 0.01)), w2, s * 0.047, hy + 0.068, 0.102, 0, s * 0.35, s * 0.4); }
  mesh(head, geo('pmouth', () => box(0.072, 0.05, 0.03)), dark(), 0, hy - 0.076, 0.07); mesh(head, teethRow(7, 0.03, 0.0062, 0.018, -1, 0.004), ivory(), 0, hy - 0.052, 0.094); const jaw = t.joint('jaw', head, 0, hy - 0.05, 0.02); mesh(jaw, geo('pjaw', () => merge([[box(0.066, 0.05, 0.075, 4), mat4(0, -0.042, 0.055)]])), w); mesh(jaw, teethRow(7, 0.026, 0.006, 0.016, 1, 0.003), ivory(), 0, -0.014, 0.084);
  mesh(head, geo('phair', () => merge(Array.from({ length: 40 }, (_, i) => { const a = i * 2.4, r = 0.03 + (i / 40) * 0.075; return [new THREE.ConeGeometry(0.006, 0.09, 4), mat4(Math.cos(a) * r, hy + 0.15 - r * 0.6, Math.sin(a) * r - 0.02, Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9)]; }))), M('burlap', { color: 0x402515 }));
  const L = (p, n, x, y, l, l2, foot, s) => { const u = t.joint(n, p, x, y, 0), k = t.joint((foot ? 'kn' : 'el') + n.slice(-1), u, 0, -l, 0); mesh(u, geo('pl' + l, () => merge([[cyl(0.025, 0.02, l * 0.86, 10), mat4(0, -l / 2, 0)], [sph(0.027, 10, 8), null]])), w); mesh(k, geo('pk' + l2 + foot, () => merge([[sph(0.024, 10, 8), null], [cyl(0.021, 0.016, l2 * 0.86, 10), mat4(0, -l2 / 2, 0)], foot ? [blob(0.03, 0.022, 0.06, 4), mat4(0, -l2, 0.03)] : [blob(0.024, 0.034, 0.014, 4), mat4(0, -l2 - 0.02, 0)], ...(foot ? [] : [0, 1, 2, 3].map(i => [cyl(0.006, 0.005, 0.05, 5), mat4((i - 1.5) * 0.012, -l2 - 0.068, 0.006, -0.2)]))])), w); return k; };
  for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R'; L(body, 'arm' + n, s * 0.12, 0.26, 0.17, 0.15, false, s); t.tg['arm' + n] = [0, 0, s * 0.2]; L(body, 'leg' + n, s * 0.05, -0.05, 0.21, 0.2, true, s); }
  t.strings = group(t.root, 0, 0, 0); const line = M('', { color: 0xb8ad98, rough: 1 }); for (const [x, y, z] of [[0, 1.1, 0], [0.28, 0.75, 0.05], [-0.28, 0.75, 0.05], [0.06, 0.3, 0.06], [-0.06, 0.3, 0.06]]) mesh(t.strings, geo('str', () => cyl(0.0022, 0.0022, 4, 4)), line, x, y + 2, z).castShadow = false; return t;
}

// ---- my own: a bear's head that walks on metal legs ----
export function scuttler() {
  const t = plush('bear', { broken: true, a: 0x7d5a3a, b: 0xb08c5c }), keep = t.j.head, legs = []; t.name = 'scuttler'; const b = t.j.body; for (const c of [...b.children]) if (c !== keep) b.remove(c); for (const n of ['armL', 'armR', 'elL', 'elR', 'legL', 'legR']) delete t.tg[n]; b.position.y = 0.2; keep.position.set(0, 0.0, 0.02); t.guts = null;
  mesh(b, geo('hub', () => merge([[sph(0.12, 14, 10), mat4(0, 0, -0.02, 0, 0, 0, [1, 0.6, 1])], [torus(0.12, 0.014, 6, 20), mat4(0, 0, -0.02, PI / 2)], [torus(0.09, 0.012, 6, 20), mat4(0, 0.05, -0.02, PI / 2)]])), oily());
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, k = i % 3, g = group(b, s * 0.1, 0, (k - 1) * 0.08), a = group(g), c = group(a, s * 0.3, 0.2, 0); g.rotation.y = -s * (k - 1) * 0.6; mesh(a, geo('sl1' + s, () => merge([[cyl(0.014, 0.011, 0.37, 7), mat4(s * 0.15, 0.1, 0, 0, 0, -s * 0.98)], [sph(0.021, 8, 6), mat4(s * 0.3, 0.2, 0)]])), steel()); mesh(c, geo('sl2' + s, () => merge([[cyl(0.011, 0.003, 0.48, 7), mat4(s * 0.09, -0.21, 0, 0, 0, s * 0.4)]])), steel()); legs.push([g, a, i, s, g.rotation.y]); for (const q of [a, c]) for (const m of q.children) m.userData.keep = true; }
  t.tick = () => { for (const [g, a, i, s, y] of legs) { const ph = t.gait * 9 + (i % 2) * PI + (i > 2 ? PI : 0); g.rotation.y = y + Math.sin(ph) * 0.32; a.rotation.z = s * Math.max(0, Math.cos(ph)) * 0.32 + (t.curl || 0) * s * -0.9; } }; return t;
}

// ---- my own: tin robot ----
export function robot({ color = 0x3f8f96 } = {}) {
  const t = new Toy('robot'), p = M('rustpaint', { color }), r2 = M('rustpaint', { color: 0xc04a30 }), body = t.joint('body', t.base, 0, 0.36, 0);
  mesh(body, geo('rbody', () => merge([[box(0.32, 0.34, 0.22, 2), mat4(0, 0.17, 0)], [box(0.26, 0.05, 0.18, 2), mat4(0, -0.02, 0)]])), p); mesh(body, geo('rdial', () => merge([[cyl(0.06, 0.06, 0.02, 20), mat4(-0.06, 0.22, 0.11, PI / 2)], [box(0.1, 0.06, 0.02), mat4(0.08, 0.24, 0.11)], [cyl(0.014, 0.014, 0.03, 10), mat4(0.05, 0.12, 0.115, PI / 2)], [cyl(0.014, 0.014, 0.03, 10), mat4(0.1, 0.12, 0.115, PI / 2)]])), M('metal', { color: 0xd8c890 }));
  const key = mesh(body, geo('rkey', () => merge([[cyl(0.012, 0.012, 0.1, 8), mat4(0, 0, -0.05, PI / 2)], [torus(0.035, 0.01, 6, 14), mat4(0.035, 0, -0.11)], [torus(0.035, 0.01, 6, 14), mat4(-0.035, 0, -0.11)]])), brass(), 0, 0.2, -0.11); const head = t.joint('head', body, 0, 0.36, 0);
  mesh(head, geo('rhead', () => merge([[box(0.24, 0.2, 0.2, 2), mat4(0, 0.13, 0)], [cyl(0.05, 0.05, 0.05, 12), mat4(0, 0.01, 0)]])), p); mesh(head, geo('rant', () => merge([[cyl(0.006, 0.006, 0.12, 6), mat4(0, 0.29, 0)], [sph(0.022, 10, 8), mat4(0, 0.36, 0)], [cyl(0.03, 0.03, 0.04, 12), mat4(0.14, 0.13, 0, 0, 0, PI / 2)], [cyl(0.03, 0.03, 0.04, 12), mat4(-0.14, 0.13, 0, 0, 0, PI / 2)]])), r2); for (const s of [1, -1]) eye(t, head, s * 0.056, 0.155, 0.095, 0.034, { iris: 0xf0c040, white: 0x303030, big: 0.7 });
  mesh(head, geo('rmouth', () => box(0.14, 0.05, 0.01)), dark(), 0, 0.075, 0.1); mesh(head, teethRow(8, 0.055, 0.009, 0.026, -1, 0), steel(), 0, 0.09, 0.105); const jaw = t.joint('jaw', head, 0, 0.06, 0.0); mesh(jaw, geo('rjaw', () => box(0.16, 0.03, 0.1, 2)), r2, 0, -0.012, 0.06); mesh(jaw, teethRow(8, 0.055, 0.009, 0.024, 1, 0), steel(), 0, 0.008, 0.105);
  for (const s of [1, -1]) { const n = s > 0 ? 'L' : 'R', arm = t.joint('arm' + n, body, s * 0.19, 0.29, 0), el = t.joint('el' + n, arm, 0, -0.17, 0), leg = t.joint('leg' + n, body, s * 0.08, -0.03, 0); mesh(arm, geo('rarm', () => merge([[sph(0.04, 10, 8), null], ...Array.from({ length: 6 }, (_, i) => [torus(0.026, 0.01, 6, 12), mat4(0, -0.04 - i * 0.024, 0, PI / 2)])])), steel()); mesh(el, geo('rfore', () => merge([[cyl(0.036, 0.042, 0.13, 12), mat4(0, -0.07, 0)]])), p); mesh(el, geo('rclaw', () => merge([[torus(0.04, 0.013, 6, 14, PI * 1.45), mat4(0, -0.17, 0, 0, 0, -PI * 0.225 + PI)]])), r2); mesh(leg, geo('rleg', () => merge([[box(0.09, 0.24, 0.1, 2), mat4(0, -0.14, 0)]])), p); mesh(leg, geo('rfoot', () => box(0.12, 0.07, 0.19, 2)), r2, 0, -0.295, 0.03); }
  key.userData.keep = true; t.tick = dt => { key.rotation.z += dt * (t.shake ? 9 : 0); }; return t;
}
