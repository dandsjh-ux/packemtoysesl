// Smooth hands. A hand is described as soft tubes that melt together, then turned into one skin.
// The phone's shape is carved out of the skin, so fingers can press on the phone but never go through it.
import { THREE, V, sph, group, mesh, clamp, lerp } from './gfx.js';

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const bone = (a, b, r1, r2) => { const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, l = bx * bx + by * by + bz * bz; return (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az, t = clamp((px * bx + py * by + pz * bz) / l), qx = px - bx * t, qy = py - by * t, qz = pz - bz * t; return Math.sqrt(qx * qx + qy * qy + qz * qz) - lerp(r1, r2, t); }; };
const chain = (pts, k = 0.004) => { const s = []; for (let i = 0; i < pts.length - 1; i++) s.push(bone(pts[i], pts[i + 1], pts[i][3], pts[i + 1][3])); return (x, y, z) => { let d = s[0](x, y, z); for (let i = 1; i < s.length; i++) d = smin(d, s[i](x, y, z), k); return d; }; };
export const slab = (hx, hy, hz, r) => (x, y, z) => { const qx = Math.abs(x) - hx + r, qy = Math.abs(y) - hy + r, qz = Math.abs(z) - hz; const a = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; return Math.min(Math.max(a, qz), 0) + Math.hypot(Math.max(a, 0), Math.max(qz, 0)); };

// turn a distance function into a smooth mesh (surface nets); far-away blocks are skipped
export function skinOf(f, lo, hi, st) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / st) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), B = 4, rad = st * B * 0.95;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + 1.5) * st, lo[1] + (j + 1.5) * st, lo[2] + (k + 1.5) * st), far = Math.abs(c) > rad + st * 2;
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[id(a, b, c3)] = far ? c : f(lo[0] + a * st, lo[1] + b * st, lo[2] + c3 * st);
  }
  const at = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], E = []; for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) if (!(a & s)) E.push([a, a | s]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let m = 0; for (let c = 0; c < 8; c++) { v[c] = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (v[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, q = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); q++; }
    at[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / q) * st, lo[1] + (j + y / q) * st, lo[2] + (k + z / q) * st);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0; if (s !== D[id(i + 1, j, k)] < 0) quad(at[id(i, j - 1, k - 1)], at[id(i, j, k - 1)], at[id(i, j, k)], at[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(at[id(i - 1, j, k - 1)], at[id(i - 1, j, k)], at[id(i, j, k)], at[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(at[id(i - 1, j - 1, k)], at[id(i, j - 1, k)], at[id(i, j, k)], at[id(i - 1, j, k)], !s);
  }
  const N = new Float32Array(P.length), e = st * 0.6; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; N[i] = gx / l; N[i + 1] = gy / l; N[i + 2] = gz / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// warmer skin near the fingertips and knuckles
function blush(g, spots) { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { let w = 0; for (const [x, y, z, r] of spots) w = Math.max(w, 1 - clamp(Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z) / r)); c[i * 3] = 1 + w * 0.1; c[i * 3 + 1] = 1 - w * 0.17; c[i * 3 + 2] = 1 - w * 0.17; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
const nailM = new THREE.MeshStandardMaterial({ color: 0xd6a08a, roughness: 0.32 });
// a nail lies on the skin: "dir" points to the fingertip, "out" away from the finger
export function nail(parent, at, dir, out, l, w) { const X = V(...dir).normalize(), Z = V(...out); Z.addScaledVector(X, -Z.dot(X)).normalize(); const Y = V().crossVectors(Z, X), m = mesh(parent, sph(1, 18, 12), nailM, ...at, 0, 0, 0, [l, w, 0.0013]); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); return m; }
function sleeve(parent, cloth, at, dir) { const g = new THREE.LatheGeometry([[0.0225, 0.03], [0.0255, 0.002], [0.029, 0], [0.0312, 0.003], [0.0312, 0.017], [0.0298, 0.0195], [0.0322, 0.023], [0.037, 0.09], [0.044, 0.24]].map(p => new THREE.Vector2(...p)), 30), m = mesh(parent, g, cloth, ...at); m.quaternion.setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); return m; }

// right hand round a phone (phone space: x right, y up, z towards you)
export const PHONE = [0.0382, 0.0782, 0.00545, 0.0112];
export function phoneHand(parent, skin, cloth) {
  const tips = [0.014, -0.006, -0.026, -0.0445], fs = tips.map((y, i) => { const s = [1, 1.03, 1, 0.88][i]; return [[0.03, y - 0.014, -0.029, 0.0098 * s], [0, y - 0.006, -0.0185, 0.0092 * s], [-0.033, y - 0.001, -0.0165, 0.0083 * s], [-0.0482, y, -0.0045, 0.0079 * s], [-0.0468, y + 0.0005, 0.0078, 0.0075 * s], [-0.0352, y + 0.0015, 0.0126, 0.0067 * s]]; });
  const thumb = [[0.052, -0.068, -0.018, 0.0145], [0.0555, -0.04, -0.001, 0.0118], [0.0515, -0.016, 0.0105, 0.0101], [0.0395, 0.0035, 0.0147, 0.0087]];
  const F = fs.map(p => chain(p)), T = chain(thumb, 0.006), palm = [bone([0.047, -0.078, -0.033], [0.021, -0.03, -0.031], 0.0195, 0.0175), bone([0.053, -0.062, -0.029], [0.034, -0.004, -0.029], 0.017, 0.0135), bone([0.05, -0.084, -0.035], [0.082, -0.165, -0.042], 0.0195, 0.0205)], phone = slab(...PHONE);
  const f = (x, y, z) => { let d = smin(smin(palm[0](x, y, z), palm[1](x, y, z), 0.014), palm[2](x, y, z), 0.016), q = 1; for (const a of F) q = smin(q, a(x, y, z), 0.0012); d = smin(smin(d, q, 0.009), T(x, y, z), 0.011); return Math.max(d, 0.0003 - phone(x, y, z)); };
  const g = group(parent), end = p => p[p.length - 1], sk = skin.clone(); sk.vertexColors = true; mesh(g, blush(skinOf(f, [-0.06, -0.17, -0.066], [0.106, 0.034, 0.028], 0.0019), [...fs, thumb].flatMap(p => [[...end(p).slice(0, 3), 0.013], [...p[p.length - 3].slice(0, 3), 0.01]])), sk);
  for (const p of [...fs, thumb]) { const a = p[p.length - 2], b = end(p), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], X = V(...d).normalize(), Z = V(p === thumb ? 0.35 : -0.1, 0, 1); Z.addScaledVector(X, -Z.dot(X)).normalize(); const k = b[3]; nail(g, [b[0] + Z.x * k * 0.9 + X.x * 0.0008, b[1] + Z.y * k * 0.9 + X.y * 0.0008, b[2] + Z.z * k * 0.9 + X.z * 0.0008], d, Z.toArray(), k * 0.74, k * 0.62); }
  sleeve(g, cloth, [0.0655, -0.123, -0.0385], [0.032, -0.081, -0.007]); return { g, f, phone };
}
// open left hand (fingers along +y, palm faces +z): one smooth palm with the thumb; the fingers are separate so they can move
export function palmSkin(side) {
  const k = [0, 1, 2, 3].map(i => [side * (0.029 - i * 0.0192), 0.086 - Math.abs(i - 1.2) * 0.004]), b = k.map(([x, y], i) => bone([x * 0.62, 0.012, 0], [x, y + 0.001, 0], 0.0145, 0.0101)), th = chain([[side * 0.024, 0.012, 0.004, 0.0165], [side * 0.043, 0.036, 0.01, 0.0122], [side * 0.063, 0.059, 0.017, 0.0101], [side * 0.071, 0.08, 0.02, 0.0083]], 0.007), wr = bone([0, 0.01, 0], [0, -0.075, 0], 0.0185, 0.0215);
  const f = (x, y, z) => { let d = wr(x * 0.86, y, z); for (const q of b) d = smin(d, q(x, y, z), 0.011); return smin(d, th(x, y, z), 0.012); }, g = blush(skinOf(f, side > 0 ? [-0.05, -0.08, -0.032] : [-0.088, -0.08, -0.032], side > 0 ? [0.088, 0.104, 0.036] : [0.05, 0.104, 0.036], 0.0021), k.map(([x, y]) => [x, y, -0.006, 0.013])); return { g, tip: [side * 0.071, 0.08, 0.02], dir: [side * 0.008, 0.021, 0.003] };
}
export { sleeve };
