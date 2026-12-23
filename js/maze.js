// 8 ---- The Toy Floor, behind door seven: a huge maze. Every toy wakes up and slowly walks after the player.
import { THREE, V, M, box, cyl, sph, mesh, group, canvasTex, glow, rand, pick, clamp, lerp, damp, smooth } from './gfx.js';
import { Area, P, FONT, plane, paper, poster, makeDoor, scrawl, fitText, grime } from './kit.js';
import { plush, doll, jester, puppet, scuttler, robot, POSE } from './toys.js';
import { FURS } from './hall.js';
import { settings } from './ui.js';
const PI = Math.PI, H = PI / 2, HOST = 'Speaker';

// ---------- the plan: a grid of cells. Row 0 is at the entrance, the exit is in the last row ----------
export const COLS = 15, ROWS = 16, C = 2.6, GATE = 7, EXIT = 12, SEED = 11356; // in this one, an early wrong turn never leads straight back to the gate
const HALL = { c0: 5, c1: 9, r1: 2 }; // the open store room where the player comes in and the toys wait
const DIRS = [[0, 1, 1, 2], [0, -1, 2, 1], [1, 0, 4, 8], [-1, 0, 8, 4]]; // column step, row step, bit, bit on the other side
const id = (c, r) => r * COLS + c, inside = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS, inHall = (c, r) => r >= 0 && r <= HALL.r1 && c >= HALL.c0 && c <= HALL.c1;
const degree = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1) + (b >> 3 & 1);
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// steps from one cell to every other cell
export function field(open, from) {
  const d = new Int16Array(COLS * ROWS).fill(-1), q = [from]; d[from] = 0;
  for (let i = 0; i < q.length; i++) { const c = q[i] % COLS, r = q[i] / COLS | 0; for (const [x, y, b] of DIRS) { const n = id(c + x, r + y); if (open[q[i]] & b && d[n] < 0) { d[n] = d[q[i]] + 1; q.push(n); } } }
  return d;
}
// carve the maze, then open every dead end, so that the player always has another way to run
export function plan(seed = SEED) {
  const rnd = dice(seed), one = a => a[Math.floor(rnd() * a.length)], open = new Uint8Array(COLS * ROWS), link = (c, r, d) => { open[id(c, r)] |= d[2]; open[id(c + d[0], r + d[1])] |= d[3]; };
  for (let r = 0; r <= HALL.r1; r++) for (let c = HALL.c0; c <= HALL.c1; c++) for (const d of DIRS) if (inHall(c + d[0], r + d[1])) link(c, r, d);
  link(GATE, HALL.r1, DIRS[0]); const seen = new Set([id(GATE, HALL.r1 + 1)]), st = [[GATE, HALL.r1 + 1]];
  while (st.length) { const [c, r] = st.at(-1), o = DIRS.filter(d => inside(c + d[0], r + d[1]) && !inHall(c + d[0], r + d[1]) && !seen.has(id(c + d[0], r + d[1]))); if (!o.length) { st.pop(); continue; } const d = one(o); link(c, r, d); seen.add(id(c + d[0], r + d[1])); st.push([c + d[0], r + d[1]]); }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (inHall(c, r) || degree(open[id(c, r)]) > 1) continue; const o = DIRS.filter(d => inside(c + d[0], r + d[1]) && !inHall(c + d[0], r + d[1]) && !(open[id(c, r)] & d[2])), e = o.filter(d => degree(open[id(c + d[0], r + d[1])]) === 1); link(c, r, one(e.length ? e : o)); }
  const exit = field(open, id(EXIT, ROWS - 1)), route = [id(GATE, HALL.r1 + 1)]; while (exit[route.at(-1)] > 0) { const n = route.at(-1); route.push(n + DIRS.map(d => open[n] & d[2] ? d[0] + d[1] * COLS : 0).find(k => k && exit[n + k] === exit[n] - 1)); }
  return { open, exit, route, rnd };
}

// ---------- the room ----------
const ZONES = [0x2f9aa0, 0xd8702a, 0x8450b4, 0x5a9a3a];
export function buildMaze(G, prev) {
  const { open, exit, route, rnd } = plan(), entry = (GATE + 0.5) * C, out = (EXIT + 0.5) * C, a = new Area(G, 'maze', prev.ox + prev.door.x - entry, prev.oz - prev.d - 0.3, COLS * C, ROWS * C, 5.6), g = a.g, b = a.b; a.i = 8; a.entry = entry; a.hemi = 0.13;
  a.shell({ wall: M('brick', { color: 0x8a8088 }), floor: M('epoxy', { color: 0x9a958c, rough: 1.5 }), ceil: M('corrugated', { color: 0x5a5c60 }), front: entry, back: out, wuv: 0.3, fuv: 0.22, cuv: 0.3 }); makeDoor(G, a, out, 0, 0x3f6d72);
  const mid = i => [(i % COLS + 0.5) * C, -((i / COLS | 0) + 0.5) * C], zone = (c, r) => (c < 7.5 ? 0 : 1) + (r < 9 ? 0 : 2);
  // walls: painted panels, big crates, or boxes of toys. Every part of the floor has its own colour
  const card = [0xffffff, 0xe8d0b0, 0xc8b8a8], crate = M('wood', { color: 0xc8a07a }), core = M('card', { color: 0x5a4a3a }), tape = M('', { color: 0xb59a68, rough: 0.35 }), flat = [];
  const wall = (x, z, ry, zn, hall) => {
    const k = hall ? 0 : rnd(), at = (l, t) => ry ? [x + t, z + l] : [x + l, z + t], put = (m, w, h, d, l, y, t = 0, uv = 0.5) => { const [X, Z] = at(l, t); b.add(m, box(w, h, d, uv), X, y, Z, 0, ry); }; let T = 0.14;
    if (k < 0.5) { const m = M('rustpaint', { color: ZONES[zn] }); put(M('corrugated', { color: ZONES[zn] }), C, 2.4, 0.07, 0, 1.24); put(m, C, 0.12, 0.16, 0, 0.06); put(m, C, 0.12, 0.16, 0, 2.46); put(m, C, 0.1, 0.13, 0, 1.2); if (!hall) flat.push([x, z, ry]); }
    else if (k < 0.75) { T = 0.46; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const l = (i - 0.5) * 1.26, y = 0.62 + j * 1.24; put(crate, 1.22, 1.22, 0.4, l, y, 0, 0.8); for (const q of [-1, 1]) { put(crate, 1.24, 0.12, 0.46, l, y + q * 0.55, 0, 0.8); put(crate, 0.12, 1.22, 0.45, l + q * 0.55, y, 0, 0.8); } } }
    else { T = 0.44; put(core, C, 2.3, 0.12, 0, 1.15); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const l = (i - 1.5) * 0.64, y = 0.31 + j * 0.62, t = (rnd() - 0.5) * 0.05; put(M('card', { color: card[(rnd() * 3) | 0] }), 0.61, 0.6, 0.38, l, y, t, 1.4); put(tape, 0.07, 0.604, 0.384, l, y, t); } }
    ry ? a.solid(x - T / 2, z - C / 2, x + T / 2, z + C / 2) : a.solid(x - C / 2, z - T / 2, x + C / 2, z + T / 2);
  };
  const posts = new Set(), post = (c, r) => { if (c > 0 && r > 0 && c < COLS && r < ROWS) posts.add(c + ',' + r); };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const o = open[id(c, r)]; if (r < ROWS - 1 && !(o & 1)) { wall((c + 0.5) * C, -(r + 1) * C, 0, zone(c, r), inHall(c, r)); post(c, r + 1); post(c + 1, r + 1); }
    if (c < COLS - 1 && !(o & 4)) { wall((c + 1) * C, -(r + 0.5) * C, H, zone(c, r), inHall(c, r) || inHall(c + 1, r)); post(c + 1, r); post(c + 1, r + 1); }
  }
  for (const k of posts) { const [c, r] = k.split(',').map(Number), x = c * C, z = -r * C; b.add(M('rustpaint', { color: 0x7a7d80 }), box(0.3, 2.62, 0.3, 0.6), x, 1.31, z); a.solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15); }
  // posters and children's writing on the painted panels
  const pics = [0, 1, 2, 3, 4].map(poster), words = ['DO NOT STOP', 'THEY ONLY WANT|TO HUG', 'KEEP GOING', 'I HEAR THEM', 'NOT TIRED|NOT TIRED', 'SO SOFT|SO STRONG'].map(t => scrawl(t, '#efe4c8'));
  flat.forEach(([x, z, ry], i) => { if (i % 3 === 2) return; const s = i % 2 ? 1 : -1, k = i % 3 === 0, m = mesh(g, k ? plane(0.72, 1.02) : plane(1.7, 0.8), k ? pics[i % 5] : words[i % 6], x + (ry ? s * 0.075 : 0), k ? 1.5 : 1.55, z + (ry ? 0 : s * 0.075), 0, ry ? s * H : s > 0 ? 0 : PI); m.castShadow = false; });
  // the sign above the gate
  const sign = paper(900, 200, (x, w, h) => { x.fillStyle = '#a3262b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3d8'; x.textAlign = 'center'; x.textBaseline = 'middle'; const t = 'TOY FLOOR: 1,000 friends'; fitText(x, t, w - 80, 120); x.fillText(t, w / 2, h / 2 + 6); grime(x, w, h, 40, 0.3); }); mesh(g, plane(2.5, 0.56), sign, entry, 2.86, -(HALL.r1 + 1) * C + 0.1).castShadow = false; b.add(M('rustpaint', { color: 0x7a7d80 }), box(C + 0.3, 0.14, 0.2, 0.6), entry, 2.55, -(HALL.r1 + 1) * C);
  // high above: beams, pipes and dead lamps, and barrels in a few corners
  for (let i = 0; i < 8; i++) b.add(M('metal', { color: 0x8a8c90 }), box(a.w, 0.2, 0.12, 0.5), a.w / 2, 5.3, -2.6 - i * 5.2); for (const x of [6, 20, 33]) P.straight(a, M('rustpaint', { color: ZONES[x % 4] }), [x, 4.9, -0.1], [x, 4.9, -a.d + 0.1], 0.16, 8); for (let i = 0; i < 12; i++) P.lamp(a, 3 + (i % 4) * 11, 5.5, -5 - (i / 4 | 0) * 14, 0.9);
  for (let i = 0; i < 14; i++) { const n = Math.floor(rnd() * open.length), c = n % COLS, r = n / COLS | 0, [x, z] = mid(n); if (inHall(c, r) || route.includes(n)) continue; i % 2 ? P.barrel(a, x - 0.82, z - 0.82, ZONES[i % 4]) : P.junk(a, x, z, 7, 0.8); }
  // red alarm lamps on the posts: two real lights jump to the nearest lamps
  const alarmM = new THREE.MeshStandardMaterial({ color: 0x400808, emissive: 0xff2a10, emissiveIntensity: 0 }), alarms = [...posts].filter((_, i) => i % 9 === 4).map(k => { const [c, r] = k.split(',').map(Number); mesh(g, cyl(0.07, 0.09, 0.16, 12), alarmM, c * C, 2.7, -r * C).castShadow = false; return { at: a.W(c * C, 2.95, -r * C), gl: glow(g, 0xff2a10, 0.9, c * C, 2.74, -r * C, 0) }; });
  // green arrows on the floor. The first try shows some of them, later tries show more
  const as = new THREE.Shape(); [[0, 0.55], [0.36, 0.1], [0.14, 0.1], [0.14, -0.45], [-0.14, -0.45], [-0.14, 0.1], [-0.36, 0.1]].forEach((p, i) => i ? as.lineTo(...p) : as.moveTo(...p)); const forks = route.filter(n => exit[n] && degree(open[n]) > 2), some = forks.filter((n, i) => i % 2 === 0 || route.indexOf(n) < 18), rest = open.reduce((l, o, n) => { if (degree(o) > 2 && !inHall(n % COLS, n / COLS | 0) && !route.includes(n) && exit[n]) l.push(n); return l; }, []), order = [route[0], ...some.filter(n => n !== route[0]), ...forks.filter(n => !some.includes(n) && n !== route[0]), ...rest];
  const arrowM = new THREE.MeshBasicMaterial({ color: 0x1fae58 }), arrows = new THREE.InstancedMesh(new THREE.ShapeGeometry(as).rotateX(-H), arrowM, order.length), o3 = new THREE.Object3D(); order.forEach((n, i) => { const d = DIRS.find(q => open[n] & q[2] && exit[n + q[0] + q[1] * COLS] === exit[n] - 1), [x, z] = mid(n); o3.position.set(x, 0.012, z); o3.rotation.y = d[0] ? -d[0] * H : d[1] > 0 ? 0 : PI; o3.updateMatrix(); arrows.setMatrixAt(i, o3.matrix); }); arrows.frustumCulled = false; g.add(arrows);
  // morning light behind the exit
  const wh = mesh(g, plane(3, 3.2), new THREE.MeshBasicMaterial({ color: 0xfff6e0 }), out, 1.3, -a.d - 1.2); wh.castShadow = false; for (const s of [-1, 1]) mesh(g, plane(1.2, 3.2), M('', { color: 0xffffff }), out + s * 0.8, 1.3, -a.d - 0.8, 0, -s * H, 0).castShadow = false; b.add(M('concrete', {}), box(1.6, 0.1, 1.2), out, -0.05, -a.d - 0.8);

  // ---------- the toys: ten wait in the store room, five sleep in the maze ----------
  const L = HALL.c0 * C + 0.75, R = (HALL.c1 + 1) * C - 0.75, mon = i => plush('monster', { a: FURS[i][0], b: FURS[i][1], iris: [0x2a7fd0, 0x2f9a4a, 0x8a4a20][i % 3], dirt: 0.5 });
  const cast = [[plush('bear', { broken: true }), L, -1.3, 1.3], [mon(0), L, -2.9, 1.3], [doll({}), L, -4.5, 1.2], [robot(), L, -6.2, 1.3], [mon(3), L + 1.6, -0.8, 1.25], [plush('rabbit', { a: 0xb8a8a0, b: 0xe8d8d0, broken: true }), R, -1.3, 1.3], [mon(4), R, -2.9, 1.25], [jester(), R, -4.5, 1.15], [plush('monkey', { a: 0x5a3a22, b: 0xc89a70 }), R, -6.2, 1.3], [plush('bear', { a: 0xc79a62, b: 0xf0dcb0, dirt: 0.4 }), R - 1.6, -0.8, 1.35]].map(([t, x, z, s]) => { a.toy(t, x, 0, z, Math.atan2(entry - x, -4 - z), s); return t; });
  const nap = [0.22, 0.38, 0.54, 0.7, 0.84].map(k => { let i = Math.round(route.length * k); while (degree(open[route[i]]) > 2) i++; return route[i]; }), sleepers = [doll({ dress: 0xc8a0b0, hair: 0x2a1a10, hairB: 0x5a4030 }), scuttler(), mon(1), puppet(), mon(2)].map((t, i) => { const n = nap[i], d = DIRS.find(q => !(open[n] & q[2])), [x, z] = mid(n), X = x + d[0] * 0.78, Z = z - d[1] * 0.78; a.toy(t, X, 0, Z, Math.atan2(x - X, z - Z), 1.2); t.cell = n; t.bed = a.solid(X - 0.2, Z - 0.2, X + 0.2, Z + 0.2); return t; });
  const all = [...cast, ...sleepers]; all.forEach((t, i) => { t.side = ((i * 7) % 5 - 2) * 0.2; t.quick = 0.92 + (i * 5 % 7) * 0.03; if (t.strings) t.strings.visible = false; });

  // ---------- the chase ----------
  const F = a.flags; Object.assign(F, { on: false, alarm: 0, tries: 0, run: 0 }); const cell = p => id(clamp(Math.floor(p.x / C), 0, COLS - 1), clamp(Math.floor(-p.z / C), 0, ROWS - 1)), me = () => ({ x: G.p.pos.x - a.ox, z: G.p.pos.z - a.oz }), gentle = () => settings.scare === 'gentle', pa = { fx: 'pa', who: HOST }, tmp = V();
  const rest0 = () => { all.forEach((t, i) => { const [x, y, z, ry] = t.home; t.root.position.set(x, y, z); t.root.rotation.set(0, ry, 0); t.awake = false; t.wait = 0; t.follow = 0; t.shake = 0; t.k = 7; t.root.visible = true; t.pose(i < 10 && i % 3 ? POSE.stand : POSE.slump); t.pose({ head: [0.5, 0, rand(-0.2, 0.2)], jaw: 0.1 }).eyesOn(0, true).snap(); if (t.bed) t.bed.off = false; }); arrows.count = [1 + some.length, forks.length + 1, order.length][Math.min(F.tries, 2)]; arrows.count = Math.min(arrows.count, order.length); };
  rest0();
  const wake = (t, wait) => { t.awake = true; t.wait = wait; t.k = 9; t.follow = 8; t.lim = 1.6; t.eyesOn(0.9); t.pose({ ...POSE.stand, jaw: 0.35 }); if (t.bed) t.bed.off = true; G.sfx('servo', { at: t.headPos(), vol: 0.8, rate: rand(0.8, 1.3) }); };
  const line = (n, o) => { F.nextLine = G.time + rand(9, 15); return G.say(n, o); };
  const step = (t, dt, m, pc) => {
    const p = t.root.position, n = cell(p), d = F.d[n], near = d <= 1 || inHall(n % COLS, n / COLS | 0) && inHall(pc % COLS, pc / COLS | 0); let tx = m.x, tz = m.z;
    if (!near) { const q = DIRS.find(k => open[n] & k[2] && F.d[n + k[0] + k[1] * COLS] === d - 1), [x, z] = mid(n + q[0] + q[1] * COLS); tx = x + (q[1] ? t.side : 0); tz = z + (q[0] ? t.side : 0); }
    // slow when the player can see them, quicker when they are far behind, so nobody is ever safe for long
    const speed = (d > 12 ? 2.3 : d > 7 ? 1.55 : 1.02 + Math.min(0.2, F.time * 0.002)) * t.quick * (gentle() ? 0.85 : 1) * (1 - 0.07 * Math.min(4, F.tries)), dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1; t.beat = (t.beat || 0) + dt * 5.2 * speed; const s = Math.sin(t.beat), v = Math.min(l, speed * dt * (0.45 + 0.86 * Math.abs(s)));
    p.x += dx / l * v; p.z += dz / l * v; for (const o of all) if (o !== t && o.awake) { const ex = p.x - o.root.position.x, ez = p.z - o.root.position.z, e = Math.hypot(ex, ez); if (e < 0.62 && e > 0.001) { const k = (0.62 - e) * Math.min(1, dt * 5); p.x += ex / e * k; p.z += ez / e * k; } }
    const c2 = n % COLS, r2 = n / COLS | 0, w = 0.4; if (!(open[n] & 8)) p.x = Math.max(p.x, c2 * C + w); if (!(open[n] & 4)) p.x = Math.min(p.x, (c2 + 1) * C - w); if (!(open[n] & 2)) p.z = Math.min(p.z, -r2 * C - w); if (!(open[n] & 1)) p.z = Math.max(p.z, -(r2 + 1) * C + w);
    const want = Math.atan2(dx, dz), y = t.root.rotation.y; t.root.rotation.y = y + Math.atan2(Math.sin(want - y), Math.cos(want - y)) * (1 - Math.exp(-6 * dt)); p.y = Math.abs(s) * 0.035; t.gait += v * 0.9; t.k = 14;
    const arm = lerp(-0.7, -1.5, clamp((6 - d) / 4)); t.tg.body = [0.1, 0, s * 0.11]; t.tg.legL = [s * 0.55, 0, 0.03]; t.tg.legR = [-s * 0.55, 0, -0.03]; if (t.tg.knL) { t.tg.knL = [Math.max(0, -s) * 0.6, 0, 0]; t.tg.knR = [Math.max(0, s) * 0.6, 0, 0]; } t.tg.armL = [arm + s * 0.12, 0, 0.12]; t.tg.armR = [arm - s * 0.12, 0, -0.12]; t.jawT = d < 4 ? 0.55 : 0.25;
    return d;
  };
  a.ticks.push(dt => {
    if (G.area !== a) return; const flash = settings.flash === 'full' ? 0.35 + 0.65 * Math.max(0, Math.sin(G.time * 2.6)) : 0.6, v = F.alarm = damp(F.alarm, F.alarmT || 0, 3, dt), Li = [G.L.a, G.L.b], c = G.cam.position; if (G.state === 'end' || G.dawn) return;
    alarmM.emissiveIntensity = v * flash * 4; for (const q of alarms) { q.gl.material.opacity = v * flash * 0.5; q.d = q.at.distanceTo(c); } alarms.sort((p, q) => p.d - q.d); Li.forEach((l, i) => { const q = alarms[i]; l.color.set(0xff3a1c); l.position.copy(q.at); l.intensity = v * flash * 26 * smooth((13 - q.d) / 5); }); arrowM.color.setRGB(0.05, 0.5, 0.2).multiplyScalar(0.8 + 0.35 * Math.sin(G.time * 3));
    for (const t of all) t.root.visible = t.hugging || tmp.copy(t.root.position).setY(1).add(g.position).distanceTo(c) < 17;
    if (!F.on || G.ui.open || G.state !== 'play') return; F.time += dt;
    const m = me(), pc = cell(m); if (pc !== F.pc) { F.pc = pc; F.d = field(open, pc); if (exit[pc] < F.best) F.best = exit[pc]; } let near = 99, by = null;
    for (const t of all) {
      if (!t.awake) { if (t.bed && F.d[t.cell] >= 2 && (exit[pc] < exit[t.cell] - 1 || F.time > 80)) wake(t, 1.6); continue; }
      if ((t.wait -= dt) > 0) continue; const d = step(t, dt, m, pc); if (d < near) { near = d; by = t; } if (d <= 1 && Math.hypot(t.root.position.x - m.x, t.root.position.z - m.z) < 0.74) { hug(t); return; }
    }
    // a heartbeat that gets faster, and voices in the dark
    const k = clamp((7 - near) / 6); if (near < 8 && (F.beat -= dt) <= 0) { F.beat = lerp(1.35, 0.5, k); G.sfx('heart', { vol: 0.35 + k * 0.8, dry: true }); if (k > 0.5) G.fx.red = Math.max(G.fx.red, (k - 0.4) * (gentle() ? 0.1 : 0.35)); }
    if (by && (F.foot -= dt) <= 0) { F.foot = rand(0.5, 0.9); G.sfx(pick(['step1', 'step3', 'servo', 'scurry']), { at: by.headPos(), vol: 0.7, rate: rand(0.7, 0.95), ref: 1.2 }); }
    if (!G.snd.talking && F.time > 14 && !a.door.open) {
      if (near <= 2 && by && G.time > (F.nextBack || 0)) { const f = -Math.sin(G.p.yaw) * (by.root.position.x - m.x) - Math.cos(G.p.yaw) * (by.root.position.z - m.z); if (f < 0) { F.nextBack = G.time + 24; line('mz_behind', { at: by.headPos(), vol: 1.2 }); } }
      else if (exit[pc] > F.best + 4 && G.time > (F.nextWrong || 0)) { F.nextWrong = G.time + 26; F.best = exit[pc]; line('mz_wrong', pa); }
      else if (by && G.time > F.nextLine) line(pick(['mz_wait', 'mz_soft', 'giggle', 'play', 'hold']), { at: by.headPos(), vol: 1.1 });
    }
    if (exit[pc] <= 2 && !a.door.open) { G.openDoor(a); line('mz_out', pa); }
  });

  // ---------- the story of this room ----------
  a.begin = async again => {
    const run = ++F.run, off = () => run !== F.run || G.area !== a || G.state !== 'play', near = () => V(entry, 2.4, -HALL.r1 * C - 2); Object.assign(F, { on: false, time: 0, pc: -1, best: 99, beat: 0, foot: 0, nextLine: G.time + 22 }); G.goal(again ? 'Get ready to run.' : 'Go through the red gate.');
    if (!again) { await G.wait(1.3); if (off()) return; await G.speak('mz_in', { ...pa, at: a.W(...near()) }); const t0 = G.time; while (!off() && me().z > -3 && G.time - t0 < 6) await G.wait(0.1); } else { G.say('mz_again', pa); await G.wait(0.8); } if (off()) return;
    // everybody wakes up
    F.alarmT = 1; G.sfx('breaker', { vol: 0.8 }); G.sfx('sting1', { vol: 0.6, loud: true }); G.jolt(0.5); cast.forEach((t, i) => G.wait(i * 0.14).then(() => { if (run === F.run) wake(t, (again ? 3.4 : 4.6) - i * 0.14 + i * 0.22); })); G.snd.loop('show', gentle() ? 0.12 : 0.24, null, 0.62); F.on = true;
    G.goal('Escape the maze. Look for the green arrows.'); G.note(G.p.touch ? 'Run! Push your left thumb all the way.' : 'Run! Hold Shift.'); if (again) return;
    await G.wait(0.5); if (off()) return; await G.speak('mz_go', pa); if (off()) return; G.vm.screen('call'); await G.speak('mz_run', { fx: 'phone' }); G.vm.screen('nosignal');
  };
  // the toys pull the player down and hug. Then the screen goes dark
  async function hug(first) {
    const run = ++F.run, soft = gentle(), pl = G.p, m = me(), [cx, cz] = mid(cell(m)), eye0 = pl.eye, th = Math.atan2(first.root.position.x - m.x, first.root.position.z - m.z), ang = [0, 0.68, -0.68, 1.4, -1.4, PI], end = [0.92, 1, 1, 0.9, 0.9, 0.85], face = 0.2 * first.root.scale.x; F.on = false; G.state = 'caught'; G.busy++; pl.freeze(true); G.stats.hugs = (G.stats.hugs || 0) + 1; G.ui.card(null); G.note(''); G.snd.stopLoop('show', 0.6); G.snd.stopVoice(); G.vm.upT = 0; G.watch = () => first.headPos(_h).add(_up.set(0, face, 0)); F.alarmT = 0.3; G.eyeLum = 0.8; document.body.classList.add('hugged');
    const crew = [first, ...all.filter(t => t !== first && t.name !== 'scuttler').sort((p, q) => q.awake - p.awake || p.root.position.distanceTo(first.root.position) - q.root.position.distanceTo(first.root.position)).slice(0, 5)]; G.sfx('sting2', { vol: 0.8, loud: true }); G.jolt(soft ? 0.3 : 0.7); G.dark(0.5); await G.wait(0.28);
    // while the torch is out, they come close
    for (const t of all) if (!crew.includes(t)) { t.awake = false; if (t.root.position.distanceTo(first.root.position) < 3) t.root.position.set(...t.home.slice(0, 3)); }
    const x0 = m.x, z0 = m.z, place = (k, r) => { const x = lerp(x0, cx, k), z = lerp(z0, cz, k); pl.pos.x = x + a.ox; pl.pos.z = z + a.oz; crew.forEach((t, i) => { const q = th + ang[i], d = lerp(1.35, end[i], r) + (soft ? 0.2 : 0); t.root.position.set(x + Math.sin(q) * d, 0, z + Math.cos(q) * d); t.root.rotation.set(0, q + PI, 0); }); };
    crew.forEach((t, i) => { t.hugging = true; t.follow = 9; t.lim = 0.8; t.k = 6; t.shake = 0; t.pose({ ...POSE.stand, body: [0.08, 0, 0], armL: [-1.7, 0, 0.9], armR: [-1.7, 0, -0.9], jaw: 0.2 }).snap(); t.eyesOn(0.45, true); }); place(0.4, 0); first.headPos(tmp); const low = clamp(tmp.y + face + 0.08, 0.75, 1.4); G.eyeAt = first; await G.wait(0.35);
    G.sfx('cloth', { vol: 0.9 }); G.say('mz_hug', { fx: 'pa', who: HOST }); await G.tween(1.5, k => { place(0.4 + k * 0.6, smooth(k)); pl.eye = lerp(eye0, low, smooth(k)); });
    crew.forEach((t, i) => { t.k = 5; t.pose({ body: [0.2, 0, i ? 0.05 : 0], armL: [-2.05, 0, 0.12], armR: [-2.05, 0, -0.12], elL: [0.35, 0, -0.45], elR: [0.35, 0, 0.45], jaw: 0.35 }); }); G.sfx('t_soft', { vol: 1 }); await G.wait(0.5);
    // squeeze, and rock slowly from side to side
    for (let n = 0; n < 4; n++) { G.sfx('heart', { vol: 1.1 - n * 0.2, rate: 1 - n * 0.1, dry: true }); G.sfx('cloth', { vol: 0.6, rate: 0.8 }); if (!soft) { pl.shake = 0.12; G.fx.red = 0.25 + n * 0.1; } const f0 = G.post.u.uFade.value; await G.tween(0.85 + n * 0.1, k => { const s = Math.sin(k * PI); place(1, 1 + (n + k) * 0.09 + s * 0.12); crew.forEach((t, i) => { t.tg.head = [0, 0, Math.sin((n + k) * PI + i) * 0.22]; t.tg.body[2] = Math.sin((n + k) * PI) * 0.1; }); G.post.u.uFade.value = lerp(f0, 1 - (n + 1) * 0.16, k); }); }
    await G.fade(0, 1); G.watch = G.eyeAt = null; F.alarmT = G.eyeLum = 0; document.body.classList.remove('hugged'); crew.forEach(t => { t.hugging = false; }); if (run !== F.run) return; F.tries++; await G.speak('mz_dead', { vol: 1.3 });
    pl.unlock(); G.ui.caught(true, F.tries === 1 ? 'Next time there are more green arrows, and the toys are slower.' : 'Now there is a green arrow at every corner.', () => a.again());
  }
  a.again = async () => {
    G.ui.caught(false); G.snd.stopVoice(); a.door.set(false); a.door.angle = 0; G.white = false; rest0(); G.p.eye = 1.55; G.p.shake = G.p.kick = 0; G.fx.red = 0; G.p.place(a.ox + entry, a.oz - HALL.r1 * C - 1, 0); G.vm.upT = 1; G.vm.screen('nosignal'); G.torchT = 1; G.state = 'play'; G.busy--; G.p.freeze(false); G.p.lock(); G.fade(1, 0.9); a.begin(true);
  };
  a.done(); return a;
}
const _h = V(), _up = V();
