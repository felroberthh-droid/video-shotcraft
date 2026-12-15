// Render: node tools/render.mjs --to 20.75 --out output/preview.mp4 [--stills 1.0,2.9,...]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createCanvas } from '/root/.claude/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import { registerBundledFonts, renderCodeAnimation, EASE, clamp } from '/root/.claude/skills/directing-stickman-videos/scripts/b-code-motion-kit.mjs';
const SKILL = '/root/.claude/skills/directing-stickman-videos';
registerBundledFonts(SKILL);
const A = await import('./art.mjs');
const { SCENES, P } = await import('./scenes.mjs');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const TO = Number(arg('--to', 45)), OUT = path.resolve(ROOT, arg('--out', 'output/film.mp4'));
const { W, H } = A;

// ---- captions: one cue per phrase; long phrases split at a word boundary (time by character share) ----
const meas = createCanvas(10, 10).getContext('2d');
const cues = [];
for (const p of Object.values(P)) {
  const words = p.text.split(' ');
  if (A.measureCaption(meas, p.text) <= A.CAPTION.maxW) { cues.push({ text: p.text, start: p.start, end: p.end }); continue; }
  let best = null;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); const w = Math.max(A.measureCaption(meas, a), A.measureCaption(meas, b)); const weak = /^(to|your|the|a|an|and|of|you|my|is)$/i.test(words[i - 1]) ? 400 : 0; const m = w + weak; if (w <= A.CAPTION.maxW && (!best || m < best.m)) best = { a, b, m }; }
  if (!best) throw new Error('caption cannot fit in two cues: ' + p.text);
  const split = p.start + (p.end - p.start) * (best.a.length + 0.5) / p.text.length;
  cues.push({ text: best.a, start: p.start, end: split }, { text: best.b, start: split, end: p.end });
}
cues.sort((a, b) => a.start - b.start);
for (let i = 0; i < cues.length; i++) { const nx = cues[i + 1]; cues[i].show = cues[i].start - 0.04; cues[i].hide = nx && nx.start - cues[i].end < 0.7 ? nx.start - 0.04 : cues[i].end + 0.35; }
fs.mkdirSync(path.join(ROOT, 'output'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'output/captions.json'), JSON.stringify(cues, null, 1));
const srt = cues.filter(c => c.start < TO).map((c, i) => { const f = s => { const ms = Math.round(Math.min(s, TO) * 1000); return new Date(ms).toISOString().slice(11, 23).replace('.', ','); }; return `${i + 1}\n${f(c.start)} --> ${f(c.hide)}\n${c.text}\n`; }).join('\n');
fs.writeFileSync(OUT.replace(/\.mp4$/, '.srt'), srt);

// ---- frame compositor with slide transitions ----
const offA = createCanvas(W, H), offB = createCanvas(W, H);
const TR = 0.32;
function drawScene(ctx, sc, t) { ctx.save(); sc.draw(ctx, Math.min(Math.max(t, sc.start), sc.end + TR)); ctx.restore(); }
const offMain = createCanvas(W, H), offGhost = createCanvas(W, H);
function drawFrame(ctx0, t) {
  const ctx = A.BOOK ? offMain.getContext('2d') : ctx0;
  const i = SCENES.findIndex(s => t >= s.start && t < s.end); const idx = i < 0 ? SCENES.length - 1 : i;
  const sc = SCENES[idx], prev = SCENES[idx - 1];
  if (prev && sc.enter === 'slide' && t < sc.start + TR) {
    const k = EASE.inOutCubic(clamp((t - sc.start) / TR));
    const a = offA.getContext('2d'), b = offB.getContext('2d');
    drawScene(a, prev, t); drawScene(b, sc, t);
    ctx.drawImage(offA, -W * k, 0); ctx.drawImage(offB, W * (1 - k), 0);
    ctx.fillStyle = 'rgba(43,38,34,0.9)'; ctx.fillRect(W * (1 - k) - 4, 0, 4, H);
  } else drawScene(ctx, sc, t);
  if (A.BOOK) {  // storybook finish: second pencil pass slightly off-register + watercolour paper texture
    ctx0.drawImage(offMain, 0, 0);
    ctx0.save(); ctx0.globalCompositeOperation = 'multiply'; ctx0.globalAlpha = 0.16; ctx0.drawImage(offMain, 2.2, 1.6); ctx0.globalAlpha = 1; ctx0.drawImage(A.PAPER_TEX, 0, 0); ctx0.restore();
  }
  const cue = cues.find(c => t >= c.show && t < c.hide);
  if (cue) A.captionPill(ctx0, cue.text, clamp((t - cue.show) / 0.08));
}

// ---- stills mode (for frame inspection) ----
const stills = arg('--stills', null);
if (stills) {
  const cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const dir = path.join(ROOT, 'output/stills'); fs.mkdirSync(dir, { recursive: true });
  for (const s of stills.split(',').map(Number)) { ctx.clearRect(0, 0, W, H); drawFrame(ctx, s); fs.writeFileSync(path.join(dir, `f${s.toFixed(2)}.png`), cv.toBuffer('image/png')); }
  console.log('stills ->', dir); process.exit(0);
}

// ---- soundtrack ----
const sfx = JSON.parse(fs.readFileSync(path.join(ROOT, 'sound.json'), 'utf8'));
const lib = path.join(SKILL, 'assets/b-audio-library/audio');
const cuesAudio = sfx.cues.filter(c => c.time < TO - 0.1).map(c => ({ sfx: path.join(lib, c.file), time: c.time, gain: c.gain, maxDur: c.maxDur }));
const bed = path.join(ROOT, 'audio/music-bed.wav');
if (!fs.existsSync(bed)) {
  const m = sfx.music;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(lib, 'music', m.a.file), '-i', path.join(lib, 'music', m.b.file), '-filter_complex',
    `[0:a]atrim=${m.a.offset}:${m.a.offset + m.switchAt + m.xfade},asetpts=PTS-STARTPTS,aresample=48000[a];[1:a]atrim=${m.b.offset}:${m.b.offset + 60},asetpts=PTS-STARTPTS,aresample=48000[b];[a][b]acrossfade=d=${m.xfade}:c1=tri:c2=tri[o]`,
    '-map', '[o]', '-t', '46', bed]);
}
await renderCodeAnimation({ width: W, height: H, fps: 30, duration: TO, drawFrame: (ctx, t) => drawFrame(ctx, t),
  audioSpec: { voicePath: path.join(ROOT, 'audio/voice.wav'), bgm: bed, bgmGain: sfx.music.gain, cues: cuesAudio }, outputMp4Path: OUT });
// platform loudness: -14 LUFS integrated, -1.5 dBTP; drop stray data streams
const tmp = OUT.replace(/\.mp4$/, '.norm.mp4');
execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', OUT, '-map', '0:v:0', '-map', '0:a:0', '-dn', '-map_chapters', '-1', '-map_metadata', '-1', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
fs.renameSync(tmp, OUT);
console.log('rendered', OUT);
