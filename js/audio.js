// Sound: spoken clips with word timings, effects placed in 3D space, room echo, phone and broken-speaker voices.
import TIMES from './timings.js';
import { LINES, ZH, clean } from './data.js';

const SFX = ['amb', 'hum', 'show', 'musicbox', 'sting1', 'sting2', 'sting3', 'cymbals', 'servo', 'powerdown', 'spark', 'breaker', 'flicker', 'lightsoff', 'step1', 'step2', 'step3', 'step4', 'door', 'slam', 'key', 'keyok', 'keybad', 'ring', 'rip', 'cloth', 'creak', 'zip', 'winch', 'heart', 'chain', 'scurry', 'drip', 'boing', 'crank', 'machine', 'growl', 'screech', 'heavy', 'bang', 'whoosh', 'click', 't_soft', 't_squelch', 't_crinkle', 't_clink'];

export class Sound {
  constructor() { this.buf = {}; this.raw = {}; this.ctx = null; this.vol = 1; this.scare = 1; this.voice = null; this.loops = {}; this.sub = null; this.embedded = window.PACK_AUDIO; }
  fetchRaw(url) { return this.raw[url] ||= this.embedded?.[url] ? Promise.resolve(Uint8Array.from(atob(this.embedded[url]), c => c.charCodeAt(0)).buffer) : (async () => { for (let i = 0; i < 4; i++) { try { const r = await fetch(url, AbortSignal.timeout ? { signal: AbortSignal.timeout(25000) } : {}); if (r.ok) return await r.arrayBuffer(); if (r.status === 404) return null; } catch {} await new Promise(r => setTimeout(r, 400 * (i + 1))); } delete this.raw[url]; return null; })(); }
  preload() { const q = [...SFX.map(s => `audio/sfx/${s}.mp3`), ...Object.keys(LINES).map(l => `audio/voice/${l}.mp3`)]; const run = async () => { while (q.length) await this.fetchRaw(q.shift()); }; return Promise.all([run(), run(), run(), run()]); }
  init() {
    if (this.ctx) return this.ctx.resume();
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(), g = (v, to) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
    this.master = g(this.vol, c.destination); const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.2; comp.connect(this.master); this.out = comp;
    this.sfx = g(0.9, comp); this.vox = g(1.15, comp); this.amb = g(0.8, comp);
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.exp(-i / d.length * 6.5) * 0.9; } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = g(0.55, comp); this.rev.connect(rg); this.revSend = g(0.35, this.rev);
    for (const s of SFX) this.load(`audio/sfx/${s}.mp3`, s); return c.resume();
  }
  async load(url, key) { if (this.buf[key]) return this.buf[key]; const r = await this.fetchRaw(url); if (!r || !this.ctx) return null; try { return this.buf[key] = await this.ctx.decodeAudioData(r.slice(0)); } catch { return null; } }
  setVol(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  listener(p, f) { if (!this.ctx) return; const l = this.ctx.listener, t = this.ctx.currentTime; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); } }
  panner(p, ref = 1.4) { const n = this.ctx.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = ref; n.rolloffFactor = 1.1; const s = q => { if (n.positionX) { n.positionX.value = q.x; n.positionY.value = q.y; n.positionZ.value = q.z; } else n.setPosition(q.x, q.y, q.z); }; s(p); n.move = s; return n; }
  // play an effect: at = place in the room, rate, loud = scaled by the scare setting
  play(name, { vol = 1, at, rate = 1, loop = false, loud = false, delay = 0, dry = false, ref } = {}) {
    if (!this.ctx || !this.buf[name]) return null; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[name]; s.playbackRate.value = rate; s.loop = loop; g.gain.value = vol * (loud ? this.scare : 1); s.connect(g); let last = g;
    if (at) { last = this.panner(at, ref); g.connect(last); } last.connect(this.sfx); if (!dry) last.connect(this.revSend); s.start(c.currentTime + delay); return { s, g, p: at ? last : null, stop: (f = 0.1) => { try { g.gain.setTargetAtTime(0, c.currentTime, f / 3); s.stop(c.currentTime + f * 2); } catch {} } };
  }
  loop(name, vol, at, rate = 1) { this.stopLoop(name); const h = this.play(name, { vol, at, rate, loop: true, dry: !at }); if (h) this.loops[name] = h; return h; }
  setLoop(name, vol, tc = 0.4) { const h = this.loops[name]; if (h) h.g.gain.setTargetAtTime(vol, this.ctx.currentTime, tc); }
  stopLoop(name, f = 0.3) { this.loops[name]?.stop(f); delete this.loops[name]; }
  stopAll() { for (const k in this.loops) this.stopLoop(k); this.stopVoice(); }
  stopVoice() { const v = this.voice; if (v) { this.voice = null; try { v.src.onended = null; v.src.stop(); } catch {} } this.sub?.('', ''); }
  // speak a line. fx: 'phone', 'pa' (broken speaker) or none. Returns {dur, src, rate(t), done}
  async say(id, { fx, at, vol = 1, sub = true, rate = 1, who } = {}) {
    // a slow connection must never freeze the game: after 3 seconds the line runs as subtitles without sound
    const b = await Promise.race([this.load(`audio/voice/${id}.mp3`, 'v_' + id), new Promise(r => setTimeout(r, 3000, null))]); this.stopVoice(); const words = wordsOf(id), dur = b ? b.duration / rate : ((words.at(-1)?.[2] || 2.4) + 0.6) / rate;
    if (!this.ctx) return { id, dur, t0: 0, src: null, words };
    if (!b) return this.voice = { id, src: null, dur, t0: this.ctx.currentTime, words, rate, sub, who, lines: sub ? chunk(id) : [] };
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; let n = s;
    const add = m => { n.connect(m); n = m; }, bq = (type, f, q = 0.7) => { const m = c.createBiquadFilter(); m.type = type; m.frequency.value = f; m.Q.value = q; add(m); }, sh = k => { const m = c.createWaveShaper(), a = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; a[i] = Math.tanh(x * k) / Math.tanh(k); } m.curve = a; add(m); };
    if (fx === 'phone') { bq('highpass', 420); bq('lowpass', 3100); sh(2.4); } else if (fx === 'pa') { bq('highpass', 260); bq('peaking', 1300, 1.4); sh(3); bq('lowpass', 4300); const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.8; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(s.playbackRate); lfo.start(); s.addEventListener('ended', () => lfo.stop()); }
    add(g); if (at) add(this.panner(at, 3)); n.connect(this.vox); if (fx === 'pa' || at) n.connect(this.revSend); s.start();
    const v = this.voice = { id, src: s, g, dur, t0: c.currentTime, words, rate, sub, who, lines: sub ? chunk(id) : [] }; s.onended = () => { if (this.voice === v) { this.voice = null; this.sub?.('', ''); } }; return v;
  }
  get talking() { return !!this.voice; }
  update() { const v = this.voice; if (!v) return; const t = (this.ctx.currentTime - v.t0) * v.rate; if (!v.src && t > v.dur * v.rate) { this.voice = null; this.sub?.('', ''); return; } if (!v.sub) return; let cur = null; for (const l of v.lines) if (t >= l.t - 0.08) cur = l; if (cur !== v.cur) { v.cur = cur; this.sub?.(cur?.text || '', v.who || '', cur?.zh || ''); } }
  duck(on) { if (!this.ctx) return; this.amb.gain.setTargetAtTime(on ? 0.4 : 0.8, this.ctx.currentTime, 0.3); }
}
// when each word is spoken. A line that has no recording yet gets a guess, so its subtitles still move along
const wordsOf = id => { if (TIMES[id]) return TIMES[id]; let t = 0.1; return clean(LINES[id].t).split(/\s+/).filter(x => /[a-z0-9]/i.test(x)).map(x => { const a = t, b = a + 0.16 + x.length * 0.045; t = b + (/[.!?]$/.test(x) ? 0.45 : 0.04); return [x, a, b]; }); };
// splits a line into subtitle pieces and finds when each piece starts
export function chunk(id) {
  const text = clean(LINES[id].t), parts = text.match(/[^.!?]+[.!?]+["']?\s*/g) || [text], w = wordsOf(id), out = []; let k = 0, acc = '', t = 0;
  for (const p of parts) { const n = p.split(/\s+/).filter(x => /[a-z0-9]/i.test(x)).length, st = w[Math.min(k, w.length - 1)]?.[1] ?? 0; if (!acc) t = st; acc += p; k += n; if ((acc.length > 46 && !/\.\.\.\s*$/.test(acc)) || p === parts[parts.length - 1]) { out.push({ t, text: acc.trim(), zh: ZH[id]?.[out.length] || '' }); acc = ''; } }
  return out;
}
