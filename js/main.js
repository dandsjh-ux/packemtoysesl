// Start-up: loads everything, shows the title, starts the shift. Test hooks: ?skip=3 (start in room 3), ?q=low, ?auto, window.__G, await __step(secs)
import { setQuality, loadTextures } from './gfx.js';
import { settings } from './ui.js';
import { KID_FONTS } from './data.js';
import { Game } from './game.js';
const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), phone = matchMedia('(pointer: coarse)').matches;
if (!settings.quality) { settings.quality = phone ? 'medium' : 'high'; } if (q.get('q')) settings.quality = q.get('q'); setQuality(settings.quality);
const bar = v => { $('#bar i').style.width = Math.round(v * 100) + '%'; };
const why = e => { console.error(e); $('#loadmsg').textContent = 'The game could not start. ' + (location.protocol === 'file:' ? 'Open it from a web server, not by double-clicking the file.' : 'Reload the page. If that does not help, try another browser.'); };
(async () => {
  await Promise.all([document.fonts.load('800 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"'), ...KID_FONTS.map(f => document.fonts.load(`40px "${f}"`))]).catch(() => {}); const G = window.__G = new Game($('#gl')); const snd = G.snd.preload(); await loadTextures(v => bar(v * 0.45)); $('#loadmsg').textContent = 'Waking the toys...'; await G.build(v => bar(0.45 + v * 0.5)); if (!q.has('nosnd')) await Promise.race([snd, new Promise(r => setTimeout(r, 15000))]); bar(1);
  G.ui.sync(); const s = Game.load(), go = n => { $('#title').hidden = true; G.start(n); }; G.title(); $('#loading').hidden = true; $('#title').hidden = false; if (s?.room) { $('#cont').hidden = false; $('#cont').textContent = s.room === 8 ? 'Continue from the toy maze' : `Continue from room ${s.room}`; $('#cont').onclick = () => go(s.room); }
  $('#start').onclick = () => { G.clearSave(); go(0); }; requestAnimationFrame(t => G.loopFrame(t)); if (q.get('speed')) G.speed = +q.get('speed');
  window.__step = async (secs, fps = 30) => { G.manual = true; const n = Math.round(secs * fps); for (let i = 0; i < n; i++) { G.update(1 / fps); await null; await null; if (i % 3 === 0) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } G.frame(); }; if (q.has('skip')) go(+q.get('skip')); window.READY = true;
})().catch(why);
