import type { FC, ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from 'remotion';
import { BONE, Canvas, FONT, GOLD, Headline, Label, Stage, useProgress, useScene } from '../../src/house';
import timing from './timing.json';

/*
 * The longest night is one black sheet hanging over a house with a single lit window. The gold is always what gets in
 * around its edge.
 *  hook    the sheet fills the frame; gold runs along its hem; on "behind" it flies up and leaves a thin dawn
 *  bars    it slams shut again on December 21, then splits into nights, each hanging a little shorter (to scale)
 *  (feel)  through the lit window: someone in a blanket, still cold
 *  lines   New York: the cold falls, the daylight climbs, from the same dot
 *  payoff  zoom out: the light's low point comes a month before the cold's; then a room, a slit, the curtain opens
 *  send    the first frame again, with dawn in it; the thread crosses the street and a second window lights
 * All pictures live in Setting on one clock and dissolve into each other; the scenes only carry type.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const OUT = Easing.bezier(0.16, 1, 0.3, 1), SOFT = Easing.inOut(Easing.cubic), IN = Easing.in(Easing.quad);
const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const start = Object.fromEntries(timing.scenes.map((s) => [s.id, s.start])) as Record<string, number>;
/** Absolute frame of the nth time a word is spoken in a scene; Setting has no scene context. */
const on = (id: string, word: string, nth = 1) => {
  const hit = timing.scenes.find((s) => s.id === id)?.words.filter((w) => clean(w.text) === clean(word))[nth - 1];
  if (!hit) throw new Error(`"${word}" #${nth} is not in ${id}`);
  return hit.start;
};
const ramp = (f: number, from: number, frames: number, ease: (t: number) => number = OUT) => interpolate(f, [from, from + frames], [0, 1], { ...clamp, easing: ease });
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const T = {
  already: on('hook', 'already'), behind: on('hook', 'behind'),
  slam: on('bars', 'December') + 2, light: on('bars', 'light'), since: on('bars', 'since'), you: on('bars', 'You'), feel: on('bars', 'feel'),
  coldest: on('lines', 'coldest'), jan: on('lines', '24th'), then: on('lines', 'then'), daylight: on('lines', 'daylight'),
  turned: on('payoff', 'turned'), first: on('payoff', 'first'), so: on('payoff', 'still') - 10, changing: on('payoff', 'changing'), turn: on('payoff', 'turn'), feeling: on('payoff', 'feeling'),
  to: on('send', 'to'), someone: on('send', 'someone'), winter: on('send', 'winter'),
};

/* ---------- data ---------- */

/** Minutes of New York daylight gained on Dec 21, computed for each day from Nov 11 to Feb 28 (method in brief.md). */
const LIGHT = [48.26, 46.14, 44.06, 42.01, 39.99, 38.01, 36.06, 34.15, 32.29, 30.46, 28.67, 26.92, 25.22, 23.57, 21.96, 20.4, 18.88, 17.42, 16.01, 14.65, 13.34, 12.09, 10.9, 9.76, 8.68, 7.66, 6.7, 5.8, 4.97, 4.19, 3.48, 2.83, 2.25, 1.74, 1.29, 0.9, 0.59, 0.34, 0.16, 0.05, 0, 0.02, 0.11, 0.27, 0.5, 0.8, 1.16, 1.59, 2.08, 2.64, 3.27, 3.97, 4.72, 5.54, 6.43, 7.37, 8.38, 9.45, 10.57, 11.76, 13, 14.3, 15.65, 17.05, 18.51, 20.02, 21.58, 23.19, 24.85, 26.56, 28.3, 30.1, 31.93, 33.81, 35.73, 37.68, 39.68, 41.71, 43.77, 45.87, 48.01, 50.17, 52.36, 54.59, 56.84, 59.12, 61.43, 63.76, 66.11, 68.49, 70.89, 73.31, 75.75, 78.21, 80.69, 83.19, 85.7, 88.23, 90.77, 93.33, 95.9, 98.48, 101.08, 103.69, 106.31, 108.94, 111.57, 114.22, 116.88, 119.54, 122.21];
const gain = (day: number) => { const i = Math.min(LIGHT.length - 1.001, Math.max(0, day + 40)), k = Math.floor(i); return mix(LIGHT[k], LIGHT[k + 1], i - k); };
/** Average Central Park temperature, F: a smooth curve through the 1991-2020 monthly means with its low on Jan 24. Shape only; no value is shown. */
const TEMP: [number, number][] = [[-40, 49.4], [-30, 46], [-20, 42.9], [-10, 40], [0, 37.5], [10, 35.5], [20, 34.1], [28, 33.45], [34, 33.3], [40, 33.45], [50, 34.6], [60, 36.6], [70, 39.2]];
const temp = (d: number) => {
  // Catmull-Rom through the points, so there are no corners.
  const i = Math.max(0, Math.min(TEMP.length - 2, TEMP.findIndex((p, k) => k < TEMP.length - 1 && d <= TEMP[k + 1][0])));
  const [a, b] = [TEMP[i], TEMP[i + 1]], z = TEMP[Math.max(0, i - 1)], c = TEMP[Math.min(TEMP.length - 1, i + 2)], h = b[0] - a[0], t = (d - a[0]) / h;
  const m0 = ((b[1] - z[1]) / (b[0] - z[0])) * h, m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h;
  return (2 * t ** 3 - 3 * t ** 2 + 1) * a[1] + (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2) * b[1] + (t ** 3 - t ** 2) * m1;
};

/* ---------- the street ---------- */

const GROUND = 1190, HOUSE = { x: 770, s: 1.25 }, WIN = { x: HOUSE.x + 14 * HOUSE.s, y: GROUND - 58 * HOUSE.s };
const NIGHT = '#05060A', COLD = '#8DB8EE';

const Defs: FC = () => (
  <defs>
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2={GROUND} gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#080D1E" /><stop offset="0.45" stopColor="#14213F" /><stop offset="0.74" stopColor="#2F3A5C" /><stop offset="0.88" stopColor="#7A5A58" /><stop offset="0.96" stopColor="#D08E3E" /><stop offset="1" stopColor="#FFD777" />
    </linearGradient>
    <linearGradient id="snow" x1="0" y1={GROUND} x2="0" y2="1920" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#1B2438" /><stop offset="0.25" stopColor="#111827" /><stop offset="1" stopColor="#070A12" /></linearGradient>
    <linearGradient id="snowLit" x1="0" y1={GROUND} x2="0" y2="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#C98A3C" stopOpacity="0.6" /><stop offset="1" stopColor="#C98A3C" stopOpacity="0" /></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stopColor="#FFC65C" stopOpacity="0.6" /><stop offset="0.35" stopColor="#F2A632" stopOpacity="0.2" /><stop offset="1" stopColor="#F2A632" stopOpacity="0" /></radialGradient>
    <linearGradient id="hem" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#F2B632" stopOpacity="0.4" /><stop offset="1" stopColor="#F2B632" stopOpacity="0" /></linearGradient>
  </defs>
);

const Stars: FC<{ o?: number; seed?: string }> = ({ o = 1, seed = 'st' }) => (
  <g opacity={o}>{Array.from({ length: 70 }, (_, i) => <circle key={i} cx={random(`${seed}x${i}`) * 1080} cy={random(`${seed}y${i}`) ** 1.2 * 1080} r={1 + random(`${seed}r${i}`) * 1.8} fill="#C9D6F2" opacity={0.15 + 0.55 * random(`${seed}o${i}`)} />)}</g>
);

/** Origin: middle of the doorstep. 150 wide, about 190 tall with the chimney. */
const House: FC<{ x: number; s: number; lit: number; f: number; flip?: boolean; rim?: number }> = ({ x, s, lit, f, flip, rim = 0 }) => (
  <g transform={`translate(${x} ${GROUND}) scale(${flip ? -s : s} ${s})`}>
    {lit > 0 ? <circle cx={14} cy={-58} r={250} fill="url(#lamp)" opacity={lit * (0.9 + 0.05 * Math.sin(f / 7))} /> : null}
    {lit > 0 ? <path d="M0 6 L30 6 L96 92 L-40 92Z" fill="#F2B632" opacity={0.17 * lit} /> : null}
    {/* chimney and smoke */}
    <rect x={-52} y={-166} width={20} height={50} fill="#1A2233" /><rect x={-56} y={-171} width={28} height={9} rx={4} fill="#8C9BBB" />
    {lit > 0.5 ? [0, 1, 2].map((i) => { const p = ((f / 70 + i / 3) % 1); return <circle key={i} cx={-42 + 26 * p + 8 * Math.sin(p * 6)} cy={-180 - 95 * p} r={6 + 15 * p} fill="#8D9ABA" opacity={0.2 * (1 - p)} />; }) : null}
    <path d="M-68 0 V-84 L0 -140 L68 -84 V0Z" fill="#161D2D" />
    <path d="M-68 0 V-84 L0 -140 V0Z" fill="#111725" />
    {[-24, -44, -64].map((y) => <path key={y} d={`M-68 ${y} H68`} stroke="#212B40" strokeWidth={2} />)}
    <rect x={-46} y={-54} width={30} height={54} fill="#080B12" /><circle cx={-22} cy={-26} r={2.4} fill="#8C9BBB" />
    {/* roof with snow on it */}
    <path d="M-86 -76 L0 -148 L86 -76 L78 -66 L0 -130 L-78 -66Z" fill="#93A3C6" />
    <path d="M0 -148 L86 -76 L78 -66 L0 -130Z" fill={rim ? '#D9A95C' : '#6B7A9C'} />
    {/* the window */}
    <rect x={-9} y={-83} width={46} height={50} fill="#2B364F" />
    <rect x={-5} y={-79} width={38} height={42} fill="#0B0F19" /><rect x={-5} y={-79} width={38} height={42} fill="#FFC95F" opacity={lit} />
    {lit > 0 ? <path d="M3 -37 Q3 -52 12 -54 A7 8 0 1 1 20 -54 Q28 -52 28 -37Z" fill="#5A2F12" opacity={lit} /> : null}
    <path d="M14 -79 V-37 M-5 -60 H33" stroke="#2B364F" strokeWidth={3} />
    <rect x={-12} y={-35} width={52} height={6} rx={3} fill="#A9B7D6" />
    <path d="M-96 4 Q-50 -10 0 -3 Q50 -10 98 4Z" fill="#303C58" />
  </g>
);

const Land: FC<{ glow: number }> = ({ glow }) => (
  <g>
    <path d={`M0 ${GROUND} H1080 V1920 H0Z`} fill="url(#snow)" />
    <rect y={GROUND} width={1080} height={330} fill="url(#snowLit)" opacity={glow} />
    <path d="M0 1290 Q260 1240 560 1286 T1080 1264 V1920 H0Z" fill="#0E1422" opacity={0.75} />
    <path d="M0 1500 Q340 1440 700 1500 T1080 1480 V1920 H0Z" fill="#0A0E18" opacity={0.8} />
    {/* fence posts lead the eye to the house */}
    {[60, 150, 240, 330, 420].map((x, i) => <g key={x}><rect x={x} y={GROUND - 26 + i * 1.5} width={7} height={34 - i * 1.5} fill="#1C2538" /><rect x={x - 2} y={GROUND - 30 + i * 1.5} width={11} height={6} rx={3} fill="#7E8DAE" /></g>)}
    <path d={`M40 ${GROUND - 12} H440`} stroke="#1C2538" strokeWidth={4} />
  </g>
);

const NIGHTS = 21, STEP = 1080 / NIGHTS, PER_MIN = 16;
/** How far the black sheet has been pulled up from the ground, in pixels. */
const lift = (f: number) => {
  const crack = 7 * ramp(f, 4, 30) + 14 * ramp(f, T.already, 10);
  const up = crack + 890 * interpolate(f, [T.behind - 1, T.behind + 15], [0, 1], { ...clamp, easing: OUT });
  return f < start.bars ? up : mix(911, 0, ramp(f, start.bars, T.slam - start.bars, IN));
};
const rise = (i: number, f: number) => gain(i) * PER_MIN * ramp(f, T.light + i * ((T.since + 8 - T.light) / NIGHTS), 12);
const shake = (f: number) => (f >= T.slam ? 16 * Math.sin((f - T.slam) * 2.4) * Math.exp(-(f - T.slam) / 4) : 0);

/** Hook and calendar: one sheet of night, whole and then in strips. */
const Street: FC = () => {
  const f = useCurrentFrame();
  const up = lift(f), split = f >= T.light - 1, thread = ramp(f, 1, 26, SOFT);
  const push = ramp(f, T.you - 13, 26, Easing.in(Easing.cubic)), z = mix(mix(1, 1.05, Math.min(1, f / 230)), 9, push);
  const light = Math.min(1, up / 300 + (split ? 0.5 * ramp(f, T.light, 40) : 0) + 0.25 * thread);
  return (
    <Canvas style={{ background: NIGHT, scale: z, transformOrigin: `${WIN.x}px ${WIN.y}px`, translate: `0 ${shake(f)}px` }}>
      <Defs />
      <rect width={1080} height={GROUND} fill="url(#dawn)" />
      <Stars o={0.5} seed="dw" />
      {split
        ? Array.from({ length: NIGHTS }, (_, i) => {
          const y = GROUND - rise(i, f);
          return <g key={i}>
            <rect x={i * STEP} y={-60} width={STEP + 0.6} height={y + 60} fill={i % 2 ? '#07090F' : NIGHT} />
            <rect x={i * STEP} y={y - 44} width={STEP + 0.6} height={44} fill="url(#hem)" />
            <rect x={i * STEP} y={y - 5} width={STEP + 0.6} height={5} fill={GOLD} opacity={ramp(f, T.light + i * 1.8, 6)} />
          </g>;
        })
        : <g>
          <rect y={-60} width={1080} height={GROUND + 60 - up} fill={NIGHT} />
          <g transform={`translate(0 ${-up})`}><Stars /></g>
          <g opacity={thread}>
            <rect y={GROUND - up - 90} width={1080} height={90} fill="url(#hem)" />
          </g>
        </g>}
      {split ? <Stars o={0.55} /> : null}
      <Land glow={light} />
      <path d={`M${HOUSE.x - 1000 * thread} ${GROUND} H${HOUSE.x + 340 * thread}`} stroke={GOLD} strokeWidth={8} strokeLinecap="round" opacity={thread > 0 ? 1 : 0} />
      <House {...HOUSE} lit={1} f={f} rim={up > 200 ? 1 : 0} />
    </Canvas>
  );
};

/* ---------- through the window ---------- */

const plaid = (id: string) => (
  <pattern id={id} width={92} height={92} patternUnits="userSpaceOnUse" patternTransform="rotate(12)">
    <rect width={92} height={92} fill="#3E5478" /><rect width={34} height={92} fill="#2C3E5E" opacity={0.8} /><rect width={92} height={34} fill="#2C3E5E" opacity={0.65} />
    <path d="M62 0 V92 M0 62 H92" stroke="#A9BEE0" strokeWidth={4} opacity={0.55} />
  </pattern>
);

const Close: FC = () => {
  const f = useCurrentFrame(), z = 1.0 + 0.05 * interpolate(f, [T.you - 6, 300], [0, 1], clamp);
  const shiver = 2.6 * Math.sin(f * 2.1) * Math.max(0, Math.sin(f / 9)), breath = ((f - T.you + 20) % 44) / 44;
  const blink = Math.abs(f - (T.feel + 4)) < 3 ? 0.1 : 1;
  return (
    <Canvas style={{ background: '#0A0E18', scale: z, transformOrigin: '50% 45%' }}>
      <defs>
        {plaid('plaidF')}
        <radialGradient id="roomF" cx="0.25" cy="0.3" r="0.95"><stop offset="0" stopColor="#E9A544" /><stop offset="0.45" stopColor="#8F5A2A" /><stop offset="1" stopColor="#2A1B16" /></radialGradient>
        <radialGradient id="frost"><stop offset="0" stopColor="#D8E6FF" stopOpacity="0.75" /><stop offset="0.5" stopColor="#B8CDF2" stopOpacity="0.32" /><stop offset="1" stopColor="#B8CDF2" stopOpacity="0" /></radialGradient>
        <radialGradient id="puff"><stop offset="0" stopColor="#EAF1FF" stopOpacity="0.6" /><stop offset="1" stopColor="#EAF1FF" stopOpacity="0" /></radialGradient>
        <clipPath id="paneF"><rect x={120} y={490} width={840} height={740} /></clipPath>
      </defs>
      {Array.from({ length: 24 }, (_, i) => <g key={i}><rect y={i * 82} width={1080} height={78} fill="#121929" /><rect y={i * 82 + 74} width={1080} height={8} fill="#090C15" /></g>)}
      <rect x={84} y={454} width={912} height={812} fill="#34425F" /><rect x={84} y={454} width={912} height={14} fill="#5B6D92" />
      <g clipPath="url(#paneF)">
        <rect x={120} y={490} width={840} height={740} fill="url(#roomF)" />
        {/* lamp and picture on the back wall */}
        <circle cx={262} cy={690} r={230} fill="url(#lamp)" /><path d="M210 740 L236 650 H292 L318 740Z" fill="#FFDC8D" /><rect x={259} y={740} width={10} height={200} fill="#4A2D18" />
        <rect x={738} y={560} width={150} height={190} fill="#3B2419" stroke="#6E4726" strokeWidth={9} />
        <g transform={`translate(${552 + shiver} 0)`}>
          {/* bun, neck, head */}
          <circle cx={14} cy={596} r={52} fill="#1C1311" />
          <path d="M-128 760 Q-140 620 0 616 Q140 620 128 760 Q126 850 96 890 H-96 Q-126 850 -128 760Z" fill="#241815" />
          <path d="M-46 880 H46 V990 H-46Z" fill="#8A573C" />
          <path d="M-104 752 Q-104 660 0 656 Q104 660 104 752 Q102 870 0 928 Q-102 870 -104 752Z" fill="#C88A63" />
          <path d="M30 658 Q104 668 104 752 Q102 870 0 928 Q66 858 66 760 Q66 700 30 658Z" fill="#6E3F2C" opacity={0.5} />
          <path d="M-112 762 Q-120 640 0 640 Q120 640 112 762 Q96 706 40 690 Q-40 720 -84 700 Q-104 726 -112 762Z" fill="#241815" />
          {[-44, 44].map((x) => <g key={x}>
            <path d={`M${x - 24} ${742 + (x < 0 ? 4 : 0)} Q${x} 728 ${x + 24} ${742 + (x > 0 ? 4 : 0)}`} stroke="#241815" strokeWidth={8} fill="none" strokeLinecap="round" />
            <path d={`M${x - 22} 782 Q${x} ${782 + 20 * blink} ${x + 22} 782Z`} fill="#F1E6D8" /><circle cx={x - 4} cy={789} r={8 * blink} fill="#22130D" />
            <path d={`M${x - 26} 782 Q${x} ${772 + 14 * (1 - blink)} ${x + 26} 782`} stroke="#4A271A" strokeWidth={8} fill="none" strokeLinecap="round" />
            <path d={`M${x - 18} 812 Q${x} 820 ${x + 18} 811`} stroke="#8A573C" strokeWidth={4} fill="none" strokeLinecap="round" />
          </g>)}
          <path d="M-2 790 Q-16 834 4 838" stroke="#8A573C" strokeWidth={6} fill="none" strokeLinecap="round" />
          <path d="M-26 876 Q0 864 28 877" stroke="#6A2E22" strokeWidth={8} fill="none" strokeLinecap="round" />
          {/* blanket pulled up round the neck, hands holding it shut */}
          <path d="M-330 1260 Q-318 1000 -146 926 Q-110 896 -84 912 Q-30 1010 0 1016 Q30 1010 84 912 Q110 896 146 926 Q318 1000 330 1260Z" fill="url(#plaidF)" />
          <path d="M84 912 Q110 896 146 926 Q318 1000 330 1260 H120 Q190 1080 84 912Z" fill="#0A1020" opacity={0.35} />
          <path d="M-146 926 Q-110 896 -84 912 Q-30 1010 -8 1030 L-34 1260 M146 926 Q110 896 84 912 Q30 1010 8 1030 L-4 1260" stroke="#1D2A44" strokeWidth={7} fill="none" />
          <path d="M-330 1260 Q-318 1000 -146 926" stroke="#E9B255" strokeWidth={7} fill="none" opacity={0.75} />
          <path d="M-58 1052 Q-66 1010 -22 1004 Q14 996 50 1016 Q66 1050 44 1080 Q-8 1108 -46 1086Z" fill="#C88A63" />
          <path d="M-40 1026 Q0 1016 46 1032 M-46 1046 Q0 1036 52 1050 M-44 1066 Q0 1058 48 1068" stroke="#8A573C" strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
        {/* The glass: frost and breath. */}
        <circle cx={120} cy={1230} r={330} fill="url(#frost)" /><circle cx={960} cy={1230} r={300} fill="url(#frost)" /><circle cx={960} cy={490} r={250} fill="url(#frost)" /><circle cx={120} cy={490} r={190} fill="url(#frost)" />
        {[[120, 1230, -1, 1], [960, 1230, -1, -1], [960, 490, 1, -1]].map(([x, y, sy, sx], k) => <g key={k} stroke="#E4EEFF" strokeWidth={3} opacity={0.55} strokeLinecap="round">
          {Array.from({ length: 7 }, (_, i) => { const a = (0.1 + i * 0.22), L = 110 + 90 * random(`fr${k}${i}`), c = Math.cos(a), s = Math.sin(a);
            return <g key={i}>{[[0, 1, 0], [0.45, 0.75, 0.5], [0.45, 0.75, -0.5]].map(([p, q, t], j) => <path key={j} d={`M${x + sx * c * L * p} ${y + sy * s * L * p} L${x + sx * Math.cos(a + t * 0.5) * L * q} ${y + sy * Math.sin(a + t * 0.5) * L * q}`} />)}</g>; })}
        </g>)}
        <circle cx={545} cy={895} r={70 + 90 * breath} fill="url(#puff)" opacity={0.75 * (1 - breath)} />
        <path d="M520 490 L300 1230 H410 L630 490Z M700 490 L480 1230 H510 L730 490Z" fill="#fff" opacity={0.05} />
      </g>
      <path d="M56 1262 Q300 1216 540 1246 T1024 1256 L1024 1300 H56Z" fill="#B9C7E4" /><path d="M56 1280 Q400 1262 1024 1284 V1312 H56Z" fill="#6E7FA6" />
      {Array.from({ length: 26 }, (_, i) => { const y = (random(`sy${i}`) * 1960 + f * (4 + 4 * random(`sv${i}`))) % 1960 - 20; return <circle key={i} cx={random(`sx${i}`) * 1080 + 18 * Math.sin(f / 16 + i)} cy={y} r={3 + 4 * random(`sr${i}`)} fill="#E8EFFF" opacity={0.55} />; })}
    </Canvas>
  );
};

/* ---------- New York, two lines ---------- */

const SKY: [number, number, number][] = [[0, 70, 90], [70, 60, 150], [130, 70, 110], [200, 50, 190], [250, 80, 130], [330, 56, 220], [386, 70, 140], [456, 64, 170], [560, 66, 120], [626, 60, 210], [686, 80, 150], [766, 56, 180], [822, 84, 120], [906, 60, 200], [966, 60, 130], [1026, 60, 165]];
const Skyline: FC = () => (
  <g fill="#18233C">
    {SKY.map(([x, w, h0]) => [x, w, h0 * 1.55]).map(([x, w, h], i) => <g key={x}><rect x={x} y={1290 - h} width={w} height={h + 640} />{Array.from({ length: 5 }, (_, k) => <rect key={k} x={x + 10 + random(`cx${i}${k}`) * (w - 28)} y={1300 - h + random(`cy${i}${k}`) * Math.max(0, h - 205)} width={7} height={11} fill="#E0A94A" opacity={0.55} />)}</g>)}
    {/* Empire State, Chrysler */}
    <path d="M490 1930 V1010 H504 V950 H516 V905 H528 L534 800 L540 905 H552 V950 H564 V1010 H578 V1930Z" />
    <path d="M222 1930 V1070 H234 Q238 1005 256 975 L261 895 L266 975 Q284 1005 288 1070 H300 V1930Z" />
    <rect y={1290} width={1080} height={640} fill="#0C1220" />
  </g>
);

/** The chart's window on time and value: close on the month that hurts, then wide enough to see both turns. */
const frameOf = (f: number) => {
  const w = ramp(f, T.turned - 14, 24, SOFT);
  const d0 = mix(-3, -34, w), d1 = mix(38, 62, w), x0 = 120, x1 = mix(880, 1000, w);
  const X = (d: number) => x0 + ((d - d0) / (d1 - d0)) * (x1 - x0);
  const kl = mix(8.2, 3.7, w), kt = mix(62, 25, w), bl = mix(800, 790, w), bt = mix(800, 950, w);
  return { w, X, d0, d1, L: (d: number) => bl - gain(d) * kl, C: (d: number) => bt + (temp(0) - temp(d)) * kt };
};
const curve = (X: (d: number) => number, Y: (d: number) => number, a: number, b: number) => {
  if (b <= a) return '';
  const n = Math.max(2, Math.ceil((b - a) * 1.5));
  return Array.from({ length: n + 1 }, (_, i) => { const d = a + ((b - a) * i) / n; return `${i ? 'L' : 'M'}${X(d).toFixed(1)} ${Y(d).toFixed(1)}`; }).join(' ');
};
const Mono: FC<{ x: number; y: number; size?: number; fill?: string; o?: number; anchor?: 'start' | 'middle' | 'end'; w?: number; children: ReactNode }> = ({ x, y, size = 42, fill = BONE, o = 1, anchor = 'start', w = 700, children }) => (
  <text x={x} y={y} fontFamily={FONT.mono} fontWeight={w} fontSize={size} fill={fill} opacity={o} textAnchor={anchor} letterSpacing="-0.02em">{children}</text>
);

const Lines: FC = () => {
  const f = useCurrentFrame(), { w, X, d0, L, C } = frameOf(f);
  const cold = 34 * interpolate(f, [T.coldest - 10, T.jan + 2], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) + 28 * ramp(f, T.first + 2, 20, SOFT);
  const day = 34 * interpolate(f, [T.then - 2, T.daylight + 4], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) + 28 * ramp(f, T.turned, 22, SOFT);
  const from = Math.min(0, d0 * (w > 0 ? 1 : 0)), landed = ramp(f, T.jan, 10), wide = ramp(f, T.turned + 4, 10), last = ramp(f, T.first + 12, 10);
  const near = 1 - ramp(f, T.turned - 14, 7);
  const ox = X(0), jx = X(34), sx = X(day), sy = L(day), ring = (at: number) => { const p = ramp(f, at, 22); return p > 0 && p < 1 ? { r: 16 + 60 * p, opacity: 1 - p } : { r: 0, opacity: 0 }; };
  return (
    <Canvas style={{ background: '#090D18' }}>
      <defs>
        <linearGradient id="nySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070A13" /><stop offset="0.7" stopColor="#101A30" /></linearGradient>
        <linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={GOLD} stopOpacity="0.5" /><stop offset="1" stopColor={GOLD} stopOpacity="0.02" /></linearGradient>
        <linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={COLD} stopOpacity="0.02" /><stop offset="1" stopColor={COLD} stopOpacity="0.38" /></linearGradient>
        <radialGradient id="sunG"><stop offset="0" stopColor="#FFE09A" stopOpacity="0.8" /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#nySky)" />
      <Skyline />
      {/* the two days */}
      <path d={`M${ox} ${mix(420, 640, w)} V1190 M${jx} ${mix(420, 640, w)} V1190`} stroke="#5A6A8C" strokeWidth={3} strokeDasharray="4 12" opacity={0.8} />
      <Mono x={ox + mix(-14, 0, w)} y={1232} anchor={w > 0.5 ? 'middle' : 'start'} fill="#C3CDE2" w={500}>DEC 21</Mono>
      <Mono x={jx} y={1232} anchor="middle" fill="#C3CDE2" w={500} o={ramp(f, T.jan - 14, 8)}>JAN 24</Mono>
      {near > 0 ? <g opacity={near}>
        {day > 0 ? <path d={`${curve(X, L, 0, day)} L${X(day)} ${L(0)} L${ox} ${L(0)}Z`} fill="url(#up)" /> : null}
        {cold > 0 ? <path d={`${curve(X, C, 0, cold)} L${X(cold)} ${C(0)} L${ox} ${C(0)}Z`} fill="url(#down)" /> : null}
      </g> : null}
      {/* icicles grow along the falling line */}
      {Array.from({ length: 11 }, (_, i) => { const d = 3 + i * 3, g = ramp(f, T.coldest + d * 2.1, 14) * near, h = (26 + 46 * random(`ic${i}`)) * g; return g > 0 && d < cold ? <path key={i} d={`M${X(d) - 8} ${C(d)} L${X(d) + 8} ${C(d)} L${X(d) + 1} ${C(d) + h}Z`} fill={COLD} opacity={0.75} /> : null; })}
      <path d={curve(X, C, from, cold)} stroke={COLD} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={curve(X, L, from, day)} stroke={GOLD} strokeWidth={13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {day > 0 && near > 0 ? <circle cx={sx} cy={sy} r={110} fill="url(#sunG)" opacity={near} /> : null}
      {day > 0 && near > 0 ? <circle cx={sx} cy={sy} r={24} fill="#FFE3A0" opacity={near} /> : null}
      {/* the start they share */}
      <circle cx={ox} cy={L(0)} r={15 + 9 * wide} fill={GOLD} /><circle cx={ox} cy={L(0)} r={ring(T.turned).r} opacity={ring(T.turned).opacity} stroke={GOLD} strokeWidth={8} fill="none" />
      <g opacity={landed}><circle cx={jx} cy={C(34)} r={24} fill={COLD} /><circle cx={jx} cy={C(34)} r={10} fill="#0B1424" /></g>
      {[T.jan, T.first + 10].map((t) => <circle key={t} cx={jx} cy={C(34)} r={ring(t).r} opacity={ring(t).opacity} stroke={COLD} strokeWidth={8} fill="none" />)}
      {/* close-up labels */}
      <g opacity={near}>
        <g opacity={landed}><Mono x={jx - 130} y={C(34) + 78} anchor="end" size={56} fill={COLD}>COLDEST DAY</Mono><Mono x={jx - 130} y={C(34) + 128} anchor="end" size={40} fill="#C3CDE2" w={500}>on average</Mono></g>
      </g>
      {/* wide labels */}
      <Mono x={ox + 34} y={L(0) + 66} size={48} fill={GOLD} o={wide}>LIGHT TURNS</Mono>
      <Mono x={jx - 34} y={C(34) + 72} size={48} fill={COLD} o={last} anchor="middle">COLD TURNS</Mono>
    </Canvas>
  );
};

/* ---------- the room ---------- */

const Room: FC = () => {
  const f = useCurrentFrame(), z = mix(1, 1.05, interpolate(f, [T.so, start.send + 10], [0, 1], clamp));
  const gap = 5 + 9 * ramp(f, T.changing - 4, 14) + 335 * interpolate(f, [T.turn - 2, T.turn + 26], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.15, 1) });
  const HER = 330, open = Math.min(1, gap / 335), L = 160, R = 920, TOP = 660, BOT = 1290, M = 540, breathe = 3 * Math.sin(f / 15);
  const lean = 7 * ramp(f, T.turn + 8, 24, SOFT);
  const Drape: FC<{ side: -1 | 1 }> = ({ side }) => {
    const inner = M + side * gap, outer = side < 0 ? L - 70 : R + 70, n = 7;
    return <g>
      {Array.from({ length: n }, (_, i) => { const a = mix(outer, inner, i / n), b = mix(outer, inner, (i + 1) / n), sway = 5 * Math.sin(f / 13 + i) * (i / n);
        return <g key={i}><path d={`M${a} ${TOP - 30} L${b - side * 2} ${TOP - 30} L${b + sway - side * 2} ${BOT + 60} L${a + sway} ${BOT + 60}Z`} fill={i % 2 ? '#1A2541' : '#243254'} /><path d={`M${mix(a, b, 0.7)} ${TOP - 30} L${mix(a, b, 0.7) + sway} ${BOT + 60}`} stroke="#0D1427" strokeWidth={Math.abs(b - a) * 0.22} opacity={0.6} /></g>; })}
      <path d={`M${inner} ${TOP - 30} L${inner + 5 * Math.sin(f / 13 + n)} ${BOT + 60}`} stroke={GOLD} strokeWidth={6 + 4 * open} />
    </g>;
  };
  return (
    <Canvas style={{ background: '#0A0F1C', scale: z, transformOrigin: '50% 48%' }}>
      <defs>
        {plaid('plaidB')}
        <linearGradient id="view" x1="0" y1={TOP} x2="0" y2="1130" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#101B38" /><stop offset="0.6" stopColor="#33405F" /><stop offset="0.85" stopColor="#A36F4E" /><stop offset="1" stopColor="#FFD477" /></linearGradient>
        <radialGradient id="beam" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#F5BE58" stopOpacity="0.4" /><stop offset="1" stopColor="#F5BE58" stopOpacity="0" /></radialGradient>
        <radialGradient id="puffB"><stop offset="0" stopColor="#DCE8FF" stopOpacity="0.5" /><stop offset="1" stopColor="#DCE8FF" stopOpacity="0" /></radialGradient>
        <clipPath id="paneB"><rect x={L} y={TOP} width={R - L} height={BOT - TOP} /></clipPath>
      </defs>
      <rect width={1080} height={1920} fill="#0F1628" />
      {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 128 + 40} width={3} height={1360} fill="#151E34" />)}
      <rect y={1360} width={1080} height={560} fill="#0A0E1A" /><rect y={1346} width={1080} height={18} fill="#1B2640" />
      <rect x={L - 20} y={TOP - 20} width={R - L + 40} height={BOT - TOP + 40} fill="#3B4A6B" />
      <g clipPath="url(#paneB)">
        <rect x={L} y={TOP} width={R - L} height={BOT - TOP} fill="url(#view)" />
        <rect x={L} y={1130} width={R - L} height={200} fill="#4A5270" /><rect x={L} y={1130} width={R - L} height={60} fill="#D59A4E" opacity={0.4} />
        {/* the house across the street, still dark */}
        <g transform={`translate(735 ${1150 - GROUND * 1})`}><House x={0} s={0.95} lit={0} f={f} rim={1} flip /></g>
        <path d={`M${L} 1130 H${R}`} stroke="#FFE09A" strokeWidth={5} opacity={0.9} />
        <path d={`M${M} ${TOP} V${BOT} M${L} 900 H${R}`} stroke="#3B4A6B" strokeWidth={16} />
      </g>
      {/* closed, the slit is all light: the glare hides the view until there is room to see it */}
      <rect x={M - gap - 2} y={TOP - 30} width={gap * 2 + 4} height={BOT - TOP + 90} fill="#FFD98A" opacity={interpolate(gap, [14, 70], [0.95, 0], clamp)} />
      <Drape side={-1} /><Drape side={1} />
      <path d={`M60 ${TOP - 34} H1020`} stroke="#8593B2" strokeWidth={14} strokeLinecap="round" /><circle cx={56} cy={TOP - 34} r={17} fill="#8593B2" /><circle cx={1024} cy={TOP - 34} r={17} fill="#8593B2" />
      <ellipse cx={M} cy={1000} rx={130 + 420 * open} ry={420} fill="url(#beam)" opacity={0.35 + 0.15 * open} />
      <path d={`M${M - gap * 0.9} 1364 H${M + gap * 0.9} L${M + gap * 1.9 + 30} 1920 H${M - gap * 1.9 - 30}Z`} fill="#E3A548" opacity={0.2 + 0.05 * open} />
      {/* a blade of light reaches her before she looks up */}
      <path d={`M${M - 6} 1364 L${M + 6} 1364 L${M - 130} 1920 L${M - 250} 1920Z`} fill={GOLD} opacity={0.5 * ramp(f, T.changing - 10, 22) * (1 - 0.6 * open)} />
      {/* her, from behind */}
      <g transform={`translate(${HER} ${230 + breathe - lean}) scale(0.9)`}>
        <circle cx={8} cy={868} r={44} fill="#17100F" /><path d="M-86 988 Q-92 890 0 886 Q92 890 86 988 Q82 1060 48 1088 H-48 Q-82 1060 -86 988Z" fill="#201614" />
        <path d="M-70 940 Q-40 904 6 910 M-76 984 Q-30 930 30 926 M70 950 Q40 910 10 908" stroke="#3E2B25" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M-36 1070 H36 V1110 H-36Z" fill="#7A4B35" />
        <path d="M-272 1920 Q-262 1230 -140 1126 Q-90 1064 0 1080 Q90 1064 140 1126 Q262 1230 272 1920Z" fill="url(#plaidB)" />
        <path d="M-272 1920 Q-262 1230 -140 1126 Q-90 1064 0 1080 Q90 1064 140 1126 Q262 1230 272 1920Z" fill="#070B16" opacity={mix(0.62, 0.45, open)} />
        <path d="M-120 1160 Q-150 1400 -140 1920 M10 1120 Q-20 1400 0 1920 M126 1170 Q150 1400 150 1920" stroke="#0A101F" strokeWidth={9} fill="none" opacity={0.7} />
        <path d="M-268 1700 Q-256 1230 -140 1126 Q-90 1064 0 1080 Q90 1064 140 1126 Q256 1230 268 1700" stroke={GOLD} strokeWidth={8} fill="none" opacity={0.12 + 0.88 * open} />
        <path d="M-86 988 Q-92 890 -34 884 M86 988 Q92 890 48 886" stroke={GOLD} strokeWidth={6} fill="none" opacity={open} />
      </g>
      {[0, 1].map((k) => { const p = ((f + k * 30) % 60) / 60; return <circle key={k} cx={HER + 96 + 90 * p} cy={1090 - 50 * p} r={14 + 44 * p} fill="url(#puffB)" opacity={(1 - p) * Math.min(1, p * 5) * 0.8} />; })}
    </Canvas>
  );
};

/* ---------- across the street ---------- */

const HOME = { x: 800, s: 1.75 }, THEIRS = { x: 270, s: 1.75 };
const Across: FC = () => {
  const f = useCurrentFrame(), lit = ramp(f, T.someone + 2, 10), run = ramp(f, T.to - 2, T.someone + 4 - T.to, SOFT);
  const a = { x: HOME.x - 14 * HOME.s, y: GROUND - 58 * HOME.s }, b = { x: THEIRS.x + 14 * THEIRS.s, y: GROUND - 58 * THEIRS.s };
  return (
    <Canvas style={{ background: NIGHT, scale: mix(1.05, 1, ramp(f, start.send - 6, 90)), transformOrigin: '50% 62%' }}>
      <Defs />
      <rect width={1080} height={GROUND} fill="url(#dawn)" /><rect width={1080} height={GROUND} fill="#05070F" opacity={0.28} />
      <Stars o={0.8} />
      <Land glow={0.75} />
      <path d={`M0 ${GROUND} H1080`} stroke={GOLD} strokeWidth={8} />
      <House {...THEIRS} lit={lit} f={f + 40} rim={1} />
      <House {...HOME} lit={1} f={f} rim={1} flip />
      <path d={`M${a.x} ${a.y} C${a.x - 90} ${a.y - 240} ${b.x + 90} ${b.y - 240} ${b.x} ${b.y}`} stroke={GOLD} strokeWidth={9} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - run} opacity={run > 0 ? 1 - 0.7 * ramp(f, T.winter, 20) : 0} />
      <circle cx={b.x} cy={b.y} r={20 + 170 * ramp(f, T.someone + 2, 24)} stroke="#FFD777" strokeWidth={7} fill="none" opacity={lit * (1 - ramp(f, T.someone + 2, 24))} />
    </Canvas>
  );
};

/** [first frame, frames of cross-dissolve in, last frame, shot]: each stays until the next has fully covered it. */
const SHOTS: [number, number, number, FC][] = [
  [0, 0, T.you + 8, Street],
  [T.you - 2, 9, start.lines + 6, Close],
  [start.lines - 6, 11, T.so + 12, Lines],
  [T.so - 2, 13, start.send + 8, Room],
  [start.send - 6, 13, timing.durationInFrames, Across],
];
export const Setting: FC = () => {
  const f = useCurrentFrame();
  return <>{SHOTS.map(([a, fade, z, Shot], i) => (f >= a && f <= z ? <AbsoluteFill key={i} style={{ opacity: fade ? interpolate(f, [a, a + fade], [0, 1], clamp) : 1, overflow: 'hidden' }}><Shot /></AbsoluteFill> : null))}</>;
};

/* ---------- type ---------- */

const SHADOW = { filter: 'drop-shadow(0 5px 16px rgba(4,6,12,.7))' } as const;

const Hook = () => {
  const { frame } = useScene();
  return (
    <>
      {/* Printed on the sheet: it leaves with the night. */}
      <AbsoluteFill style={{ translate: `0 ${-(lift(frame) - 7) * 1.25}px`, opacity: frame > T.behind + 12 ? 0 : 1 }}>
        <Stage align="top"><Headline size={174} lines={[['The longest', -30]]} /><Headline size={398} lines={[['night', -30]]} style={{ marginTop: -10 }} /></Stage>
      </AbsoluteFill>
      <Stage align="top" style={{ top: 430 }}><Headline size={196} lines={[['is already', T.behind + 3]]} style={SHADOW} /><Headline size={176} lines={[['*behind you.*', T.behind + 7]]} style={SHADOW} /></Stage>
    </>
  );
};

const MONTH = (i: number) => (i < 11 ? `Dec ${21 + i}` : `Jan ${i - 10}`);
const Bars = () => {
  const { frame, at } = useScene(), p = useProgress();
  const s = at('light'), i = Math.round(interpolate(frame, [s, at('since') + 8], [0, NIGHTS - 1], clamp)), out = 1 - p(at('You') - 9, 8);
  return (
    <Stage align="top" style={{ opacity: out * p(at('December') + 2, 3) }}>
      <div style={{ fontFamily: FONT.display, fontSize: 330, lineHeight: 1.12, textTransform: 'uppercase', whiteSpace: 'nowrap', transformOrigin: '0 50%', scale: 1.12 - 0.12 * p(at('December') + 2, 10) }}>{MONTH(i)}</div>
      <div style={{ position: 'relative', marginTop: 24 }}>
        <Label size={46} color={BONE} style={{ opacity: i === 0 ? 1 : 0 }}>Longest night of winter,<br />Northern Hemisphere</Label>
        <div style={{ position: 'absolute', top: 0, left: 0, opacity: gain(i) < 1 ? 0 : 1, whiteSpace: 'nowrap' }}>
          <Label size={84} color={GOLD} style={{ fontWeight: 700, lineHeight: 1.1, letterSpacing: '-0.04em' }}>+{Math.round(gain(i))} min of light</Label>
          <Label size={44} color="#C3CDE2">in New York, since Dec 21</Label>
        </div>
      </div>
    </Stage>
  );
};
const BarsAndFeel = () => {
  const { at } = useScene();
  return <><Bars /><Stage align="top"><Headline size={190} lines={[['Still *cold.*', at('feel') - 6]]} style={SHADOW} /></Stage></>;
};

const LinesType = () => {
  const { at, frame, duration } = useScene(), p = useProgress(), swap = at('hour') - 2;
  return (
    <AbsoluteFill style={{ opacity: interpolate(frame, [duration - 5, duration], [1, 0], clamp) }}>
      <Stage align="top" style={{ opacity: 1 - p(swap - 6, 6) }}><Headline size={200} lines={[['New York', at('New')]]} /></Stage>
      <Stage align="top" style={{ opacity: p(swap, 4) }}>
        <Label size={170} color={GOLD} style={{ fontWeight: 700, lineHeight: 1, letterSpacing: '-0.07em', transformOrigin: '0 50%', scale: 1.15 - 0.15 * p(swap, 12) }}>+35 min</Label>
        <Label size={48} color={BONE} style={{ marginTop: 12 }}>more light than Dec 21</Label>
      </Stage>
    </AbsoluteFill>
  );
};

const Payoff = () => {
  const { at, frame } = useScene();
  const a = interpolate(frame, [at('still') - 18, at('still') - 9], [1, 0], clamp);
  return (
    <>
      <Stage align="top" style={{ opacity: a }}><Headline size={133} lines={[['A month *apart.*', at('turned')]]} /></Stage>
      <Stage align="top" style={{ opacity: interpolate(frame, [at('Sometimes') - 14, at('Sometimes') - 4], [1, 0], clamp) }}><Headline size={190} lines={[['Still *cold.*', at('still') - 2]]} style={SHADOW} /></Stage>
      <Stage align="top">
        <Headline size={104} lines={[['Sometimes the turn', at('turn') - 2]]} style={SHADOW} />
        <Headline size={178} lines={[['comes *first.*', at('before') - 2]]} style={{ marginTop: -8, ...SHADOW }} />
      </Stage>
    </>
  );
};

const Send = () => {
  const { at } = useScene();
  return <Stage align="top" style={{ top: 270 }}><Headline size={220} lines={[['One more', at('someone') - 2], ['*light.*', at('someone') + 6]]} style={SHADOW} /></Stage>;
};

export const scenes = { hook: Hook, bars: BarsAndFeel, lines: LinesType, payoff: Payoff, send: Send };
