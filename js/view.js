// What you hold: the phone in your right hand, and the left hand that reaches out to touch things.
import { THREE, V, box, cyl, sph, blob, merge, mat4, mesh, group, canvasTex, clamp, damp, lerp, smooth } from './gfx.js';
import { FONT } from './kit.js';
import { phoneHand, palmSkin, nail, sleeve } from './hand.js';
const PI = Math.PI;

function rounded(w, h, r, d) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2); }
const cap = (r1, r2, l) => merge([[cyl(r2, r1, l, 20), mat4(0, l / 2, 0)], [sph(r2, 20, 14), mat4(0, l, 0)], [sph(r1, 20, 14), null]]);
// the open left hand: fingers point along +y, palm faces +z
function hand(parent, skin, side) {
  const g = group(parent), f = [], sk = skin.clone(); sk.vertexColors = true; const pm = palmSkin(side); mesh(g, pm.g, sk); nail(g, [pm.tip[0] + side * 0.0026, pm.tip[1] + 0.001, pm.tip[2] - 0.0071], pm.dir, [side * 0.35, 0, -1], 0.0062, 0.0052);
  for (let i = 0; i < 4; i++) { const len = [0.036, 0.041, 0.038, 0.029][i], a = group(g, side * (0.029 - i * 0.0192), 0.086 - Math.abs(i - 1.2) * 0.004, 0); a.rotation.z = -side * (1.2 - i) * 0.07; mesh(a, cap(0.0098, 0.0088, len), skin); const b = group(a, 0, len, 0); mesh(b, cap(0.0088, 0.0078, len * 0.68), skin); const c = group(b, 0, len * 0.68, 0); mesh(c, cap(0.0078, 0.0066, len * 0.5), skin); nail(c, [0, len * 0.46, -0.0063], [0, 1, 0.12], [0, 0, -1], 0.0053, 0.0044); f.push([a, b, c]); }
  return { g, f };
}

export class View {
  constructor() {
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1, 0.01, 5); this.hemi = new THREE.HemisphereLight(0xfff4e4, 0x6a5a50, 1); this.key = new THREE.DirectionalLight(0xffffff, 1); this.key.position.set(0.4, 0.8, 0.5); this.scr = new THREE.PointLight(0xa8c8ff, 0, 0.6, 1.2); s.add(this.hemi, this.key, this.scr);
    const skin = new THREE.MeshStandardMaterial({ color: 0xb98362, roughness: 0.62 }), cloth = new THREE.MeshStandardMaterial({ color: 0x1c2740, roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.3 });
    const p = this.phone = group(s); mesh(p, rounded(0.074, 0.154, 0.01, 0.0085), dark); this.cv = document.createElement('canvas'); this.cv.width = 300; this.cv.height = 640; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.scrM = new THREE.MeshBasicMaterial({ map: this.tex }); const sg = new THREE.PlaneGeometry(0.067, 0.143); mesh(p, sg, this.scrM, 0, 0, 0.0056);
    this.grip = phoneHand(p, skin, cloth);
    const L = this.left = group(s); const hl = this.hl = hand(L, skin, -1); hl.g.rotation.set(-0.85, PI, 0); hl.f.forEach(([a, b, c]) => { a.rotation.x = 0.16; b.rotation.x = 0.2; c.rotation.x = 0.12; }); sleeve(hl.g, cloth, [0, -0.036, 0], [0, -1, 0]); L.visible = false;
    this.reach = 0; this.rub = 0; this.up = 0; this.upT = 1; this.t = 0; this.mode = 'home'; this.time = '11:58'; this.sway = V(); this.lit = 1; this.torch = 0; this.draw();
  }
  resize(asp) { this.asp = asp; this.cam.aspect = asp; this.cam.fov = asp < 0.8 ? 62 : 50; this.cam.updateProjectionMatrix(); }
  // home | ring | call | nosignal | dead
  screen(mode, time) { this.mode = mode; if (time) this.time = time; this.draw(); }
  draw() {
    const x = this.cv.getContext('2d'), w = 300, h = 640, m = this.mode; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const g = x.createLinearGradient(0, 0, 0, h); if (m === 'nosignal') { g.addColorStop(0, '#0d1420'); g.addColorStop(1, '#05070c'); } else if (m === 'dead') { g.addColorStop(0, '#000'); g.addColorStop(1, '#000'); } else { g.addColorStop(0, '#1d3b5e'); g.addColorStop(1, '#0a1422'); } x.fillStyle = g; x.fillRect(0, 0, w, h); if (m === 'dead') { this.tex.needsUpdate = true; return; }
    x.fillStyle = '#e8eef6'; x.font = `600 26px ${FONT}`; x.textAlign = 'left'; x.fillText(this.time, 22, 40); x.strokeStyle = '#e8eef6'; x.lineWidth = 3; x.strokeRect(238, 21, 38, 19); x.fillRect(277, 26, 4, 9); x.fillStyle = m === 'nosignal' ? '#ff5a48' : '#7be08a'; x.fillRect(242, 25, m === 'nosignal' ? 10 : 26, 11); x.textAlign = 'center';
    if (m === 'ring' || m === 'call') { x.fillStyle = '#fff'; x.font = `800 54px ${FONT}`; x.fillText('Supervisor', 150, 122); x.font = `600 32px ${FONT}`; x.fillStyle = '#b8c8da'; x.fillText(m === 'ring' ? 'is calling...' : 'On the phone', 150, 166); x.fillStyle = '#35506e'; x.beginPath(); x.arc(150, 300, 74, 0, 7); x.fill(); x.fillStyle = '#c8d6e6'; x.beginPath(); x.arc(150, 280, 28, 0, 7); x.fill(); x.beginPath(); x.ellipse(150, 342, 50, 30, 0, 0, 7); x.fill(); x.fillStyle = '#d43a34'; x.beginPath(); x.arc(m === 'ring' ? 84 : 150, 530, 40, 0, 7); x.fill(); if (m === 'ring') { x.fillStyle = '#35b558'; x.beginPath(); x.arc(216, 530, 40, 0, 7); x.fill(); } }
    else if (m === 'nosignal') { for (let i = 0; i < 4; i++) { x.fillStyle = '#3c4a5e'; x.fillRect(104 + i * 25, 238 - i * 17, 17, 18 + i * 17); } x.strokeStyle = '#ff5a48'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(94, 180); x.lineTo(206, 266); x.stroke(); x.fillStyle = '#ffffff'; x.font = `800 70px ${FONT}`; x.fillText('No signal', 150, 142); x.font = `600 28px ${FONT}`; x.fillStyle = '#8fa2b8'; x.fillText('Emergency calls: none', 150, 306); x.fillStyle = '#ffe9a8'; x.beginPath(); x.roundRect(78, 508, 144, 52, 26); x.fill(); x.fillStyle = '#1a1406'; x.font = `800 29px ${FONT}`; x.fillText('TORCH ON', 150, 544); }
    else { x.fillStyle = '#fff'; x.font = `600 104px ${FONT}`; x.fillText(this.time, 150, 150); x.font = `600 30px ${FONT}`; x.fillStyle = '#b8c8da'; x.fillText('Night shift', 150, 194); }
    this.tex.needsUpdate = true;
  }
  update(dt, p) {
    this.t += dt; this.up = damp(this.up, this.upT, 5, dt); const hw = Math.tan(this.cam.fov * PI / 360) * this.cam.aspect * 0.42, port = this.cam.aspect < 0.8, X = Math.min(0.185, hw - (port ? 0.045 : 0.05)), b = p.bob, a = p.amt || 0;
    this.sway.x = damp(this.sway.x, clamp((p.yaw - (this.ly ?? p.yaw)) * 0.5, -0.04, 0.04) / Math.max(dt, 0.001) * 0.016, 7, dt); this.sway.y = damp(this.sway.y, clamp((p.pitch - (this.lp ?? p.pitch)) * 0.4, -0.04, 0.04) / Math.max(dt, 0.001) * 0.016, 7, dt); this.ly = p.yaw; this.lp = p.pitch; const lift = this.mode === 'ring' || this.mode === 'call' ? 0.035 : 0;
    this.phone.position.set(X + Math.cos(b) * 0.004 * a + clamp(this.sway.x, -0.05, 0.05), -0.112 + lift + Math.abs(Math.sin(b)) * 0.006 * a + Math.sin(this.t * 1.4) * 0.0015 - (1 - this.up) * 0.3 - this.reach * 0.035 + clamp(this.sway.y, -0.04, 0.04), -0.42 + this.reach * 0.02); this.phone.rotation.set(-0.16, -0.3 + this.sway.x * 1.2, -0.06 + this.sway.x); if (this.mode === 'ring') this.phone.rotation.z += Math.sin(this.t * 60) * 0.012;
    const r = this.reach, L = this.left; L.visible = r > 0.01; const rb = this.rub; L.position.set(lerp(-0.24, port ? -0.07 : -0.045, smooth(r)) + Math.sin(this.t * 3.1) * 0.022 * rb, lerp(-0.34, -0.075, smooth(r)) + Math.sin(this.t * 6.2) * 0.008 * rb, lerp(-0.2, -0.4, smooth(r)) + Math.cos(this.t * 3.1) * 0.006 * rb); L.rotation.set(0.1 + Math.sin(this.t * 6.2) * 0.05 * rb, -0.12, -0.24 + Math.sin(this.t * 3.1) * 0.12 * rb); this.hl.f.forEach(([a1, b1], i) => { a1.rotation.x = 0.16 + Math.sin(this.t * 5 + i * 0.7) * 0.09 * rb; b1.rotation.x = 0.2 + Math.sin(this.t * 5 + i * 0.7 + 1) * 0.1 * rb; });
    this.hemi.intensity = 0.05 + this.lit * 1.7; this.key.intensity = 0.08 + this.lit * 1.9 + this.torch * this.reach * 0.75; const on = this.mode === 'dead' ? 0 : 1; this.scrM.color.setScalar(on * (this.lit > 0.5 ? 1 : 0.62)); this.scr.intensity = on * 0.03; this.scr.position.copy(this.phone.position).add(V(0, 0.02, 0.07));
  }
}
