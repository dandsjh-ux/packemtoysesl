// Makes every spoken line with OpenRouter's free Fish Audio S3 Pro voice. Skips clips that already exist.
// Usage: set OPENROUTER_API_KEY, then   node tools/gen-audio.mjs [ids]     (ids remake just those clips)
// Also writes js/timings.js: when each word is spoken, so that subtitles follow the voice.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LINES, VOICES } from '../js/data.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'audio', 'voice'), TIMES = path.join(ROOT, 'js', 'timings.js');
fs.mkdirSync(OUT, { recursive: true });
const key = process.env.OPENROUTER_API_KEY;
if (!key) throw new Error('OPENROUTER_API_KEY not set');
const only = process.argv.length > 2 && process.argv.slice(2);
const times = fs.existsSync(TIMES) ? JSON.parse(fs.readFileSync(TIMES, 'utf8').replace(/^export default /, '').replace(/;\s*$/, '')) : {};
const jobs = Object.entries(LINES).filter(([id]) => only ? only.includes(id) : !fs.existsSync(path.join(OUT, id + '.mp3')));
console.log(jobs.length, 'clips to make');
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function tts(l) {
  for (let a = 0; a < 9; a++) {
    try {
      const r = await fetch('https://openrouter.ai/api/v1/audio/speech', {
        method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'fish-audio/s3-pro:free', voice: VOICES[l.v], input: l.t, response_format: 'mp3', timestamp_granularities: ['word'] }),
      });
      if (r.ok) { const j = await r.json(); if (j.audio?.length > 4000) return j; }
      else console.log('retry', r.status, (await r.text()).slice(0, 200));
    } catch (e) { console.log('error', e.message); }
    await sleep(5000 * (a + 1));
  }
  throw new Error('gave up');
}
const failed = [];
await Promise.all([0, 1].map(async () => {
  while (jobs.length) {
    const [id, l] = jobs.shift();
    try {
      const j = await tts(l), tmp = path.join(OUT, id + '.raw.mp3');
      fs.writeFileSync(tmp, Buffer.from(j.audio, 'base64'));
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-af', 'loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.12', '-ar', '32000', '-ac', '1', '-b:a', '56k', path.join(OUT, id + '.mp3')]);
      fs.unlinkSync(tmp);
      times[id] = j.words.map(w => [w.text, +w.start.toFixed(2), +w.end.toFixed(2)]);
      fs.writeFileSync(TIMES, 'export default ' + JSON.stringify(times).replace(/\],"/g, '],\n"') + ';\n');
      console.log('ok', id);
    } catch (e) { failed.push(id); console.log('FAILED', id, e.message); }
  }
}));
console.log('done. failed:', failed.join(' ') || 'none');
