// First-person movement: mouse and keyboard, or one thumb to walk and the other to look.
import { THREE, V, clamp, damp, lerp } from './gfx.js';

const reading = () => document.body.classList.contains('reading'); // a touch description is on screen
export class Player {
  constructor(cam, el) {
    this.cam = cam; this.el = el; this.pos = V(0, 0, 0); this.yaw = 0; this.pitch = 0; this.vel = V(); this.keys = {}; this.eye = 1.55; this.enabled = false; this.boxes = []; this.step = 0; this.bob = 0; this.sens = 1; this.touch = matchMedia('(pointer: coarse)').matches; this.ex = this.ey = 0;
    this.lean = 0; this.leanTo = null; this.kick = 0; this.shake = 0; this.fov = 70; this.move = { x: 0, y: 0 }; this.t = 0; this.onStep = null; this.onUse = null; this.onTap = null; this.radius = 0.28; this.tp = new Map();
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; this.keys[e.code] = true; if (this.enabled && !e.repeat && e.code !== 'Escape') this.lock(); if (this.enabled && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); if (!e.repeat && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) this.onUse?.(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; this.ex = this.ey = 0; });
    // The mouse always turns the camera, with no click needed. Best case: the browser captures the mouse. If it refuses,
    // the camera still follows the cursor, and keeps turning while the cursor rests near an edge of the window.
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) this.touch = false; });
    addEventListener('mousemove', e => {
      if (this.touch) return; if (this.locked()) this.ex = this.ey = 0; else { const over = e.target.closest?.('button'), z = (v, w) => { const n = v / w * 2 - 1; return over ? 0 : Math.sign(n) * clamp((Math.abs(n) - 0.82) / 0.18); }; this.ex = z(e.clientX, innerWidth); this.ey = z(e.clientY, innerHeight) * 0.6; }
      if (this.enabled && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) this.look(e.movementX * 0.0021, e.movementY * 0.0021);
    });
    document.documentElement.addEventListener('mouseleave', () => { this.ex = this.ey = 0; });
    el.addEventListener('mousedown', e => { if (this.touch || !this.enabled && !reading()) return; if (this.enabled) this.lock(); if (e.button === 0) this.onUse?.(); });
    document.addEventListener('pointerlockerror', () => this.retry()); document.addEventListener('pointerlockchange', () => { if (!this.locked()) return; this.tries = 0; if (!this.want) document.exitPointerLock(); });
    // touch: left half walks, right half looks, a short tap touches what you tapped
    el.addEventListener('touchstart', e => { e.preventDefault(); this.touch = true; for (const t of e.changedTouches) { const left = t.clientX < innerWidth * 0.42; this.tp.set(t.identifier, { x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, left: left && ![...this.tp.values()].some(p => p.left), t: performance.now(), far: 0 }); } this.stick(); }, { passive: false });
    el.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const p = this.tp.get(t.identifier); if (!p) continue; const dx = t.clientX - p.x, dy = t.clientY - p.y; p.x = t.clientX; p.y = t.clientY; p.far = Math.max(p.far, Math.hypot(p.x - p.x0, p.y - p.y0)); if (p.left) { const R = 62, mx = p.x - p.x0, my = p.y - p.y0, l = Math.hypot(mx, my), k = l > R ? R / l : 1; this.move.x = mx * k / R; this.move.y = my * k / R; if (l > R * 1.5) { p.x0 = p.x - mx / l * R * 1.5; p.y0 = p.y - my / l * R * 1.5; } } else if (this.enabled) this.look(dx * 0.0052, dy * 0.0046); } this.stick(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { const p = this.tp.get(t.identifier); if (!p) continue; if (p.left) this.move.x = this.move.y = 0; if (p.far < 12 && performance.now() - p.t < 320 && (this.enabled || reading())) this.onTap?.(p.x / innerWidth * 2 - 1, 1 - p.y / innerHeight * 2); this.tp.delete(t.identifier); } this.stick(); };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); this.stickEl = document.getElementById('stick');
  }
  stick() { const p = [...this.tp.values()].find(p => p.left); if (!this.stickEl) return; this.stickEl.style.display = p && this.enabled ? 'block' : 'none'; if (p) { this.stickEl.style.transform = `translate(${p.x0}px,${p.y0}px)`; this.stickEl.firstElementChild.style.transform = `translate(${this.move.x * 46}px,${this.move.y * 46}px)`; } }
  locked() { return document.pointerLockElement === this.el; }
  lock() { if (this.touch || this.locked() || !this.el.requestPointerLock) return; this.want = true; try { this.el.requestPointerLock()?.catch?.(() => this.retry()); } catch { this.retry(); } }
  // browsers refuse for about a second after Escape, so ask again a few times
  retry() { clearTimeout(this.rt); if (this.want && (this.tries = (this.tries || 0) + 1) < 4) this.rt = setTimeout(() => { if (this.want) this.lock(); }, 1300); }
  unlock() { this.want = false; this.tries = 0; clearTimeout(this.rt); if (this.locked()) document.exitPointerLock(); }
  look(dx, dy) { this.yaw -= dx * this.sens; this.pitch = clamp(this.pitch - dy * this.sens, -1.35, 1.35); }
  place(x, z, yaw) { this.pos.set(x, 0, z); this.yaw = yaw; this.pitch = 0; this.vel.set(0, 0, 0); }
  freeze(on) { this.enabled = !on; if (on) { this.keys = {}; this.move.x = this.move.y = 0; this.tp.clear(); this.stick(); } }
  // turn the head towards a point (scares, scripted looks)
  face(p, k, dt) { const dx = p.x - this.pos.x, dz = p.z - this.pos.z, y = Math.atan2(-dx, -dz), d = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); this.yaw += d * (1 - Math.exp(-k * dt)); this.pitch = damp(this.pitch, Math.atan2(p.y - this.eye, Math.hypot(dx, dz)), k, dt); }
  update(dt) {
    this.t += dt; const k = this.keys; let mx = 0, mz = 0; if (this.enabled && !this.touch && !this.locked() && (this.ex || this.ey)) this.look(this.ex * 1.6 * dt, this.ey * 1.5 * dt);
    if (this.enabled) { mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.move.x; mz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + this.move.y; }
    const l = Math.hypot(mx, mz), run = k.ShiftLeft || k.ShiftRight || Math.hypot(this.move.x, this.move.y) > 0.95, sp = (run ? 3.1 : 2.0) * Math.min(1, l); if (l > 0.01) { mx /= l; mz /= l; }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.vel.x = damp(this.vel.x, (mx * c + mz * s) * sp, 11, dt); this.vel.z = damp(this.vel.z, (-mx * s + mz * c) * sp, 11, dt);
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.collide();
    const v = Math.hypot(this.vel.x, this.vel.z); this.step += v * dt; if (this.step > (run ? 1.05 : 0.8)) { this.step = 0; this.onStep?.(v); } this.bob += v * dt * 3.9; this.amt = damp(this.amt || 0, Math.min(1, v / 2), 8, dt);
    this.lean = damp(this.lean, this.leanTo ? 1 : 0, 5, dt); this.kick = damp(this.kick, 0, 6, dt); this.shake = damp(this.shake, 0, 2.6, dt);
    const sh = this.shake, cam = this.cam, r = () => (Math.random() - 0.5) * sh; cam.position.set(this.pos.x + c * Math.cos(this.bob) * 0.016 * this.amt, this.eye + Math.abs(Math.sin(this.bob)) * 0.032 * this.amt + Math.sin(this.t * 1.5) * 0.006 + r() * 0.05, this.pos.z - s * Math.cos(this.bob) * 0.016 * this.amt);
    if (this.leanTo || this.lean > 0.01) { if (this.leanTo) this.leanAt = this.leanTo; const d = V().copy(this.leanAt).sub(cam.position), len = d.length(); cam.position.addScaledVector(d.normalize(), Math.min(0.55, Math.max(0, len - 0.62)) * this.lean); }
    cam.rotation.set(this.pitch + r() * 0.09 + this.kick * 0.12, this.yaw + r() * 0.09, r() * 0.07 + Math.sin(this.bob * 0.5) * 0.004 * this.amt, 'YXZ');
    const f = this.fov - this.lean * 9 - this.kick * 8; if (Math.abs(cam.fov - f) > 0.02) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  collide() {
    const R = this.radius; for (let n = 0; n < 2; n++) for (const b of this.boxes) {
      if (b.off) continue; const x = this.pos.x, z = this.pos.z, cx = clamp(x, b.x0, b.x1), cz = clamp(z, b.z0, b.z1), dx = x - cx, dz = z - cz, d = dx * dx + dz * dz; if (d >= R * R) continue;
      if (d > 1e-8) { const q = Math.sqrt(d); this.pos.x = cx + dx / q * R; this.pos.z = cz + dz / q * R; } else { const l = x - b.x0, r = b.x1 - x, u = z - b.z0, w = b.z1 - z, m = Math.min(l, r, u, w); if (m === l) this.pos.x = b.x0 - R; else if (m === r) this.pos.x = b.x1 + R; else if (m === u) this.pos.z = b.z0 - R; else this.pos.z = b.z1 + R; }
    }
  }
}
