// Scene choreography. Every event is bound to the actual narration phrase timings (audio/phrases.json).
import fs from 'node:fs';
import { clamp, lerp } from '/root/.claude/skills/directing-stickman-videos/scripts/b-code-motion-kit.mjs';
import * as A from './art.mjs';
const { C, ease, pop, POSE, mixPose, stickman, brain, brainHand, handAbs, headTop, headCenter, heading, label } = A;

const PH = JSON.parse(fs.readFileSync(new URL('../audio/phrases.json', import.meta.url))).phrases;
export const P = Object.fromEntries(PH.map(p => [p.id, p]));
const S = id => P[id].start, E = id => P[id].end;
const blinkAt = (t, seed) => ((t + seed) % 3.3) < 0.12;
const bg = { paper: A.makeBg('paper'), paper2: A.makeBg('paper2'), room: A.makeBg('room'), park: A.makeBg('park'), hill: A.makeBg('hill') };

function cam(ctx, z, cx = 540, cy = 960) { ctx.translate(540, 960); ctx.scale(z, z); ctx.translate(-cx, -cy); }

// ---------------- S1 · HOOK: brain puppeteer pops the happiness balloon ----------------
function s1(ctx, t) {
  const zIn = 1 - ease(t, 1.2, 1.75, 'inOutCubic');
  const z = lerp(1.0, 1.42, zIn), cx = lerp(540, 520, zIn), cy = lerp(960, 960 / 1.42 + 4, zIn);
  ctx.save(); cam(ctx, z, cx, cy); ctx.drawImage(bg.paper, 0, 0);
  const yank = t > S('h2') && t < S('h2') + 1.0 ? Math.sin((t - S('h2')) * 22) * Math.exp(-(t - S('h2')) * 2.2) : 0;
  const popT = S('h2') + 1.12; // on "happiness"
  const popped = t >= popT;
  // brain
  const reach = ease(t, popT - 0.42, popT - 0.05, 'inOutCubic') * (1 - ease(t, popT + 0.25, popT + 0.7));
  const B = { x: 520, y: 470 + Math.sin(t * 2.2) * 6, s: 1.0, look: t < S('h2') ? Math.sin(t * 3.2) * 0.9 : 0.4,
    expr: popped ? 'happy' : 'sly', armL: [-70, 150], armR: [lerp(70, 300, reach), lerp(150, 110, reach)] };
  // control bar held by brain's left hand
  const [bhx, bhy] = brainHand(B, 'L'); const barRot = yank * 0.35 - 0.05; const bcx = bhx + 70, bcy = bhy;
  const bar = [[bcx - 110 * Math.cos(barRot), bcy - 110 * Math.sin(barRot)], [bcx + 110 * Math.cos(barRot), bcy + 110 * Math.sin(barRot)]];
  // Sam
  const jerk = Math.max(0, yank);
  const samPose = popped ? mixPose(POSE.holdUpR, POSE.flinch, ease(t, popT, popT + 0.25)) : mixPose(POSE.holdUpR, { L: POSE.puppetL.L, R: POSE.holdUpR.R }, jerk);
  const sam = { x: 540, footY: 1330, s: 2.0, pose: samPose, bob: -jerk * 14, gaze: popped ? 0.6 : 0.3,
    mouth: popped ? (t < popT + 0.5 ? 'o' : 'frown') : (yank !== 0 ? 'wavy' : 'smile'), eyes: popped && t < popT + 0.5 ? 'wide' : 'dot',
    brows: popped ? 'worried' : null, blink: blinkAt(t, 0.4) && !popped };
  const ht = headTop(sam), hl = handAbs(sam, 'L');
  A.curve(ctx, bar[0][0], bar[0][1], (bar[0][0] + hl[0]) / 2, (bar[0][1] + hl[1]) / 2, hl[0], hl[1]);
  A.curve(ctx, bcx, bcy + 50, ht[0], (ht[1] + bcy) / 2, ht[0], ht[1]);
  A.curve(ctx, bar[1][0], bar[1][1], (bar[1][0] + handAbs(sam, 'R')[0]) / 2 + 20, (bar[1][1] + handAbs(sam, 'R')[1]) / 2, handAbs(sam, 'R')[0], handAbs(sam, 'R')[1]);
  // balloon on Sam's right hand
  const hr = handAbs(sam, 'R'); const bxp = 760 + Math.sin(t * 1.7) * 8, byp = 600 + Math.cos(t * 1.3) * 6;
  if (!popped) { A.curve(ctx, hr[0], hr[1], hr[0] + 40, (hr[1] + byp + 100) / 2, bxp, byp + 102, { color: C.ink, lw: 2.6 }); A.balloon(ctx, bxp, byp, 90); }
  A.burst(ctx, bxp, byp, 100, (t - popT) / 0.55);
  if (popped) A.label(ctx, 'POP!', bxp + 40, byp - 140, { size: 70, color: C.red, alpha: 1 - ease(t, popT + 0.6, popT + 1.0), rot: 0.15 });
  stickman(ctx, sam);
  A.line(ctx, bar, { color: '#8B6A4A', lw: 12 }); A.line(ctx, [[bcx, bcy - 50], [bcx, bcy + 50]], { color: '#8B6A4A', lw: 12 });
  brain(ctx, B);
  if (reach > 0.02) { const [px, py] = brainHand(B, 'R'); A.line(ctx, [[px, py], [px + 46, py - 22]], { color: '#8E8A84', lw: 4 }); ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(px - 4, py + 2, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke(); }
  ctx.restore();
  heading(ctx, 'SECRET SABOTAGE', 96, 196, { color: C.red, size: 82, scale: pop(t, S('h2')), alpha: ease(t, S('h2'), S('h2') + 0.2) });
}

// ---------------- S2 · OPEN LOOP: the brain thinks it's a bodyguard ----------------
function s2(ctx, t) {
  ctx.drawImage(bg.paper2, 0, 0);
  const t0 = 3.4, protect = S('o2');
  const ent = pop(t, t0, 0.45);
  const helmet = ease(t, protect + 0.05, protect + 0.35, 'outBack');
  const guard = ease(t, protect + 0.4, protect + 0.8, 'outBack');
  const why = S('o3');
  const B = { x: 590, y: 760 + Math.sin(t * 2) * 8, s: 2.0 * ent, look: t < protect ? -0.3 : -0.6,
    expr: t < protect ? 'innocent' : 'proud', helmet,
    armL: [lerp(-120, -170, guard), lerp(60, -10, guard)], armR: t > why ? [190, -60] : [130, 90] };
  // Sam, small and doubtful, bottom left
  const sam = { x: 220, footY: 1340, s: 1.35, pose: t > protect + 0.6 ? POSE.hips : POSE.down, gaze: 0.8, tilt: 0.06,
    mouth: t > protect + 0.6 ? 'wavy' : 'flat', brows: t > protect + 0.6 ? 'raised' : null, sweat: ease(t, protect + 0.8, protect + 1.1), blink: blinkAt(t, 1.2) };
  stickman(ctx, sam);
  brain(ctx, B);
  if (guard > 0.01) { const [hx, hy] = brainHand(B, 'L'); A.shield(ctx, hx - 10, hy + 20, 1.25 * guard, -0.15); }
  if (t < protect) A.notes(ctx, 760, 560, t, ease(t, 3.9, 4.3) * (1 - ease(t, protect - 0.2, protect)));
  A.speech(ctx, 640, 380, 560, 190, 640, 560, { scale: pop(t, protect + 0.55), fill: '#FFFDF6' });
  if (t > protect + 0.6) { label(ctx, "I'M PROTECTING", 640, 345, { size: 50, alpha: ease(t, protect + 0.6, protect + 0.8) }); label(ctx, 'YOU!', 640, 410, { size: 58, color: C.blue, alpha: ease(t, protect + 0.6, protect + 0.8) }); }
  heading(ctx, 'THE WEIRD PART?', 90, 196, { color: C.orange, size: 82, scale: pop(t, S('o1')), alpha: ease(t, S('o1'), S('o1') + 0.2) });
  // "Here's why." — pointer arrow out of frame toward the next scene
  A.arrow(ctx, 560, 1110, 780, 1190, 920, 1090, ease(t, why, why + 0.5), C.ink, 6);
  heading(ctx, "HERE'S WHY", 560, 1250, { size: 64, color: C.blue, scale: pop(t, why + 0.1), alpha: ease(t, why + 0.1, why + 0.3), rot: -0.06 });
}

// ---------------- S3 · something new: the mystery door, then STOP + "what if you fail?" ----------------
function s3(ctx, t) {
  const z = lerp(1.0, 1.05, ease(t, 8.6, 14.2, 'inOutCubic'));
  ctx.save(); cam(ctx, z, 540, 1000); ctx.drawImage(bg.room, 0, 0);
  const says = S('m2'), fail = S('m3');
  A.door(ctx, 680, 770, 240, 530, { glow: 0.6 + 0.25 * Math.sin(t * 3) });
  A.questionMark(ctx, 800, 690 + Math.sin(t * 2.4) * 10, 110, C.orange, 1);
  // Sam walks toward the door, then freezes
  const walkEnd = S('m1') + 1.9;
  const wk = ease(t, 8.75, walkEnd, 'inOutCubic');
  const stopped = t > says + 0.25;
  const recoil = ease(t, says + 0.25, says + 0.55);
  const sam = { x: lerp(120, 400, wk) - recoil * 50, footY: 1330, s: 1.9, walkPhase: (t - 8.75) * 9, walkAmp: t < walkEnd ? 1 : 0,
    gaze: 0.8, pose: stopped ? mixPose(POSE.down, POSE.flinch, recoil) : POSE.down, lean: -recoil * 0.08,
    mouth: t < says ? 'smile' : (t < fail ? 'o' : 'wavy'), eyes: t > says + 0.25 && t < fail ? 'wide' : 'dot', brows: t > fail ? 'worried' : null,
    sweat: ease(t, fail + 0.3, fail + 0.6), blink: blinkAt(t, 0.7) && !stopped, bob: t < walkEnd ? Math.abs(Math.sin((t - 8.75) * 9)) * -3 : 0 };
  stickman(ctx, sam);
  // brain drops in with a STOP sign
  const drop = ease(t, says - 0.05, says + 0.35, 'outBack');
  if (t > says - 0.05) {
    const B = { x: 560, y: lerp(-200, 650, drop), s: 0.95, expr: 'angry', look: -0.6, armR: [120, -40], armL: [-140, 70], sq: 1 - 0.12 * Math.sin(clamp((t - says - 0.35) / 0.3) * Math.PI) };
    const [hx, hy] = brainHand(B, 'R');
    A.stopSign(ctx, hx + 30, hy - 120, 100, Math.sin(t * 6) * 0.04, pop(t, says + 0.25));
    brain(ctx, B);
  }
  // thought bubble: imagined failure
  const tb = pop(t, fail, 0.4);
  if (tb > 0.01) {
    const hc = headCenter(sam);
    A.cloud(ctx, 330, 500, 190, 150, { scale: tb, tail: [[hc[0] - 30, hc[1] - 105, 14], [hc[0] - 50, hc[1] - 165, 22]] });
    ctx.save(); ctx.translate(330, 500); ctx.scale(tb, tb);
    // tiny Sam face-plant
    A.line(ctx, [[-170, 96], [170, 96]], { lw: 4 });
    ctx.save(); ctx.translate(110, 86); ctx.rotate(-1.42);
    stickman(ctx, { x: 0, footY: 0, s: 0.95, pose: POSE.armsUp, mouth: 'o', eyes: 'closed' }); ctx.restore();
    for (let i = 0; i < 3; i++) { const a = t * 4 + i * 2.1; A.sparkle(ctx, -110 + Math.cos(a) * 40, 10 + Math.sin(a) * 14, 14, 0.5, C.yellow); }
    A.stamp(ctx, 'FAIL', 20, -70, { size: 66, scale: pop(t, fail + 0.35, 0.3) });
    ctx.restore();
  }
  ctx.restore();
  const hd = t < says ? ['SOMETHING NEW', C.blue, S('m1')] : ['WHAT IF...?', C.red, says];
  heading(ctx, hd[0], 90, 196, { color: hd[1], size: 82, scale: pop(t, hd[2]), alpha: ease(t, hd[2], hd[2] + 0.2) });
}

// ---------------- S4 · talk to someone: "Hi!" then imagined rejection ----------------
function s4(ctx, t) {
  ctx.drawImage(bg.park, 0, 0);
  const talk = S('m4'), rej = S('m5');
  const wave = t > talk + 0.2 && t < rej + 0.3;
  const shrink = ease(t, rej + 0.5, rej + 1.0);
  const samPose = wave ? POSE.waveR : mixPose(POSE.down, POSE.cross, shrink * 0.0);
  const sam = { x: 270, footY: 1330, s: 1.85 - shrink * 0.2, gaze: 0.8, pose: wave ? { L: POSE.waveR.L, R: [POSE.waveR.R[0], POSE.waveR.R[1], POSE.waveR.R[2] + Math.sin(t * 16) * 12, POSE.waveR.R[3]] } : samPose,
    mouth: t < rej ? 'smile' : 'frown', brows: t > rej + 0.4 ? 'worried' : null, sweat: ease(t, rej + 0.6, rej + 0.9), lean: -shrink * 0.05, blink: blinkAt(t, 2.1) };
  stickman(ctx, sam);
  const jo = { x: 740, footY: 1330, s: 1.85, pose: POSE.phone, gaze: -0.5, tilt: 0.12, mouth: 'flat', scarf: C.orange, blink: blinkAt(t, 0.2) };
  stickman(ctx, jo); const [px, py] = handAbs(jo, 'R'); A.phone(ctx, px, py - 8, 1.6, 0.2);
  // "HI!" bubble
  const hiS = pop(t, talk + 0.35) * (1 - ease(t, rej + 0.45, rej + 0.9, 'inCubic'));
  A.speech(ctx, 300, 680, 220, 140, 330, 850, { scale: hiS, fill: C.yellowSoft });
  if (hiS > 0.3) label(ctx, 'HI!', 300, 682, { size: 70, alpha: clamp((hiS - 0.3) * 2) });
  // imagined rejection cloud
  const tb = pop(t, rej, 0.4);
  if (tb > 0.01) {
    A.cloud(ctx, 650, 560, 230, 150, { scale: tb, fill: '#F7F2E8', tail: [[440, 760, 16], [380, 820, 11]] });
    ctx.save(); ctx.translate(650, 560); ctx.scale(tb, tb);
    stickman(ctx, { x: 0, footY: 110, s: 0.8, pose: POSE.cross, gaze: 1, tilt: -0.2, mouth: 'frown', brows: 'determined', scarf: C.orange });
    A.stamp(ctx, 'NOPE.', 90, -95, { size: 62, scale: pop(t, rej + 0.45, 0.3), rot: 0.14 });
    ctx.restore();
  }
  heading(ctx, 'SAY HI?', 90, 196, { color: C.blue, size: 82, scale: pop(t, talk), alpha: ease(t, talk, talk + 0.2) });
}

// ---------------- S5 · change your life: sunny NEW LIFE path, brain drags in a storm ----------------
function s5(ctx, t) {
  ctx.drawImage(bg.hill, 0, 0);
  const change = S('m6'), worse = S('m7');
  const storm = ease(t, worse, worse + 0.7, 'inOutCubic');
  A.sun(ctx, 860, 520, 80, t, { alpha: 1 - storm * 0.75 });
  A.signpost(ctx, 470, 1330, { tiltNew: Math.sin(t * 3) * 0.02 });
  const step = ease(t, change + 0.3, change + 1.3, 'inOutCubic'), back = ease(t, worse + 0.8, worse + 1.3, 'inOutCubic');
  const sam = { x: 200 + step * 110 - back * 90, footY: 1330, s: 1.75, gaze: back > 0.1 ? 1 : (t > change ? 1 : -0.6),
    walkPhase: t * 9, walkAmp: (t > change + 0.3 && t < change + 1.3) || (t > worse + 0.8 && t < worse + 1.3) ? 1 : 0,
    pose: t > worse + 0.7 ? POSE.flinch : (t > change + 1.3 ? POSE.pointR : POSE.down),
    mouth: t > worse + 0.5 ? 'wavy' : (t > change ? 'smile' : 'flat'), brows: t > worse + 0.5 ? 'worried' : null, eyes: t > worse + 0.75 && t < worse + 1.2 ? 'wide' : 'dot',
    sweat: ease(t, worse + 0.9, worse + 1.2), blink: blinkAt(t, 1.7) };
  stickman(ctx, sam);
  // brain hauls the storm cloud on a rope
  if (t > worse - 0.1) {
    const cx = lerp(-260, 820, storm), cy = 520;
    const B = { x: cx - 330, y: 330 + Math.sin(t * 5) * 10, s: 0.75, expr: 'sly', look: 1, armR: [150, 30], armL: [-120, 80] };
    const [hx, hy] = brainHand(B, 'R');
    A.curve(ctx, hx, hy, (hx + cx - 120) / 2, (hy + cy) / 2 + 40, cx - 130, cy, { color: C.ink, lw: 3 });
    const fl = t > worse + 0.85 && t < worse + 1.2 ? 1 : 0;
    A.stormCloud(ctx, cx, cy, 1.35, t, { rain: ease(t, worse + 0.6, worse + 0.9), flash: fl });
    brain(ctx, B);
  }
  heading(ctx, 'CHANGE?', 90, 196, { color: C.orange, size: 82, scale: pop(t, change), alpha: ease(t, change, change + 0.2) });
}

// ---------------- shared props for the second half ----------------
const BUB = { x: 540, y: 1000, r: 330 };
function armchair(ctx, x, footY, s) {
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = A.LW; ctx.lineJoin = 'round'; ctx.fillStyle = '#A59E94';
  ctx.beginPath(); ctx.roundRect(x - 70 * s, footY - 210 * s, 170 * s, 140 * s, 22 * s); A.sh(ctx); ctx.fill(); A.nsh(ctx); A.shade(ctx, x, footY - 140 * s, 110 * s, { rect: true }); ctx.stroke();      // back
  ctx.beginPath(); ctx.roundRect(x - 80 * s, footY - 95 * s, 190 * s, 50 * s, 14 * s); ctx.fill(); ctx.stroke();        // seat
  ctx.fillStyle = '#8E877D'; ctx.beginPath(); ctx.roundRect(x + 80 * s, footY - 130 * s, 42 * s, 90 * s, 14 * s); ctx.fill(); ctx.stroke(); // arm
  A.line(ctx, [[x - 60 * s, footY - 45 * s], [x - 64 * s, footY]]); A.line(ctx, [[x + 100 * s, footY - 45 * s], [x + 104 * s, footY]]);
  ctx.restore();
}
function bubble(ctx, p = 1, { wob = 0, alpha = 1, crack = 0, cx = BUB.x, cy = BUB.y, r = BUB.r, a0 = 0 } = {}) {
  if (p <= 0.001 || alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  const rx = r * (1 + wob), ry = r * (1 - wob);
  if (p >= 0.999) { ctx.fillStyle = 'rgba(169,189,208,0.22)'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, Math.PI * 1.12, Math.PI * 1.38); ctx.stroke(); }
  ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, a0, a0 + Math.PI * 2 * p); ctx.stroke();
  if (crack > 0.01) { ctx.strokeStyle = C.ink; ctx.lineWidth = 4; const k = crack; const px = cx + rx - 4, py = cy - 10;
    A.line(ctx, [[px, py], [px - 40 * k, py - 30 * k], [px - 70 * k, py - 20 * k], [px - 110 * k, py - 60 * k]], { lw: 4 });
    A.line(ctx, [[px, py], [px - 30 * k, py + 40 * k], [px - 80 * k, py + 50 * k]], { lw: 4 }); A.line(ctx, [[px - 40 * k, py - 30 * k], [px - 50 * k, py - 80 * k]], { lw: 4 }); }
  ctx.restore();
}
function bubbleShards(ctx, p) {
  if (p <= 0 || p >= 1) return;
  ctx.save(); ctx.globalAlpha *= 1 - p; ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, d = BUB.r * (1 + p * 0.5); const x = BUB.x + Math.cos(a) * d, y = BUB.y + Math.sin(a) * d + p * p * 120;
    ctx.beginPath(); ctx.arc(x, y, 36, a + 1.2, a + 1.9); ctx.stroke(); }
  ctx.restore();
}
function box(ctx, x, y, w, h, fill, face, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = fill; ctx.strokeStyle = C.ink; ctx.lineWidth = A.LW; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 10); A.sh(ctx); ctx.fill(); A.nsh(ctx); A.shade(ctx, 0, -h / 2, w * 0.6, { rect: true }); ctx.stroke();
  ctx.fillStyle = C.ink; ctx.lineWidth = 4;
  if (face === 'frown') { ctx.beginPath(); ctx.arc(-20, -h * 0.6, 5, 0, Math.PI * 2); ctx.arc(20, -h * 0.6, 5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, -h * 0.22, 16, Math.PI + 0.4, -0.4); ctx.stroke(); }
  if (face === 'sun') { A.sun(ctx, -18, -h * 0.55, 24, 0, { face: false }); A.label(ctx, '?', 34, -h * 0.5, { size: 64, color: C.orange }); }
  ctx.restore();
}
function scribbleMonster(ctx, x, y, s, t, alpha = 1) {
  if (s <= 0.01 || alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(52,46,58,0.82)'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5 / Math.max(s, 0.3); ctx.lineJoin = 'round';
  ctx.beginPath(); const n = 22;
  for (let i = 0; i <= n; i++) { const a = Math.PI + i / n * Math.PI, rr = (i % 2 ? 250 : 300) + Math.sin(t * 9 + i) * 10; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr * 0.9, Math.sin(a) * rr); }
  ctx.lineTo(260, 160); for (let i = 0; i < 6; i++) ctx.lineTo(220 - i * 90, i % 2 ? 210 : 150); ctx.lineTo(-270, 160); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F6D25E'; ctx.beginPath(); ctx.ellipse(-80, -60, 34, 22, 0.3, 0, Math.PI * 2); ctx.ellipse(80, -60, 34, 22, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F2ECE0'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const x0 = -150 + i * 50; ctx.moveTo(x0, 40); ctx.lineTo(x0 + 25, 90); ctx.lineTo(x0 + 50, 40); } ctx.fill();
  ctx.restore();
}
function tinyScribble(ctx, x, y, t, s = 1) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#5C5566'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, rr = i % 2 ? 34 : 42; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr - 40); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(-12, -46, 8, 0, Math.PI * 2); ctx.arc(12, -46, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-11, -45, 3.5, 0, Math.PI * 2); ctx.arc(13, -45, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -30, 7, 0.3, Math.PI - 0.3); ctx.stroke();
  const wv = Math.sin(t * 10) * 10; A.line(ctx, [[34, -40], [56, -70 + wv]], { lw: 4 }); A.line(ctx, [[-14, -2], [-18, 10]], { lw: 4 }); A.line(ctx, [[14, -2], [18, 10]], { lw: 4 });
  ctx.restore();
}

// ---------------- S6 · comfort zone: brain draws a bubble around Sam ----------------
function s6(ctx, t) {
  ctx.drawImage(bg.paper2, 0, 0);
  const loves = S('m8'), unhappy = S('m9');
  A.line(ctx, [[60, 1330], [1020, 1330]], { lw: 3 });
  ctx.fillStyle = 'rgba(217,128,58,0.22)'; ctx.beginPath(); ctx.ellipse(540, 1336, 300, 26, 0, 0, Math.PI * 2); ctx.fill();
  armchair(ctx, 500, 1330, 1.7);
  const sam = { x: 520, footY: 1330, s: 1.55, sit: true, pose: { L: [-20, -120, 4, -92], R: [26, -118, 52, -100] }, gaze: t > unhappy ? 0 : 0.4, tilt: t > unhappy ? -0.12 : 0,
    mouth: t > unhappy + 0.2 ? 'frown' : 'flat', brows: t > unhappy + 0.2 ? 'worried' : null, eyes: t > unhappy + 0.2 ? 'dot' : 'dot', blink: blinkAt(t, 0.9) };
  stickman(ctx, sam);
  // little grey cloud inside the bubble
  const rc = pop(t, unhappy + 0.1);
  if (rc > 0.01) { const [hx, hy] = headCenter(sam); A.stormCloud(ctx, hx, hy - 160, 0.42 * rc, t, { rain: ease(t, unhappy + 0.4, unhappy + 0.7) }); }
  // bubble drawn by the brain walking around it
  const dp = ease(t, loves, loves + 2.0, 'inOutCubic'), done = t > loves + 2.0;
  const wob = done ? 0.025 * Math.sin((t - unhappy - 0.6) * 14) * Math.exp(-Math.max(0, t - unhappy - 0.6) * 3) * (t > unhappy + 0.6 ? 1 : 0) : 0;
  bubble(ctx, dp, { wob, a0: 0 });
  const ang = dp * Math.PI * 2, bx = BUB.x + Math.cos(ang) * (BUB.r + 40), by = BUB.y + Math.sin(ang) * (BUB.r + 40);
  const pat = t > unhappy + 0.5;
  const B = { x: done ? 905 : bx, y: done ? 1060 + Math.sin(t * 2) * 6 : by, s: 0.62, expr: t > unhappy ? 'happy' : 'proud', look: -0.6,
    armL: pat ? [-150, lerp(-40, 0, (Math.sin(t * 14) + 1) / 2)] : [-150, 20], armR: pat ? [130, -110] : [150, 40] };
  if (t > loves - 0.1) brain(ctx, B);
  if (pat) { const [hx, hy] = brainHand(B, 'R'); A.line(ctx, [[hx, hy], [hx, hy - 26]], { lw: 6 }); ctx.save(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(hx, hy + 4, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  heading(ctx, 'COMFORT ZONE', 90, 196, { color: C.blue, size: 82, scale: pop(t, loves), alpha: ease(t, loves, loves + 0.2) });
}

// ---------------- S7 · why: the balance scale ----------------
function s7(ctx, t) {
  ctx.drawImage(bg.paper, 0, 0);
  const why = S('m10'), because = S('m11'), pd = S('m12'), uh = S('m13');
  // big WHY? then it shrinks into the heading slot
  const big = pop(t, why, 0.35), mv = ease(t, because - 0.1, because + 0.35, 'inOutCubic');
  heading(ctx, 'WHY?', lerp(540, 96, mv), lerp(620, 196, mv), { color: C.red, size: lerp(190, 82, mv), scale: big, align: mv > 0.5 ? 'left' : 'center', rot: lerp(-0.05, -0.02, mv) });
  const sc = pop(t, because, 0.45); if (sc <= 0.01) return;
  const gLand = pd + 0.2, yLand = uh + 0.2, jump = uh + 1.0, land = jump + 0.45;
  let ang = 0;
  ang += -0.1 * ease(t, gLand, gLand + 0.4, 'outBack');
  ang += 0.06 * ease(t, yLand, yLand + 0.4, 'outBack');
  ang += -0.3 * ease(t, land, land + 0.45, 'outBack');
  ctx.save(); ctx.translate(540, 1330); ctx.scale(sc, sc); ctx.translate(-540, -1330);
  const px = 540, py = 820, L = 300;
  ctx.fillStyle = '#8B6A4A'; ctx.strokeStyle = C.ink; ctx.lineWidth = A.LW;
  ctx.beginPath(); ctx.moveTo(px - 12, py); ctx.lineTo(px + 12, py); ctx.lineTo(px + 18, 1300); ctx.lineTo(px - 18, 1300); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(px - 120, 1300, 240, 32, 10); ctx.fill(); ctx.stroke();
  const ends = [-1, 1].map(sd => [px + sd * L * Math.cos(ang), py + sd * L * Math.sin(ang)]);
  A.line(ctx, ends, { color: '#8B6A4A', lw: 16 }); A.line(ctx, ends, { lw: 3 });
  ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.arc(px, py, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const pans = ends.map(([ex, ey]) => { const bx = ex, by = ey + 250; A.line(ctx, [[ex, ey], [bx - 110, by]], { lw: 3 }); A.line(ctx, [[ex, ey], [bx + 110, by]], { lw: 3 });
    ctx.fillStyle = '#C9A24A'; ctx.beginPath(); ctx.moveTo(bx - 125, by); if (A.BOOK) { ctx.quadraticCurveTo(bx, by + 70, bx + 125, by); ctx.closePath(); ctx.fill(); A.shade(ctx, bx, by + 20, 125); ctx.stroke(); return [bx, by]; } ctx.quadraticCurveTo(bx, by + 70, bx + 125, by); ctx.closePath(); ctx.fill(); ctx.stroke(); return [bx, by]; });
  // boxes drop onto pans
  const gd = ease(t, pd, gLand, 'inCubic'), yd = ease(t, uh, yLand, 'inCubic');
  if (t > pd) box(ctx, pans[0][0], lerp(200, pans[0][1], gd), 170, 140, '#A9A39A', 'frown', ang);
  if (t > uh) box(ctx, pans[1][0], lerp(200, pans[1][1], yd), 170, 140, C.yellow, 'sun', ang);
  ctx.restore();
  if (A.BOOK) { plaque(ctx, 'KNOWN', 540 - L, pans[0][1] + 110, '#5E574F', ease(t, gLand, gLand + 0.3)); plaque(ctx, 'UNKNOWN', 540 + L, pans[1][1] + 110, '#B5561C', ease(t, yLand, yLand + 0.3)); } else {
  label(ctx, 'KNOWN', 540 - L, pans[0][1] + 110, { size: 48, color: '#6B655E', alpha: ease(t, gLand, gLand + 0.3) });
  label(ctx, 'UNKNOWN', 540 + L, pans[1][1] + 110, { size: 48, color: C.orange, alpha: ease(t, yLand, yLand + 0.3) });
  }
  // the brain: watches, then jumps onto the grey box and hugs it
  const jp = ease(t, jump, land, 'inOutCubic');
  const start = [540, 820 - 18 - 95], end = [pans[0][0], pans[0][1] - 140 - 95];
  const bxp = lerp(start[0], end[0], jp), byp = lerp(start[1], end[1], jp) - Math.sin(jp * Math.PI) * 300;
  const hug = t > land;
  const B = { x: bxp, y: byp, s: 0.62, expr: hug ? 'happy' : (t > yLand ? 'alarm' : 'neutral'), look: hug ? 0 : -1,
    armL: hug ? [-110, 150] : [-150, 40], armR: hug ? [110, 150] : [150, 40], sq: hug ? 1 - 0.1 * Math.sin(clamp((t - land) / 0.3) * Math.PI) : 1 };
  if (t > because) brain(ctx, B);
  if (hug) { for (let i = 0; i < 2; i++) { const ph = ((t - land) * 0.9 + i * 0.5) % 1; ctx.save(); ctx.globalAlpha = 1 - ph; ctx.fillStyle = C.red; const hx = B.x + 70 + i * 40, hy = B.y - 90 - ph * 80; ctx.beginPath(); ctx.moveTo(hx, hy + 12); ctx.bezierCurveTo(hx - 22, hy - 4, hx - 10, hy - 20, hx, hy - 8); ctx.bezierCurveTo(hx + 10, hy - 20, hx + 22, hy - 4, hx, hy + 12); ctx.fill(); ctx.restore(); } }
}

// ---------------- S8 · the secret: scary isn't dangerous, Sam breaks out ----------------
function s8(ctx, t) {
  ctx.drawImage(bg.paper2, 0, 0);
  const sec = S('p1'), scary = S('p2'), notd = S('p3');
  A.line(ctx, [[60, 1330], [1020, 1330]], { lw: 3 });
  const shrink = ease(t, notd, notd + 0.6, 'inOutCubic');
  const mAlpha = ease(t, scary + 0.4, scary + 0.9);
  // monster looms behind the bubble, then deflates into a tiny harmless scribble
  scribbleMonster(ctx, lerp(380, 180, shrink), lerp(760, 1290, shrink), lerp(1.0, 0.12, shrink) * (0.9 + 0.1 * mAlpha), t, mAlpha * (1 - ease(t, notd + 0.45, notd + 0.6)));
  if (t > notd + 0.45) tinyScribble(ctx, 180, 1330, t, pop(t, notd + 0.45, 0.3) * 1.3);
  armchair(ctx, 400, 1330, 1.7);
  const push = ease(t, notd + 0.7, notd + 1.0), popT = notd + 1.1, popped = t > popT;
  const out = ease(t, popT + 0.05, popT + 0.9, 'inOutCubic');
  const tremble = t > scary + 0.4 && t < notd + 0.4 ? Math.sin(t * 60) * 0.025 : 0;
  const sam = { x: 690 + out * 150, footY: 1330, s: 1.6, gaze: t > scary + 0.4 && t < notd + 0.7 ? -1 : 1,
    pose: popped ? (out > 0.95 ? POSE.hips : POSE.down) : (t > notd + 0.6 ? POSE.pushR : (t > scary + 0.4 ? POSE.flinch : (t > sec + 0.3 ? POSE.pushR : POSE.down))),
    lean: tremble + push * 0.1 * (popped ? 0 : 1), walkPhase: t * 9, walkAmp: out > 0.02 && out < 0.98 ? 1 : 0,
    mouth: popped ? 'smile' : (t > notd + 0.5 ? 'flat' : (t > scary + 0.4 ? 'wavy' : 'flat')), eyes: t > scary + 0.4 && t < notd + 0.3 ? 'wide' : 'dot',
    brows: popped || t > notd + 0.6 ? 'determined' : (t > scary + 0.4 ? 'worried' : null), sweat: t > scary + 0.5 && t < notd + 0.5 ? 1 : 0, blink: blinkAt(t, 0.5) };
  if (!popped) bubble(ctx, 1, { crack: ease(t, notd + 0.75, popT) }); else bubbleShards(ctx, (t - popT) / 0.6);
  stickman(ctx, sam);
  if (popped) A.burst(ctx, BUB.x + BUB.r, BUB.y, 90, (t - popT) / 0.5, C.blueSoft);
  // brain watches from the top right, gasps at the pop
  const B = { x: 880, y: 520 + Math.sin(t * 2) * 6, s: 0.55, expr: popped ? 'alarm' : 'sly', look: -1, armL: popped ? [-120, -80] : [-150, 40], armR: popped ? [120, -80] : [150, 40] };
  brain(ctx, B);
  heading(ctx, 'THE SECRET', 96, 196, { color: C.ink, size: 82, scale: pop(t, sec), alpha: ease(t, sec, sec + 0.2) });
  if (t > sec + 0.2) { const p = ease(t, sec + 0.2, sec + 0.6); A.line(ctx, [[96, 250], [96 + 440 * p, 246]], { color: C.yellow, lw: 12 }); }
}

// ---------------- S9 · growing ----------------
function s9(ctx, t) {
  ctx.drawImage(bg.room, 0, 0);
  const some = S('p4'), grow = S('p5');
  // height chart
  ctx.save(); ctx.fillStyle = '#FBF6EA'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.rect(560, 640, 70, 660); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 12; i++) { const y = 1290 - i * 55; A.line(ctx, [[560, y], [560 + (i % 2 ? 22 : 40), y]], { lw: 3 }); } ctx.restore();
  const g = ease(t, grow + 0.1, grow + 0.8, 'outBack');
  const sam = { x: 420, footY: 1330, s: lerp(1.5, 1.95, g), sy: 1, pose: g > 0.9 ? POSE.armsUp : POSE.down, gaze: g > 0.5 ? 0 : 0.8, tilt: g > 0.5 ? 0 : -0.1,
    mouth: g > 0.5 ? 'grin' : 'smile', eyes: g > 0.9 ? 'happy' : 'dot', blink: blinkAt(t, 1.4) };
  // old mark at the starting height
  const oldY = 1330 - 1.5 * 227; A.line(ctx, [[548, oldY], [642, oldY]], { color: C.red, lw: 5 }); label(ctx, 'OLD', 652, oldY - 26, { size: 46, color: C.red, align: 'left' });
  if (g > 0.6) { const ny = 1330 - lerp(1.5, 1.95, g) * 227; A.line(ctx, [[548, ny], [642, ny]], { color: C.sage, lw: 6 }); label(ctx, 'NOW!', 652, ny - 28, { size: 52, color: '#5E7F55', align: 'left', alpha: ease(t, grow + 0.6, grow + 0.9) }); }
  stickman(ctx, sam);
  // plant
  const sp = ease(t, some, some + 1.4, 'outCubic'), bloom = pop(t, grow + 0.6);
  ctx.save(); const px = 870, py = 1330; ctx.strokeStyle = '#4E7A44'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const top = py - 110 - 260 * sp; ctx.beginPath(); ctx.moveTo(px, py - 110); ctx.quadraticCurveTo(px - 30, (py - 110 + top) / 2, px, top); ctx.stroke();
  ctx.fillStyle = C.sage; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  for (const [k, sd] of [[0.35, -1], [0.6, 1], [0.8, -1]]) { if (sp < k) continue; const ly = py - 110 - 260 * sp * k, ls = ease(sp, k, k + 0.15); ctx.beginPath(); ctx.ellipse(px + sd * 34 * ls, ly, 34 * ls, 15 * ls, sd * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  if (bloom > 0.01) { ctx.save(); ctx.translate(px, top); ctx.scale(bloom, bloom); ctx.fillStyle = C.yellow; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 26, Math.sin(a) * 26, 20, 13, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } ctx.fillStyle = C.orange; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = C.orange; ctx.strokeStyle = C.ink; ctx.lineWidth = A.LW; ctx.beginPath(); ctx.moveTo(px - 80, py - 120); ctx.lineTo(px + 80, py - 120); ctx.lineTo(px + 60, py); ctx.lineTo(px - 60, py); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.rect(px - 90, py - 140, 180, 30); ctx.fill(); ctx.stroke(); ctx.restore();
  for (let i = 0; i < 5; i++) A.sparkle(ctx, 420 + Math.cos(i * 1.3) * 190, 840 + Math.sin(i * 2.1) * 140, 26, (t - grow - 0.5 - i * 0.12) / 0.8);
  heading(ctx, 'GROWING', 90, 196, { color: '#5E7F55', size: 82, scale: pop(t, some), alpha: ease(t, some, some + 0.2) });
}

// ---------------- S10 · the question: fear whispers, Sam walks into the bright door ----------------
const PATH = [[400, 1330], [560, 1280], [640, 1160], [740, 1040], [840, 960], [905, 860]];
function along(u) { const n = PATH.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i; return [lerp(PATH[i][0], PATH[i + 1][0], k), lerp(PATH[i][1], PATH[i + 1][1], k)]; }
function s10(ctx, t) {
  ctx.drawImage(bg.hill, 0, 0);
  const fear = S('e1'), live = S('e2');
  const open = ease(t, live + 0.15, live + 0.8, 'inOutCubic');
  // light rays behind the door
  if (open > 0.01) { ctx.save(); ctx.globalAlpha = open * 0.7; ctx.translate(905, 690); ctx.rotate(t * 0.15); ctx.fillStyle = '#F7DA7A';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-40, -520); ctx.lineTo(40, -520); ctx.closePath(); ctx.fill(); } ctx.restore(); }
  A.door(ctx, 830, 520, 150, 300, { color: C.yellow, glow: 0.4 + open * 0.6, open });
  const walk = ease(t, live + 0.3, 44.75, 'inOutCubic');
  const [sx, sy] = along(walk);
  const lookBack = t > fear + 0.4 && t < live;
  const sam = { x: sx, footY: sy, s: lerp(1.7, 0.85, walk), gaze: lookBack ? -1 : 1, tilt: lookBack ? 0.08 : 0, walkPhase: t * 9, walkAmp: walk > 0.01 && walk < 0.99 ? 1 : 0,
    pose: t > live ? POSE.down : POSE.down, mouth: t > live ? 'smile' : 'flat', brows: t > live ? 'determined' : (lookBack ? 'raised' : null), blink: blinkAt(t, 0.3) };
  ctx.save(); ctx.globalAlpha = 1 - ease(t, 44.55, 44.95) * 0.75; stickman(ctx, sam); ctx.restore();
  // fearful brain, bottom left, whispering
  const bs = lerp(0.85, 0.5, ease(t, live + 0.3, live + 1.4));
  const B = { x: 200, y: 1190 - (0.85 - bs) * 160, s: bs, expr: t > live + 0.5 ? 'happy' : 'innocent', look: 1,
    armR: t > live + 0.8 ? [140, -90 + Math.sin(t * 12) * 20] : [150, 40] };
  brain(ctx, B);
  const wb = pop(t, fear, 0.4) * (1 - ease(t, live + 0.2, live + 0.6));
  A.speech(ctx, 300, 900, 300, 120, 230, 1080, { scale: wb, fill: '#E4E0DA' });
  if (wb > 0.4) label(ctx, 'what if...?', 300, 900, { size: 48, color: '#5E5852', alpha: clamp((wb - 0.4) * 2) });
  heading(ctx, 'YOUR CHOICE.', 90, 196, { color: C.orange, size: 82, scale: pop(t, fear), alpha: ease(t, fear, fear + 0.2) });
  for (let i = 0; i < 4; i++) A.sparkle(ctx, 905 + Math.cos(i * 1.6) * 150, 640 + Math.sin(i * 2.3) * 140, 24, (t - live - 0.8 - i * 0.25) / 0.9);
}

export const SCENES = [
  { id: 'S1', start: 0, end: 3.5, draw: s1 },
  { id: 'S2', start: 3.5, end: 8.6, draw: s2, enter: 'slide' },
  { id: 'S3', start: 8.6, end: 14.2, draw: s3, enter: 'slide' },
  { id: 'S4', start: 14.2, end: 17.4, draw: s4, enter: 'slide' },
  { id: 'S5', start: 17.4, end: 20.75, draw: s5, enter: 'slide' },
  { id: 'S6', start: 20.75, end: 25.2, draw: s6, enter: 'slide' },
  { id: 'S7', start: 25.2, end: 31.5, draw: s7, enter: 'slide' },
  { id: 'S8', start: 31.5, end: 36.9, draw: s8, enter: 'slide' },
  { id: 'S9', start: 36.9, end: 39.9, draw: s9, enter: 'slide' },
  { id: 'S10', start: 39.9, end: 45.0, draw: s10, enter: 'slide' },
];

function plaque(ctx, text, x, y, color, a) {
  if (a <= 0.01) return; ctx.save(); ctx.globalAlpha *= a; ctx.font = '700 44px "ComicNeueBold", sans-serif'; const w = ctx.measureText(text).width + 50;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 3.4; ctx.fillStyle = '#D8B27C'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 34, w, 68, 10); ctx.fill(); A.shade(ctx, x, y, w / 2, { rect: true }); ctx.stroke();
  ctx.fillStyle = C.ink; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * (w / 2 - 14), y, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 2); ctx.restore();
}
