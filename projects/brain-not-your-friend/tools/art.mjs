// B2 Colorful Hand-Drawn drawing library for "Your Brain Is Not Your Friend" (native 1080x1920).
import { createCanvas, Path2D } from '/root/.claude/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import { clamp, lerp, EASE, createWarmPaperGrain } from '/root/.claude/skills/directing-stickman-videos/scripts/b-code-motion-kit.mjs';

export const W = 1080, H = 1920;
export const C = {
  ink: '#2B2622', paper: '#F2ECE0', paper2: '#F4EFE4', wall: '#E9DCC6', wallLine: '#D9C8AC',
  floor: '#7B5A3C', floorLine: '#5E4329', yellow: '#E5B53F', yellowSoft: '#F3D98A', orange: '#D9803A',
  blue: '#4F7196', blueSoft: '#A9BDD0', red: '#C2463B', sage: '#7E9B74', sageSoft: '#B9CBAE',
  gray: '#9A948C', graySoft: '#C9C3B8', brain: '#E9A094', brainDark: '#C9786C', white: '#FAF8F2', string: '#6E645A',
};
export const LOOK = process.env.LOOK || 'v4';          // v1 original flat, v2 heavy detail, v3 careful refinement, v4 storybook (pencil + watercolour)
export const DETAIL = LOOK === 'v2';
export const CEL = LOOK === 'v3';
export const BOOK = LOOK === 'v4';                       // storybook: pencil line + watercolour wash
if (BOOK) Object.assign(C, {
  ink: '#46372C', paper: '#F5E9D3', paper2: '#F4E7D0', wall: '#F1DEBF', wallLine: '#E2C9A2', floor: '#DDBB8B', floorLine: '#B7916A',
  yellow: '#F0C44E', yellowSoft: '#F7DF95', orange: '#E2893C', blue: '#4C7AB5', blueSoft: '#B3CBE6', red: '#D8473A',
  sage: '#8CAF79', sageSoft: '#C3D8AC', gray: '#A39C93', graySoft: '#D2CBC0', brain: '#F1A59E', brainDark: '#D9867D', white: '#FFFDF6', string: '#7A6A5C' });
if (CEL) Object.assign(C, {                               // slightly more harmonious, same hues
  wall: '#E8DAC2', floor: '#7A583B', floorLine: '#5F452D', yellow: '#E2B347', orange: '#D47E3C', blue: '#4E6E90',
  red: '#BF4A3C', sage: '#86A07B', sageSoft: '#BCCDB0', brain: '#E8A094', brainDark: '#C57A6E', white: '#FBF9F3' });
export const LW = BOOK ? 4.4 : CEL ? 5.0 : 5.5;
function darken(col, k) {
  if (typeof col !== 'string') return null;
  let r, g, b, a = 1; const m = col.match(/^#([0-9a-f]{6})$/i);
  if (m) { const n = parseInt(m[1], 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else { const q = col.match(/rgba?\(([^)]+)\)/); if (!q) return null; [r, g, b, a = 1] = q[1].split(',').map(Number); }
  // shift toward a warm brown instead of grey/black, like a second flat paint layer
  const f = 1 - k; return `rgba(${Math.round(r * f + 60 * k * 0.35)},${Math.round(g * f + 40 * k * 0.35)},${Math.round(b * f + 30 * k * 0.35)},${a})`;
}
// one flat, slightly darker paint tone on the side away from the light (top-left) — no gradients, no hatching
function cel(ctx, cx, cy, r, { rect = false, k = 0.12 } = {}) {
  const base = ctx.fillStyle, dark = darken(base, k); if (!dark) return;
  ctx.save(); ctx.clip(); ctx.fillStyle = dark;
  if (rect) { ctx.fillRect(cx + r * 0.62, cy - r * 3, r * 3, r * 6); ctx.fillRect(cx - r * 3, cy + r * 0.62, r * 6, r * 3); }
  else { ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); ctx.fillStyle = base; const p = new Path2D(); p.ellipse(cx - r * 0.13, cy - r * 0.16, r * 1.0, r * 1.0, 0, 0, Math.PI * 2); ctx.fill(p); }
  ctx.restore();
}
export function sh(ctx, k = 1) { if (!DETAIL) return; ctx.shadowColor = `rgba(70,45,25,${0.32 * k})`; ctx.shadowBlur = 20; ctx.shadowOffsetX = 11; ctx.shadowOffsetY = 16; }
export function nsh(ctx) { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; }
// form shading inside the current path: light from the top-left, core shadow bottom-right
export function shade(ctx, cx, cy, r, { dark = 'rgba(90,55,30,0.24)', light = 'rgba(255,255,255,0.38)', rect = false, k } = {}) {
  if (BOOK) return wash(ctx, cx, cy, r, { rect });
  if (CEL) return cel(ctx, cx, cy, r, { rect, k });
  if (!DETAIL) return;
  ctx.save(); ctx.clip();
  const g = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx - r * 0.1, cy - r * 0.1, r * 1.45);
  g.addColorStop(0, light); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(0.68, 'rgba(0,0,0,0)'); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); ctx.globalAlpha *= 0.45; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); ctx.globalAlpha /= 0.45;
  // hand-drawn hatching in the core shadow
  ctx.strokeStyle = 'rgba(43,38,34,0.19)'; ctx.lineWidth = Math.max(1.3, r * 0.026); ctx.lineCap = 'round';
  const hp = new Path2D(); for (let i = -8; i <= 8; i++) { const ox = cx + r * 0.6 + i * r * 0.09; hp.moveTo(ox - r * 0.5, cy + r * 1.05); hp.lineTo(ox + r * 0.35, cy + r * 0.25); } ctx.stroke(hp);
  ctx.restore();
} // bold-but-fine ink width at 1080 wide

export const ease = (t, a, b, name = 'outCubic') => (t <= a ? 0 : t >= b ? 1 : (EASE[name] || EASE.outCubic)((t - a) / (b - a)));
export const win = (t, a, b) => t >= a && t < b;
export const pop = (t, t0, d = 0.38) => (t < t0 ? 0 : t >= t0 + d ? 1 : EASE.outBack((t - t0) / d));

// ---------- backgrounds ----------
const grain = createWarmPaperGrain(W, H, 2026);
function fibers(ctx, seed) {
  let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  ctx.save(); ctx.strokeStyle = 'rgba(120,100,70,0.05)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 140; i++) { const x = r() * W, y = r() * H, a = r() * Math.PI, l = 8 + r() * 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
  ctx.restore();
}
function finish(ctx, seed) {
  ctx.drawImage(grain, 0, 0); fibers(ctx, seed);
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,70,40,0.10)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
export function makeBg(kind) {
  const cv = createCanvas(W, H); const ctx = cv.getContext('2d');
  if (kind === 'paper' || kind === 'paper2') {
    ctx.fillStyle = kind === 'paper' ? C.paper : C.paper2; ctx.fillRect(0, 0, W, H);
  } else if (kind === 'room') {
    ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, 1330);
    ctx.fillStyle = C.floor; ctx.fillRect(0, 1330, W, H - 1330);
    ctx.strokeStyle = C.floorLine; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (const [y, x0, x1] of [[1420, 40, 520], [1470, 600, 1040], [1560, 80, 700], [1650, 380, 1060], [1760, 0, 560], [1850, 620, 1080]]) {
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 4, x1, y - 2); ctx.stroke();
    }
    ctx.fillStyle = '#F6F0E4'; ctx.fillRect(0, 1300, W, 30);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(W, 1300); ctx.moveTo(0, 1330); ctx.lineTo(W, 1330); ctx.stroke();
  } else if (kind === 'park') {
    ctx.fillStyle = '#EEE9DA'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.sageSoft; ctx.fillRect(0, 1330, W, H - 1330);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1330); ctx.bezierCurveTo(300, 1322, 700, 1338, W, 1328); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,110,70,0.45)'; ctx.lineWidth = 2.5;
    for (const [x, y] of [[90, 1420], [260, 1600], [620, 1450], [880, 1580], [470, 1760], [960, 1820], [150, 1840]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 16); ctx.moveTo(x + 12, y); ctx.lineTo(x + 14, y - 20); ctx.moveTo(x + 22, y); ctx.lineTo(x + 18, y - 14); ctx.stroke(); }
    // tree
    ctx.fillStyle = '#8B6A4A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(960, 1330); ctx.lineTo(975, 980); ctx.lineTo(1005, 980); ctx.lineTo(1020, 1330); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.sage; ctx.beginPath();
    for (const [x, y, r] of [[930, 900, 110], [1040, 860, 120], [1000, 760, 100], [900, 790, 80]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
    ctx.fill(); ctx.stroke();
  } else if (kind === 'hill') {
    ctx.fillStyle = '#F1EBDD'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.sageSoft; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 1330); ctx.bezierCurveTo(380, 1320, 520, 900, 1080, 720); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill(); ctx.stroke();
    // winding path toward hilltop
    ctx.fillStyle = '#E6D3AE'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(470, 1335); ctx.bezierCurveTo(640, 1250, 560, 1110, 760, 1000); ctx.bezierCurveTo(880, 930, 900, 860, 990, 790);
    ctx.lineTo(1010, 782); ctx.bezierCurveTo(940, 870, 920, 950, 800, 1030); ctx.bezierCurveTo(640, 1140, 760, 1260, 600, 1340); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (DETAIL) detailBg(ctx, kind); else if (CEL) detailBgV3(ctx, kind); else if (BOOK) { bookBg(ctx, kind); return cv; }
  finish(ctx, kind.length * 97);
  return cv;
}

// ---------- text ----------
export function heading(ctx, text, x, y, { size = 78, color = C.ink, alpha = 1, scale = 1, align = 'left', rot = -0.02 } = {}) {
  if (alpha <= 0.01 || scale <= 0.01) return;
  if (BOOK) return bookHeading(ctx, text, x, y, { size, color, alpha, scale, align, rot });
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  ctx.font = `700 ${size}px "Chalk", "ComicNeueBold", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(250,247,238,0.9)'; ctx.lineWidth = 10; ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore();
}
export function label(ctx, text, x, y, { size = 44, color = C.ink, alpha = 1, align = 'center', rot = 0 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(x, y); ctx.rotate(rot);
  ctx.font = `700 ${size}px "Chalk", "ComicNeueBold", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(text, 0, 0); ctx.restore();
}
export const CAPTION = { size: 61, cx: 540, cy: 1513, maxW: 860 };
export function captionPill(ctx, text, alpha = 1) {
  if (!text || alpha <= 0.01) return;
  if (BOOK) return bookCaption(ctx, text, alpha);
  const { size, cx, cy } = CAPTION;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `600 ${size}px "NotoSans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width, padX = 36, h = Math.round(size * 1.62);
  ctx.shadowColor = 'rgba(60,45,30,0.16)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = 'rgba(249,246,236,0.96)'; ctx.beginPath(); ctx.roundRect(cx - w / 2 - padX, cy - h / 2, w + padX * 2, h, 18); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(182,173,155,0.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#231F1D'; ctx.fillText(text, cx, cy + 2); ctx.restore();
}
export function measureCaption(ctx, text) { ctx.save(); ctx.font = `600 ${CAPTION.size}px "NotoSans", sans-serif`; const w = ctx.measureText(text).width; ctx.restore(); return w; }

// ---------- stickman ----------
export const POSE = {
  down: { L: [-22, -114, -30, -80], R: [22, -114, 30, -80] },
  hips: { L: [-38, -128, -14, -96], R: [38, -128, 14, -96] },
  flinch: { L: [-40, -150, -26, -196], R: [40, -150, 26, -196] },
  holdUpR: { L: [-22, -114, -30, -80], R: [36, -184, 56, -226] },
  waveR: { L: [-22, -114, -30, -80], R: [46, -176, 62, -228] },
  pointR: { L: [-22, -114, -30, -80], R: [50, -160, 98, -166] },
  pushR: { L: [-22, -114, -30, -80], R: [44, -164, 86, -184] },
  phone: { L: [-22, -114, -30, -80], R: [30, -118, 18, -142] },
  armsUp: { L: [-46, -190, -60, -242], R: [46, -190, 60, -242] },
  cross: { L: [-30, -132, 18, -126], R: [30, -132, -18, -122] },
  reachHead: { L: [-22, -114, -30, -80], R: [34, -170, 14, -212] },
  puppetL: { L: [-48, -176, -40, -230], R: [22, -114, 30, -80] },
};
export function mixPose(a, b, k) { const o = {}; for (const s of ['L', 'R']) o[s] = a[s].map((v, i) => lerp(v, b[s][i], k)); return o; }

export function stickman(ctx, o) {
  const { x, footY, s = 2, pose = POSE.down, gaze = 0, mouth = 'flat', eyes = 'dot', brows = null, tilt = 0, lean = 0,
    walkPhase = 0, walkAmp = 0, sweat = 0, scarf = null, bob = 0, sx = 1, sy = 1, blink = false } = o;
  ctx.save(); ctx.translate(x, footY); ctx.rotate(lean); ctx.scale(s * sx, s * sy);
  const lw = LW / s;
  ctx.fillStyle = BOOK ? 'rgba(120,85,50,0.16)' : DETAIL ? 'rgba(40,32,24,0.22)' : CEL ? 'rgba(40,32,24,0.13)' : 'rgba(40,32,24,0.10)'; ctx.beginPath(); ctx.ellipse(DETAIL ? 7 : 0, 3, DETAIL ? 38 : 30, DETAIL ? 7.5 : 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, bob);
  ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const hipY = -82, shY = -156, neckY = -168, headY = -198;
  if (o.sit) {
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(side * 7 + 40, hipY + 2); ctx.lineTo(side * 7 + 44, -2); ctx.stroke(); }
  } else for (const side of [-1, 1]) {
    const ph = walkPhase + (side === 1 ? 0 : Math.PI);
    const stride = Math.sin(ph) * 20 * walkAmp, lift = Math.max(0, -Math.cos(ph)) * 10 * walkAmp;
    const fx = side * (17 * (1 - walkAmp * 0.4)) + stride, fy = -lift - bob;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(fx * 0.55 + 3 * walkAmp, (hipY + fy) * 0.5 - lift * 0.3); ctx.lineTo(fx, fy); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(0, neckY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, shY); ctx.lineTo(pose.L[0], pose.L[1]); ctx.lineTo(pose.L[2], pose.L[3]);
  ctx.moveTo(0, shY); ctx.lineTo(pose.R[0], pose.R[1]); ctx.lineTo(pose.R[2], pose.R[3]); ctx.stroke();
  if (scarf) { ctx.fillStyle = scarf; ctx.beginPath(); ctx.roundRect(-16, -176, 32, 13, 5); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, -165); ctx.lineTo(14, -138); ctx.lineTo(24, -142); ctx.lineTo(14, -166); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.translate(0, headY); ctx.rotate(tilt);
  nsh(ctx); ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); sh(ctx, 0.8); ctx.fill(); nsh(ctx); shade(ctx, 0, 0, 29, { dark: 'rgba(130,100,70,0.30)', light: 'rgba(255,255,255,0.9)' }); ctx.stroke();
  const gx = gaze * 7; ctx.fillStyle = C.ink; ctx.lineWidth = 2.4;
  if (blink || eyes === 'closed') { ctx.beginPath(); ctx.moveTo(gx - 10, -4); ctx.lineTo(gx - 3, -4); ctx.moveTo(gx + 3, -4); ctx.lineTo(gx + 10, -4); ctx.stroke(); }
  else if (eyes === 'happy') { ctx.beginPath(); ctx.arc(gx - 6.5, -2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.moveTo(gx + 10.5, -2); ctx.arc(gx + 6.5, -2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { const r = eyes === 'wide' ? 3.4 : (CEL ? 2.4 : 2.1), ry = eyes === 'wide' ? 4.2 : (CEL ? 3.4 : 3.0); ctx.beginPath(); ctx.ellipse(gx - 6.5, -4, r, ry, 0, 0, Math.PI * 2); ctx.ellipse(gx + 6.5, -4, r, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  if (BOOK) { ctx.save(); ctx.fillStyle = 'rgba(232,120,110,0.32)'; ctx.beginPath(); ctx.ellipse(gx - 15, 6, 5.5, 3.6, 0, 0, Math.PI * 2); ctx.ellipse(gx + 15, 6, 5.5, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (!brows && eyes !== 'happy') { ctx.beginPath(); ctx.moveTo(gx - 11, -12); ctx.quadraticCurveTo(gx - 6.5, -14.5, gx - 3, -12.5); ctx.moveTo(gx + 3, -12.5); ctx.quadraticCurveTo(gx + 6.5, -14.5, gx + 11, -12); ctx.stroke(); } }
  if (brows === 'worried') { ctx.beginPath(); ctx.moveTo(gx - 12, -12); ctx.lineTo(gx - 3, -15); ctx.moveTo(gx + 3, -15); ctx.lineTo(gx + 12, -12); ctx.stroke(); }
  if (brows === 'determined') { ctx.beginPath(); ctx.moveTo(gx - 12, -15); ctx.lineTo(gx - 3, -11); ctx.moveTo(gx + 3, -11); ctx.lineTo(gx + 12, -15); ctx.stroke(); }
  if (brows === 'raised') { ctx.beginPath(); ctx.moveTo(gx - 11, -14); ctx.quadraticCurveTo(gx - 6.5, -18, gx - 2, -14); ctx.moveTo(gx + 2, -14); ctx.quadraticCurveTo(gx + 6.5, -18, gx + 11, -14); ctx.stroke(); }
  ctx.beginPath();
  if (mouth === 'smile') { if (CEL) ctx.arc(gx + 1, 4, 6.5, 0.35, Math.PI - 0.35); else ctx.arc(gx + 1, 5, 7, 0.2, Math.PI - 0.2); }
  else if (mouth === 'grin') { ctx.moveTo(gx - 8, 6); ctx.quadraticCurveTo(gx + 1, 20, gx + 10, 6); ctx.closePath(); ctx.fillStyle = C.ink; ctx.fill(); }
  else if (mouth === 'frown') ctx.arc(gx + 1, 15, 6.5, Math.PI + 0.3, -0.3);
  else if (mouth === 'o') { ctx.ellipse(gx + 1, 10, 4.2, 5.4, 0, 0, Math.PI * 2); }
  else if (mouth === 'wavy') { ctx.moveTo(gx - 7, 9); ctx.quadraticCurveTo(gx - 3.5, 5, gx, 9); ctx.quadraticCurveTo(gx + 3.5, 13, gx + 7, 9); }
  else { ctx.moveTo(gx - 5, 9); ctx.lineTo(gx + 6, 9); }
  ctx.stroke();
  if (sweat > 0.02) { ctx.globalAlpha *= sweat; ctx.fillStyle = '#9CC0DE'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(34, -18); ctx.quadraticCurveTo(28, -4, 34, -2); ctx.quadraticCurveTo(40, -4, 34, -18); ctx.fill(); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}
export const handAbs = (o, side) => { const s = o.s ?? 2, p = (o.pose || POSE.down)[side]; return [o.x + p[2] * s, o.footY + p[3] * s + (o.bob || 0) * s]; };
export const headTop = (o) => [o.x, o.footY - (o.s ?? 2) * 227 + (o.bob || 0) * (o.s ?? 2)];
export const headCenter = (o) => [o.x, o.footY - (o.s ?? 2) * 198 + (o.bob || 0) * (o.s ?? 2)];

// ---------- brain character ----------
const LOBES = [[0, -1], [0.55, -0.88], [0.92, -0.42], [1, 0.12], [0.8, 0.62], [0.32, 0.9], [-0.3, 0.9], [-0.8, 0.62], [-1, 0.12], [-0.92, -0.42], [-0.55, -0.88]];
export function brain(ctx, o) {
  const { x, y, s = 1, expr = 'neutral', look = 0, armL = [-150, 40], armR = [150, 40], legs = true, rot = 0, sq = 1, helmet = 0 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s * sq);
  const lw = LW / s, rx = 100, ry = 78;
  ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = lw;
  if (legs) { ctx.beginPath(); ctx.moveTo(-30, 70); ctx.lineTo(-38, 128); ctx.lineTo(-52, 130); ctx.moveTo(30, 70); ctx.lineTo(38, 128); ctx.lineTo(52, 130); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-rx * 0.86, 20); ctx.quadraticCurveTo((armL[0] - rx * 0.86) / 2, 20 + (armL[1] - 20) / 2 - 18, armL[0], armL[1]);
  ctx.moveTo(rx * 0.86, 20); ctx.quadraticCurveTo((armR[0] + rx * 0.86) / 2, 20 + (armR[1] - 20) / 2 - 18, armR[0], armR[1]); ctx.stroke();
  // lobed body
  ctx.beginPath();
  for (let i = 0; i < LOBES.length; i++) {
    const a = LOBES[i], b = LOBES[(i + 1) % LOBES.length];
    const ax = a[0] * rx, ay = a[1] * ry, bx = b[0] * rx, by = b[1] * ry;
    const mx = (ax + bx) / 2, my = (ay + by) / 2, len = Math.hypot(mx, my) || 1, bulge = 1.22;
    if (i === 0) ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx / len * Math.hypot(mx, my) * bulge, my / len * Math.hypot(mx, my) * bulge, bx, by);
  }
  ctx.closePath(); ctx.fillStyle = C.brain; sh(ctx); ctx.fill(); nsh(ctx); shade(ctx, 0, 0, 112, { dark: 'rgba(150,55,45,0.38)', light: 'rgba(255,236,226,0.6)' }); ctx.stroke();
  // folds
  ctx.strokeStyle = C.brainDark; ctx.lineWidth = lw * 0.62;
  ctx.beginPath(); ctx.moveTo(0, -ry * 1.02); ctx.bezierCurveTo(-12, -50, 12, -40, 0, -22);
  ctx.moveTo(-70, -36); ctx.bezierCurveTo(-52, -54, -34, -30, -30, -50); ctx.moveTo(70, -36); ctx.bezierCurveTo(52, -54, 34, -30, 30, -50);
  ctx.moveTo(-88, 22); ctx.bezierCurveTo(-74, 6, -70, 40, -58, 30); ctx.moveTo(88, 22); ctx.bezierCurveTo(74, 6, 70, 40, 58, 30);
  ctx.moveTo(-34, 62); ctx.quadraticCurveTo(-20, 50, -8, 66); ctx.moveTo(34, 62); ctx.quadraticCurveTo(20, 50, 8, 66); ctx.stroke();
  // face
  const gx = look * 9; ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = lw * 0.62;
  if (expr === 'happy' || expr === 'proud') { ctx.beginPath(); ctx.arc(gx - 18, 8, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.moveTo(gx + 25, 8); ctx.arc(gx + 18, 8, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { const r = expr === 'alarm' ? 5.5 : 3.6, ry2 = expr === 'alarm' ? 7 : 5; ctx.beginPath(); ctx.ellipse(gx - 18, 6, r, ry2, 0, 0, Math.PI * 2); ctx.ellipse(gx + 18, 6, r, ry2, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath();
  if (expr === 'sly') { ctx.moveTo(gx - 28, -6); ctx.lineTo(gx - 9, 0); ctx.moveTo(gx + 9, 0); ctx.lineTo(gx + 28, -6); ctx.moveTo(gx - 12, 28); ctx.quadraticCurveTo(gx + 4, 36, gx + 16, 22); }
  else if (expr === 'angry') { ctx.moveTo(gx - 28, -8); ctx.lineTo(gx - 9, 0); ctx.moveTo(gx + 9, 0); ctx.lineTo(gx + 28, -8); ctx.moveTo(gx - 10, 32); ctx.quadraticCurveTo(gx, 24, gx + 10, 32); }
  else if (expr === 'alarm') { ctx.moveTo(gx - 26, -12); ctx.lineTo(gx - 10, -15); ctx.moveTo(gx + 10, -15); ctx.lineTo(gx + 26, -12); ctx.ellipse(gx, 30, 7, 9, 0, 0, Math.PI * 2); }
  else if (expr === 'happy' || expr === 'proud') { ctx.moveTo(gx - 14, 24); ctx.quadraticCurveTo(gx, 40, gx + 14, 24); }
  else if (expr === 'innocent') { ctx.moveTo(gx - 26, -10); ctx.quadraticCurveTo(gx - 18, -16, gx - 10, -10); ctx.moveTo(gx + 10, -10); ctx.quadraticCurveTo(gx + 18, -16, gx + 26, -10); ctx.moveTo(gx + 4, 30); ctx.arc(gx, 30, 4, 0, Math.PI * 2); }
  else { ctx.moveTo(gx - 9, 28); ctx.lineTo(gx + 9, 28); }
  ctx.stroke();
  if (BOOK) { ctx.save(); ctx.fillStyle = 'rgba(226,96,96,0.30)'; ctx.beginPath(); ctx.ellipse(gx - 34, 22, 11, 6.5, 0, 0, Math.PI * 2); ctx.ellipse(gx + 34, 22, 11, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (expr === 'neutral' || expr === 'happy' || expr === 'proud') { ctx.beginPath(); ctx.moveTo(gx - 27, -9); ctx.quadraticCurveTo(gx - 18, -15, gx - 10, -10); ctx.moveTo(gx + 10, -10); ctx.quadraticCurveTo(gx + 18, -15, gx + 27, -9); ctx.stroke(); } }
  if (helmet > 0.01 && BOOK) { knightHelmet(ctx, helmet, lw); }
  else if (helmet > 0.01) {
    ctx.save(); ctx.globalAlpha *= clamp(helmet * 3); ctx.translate(0, -(1 - helmet) * 160);
    ctx.fillStyle = '#B9B6AE'; ctx.strokeStyle = C.ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-96, -18); ctx.bezierCurveTo(-96, -120, 96, -120, 96, -18); ctx.lineTo(70, -14); ctx.lineTo(-70, -14); ctx.closePath(); ctx.fill(); shade(ctx, 0, -60, 100, { light: 'rgba(255,255,255,0.75)' }); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -94); ctx.lineTo(0, -16); ctx.stroke();
    ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(0, -94); ctx.bezierCurveTo(30, -140, 70, -130, 86, -150); ctx.bezierCurveTo(70, -110, 40, -100, 0, -94); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
export const brainHand = (o, side) => { const s = o.s ?? 1, a = side === 'L' ? (o.armL || [-150, 40]) : (o.armR || [150, 40]); return [o.x + a[0] * s, o.y + a[1] * s * (o.sq ?? 1)]; };

// ---------- props ----------
export function line(ctx, pts, { color = C.ink, lw = LW, dash = null } = {}) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
}
export function curve(ctx, x1, y1, cx, cy, x2, y2, { color = C.string, lw = 2.4, p = 1 } = {}) {
  if (p <= 0.01) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath();
  const n = 30; for (let i = 0; i <= n * p; i++) { const u = i / n; const px = (1 - u) ** 2 * x1 + 2 * (1 - u) * u * cx + u * u * x2, py = (1 - u) ** 2 * y1 + 2 * (1 - u) * u * cy + u * u * y2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.stroke(); ctx.restore();
}
export function arrow(ctx, x1, y1, cx, cy, x2, y2, p = 1, color = C.ink, lw = 5) {
  if (p <= 0.01) return;
  curve(ctx, x1, y1, cx, cy, x2, y2, { color, lw, p });
  if (p > 0.92) { const a = Math.atan2(y2 - cy, x2 - cx); line(ctx, [[x2 - Math.cos(a - 0.5) * 24, y2 - Math.sin(a - 0.5) * 24], [x2, y2], [x2 - Math.cos(a + 0.5) * 24, y2 - Math.sin(a + 0.5) * 24]], { color, lw }); }
}
export function balloon(ctx, x, y, r, { color = C.yellow, face = 'smile', alpha = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = LW;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r, 0, 0, Math.PI * 2); sh(ctx); ctx.fill(); nsh(ctx); shade(ctx, x, y, r, { dark: 'rgba(160,90,20,0.35)' }); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 9, y + r + 12); ctx.lineTo(x, y + r - 2); ctx.lineTo(x + 9, y + r + 12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, r * 0.66, Math.PI * 1.15, Math.PI * 1.45); ctx.stroke();
  ctx.strokeStyle = C.ink; ctx.fillStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x - 18, y - 8, 4.5, 0, Math.PI * 2); ctx.arc(x + 18, y - 8, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y + 6, 20, 0.25, Math.PI - 0.25); ctx.stroke(); ctx.restore();
}
export function burst(ctx, x, y, r, p, color = C.yellow) {
  if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.globalAlpha *= 1 - p; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.2, r0 = r * (0.5 + p * 0.6), r1 = r * (0.9 + p * 0.9); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke(); }
  ctx.fillStyle = color; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.6, d = r * (0.6 + p * 1.4); ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + p * p * 80); ctx.rotate(a + p * 4); ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(14, -4); ctx.lineTo(-4, 12); ctx.closePath(); ctx.fill(); ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
export function cloud(ctx, cx, cy, rx, ry, { fill = C.white, stroke = C.ink, lw = LW, alpha = 1, scale = 1, bumps = 9, tail = null } = {}) {
  if (alpha <= 0.01 || scale <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = lw / scale;
  if (tail) { for (const [tx, ty, tr] of tail) { ctx.beginPath(); ctx.arc(tx - cx, ty - cy, tr, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  ctx.beginPath();
  for (let i = 0; i < bumps; i++) { const a0 = i / bumps * Math.PI * 2, a1 = (i + 1) / bumps * Math.PI * 2, am = (a0 + a1) / 2; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a0) * rx, Math.sin(a0) * ry); ctx.quadraticCurveTo(Math.cos(am) * rx * 1.32, Math.sin(am) * ry * 1.32, Math.cos(a1) * rx, Math.sin(a1) * ry); }
  ctx.closePath(); sh(ctx, 0.7); ctx.fill(); nsh(ctx); shade(ctx, 0, 0, Math.max(rx, ry), { dark: 'rgba(90,70,50,0.16)', light: 'rgba(255,255,255,0.3)' }); ctx.stroke(); ctx.restore();
}
export function speech(ctx, x, y, w, h, tailX, tailY, { fill = C.white, alpha = 1, scale = 1 } = {}) {
  if (alpha <= 0.01 || scale <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = fill; ctx.strokeStyle = C.ink; ctx.lineWidth = LW / scale; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); sh(ctx, 0.8); ctx.fill(); nsh(ctx); ctx.stroke();
  const bx = clamp(tailX - x, -w / 2 + 40, w / 2 - 40) * 0.6;
  ctx.beginPath(); ctx.moveTo(bx - 22, h / 2 - 3); ctx.lineTo((tailX - x), (tailY - y)); ctx.lineTo(bx + 22, h / 2 - 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fill; ctx.fillRect(bx - 20, h / 2 - 8, 40, 7); ctx.restore();
}
export function stopSign(ctx, x, y, r, rot = 0, scale = 1) {
  if (scale <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.fillStyle = '#8B6A4A'; ctx.beginPath(); ctx.rect(-7, r * 0.8, 14, r * 1.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.red; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); sh(ctx); ctx.fill(); nsh(ctx); shade(ctx, 0, 0, r, { dark: 'rgba(80,10,10,0.35)', light: 'rgba(255,200,190,0.35)' }); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); } ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#FFF8EC'; ctx.font = `700 ${Math.round(r * 0.52)}px "ComicNeueBold", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', 0, 3);
  ctx.restore();
}
export function door(ctx, x, y, w, h, { color = C.blue, glow = 0, open = 0, bright = false } = {}) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.lineJoin = 'round';
  ctx.fillStyle = '#F6F0E4'; ctx.beginPath(); ctx.rect(x - 22, y - 22, w + 44, h + 22); sh(ctx); ctx.fill(); nsh(ctx); ctx.stroke();
  // opening light
  const lg = ctx.createLinearGradient(x, y, x, y + h); lg.addColorStop(0, '#FFF2C2'); lg.addColorStop(1, '#F6C95A');
  ctx.fillStyle = lg; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
  if (glow > 0.01) {
    ctx.save(); ctx.globalAlpha = clamp(glow) * 0.5; { const gg = ctx.createLinearGradient(0, y + h, 0, y + h + 170); gg.addColorStop(0, '#F7D774'); gg.addColorStop(1, 'rgba(247,215,116,0)'); ctx.fillStyle = gg; }
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + 260 * glow, y + h + 170); ctx.lineTo(x - 300 * glow, y + h + 170); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // door leaf (swings: width shrinks toward hinge on the right)
  const leafW = w * (1 - open * 0.82);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + w - leafW, y + (open * 18)); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - leafW, y + h - open * 18); ctx.closePath(); ctx.fill(); if (DETAIL) { ctx.save(); ctx.clip(); const dg = ctx.createLinearGradient(x, 0, x + w, 0); dg.addColorStop(0, 'rgba(255,255,255,0.18)'); dg.addColorStop(0.6, 'rgba(0,0,0,0)'); dg.addColorStop(1, 'rgba(20,20,40,0.28)'); ctx.fillStyle = dg; ctx.fillRect(x, y, w, h); ctx.restore(); } else if (BOOK) { wash(ctx, x + w / 2, y + h / 2, w / 2, { rect: true }); } else if (CEL) { ctx.save(); ctx.clip(); ctx.fillStyle = darken(color, 0.12); ctx.fillRect(x + w - leafW * 0.16, y - 20, leafW * 0.2, h + 40); ctx.restore(); } ctx.stroke();
  if (open < 0.4) {
    ctx.strokeStyle = 'rgba(30,30,40,0.55)'; ctx.lineWidth = 3;
    const px = x + w - leafW; ctx.strokeRect(px + leafW * 0.14, y + h * 0.08, leafW * 0.72, h * 0.36); ctx.strokeRect(px + leafW * 0.14, y + h * 0.52, leafW * 0.72, h * 0.38);
    ctx.fillStyle = '#C9A24A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px + leafW * 0.12, y + h * 0.5, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  if (glow > 0.01 && open < 0.05) { ctx.save(); ctx.globalAlpha = clamp(glow); ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 4, y + h - 3); ctx.lineTo(x + w - 4, y + h - 3); ctx.moveTo(x + 3, y + 6); ctx.lineTo(x + 3, y + h - 6); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
export function sun(ctx, x, y, r, t, { alpha = 1, face = true } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.lineCap = 'round';
  ctx.save(); ctx.rotate(t * 0.5); ctx.strokeStyle = C.orange; ctx.lineWidth = 7;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r + 18), Math.sin(a) * (r + 18)); ctx.lineTo(Math.cos(a) * (r + 46 + 6 * Math.sin(t * 4 + i)), Math.sin(a) * (r + 46 + 6 * Math.sin(t * 4 + i))); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); shade(ctx, 0, 0, r, { dark: 'rgba(200,100,20,0.35)', light: 'rgba(255,250,220,0.8)' }); ctx.stroke();
  if (face) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.12, 5, 0, Math.PI * 2); ctx.arc(r * 0.3, -r * 0.12, 5, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.32, 0.25, Math.PI - 0.25); ctx.stroke(); }
  ctx.restore();
}
export function stormCloud(ctx, x, y, s, t, { rain = 0, flash = 0, alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (rain > 0.01) { ctx.save(); ctx.globalAlpha *= rain; ctx.strokeStyle = '#6E8CB0'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 0; i < 16; i++) { const rx = x - 150 * s + (i * 23 * s) % (300 * s), ry = y + 40 * s + ((t * 520 + i * 67) % (260 * s)); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 8, ry + 26); ctx.stroke(); } ctx.restore(); }
  if (flash > 0.01) { ctx.save(); ctx.globalAlpha *= flash; ctx.fillStyle = C.yellow; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); const bx = x + 20 * s, by = y + 50 * s; ctx.moveTo(bx, by); ctx.lineTo(bx - 40 * s, by + 110 * s); ctx.lineTo(bx - 8 * s, by + 104 * s); ctx.lineTo(bx - 34 * s, by + 200 * s); ctx.lineTo(bx + 40 * s, by + 80 * s); ctx.lineTo(bx + 6 * s, by + 86 * s); ctx.lineTo(bx + 30 * s, by); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  cloud(ctx, x, y, 150 * s, 70 * s, { fill: '#6F6B68', bumps: 8 });
  ctx.fillStyle = '#F4EFE4'; ctx.beginPath(); ctx.arc(x - 30 * s, y - 6 * s, 5 * s, 0, Math.PI * 2); ctx.arc(x + 30 * s, y - 6 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#F4EFE4'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(x - 46 * s, y - 24 * s); ctx.lineTo(x - 16 * s, y - 16 * s); ctx.moveTo(x + 46 * s, y - 24 * s); ctx.lineTo(x + 16 * s, y - 16 * s); ctx.moveTo(x - 16 * s, y + 26 * s); ctx.quadraticCurveTo(x, y + 14 * s, x + 16 * s, y + 26 * s); ctx.stroke();
  ctx.restore();
}
export function signpost(ctx, x, footY, { tiltNew = 0 } = {}) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.lineJoin = 'round';
  ctx.fillStyle = '#8B6A4A'; ctx.beginPath(); ctx.rect(x - 11, footY - 470, 22, 470); sh(ctx, 0.8); ctx.fill(); nsh(ctx); ctx.stroke();
  // SAME OLD (left, gray)
  ctx.fillStyle = C.graySoft; ctx.beginPath(); ctx.moveTo(x + 20, footY - 450); ctx.lineTo(x - 190, footY - 450); ctx.lineTo(x - 230, footY - 410); ctx.lineTo(x - 190, footY - 370); ctx.lineTo(x + 20, footY - 370); ctx.closePath(); sh(ctx, 0.8); ctx.fill(); nsh(ctx); ctx.stroke();
  label(ctx, 'SAME OLD', x - 100, footY - 408, { size: 40, color: '#55504A' });
  ctx.save(); ctx.translate(x, footY - 300); ctx.rotate(tiltNew);
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(200, -40); ctx.lineTo(240, 0); ctx.lineTo(200, 40); ctx.lineTo(-20, 40); ctx.closePath(); sh(ctx, 0.8); ctx.fill(); nsh(ctx); ctx.stroke();
  label(ctx, 'NEW LIFE', 104, 2, { size: 40 });
  ctx.restore(); ctx.restore();
}
export function phone(ctx, x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = '#3E4A57'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-14, -24, 28, 48, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = C.blueSoft; ctx.fillRect(-10, -18, 20, 34); ctx.restore();
}
export function stamp(ctx, text, x, y, { size = 70, color = C.red, rot = -0.18, scale = 1, alpha = 1 } = {}) {
  if (scale <= 0.01 || alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  ctx.font = `700 ${size}px "ComicNeueBold", sans-serif`; const w = ctx.measureText(text).width;
  ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2 - 18, -size * 0.62, w + 36, size * 1.24, 10); ctx.stroke();
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4); ctx.restore();
}
export function questionMark(ctx, x, y, size, color = C.orange, alpha = 1, rot = 0) { label(ctx, '?', x, y, { size, color, alpha, rot }); }
export function notes(ctx, x, y, t, alpha = 1) {
  if (alpha <= 0.01) return;
  for (let i = 0; i < 2; i++) {
    const ph = (t * 0.8 + i * 0.5) % 1, nx = x + i * 46 + Math.sin(ph * 6) * 8, ny = y - ph * 90;
    ctx.save(); ctx.globalAlpha *= alpha * (1 - ph); ctx.fillStyle = C.blue; ctx.strokeStyle = C.blue; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(nx, ny, 11, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(nx + 10, ny - 2); ctx.lineTo(nx + 10, ny - 44); ctx.quadraticCurveTo(nx + 24, ny - 36, nx + 26, ny - 24); ctx.stroke(); ctx.restore();
  }
}
export function shield(ctx, x, y, s = 1, rot = 0) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.fillStyle = C.blue; ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, -80); ctx.bezierCurveTo(40, -66, 62, -70, 70, -74); ctx.bezierCurveTo(74, 10, 50, 60, 0, 86); ctx.bezierCurveTo(-50, 60, -74, 10, -70, -74); ctx.bezierCurveTo(-62, -70, -40, -66, 0, -80); ctx.closePath(); sh(ctx); ctx.fill(); nsh(ctx); shade(ctx, 0, 0, 85, { dark: 'rgba(10,20,50,0.35)' }); ctx.stroke();
  ctx.fillStyle = C.yellow; ctx.lineWidth = 3.5; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 32, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - 4); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function sparkle(ctx, x, y, r, p, color = C.yellow) {
  if (p <= 0 || p >= 1) return; const k = Math.sin(p * Math.PI);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.3 : r, a = -Math.PI / 2 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

// ---------- detail layer for backgrounds ----------
function softCloud(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.strokeStyle = 'rgba(43,38,34,0.55)'; ctx.lineWidth = 3 / s;
  ctx.beginPath(); ctx.moveTo(-90, 20); ctx.bezierCurveTo(-110, -20, -60, -40, -40, -20); ctx.bezierCurveTo(-30, -60, 30, -60, 40, -24); ctx.bezierCurveTo(70, -40, 110, -10, 90, 20); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function flower(ctx, x, y, c) {
  ctx.save(); ctx.strokeStyle = 'rgba(70,100,60,0.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 2, y - 22); ctx.stroke();
  ctx.fillStyle = c; ctx.strokeStyle = 'rgba(43,38,34,0.7)'; ctx.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.arc(x + 2 + Math.cos(a) * 6, y - 24 + Math.sin(a) * 6, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#F6E7B0'; ctx.beginPath(); ctx.arc(x + 2, y - 24, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function tufts(ctx, list, color = 'rgba(70,100,60,0.5)') {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const [x, y] of list) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 16); ctx.moveTo(x + 12, y); ctx.lineTo(x + 14, y - 22); ctx.moveTo(x + 22, y); ctx.lineTo(x + 18, y - 14); ctx.stroke(); }
  ctx.restore();
}
function lightPool(ctx, x, y, r, a = 0.35) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,244,214,${a})`); g.addColorStop(1, 'rgba(255,244,214,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function detailBg(ctx, kind) {
  if (kind === 'paper' || kind === 'paper2') {
    lightPool(ctx, 260, 360, 1100, 0.45);
    // faint table/ground horizon and soft floor shadow band
    const g = ctx.createLinearGradient(0, 1250, 0, 1500); g.addColorStop(0, 'rgba(150,120,80,0)'); g.addColorStop(1, 'rgba(150,120,80,0.10)'); ctx.fillStyle = g; ctx.fillRect(0, 1250, W, 670);
    ctx.strokeStyle = 'rgba(43,38,34,0.10)'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = 1395 + i * 95; ctx.beginPath(); ctx.moveTo(60 + i * 20, y); ctx.quadraticCurveTo(540, y + 6, 1020 - i * 20, y - 2); ctx.stroke(); }
  } else if (kind === 'room') {
    // wallpaper stripes
    for (let x = 0; x < W; x += 72) { ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(x, 0, 30, 1050); }
    // wainscot
    ctx.fillStyle = '#DCC8A8'; ctx.fillRect(0, 1050, W, 250); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1050); ctx.lineTo(W, 1050); ctx.stroke();
    ctx.strokeStyle = 'rgba(43,38,34,0.35)'; ctx.lineWidth = 2.5; for (let x = 30; x < W; x += 210) { ctx.strokeRect(x, 1080, 170, 190); }
    // window with curtains (left)
    ctx.save(); ctx.fillStyle = '#F6F0E4'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; sh(ctx, 0.7); ctx.fillRect(70, 400, 280, 400); nsh(ctx); ctx.strokeRect(70, 400, 280, 400);
    const sky = ctx.createLinearGradient(0, 420, 0, 780); sky.addColorStop(0, '#BFD3E2'); sky.addColorStop(1, '#E8EEE6'); ctx.fillStyle = sky; ctx.fillRect(90, 420, 240, 360); ctx.lineWidth = 4; ctx.strokeRect(90, 420, 240, 360);
    ctx.beginPath(); ctx.moveTo(210, 420); ctx.lineTo(210, 780); ctx.moveTo(90, 600); ctx.lineTo(330, 600); ctx.stroke();
    softCloud(ctx, 160, 500, 0.45); ctx.restore();
    ctx.save(); ctx.fillStyle = C.orange; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    for (const [x0, d] of [[52, 1], [368, -1]]) { ctx.beginPath(); ctx.moveTo(x0, 380); ctx.lineTo(x0 + d * 60, 380); ctx.quadraticCurveTo(x0 + d * 30, 600, x0 + d * 50, 830); ctx.lineTo(x0 - d * 6, 830); ctx.closePath(); sh(ctx, 0.6); ctx.fill(); nsh(ctx); ctx.stroke(); }
    ctx.fillStyle = '#8B6A4A'; ctx.fillRect(30, 368, 360, 14); ctx.strokeRect(30, 368, 360, 14); ctx.restore();
    // sunbeam from the window onto the floor
    ctx.save(); const bg2 = ctx.createLinearGradient(200, 600, 600, 1700); bg2.addColorStop(0, 'rgba(255,240,195,0.32)'); bg2.addColorStop(1, 'rgba(255,240,195,0.05)'); ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.moveTo(90, 420); ctx.lineTo(330, 420); ctx.lineTo(860, 1800); ctx.lineTo(300, 1800); ctx.closePath(); ctx.fill(); ctx.restore();
    // floor plank tones + corner occlusion
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'; ctx.fillRect(0, 1330 + i * 100, W, 100); }
    const ao = ctx.createLinearGradient(0, 1330, 0, 1420); ao.addColorStop(0, 'rgba(30,20,10,0.30)'); ao.addColorStop(1, 'rgba(30,20,10,0)'); ctx.fillStyle = ao; ctx.fillRect(0, 1330, W, 90);
    const ao2 = ctx.createLinearGradient(0, 1300, 0, 1250); ao2.addColorStop(0, 'rgba(60,40,20,0.14)'); ao2.addColorStop(1, 'rgba(60,40,20,0)'); ctx.fillStyle = ao2; ctx.fillRect(0, 1250, W, 50);
  } else if (kind === 'park') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1330); sky.addColorStop(0, '#D8E4EA'); sky.addColorStop(1, '#F1ECDD'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1330);
    softCloud(ctx, 760, 330, 0.9); softCloud(ctx, 300, 470, 0.6);
    // distant hills
    ctx.fillStyle = '#CFD9C4'; ctx.strokeStyle = 'rgba(43,38,34,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1240); ctx.bezierCurveTo(200, 1150, 380, 1180, 560, 1230); ctx.bezierCurveTo(720, 1160, 900, 1150, 1080, 1220); ctx.lineTo(1080, 1335); ctx.lineTo(0, 1335); ctx.closePath(); ctx.fill(); ctx.stroke();
    // bushes
    ctx.fillStyle = '#93AE86'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; for (const [x, r] of [[80, 70], [170, 55], [560, 60]]) { ctx.beginPath(); ctx.arc(x, 1335, r, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = C.sageSoft; ctx.fillRect(0, 1332, W, H - 1332);
    const gg = ctx.createLinearGradient(0, 1332, 0, H); gg.addColorStop(0, 'rgba(255,255,255,0.12)'); gg.addColorStop(1, 'rgba(40,70,40,0.18)'); ctx.fillStyle = gg; ctx.fillRect(0, 1332, W, H - 1332);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1332); ctx.lineTo(W, 1332); ctx.stroke();
    tufts(ctx, [[90, 1420], [260, 1600], [620, 1450], [880, 1580], [470, 1760], [960, 1820], [150, 1840], [700, 1680], [380, 1500]]);
    for (const [x, y, c] of [[120, 1470, C.yellow], [430, 1560, C.red], [650, 1600, C.yellow], [900, 1470, C.orange], [300, 1700, C.blueSoft], [820, 1760, C.red]]) flower(ctx, x, y, c);
    // tree with shading + cast shadow
    ctx.fillStyle = 'rgba(40,60,30,0.20)'; ctx.beginPath(); ctx.ellipse(1010, 1342, 120, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8B6A4A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 1332); ctx.lineTo(975, 980); ctx.lineTo(1005, 980); ctx.lineTo(1020, 1332); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.sage; ctx.beginPath(); for (const [x, y, r] of [[930, 900, 110], [1040, 860, 120], [1000, 760, 100], [900, 790, 80]]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); }
    sh(ctx); ctx.fill(); nsh(ctx); shade(ctx, 980, 830, 170, { dark: 'rgba(30,60,30,0.35)', light: 'rgba(230,245,210,0.35)' }); ctx.stroke();
  } else if (kind === 'hill') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1330); sky.addColorStop(0, '#D6E2EA'); sky.addColorStop(1, '#F3EDDF'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 1330);
    softCloud(ctx, 260, 430, 0.8); softCloud(ctx, 560, 300, 0.55);
    ctx.fillStyle = '#D3DCC6'; ctx.strokeStyle = 'rgba(43,38,34,0.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1100); ctx.bezierCurveTo(240, 980, 420, 1040, 620, 1000); ctx.bezierCurveTo(780, 960, 900, 900, 1080, 900); ctx.lineTo(1080, 1400); ctx.lineTo(0, 1400); ctx.closePath(); ctx.fill(); ctx.stroke();
    // redraw main hill and path over the distant layer, with shading
    ctx.fillStyle = C.sageSoft; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 1330); ctx.bezierCurveTo(380, 1320, 520, 900, 1080, 720); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); const hg = ctx.createLinearGradient(1080, 720, 300, 1700); hg.addColorStop(0, 'rgba(255,255,230,0.25)'); hg.addColorStop(1, 'rgba(40,70,40,0.22)'); ctx.fillStyle = hg; ctx.fillRect(0, 700, W, H); ctx.restore(); ctx.stroke();
    ctx.fillStyle = '#E6D3AE'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(470, 1335); ctx.bezierCurveTo(640, 1250, 560, 1110, 760, 1000); ctx.bezierCurveTo(880, 930, 900, 860, 990, 790);
    ctx.lineTo(1010, 782); ctx.bezierCurveTo(940, 870, 920, 950, 800, 1030); ctx.bezierCurveTo(640, 1140, 760, 1260, 600, 1340); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(120,100,70,0.35)'; for (const [x, y] of [[560, 1290], [620, 1200], [700, 1080], [800, 990], [900, 900], [600, 1320]]) { ctx.beginPath(); ctx.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); }
    tufts(ctx, [[120, 1420], [300, 1560], [200, 1740], [840, 1300], [960, 1150], [700, 1560], [900, 1700], [420, 1820]]);
    for (const [x, y, c] of [[160, 1500, C.yellow], [380, 1650, C.red], [880, 1400, C.yellow], [760, 1720, C.orange], [980, 1560, C.blueSoft], [260, 1850, C.red]]) flower(ctx, x, y, c);
  }
}

// ---------- v3: restrained extra details on the original backgrounds ----------
function simpleCloud(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#FBF8F0'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3 / s; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-80, 18); ctx.bezierCurveTo(-96, -12, -58, -30, -38, -14); ctx.bezierCurveTo(-28, -48, 26, -48, 36, -18); ctx.bezierCurveTo(64, -30, 96, -4, 80, 18); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function smallFlower(ctx, x, y, c) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 18); ctx.stroke();
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 1, y - 24, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F6E7B0'; ctx.beginPath(); ctx.arc(x + 1, y - 24, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function detailBgV3(ctx, kind) {
  if (kind === 'room') {
    // plank end-joints and a quiet picture frame
    ctx.strokeStyle = C.floorLine; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (const [x, y] of [[300, 1395], [760, 1445], [150, 1515], [520, 1605], [900, 1705], [260, 1805]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.stroke(); }
    ctx.fillStyle = 'rgba(120,90,55,0.08)'; ctx.fillRect(0, 1270, W, 30);
    ctx.save(); ctx.fillStyle = '#F6F0E4'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.fillRect(120, 470, 150, 120); ctx.strokeRect(120, 470, 150, 120);
    ctx.fillStyle = '#C9D6C0'; ctx.fillRect(136, 486, 118, 88); ctx.lineWidth = 2.5; ctx.strokeRect(136, 486, 118, 88);
    ctx.fillStyle = C.sage; ctx.beginPath(); ctx.moveTo(136, 574); ctx.lineTo(180, 520); ctx.lineTo(214, 556); ctx.lineTo(232, 536); ctx.lineTo(254, 574); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(226, 506, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(195, 470); ctx.lineTo(195, 440); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(195, 438, 4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'park') {
    // clean tree: one continuous crown outline (no overlapping circle lines), flat shadow tone
    { const crown = [[930, 900, 110], [1040, 860, 120], [1000, 760, 100], [900, 790, 80]]; const cp = new Path2D(); for (const [x, y, r] of crown) { cp.moveTo(x + r, y); cp.arc(x, y, r, 0, Math.PI * 2); }
      ctx.fillStyle = '#EEE9DA'; ctx.fillRect(780, 620, 300, 380);
      ctx.fillStyle = 'rgba(40,32,24,0.12)'; ctx.beginPath(); ctx.ellipse(995, 1336, 90, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8B6A4A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 1330); ctx.lineTo(975, 980); ctx.lineTo(1005, 980); ctx.lineTo(1020, 1330); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#77593D'; ctx.fillRect(995, 960, 40, 380); ctx.restore(); ctx.stroke();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 9; ctx.stroke(cp); ctx.fillStyle = C.sage; ctx.fill(cp);
      ctx.save(); ctx.clip(cp); ctx.fillStyle = '#77926C'; ctx.beginPath(); ctx.arc(1010, 900, 150, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.sage; ctx.beginPath(); ctx.arc(985, 870, 150, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(43,38,34,0.45)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; for (const [x, y] of [[940, 830], [1030, 800], [985, 900]]) { ctx.beginPath(); ctx.arc(x, y, 16, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); } }
    simpleCloud(ctx, 760, 340, 0.8); simpleCloud(ctx, 260, 480, 0.55);
    for (const [x, y, c] of [[140, 1470, C.yellow], [470, 1560, C.red], [660, 1640, C.yellow], [880, 1480, C.orange], [320, 1720, C.blueSoft]]) smallFlower(ctx, x, y, c);
  } else if (kind === 'hill') {
    simpleCloud(ctx, 240, 440, 0.7); simpleCloud(ctx, 560, 300, 0.5);
    ctx.fillStyle = 'rgba(110,95,70,0.30)'; for (const [x, y] of [[560, 1290], [700, 1080], [800, 990], [900, 900]]) { ctx.beginPath(); ctx.ellipse(x, y, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
    for (const [x, y, c] of [[170, 1500, C.yellow], [390, 1660, C.red], [880, 1420, C.yellow], [760, 1740, C.orange]]) smallFlower(ctx, x, y, c);
  }
}

// ===================== v4 storybook look =====================
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// watercolour wash inside the current path: soft light, darker pigment at the edges, coloured-pencil hatching
function wash(ctx, cx, cy, r, { rect = false } = {}) {
  const base = ctx.fillStyle; const dk = darken(base, 0.30), dk2 = darken(base, 0.42); if (!dk) return;
  ctx.save(); ctx.clip();
  const lt = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx - r * 0.4, cy - r * 0.45, r * 1.1);
  lt.addColorStop(0, 'rgba(255,253,240,0.38)'); lt.addColorStop(1, 'rgba(255,253,240,0)'); ctx.fillStyle = lt; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
  ctx.globalAlpha = 0.5;
  if (rect) { const g1 = ctx.createLinearGradient(cx + r * 0.35, 0, cx + r * 1.05, 0); g1.addColorStop(0, 'rgba(0,0,0,0)'); g1.addColorStop(1, dk); ctx.fillStyle = g1; ctx.fillRect(cx - r * 3, cy - r * 6, r * 6, r * 12);
    const g2 = ctx.createLinearGradient(0, cy + r * 0.35, 0, cy + r * 1.1); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, dk); ctx.fillStyle = g2; ctx.fillRect(cx - r * 6, cy - r * 3, r * 12, r * 6); }
  else { const g = ctx.createRadialGradient(cx - r * 0.12, cy - r * 0.15, r * 0.5, cx, cy, r * 1.18); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, dk); ctx.fillStyle = g; ctx.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); }
  ctx.globalAlpha = 0.38; ctx.strokeStyle = dk2; ctx.lineWidth = Math.max(1.4, r * 0.022); ctx.lineCap = 'round';
  const R = rng(Math.round(cx * 7 + cy * 13 + r)); const hp = new Path2D();
  for (let i = 0; i < 14; i++) { const ox = cx + r * (0.15 + i * 0.075) + (R() - 0.5) * r * 0.05, oy = cy + r * (0.95 - i * 0.02); hp.moveTo(ox - r * 0.42, oy + r * 0.12); hp.lineTo(ox + r * 0.12 + (R() - 0.5) * 6, oy - r * 0.62); }
  ctx.stroke(hp); ctx.restore();
}
function knightHelmet(ctx, helmet, lw) {
  ctx.save(); ctx.globalAlpha *= clamp(helmet * 3); ctx.translate(0, -(1 - helmet) * 160);
  ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  // plume
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(-6, -96); ctx.bezierCurveTo(20, -150, 80, -150, 118, -118); ctx.bezierCurveTo(132, -100, 140, -70, 126, -50);
  ctx.bezierCurveTo(118, -80, 100, -96, 80, -98); ctx.bezierCurveTo(60, -100, 30, -96, 8, -84); ctx.closePath(); ctx.fill(); wash(ctx, 60, -110, 60); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,30,25,0.55)'; ctx.lineWidth = 2; for (const k of [0.3, 0.55, 0.8]) { ctx.beginPath(); ctx.moveTo(10 + k * 60, -96 - k * 30); ctx.quadraticCurveTo(40 + k * 60, -120, 70 + k * 50, -104 + k * 20); ctx.stroke(); }
  // dome
  ctx.strokeStyle = C.ink; ctx.lineWidth = lw; ctx.fillStyle = '#C2C0BB';
  ctx.beginPath(); ctx.moveTo(-100, -10); ctx.bezierCurveTo(-104, -128, 104, -128, 100, -10); ctx.closePath(); ctx.fill(); wash(ctx, 0, -60, 100); ctx.stroke();
  // visor band with breathing slits
  ctx.fillStyle = '#B1AEA8'; ctx.beginPath(); ctx.roundRect(-102, -34, 204, 30, 10); ctx.fill(); wash(ctx, 0, -20, 100, { rect: true }); ctx.stroke();
  ctx.lineWidth = 3; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 22, -28); ctx.lineTo(i * 22, -10); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, -34); ctx.stroke();
  ctx.fillStyle = C.ink; for (const x of [-80, 80]) { ctx.beginPath(); ctx.arc(x, -50, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function bookHeading(ctx, text, x, y, { size, color, alpha, scale, align, rot }) {
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(x, y); ctx.rotate(rot * 0.5); ctx.scale(scale, scale);
  ctx.font = `700 ${size}px "Chalk", "ComicNeueBold", sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width, x0 = align === 'center' ? -w / 2 : 0, pad = 34, h = size * 1.25;
  // parchment ribbon with folded tails
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3.2; ctx.lineJoin = 'round';
  ctx.fillStyle = '#E8D2A6';
  for (const sd of [-1, 1]) { const ex = sd < 0 ? x0 - pad : x0 + w + pad; ctx.beginPath(); ctx.moveTo(ex, -h * 0.28); ctx.lineTo(ex + sd * 46, -h * 0.28); ctx.lineTo(ex + sd * 30, h * 0.12); ctx.lineTo(ex + sd * 46, h * 0.55); ctx.lineTo(ex, h * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#F7E9CB'; ctx.beginPath(); ctx.moveTo(x0 - pad, -h / 2); ctx.quadraticCurveTo(x0 + w / 2, -h / 2 - 8, x0 + w + pad, -h / 2); ctx.lineTo(x0 + w + pad, h / 2 - 4); ctx.quadraticCurveTo(x0 + w / 2, h / 2 + 6, x0 - pad, h / 2 - 4); ctx.closePath();
  ctx.fill(); wash(ctx, x0 + w / 2, 0, Math.max(w / 2 + pad, 60), { rect: true }); ctx.stroke();
  ctx.fillStyle = color; ctx.fillText(text, x0, 2); ctx.restore();
}
function bookCaption(ctx, text, alpha) {
  const { size, cx, cy } = CAPTION;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.font = `600 ${size}px "NotoSans", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width, padX = 40, h = Math.round(size * 1.66), x0 = cx - w / 2 - padX, bw = w + padX * 2;
  ctx.fillStyle = 'rgba(251,242,222,0.97)'; ctx.beginPath(); ctx.roundRect(x0, cy - h / 2, bw, h, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(70,55,44,0.85)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,55,44,0.35)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.roundRect(x0 + 3, cy - h / 2 + 2, bw - 2, h - 1, 22); ctx.stroke();
  ctx.strokeStyle = C.orange; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) { const ex = sd < 0 ? x0 - 14 : x0 + bw + 14; for (const [dy, l] of [[-18, 16], [0, 20], [18, 16]]) { ctx.beginPath(); ctx.moveTo(ex, cy + dy * 1.1); ctx.lineTo(ex + sd * l, cy + dy * 1.6); ctx.stroke(); } }
  ctx.fillStyle = '#2E241D'; ctx.fillText(text, cx, cy + 2); ctx.restore();
}
export function worry(ctx, x, y, r, p = 1, color = '#5B86C0') {
  if (p <= 0.01) return; ctx.save(); ctx.globalAlpha *= clamp(p); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const a of [-2.5, -2.05, -1.57, -1.1, -0.65]) { ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)); ctx.stroke(); }
  ctx.restore();
}
function washLayer(ctx, x, y, w, h, color, seed, n = 26, alpha = 0.06) {
  const R = rng(seed); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = 0; i < n; i++) { const px = x + R() * w, py = y + R() * h, rr = 60 + R() * 220; const g = ctx.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, color.replace('A', String(alpha))); g.addColorStop(1, color.replace('A', '0')); ctx.fillStyle = g; ctx.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  ctx.restore();
}
function pencilLine(ctx, pts, { lw = 3, color = C.ink, alpha = 1 } = {}) { ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore(); }
function bookCloud(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#FFFDF7'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3 / s; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-90, 20); ctx.bezierCurveTo(-112, -14, -66, -34, -44, -16); ctx.bezierCurveTo(-32, -56, 30, -56, 42, -20); ctx.bezierCurveTo(74, -34, 112, -6, 90, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#DCE6EF'; wash(ctx, 0, 0, 90); ctx.stroke(); ctx.restore();
}
function bookFlower(ctx, x, y, c, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = '#5E7F4C'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-3, -14, 1, -28); ctx.stroke();
  ctx.fillStyle = '#8CAF79'; ctx.beginPath(); ctx.ellipse(-8, -12, 8, 4, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(1 + Math.cos(a) * 8, -32 + Math.sin(a) * 8, 6.5, 4.5, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#F7E3A0'; ctx.beginPath(); ctx.arc(1, -32, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
}
function bookWindow(ctx, x, y, w, h) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineJoin = 'round';
  ctx.fillStyle = '#FBF5E8'; ctx.beginPath(); ctx.rect(x - 16, y - 16, w + 32, h + 32); ctx.fill(); ctx.stroke();
  const sky = ctx.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#A9C8E6'); sky.addColorStop(1, '#E4EEF2'); ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);
  bookCloud(ctx, x + w * 0.35, y + h * 0.28, 0.42); bookCloud(ctx, x + w * 0.8, y + h * 0.62, 0.3);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(x, y, w, h); ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.fillStyle = '#F7EEDB'; ctx.fillRect(x - 26, y + h + 14, w + 52, 18); ctx.strokeRect(x - 26, y + h + 14, w + 52, 18);
  // curtains
  ctx.fillStyle = '#E3A45A';
  for (const [x0, d] of [[x - 34, 1], [x + w + 34, -1]]) { ctx.beginPath(); ctx.moveTo(x0, y - 34); ctx.lineTo(x0 + d * 64, y - 34); ctx.quadraticCurveTo(x0 + d * 34, y + h * 0.5, x0 + d * 56, y + h + 30); ctx.lineTo(x0 - d * 4, y + h + 30); ctx.closePath(); ctx.fill(); wash(ctx, x0 + d * 30, y + h / 2, 70, { rect: true }); ctx.stroke();
    ctx.save(); ctx.strokeStyle = 'rgba(150,90,40,0.5)'; ctx.lineWidth = 2; for (const k of [0.3, 0.6]) { ctx.beginPath(); ctx.moveTo(x0 + d * 64 * k, y - 30); ctx.quadraticCurveTo(x0 + d * 30 * k, y + h * 0.5, x0 + d * 50 * k, y + h + 26); ctx.stroke(); } ctx.restore(); }
  ctx.fillStyle = '#9C7A4E'; ctx.beginPath(); ctx.roundRect(x - 60, y - 46, w + 120, 14, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function bookTree(ctx) {
  const crown = [[930, 900, 110], [1040, 860, 120], [1000, 760, 100], [900, 790, 80]]; const cp = new Path2D(); for (const [x, y, r] of crown) { cp.moveTo(x + r, y); cp.arc(x, y, r, 0, Math.PI * 2); }
  ctx.save(); ctx.fillStyle = 'rgba(90,110,60,0.18)'; ctx.beginPath(); ctx.ellipse(995, 1340, 100, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9C7A55'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(960, 1332); ctx.lineTo(975, 980); ctx.lineTo(1005, 980); ctx.lineTo(1020, 1332); ctx.closePath(); ctx.fill(); wash(ctx, 990, 1150, 40, { rect: true }); ctx.stroke();
  ctx.lineWidth = 8.8; ctx.stroke(cp); ctx.fillStyle = C.sage; ctx.fill(cp);
  ctx.save(); ctx.clip(cp); ctx.fillStyle = C.sage; ctx.beginPath(); ctx.rect(760, 600, 330, 420); wash(ctx, 975, 830, 170); ctx.restore();
  ctx.strokeStyle = 'rgba(60,90,50,0.6)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; for (const [x, y] of [[940, 830], [1030, 800], [985, 900], [900, 760]]) { ctx.beginPath(); ctx.arc(x, y, 16, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke(); }
  ctx.restore();
}
function bookBg(ctx, kind) {
  if (kind === 'paper' || kind === 'paper2') {
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    washLayer(ctx, 0, 0, W, 1330, 'rgba(226,190,140,A)', 11, 30, 0.10);
    ctx.fillStyle = '#EEDDBE'; ctx.fillRect(0, 1330, W, H - 1330); washLayer(ctx, 0, 1330, W, H - 1330, 'rgba(190,150,100,A)', 12, 20, 0.12);
    pencilLine(ctx, [[0, 1331], [300, 1328], [700, 1333], [1080, 1329]], { lw: 2.6, alpha: 0.55 });
  } else if (kind === 'room') {
    ctx.fillStyle = C.wall; ctx.fillRect(0, 0, W, 1300); washLayer(ctx, 0, 0, W, 1300, 'rgba(220,170,110,A)', 21, 34, 0.10);
    // soft wainscot line and baseboard
    ctx.fillStyle = 'rgba(214,180,130,0.25)'; ctx.fillRect(0, 1060, W, 240); pencilLine(ctx, [[0, 1060], [1080, 1058]], { lw: 3, alpha: 0.6 });
    ctx.fillStyle = '#FBF4E6'; ctx.fillRect(0, 1294, W, 36); pencilLine(ctx, [[0, 1294], [1080, 1294]], { lw: 3 }); pencilLine(ctx, [[0, 1330], [1080, 1330]], { lw: 3.4 });
    // light wooden floor
    ctx.fillStyle = C.floor; ctx.fillRect(0, 1332, W, H - 1332); washLayer(ctx, 0, 1332, W, H - 1332, 'rgba(160,110,60,A)', 22, 24, 0.12);
    for (let i = 0; i < 7; i++) { const y = 1400 + i * 78 + i * i * 3; pencilLine(ctx, [[0, y], [W, y + 3]], { lw: 2.4, color: C.floorLine, alpha: 0.9 }); const R = rng(i + 5); for (let k = 0; k < 2; k++) { const x = 80 + R() * 920; pencilLine(ctx, [[x, y], [x - 4, y - 70 - i * 3]], { lw: 2, color: C.floorLine, alpha: 0.7 }); } }
    const ao = ctx.createLinearGradient(0, 1332, 0, 1420); ao.addColorStop(0, 'rgba(120,80,40,0.22)'); ao.addColorStop(1, 'rgba(120,80,40,0)'); ctx.fillStyle = ao; ctx.fillRect(0, 1332, W, 90);
    bookWindow(ctx, 110, 470, 230, 300);
  } else if (kind === 'park' || kind === 'hill') {
    const sky = ctx.createLinearGradient(0, 0, 0, 1300); sky.addColorStop(0, '#CFE0EC'); sky.addColorStop(1, '#F6EBD6'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    washLayer(ctx, 0, 0, W, 1300, 'rgba(150,185,215,A)', 31, 20, 0.08);
    if (kind === 'park') {
      bookCloud(ctx, 780, 330, 0.9); bookCloud(ctx, 260, 470, 0.6);
      ctx.fillStyle = '#C9DBB4'; ctx.strokeStyle = 'rgba(70,55,44,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1250); ctx.bezierCurveTo(220, 1160, 400, 1190, 580, 1240); ctx.bezierCurveTo(740, 1170, 900, 1160, 1080, 1230); ctx.lineTo(1080, 1335); ctx.lineTo(0, 1335); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sageSoft; ctx.fillRect(0, 1332, W, H - 1332); washLayer(ctx, 0, 1332, W, H - 1332, 'rgba(90,130,70,A)', 32, 26, 0.12); pencilLine(ctx, [[0, 1332], [500, 1328], [1080, 1333]], { lw: 3.2 });
      ctx.fillStyle = '#9DBB88'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3.4; for (const [x, r] of [[70, 66], [165, 52], [560, 56]]) { ctx.beginPath(); ctx.arc(x, 1334, r, Math.PI, 0); ctx.closePath(); ctx.fill(); wash(ctx, x, 1310, r); ctx.stroke(); }
      bookTree(ctx);
      for (const [x, y, c] of [[110, 1420, C.yellow], [470, 1690, C.red], [700, 1420, C.yellow], [930, 1700, C.orange], [260, 1760, C.blueSoft], [820, 1830, C.red]]) bookFlower(ctx, x, y, c);
    } else {
      bookCloud(ctx, 240, 430, 0.75); bookCloud(ctx, 580, 300, 0.5);
      ctx.fillStyle = '#D2E0BE'; ctx.strokeStyle = 'rgba(70,55,44,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 1110); ctx.bezierCurveTo(240, 990, 420, 1050, 620, 1010); ctx.bezierCurveTo(780, 970, 900, 910, 1080, 910); ctx.lineTo(1080, 1400); ctx.lineTo(0, 1400); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.sageSoft; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; const hp = new Path2D(); hp.moveTo(0, 1330); hp.bezierCurveTo(380, 1320, 520, 900, 1080, 720); hp.lineTo(W, H); hp.lineTo(0, H); hp.closePath(); ctx.fill(hp);
      ctx.save(); ctx.clip(hp); washLayer(ctx, 0, 700, W, H - 700, 'rgba(90,130,70,A)', 41, 30, 0.13); ctx.restore(); const tp = new Path2D(); tp.moveTo(0, 1330); tp.bezierCurveTo(380, 1320, 520, 900, 1080, 720); ctx.stroke(tp);
      ctx.fillStyle = '#EBD6AE'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(470, 1335); ctx.bezierCurveTo(640, 1250, 560, 1110, 760, 1000); ctx.bezierCurveTo(880, 930, 900, 860, 990, 790);
      ctx.lineTo(1010, 782); ctx.bezierCurveTo(940, 870, 920, 950, 800, 1030); ctx.bezierCurveTo(640, 1140, 760, 1260, 600, 1340); ctx.closePath(); ctx.fill(); wash(ctx, 740, 1060, 260); ctx.stroke();
      ctx.fillStyle = 'rgba(140,110,70,0.35)'; for (const [x, y] of [[560, 1290], [620, 1200], [700, 1080], [800, 990], [900, 900]]) { ctx.beginPath(); ctx.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); }
      for (const [x, y, c] of [[160, 1680, C.yellow], [380, 1780, C.red], [880, 1410, C.yellow], [760, 1740, C.orange], [990, 1640, C.blueSoft]]) bookFlower(ctx, x, y, c);
    }
  }
  finish(ctx, kind.length * 97);
}
// paper texture applied over the finished frame (multiply)
export const PAPER_TEX = (() => {
  const cv = createCanvas(W, H), c = cv.getContext('2d'); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  washLayer(c, 0, 0, W, H, 'rgba(205,175,135,A)', 77, 70, 0.05);
  const R = rng(9); c.strokeStyle = 'rgba(150,120,90,0.10)'; c.lineWidth = 1.2; for (let i = 0; i < 900; i++) { const x = R() * W, y = R() * H, a = R() * Math.PI, l = 6 + R() * 18; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  c.drawImage(grain, 0, 0);
  return cv;
})();
