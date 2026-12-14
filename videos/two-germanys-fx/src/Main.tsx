// Two Germanys — video-shotcraft FX pass.
// Base: the finished 60 s film (public/src.mp4), re-timed frame by frame with <Freeze>.
// Five shot cards layered on top, each re-skinned to the film's paper / ink / map look:
//   1. print-texture-transitions · ink-bleed-reveal   25.8–28.2 s   (1949 → 1961, drop lands on Berlin)
//   2. chart-live-moves · unit-dot-swarm-regroup       28.5–32.4 s   (people flee East → West Berlin)
//   3. timeline-travel                                 42.4–44.2 s   (tape ruler 1961 → 1989, hard brake)
//   4. sakuga-timing-shift                             45.4–47.8 s   (push on 3s → tear on 1s)
//   5. tension-camera-moves · pull-back-isolation      53.5–57.6 s   (Greta close-up → whole country)
// Captions are pinned (re-composited 1:1) whenever the camera moves, so subtitles never scale or crop.
import React, { useEffect, useId, useState } from 'react';
import {
  AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, continueRender, delayRender,
  interpolate, Sequence, spring, staticFile, useCurrentFrame,
} from 'remotion';
import { EASE, bezier, mix, ramp } from './Polish';
import captionsRaw from './captions.json';

export const FPS = 24;
export const TOTAL = 1440;
const W = 1080;
const H = 1920;
const SRC = staticFile('src.mp4');

// Film palette (sampled from the source)
const INK = '#2b2118';
const PAPER = '#f4ecd6';
const BRICK = '#9a3a2c';
const SERIF = '"Garamond", "EB Garamond", Georgia, serif';

const C = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const h = (n: number) => {
  const s = Math.sin(n * 127.3) * 43758.5453;
  return s - Math.floor(s);
};
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ───────────── timing (24 fps frames) ─────────────
const INK_DROP = 616; // 25.67 s
const INK_R0 = 622;
const INK_R1 = 674;
const INK_DONE = 677;
const OLD_FREEZE = 630; // last 1949 frame before the source's desk pull-back
const NEW_FROM = 672; // first fully dark 1961 frame

const DOT_POP = 684; // 28.5 s
const DOT_MIG = 708; // 29.5 s
const DOT_OUT = 760; // 31.7 s

const TL_IN = 1017; // 42.4 s
const TL_GO = 1023;
const TL_LAND = 1046; // 43.6 s — source year tag flips to 1989 here
const TL_OUT = 1054;

const SK_START = 1090; // 45.4 s
const SK_SWITCH = 1128; // 47.0 s — first frame of the tear in the source

const PB_START = 1285; // 53.55 s
const PB_END = 1374; // 57.25 s — source's own desk pull-back takes over

// ───────────── source re-timing ─────────────
const srcFrame = (f: number) => {
  if (f >= OLD_FREEZE && f < INK_DONE) return OLD_FREEZE;
  if (f >= SK_START && f < SK_SWITCH) return SK_START + Math.floor((f - SK_START) / 3) * 3;
  return f;
};

const Src: React.FC<{ f: number; style?: React.CSSProperties }> = ({ f, style }) => (
  <Freeze frame={f}>
    <OffthreadVideo src={SRC} muted style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, ...style }} />
  </Freeze>
);

// ───────────── camera (screen = p·s + o) ─────────────
type Cam = { s: number; ox: number; oy: number; rot: number };
const ID: Cam = { s: 1, ox: 0, oy: 0, rot: 0 };
const clampO = (o: number, size: number, s: number) => Math.min(0, Math.max(size - size * s, o));

const SK_P = { x: 480, y: 860 }; // the wall, centre of West Berlin
const SK_ZOOM = 0.065;
const skScale = (f: number) => {
  if (f < SK_START) return 1;
  if (f < SK_SWITCH) {
    // on 3s: the push is only evaluated on every third frame — hand-drawn stepping
    const q = SK_START + Math.floor((f - SK_START) / 3) * 3;
    return 1 + SK_ZOOM * interpolate(q, [SK_START, SK_SWITCH - 3], [0, 1], C);
  }
  // on 1s: smooth release, out-poly(4) with a small overshoot, then settle
  if (f < SK_SWITCH + 12)
    return interpolate(f, [SK_SWITCH, SK_SWITCH + 12], [1 + SK_ZOOM, 0.992], { ...C, easing: Easing.out(Easing.poly(4)) });
  return interpolate(f, [SK_SWITCH + 12, SK_SWITCH + 18], [0.992, 1], { ...C, easing: Easing.inOut(Easing.cubic) });
};

const GRETA = { x: 850, y: 1330 };
const PB_S0 = 1.75;
// caption-free frame 0 of the same base map (aligned to the 1990 framing) — erases the scaled caption copy in-camera
const PLATE = [282, 1684, 798, 1806];
const pbT = (f: number) => interpolate(f, [PB_START, PB_END], [0, 1], { ...C, easing: Easing.out(Easing.cubic) });

const camAt = (f: number): Cam => {
  if (f >= SK_START && f < SK_SWITCH + 18) {
    const s = skScale(f);
    const stepping = f < SK_SWITCH;
    const q = SK_START + Math.floor((f - SK_START) / 3) * 3;
    // paper "boil": each held drawing sits a few px off — reads as stop-motion
    const amp = stepping ? interpolate(q, [SK_START, SK_SWITCH], [1.5, 4], C) : 0;
    const jx = stepping ? (h(q + 1) - 0.5) * 2 * amp : 0;
    const jy = stepping ? (h(q + 2) - 0.5) * 2 * amp : 0;
    const rot = stepping ? (h(q + 3) - 0.5) * 0.5 : 0;
    return {
      s,
      ox: clampO(SK_P.x * (1 - s) + jx, W, s),
      oy: clampO(SK_P.y * (1 - s) + jy, H, s),
      rot,
    };
  }
  if (f >= PB_START && f < PB_END) {
    const t = pbT(f);
    const s = mix(PB_S0, 1, t);
    const cx = mix(GRETA.x, W / 2, t);
    const cy = mix(GRETA.y, H / 2, t);
    return { s, ox: clampO(W / 2 - cx * s, W, s), oy: clampO(H / 2 - cy * s, H, s), rot: 0 };
  }
  return ID;
};

// ───────────── caption pin ─────────────
type Box = [number, number, number, number];
const CAPS = captionsRaw as unknown as Record<string, Box | null>;
const capBox = (f: number): Box | null => {
  const at = (k: number) => CAPS[String(k)];
  if (at(f)) return at(f) as Box;
  if (at(f) === undefined) return null;
  // cross-fade between two captions: union of the nearest boxes either side
  let a: Box | null = null;
  let b: Box | null = null;
  for (let k = 1; k < 12 && !a; k++) a = at(f - k) ?? null;
  for (let k = 1; k < 12 && !b; k++) b = at(f + k) ?? null;
  if (a && b) return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];
  return a ?? b;
};

// Sakuga (flat taupe ground): pin the union of the caption and its camera-scaled copy, so the copy is hidden
// under unscaled source pixels. Pull-back (busy map ground): the copy is erased in-camera by a clean plate,
// so only the caption itself is pinned.
const CaptionPin: React.FC<{ sf: number; cam: Cam; union: boolean }> = ({ sf, cam, union }) => {
  const box = capBox(sf);
  if (!box) return null;
  const PAD = 6;
  let [x0, y0, x1, y1] = [box[0] - PAD, box[1] - PAD, box[2] + PAD, box[3] + PAD];
  const shadowBox = [x0, y0, x1, y1];
  if (union) {
    const zx0 = (box[0] - PAD) * cam.s + cam.ox - 8;
    const zy0 = (box[1] - PAD) * cam.s + cam.oy - 8;
    const zx1 = (box[2] + PAD) * cam.s + cam.ox + 8;
    const zy1 = (box[3] + PAD) * cam.s + cam.oy + 14;
    [x0, y0, x1, y1] = [Math.min(x0, zx0), Math.min(y0, zy0), Math.max(x1, zx1), Math.max(y1, zy1)];
  }
  return (
    <AbsoluteFill>
      <div style={{
        position: 'absolute', left: shadowBox[0], top: shadowBox[1], width: shadowBox[2] - shadowBox[0], height: shadowBox[3] - shadowBox[1],
        boxShadow: '0 6px 14px rgba(40,28,16,0.28), 0 1px 3px rgba(40,28,16,0.3)',
      }} />
      <Src f={sf} style={{ clipPath: `inset(${y0}px ${W - x1}px ${H - y1}px ${x0}px)` }} />
    </AbsoluteFill>
  );
};

// ───────────── 1 · ink-bleed reveal ─────────────
const inkEase = bezier(0.4, 0, 0.5, 1);
const INK_C = { x: 810, y: 720 }; // Berlin, inside the Soviet zone
const InkBleed: React.FC<{ f: number }> = ({ f }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const baseR = interpolate(f, [INK_R0, INK_R1], [0, 1650], { easing: inkEase, ...C });
  const wobbleEnv = interpolate(f, [INK_R1 - 14, INK_R1], [1, 0], C);
  const r = Math.max(0, baseR * (1 + 0.08 * Math.sin(f * 0.4) * wobbleEnv));
  const lead = 20 + 22 * Math.sin(Math.PI * ramp(f, INK_R0, INK_R1 - 10 - INK_R0, EASE.linear));
  const rInk = r > 0.5 ? r + lead : 0;
  const rCore = r > 0.5 ? r + lead * 0.45 : 0;
  const rHalo = r > 0.5 ? r + lead + 110 : 0;
  const disp = interpolate(f, [INK_R0, INK_R1], [60, 160], C);
  const drop = ramp(f, INK_DROP, 6, EASE.overshoot);
  const dropR = 16 * drop;
  const develop = mix(1.035, 1, ramp(f, INK_R0, INK_R1 - INK_R0 - 6, EASE.out));
  const id = (s: string) => `${s}${uid}`;
  const turb = (freq: number, sc: number, blur: number, name: string) => (
    <filter id={id(name)} x="-40%" y="-40%" width="180%" height="180%">
      <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={3} seed={7} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={sc} xChannelSelector="R" yChannelSelector="G" result="d" />
      {blur > 0 && <feGaussianBlur in="d" stdDeviation={blur} />}
    </filter>
  );
  const mask = (name: string, rad: number, filter: string, extra?: React.ReactNode) => (
    <mask id={id(name)} maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
      <rect width={W} height={H} fill="black" />
      {rad > 0 && <circle cx={INK_C.x} cy={INK_C.y} r={rad} fill="white" filter={`url(#${id(filter)})`} />}
      {extra}
    </mask>
  );
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }}>
      <defs>
        {turb(0.02, disp, 0, 'bleed')}
        {turb(0.02, disp * 1.08, 3.2, 'feather')}
        {turb(0.02, disp * 1.03, 1, 'core')}
        {turb(0.012, disp * 1.3, 34, 'halo')}
        {mask('mHalo', rHalo, 'halo')}
        {mask('mInk', rInk, 'feather', dropR > 0.5 && <circle cx={INK_C.x} cy={INK_C.y} r={dropR} fill="white" />)}
        {mask('mCore', rCore, 'core', dropR > 0.5 && <circle cx={INK_C.x} cy={INK_C.y} r={dropR * 0.86} fill="white" />)}
        {mask('mNew', r, 'bleed')}
      </defs>
      <rect width={W} height={H} fill="#5a4e3a" opacity={0.14} mask={`url(#${id('mHalo')})`} />
      <rect width={W} height={H} fill={INK} opacity={0.45} mask={`url(#${id('mInk')})`} />
      <rect width={W} height={H} fill={INK} opacity={0.88} mask={`url(#${id('mCore')})`} />
      <g mask={`url(#${id('mNew')})`}>
        <foreignObject x={0} y={0} width={W} height={H}>
          <div style={{ width: W, height: H, position: 'relative', transform: `scale(${develop})`, transformOrigin: `${INK_C.x}px ${INK_C.y}px` }}>
            <Src f={Math.max(NEW_FROM, f)} />
          </div>
        </foreignObject>
      </g>
    </svg>
  );
};

// ───────────── 2 · unit-dot swarm (1 dot ≈ 20,000 people) ─────────────
const DN = 135;
const DR = 9;
type P2 = [number, number];
const inBox = (x: number, y: number, b: number[]) => x > b[0] && x < b[2] && y > b[1] && y < b[3];
const GRETA_BOX = [570, 405, 840, 925];
const GUARD_BOX = [700, 1015, 1015, 1620];
const westOfBorder = (x: number, y: number) => x < 452 + ((y - 620) * 235) / 530 + 24;
const SPAWN: P2[] = Array.from({ length: DN }, (_, i) => {
  for (let k = 0; k < 60; k++) {
    const x = 470 + rnd(i, 1 + k * 3) * 560;
    const y = 600 + rnd(i, 2 + k * 3) * 560;
    // stay on visible East Berlin paper: not on the figures, not already west of the border
    if (!inBox(x, y, GRETA_BOX) && !inBox(x, y, GUARD_BOX) && !westOfBorder(x, y) && !(x > 880 && y < 820) && !(x > 1000 && y > 1060))
      return [x, y] as P2;
  }
  return [900, 960] as P2;
});
// arrivals packed into West Berlin (sunflower spiral, equal area, no overlap)
const WB: P2 = [338, 885];
const TARGET: P2[] = (() => {
  // nearest dots to the border take the eastern slots of the cluster → short, readable paths
  const slots: P2[] = Array.from({ length: DN }, (_, k) => {
    const r = 13.2 * Math.sqrt(k + 0.5);
    const a = (k + 0.5) * 2.39996;
    return [WB[0] + r * Math.cos(a), WB[1] + r * Math.sin(a) * 1.08];
  });
  const order = SPAWN.map((_, i) => i).sort((a, b) => SPAWN[a][0] - SPAWN[b][0]);
  const free = slots.map((_, k) => k).sort((a, b) => slots[b][0] - slots[a][0]);
  const out: P2[] = new Array(DN);
  order.forEach((i, n) => (out[i] = slots[free[n]]));
  return out;
})();
const migStagger = (i: number) => ((SPAWN[i][0] - 470) / 560) * 16 + rnd(i, 13) * 4;
const dotPos = (i: number, f: number): P2 => {
  const s = SPAWN[i];
  const d: P2 = [6 * Math.sin(f / 9 + rnd(i, 8) * 6.28), 5 * Math.cos(f / 11 + rnd(i, 9) * 6.28)];
  const m = spring({ frame: f - DOT_MIG - migStagger(i), fps: FPS, config: { damping: 13, stiffness: 150, mass: 0.8 }, durationInFrames: 22, durationRestThreshold: 0.0001 });
  const settleDrift = 1 - Math.min(1, Math.max(0, m));
  return [mix(s[0], TARGET[i][0], m) + d[0] * settleDrift, mix(s[1], TARGET[i][1], m) + d[1] * settleDrift];
};

const DotSwarm: React.FC<{ f: number }> = ({ f }) => {
  const labelIn = Math.min(ramp(f, DOT_POP + 14, 10, EASE.out), 1 - ramp(f, DOT_OUT + 6, 10, EASE.exit));
  return (
    <AbsoluteFill>
      {Array.from({ length: DN }, (_, i) => {
        const p = dotPos(i, f);
        const q = dotPos(i, f - 1);
        const vx = p[0] - q[0];
        const vy = p[1] - q[1];
        const sp = Math.hypot(vx, vy);
        const stretch = Math.min(sp * 0.5, 18);
        const ang = (Math.atan2(vy, vx) * 180) / Math.PI;
        const popDelay = (Math.hypot(SPAWN[i][0] - 760, SPAWN[i][1] - 900) / 500) * 12;
        const pop = spring({ frame: f - DOT_POP - popDelay, fps: FPS, config: { damping: 12, stiffness: 200 } });
        const out = 1 - ramp(f, DOT_OUT + rnd(i, 21) * 10, 8, EASE.exit);
        const sc = pop * out;
        if (sc <= 0.001) return null;
        const w = 2 * DR + stretch;
        return (
          <div key={i} style={{
            position: 'absolute', left: p[0] - w / 2, top: p[1] - DR, width: w, height: 2 * DR, borderRadius: DR,
            boxSizing: 'border-box', background: `linear-gradient(180deg, #fbf5e4, #e9dcbc)`, border: `2px solid ${INK}`,
            boxShadow: `0 ${(2 + stretch * 0.06).toFixed(1)}px ${(3 + stretch * 0.12).toFixed(1)}px rgba(30,20,10,0.38)`,
            transform: `rotate(${sp > 0.3 ? ang.toFixed(2) : 0}deg) scale(${sc.toFixed(4)}, ${(sc * (1 - Math.min(stretch / 110, 0.16))).toFixed(4)})`,
          }} />
        );
      })}
      {labelIn > 0.001 && (
        <div style={{
          position: 'absolute', left: 52, top: 1452, padding: '10px 24px 12px', background: PAPER,
          fontFamily: SERIF, fontStyle: 'italic', fontWeight: 500, fontSize: 34, color: INK, whiteSpace: 'nowrap',
          boxShadow: '0 4px 10px rgba(40,28,16,0.3)', opacity: labelIn,
          transform: `translateY(${mix(14, 0, labelIn).toFixed(2)}px) rotate(-1.2deg)`,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <span style={{ width: 18, height: 18, borderRadius: 9, boxSizing: 'border-box', border: `2px solid ${INK}`, background: '#f6eed8', display: 'inline-block' }} />
          1 dot ≈ 20,000 people
        </div>
      )}
    </AbsoluteFill>
  );
};

// ───────────── 3 · timeline travel 1961 → 1989 ─────────────
const Y0 = 1961;
const Y1 = 1989;
const SP = 118; // px per year
const travel = bezier(0.72, 0, 0.16, 1.012);
const yearAt = (f: number) => Y0 + (Y1 - Y0) * travel(Math.min(1, Math.max(0, (f - TL_GO) / (TL_LAND - TL_GO))));

const Timeline: React.FC<{ f: number }> = ({ f }) => {
  const yr = yearAt(f);
  const v = Math.abs(yearAt(f + 0.5) - yearAt(f - 0.5)) * SP;
  const enter = ramp(f, TL_IN, 8, EASE.snappy);
  const exit = ramp(f, TL_OUT, 7, EASE.exit);
  const landed = ramp(f, TL_LAND, 8, EASE.overshoot);
  const push = mix(1, 1.04, ramp(f, TL_LAND, 10, EASE.out));
  const TOP = 1636;
  const TH = 132;
  const years = Array.from({ length: Y1 - Y0 + 1 }, (_, k) => Y0 + k);
  return (
    <AbsoluteFill style={{
      transform: `translateY(${(mix(190, 0, enter) + mix(0, 230, exit)).toFixed(2)}px)`,
    }}>
      <div style={{
        position: 'absolute', left: -60, top: TOP, width: W + 120, height: TH, overflow: 'hidden',
        background: `linear-gradient(180deg, #f8f1dd, ${PAPER} 60%, #e8dcbd)`,
        borderTop: `2px solid rgba(43,33,24,0.55)`, borderBottom: `2px solid rgba(43,33,24,0.55)`,
        boxShadow: '0 10px 22px rgba(30,20,10,0.35)', transform: `rotate(-0.8deg) scale(${push.toFixed(4)})`, transformOrigin: '600px 50%',
      }}>
        <div style={{
          position: 'absolute', left: 600, top: 0, height: TH,
          transform: `translateX(${(-(yr - Y0) * SP).toFixed(2)}px)`,
          filter: v > 6 ? `blur(${Math.min(v * 0.035, 5).toFixed(2)}px)` : undefined,
        }}>
          {years.map((y) => {
            const x = (y - Y0) * SP;
            const d = Math.abs(yr - y);
            const pop = 1 + 0.22 * Math.max(0, 1 - d / 0.55);
            const major = y % 5 === 0 || y === Y0 || y === Y1;
            const isEnd = y === Y1;
            const hot = isEnd ? landed : 0;
            return (
              <React.Fragment key={y}>
                <div style={{ position: 'absolute', left: x - 1.5, top: 0, width: 3, height: major ? 34 : 20, background: INK, opacity: 0.8 }} />
                {[0.25, 0.5, 0.75].map((u) => y < Y1 && (
                  <div key={u} style={{ position: 'absolute', left: x + u * SP - 1, top: 0, width: 2, height: 11, background: INK, opacity: 0.45 }} />
                ))}
                <div style={{
                  position: 'absolute', left: x - 80, width: 160, top: 44, textAlign: 'center',
                  fontFamily: SERIF, fontWeight: 500, fontSize: major ? 52 : 40, color: hot > 0 ? BRICK : INK,
                  opacity: major ? 1 : 0.7, transform: `scale(${(pop + 0.18 * hot).toFixed(4)})`, transformOrigin: '50% 40%',
                  fontVariantNumeric: 'oldstyle-nums',
                }}>{y}</div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      {/* fixed pointer: a brass pin + brick needle, like "Greta's house" */}
      <div style={{ position: 'absolute', left: 540 - 2, top: TOP - 30, width: 4, height: 62, background: BRICK, borderRadius: 2, boxShadow: '1px 2px 3px rgba(0,0,0,0.3)' }} />
      <div style={{
        position: 'absolute', left: 540 - 15, top: TOP - 46, width: 30, height: 30, borderRadius: 15,
        background: 'radial-gradient(circle at 35% 30%, #f3d57a, #b88a2a 60%, #7a5814)', boxShadow: '1px 3px 4px rgba(0,0,0,0.35)',
      }} />
    </AbsoluteFill>
  );
};

// ───────────── 4 · sakuga impact frames ─────────────
const ImpactLines: React.FC<{ f: number }> = ({ f }) => {
  const N = 60;
  const cx = SK_P.x;
  const cy = SK_P.y;
  return (
    <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2 + h(i + f) * 0.05;
        const r0 = 520 + h(i * 1.7 + f) * 260;
        const r1 = 1900;
        const wd = 0.012 + h(i * 2.3) * 0.02;
        const pts = [
          [cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)],
          [cx + r1 * Math.cos(a - wd), cy + r1 * Math.sin(a - wd)],
          [cx + r1 * Math.cos(a + wd), cy + r1 * Math.sin(a + wd)],
        ];
        return <polygon key={i} points={pts.map((p) => p.join(',')).join(' ')} fill={INK} opacity={0.5} />;
      })}
    </svg>
  );
};

// ───────────── 5 · pull-back isolation vignette ─────────────
const Isolation: React.FC<{ f: number; cam: Cam }> = ({ f, cam }) => {
  const k = Math.min(ramp(f, PB_START + 30, 50, EASE.smooth), 1 - ramp(f, PB_END, 10, EASE.out));
  if (k <= 0.001) return null;
  const gx = GRETA.x * cam.s + cam.ox;
  const gy = (GRETA.y - 60) * cam.s + cam.oy;
  return (
    <AbsoluteFill style={{
      opacity: k * 0.85,
      background: `radial-gradient(circle at ${gx.toFixed(1)}px ${gy.toFixed(1)}px, rgba(30,22,14,0) 0px, rgba(30,22,14,0) 260px, rgba(30,22,14,0.32) 700px, rgba(30,22,14,0.55) 1300px)`,
    }} />
  );
};

// ───────────── sound design ─────────────
// Foley is synthesized (tools/synth_sfx.py, deterministic); whooshes/impacts are the Mixkit files bundled with the
// shotcraft template (licence in public/sfx/CREDITS.md). Each cue is pinned to the frame of its action; volumes sit
// under the narration (checked against the source mix after render).
type Cue = { from: number; src: string; volume: number; dur?: number; note: string };
// one dry paper tick each time a year mark passes the pin — accelerates and brakes with the tape
const TICKS: Cue[] = (() => {
  const out: Cue[] = [];
  let last = -99;
  for (let y = Y0 + 1; y <= Y1; y++) {
    let fr = TL_GO;
    while (fr < TL_LAND + 4 && yearAt(fr) < y - 0.02) fr++;
    if (fr - last < 1) continue; // at top speed several years pass per frame: one tick per frame
    const dense = fr - last < 3;
    out.push({ from: fr, src: `paper-tick-${y % 2 ? 'a' : 'b'}.wav`, volume: dense ? 0.32 : 0.55, dur: 4, note: `tick ${y}` });
    last = fr;
  }
  return out;
})();
const CUES: Cue[] = [
  { from: 618, src: 'ink-drop.wav', volume: 0.6, note: 'ink drop lands on Berlin' },
  { from: 621, src: 'ink-bleed.wav', volume: 0.5, note: 'ink soaks across the map (swell peaks mid-bleed)' },
  { from: 686, src: 'paper-flutter.wav', volume: 0.5, note: 'paper dots pop up in East Berlin' },
  { from: 704, src: 'whoosh-fast.mp3', volume: 0.2, note: 'swarm crosses into West Berlin (peak ≈ 721)' },
  { from: 1015, src: 'transition-snap.mp3', volume: 0.35, note: 'tape ruler slides in' },
  ...TICKS,
  { from: TL_LAND, src: 'stamp-thunk.wav', volume: 0.55, note: 'tape stops dead on 1989' },
  { from: 1049, src: 'swoosh-quick.mp3', volume: 0.22, note: 'tape slides out' },
  { from: SK_START, src: 'sakuga-riser.wav', volume: 0.45, note: 'stop-motion push, gated on 3s, cuts at the tear' },
  { from: SK_SWITCH - 15, src: 'impact-cine.mp3', volume: 0.38, note: 'low weight under the tear (peak = 1128)' },
  { from: PB_START - 11, src: 'transition-soft.mp3', volume: 0.22, note: 'air into the Greta close-up' },
  { from: PB_START, src: 'air-recede.wav', volume: 0.55, note: 'filter closes as the camera pulls away' },
];
const Sfx: React.FC = () => (
  <>
    {CUES.map((c, i) => (
      <Sequence key={i} from={c.from} durationInFrames={c.dur} layout="none" name={`sfx ${c.note}`}>
        <Audio src={staticFile(`sfx/${c.src}`)} volume={c.volume} />
      </Sequence>
    ))}
  </>
);

// ───────────── fonts (registered synchronously, per SKILL principle 10) ─────────────
const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const faces = [
      new FontFace('Garamond', `url(${staticFile('garamond-italic.woff2')})`, { style: 'italic', weight: '500' }),
      new FontFace('Garamond', `url(${staticFile('garamond.woff2')})`, { style: 'normal', weight: '500' }),
    ];
    Promise.all(faces.map((x) => x.load())).then((fs) => {
      fs.forEach((x) => document.fonts.add(x));
      continueRender(handle);
    });
  }, [handle]);
};

export const Main: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const sf = srcFrame(f);
  const cam = camAt(f);
  const moving = cam !== ID;
  const pullback = moving && f >= PB_START;
  return (
    <AbsoluteFill style={{ background: '#d9cdb0', overflow: 'hidden' }}>
      <Audio src={SRC} />
      <Sfx />
      <AbsoluteFill style={{
        transformOrigin: '0 0',
        transform: `translate(${cam.ox.toFixed(3)}px, ${cam.oy.toFixed(3)}px) scale(${cam.s.toFixed(5)}) rotate(${cam.rot.toFixed(3)}deg)`,
      }}>
        <Src f={sf} />
        {pullback && <Img src={staticFile('plate0.png')} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, clipPath: `inset(${PLATE[1]}px ${W - PLATE[2]}px ${H - PLATE[3]}px ${PLATE[0]}px)` }} />}
      </AbsoluteFill>
      {f >= INK_DROP && f < INK_DONE && <InkBleed f={f} />}
      {f >= DOT_POP && f < DOT_OUT + 22 && <DotSwarm f={f} />}
      {f >= TL_IN && f < TL_OUT + 8 && <Timeline f={f} />}
      {f >= SK_SWITCH && f < SK_SWITCH + 2 && <ImpactLines f={f} />}
      {f >= PB_START && f < PB_END + 12 && <Isolation f={f} cam={cam} />}
      {moving && <CaptionPin sf={sf} cam={cam} union={!pullback} />}
    </AbsoluteFill>
  );
};
