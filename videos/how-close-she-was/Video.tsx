import type { CSSProperties, FC, ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from 'remotion';
import { BONE, Canvas, FONT, GOLD, Headline, Label, Stage, Thread, useScene } from '../../src/house';
import timing from './timing.json';

/*
 * One stretch of sea, and one bank of fog that keeps deciding what you are allowed to see.
 * hook    from above: a stopped swimmer, the lit shore right there, fog between. The fog closes.
 * fog     down at the water beside her: hour 15, slower and slower, until fog is all there is.
 * stop    a boat takes her in. The fog slides apart and the shore fills the frame.
 * back    the real map, to scale: her first line stops just short, the gold one lands.
 * payoff  the hook's picture again, but the small figure is you.
 * send    the gold thread carries a paper plane to someone else out there.
 * All pictures live in Setting, on one clock, so the fog itself makes the cuts; scenes only carry type.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const EASE = Easing.bezier(0.16, 1, 0.3, 1), SOFT = Easing.inOut(Easing.cubic);
const start = Object.fromEntries(timing.scenes.map((s) => [s.id, s.start])) as Record<string, number>;
/** Absolute frame of the nth time a word is spoken in a scene. */
const cue = (id: string, word: string, nth = 1) => {
  const hit = timing.scenes.find((s) => s.id === id)?.words.filter((w) => w.text.toLowerCase().replace(/[^a-z']/g, '') === word)[nth - 1];
  if (!hit) throw new Error(`"${word}" is not spoken in ${id}`);
  return hit.start;
};
const ramp = (f: number, from: number, frames: number, ease: (t: number) => number = EASE) => interpolate(f, [from, from + frames], [0, 1], { ...clamp, easing: ease });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- fog ---------- */

let fogUrl = '';
/** Cloud that tiles on both axes, painted once from a fixed seed. */
const fogTile = () => {
  if (fogUrl) return fogUrl;
  const W = 360, H = 240, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!, img = g.createImageData(W, H);
  const layers = [[4, 4], [8, 8], [16, 16], [32, 32]].map(([nx, ny], o) => ({ nx, ny, v: Array.from({ length: nx * ny }, (_, i) => random(`fog${o}-${i}`)) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, a = 0.5;
    for (const { nx, ny, v } of layers) {
      const u = (x / W) * nx, w = (y / H) * ny, i = Math.floor(u), j = Math.floor(w), p = u - i, q = w - j;
      const k = p * p * (3 - 2 * p), m = q * q * (3 - 2 * q), n = (ii: number, jj: number) => v[(jj % ny) * nx + (ii % nx)];
      s += a * mix(mix(n(i, j), n(i + 1, j), k), mix(n(i, j + 1), n(i + 1, j + 1), k), m);
      a *= 0.5;
    }
    const d = Math.min(1, Math.max(0, (s - 0.27) / 0.36));
    img.data.set([mix(112, 196, d), mix(126, 207, d), mix(146, 218, d), 255 * (0.12 + 0.88 * d * d * (3 - 2 * d))], (y * W + x) * 4);
  }
  g.putImageData(img, 0, 0);
  return (fogUrl = c.toDataURL());
};

/** A bank of drifting fog between two heights, feathered at top and bottom. */
const Fog: FC<{ top: number; bottom: number; o: number; feather?: number; speed?: number; x?: number; base?: number; style?: CSSProperties }> = ({ top, bottom, o, feather = 130, speed = 1, x = 0, base = 0.5, style }) => {
  const f = useCurrentFrame();
  if (o <= 0) return null;
  const mask = `linear-gradient(transparent, #000 ${feather}px, #000 calc(100% - ${feather}px), transparent)`;
  return (
    <div style={{ position: 'absolute', left: -200, width: 1480, top, height: bottom - top, opacity: o, maskImage: mask, WebkitMaskImage: mask, ...style }}>
      <div style={{ position: 'absolute', inset: 0, background: '#78869A', opacity: base }} />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${fogTile()})`, backgroundSize: '1500px 620px', backgroundPosition: `${x + f * 2.6 * speed}px 40px`, opacity: 0.85 }} />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${fogTile()})`, backgroundSize: '2300px 900px', backgroundPosition: `${700 + x - f * 1.7 * speed}px ${300 + 14 * Math.sin(f / 30)}px`, opacity: 0.6 }} />
    </div>
  );
};
/** Darkens the lower third so captions always sit on something deep. */
const Floor: FC<{ from?: number; o?: number }> = ({ from = 1180, o = 0.8 }) => <div style={{ position: 'absolute', left: 0, right: 0, top: from, bottom: 0, background: `linear-gradient(transparent, rgba(7,12,22,${o}) 180px, rgba(5,8,15,.94))` }} />;

const Glow: FC<{ x: number; y: number; r: number; o: number; id: string; color?: string; ry?: number }> = ({ x, y, r, o, id, color = '#FFC766', ry }) => (
  <>
    <radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity={o} /><stop offset="0.4" stopColor={color} stopOpacity={o * 0.42} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient>
    <ellipse cx={x} cy={y} rx={r} ry={ry ?? r} fill={`url(#${id})`} />
  </>
);

/* ---------- the shore, waterline at y = 0 ---------- */

const HOUSES = [[90, -76, 52, 34], [160, -92, 40, 44], [226, -84, 60, 32], [330, -70, 46, 40], [402, -78, 64, 34], [505, -66, 48, 40], [585, -74, 56, 32], [660, -70, 44, 38], [1010, -82, 58, 36]] as const;
const Shore: FC<{ id: string }> = ({ id }) => {
  const f = useCurrentFrame();
  return (
    <g>
      <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#B06F2C" /><stop offset="1" stopColor="#6C4426" /></linearGradient>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A4A24" /><stop offset="1" stopColor="#3A2620" /></linearGradient>
      <path d="M-260 0 L-260 -120 L-120 -150 L20 -128 L130 -176 L260 -150 L390 -190 L520 -152 L640 -168 L780 -140 L900 -186 L1040 -160 L1180 -188 L1340 -140 L1340 0Z" fill={`url(#${id}a)`} />
      <path d="M-260 -120 L-120 -150 L20 -128 L130 -176 L260 -150 L390 -190 L520 -152 L640 -168 L780 -140 L900 -186 L1040 -160 L1180 -188 L1340 -140" fill="none" stroke="#FFD58A" strokeWidth={4} opacity={0.8} />
      <path d="M-260 0 V-64 Q-100 -86 40 -76 T320 -72 T740 -72 L830 -108 L882 -120 L930 -110 L980 -84 T1140 -78 L1340 -92 V0Z" fill={`url(#${id}b)`} />
      {HOUSES.map(([x, y, w, h], i) => (
        <g key={i}>
          <rect x={x} y={y - h + 16} width={w} height={h} fill="#2A1C1A" />
          <path d={`M${x - 6} ${y - h + 17} L${x + w / 2} ${y - h - 5} L${x + w + 6} ${y - h + 17}Z`} fill="#1E1416" />
          {[0.18, 0.6].map((k, j) => <rect key={j} x={x + w * k} y={y - h + 25} width={w * 0.24} height={h * 0.34} fill="#FFE7A6" opacity={0.82 + 0.18 * Math.sin(f / 13 + i * 3 + j)} />)}
        </g>
      ))}
      <g transform="translate(139 2)"><path d="M730 -118 L735 -218 H751 L756 -118Z" fill="#F6E9CF" /><path d="M733 -168 H753 L754 -146 H732Z" fill="#C7502F" />
      <rect x={731} y={-240} width={24} height={22} fill="#FFF3C4" /><path d="M727 -240 L743 -258 L759 -240Z" fill="#7A2E1D" /></g>
      <path d="M-260 -30 Q0 -46 240 -34 T700 -40 T1340 -30 V6 H-260Z" fill="#FFD98C" />
      <path d="M-260 -30 Q0 -46 240 -34 T700 -40 T1340 -30" fill="none" stroke="#FFF1C9" strokeWidth={5} />
      <path d={`M-260 4 Q-60 ${-6 + 4 * Math.sin(f / 11)} 120 5 T480 4 T840 5 T1340 3`} fill="none" stroke="#FFFAEA" strokeWidth={9} strokeLinecap="round" />
    </g>
  );
};

/** Broken strips of shore light lying on the water. */
const Glitter: FC<{ y: number; h: number; o: number; seed: string; cx?: number }> = ({ y, h, o, seed, cx = 540 }) => {
  const f = useCurrentFrame();
  return <g>{Array.from({ length: 46 }, (_, i) => {
    const k = random(`${seed}y${i}`), w = (30 + 150 * random(`${seed}w${i}`)) * (0.5 + k);
    return <rect key={i} x={cx + (random(`${seed}x${i}`) - 0.5) * 1150 - w / 2 + 9 * Math.sin(f / 17 + i)} y={y + k * k * h} width={w} height={3 + 5 * k} rx={3} fill="#FFD27A" opacity={o * (1 - k * 0.85) * (0.55 + 0.45 * Math.sin(f / 7 + i * 1.7))} />;
  })}</g>;
};
/** Swell seen from above: short dark and light strokes, larger toward the viewer. */
const Swell: FC<{ y0: number; y1: number; seed: string }> = ({ y0, y1, seed }) => {
  const f = useCurrentFrame();
  return <g>{Array.from({ length: 90 }, (_, i) => {
    const k = random(`${seed}${i}`), s = 0.35 + k * 1.1, x = ((random(`${seed}x${i}`) * 1300 + f * (0.4 + k)) % 1300) - 110, y = mix(y0, y1, k ** 1.3);
    return <path key={i} d={`M${x} ${y} q${26 * s} ${-13 * s} ${52 * s} 0 t${52 * s} 0`} fill="none" stroke={i % 3 ? '#35567A' : '#6D93B5'} strokeWidth={2 + 2.4 * k} strokeLinecap="round" opacity={0.3 + 0.3 * Math.sin(f / 15 + i)} />;
  })}</g>;
};

/* ---------- 1. from above ---------- */

const SKIN = '#D9A27C', SKIN_D = '#9C6B52', CAP = '#FBF6EA', SUIT = '#0B1120';
const HookShot: FC = () => {
  const f = useCurrentFrame();
  const idea = cue('hook', 'shore') + 24, no = cue('hook', 'shore') + 16; // the fog closes just after "shore"
  const close = ramp(f, no - 6, 34, SOFT), sink = ramp(f, no - 8, start.fog - no + 10, SOFT);
  const SX = 420, SY = 1172 + 5 * Math.sin(f / 12), tread = Math.sin(f / 6);
  return (
    <AbsoluteFill style={{ transform: `scale(${1 + 0.035 * ramp(f, 0, no, (t) => t) + 0.55 * sink})`, transformOrigin: '39% 58%' }}>
      <Canvas>
        <linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0A1020" /><stop offset="0.5" stopColor="#161D33" /><stop offset="0.8" stopColor="#4A3839" /><stop offset="1" stopColor="#C98540" /></linearGradient>
        <linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#54503F" /><stop offset="0.18" stopColor="#17304C" /><stop offset="0.6" stopColor="#0B1B31" /><stop offset="1" stopColor="#060D1A" /></linearGradient>
        <rect x={-100} width={1280} height={860} fill="url(#hs)" />
        <Glow x={620} y={820} r={900} ry={290} o={0.9} id="hg" />
        <rect x={-100} y={850} width={1280} height={1170} fill="url(#hw)" />
        <g transform="translate(0 856) scale(0.98)"><Shore id="h" /></g>
        <Glitter y={870} h={260} o={0.9} seed="hk" />
        <Swell y0={940} y1={1850} seed="hs" />
        {/* She has stopped: rings spread from a swimmer who is no longer going anywhere. */}
        {[0, 1, 2, 3].map((i) => { const k = ((f + 60 + i * 24) % 96) / 96; return <ellipse key={i} cx={SX} cy={SY + 14} rx={70 + 210 * k} ry={(70 + 210 * k) * 0.36} fill="none" stroke="#A9C9E2" strokeWidth={5 - 3 * k} opacity={0.75 * (1 - k)} />; })}
        <ellipse cx={SX} cy={SY + 22} rx={118} ry={36} fill="#050B16" opacity={0.7} />
        <g transform={`translate(${SX} ${SY}) scale(1.25)`}>
          <path d={`M-40 10 Q-84 ${4 + 8 * tread} -112 ${-10 + 12 * tread}`} stroke={SKIN} strokeWidth={17} strokeLinecap="round" fill="none" />
          <path d={`M40 10 Q84 ${4 - 8 * tread} 112 ${-10 - 12 * tread}`} stroke={SKIN} strokeWidth={17} strokeLinecap="round" fill="none" />
          <path d="M-50 26 Q-48 -6 -14 -10 H14 Q48 -6 50 26 Q0 40 -50 26Z" fill={SKIN} /><path d="M-30 32 L-20 -6 M30 32 L20 -6" stroke={SUIT} strokeWidth={9} /><path d="M-36 34 Q0 14 36 34Z" fill={SUIT} />
          <rect x={-11} y={-22} width={22} height={18} fill={SKIN_D} />
          <ellipse cx={0} cy={-42} rx={27} ry={31} fill={CAP} /><path d="M-27 -38 Q0 -28 27 -38" stroke="#C9C1AE" strokeWidth={4} fill="none" /><path d="M-25 -30 Q0 -12 25 -30 Q16 -12 0 -11 Q-16 -12 -25 -30Z" fill="#6B4634" />
          <path d="M-21 -58 Q0 -80 21 -58" stroke="#FFE2A2" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      </Canvas>
      <Fog top={mix(868, 300, close)} bottom={mix(1112, 2000, close)} o={1} feather={mix(58, 200, close)} speed={1.6} base={0.9} />
      <Canvas style={{ opacity: 1 - ramp(f, no - 6, 14) }}>
        <path d="M838 1172 V876 M804 876 H872" stroke={BONE} strokeWidth={6} strokeLinecap="round" strokeDasharray="2 18" />
        <Thread d="M838 1172 V876" from={-6} frames={42} width={12} />
        <Thread d="M804 1172 H872" from={-8} frames={5} width={12} />
        <Thread d="M804 876 H872" from={26} frames={8} width={12} />
      </Canvas>
      <Fog top={-200} bottom={2100} o={ramp(f, idea - 6, 26, SOFT)} base={0.75} />
    </AbsoluteFill>
  );
};

/* ---------- 2. beside her ---------- */

/** Two-bone arm from the shoulder to the hand, elbow bent upward. */
const Arm: FC<{ phase: number; far?: boolean }> = ({ phase, far }) => {
  const c = Math.cos(phase), s = Math.sin(phase), L = 118;
  const hx = 26 + 178 * -c, hy = s > 0 ? 8 - 150 * s : 8 - 128 * s;
  const d = Math.min(2 * L - 2, Math.hypot(hx, hy)), a = Math.atan2(hy, hx), b = Math.acos(d / (2 * L)) * (s > 0 ? (hx > 0 ? -1 : 1) : 1);
  const ex = L * Math.cos(a + b), ey = L * Math.sin(a + b), wx = d * Math.cos(a), wy = d * Math.sin(a);
  return (
    <g stroke={far ? SKIN_D : SKIN} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M0 0 L${ex} ${ey}`} strokeWidth={40} /><path d={`M${ex} ${ey} L${wx} ${wy}`} strokeWidth={30} />
      <path d={`M${wx} ${wy} l${26 * Math.cos(Math.atan2(wy - ey, wx - ex))} ${26 * Math.sin(Math.atan2(wy - ey, wx - ex))}`} strokeWidth={22} />
    </g>
  );
};
const wave = (y: number, amp: number, len: number, shift: number) => {
  let d = `M-300 2000 L-300 ${y}`;
  for (let x = -300; x <= 1400; x += 20) d += ` L${x} ${(y + amp * Math.sin((x + shift) / len) + amp * 0.45 * Math.sin((x - shift * 1.6) / (len * 0.43))).toFixed(1)}`;
  return `${d} L1400 2000Z`;
};

const FogShot: FC = () => {
  const f = useCurrentFrame();
  const cold = cue('fog', 'cold'), tired = cue('fog', 'exhausted'), nothing = cue('fog', 'nothing'), fog = cue('fog', 'fog');
  let phase = 2.4;
  for (let i = start.fog - 12; i < f; i++) phase += interpolate(i, [cold, tired, nothing, fog], [0.17, 0.115, 0.055, 0.03], clamp);
  const away = ramp(f, nothing - 4, 52, SOFT), droop = ramp(f, tired, 30, SOFT);
  const splash = Math.max(0, Math.cos(phase - Math.PI - 0.2)) ** 6;
  const WY = 960, bob = 7 * Math.sin(f / 13);
  return (
    <>
      <AbsoluteFill style={{ background: 'linear-gradient(#41506A, #6D7D92 46%, #54667C 50%)' }} />
      <Fog top={-120} bottom={1120} o={0.72} speed={0.8} base={0.6} />
      <AbsoluteFill style={{ transform: `scale(${mix(1.06 - 0.05 * ramp(f, start.fog, 160, (t) => t), 0.42, away)})`, transformOrigin: '48% 900px' }}>
        <Canvas>
          <path d={wave(WY - 26, 10, 74, f * 3)} fill="#476079" transform="scale(3 1) translate(-360 0)" opacity={0.9} />
          <g transform={`translate(560 ${WY - 12 + bob + 14 * droop}) rotate(${-2 + 3 * Math.sin(phase) + 5 * droop}) scale(1.24)`}>
            <Arm phase={phase + Math.PI} far />
            {/* torso, hips, legs, just breaking the surface */}
            <path d="M22 -26 Q-90 -44 -210 -22 Q-300 -8 -420 6 L-560 16 L-560 34 L-410 40 Q-260 58 -120 50 Q-10 48 30 26Z" fill={SKIN} />
            <path d="M-26 -36 Q-110 -44 -210 -22 Q-280 -10 -300 2 L-290 46 Q-190 58 -70 50 Q-54 6 -26 -36Z" fill={SUIT} /><path d="M-40 -38 Q-110 -44 -200 -25" stroke="#5F7DA0" strokeWidth={6} fill="none" strokeLinecap="round" />
            <g transform={`translate(66 -20) rotate(${8 + 12 * droop})`}>
              <path d="M-34 22 L-52 -4 L-12 -30Z" fill={SKIN_D} />
              <ellipse cx={26} cy={6} rx={50} ry={43} fill={SKIN} />
              <path d="M70 2 Q86 12 72 22Z" fill={SKIN} />
              <path d="M-26 20 Q-34 -46 28 -46 Q66 -42 74 -10 Q30 -14 8 4 Q-6 18 -26 20Z" fill={CAP} /><path d="M-8 -28 Q20 -44 50 -30" stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.8} />
              <path d="M-14 8 Q20 -4 50 2" stroke="#20283A" strokeWidth={6} fill="none" /><ellipse cx={57} cy={3} rx={17} ry={12} fill="#20283A" /><ellipse cx={61} cy={0} rx={7} ry={4} fill="#8FB6D8" />
              <path d="M52 31 q8 -3 12 -2" stroke="#7A3F35" strokeWidth={5} strokeLinecap="round" fill="none" />
            </g>
            <Arm phase={phase} />
          </g>
          {/* hand entry and kick */}
          {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={830 + (random(`sx${i}`) - 0.4) * 150} cy={WY - 10 - splash * (30 + 90 * random(`sy${i}`))} r={3 + 7 * random(`sr${i}`)} fill="#E6F0F7" opacity={splash * 0.9} />)}
          {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={-70 + random(`kx${i}`) * 150} cy={WY - 6 - (1 - 0.7 * droop) * 75 * Math.abs(Math.sin(f / 5 + i * 1.9)) * random(`ky${i}`)} r={3 + 8 * random(`kr${i}`)} fill="#E6F0F7" opacity={0.7} />)}
          <linearGradient id="fw" x1="0" y1={WY} x2="0" y2="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#2A4460" stopOpacity={0.93} /><stop offset="1" stopColor="#0A1626" /></linearGradient>
          <g transform="translate(-1100 0) scale(3 1)"><path d={wave(WY + 24, 12, 44, -f * 4)} fill="url(#fw)" /></g>
          <g transform="translate(0 0)"><path d={wave(WY + 96, 13, 88, -f * 6)} fill="#132A43" opacity={0.75} /><path d={wave(WY + 200, 16, 120, -f * 8)} fill="#0C1C30" /></g>
        </Canvas>
      </AbsoluteFill>
      {/* the light goes blue as the cold gets in */}
      <AbsoluteFill style={{ background: '#1B4C86', mixBlendMode: 'soft-light', opacity: 0.85 * ramp(f, cold - 2, 12) }} />
      <Fog top={mix(1300, -260, ramp(f, tired, 50, SOFT))} bottom={2150} o={0.5 * ramp(f, tired, 40) + 0.42 * ramp(f, nothing, 26, SOFT)} base={0.6} speed={1.4} feather={260} />
    </>
  );
};

/* ---------- 3. the boat, and what was behind the fog ---------- */

const StopShot: FC = () => {
  const f = useCurrentFrame();
  const s = start.stop, gets = cue('stop', 'gets'), seen = cue('stop', 'seen');
  const lift = ramp(f, gets - 6, 26, SOFT), open = ramp(f, seen - 3, 30, Easing.inOut(Easing.quad)), wrap = ramp(f, gets + 16, 12);
  const rock = 1.6 * Math.sin(f / 19), WY = 1010;
  const px = mix(232, 425, lift), py = mix(985, 846, lift) - 120 * Math.sin(Math.PI * lift);
  const rim = mix(0.12, 1, open);
  return (
    <AbsoluteFill style={{ transform: `scale(${mix(1.12, 1, ramp(f, seen - 6, 46, SOFT))})`, transformOrigin: '44% 900px' }}>
      <Canvas>
        <linearGradient id="ss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0D1424" /><stop offset="0.62" stopColor="#22253A" /><stop offset="0.82" stopColor="#5E4540" /><stop offset="1" stopColor="#D08A3E" /></linearGradient>
        <linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8B6A3E" /><stop offset="0.12" stopColor="#2A3F55" /><stop offset="0.5" stopColor="#0C1C30" /><stop offset="1" stopColor="#060D1A" /></linearGradient>
        <rect x={-100} y={-100} width={1280} height={990} fill="url(#ss)" />
        <Glow x={620} y={800} r={980} ry={330} o={1} id="sg" />
        <g transform="translate(-120 862) scale(1.62 1.42)"><Shore id="s" /></g>
        <rect x={-100} y={866} width={1280} height={1200} fill="url(#sw)" />
        <Glitter y={880} h={330} o={1} seed="st" cx={600} />
      </Canvas>
      {/* two banks of fog slide apart */}
      {[-1, 1].map((d) => {
        const edge = `linear-gradient(to ${d < 0 ? 'right' : 'left'}, #000 74%, transparent)`;
        return (
          <div key={d} style={{ position: 'absolute', top: 0, bottom: 0, left: d < 0 ? -920 : 0, width: 2000, translate: `${d * 1500 * open}px 0`, maskImage: edge, WebkitMaskImage: edge }}>
            <Fog top={-260} bottom={1330} o={1} base={0.97} feather={180} x={d * 250} style={{ left: 0, width: 2000 }} />
          </div>
        );
      })}
      <Canvas>
        <g transform={`translate(0 ${4 * Math.sin(f / 15)}) rotate(${rock} 560 ${WY})`}>
          {/* crew: one leaning out to take her arm, one at the oars */}
          <g fill="#141B2B" stroke="#FFC766" strokeWidth={5} strokeOpacity={rim} strokeLinejoin="round">
            <path d="M770 960 Q752 850 792 820 Q832 806 856 836 Q884 880 872 960Z" /><circle cx={822} cy={782} r={34} /><path d="M790 772 Q822 734 856 772 L870 778 H782Z" />
          </g>
          <path d="M800 862 L716 912 L664 902" stroke="#141B2B" strokeWidth={24} strokeLinecap="round" fill="none" />
          <g transform={`translate(${-34 * (1 - wrap)} 0)`} fill="#1A2234" stroke="#FFC766" strokeWidth={5} strokeOpacity={rim} strokeLinejoin="round">
            <path d="M566 960 Q548 852 584 822 Q622 808 646 838 Q668 880 662 960Z" /><circle cx={604} cy={782} r={34} /><path d="M572 774 Q604 728 638 774Z" />
          </g>
          <path d={`M590 852 Q520 ${880 - 20 * lift} ${px + 40} ${py + 74}`} stroke="#1A2234" strokeWidth={24} strokeLinecap="round" fill="none" opacity={1 - wrap} />
          {/* her */}
          <g transform={`translate(${px} ${py}) rotate(${-14 * (1 - lift)})`}>
            <path d="M-46 130 Q-52 50 -20 40 H22 Q52 50 48 130Z" fill={SKIN} /><path d="M-36 130 L-24 44 H-12 Q0 74 12 44 H24 L38 130Z" fill={SUIT} />
            <path d="M34 60 Q60 66 78 60" stroke={SKIN} strokeWidth={19} strokeLinecap="round" fill="none" opacity={1 - wrap} />
            <path d="M-62 150 Q-74 58 -26 36 Q2 50 28 36 Q76 58 66 150Z" fill="#8E3B2E" opacity={wrap} /><path d="M-64 104 Q0 124 68 104" stroke="#E9C9A0" strokeWidth={9} fill="none" opacity={wrap} /><path d="M-30 36 Q2 64 32 36" stroke="#C96A50" strokeWidth={9} fill="none" opacity={wrap} />
            <g transform={`rotate(${12 * wrap} 0 20)`}><rect x={-12} y={18} width={24} height={26} fill={SKIN_D} /><ellipse cx={0} cy={-2} rx={33} ry={37} fill={SKIN} /><path d="M-35 2 Q-38 -44 0 -44 Q38 -44 35 2 Q0 -14 -35 2Z" fill={CAP} /></g>
          </g>
          {/* hull */}
          <path d={`M312 912 Q330 1020 420 1066 H820 Q912 1040 948 896 Q640 966 312 912Z`} fill="#0F1624" />
          <path d="M312 912 Q640 966 948 896 L944 922 Q640 992 318 940Z" fill="#E7DCC2" /><path d="M322 958 Q640 1010 938 942" stroke="#2C3A54" strokeWidth={6} fill="none" /><path d="M336 992 Q640 1040 920 978" stroke="#2C3A54" strokeWidth={5} fill="none" />
          <path d="M880 920 L1010 1090" stroke="#8A6A44" strokeWidth={13} strokeLinecap="round" />
          <path d="M930 906 V792" stroke="#8A6A44" strokeWidth={8} /><Glow x={930} y={784} r={150} o={0.75 * (1 - 0.6 * open)} id="sl" /><rect x={916} y={764} width={28} height={36} rx={7} fill="#FFE9B0" stroke="#4A3620" strokeWidth={5} />
        </g>
        <path d={wave(WY + 30, 9, 70, -f * 4)} fill="#0D1F35" opacity={0.94} /><path d={wave(WY + 120, 14, 110, -f * 6)} fill="#0A1829" />
        {open > 0 ? <Glitter y={WY + 40} h={260} o={0.7 * open} seed="sb" cx={600} /> : null}
      </Canvas>
      <Fog top={760} bottom={1240} o={0.55 * (1 - open) * (1 - 0.3 * lift) * ramp(f, s, 1)} base={0.2} speed={1.8} />
    </AbsoluteFill>
  );
};

/* ---------- 4. the map, drawn to scale from real coordinates ---------- */

// 1900 px per degree of latitude is about 27.5 px to the mile.
const geo = ([lat, lon]: readonly [number, number]) => [518 + (lon + 118.46) * 1900 * 0.832, 1105 - (lat - 33.468) * 1900] as const;
const line = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => { const [x, y] = geo(p); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(' ');
/** Breaks long straight runs into coves; the surveyed points stay where they are. */
const rough = (pts: [number, number][], seed: string, n = 4): (readonly [number, number])[] => (n === 0 ? pts : rough(pts.flatMap((p, i) => {
  const q = pts[i + 1];
  if (!q) return [p];
  const k = (random(`${seed}${n}-${i}`) - 0.5) * 0.3;
  return [p, [(p[0] + q[0]) / 2 + (q[1] - p[1]) * k, (p[1] + q[1]) / 2 - (q[0] - p[0]) * k]] as [number, number][];
}), seed, n - 1) as (readonly [number, number])[]);
const COAST = rough([[34.0, -118.98], [34.0, -118.807], [34.03, -118.75], [34.037, -118.6], [34.01, -118.497], [33.96, -118.455], [33.885, -118.41], [33.843, -118.395], [33.815, -118.392], [33.8, -118.407], [33.785, -118.427], [33.774, -118.428], [33.758, -118.418], [33.742, -118.411], [33.737, -118.38], [33.72, -118.335], [33.705, -118.293], [33.715, -118.27], [33.75, -118.25], [33.762, -118.19], [33.74, -118.11], [33.69, -118.045], [33.655, -118.0], [33.6, -117.9]], 'c');
const ISLE = rough([[33.478, -118.605], [33.477, -118.55], [33.463, -118.523], [33.446, -118.488], [33.43, -118.46], [33.417, -118.4], [33.385, -118.355], [33.347, -118.322], [33.318, -118.303], [33.303, -118.33], [33.32, -118.38], [33.322, -118.42], [33.345, -118.47], [33.37, -118.485], [33.405, -118.475], [33.433, -118.5], [33.427, -118.54], [33.448, -118.575]], 'i');
const LAND = geo([33.774, -118.428]), FROM = geo([33.466, -118.523]);
// Her stop is under a mile out. The exact distance is not settled, so it sits at about two thirds of a mile.
const ROUTE = { x: LAND[0] - FROM[0], y: LAND[1] - FROM[1] }, LEN = Math.hypot(ROUTE.x, ROUTE.y), GAP = 18.5 / LEN;
const along = (t: number, side = 0) => [FROM[0] + ROUTE.x * t - (ROUTE.y / LEN) * side * Math.sin(Math.PI * Math.min(1, t)), FROM[1] + ROUTE.y * t + (ROUTE.x / LEN) * side * Math.sin(Math.PI * Math.min(1, t))] as const;
const track = (to: number, side: number) => Array.from({ length: 41 }, (_, i) => { const [x, y] = along((to * i) / 40, side); return `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`; }).join(' ');
const STOP = along(1 - GAP, 26);

const MapShot: FC = () => {
  const f = useCurrentFrame();
  const went = cue('back', 'went'), first = cue('back', 'first'), across = cue('back', 'across');
  const swim = interpolate(f, [went, first, across - 9, across], [0, 0.66, 1 - GAP * 1.05, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const zoom = interpolate(f, [start.back - 8, went, first - 10, across - 7, across + 60], [0.8, 0.82, 0.88, 6.2, 6.7], { ...clamp, easing: SOFT }), k = 1 / zoom;
  const pull = Math.max(0, zoom - 0.88) / 5.8, hit = ramp(f, across, 24), [hx, hy] = along(swim, -14);
  const cx = mix(518, (LAND[0] + STOP[0]) / 2, Math.min(1, pull * 2.2)), cy = mix(830, (LAND[1] + STOP[1]) / 2 + 4, Math.min(1, pull * 2.2));
  const X = (x: number) => 518 + (x - cx) * zoom, Y = (y: number) => 760 + (y - cy) * zoom;
  const t = (x: number, y: number, s: string, size: number, fill: string, o = 1, anchor: 'start' | 'middle' | 'end' = 'start') => <text x={x} y={y} fontSize={size} fontFamily={FONT.mono} fontWeight={700} fill={fill} opacity={o} textAnchor={anchor} stroke="#0B1728" strokeOpacity={0.55} strokeWidth={9} strokeLinejoin="round" paintOrder="stroke">{s}</text>;
  const wide = 1 - ramp(f, first - 10, 10), near = ramp(f, across - 14, 10);
  return (
    <Canvas style={{ background: '#0B1728' }}>
      <radialGradient id="ms" cx="0.48" cy="0.38" r="0.7"><stop offset="0" stopColor="#1C3A5C" /><stop offset="1" stopColor="#081220" /></radialGradient>
      <rect width={1080} height={1920} fill="url(#ms)" />
      <g transform={`translate(518 760) scale(${zoom}) translate(${-cx} ${-cy})`}>
        {/* depth lines hug both coasts */}
        {[96, 64, 34].map((w, i) => <g key={w} fill="none" stroke="#5F8DB8" strokeLinejoin="round" opacity={0.1 + i * 0.04}><path d={line(COAST)} strokeWidth={w} /><path d={`${line(ISLE)}Z`} strokeWidth={w} /></g>)}
        <path d={`${line(COAST)} L1500 700 L1500 -400 L-500 -400 L-500 100Z`} fill="#4A3A34" stroke={GOLD} strokeWidth={5 * k} strokeLinejoin="round" />
        <path d={`${line(ISLE)}Z`} fill="#4A3A34" stroke="#D9A85A" strokeWidth={4 * k} strokeLinejoin="round" />
        <Glow x={LAND[0]} y={LAND[1]} r={mix(40, 260 * k + 30, hit)} o={0.25 + 0.65 * hit} id="ml" />
        {/* July: stops short */}
        <path d={track(1 - GAP, 26)} fill="none" stroke="#D5DDE6" strokeWidth={6 * k ** 0.8} strokeDasharray={`${1.5 * k} ${15 * k}`} strokeLinecap="round" />
        {/* September: goes on */}
        {f >= went ? (
          <>
            <path d={track(swim, -14)} fill="none" stroke={GOLD} strokeWidth={13 * k ** 0.75} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={hx} cy={hy} r={(17 + 2 * Math.sin(f / 4)) * k ** 0.8} fill="#FFF3CF" stroke={GOLD} strokeWidth={6 * k} />
          </>
        ) : null}
        <g transform={`translate(${STOP[0]} ${STOP[1]}) scale(${k ** 0.82})`}><path d="M-15 -15 L15 15 M15 -15 L-15 15" stroke="#0B1728" strokeWidth={19} strokeLinecap="round" /><path d="M-15 -15 L15 15 M15 -15 L-15 15" stroke="#FF7A5C" strokeWidth={10} strokeLinecap="round" /></g>
        {hit > 0 ? [0, 1].map((i) => { const r = ramp(f, across + i * 9, 26); return <circle key={i} cx={LAND[0]} cy={LAND[1]} r={r * 300 * k} fill="none" stroke="#FFE2A2" strokeWidth={8 * k} opacity={r > 0 ? 1 - r : 0} />; }) : null}
      </g>
      {t(X(geo([33.9, -118.245])[0]), Y(geo([33.9, -118.245])[1]), 'CALIFORNIA', 46, BONE, wide, 'middle')}
      {t(116, Y(1290), 'CATALINA', 46, BONE, wide)}{t(116, Y(1290) + 54, 'ISLAND', 46, BONE, wide)}
      <g opacity={wide}>{t(X(STOP[0]) - 40, Y(STOP[1]) + 26, 'JULY 1952', 46, '#FF9A80', 1, 'end')}</g>
      <g opacity={wide * ramp(f, went + 6, 8)}>{t(X(along(0.42)[0]) + 48, Y(along(0.42)[1]) + 40, 'SEPTEMBER', 46, GOLD)}{t(X(along(0.42)[0]) + 48, Y(along(0.42)[1]) + 94, '1952', 46, GOLD)}</g>
      <g opacity={near}>
        {t(X(STOP[0]) - 120, Y(STOP[1]) + 6, 'STOPPED', 46, '#FF9A80', 1, 'end')}{t(X(STOP[0]) - 120, Y(STOP[1]) + 60, 'IN JULY', 46, '#FF9A80', 1, 'end')}
      </g>
    </Canvas>
  );
};

/* ---------- 5 and 6. you, then someone else ---------- */

/** Seen from behind, walking away. Feet at (0, 0), 240 tall. */
const Walker: FC<{ step: number; lit: number; id: string; look?: number }> = ({ step, lit, id, look = 0 }) => {
  const s = Math.sin(step), c = '#0B111E';
  return (
    <g>
      <ellipse cx={0} cy={4} rx={70} ry={11} fill="#04070E" opacity={0.5} />
      <path d={`M-16 -106 L${-20} ${-52} L${-20 - 3 * s} ${-14 * Math.max(0, s)}`} stroke={c} strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={`M16 -106 L${20} ${-52} L${20 - 3 * s} ${-14 * Math.max(0, -s)}`} stroke={c} strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M-46 -84 Q-54 -176 -30 -190 Q0 -202 30 -190 Q54 -176 46 -84 Q0 -72 -46 -84Z" fill="#16203A" />
      <path d={`M-42 -178 Q-62 -140 ${-54 + 5 * s} -98 M42 -178 Q62 -140 ${54 + 5 * s} -98`} stroke="#16203A" strokeWidth={22} strokeLinecap="round" fill="none" />
      <rect x={-31} y={-172} width={62} height={66} rx={14} fill="#26365C" /><path d="M-20 -172 V-188 M20 -172 V-188 M-22 -138 H22" stroke="#4B6296" strokeWidth={6} />
      <g transform={`translate(0 ${-216 + 12 * (1 - look)})`}><ellipse rx={25} ry={29} fill="#1A1622" /><path d="M-25 -4 Q-24 -32 0 -32 Q24 -32 25 -4 Q0 6 -25 -4Z" fill="#9B4A36" /></g>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE0A0" /><stop offset="1" stopColor={GOLD} /></linearGradient>
      <path d="M-46 -112 Q-50 -174 -32 -190 M46 -112 Q50 -174 32 -190 M-22 -234 Q0 -256 22 -234" stroke={`url(#${id})`} strokeWidth={6} strokeLinecap="round" fill="none" opacity={lit} />
    </g>
  );
};

const YouShot: FC = () => {
  const f = useCurrentFrame();
  const cant = cue('payoff', "can't"), that = cue('payoff', 'that'), far = cue('payoff', 'far'), land = cue('send', 'fog');
  const thin = ramp(f, that, far - that + 14, SOFT), s = start.send, move = ramp(f, s - 6, 34, SOFT), lit = ramp(f, land, 18);
  const walk = f / 6.2, x = mix(330, 690, move), away = ramp(f, start.payoff - 8, 62, SOFT), y = mix(mix(1290, 1190, away), 1120, move), k = mix(mix(1.75, 0.94, away), 0.86, move);
  // The plane leaves from your side of the frame and reaches them on the word.
  const fly = ramp(f, s + 6, land - s - 4, Easing.inOut(Easing.quad));
  const P = [[120, 1290], [170, 960], [470, 720], [672, 936]] as const;
  const bez = (u: number, a: 0 | 1) => (1 - u) ** 3 * P[0][a] + 3 * (1 - u) ** 2 * u * P[1][a] + 3 * (1 - u) * u * u * P[2][a] + u ** 3 * P[3][a];
  const bx = bez(fly, 0), by = bez(fly, 1), ang = (Math.atan2(bez(Math.min(1, fly + 0.02), 1) - bez(fly - 0.02, 1), bez(Math.min(1, fly + 0.02), 0) - bez(fly - 0.02, 0)) * 180) / Math.PI;
  const trail = Array.from({ length: 41 }, (_, i) => `${i ? 'L' : 'M'}${bez((fly * i) / 40, 0).toFixed(1)} ${bez((fly * i) / 40, 1).toFixed(1)}`).join(' ');
  return (
    <AbsoluteFill style={{ background: '#1B2536' }}>
      <AbsoluteFill style={{ transform: `scale(${1 + 0.05 * ramp(f, start.payoff, 160, (t) => t) - 0.05 * move})`, transformOrigin: '48% 50%' }}>
        <Canvas>
          <linearGradient id="ys" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0C1322" /><stop offset="0.6" stopColor="#1D2438" /><stop offset="1" stopColor="#9A6B40" /></linearGradient>
          <linearGradient id="yg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5B5A5C" /><stop offset="0.3" stopColor="#2A3850" /><stop offset="0.7" stopColor="#0B1424" /></linearGradient>
          <rect x={-60} width={1200} height={800} fill="url(#ys)" />
          <g opacity={0.35 + 0.65 * thin}><Glow x={560} y={740} r={820} ry={300} o={1} id="yl" /></g>
          <rect x={-60} y={770} width={1200} height={1250} fill="url(#yg)" />
          <g transform="translate(60 776) scale(0.84)"><Shore id="y" /></g>
          <Glitter y={790} h={240} o={0.9 * thin} seed="yo" />
          {/* wet sand and a way across it */}
          <path d="M500 800 L380 1920 H820 L560 800Z" fill="#8FA1BC" opacity={0.1} />
          {Array.from({ length: 30 }, (_, i) => { const q = random(`g${i}`); return <path key={i} d={`M${random(`gx${i}`) * 1080} ${mix(860, 1500, q)} h${40 + 130 * q}`} stroke="#8EA6C6" strokeWidth={2 + 3 * q} strokeLinecap="round" opacity={0.2} />; })}
        </Canvas>
        {/* fog between them and the shore: it never clears, it only lets a little light through */}
        <Fog top={mix(-300, 120, thin)} bottom={1150} o={mix(1, 0.7, thin)} base={mix(0.98, 0.45, thin)} feather={mix(190, 420, thin)} speed={1.1} />
        <Canvas>
          <g opacity={ramp(f, cant - 4, 6) * (1 - ramp(f, s - 8, 10))}>
            <Thread d="M838 1180 V800" from={cant - 2} frames={26} width={12} dashed /><Thread d="M804 1180 H872" from={cant - 4} frames={6} width={12} />
            <text x={800} y={1010} textAnchor="end" fontFamily={FONT.mono} fontWeight={700} fontSize={62} fill={BONE} opacity={ramp(f, cant + 8, 8)}>HOW FAR?</text>
          </g>
          {lit > 0 ? <Glow x={x} y={y - 130} r={360} o={0.85 * lit} id="yh" /> : null}
          <g transform={`translate(${x} ${y - 3 * Math.abs(Math.sin(walk))}) scale(${k})`}><Walker step={walk} lit={0.1 + 0.55 * thin + 0.35 * lit} id="yw" look={Math.max(thin * 0.7, lit)} /></g>
        </Canvas>
        <Fog top={1010} bottom={1330} o={0.42 * (1 - 0.6 * lit)} base={0.1} speed={2} />
      </AbsoluteFill>
      <Floor from={1200} />
      {f >= s + 5 ? (
        <Canvas>
          <path d={trail} fill="none" stroke={GOLD} strokeWidth={11} strokeLinecap="round" />
          <g transform={`translate(${bx} ${by}) rotate(${ang}) scale(${mix(1.7, 0.95, fly) * (1 - 0.9 * ramp(f, land + 2, 10))})`}>
            <path d="M62 0 L-44 -38 L-24 -4Z" fill="#FFF8E6" /><path d="M62 0 L-24 -4 L-32 34Z" fill="#CDBE9C" /><path d="M62 0 L-24 -4 L-44 14Z" fill="#EADFC6" />
          </g>
        </Canvas>
      ) : null}
    </AbsoluteFill>
  );
};

/* ---------- one clock ---------- */

/** Each picture fades in over the one before it, which stays put underneath until it is covered. */
const SHOTS: { id: string; from: number; until: number; mixIn: number; el: ReactNode }[] = [
  { id: 'hook', from: 0, until: start.fog + 6, mixIn: 0, el: <HookShot /> },
  { id: 'fog', from: start.fog - 10, until: start.stop + 8, mixIn: 14, el: <FogShot /> },
  { id: 'stop', from: start.stop - 8, until: start.back + 8, mixIn: 14, el: <StopShot /> },
  { id: 'back', from: start.back - 6, until: start.payoff + 8, mixIn: 12, el: <MapShot /> },
  { id: 'you', from: start.payoff - 8, until: 1e9, mixIn: 14, el: <YouShot /> },
];
export const Setting: FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      {SHOTS.map((s) => (f >= s.from && f <= s.until ? <AbsoluteFill key={s.id} style={{ opacity: s.mixIn ? ramp(f, s.from, s.mixIn, (t) => t) : 1, overflow: 'hidden' }}>{s.el}</AbsoluteFill> : null))}
      {f < start.payoff ? <Floor from={1190} o={0.62} /> : null}
    </>
  );
};

/* ---------- type ---------- */

// A filter on the whole block: a text-shadow would be cut square by the headline's own mask.
const SHADOW = { filter: 'drop-shadow(0 5px 16px rgba(5,8,15,.6))' } as const;

const Hook = () => {
  const { at, frame } = useScene();
  const out = 1 - ramp(frame, at('shore') + 18, 12);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <Stage align="top"><Headline size={160} lines={[['She quit', -30], ['*this close.*', -30]]} style={SHADOW} /></Stage>
      <div style={{ position: 'absolute', right: 1080 - 800, top: 932, transformOrigin: '100% 50%', scale: 1 + 0.14 * Math.exp(-Math.max(0, frame - at('less')) / 6) * ramp(frame, at('less') - 3, 3), textAlign: 'right', fontFamily: FONT.mono, fontWeight: 700, fontSize: 64, lineHeight: 1.1, color: '#0B1424' }}>LESS THAN<br />1 MILE</div>
    </AbsoluteFill>
  );
};

const FogType = () => {
  const { at, frame } = useScene();
  const gone = 1 - ramp(frame, at('nothing') + 6, 26);
  const hour = Math.round(interpolate(frame, [4, at('channel') + 4], [1, 15], { ...clamp, easing: Easing.out(Easing.quad) }));
  return (
    <Stage align="top" style={{ opacity: gone, filter: `blur(${(1 - gone) * 14}px)` }}>
      <Label color={BONE} size={52} style={{ fontWeight: 700, ...SHADOW }}>JULY 4, 1952</Label>
      <div style={{ fontFamily: FONT.display, fontSize: 250, lineHeight: 1.12, color: BONE, ...SHADOW }}>HOUR {hour}</div>
    </Stage>
  );
};

const StopType = () => {
  const { at } = useScene();
  return <Stage align="top"><Headline size={160} lines={[['The shore', at('shore') - 2], ['*was there.*', at('shore') + 6]]} style={SHADOW} /></Stage>;
};

const BackType = () => {
  const { at, frame } = useScene();
  return <Stage align="top" style={{ opacity: ramp(frame, at('across') - 2, 3) }}><Headline size={164} lines={[['She *landed.*', at('across') - 1]]} style={SHADOW} /></Stage>;
};

const Payoff = () => {
  const { at } = useScene();
  return <Stage align="top"><Headline size={160} lines={[['Hidden', at('that')], ["isn't *far.*", at("it's")]]} style={SHADOW} /></Stage>;
};

const Send = () => {
  const { at } = useScene();
  return <Stage align="top"><Headline size={160} lines={[['You know', at('someone') - 4], ['*who.*', at('someone') + 6]]} style={SHADOW} /></Stage>;
};

export const scenes = { hook: Hook, fog: FogType, stop: StopType, back: BackType, payoff: Payoff, send: Send };
