// B2 Colorful Hand-Drawn drawing library for "Your Brain Is Not Your Friend" (native 1080x1920).
import { createCanvas } from '/root/.claude/skills/directing-stickman-videos/node_modules/@napi-rs/canvas/index.js';
import { clamp, lerp, EASE, createWarmPaperGrain } from '/root/.claude/skills/directing-stickman-videos/scripts/b-code-motion-kit.mjs';

export const W = 1080, H = 1920;
export const C = {
  ink: '#2B2622', paper: '#F2ECE0', paper2: '#F4EFE4', wall: '#E9DCC6', wallLine: '#D9C8AC',
  floor: '#7B5A3C', floorLine: '#5E4329', yellow: '#E5B53F', yellowSoft: '#F3D98A', orange: '#D9803A',
  blue: '#4F7196', blueSoft: '#A9BDD0', red: '#C2463B', sage: '#7E9B74', sageSoft: '#B9CBAE',
  gray: '#9A948C', graySoft: '#C9C3B8', brain: '#E9A094', brainDark: '#C9786C', white: '#FAF8F2', string: '#6E645A',
};
export const LW = 5.5; // bold-but-fine ink width at 1080 wide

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
  finish(ctx, kind.length * 97);
  return cv;
}

// ---------- text ----------
export function heading(ctx, text, x, y, { size = 78, color = C.ink, alpha = 1, scale = 1, align = 'left', rot = -0.02 } = {}) {
  if (alpha <= 0.01 || scale <= 0.01) return;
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
  ctx.fillStyle = 'rgba(40,32,24,0.10)'; ctx.beginPath(); ctx.ellipse(0, 3, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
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
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(0, 0, 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const gx = gaze * 7; ctx.fillStyle = C.ink; ctx.lineWidth = 2.4;
  if (blink || eyes === 'closed') { ctx.beginPath(); ctx.moveTo(gx - 10, -4); ctx.lineTo(gx - 3, -4); ctx.moveTo(gx + 3, -4); ctx.lineTo(gx + 10, -4); ctx.stroke(); }
  else if (eyes === 'happy') { ctx.beginPath(); ctx.arc(gx - 6.5, -2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.moveTo(gx + 10.5, -2); ctx.arc(gx + 6.5, -2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  else { const r = eyes === 'wide' ? 3.4 : 2.1, ry = eyes === 'wide' ? 4.2 : 3.0; ctx.beginPath(); ctx.ellipse(gx - 6.5, -4, r, ry, 0, 0, Math.PI * 2); ctx.ellipse(gx + 6.5, -4, r, ry, 0, 0, Math.PI * 2); ctx.fill(); }
  if (brows === 'worried') { ctx.beginPath(); ctx.moveTo(gx - 12, -12); ctx.lineTo(gx - 3, -15); ctx.moveTo(gx + 3, -15); ctx.lineTo(gx + 12, -12); ctx.stroke(); }
  if (brows === 'determined') { ctx.beginPath(); ctx.moveTo(gx - 12, -15); ctx.lineTo(gx - 3, -11); ctx.moveTo(gx + 3, -11); ctx.lineTo(gx + 12, -15); ctx.stroke(); }
  if (brows === 'raised') { ctx.beginPath(); ctx.moveTo(gx - 11, -14); ctx.quadraticCurveTo(gx - 6.5, -18, gx - 2, -14); ctx.moveTo(gx + 2, -14); ctx.quadraticCurveTo(gx + 6.5, -18, gx + 11, -14); ctx.stroke(); }
  ctx.beginPath();
  if (mouth === 'smile') ctx.arc(gx + 1, 5, 7, 0.2, Math.PI - 0.2);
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
  ctx.closePath(); ctx.fillStyle = C.brain; ctx.fill(); ctx.stroke();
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
  if (helmet > 0.01) {
    ctx.save(); ctx.globalAlpha *= clamp(helmet * 3); ctx.translate(0, -(1 - helmet) * 160);
    ctx.fillStyle = '#B9B6AE'; ctx.strokeStyle = C.ink; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(-96, -18); ctx.bezierCurveTo(-96, -120, 96, -120, 96, -18); ctx.lineTo(70, -14); ctx.lineTo(-70, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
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
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
export function speech(ctx, x, y, w, h, tailX, tailY, { fill = C.white, alpha = 1, scale = 1 } = {}) {
  if (alpha <= 0.01 || scale <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= clamp(alpha); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = fill; ctx.strokeStyle = C.ink; ctx.lineWidth = LW / scale; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 30); ctx.fill(); ctx.stroke();
  const bx = clamp(tailX - x, -w / 2 + 40, w / 2 - 40) * 0.6;
  ctx.beginPath(); ctx.moveTo(bx - 22, h / 2 - 3); ctx.lineTo((tailX - x), (tailY - y)); ctx.lineTo(bx + 22, h / 2 - 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = fill; ctx.fillRect(bx - 20, h / 2 - 8, 40, 7); ctx.restore();
}
export function stopSign(ctx, x, y, r, rot = 0, scale = 1) {
  if (scale <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(scale, scale);
  ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.fillStyle = '#8B6A4A'; ctx.beginPath(); ctx.rect(-7, r * 0.8, 14, r * 1.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.red; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 4; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); } ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#FFF8EC'; ctx.font = `700 ${Math.round(r * 0.52)}px "ComicNeueBold", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', 0, 3);
  ctx.restore();
}
export function door(ctx, x, y, w, h, { color = C.blue, glow = 0, open = 0, bright = false } = {}) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = LW; ctx.lineJoin = 'round';
  ctx.fillStyle = '#F6F0E4'; ctx.beginPath(); ctx.rect(x - 22, y - 22, w + 44, h + 22); ctx.fill(); ctx.stroke();
  // opening light
  const lg = ctx.createLinearGradient(x, y, x, y + h); lg.addColorStop(0, '#FFF2C2'); lg.addColorStop(1, '#F6C95A');
  ctx.fillStyle = lg; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
  if (glow > 0.01) {
    ctx.save(); ctx.globalAlpha = clamp(glow) * 0.5; { const gg = ctx.createLinearGradient(0, y + h, 0, y + h + 170); gg.addColorStop(0, '#F7D774'); gg.addColorStop(1, 'rgba(247,215,116,0)'); ctx.fillStyle = gg; }
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w + 260 * glow, y + h + 170); ctx.lineTo(x - 300 * glow, y + h + 170); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // door leaf (swings: width shrinks toward hinge on the right)
  const leafW = w * (1 - open * 0.82);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x + w - leafW, y + (open * 18)); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w - leafW, y + h - open * 18); ctx.closePath(); ctx.fill(); ctx.stroke();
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
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
  ctx.fillStyle = '#8B6A4A'; ctx.beginPath(); ctx.rect(x - 11, footY - 470, 22, 470); ctx.fill(); ctx.stroke();
  // SAME OLD (left, gray)
  ctx.fillStyle = C.graySoft; ctx.beginPath(); ctx.moveTo(x + 20, footY - 450); ctx.lineTo(x - 190, footY - 450); ctx.lineTo(x - 230, footY - 410); ctx.lineTo(x - 190, footY - 370); ctx.lineTo(x + 20, footY - 370); ctx.closePath(); ctx.fill(); ctx.stroke();
  label(ctx, 'SAME OLD', x - 100, footY - 408, { size: 40, color: '#55504A' });
  ctx.save(); ctx.translate(x, footY - 300); ctx.rotate(tiltNew);
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.moveTo(-20, -40); ctx.lineTo(200, -40); ctx.lineTo(240, 0); ctx.lineTo(200, 40); ctx.lineTo(-20, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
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
  ctx.beginPath(); ctx.moveTo(0, -80); ctx.bezierCurveTo(40, -66, 62, -70, 70, -74); ctx.bezierCurveTo(74, 10, 50, 60, 0, 86); ctx.bezierCurveTo(-50, 60, -74, 10, -70, -74); ctx.bezierCurveTo(-62, -70, -40, -66, 0, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.yellow; ctx.lineWidth = 3.5; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 32, a = -Math.PI / 2 + i * Math.PI / 5; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - 4); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
export function sparkle(ctx, x, y, r, p, color = C.yellow) {
  if (p <= 0 || p >= 1) return; const k = Math.sin(p * Math.PI);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.3 : r, a = -Math.PI / 2 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
