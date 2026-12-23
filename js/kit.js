// Building kit: rooms, doors, exit signs, keypads and props.
import { THREE, V, M, Batch, box, cyl, sph, lathe, torus, tube, mesh, group, merge, mat4, canvasTex, glow, rand, pick, clamp, lerp, smooth } from './gfx.js';
import { finish } from './toys.js';
const PI = Math.PI;
export const FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';

export class Area {
  constructor(G, key, ox, oz, w, d, h) { Object.assign(this, { G, key, ox, oz, w, d, h, items: [], boxes: [], toys: [], ticks: [], flags: {} }); this.g = group(G.scene, ox, 0, oz); this.b = new Batch(this.g); this.doors = []; }
  W(x, y, z) { return V(x + this.ox, y, z + this.oz); }
  solid(x0, z0, x1, z1) { const b = { x0: Math.min(x0, x1) + this.ox, x1: Math.max(x0, x1) + this.ox, z0: Math.min(z0, z1) + this.oz, z1: Math.max(z0, z1) + this.oz }; this.boxes.push(b); return b; }
  box(mat, w, h, d, x, y, z, ry = 0, solid = true, uv = 0.5) { this.b.add(mat, box(w, h, d, uv), x, y + h / 2, z, 0, ry, 0); if (solid) { const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), a = (w * c + d * s) / 2, b = (w * s + d * c) / 2; this.solid(x - a, z - b, x + a, z + b); } return this; }
  toy(t, x, y, z, ry = 0, s = 1) { finish(t); t.at(x, y, z, ry, s); t.snap(); this.g.add(t.root); this.toys.push(t); t.home = [x, y, z, ry]; return t; }
  // something the player can use: kind = touch | use | read | door
  item(o) { const it = { kind: 'use', r: 0.35, reach: 2.1, on: true, ...o }; it.pos = this.W(...o.at); if (it.glint !== false) { it.gl = glow(this.g, 0xfff2d0, 0.09, o.at[0], o.at[1], o.at[2], 0); it.gl.visible = false; if (o.gz) it.gl.position.set(...o.gz); } this.items.push(it); return it; }
  shell({ wall, floor, ceil, front, back, wuv = 0.42, fuv = 0.4, cuv = 0.5, skirt, dado }) {
    const { w, d, h } = this, T = 0.15, D = 1.3, H = 2.25; this.box(floor, w + 0.3, 0.1, d + 0.3, w / 2, -0.1, -d / 2, 0, false, fuv); this.b.add(ceil, box(w + 0.3, 0.1, d + 0.3, cuv), w / 2, h + 0.05, -d / 2);
    const side = (x) => { this.box(wall, T, h, d, x, 0, -d / 2, 0, true, wuv); }; side(-T / 2); side(w + T / 2);
    const face = (z, o) => { if (o == null) { this.box(wall, w, h, T, w / 2, 0, z, 0, true, wuv); return; } const a = o - D / 2, b = o + D / 2; if (a > 0.01) this.box(wall, a, h, T, a / 2, 0, z, 0, true, wuv); if (w - b > 0.01) this.box(wall, w - b, h, T, (w + b) / 2, 0, z, 0, true, wuv); this.b.add(wall, box(D, h - H, T, wuv), o, (h + H) / 2, z); };
    face(T / 2, front); face(-d - T / 2, back);
    const band = (mat, y, hh, t) => { for (const x of [t / 2, w - t / 2]) this.b.add(mat, box(t, hh, d, 0.5), x, y, -d / 2); for (const [z, o] of [[-t / 2, front], [-d + t / 2, back]]) { if (o == null) { this.b.add(mat, box(w, hh, t), w / 2, y, z); continue; } const a = o - D / 2 - 0.1, b = o + D / 2 + 0.1; if (a > 0.05) this.b.add(mat, box(a, hh, t), a / 2, y, z); if (w - b > 0.05) this.b.add(mat, box(w - b, hh, t), (w + b) / 2, y, z); } };
    if (skirt) band(skirt, 0.07, 0.14, 0.03); if (dado) band(dado[0], dado[1] / 2, dado[1], 0.025);
  }
  tick(dt) { for (const f of this.ticks) f(dt); }
  done() { this.b.flush(); }
}

// ---- pictures ----
export function fitText(x, text, maxW, size, weight = 800) { do { x.font = `${weight} ${size}px ${FONT}`; size -= 2; } while (x.measureText(text).width > maxW && size > 8); return size; }
export function wrapText(x, text, X, Y, W, L) { let line = '', y = Y; for (const w of text.split(' ')) { if (x.measureText(line + w).width > W && line) { x.fillText(line.trim(), X, y); line = ''; y += L; } line += w + ' '; } x.fillText(line.trim(), X, y); return y; }
export function grime(x, w, h, n = 60, a = 0.25) { x.save(); for (let i = 0; i < n; i++) { x.globalAlpha = rand(a); x.fillStyle = pick(['#2a1c0c', '#1b130a', '#4b3a20']); const r = rand(4, 60); x.beginPath(); x.ellipse(rand(w), rand(h), r, r * rand(0.2, 1), rand(3), 0, 7); x.fill(); } x.restore(); }
export const paper = (w, h, draw, o = {}) => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, draw), roughness: 0.85, side: THREE.DoubleSide, ...o });
export const decal = (w, h, draw, o = {}) => new THREE.MeshStandardMaterial({ map: canvasTex(w, h, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 0.8, ...o });
const handPath = (x, s) => { x.beginPath(); x.ellipse(0, 0, 15 * s, 17 * s, 0, 0, 7); x.fill(); for (const [a, l] of [[-0.55, 31], [-0.18, 38], [0.16, 38], [0.5, 32]]) { x.save(); x.rotate(a); x.beginPath(); x.ellipse(0, -l * s, 4.4 * s, 12 * s, 0, 0, 7); x.fill(); x.restore(); } x.save(); x.rotate(1.35); x.beginPath(); x.ellipse(0, -22 * s, 4.8 * s, 11 * s, 0, 0, 7); x.fill(); x.restore(); };
export function handprint(x, X, Y, s, color, rot, a = 0.85) { x.save(); x.translate(X, Y); x.rotate(rot); x.globalAlpha = a; x.fillStyle = color; handPath(x, s); x.restore(); }
export function scrawl(text, color = '#d9d2c0', w = 512, h = 256) { return decal(w, h, (x) => { x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = x.fillStyle = color; const L = text.split('|'); L.forEach((t, i) => { const s = fitText(x, t, w * 0.86, h / L.length * 0.78, 600), y = h / L.length * (i + 0.5); let X = w / 2 - x.measureText(t).width / 2; x.textAlign = 'left'; for (const c of t) { x.save(); x.translate(X, y + rand(-5, 5)); x.rotate(rand(-0.13, 0.13)); for (let k = 0; k < 3; k++) { x.globalAlpha = 0.55; x.fillText(c, rand(-2, 2), rand(-2, 2)); } x.restore(); X += x.measureText(c).width; } }); }); }
export const plane = (w, h) => new THREE.PlaneGeometry(w, h);

// a child's name on a card. The same numbers every time, so the plaque looks the same when it is drawn again
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function writeName(x, X, Y, W, H, k, rnd) {
  const S = 2, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const t = cv.getContext('2d', { willReadFrequently: true }), s = k.scrawl || 0, r = v => (rnd() * 2 - 1) * v; t.scale(S, S); let size = H * 0.95; const font = z => { t.font = `${k.f === 'Gaegu' ? 700 : 400} ${z}px "${k.f}", cursive`; };
  do { size -= 2; font(size); } while ((t.measureText(k.n).width + s * 5 * k.n.length > W - 44 || t.measureText(k.n).actualBoundingBoxAscent > H * 0.62) && size > 12);
  const box = t.measureText(k.n), base = H / 2 + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2 - s * 4, adv = c => t.measureText(c).width * (c === ' ' && s ? 0.55 : 1) + s * 5, total = [...k.n].reduce((q, c) => q + adv(c), 0) - s * 5; let px = (W - total) / 2; t.fillStyle = t.strokeStyle = k.c; t.lineJoin = t.lineCap = 'round'; t.lineWidth = k.b;
  for (const c of k.n) {
    const w = t.measureText(c).width; t.save(); t.translate(px + w / 2, base + r(1.5 + s * 5)); t.rotate(r(0.03 + s * 0.13)); t.scale(1, 1 + r(0.03 + s * 0.13));
    for (let p = 0; p < (s ? 4 : 1); p++) { t.globalAlpha = s ? 0.7 : 1; const a = r(s * 2), b = r(s * 2.4); t.lineWidth = s ? k.b * (0.4 + rnd() * 0.7) : k.b; t.fillText(c, -w / 2 + a, b); t.strokeText(c, -w / 2 + a, b); } t.restore(); px += adv(c);
  }
  t.globalAlpha = 1; t.globalCompositeOperation = 'destination-out'; for (let i = 0; i < W * 3; i++) { t.globalAlpha = 0.25 + rnd() * 0.4; t.fillRect(rnd() * W, rnd() * H, 0.6 + rnd() * 1.5, 0.6 + rnd()); } t.globalCompositeOperation = 'source-over'; t.globalAlpha = 1;
  if (s) { // paint runs down from the bottom of the letters, and scratches cross the card
    const d = t.getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < 5 + s * 4; i++) { const cx = Math.floor((0.12 + rnd() * 0.76) * cv.width); let y = cv.height - 1; while (y > 0 && d[(y * cv.width + cx) * 4 + 3] < 120) y--; if (y < cv.height * 0.3) continue; const L = (6 + rnd() * 17) * (0.6 + s * 0.6), x0 = cx / S, y0 = y / S - 2; t.lineWidth = 1.6 + rnd() * 1.6; t.beginPath(); t.moveTo(x0, y0); t.lineTo(x0 + r(0.8), y0 + L); t.stroke(); t.beginPath(); t.ellipse(x0, y0 + L, t.lineWidth * 0.8, t.lineWidth * 1.25, 0, 0, 7); t.fill(); }
    t.lineWidth = 0.9; for (let i = 0; i < 4 + s * 5; i++) { t.globalAlpha = 0.35 + rnd() * 0.3; const a = rnd() * W, b = H * (0.2 + rnd() * 0.65), l = 24 + rnd() * 60; t.beginPath(); t.moveTo(a, b); t.quadraticCurveTo(a + l / 2, b + r(9), a + l, b + r(16)); t.stroke(); } }
  x.drawImage(cv, X, Y, W, H);
}
// soaks into the card, so writing underneath still shows
function stain(x, X, Y, R, rnd) {
  const Z = R * 9, cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(Z * 1.5); const t = cv.getContext('2d'), p = rnd() * 6; t.scale(1.5, 1.5); t.translate(Z / 2, Z / 2); t.lineCap = 'round';
  const blot = (cx, cy, r, w = 1) => { t.beginPath(); for (let i = 0; i <= 80; i++) { const a = i / 80 * 6.2832, q = r * (1 + w * (0.1 * Math.sin(a * 2 + p) + 0.07 * Math.sin(a * 5 + p * 2) + 0.035 * Math.sin(a * 9 + p * 3))); t.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } t.fill(); };
  t.fillStyle = '#c04038'; blot(0, 0, R * 1.09); t.fillStyle = t.strokeStyle = '#8c1010'; blot(0, 0, R); blot(R * 0.7, -R * 0.35, R * 0.42, 0.6); blot(-R * 0.6, R * 0.4, R * 0.36, 0.6);
  for (let i = 0; i < 3; i++) { const a = (rnd() - 0.5) * R * 1.4, l = R * (1.3 + rnd() * 1.5), w = 2 + rnd() * 2.2; t.lineWidth = w; t.beginPath(); t.moveTo(a, 0); t.lineTo(a, l); t.stroke(); t.beginPath(); t.ellipse(a, l, w * 0.85, w * 1.4, 0, 0, 7); t.fill(); }
  for (let i = 0; i < 18; i++) { const a = rnd() * 6.283, l = R * (1.25 + rnd() * 1.8), r = R * (0.03 + rnd() * 0.11); t.beginPath(); t.ellipse(Math.cos(a) * l, Math.sin(a) * l, r * (1.1 + rnd()), r, a, 0, 7); t.fill(); }
  x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = 0.92; x.drawImage(cv, X - Z / 2, Y - Z / 2, Z, Z); x.restore();
}
export function plaqueCanvas(title, names, extra) {
  return (x, w, h) => {
    const rnd = seeded(77), rr = (a, b) => a + rnd() * (b - a), one = a => a[Math.floor(rnd() * a.length)]; x.fillStyle = '#4a2c18'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.globalAlpha = rr(0, 0.12); x.fillStyle = one(['#1c0f06', '#8a5a34']); x.fillRect(0, rr(0, h), w, rr(1, 5)); } x.globalAlpha = 1;
    const cols = ['#e23b3b', '#f2a52c', '#3b9be2', '#53b848', '#d94fa0', '#8a55d8']; for (let i = 0; i < 30; i++) { const side = i % 2; handprint(x, side ? w - rr(26, 58) : rr(26, 58), h * 0.06 + (i / 30) * h * 0.9, 0.75, cols[i % 6], rr(-0.7, 0.7), 0.8); }
    x.fillStyle = '#f4e3b0'; x.strokeStyle = '#a3262b'; x.lineWidth = 9; x.beginPath(); x.roundRect(92, 26, w - 184, 150, 22); x.fill(); x.stroke(); x.fillStyle = '#a3262b'; x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, title, w - 250, 84); x.fillText(title, w / 2, 106);
    const L = [...names, extra ? { n: extra, f: 'Loved by the King', c: '#a80a0a', b: 5, scrawl: 1.2, stain: [0.9, 0.2, 20] } : { n: '' }], pw = (w - 230) / 4, ph = (h - 235) / 4, at = i => [115 + (i % 4) * pw, 205 + Math.floor(i / 4) * ph];
    L.forEach((k, i) => { // a brass frame with a paper card in it
      const [X, Y] = at(i), g = x.createLinearGradient(X, Y, X + pw, Y + ph); ['#d0a850', '#8f6a26', '#dcb964', '#7c5a1e'].forEach((c, q) => g.addColorStop(q / 3, c)); x.fillStyle = g; x.beginPath(); x.roundRect(X + 7, Y + 7, pw - 14, ph - 14, 8); x.fill(); x.strokeStyle = 'rgba(40,22,4,.8)'; x.lineWidth = 3; x.stroke();
      x.save(); x.beginPath(); x.rect(X + 17, Y + 17, pw - 34, ph - 34); x.clip(); x.fillStyle = one(['#f2e8cd', '#eadfc2', '#f5edd8', '#e6dcc4']); x.fillRect(X, Y, pw, ph); if (i % 3 === 1) { x.strokeStyle = 'rgba(70,110,170,.28)'; x.lineWidth = 1.5; for (let q = Y + 38; q < Y + ph - 14; q += 24) { x.beginPath(); x.moveTo(X, q); x.lineTo(X + pw, q); x.stroke(); } }
      for (let q = 0; q < 9; q++) { x.globalAlpha = rr(0.03, 0.12); x.fillStyle = '#8a6a3a'; x.beginPath(); x.ellipse(X + rr(0, pw), Y + rr(0, ph), rr(8, 40), rr(6, 24), rr(0, 3), 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = 'rgba(40,22,4,.45)'; x.lineWidth = 4; x.strokeRect(X + 16, Y + 16, pw - 32, ph - 32); x.restore(); if (k.n) writeName(x, X + 12, Y + 12, pw - 24, ph - 24, k, seeded(i * 131 + 7)); });
    L.forEach((k, i) => { const [X, Y] = at(i), q = seeded(i * 97 + 3); if (k.stain) stain(x, X + k.stain[0] * pw, Y + k.stain[1] * ph, k.stain[2], q); if (k.hand) { const [a, b, s, rot] = k.hand; x.save(); x.globalCompositeOperation = 'multiply'; for (let n = 5; n >= 0; n--) handprint(x, X + a * pw - rot * n * 5, Y + b * ph + n * 8, s, '#a01212', rot, n ? 0.13 : 0.72); x.restore(); } });
  };
}
export const POSTERS = [['HUG ME!', '#e2574c', '#ffd76a'], ['SQUEEZE ME!', '#3a7bc8', '#ffe08a'], ['NEVER|LET GO!', '#4b9d5b', '#fff0b0'], ['MADE WITH|LOVE', '#b04a8a', '#ffd0e4'], ['SO SOFT!', '#d88a2a', '#fff2c8']];
export const poster = i => paper(420, 600, (x, w, h) => {
  const [t, a, b] = POSTERS[i % 5]; x.fillStyle = b; x.fillRect(0, 0, w, h); x.fillStyle = a; for (let k = 0; k < 18; k++) { x.save(); x.translate(w / 2, 250); x.rotate(k * PI / 9); x.globalAlpha = 0.35; x.beginPath(); x.moveTo(0, 0); x.lineTo(-40, -600); x.lineTo(40, -600); x.fill(); x.restore(); }
  x.save(); x.translate(w / 2, 270); x.fillStyle = a; const c = (X, Y, r, r2 = r) => { x.beginPath(); x.ellipse(X, Y, r, r2, 0, 0, 7); x.fill(); }; c(-72, -88, 36); c(72, -88, 36); c(0, -24, 102, 96); c(0, 120, 92, 88); c(-112, 70, 34, 62); c(112, 70, 34, 62); x.fillStyle = '#fff6e0'; c(0, 8, 48, 38); c(0, 124, 56, 56); x.fillStyle = '#1c120c'; c(-38, -46, 12, 15); c(38, -46, 12, 15); c(0, -8, 16, 11); x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(0, 2, 26, 0.35, PI - 0.35); x.stroke(); x.restore();
  x.fillStyle = '#fff'; x.strokeStyle = '#1c120c'; x.lineWidth = 12; x.lineJoin = 'round'; x.textAlign = 'center'; const L = t.split('|'); L.forEach((s, k) => { fitText(x, s, w - 50, L.length > 1 ? 74 : 104); const y = h - 52 - (L.length - 1 - k) * 66; x.strokeText(s, w / 2, y); x.fillText(s, w / 2, y); }); x.font = `600 26px ${FONT}`; x.fillStyle = '#1c120c'; x.fillText('PACKEM TOYS', w / 2, 40); grime(x, w, h, 70, 0.3);
});
export const chartMat = r => paper(420, 560, (x, w, h) => { x.fillStyle = '#e9dfc4'; x.fillRect(0, 0, w, h); x.fillStyle = '#a3262b'; x.fillRect(0, 0, w, 74); x.fillStyle = '#fff4d8'; x.textAlign = 'center'; x.font = `800 46px ${FONT}`; x.fillText('TOUCH CHART', w / 2, 53); x.textAlign = 'left'; r.chart.forEach((c, i) => { const y = 122 + i * 110; x.fillStyle = '#23180d'; x.font = `800 42px ${FONT}`; x.fillText(c[0], 28, y); x.font = `600 27px ${FONT}`; x.fillStyle = '#4a3a26'; wrapText(x, c[1], 28, y + 32, w - 56, 29); }); grime(x, w, h, 34, 0.22); });

// ---- props ----
export function gearGeo(r, teeth, t = 0.08, hole = 0.22) {
  const s = new THREE.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, k = (i % 4 < 2) ? r : r * 0.84, b = a + (i % 2 ? 0.02 : -0.02); i ? s.lineTo(Math.cos(b) * k, Math.sin(b) * k) : s.moveTo(Math.cos(b) * k, Math.sin(b) * k); }
  const c = new THREE.Path(); c.absarc(0, 0, r * hole, 0, PI * 2, true); s.holes.push(c); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, o = new THREE.Path(); o.absarc(Math.cos(a) * r * 0.53, Math.sin(a) * r * 0.53, r * 0.15, 0, PI * 2, true); s.holes.push(o); }
  return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 10 });
}
export const P = {
  pipe(a, mat, pts, r = 0.07, fl = true) { a.b.add(mat, tube(pts, r, pts.length * 10, 12, 8)); if (fl) for (const p of [pts[0], pts[pts.length - 1]]) a.b.add(mat, sph(r * 1.45, 12, 8), ...p); },
  straight(a, mat, p, q, r = 0.07, joints = 2) { const A = V(...p), B = V(...q), d = B.clone().sub(A), l = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())), m = A.clone().lerp(B, 0.5); a.b.add(mat, cyl(r, r, l, 14, 1, l), m.x, m.y, m.z, e.x, e.y, e.z); for (let i = 0; i <= joints; i++) { const c = A.clone().lerp(B, joints ? i / joints : 0.5); a.b.add(mat, cyl(r * 1.4, r * 1.4, 0.06, 14, 1, 0.2), c.x, c.y, c.z, e.x, e.y, e.z); } },
  shelf(a, x, z, ry, w = 1.8, h = 2.1, n = 4, d = 0.42, mat = M('metal', { color: 0x8c8f92 }), board = M('wood', {})) { const c = Math.cos(ry), s = Math.sin(ry), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]; for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { const [X, Z] = at(lx, lz); a.b.add(mat, box(0.04, h, 0.04, 2), X, h / 2, Z, 0, ry); } for (let i = 0; i < n; i++) a.b.add(board, box(w, 0.035, d, 0.8), x, 0.12 + i * (h - 0.16) / (n - 1), z, 0, ry); const A = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, B = Math.abs(s) * w / 2 + Math.abs(c) * d / 2; a.solid(x - A, z - B, x + A, z + B); return (i, lx, lz = 0) => { const [X, Z] = at(lx, lz); return [X, 0.14 + i * (h - 0.16) / (n - 1), Z]; }; },
  table(a, x, z, ry, w = 1.6, d = 0.75, h = 0.86, top = M('wood', {})) { a.b.add(top, box(w, 0.06, d, 0.7), x, h, z, 0, ry); const c = Math.cos(ry), s = Math.sin(ry); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = lx * (w / 2 - 0.07), Z = lz * (d / 2 - 0.07); a.b.add(M('metal', { color: 0x70757a }), box(0.055, h, 0.055, 1), x + X * c + Z * s, h / 2, z - X * s + Z * c, 0, ry); } const A = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, B = Math.abs(s) * w / 2 + Math.abs(c) * d / 2; a.solid(x - A, z - B, x + A, z + B); return h + 0.03; },
  crate(a, x, y, z, s = 0.6, ry = rand(1), solid = true) { const m = M('wood', { color: 0xd8b48a }); a.box(m, s, s, s, x, y, z, ry, solid, 1); for (const q of [-1, 1]) { a.b.add(m, box(s + 0.03, 0.07, s + 0.03, 1), x, y + s / 2 + q * (s / 2 - 0.045), z, 0, ry); } },
  carton(a, x, y, z, w = 0.5, h = 0.4, d = 0.4, ry = rand(-0.5, 0.5), solid = true) { a.box(M('card', {}), w, h, d, x, y, z, ry, solid, 1.5); a.b.add(M('', { color: 0xb59a68, rough: 0.35 }), box(w + 0.004, 0.004, 0.06), x, y + h + 0.001, z, 0, ry); },
  barrel(a, x, z, color = 0x3a6ea5, y = 0) { a.b.add(M('rustpaint', { color }), lathe([[0, 0], [0.27, 0], [0.285, 0.02], [0.28, 0.28], [0.295, 0.3], [0.28, 0.32], [0.28, 0.58], [0.295, 0.6], [0.28, 0.62], [0.28, 0.88], [0.29, 0.9], [0.27, 0.9], [0.26, 0.875], [0, 0.875]], 22, 2, 1), x, y, z, 0, rand(6)); a.solid(x - 0.27, z - 0.27, x + 0.27, z + 0.27); },
  can(a, x, y, z, color, lid = true) { a.b.add(M('metal', { color: 0xc8cace }), cyl(0.085, 0.085, 0.19, 16), x, y + 0.095, z); a.b.add(M('', { color, rough: 0.3 }), cyl(0.087, 0.087, 0.1, 16, 1, 1, true), x, y + 0.09, z); if (!lid) a.b.add(M('', { color, rough: 0.15 }), cyl(0.078, 0.078, 0.01, 16), x, y + 0.186, z); },
  lamp(a, x, y, z, drop = 0.6) { a.b.add(M('', { color: 0x101010 }), cyl(0.008, 0.008, drop, 6), x, y - drop / 2, z); const s = lathe([[0.03, 0.18], [0.07, 0.16], [0.24, 0], [0.245, 0], [0.07, 0.17]], 20); a.b.add(M('rustpaint', { color: 0x5b7a68, side: THREE.DoubleSide }), s, x, y - drop - 0.12, z); const b = mesh(a.g, sph(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0xbfb8a0, roughness: 0.2, emissive: 0xffe2b0, emissiveIntensity: 0 }), x, y - drop - 0.09, z); (a.bulbs ||= []).push(b.material); return b; },
  cables(a, x0, z0, x1, z1, y, n = 3) { for (let i = 0; i < n; i++) { const o = rand(-0.1, 0.1); a.b.add(M('', { color: 0x0c0c0c, rough: 0.5 }), tube([[x0 + o, y, z0], [lerp(x0, x1, 0.3), y - rand(0.15, 0.5), lerp(z0, z1, 0.3) + o], [lerp(x0, x1, 0.7), y - rand(0.1, 0.45), lerp(z0, z1, 0.7)], [x1, y, z1 + o]], 0.012, 20, 5)); } },
  junk(a, x, z, n = 8, r = 0.8) { for (let i = 0; i < n; i++) { const X = x + rand(-r, r), Z = z + rand(-r, r), k = i % 4; if (k === 0) a.b.add(M('card', {}), box(rand(0.1, 0.35), 0.01, rand(0.1, 0.3), 2), X, 0.008, Z, 0, rand(3)); else if (k === 1) a.b.add(M('metal', {}), cyl(0.012, 0.012, rand(0.1, 0.4), 6), X, 0.014, Z, PI / 2, 0, rand(3)); else if (k === 2) a.b.add(M('cloth', { color: pick([0x8a3038, 0x3a5a8a, 0xb09048]) }), box(rand(0.08, 0.2), 0.012, rand(0.08, 0.2), 3), X, 0.01, Z, 0, rand(3)); else a.b.add(M('metal', { color: 0xc8a04a }), gearGeo(rand(0.04, 0.09), 9, 0.012), X, 0.012, Z, -PI / 2, 0, rand(3)); } },
};

// ---- doors with an exit sign and a keypad ----
const exitTex = () => canvasTex(256, 110, (x, w, h) => { x.fillStyle = '#02180b'; x.fillRect(0, 0, w, h); x.fillStyle = '#4dff9a'; x.font = `800 98px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EXIT', w / 2, h / 2 + 7); });
let exitT;
export function makeDoor(G, a, x, num, color = 0x3f6d72) {
  const z = -a.d - 0.15, g = group(a.g, x, 0, z), fr = M('metal', { color: 0x5a5f63 }), D = { a, num, x, z, open: false, power: true, pos: a.W(x, 1.3, z), swing: 0 };
  mesh(g, merge([[box(0.09, 2.3, 0.36, 1), mat4(-0.66, 1.15, 0)], [box(0.09, 2.3, 0.36, 1), mat4(0.66, 1.15, 0)], [box(1.42, 0.1, 0.36, 1), mat4(0, 2.27, 0)], [box(1.3, 0.02, 0.34, 1), mat4(0, 0.005, 0)]]), fr); D.g = g; a.solid(x - 0.71, z - 0.18, x - 0.6, z + 0.18); a.solid(x + 0.6, z - 0.18, x + 0.71, z + 0.18);
  const pv = group(g, -0.6, 0, 0), leafM = M('rustpaint', { color }); mesh(pv, box(1.2, 2.2, 0.07, 0.7), leafM, 0.6, 1.11, 0); for (const y of [0.35, 1.1, 1.85]) mesh(pv, box(1.1, 0.07, 0.1, 1), fr, 0.6, y, 0); mesh(pv, cyl(0.018, 0.018, 0.3, 8), M('metal', {}), 1.08, 1.05, 0.08); mesh(pv, box(0.05, 0.05, 0.07), M('metal', {}), 1.08, 1.18, 0.055); mesh(pv, box(0.05, 0.05, 0.07), M('metal', {}), 1.08, 0.92, 0.055);
  if (num) mesh(pv, plane(0.52, 0.52), decal(256, 256, (c) => { c.fillStyle = '#efe6cc'; c.font = `800 250px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, 128, 140); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 120; i++) c.fillRect(rand(256), rand(256), rand(10), rand(4)); }), 0.6, 1.5, 0.037).castShadow = false;
  D.block = a.solid(x - 0.6, z - 0.06, x + 0.6, z + 0.06); D.pivot = pv;
  // exit sign
  exitT ||= exitTex(); D.signM = new THREE.MeshStandardMaterial({ color: 0x111111, map: exitT, emissive: 0xffffff, emissiveMap: exitT, emissiveIntensity: 0, roughness: 0.4 }); mesh(a.g, box(0.62, 0.27, 0.09), M('', { color: 0x0b0d0c, rough: 0.4 }), x, 2.6, z + 0.21); mesh(a.g, plane(0.57, 0.235), D.signM, x, 2.6, z + 0.257).castShadow = false; a.b.add(fr, cyl(0.012, 0.012, 0.2, 6), x - 0.2, 2.8, z + 0.21); a.b.add(fr, cyl(0.012, 0.012, 0.2, 6), x + 0.2, 2.8, z + 0.21); D.halo = glow(a.g, 0x2dff8a, 1.5, x, 2.6, z + 0.3, 0);
  if (num) {
    const kx = x + 0.98, kz = z + 0.15; D.kpos = a.W(kx, 1.32, kz + 0.1); mesh(a.g, box(0.32, 0.46, 0.09, 1), M('metal', { color: 0x44484c }), kx, 1.32, kz + 0.045); D.cv = document.createElement('canvas'); D.cv.width = 256; D.cv.height = 150; D.tex = new THREE.CanvasTexture(D.cv); D.tex.colorSpace = THREE.SRGBColorSpace; D.scrM = new THREE.MeshBasicMaterial({ map: D.tex }); mesh(a.g, plane(0.26, 0.15), D.scrM, kx, 1.45, kz + 0.092).castShadow = false; const keyM = M('', { color: 0xc9c4b4, rough: 0.5 }); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) a.b.add(keyM, box(0.03, 0.026, 0.014), kx + (c - 2.5) * 0.041, 1.33 - r * 0.042, kz + 0.094); a.b.add(M('', { color: 0x0c0c0c, rough: 0.5 }), tube([[kx, 1.55, kz + 0.03], [kx + 0.03, 2.1, kz + 0.03], [kx, a.h, kz + 0.02]], 0.014, 14, 6));
  }
  D.draw = (l1, l2, col = '#4dff9a') => { if (!D.cv) return; const x = D.cv.getContext('2d'); x.fillStyle = '#03120a'; x.fillRect(0, 0, 256, 150); x.fillStyle = col; x.textAlign = 'center'; x.font = `800 40px ${FONT}`; x.fillText(l1, 128, 50); fitText(x, l2, 236, 58); x.fillText(l2, 128, 114); x.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < 150; y += 4) x.fillRect(0, y, 256, 2); D.tex.needsUpdate = true; };
  D.sign = on => { D.lit = on; D.signM.emissiveIntensity = on ? 1.5 : 0; D.halo.material.opacity = on ? 0.16 : 0; };
  D.set = o => { D.open = o; D.block.off = o; }; D.angle = 0; D.tick = dt => { const t = D.open ? -1.75 : 0; D.angle += clamp(t - D.angle, -dt * (D.open ? 1.05 : 7), dt * (D.open ? 1.05 : 7)); pv.rotation.y = -D.angle; }; a.ticks.push(D.tick); D.draw('DOOR ' + num, '- - -'); D.sign(false); a.door = D; return D;
}
