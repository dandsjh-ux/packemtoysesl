// Everything drawn over the 3D view: title, prompts, subtitles, keypad, notebook and shift report.
import { ROOMS } from './data.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const feels = t => /[^s]s$/.test(t) ? 'feel' : 'feels';
const cap = s => s[0] + s.slice(1).toLowerCase();
const def = { scare: 'full', flash: 'full', quality: '', zh: 'on', vol: 1, sens: 1 };
export const settings = (() => { try { return { ...def, ...JSON.parse(localStorage.getItem('packem2-set') || '{}') }; } catch { return { ...def }; } })();
export const saveSettings = () => { try { localStorage.setItem('packem2-set', JSON.stringify(settings)); } catch {} };

export class UI {
  constructor(G) {
    this.G = G; this.open = null; this.typed = ''; $('#keys').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((r, i) => `<div>${[...r].map(c => `<button data-k="${c}">${c}</button>`).join('')}${i === 2 ? '<button data-k="<" class="wide" aria-label="Delete">⌫</button>' : ''}</div>`).join('');
    $('#keys').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); this.key(b.dataset.k); } });
    $('#kenter').onclick = () => this.key('!'); $('#kclue').onclick = () => G.playClue(); for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => this.close();
    $('#bnote').onclick = () => this.toggle('note'); $('#bpause').onclick = () => this.toggle('pause'); $('#answer').onclick = () => G.answer?.(); $('#act').addEventListener('touchstart', e => { e.preventDefault(); G.use(); }, { passive: false }); $('#act').onclick = () => G.use(); $('#skip').onclick = () => { G.skip = true; };
    $('#hintb').onclick = () => { $('#hinttext').textContent = G.area.r?.hint || ''; $('#hintb').hidden = true; G.stats.hints++; G.area.hinted = true; };
    addEventListener('keydown', e => { if (['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName)) return; if (this.open === 'pad') { if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey) this.key(e.key.toUpperCase()); else if (e.key === 'Backspace') this.key('<'); else if (e.key === 'Enter') this.key('!'); else if (e.key === 'Escape') this.close(); e.preventDefault(); return; } if (e.repeat || G.state !== 'play') return; if (e.code === 'KeyN' || e.code === 'Tab') { e.preventDefault(); this.toggle('note'); } else if (e.code === 'KeyP') this.toggle('pause'); else if (e.code === 'Escape' && this.open) this.close(); else if (e.code === 'Escape' && !document.pointerLockElement) this.toggle('pause'); });
    let held = false; document.addEventListener('pointerlockchange', () => { const had = held; held = !!document.pointerLockElement; if (had && !held && G.state === 'play' && !this.open && !this.letGo && !G.p.touch) this.show('pause'); this.letGo = false; });
    this.form();
  }
  form() {
    const s = settings, sync = () => { for (const g of document.querySelectorAll('[data-set]')) for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', String(s[g.dataset.set]) === b.value); for (const r of document.querySelectorAll('[data-range]')) r.value = s[r.dataset.range]; };
    for (const g of document.querySelectorAll('[data-set]')) g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; s[g.dataset.set] = b.value; saveSettings(); sync(); this.G.applySettings(); });
    for (const r of document.querySelectorAll('[data-range]')) r.addEventListener('input', () => { s[r.dataset.range] = +r.value; saveSettings(); for (const o of document.querySelectorAll(`[data-range="${r.dataset.range}"]`)) o.value = r.value; this.G.applySettings(); }); this.sync = sync; sync();
    for (const b of document.querySelectorAll('[data-restart]')) b.onclick = () => { this.G.clearSave(); location.reload(); };
  }
  hud(on) { document.body.classList.toggle('playing', on); }
  goal(t) { const g = $('#goal'); if (g.textContent === t) return; g.textContent = t; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); }
  prompt(it, touch) { const id = it ? it.label + it.kind + !!touch : ''; if (id === this.pid) return; this.pid = id; const P = $('#prompt'); P.hidden = !it; $('#act').hidden = !it || !touch; $('#dot').classList.toggle('hot', !!it); if (!it) return; const verb = { touch: 'Touch', read: 'Read', door: 'Use', use: '' }[it.kind]; P.innerHTML = `${touch ? '' : '<kbd>E</kbd>'}<span>${verb ? verb + ': ' : ''}${esc(it.label)}</span>`; $('#act').textContent = { touch: 'Touch', read: 'Read', door: 'Keypad', use: 'Do it' }[it.kind]; }
  // English subtitle with Chinese below it (the Chinese can be turned off in the options). At the keypad it takes the place of the written clue, so the panel never covers it
  sub(t, who, zh) { this.last = [t, who, zh]; if (settings.zh === 'off') zh = ''; const s = $('#sub'), h = t ? (who ? `<b>${esc(who)}</b> ` : '') + esc(t) + (zh ? `<span lang="zh-Hans">${esc(zh)}</span>` : '') : ''; s.hidden = !t; s.innerHTML = this.said = h; if (this.open === 'pad') this.padClue(); }
  resub() { if (this.last?.[0]) this.sub(...this.last); }
  padClue() { const k = $('#kcluet'); if (!this.said) { k.textContent = this.a.r.clue; k.style.minHeight = ''; return; } k.style.minHeight = k.offsetHeight + 'px'; k.innerHTML = this.said; }
  note(t) { const n = $('#toast'); n.textContent = t; n.classList.remove('on'); if (!t) return; void n.offsetWidth; n.classList.add('on'); }
  card(c) { const d = $('#card'); if (!c) { d.classList.remove('on'); return; } d.innerHTML = c.blank ? `<small>${esc(c.thing)} ${feels(c.thing)}...</small><strong class="blank">${'<i></i>'.repeat(c.blank)}</strong><p>${esc(c.text)}</p>` : `<small>${esc(c.thing)}</small><strong>${esc(c.word)}</strong><p>${esc(c.text)}</p>`; d.classList.add('on'); }
  // how a touched object feels, in the middle of the screen. It stays until the student goes on
  read(c, touch) { const d = $('#read'); d.hidden = !c; document.body.classList.toggle('reading', !!c); if (!c) return; d.innerHTML = `<small>${esc(c.thing)}</small><p>${esc(c.text)}</p><strong>${esc(c.word)}</strong><em>${esc(c.end)}</em><button>Continue${touch ? '' : ' <kbd>E</kbd>'}</button>`; d.querySelector('button').onclick = () => { this.G.skip = true; }; }
  // after the hug: the only way on is to try the maze again, or to stop
  caught(on, tip, again) { $('#o-caught').hidden = !on; document.body.classList.toggle('over', on); if (!on) return; $('#ctip').textContent = tip; $('#again').onclick = again; $('#tohome').onclick = () => location.reload(); $('#again').focus({ preventScroll: true }); }
  ringing(on) { $('#call').hidden = !on; }
  skipper(on) { $('#skip').hidden = !on; }
  toggle(n) { if (this.open === n) this.close(); else if (!this.open && this.G.state === 'play' && !this.G.busy) this.show(n); }
  show(n) { if (this.open) return; this.open = n; this.letGo = true; if (!document.pointerLockElement) this.letGo = false; this.G.p.freeze(true); this.G.p.unlock(); if (n === 'note') this.fillNote(); if (n === 'pause') this.G.pause(true); $('#o-' + n).hidden = false; document.body.classList.add('over'); document.body.classList.toggle('atpad', n === 'pad'); }
  close() { const n = this.open; if (!n) return; this.open = null; $('#o-' + n).hidden = true; document.body.classList.remove('over', 'atpad'); this.G.p.freeze(false); if (n === 'pause') this.G.pause(false); if (this.G.state === 'play') this.G.p.lock(); this.onClose?.(n); }
  // ---- keypad ----
  pad(a, ready) { const r = a.r; this.a = a; this.ready = ready; this.typed = ''; $('#kdoor').textContent = 'DOOR ' + r.id; $('#kcluet').textContent = r.clue; $('#kask').textContent = ready ? `${r.thing} ${feels(r.thing)}...` : 'You have not touched it yet'; $('#o-pad').classList.toggle('off', !ready); this.msg(ready ? 'Type the word that says how it feels.' : 'Find the thing in the clue. Touch it. Then come back.', ''); this.boxes(); this.show('pad'); if (this.said) this.padClue(); }
  boxes() { const w = this.a.r.word, h = this.a.reveal || 0; $('#boxes').innerHTML = [...w].map((c, i) => { const t = this.typed[i]; return `<span class="${t ? 'full' : i < h ? 'ghost' : ''}${i === this.typed.length ? ' cur' : ''}">${t || (i < h ? c : '')}</span>`; }).join('') + (this.typed.length > w.length ? `<span class="full">${esc(this.typed.slice(w.length))}</span>` : ''); }
  msg(t, k) { const m = $('#kmsg'); m.textContent = t; m.className = k || ''; }
  key(k) { if (this.open !== 'pad' || this.lock) return; if (!this.ready) { this.G.sfx('keybad', { vol: 0.4 }); return; } if (k === '!') { if (this.typed.length) this.G.tryWord(this.a, this.typed); return; } if (k === '<') this.typed = this.typed.slice(0, -1); else if (this.typed.length < 13) this.typed += k; this.G.sfx('key', { vol: 0.5, rate: 0.95 + Math.random() * 0.1 }); this.boxes(); }
  // ---- notebook ----
  chartHTML(r) { return `<table>${r.chart.map(c => `<tr><th>${cap(c[0])}</th><td>${esc(c[1])}</td></tr>`).join('')}</table>`; }
  fillNote() { const a = this.G.area, r = a.r, f = this.G.found; $('#nroom').innerHTML = r ? `<h3>Room ${r.id}: ${esc(r.name)}</h3><p class="clue">${esc(r.clue)}</p>${a.sample ? `<p><b>${esc(r.thing)}:</b> ${esc(r.touch)}</p><p><b>${cap(r.word)}</b>: ${esc(r.def)}</p>` : '<p class="dim">You have not touched the right thing yet.</p>'}` : a.i === 8 ? '<h3>The Toy Floor</h3><p>Escape the maze. Look for the green arrows on the floor. Do not let the toys hug you!</p>' : '<h3>Welcome Hall</h3><p>The power went out. Find the breaker reset. It has a small red light.</p>'; $('#hintb').hidden = !r || !!a.hinted; $('#hinttext').textContent = a.hinted ? r.hint : ''; $('#nchart').innerHTML = r ? (a.chartSeen ? '<h3>Touch chart</h3>' + this.chartHTML(r) : '<h3>Touch chart</h3><p class="dim">There is a touch chart on a wall in this room.</p>') : '';
    const l = Object.values(f); $('#nwords').innerHTML = `<h3>Words you have felt (${l.length})</h3>` + (l.length ? `<table>${l.map(w => `<tr><th>${cap(w.word)}</th><td>${esc(w.def)} <em>${esc(w.thing.toLowerCase().replace(/^the /, ''))}</em></td></tr>`).join('')}</table>` : '<p class="dim">Touch things to collect words.</p>'); }
  chart(r) { $('#chartin').innerHTML = this.chartHTML(r); this.show('chart'); }
  // ---- end ----
  report() {
    const G = this.G, s = G.stats, found = Object.values(G.found), extra = found.filter(w => !w.door).length, mins = Math.max(1, Math.round(s.time / 60)); document.body.classList.remove('playing');
    $('#rstats').innerHTML = [[ROOMS.length, 'doors opened'], [extra + ' of 21', 'extra words felt'], [s.wrong, s.wrong === 1 ? 'wrong answer' : 'wrong answers'], [mins + ' min', 'on shift']].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
    $('#rwords').innerHTML = `<table>${ROOMS.map(r => `<tr><th>${cap(r.word)}</th><td>${esc(r.def)} <em>${esc(r.thing.toLowerCase().replace(/^the /, ''))}</em></td></tr>`).join('')}</table>`; const all = [...new Set([...ROOMS.map(r => r.word), ...found.map(w => w.word)])].map(w => w.toLowerCase()); $('#rchips').innerHTML = all.map(w => `<span data-w="${w}">${w}</span>`).join(''); const ta = $('#rtext');
    const count = () => { const t = ta.value.toLowerCase(), n = (t.match(/[a-z'’]+/g) || []).length; let u = 0; for (const c of $('#rchips').children) { const y = new RegExp('\\b' + c.dataset.w + '\\b').test(t); c.classList.toggle('used', y); u += y; } $('#rcount').textContent = `${n} words, ${u} touch ${u === 1 ? 'word' : 'words'} used`; $('#rdone').hidden = !(u >= 3 && n >= 30); }; ta.oninput = count; count(); $('#rcopy').onclick = async () => { const t = `NIGHT REPORT, Packem Toys\n\n${ta.value}`; try { await navigator.clipboard.writeText(t); $('#rcopy').textContent = 'Copied'; } catch { ta.select(); document.execCommand('copy'); $('#rcopy').textContent = 'Copied'; } setTimeout(() => { $('#rcopy').textContent = 'Copy report'; }, 1600); }; $('#report').hidden = false;
  }
}
