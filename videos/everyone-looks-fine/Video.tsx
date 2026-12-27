import type { FC } from 'react';
import { Easing, interpolate, interpolateColors, random, useCurrentFrame } from 'remotion';
import { BONE, Canvas, FONT, GOLD, Headline, INK, Label, Reveal, Stage, Thread, useProgress, useScene } from '../../src/house';
import timing from './timing.json';

/*
 * One dark building, ten windows, a smiling paper mask in every one. The whole video is a single camera move over that
 * building, so the drawing lives in Setting and the scenes only add type.
 *  hook    ten smiles; one window turns gold and its smile slides off: it is you
 *  week    close on you; the days are struck out; you put the mask back on
 *  proof   wide; eight of the ten masks lift at the edge as the count climbs
 *  door    you and next door, both masks half down, catching each other's eye
 *  payoff  your bare face against their mask; then the thread runs window to window and the masks drop
 *  send    a paper plane flies from your window to the one still saying "I'm fine"
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** Setting has no scene context: absolute frame of the nth time a word is spoken in a scene. */
const on = (scene: string, word: string, nth = 1) => {
  const hit = timing.scenes.find((s) => s.id === scene)?.words.filter((w) => clean(w.text) === clean(word))[nth - 1];
  if (!hit) throw new Error(`"${word}" #${nth} is not in scene ${scene}`);
  return hit.start;
};
type Keys = [number, number][];
/** Value through keyframes, eased in and out of each one. */
const kf = (f: number, keys: Keys) => (keys.length === 1 ? keys[0][1] : interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), { ...clamp, easing: Easing.inOut(Easing.cubic) }));

const T = {
  dim: 58, so: on('hook', 'So'), you: on('hook', 'you', 2), took: on('week', 'took'),
  eight: on('proof', '8'), happier: on('proof', 'happier'), holidays: on('proof', 'holidays'), proofStart: timing.scenes[2].start, proofEnd: 384,
  calm: on('door', 'calm'), might: on('door', 'might'), mask: on('door', 'mask'),
  real: on('payoff', 'real'), brave: on('payoff', 'brave'), not: on('payoff', 'not'),
  take: on('payoff', 'Take'), step: on('payoff', 'step'), rest: on('payoff', 'rest'),
  send: on('send', 'Send'), to: on('send', 'to'), always: on('send', 'always'), fine: on('send', 'fine'),
};

const WW = 168, WH = 196, COLS = [201.5, 412.5, 623.5, 834.5], ROWS = [680, 905, 1130];
const YOU = 1, NEXT = 2, FRIEND = 9;
const WINDOWS = [...COLS.map((x) => ({ x, y: ROWS[0] })), ...COLS.map((x) => ({ x, y: ROWS[1] })), { x: COLS[0], y: ROWS[2] }, { x: COLS[3], y: ROWS[2] }];
/** Two of the ten did not report the pressure; behind their masks the smile is real. */
const REALLY_FINE = [3, 6];
const PRESSED = WINDOWS.map((_, i) => i).filter((i) => !REALLY_FINE.includes(i));
const liftAt = (i: number) => T.eight + PRESSED.indexOf(i) * 8;

type Look = { skin: string; shade: string; hair: string; top: string; style: 'short' | 'bun' | 'long' | 'bald' | 'curly' | 'bob' };
const LOOKS: Look[] = [
  { skin: '#8A5A3C', shade: '#5E3A25', hair: '#1B1412', top: '#4F6B5B', style: 'curly' },
  { skin: '#D9A27C', shade: '#A06A4A', hair: '#3A2418', top: '#A8452F', style: 'short' },
  { skin: '#E8BE9C', shade: '#B27F60', hair: '#7A3E1E', top: '#33507A', style: 'long' },
  { skin: '#6E4630', shade: '#4A2C1D', hair: '#15100F', top: '#B08A3A', style: 'bun' },
  { skin: '#E3B18D', shade: '#AC7756', hair: '#B9B3AA', top: '#5A4A6E', style: 'bob' },
  { skin: '#A8714B', shade: '#774A2E', hair: '#17110F', top: '#2F6470', style: 'short' },
  { skin: '#F0C9A8', shade: '#BC8A6A', hair: '#C79A4B', top: '#7A3B4C', style: 'bun' },
  { skin: '#7B4F35', shade: '#53321F', hair: '#77716B', top: '#48566E', style: 'bald' },
  { skin: '#D6A079', shade: '#9F6C4A', hair: '#221815', top: '#8A6A2F', style: 'long' },
  { skin: '#C48D66', shade: '#8D5D3E', hair: '#2A1B15', top: '#46705A', style: 'curly' },
];

const HairBack: FC<{ l: Look }> = ({ l }) => (
  l.style === 'long' ? <path d="M-50 -14 Q-54 -72 0 -72 Q54 -72 50 -14 Q50 40 58 74 H-58 Q-50 40 -50 -14Z" fill={l.hair} />
    : l.style === 'bob' ? <path d="M-52 -10 Q-56 -72 0 -72 Q56 -72 52 -10 Q54 22 46 36 H-46 Q-54 22 -52 -10Z" fill={l.hair} />
      : l.style === 'curly' ? <g fill={l.hair}>{[-46, -34, -14, 10, 32, 46].map((x, i) => <circle key={x} cx={x} cy={[-26, -48, -61, -61, -49, -26][i]} r={20} />)}</g>
        : l.style === 'bun' ? <g fill={l.hair}><circle cx={6} cy={-74} r={19} /><ellipse cx={0} cy={-24} rx={47} ry={44} /></g>
          : null
);
const HairFront: FC<{ l: Look }> = ({ l }) => (
  l.style === 'bald' ? <path d="M-43 -6 Q-47 -22 -41 -32 L-37 -8Z M43 -6 Q47 -22 41 -32 L37 -8Z" fill={l.hair} />
    : l.style === 'short' ? <path d="M-44 -10 Q-52 -68 0 -70 Q52 -68 44 -10 Q42 -34 28 -42 Q-6 -30 -34 -42 Q-43 -30 -44 -10Z" fill={l.hair} />
      : <path d="M-43 -8 Q-48 -64 0 -65 Q48 -64 43 -8 Q38 -38 8 -48 Q-28 -40 -43 -8Z" fill={l.hair} />
);

type Mood = { open: number; mouth: number; look: number };
const Face: FC<{ l: Look; mood: Mood }> = ({ l, mood: { open, mouth, look } }) => (
  <g>
    {[-18, 18].map((x) => (
      <g key={x}>
        <path d={`M${x - 10} 2 Q${x} 10 ${x + 10} 2`} stroke={l.shade} strokeWidth={2.4} fill="none" opacity={0.75} strokeLinecap="round" />
        {open > 0.08 ? (
          <>
            <clipPath id={`eye${l.top}${x}`.replace('#', '')}><rect x={x - 12} y={-12 + 12 * (1 - open)} width={24} height={16} /></clipPath>
            <g clipPath={`url(#${`eye${l.top}${x}`.replace('#', '')})`}>
              <ellipse cx={x} cy={-6} rx={9.5} ry={6.5} fill="#F6EFE4" /><circle cx={x + look * 4.5} cy={-5} r={4.4} fill="#231811" /><circle cx={x + look * 4.5 + 1.4} cy={-6.6} r={1.2} fill="#fff" />
            </g>
            <path d={`M${x - 11} ${-5.5 + (1 - open) * 5} Q${x} ${-15 + (1 - open) * 17} ${x + 11} ${-5.5 + (1 - open) * 5}`} stroke={l.shade} strokeWidth={3.4} fill="none" strokeLinecap="round" />
          </>
        ) : <path d={`M${x - 10} -5 Q${x} 2 ${x + 10} -5`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />}
        <path d={`M${x - Math.sign(x) * 8} ${-22 - 3 * (1 - mouth)} L${x + Math.sign(x) * 11} -19`} stroke={l.hair} strokeWidth={4.4} strokeLinecap="round" />
      </g>
    ))}
    <path d="M0 -4 Q-6 10 2 12" stroke={l.shade} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <path d={`M-13 26 Q0 ${26 + mouth * 13} 13 26`} stroke="#5B261C" strokeWidth={3.6} fill="none" strokeLinecap="round" />
  </g>
);

/** The paper smile. (0, 0) is the middle of the face. */
const Mask: FC<{ grin: number; gleam: number; id: string }> = ({ grin, gleam, id }) => (
  <g>
    <path d="M-49 -16 Q-46 -61 0 -62 Q46 -61 49 -16 Q49 34 0 52 Q-49 34 -49 -16Z" transform="translate(4 6)" fill="#000" opacity={0.28} />
    <path d="M-49 -16 Q-46 -61 0 -62 Q46 -61 49 -16 Q49 34 0 52 Q-49 34 -49 -16Z" fill="#FBF3DF" />
    <path d="M12 -61 Q46 -58 49 -16 Q49 34 0 52 Q30 24 30 -14 Q29 -44 12 -61Z" fill="#DCCBA4" opacity={0.75} />
    {[-30, 30].map((x) => <circle key={x} cx={x} cy={11} r={9} fill="#E4573D" opacity={0.3} />)}
    {[-18, 18].map((x) => <ellipse key={x} cx={x} cy={-13} rx={6.4} ry={10} fill={INK} />)}
    <path d={`M${-25 - 5 * grin} ${12 - 5 * grin} Q0 ${41 + 13 * grin} ${25 + 5 * grin} ${12 - 5 * grin}`} stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
    {gleam > 0 && gleam < 1 ? (
      <><clipPath id={id}><path d="M-49 -16 Q-46 -61 0 -62 Q46 -61 49 -16 Q49 34 0 52 Q-49 34 -49 -16Z" /></clipPath>
        <rect x={-90 + 160 * gleam} y={-80} width={22} height={160} transform="rotate(18)" fill="#fff" opacity={0.9} clipPath={`url(#${id})`} /></>
    ) : null}
  </g>
);

/** How each window lives through the video. `drop` is how far the mask has slid (0 on, 46 half down, 215 gone). */
const state = (i: number, f: number) => {
  const order = [6, 0, 6, 16, 28, 34, 28, 22, 20, 0][i];
  const freed = T.not + 4 + order;
  let warm: Keys = [[freed, 0], [freed + 10, 1]], drop: Keys = [[freed + 2, 0], [freed + 18, 215]], bow: Keys = [[0, 0]], hand: Keys = [[0, 0]];
  if (i === YOU) {
    warm = [[T.so - 2, 0], [T.so + 6, 1], [T.took + 20, 1], [T.took + 28, 0], [T.real - 12, 0], [T.real, 1]];
    drop = [[T.you - 2, 0], [T.you + 5, 40], [T.you + 9, 46], [T.you + 18, 215], [T.took + 11, 215], [T.took + 23, 0], [T.might - 2, 0], [T.might + 12, 65], [T.real - 10, 65], [T.real + 4, 215]];
    bow = [[T.took - 2, 0], [T.took + 7, 1], [T.took + 12, 1], [T.took + 20, 0]];
    hand = [[T.took + 10, 0], [T.took + 11, 1], [T.took + 25, 1], [T.took + 32, 0]];
  } else if (i === NEXT) {
    drop = [[T.mask - 4, 0], [T.mask + 8, 65], [T.brave - 14, 65], [T.brave, 0], [freed + 2, 0], [freed + 18, 215]];
    hand = [[T.brave - 17, 0], [T.brave - 13, 1], [T.brave + 3, 1], [T.brave + 10, 0]];
  } else if (i === FRIEND) {
    warm = [[T.fine + 2, 0], [T.fine + 12, 1]];
    drop = [[T.fine + 6, 0], [T.fine + 24, 215]];
  }
  const pressed = PRESSED.includes(i), up = liftAt(i);
  // The hush before "So do you": every other light sinks.
  const others = i === YOU ? 0 : kf(f, [[T.dim, 0], [T.so, 0.6], [T.took + 24, 0.6], [T.took + 36, 0]]);
  const unasked = REALLY_FINE.includes(i) ? kf(f, [[T.eight, 0], [T.eight + 40, 0.5], [T.proofEnd, 0.5], [T.proofEnd + 14, 0]]) : 0;
  return {
    warm: kf(f, warm), drop: kf(f, drop), bow: kf(f, bow), hand: kf(f, hand), dark: Math.max(others, unasked),
    lift: pressed ? kf(f, [[up, 0], [up + 7, 1], [T.proofEnd - 4, 1], [T.proofEnd + 10, 0]]) : 0,
    grin: pressed ? kf(f, [[T.happier - 3, 0], [T.happier + 7, 1], [T.proofEnd, 1], [T.proofEnd + 12, 0]]) : 0,
    freed: i === FRIEND ? T.fine + 6 : i === YOU ? T.real : freed,
  };
};

/** The note that flies out of your window: local position on its arc, 0 to 1. */
const FLY: [number, number] = [T.to, T.fine];
const plane = (p: number) => {
  const a = { x: 412, y: 640 }, b = { x: 430, y: 120 }, c = { x: 880, y: 190 }, d = { x: 834, y: 1096 }, q = 1 - p;
  return { x: q * q * q * a.x + 3 * q * q * p * b.x + 3 * q * p * p * c.x + p * p * p * d.x, y: q * q * q * a.y + 3 * q * q * p * b.y + 3 * q * p * p * c.y + p * p * p * d.y };
};
const flight = (f: number) => interpolate(f, FLY, [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });

const Room: FC<{ i: number; f: number }> = ({ i, f }) => {
  const { x, y } = WINDOWS[i], s = state(i, f), l = LOOKS[i];
  // First half second: a nod runs across the building, so nothing is ever still.
  const nod = 7 * Math.sin(Math.max(0, f + 3 - i * 0.8) / 3) * Math.exp(-Math.max(0, f - i * 0.8) / 11);
  const sway = 2.2 * Math.sin(f / 17 + i * 1.7) + nod, breathe = 1.4 * Math.sin(f / 13 + i);
  const free = s.warm > 0.5 && f > T.not;
  const resting = i === YOU ? kf(f, [[T.rest - 3, 0], [T.rest + 8, 1], [T.send - 8, 1], [T.send + 4, 0]]) : 0;
  const glance = (i === YOU || i === NEXT) && f > T.mask && f < T.real;
  const blink = !glance && (f + i * 23) % 88 < 4 ? 0.1 : 1;
  const together = i === YOU ? 1 : -1;
  const pair = i === YOU || i === NEXT ? kf(f, [[T.mask + 6, 0], [T.mask + 12, together], [T.real - 12, together], [T.real, 0]]) : 0;
  const fp = flight(f), watching = f > FLY[0] ? Math.max(-1, Math.min(1, (plane(fp).x - x) / 220)) * interpolate(f, [T.fine + 26, T.fine + 34], [1, 0], clamp) : 0;
  const soft = free ? kf(f, [[s.freed + 14, 0], [s.freed + 34, 1]]) : 0;
  const mood: Mood = {
    open: Math.max(0, (REALLY_FINE.includes(i) ? 0.95 : 0.62 + 0.14 * soft + 0.2 * Math.abs(pair)) * blink * (1 - s.bow) * (1 - resting)),
    mouth: REALLY_FINE.includes(i) ? 0.95 : -0.55 + Math.max(0.95 * soft, 1.1 * resting),
    look: Math.abs(pair) > 0.05 ? pair : watching,
  };
  const mug = i === YOU ? kf(f, [[T.step - 6, 0], [T.step + 6, 1], [T.send - 4, 1], [T.send + 10, 0]]) : 0;
  const maskRot = s.drop * 0.18;
  const glint = i === NEXT ? interpolate(f, [T.calm - 2, T.calm + 14], [0, 1], clamp) : 0;
  const gold = Math.max(s.lift, 0), id = `w${i}`;
  const lit = s.warm;
  return (
    <g transform={`translate(${x} ${y})`}>
      {lit > 0 ? <circle r={250} fill="url(#spill)" opacity={lit * (i === YOU ? 1 : 0.55)} /> : null}
      <rect x={-WW / 2 - 9} y={-WH / 2 - 9} width={WW + 18} height={WH + 18} fill={interpolateColors(Math.max(gold, lit * 0.55), [0, 1], ['#3D4A66', GOLD])} />
      <clipPath id={id}><rect x={-WW / 2} y={-WH / 2} width={WW} height={WH} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={-WW / 2} y={-WH / 2} width={WW} height={WH} fill="url(#cool)" />
        <rect x={-WW / 2} y={-WH / 2} width={WW} height={WH} fill="url(#amber)" opacity={lit} />
        {/* What is on the wall behind them */}
        {i % 3 === 0 ? <g opacity={0.5}><rect x={46} y={-70} width={28} height={36} fill="none" stroke="#24304A" strokeWidth={4} /></g> : i % 3 === 1
          ? <g opacity={0.55}><path d="M-84 -46 H-54" stroke="#24304A" strokeWidth={5} /><path d="M-80 -48 V-66 H-74 V-48 M-72 -48 V-62 H-66 V-48 M-64 -48 V-68 H-59 V-48" fill="#24304A" /></g>
          : <g opacity={0.6}><path d="M64 98 V20 M64 22 L44 62 H84Z M64 44 L38 92 H90Z" fill="#24304A" stroke="#24304A" strokeWidth={3} /><circle cx={64} cy={18} r={5} fill={GOLD} /></g>}
        <g transform={`translate(0 ${10 + breathe + 5 * resting})`}>
          <path d="M-74 110 Q-72 60 -22 52 H22 Q72 60 74 110Z" fill={l.top} />
          <path d="M-74 110 Q-72 60 -22 52 L-14 60 Q-50 72 -52 110Z" fill="#fff" opacity={0.1} />
          <path d="M-20 52 Q0 72 20 52" stroke="#fff" strokeOpacity={0.28} strokeWidth={5} fill="none" />
          <path d="M-15 30 H15 V54 Q0 66 -15 54Z" fill={l.shade} />
          <g transform={`rotate(${sway + 9 * s.bow + 9 * resting} 0 52) translate(0 ${12 * s.bow - 4})`}>
            <HairBack l={l} />
            <ellipse cx={-43} cy={-4} rx={7} ry={10} fill={l.shade} /><ellipse cx={43} cy={-4} rx={7} ry={10} fill={l.shade} />
            <path d="M-43 -16 Q-42 -60 0 -60 Q42 -60 43 -16 Q42 30 0 46 Q-42 30 -43 -16Z" fill={l.skin} />
            <path d="M16 -58 Q42 -54 43 -16 Q42 30 0 46 Q28 20 28 -14 Q28 -42 16 -58Z" fill={l.shade} opacity={0.35} />
            <Face l={l} mood={mood} />
            <HairFront l={l} />
            {/* Cool light flattens the people; warm light gives them back their colour. */}
            {s.drop < 210 ? (
              <g>
                {/* The elastic is the channel's gold thread. */}
                {s.drop > 2 || s.lift > 0.02 ? <path d={`M-43 -8 Q${-60} ${s.drop * 0.5} ${-44} ${s.drop - 12} M43 -8 Q${60} ${s.drop * 0.5} ${44} ${s.drop - 2}`} stroke={GOLD} strokeWidth={3} fill="none" opacity={s.drop > 120 ? 0 : 1} /> : null}
                <g transform={`translate(${s.drop * 0.08} ${s.drop - 9 * s.lift}) rotate(${maskRot - 15 * s.lift} ${-44 * s.lift} ${-40 * s.lift})`}>
                  <Mask grin={s.grin} gleam={glint} id={`g${i}`} />
                </g>
              </g>
            ) : null}
          </g>
          {s.hand > 0 ? (
            <g transform={`translate(${30 + (1 - s.hand) * 16} ${s.drop + 40 + (1 - s.hand) * 60})`}>
              <path d="M2 16 L44 120 H4 L-14 26Z" fill={l.top} /><path d="M-16 6 Q-14 -10 -4 -8 Q10 -14 14 4 Q16 18 6 24 H-12Z" fill={l.skin} stroke={l.shade} strokeWidth={2} /><path d="M-10 -4 V8 M-2 -7 V8 M6 -6 V8" stroke={l.shade} strokeWidth={2} />
            </g>
          ) : null}
          {mug > 0 ? (
            <g transform={`translate(0 ${70 + (1 - mug) * 90})`}>
              <path d="M22 -8 Q40 -8 38 8 Q36 20 20 18" stroke={BONE} strokeWidth={6} fill="none" /><path d="M-23 -14 H23 V18 Q22 28 10 28 H-10 Q-22 28 -23 18Z" fill={BONE} /><path d="M-23 -4 H23" stroke={GOLD} strokeWidth={5} />
              {[-1, 1].map((k) => <g key={k} transform={`scale(${k} 1)`}><path d="M30 26 L70 44 V90 H24Z" fill={l.top} /><path d="M12 4 Q28 0 32 12 Q34 28 20 28 Q10 26 12 4Z" fill={l.skin} stroke={l.shade} strokeWidth={2} /></g>)}
            </g>
          ) : null}
        </g>
        <rect x={-WW / 2} y={-WH / 2} width={WW} height={WH} fill="#FFB347" opacity={0.12 * lit} />
        <rect x={-WW / 2} y={-WH / 2} width={WW} height={WH} fill="#05070E" opacity={s.dark} />
        {/* Curtains */}
        {[-1, 1].map((k) => <g key={k} transform={`scale(${k} 1)`}><path d={`M${WW / 2 + 2} ${-WH / 2} H58 Q70 -20 62 40 Q60 70 70 ${WH / 2} H${WW / 2 + 2}Z`} fill={interpolateColors(lit, [0, 1], ['#26324B', '#8A3B22'])} opacity={0.96} /><path d={`M74 ${-WH / 2} Q80 0 76 ${WH / 2}`} stroke="#000" strokeOpacity={0.25} strokeWidth={3} fill="none" /></g>)}
      </g>
      <rect x={-WW / 2 - 18} y={WH / 2 + 7} width={WW + 36} height={12} fill="#2A354E" /><path d={`M${-WW / 2 - 18} ${WH / 2 + 8} Q-50 ${WH / 2 - 3} 0 ${WH / 2 + 4} Q50 ${WH / 2 - 4} ${WW / 2 + 18} ${WH / 2 + 8}Z`} fill="#C9D3E6" />
    </g>
  );
};

const ROOF = 566, GROUND = 1262;
const wire = Array.from({ length: 8 }, (_, k) => `Q${60 + k * 114.5 + 57} ${ROOF + 34} ${60 + (k + 1) * 114.5} ${ROOF - 2}`).join(' ');
const WIRE = `M60 ${ROOF - 2} ${wire}`;

const Building: FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-900} y={GROUND} width={2900} height={1500} fill="url(#ground)" />
    {/* Neighbouring blocks, unlit */}
    <path d={`M-900 ${GROUND} V640 H-120 V760 H30 V${GROUND}Z M1010 ${GROUND} V700 H1200 V600 H2000 V${GROUND}Z`} fill="#0B0F1B" />
    <rect x={60} y={ROOF} width={916} height={GROUND - ROOF} fill="url(#wall)" />
    {Array.from({ length: 40 }, (_, k) => {
      const bx = 74 + random(`bx${k}`) * 860, by = ROOF + 40 + Math.floor(random(`by${k}`) * 34) * 20;
      return <path key={k} d={`M${bx} ${by} h26 m6 0 h26 M${bx + 14} ${by + 10} h26`} stroke="#33405C" strokeWidth={3} opacity={0.7} />;
    })}
    <path d={`M44 ${ROOF - 16} H992 V${ROOF + 6} H44Z`} fill="#2A354E" /><path d={`M44 ${ROOF - 15} Q180 ${ROOF - 34} 330 ${ROOF - 20} T640 ${ROOF - 22} T992 ${ROOF - 15}Z`} fill="#C9D3E6" />
    {/* Door */}
    <path d={`M388 ${GROUND} V1060 Q388 1030 418 1030 H618 Q648 1030 648 1060 V${GROUND}Z`} fill="#2A354E" />
    <rect x={410} y={1056} width={216} height={GROUND - 1056} fill="#0D1220" /><path d={`M518 1056 V${GROUND}`} stroke="#2A354E" strokeWidth={6} />
    {[428, 536].map((dx) => <rect key={dx} x={dx} y={1076} width={72} height={104} fill="#1D2740" />)}
    <circle cx={504} cy={1210} r={6} fill={GOLD} /><circle cx={532} cy={1210} r={6} fill={GOLD} />
    <g transform="translate(518 1140)"><circle r={34} fill="none" stroke="#35604A" strokeWidth={17} /><path d="M-15 32 L0 26 L15 32 L15 48 L0 38 L-15 48Z" fill="#E4573D" /></g>
    <path d={`M360 ${GROUND} H676 V${GROUND + 22} H700 V${GROUND + 46} H336 V${GROUND + 22} H360Z`} fill="#1C2539" /><path d={`M360 ${GROUND} H676 M336 ${GROUND + 22} H700`} stroke="#C9D3E6" strokeWidth={7} strokeLinecap="round" opacity={0.8} />
    <path d={`M-900 ${GROUND + 46} H336 M700 ${GROUND + 46} H2000`} stroke="#8FA0BE" strokeWidth={8} opacity={0.5} />
  </g>
);

/** Festive lights hung on the channel's thread, in front of the windows. */
const Lights: FC<{ f: number }> = ({ f }) => (
  <g>
    <Thread d={WIRE} from={-60} frames={30} width={5} />
    {Array.from({ length: 24 }, (_, k) => {
      const seg = Math.floor(k / 3), t = (k % 3 + 0.5) / 3, bx = 60 + (seg + t) * 114.5, by = ROOF - 2 + 72 * t * (1 - t);
      const party = f >= T.holidays && f < T.proofEnd + 10;
      const glow = (0.62 + 0.38 * Math.sin((party ? f / 2 : f / 7) + k * 2.1));
      return <g key={k}><circle cx={bx} cy={by + 12} r={24} fill="url(#bulb)" opacity={glow} /><circle cx={bx} cy={by + 11} r={7} fill={['#FFE1A0', '#FF9B73', '#A9D3F0'][k % 3]} opacity={0.3 + 0.7 * glow} /></g>;
    })}
  </g>
);

const CAMERA = (() => {
  const wide = { x: 518, y: 905, z: 1, s: 905 }, you = { x: 412.5, y: 680, z: 3.2, s: 945 }, pair = { x: 518, y: 680, z: 2.16, s: 840 }, tea = { x: 412.5, y: 684, z: 2.75, s: 880 };
  const drift = (c: typeof wide, k: number) => ({ ...c, z: c.z * k });
  const keys: [number, typeof wide][] = [
    [0, wide], [T.so - 6, drift(wide, 1.025)], [T.so + 11, you], [T.took + 16, drift(you, 1.05)], [T.took + 38, wide], [T.proofEnd - 2, drift(wide, 1.02)],
    [T.calm + 8, pair], [T.not - 6, drift(pair, 1.05)], [T.not + 14, wide], [T.take - 2, wide], [T.take + 20, tea], [T.send - 14, drift(tea, 1.05)], [T.send + 10, wide], [954, drift(wide, 1.02)],
  ];
  return (f: number) => { const v = (k: 'x' | 'y' | 'z' | 's') => kf(f, keys.map(([t, c]) => [t, k === 'z' ? Math.log(c.z) : c[k]])); return { x: v('x'), y: v('y'), z: Math.exp(v('z')), s: v('s') }; };
})();

export const Setting = () => {
  const f = useCurrentFrame(), c = CAMERA(f), fp = flight(f);
  const at = plane(fp), ahead = plane(Math.min(1, fp + 0.01)), dir = (Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180) / Math.PI;
  const bub = kf(f, [[T.always, 0], [T.always + 8, 1], [T.fine + 10, 1], [T.fine + 18, 0]]);
  const sky = 1 + (c.z - 1) * 0.25;
  return (
    <Canvas>
      <defs>
        <linearGradient id="cool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FA9CC" /><stop offset="1" stopColor="#4C6187" /></linearGradient>
        <linearGradient id="ground" gradientUnits="userSpaceOnUse" x1="0" y1={GROUND + 40} x2="0" y2={GROUND + 480}><stop offset="0" stopColor="#2B3854" /><stop offset="1" stopColor="#0A0E18" /></linearGradient><radialGradient id="amber" cx="0.5" cy="0.35" r="0.8"><stop offset="0" stopColor="#FFE0A0" /><stop offset="0.5" stopColor="#F6AE45" /><stop offset="1" stopColor="#B86A1E" /></radialGradient>
        <linearGradient id="floor" gradientUnits="userSpaceOnUse" x1="0" y1={c.s + (WH / 2 + 22) * c.z} x2="0" y2={c.s + (WH / 2 + 22) * c.z + 150}><stop offset="0" stopColor="#080B14" stopOpacity={0} /><stop offset="1" stopColor="#080B14" stopOpacity={0.93} /></linearGradient><radialGradient id="spill"><stop offset="0.3" stopColor="#FFB84D" stopOpacity={0.55} /><stop offset="1" stopColor="#FFB84D" stopOpacity={0} /></radialGradient>
        <radialGradient id="bulb"><stop offset="0" stopColor="#FFD98A" stopOpacity={0.7} /><stop offset="1" stopColor="#FFD98A" stopOpacity={0} /></radialGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#222C44" /><stop offset="1" stopColor="#121828" /></linearGradient>
      </defs>
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={518 + (random(`sx${i}`) * 1080 - 518) * sky} cy={300 + (random(`sy${i}`) * 540 - 300) * sky} r={1.5 + 2 * random(`sr${i}`)} fill="#DDE6F7" opacity={0.25 + 0.3 * Math.sin(f / 15 + i * 3)} />)}
      <g transform={`translate(518 ${c.s}) scale(${c.z}) translate(${-c.x} ${-c.y})`}>
        <Building f={f} />
        {/* The thread carries the light from your window to the others. */}
        <Thread d={`M${COLS[1]} 680 H${COLS[0]} V1130`} from={T.not + 2} frames={30} width={11} />
        <Thread d={`M${COLS[1]} 680 H${COLS[3]} V905 H${COLS[1]}`} from={T.not + 2} frames={42} width={11} />
        {f >= FLY[0] && f < T.fine + 14 ? <g opacity={interpolate(f, [T.fine, T.fine + 12], [1, 0], clamp)}><Thread d="M412 640 C430 120 880 190 834 1040" from={FLY[0] + 3} frames={FLY[1] - FLY[0] + 2} width={6} dashed /></g> : null}
        {WINDOWS.map((_, i) => <Room key={i} i={i} f={f} />)}
        <Lights f={f} />
        {bub > 0 ? (
          <g transform={`translate(748 1122) scale(${bub}) translate(-748 -1080)`}>
            <path d="M438 990 H700 Q726 990 726 1016 V1050 L758 1076 L726 1080 V1088 Q726 1114 700 1114 H438 Q412 1114 412 1088 V1016 Q412 990 438 990Z" fill="#FBF6EA" />
            <text x={569} y={1082} fontFamily={FONT.display} fontSize={82} fill={INK} textAnchor="middle">I’M FINE.</text>
          </g>
        ) : null}
        {fp > 0 && fp < 1 ? (
          <g transform={`translate(${at.x} ${at.y}) rotate(${dir}) scale(${interpolate(fp, [0, 0.12, 0.85, 1], [0.3, 1.25, 1.25, 0.7])})`}>
            <circle r={90} fill="url(#bulb)" />
            <path d="M52 0 L-40 -34 L-22 0Z" fill="#FBF6EA" /><path d="M52 0 L-40 30 L-22 0Z" fill="#E2D2AA" /><path d="M52 0 L-22 0 L-30 14Z" fill="#B99F66" />
          </g>
        ) : null}
      </g>
      {/* The light falls off below the window we are looking into, which also gives the captions a dark floor. */}
      <g opacity={interpolate(c.z, [1.15, 1.9], [0, 1], clamp)}><rect x={0} y={c.s + (WH / 2 + 22) * c.z} width={1080} height={1200} fill="url(#floor)" /></g>
      {/* Snow, between us and the building */}
      {Array.from({ length: 46 }, (_, i) => {
        const v = 1.6 + 2.6 * random(`v${i}`), y = ((random(`p${i}`) * 1980 + f * v) % 1980) - 30, x = random(`q${i}`) * 1080 + 24 * Math.sin(f / 28 + i);
        return <circle key={i} cx={x} cy={y} r={1.2 + v} fill="#EAF0FB" opacity={0.16 + 0.34 * random(`a${i}`)} />;
      })}
    </Canvas>
  );
};

/** Set by hand: the serif y needs room below the line that Headline's mask does not give. */
const SoDoYou = () => {
  const { frame } = useScene(), p = useProgress();
  if (frame < T.so) return null;
  const a = p(T.so, 9), b = p(T.you - 1, 9);
  return (
    <Canvas>
      <text x={514} y={384 + 60 * (1 - a)} textAnchor="end" fontFamily={FONT.display} fontSize={172} fill={BONE} opacity={a}>SO DO</text>
      <text x={556} y={384 + 60 * (1 - b)} fontFamily={FONT.serif} fontStyle="italic" fontSize={214} fill={GOLD} opacity={b}>you.</text>
    </Canvas>
  );
};

const Hook = () => {
  const { frame } = useScene();
  const gone = interpolate(frame, [T.so - 8, T.so - 1], [1, 0], clamp);
  return (
    <>
      <Stage align="top" style={{ opacity: gone, translate: `0 ${(1 - gone) * -40}px` }}>
        <Headline align="center" size={98} lines={[['Everyone around you', -20]]} />
        <Headline align="center" size={186} lines={[['looks fine.', -20]]} style={{ marginTop: -14 }} />
      </Stage>
      <SoDoYou />
    </>
  );
};

/** Seven days, each struck out by the thread. */
const Week = () => {
  const { at, frame } = useScene();
  const from = at('sees'), step = (at('took') - from) / 7;
  const out = interpolate(frame, [at('took') + 14, at('took') + 22], [1, 0], clamp);
  return (
    <Canvas style={{ opacity: out }}>
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
        const x = 176 + i * 114, hit = from + i * step;
        return (
          <g key={i}>
            <rect x={x - 48} y={270} width={96} height={122} rx={6} fill="#171E30" stroke="#3D4A66" strokeWidth={3} />
            <text x={x} y={362} textAnchor="middle" fontFamily={FONT.display} fontSize={86} fill={BONE} opacity={frame >= hit + 3 ? 0.42 : 1}>{d}</text>
            <Thread d={`M${x - 42} 384 L${x + 42} 280`} from={hit} frames={5} width={11} />
          </g>
        );
      })}
    </Canvas>
  );
};

const Proof = () => {
  const { at, frame, theme } = useScene();
  const start = at('8'), n = Math.min(8, Math.floor((frame - start) / 8) + 1);
  const pop = frame >= start ? 1 + 0.06 * Math.exp(-((frame - start) % 8) / 3) * (n < 8 || frame < start + 64 ? 1 : 0) : 1;
  return (
    <Stage align="top" style={{ opacity: interpolate(frame, [T.proofEnd - 3 - T.proofStart, T.proofEnd + 5 - T.proofStart], [1, 0], clamp) }}>
      {frame >= start - 1 ? <div style={{ fontFamily: FONT.display, fontSize: 172, lineHeight: 1, textAlign: 'center', color: theme.fg, height: 180 }}><span style={{ color: GOLD, display: 'inline-block', scale: pop }}>{Math.max(1, n)}</span> IN 10</div>
        : <div style={{ height: 180 }} />}
      <Reveal from={at('survey') - 10}><Label size={41} color="#C5CBDA" style={{ textAlign: 'center' }}>LifeStance Health survey<br />Oct 2026, 1,000 US adults</Label></Reveal>
    </Stage>
  );
};

/** Two-line label centred over one of the paired windows. */
const Over: FC<{ x: number; from: number; lines: [string, string]; color?: string; until?: number }> = ({ x, from, lines, color = BONE, until = 9999 }) => {
  const { frame } = useScene(), p = useProgress()(from, 10);
  if (frame < from) return null;
  return (
    <g transform={`translate(${x} ${(1 - p) * 40})`} opacity={Math.min(p * 2, interpolate(frame, [until - 7, until], [1, 0], clamp))} fontFamily={FONT.display} textAnchor="middle" fill={color}>
      <text y={350} fontSize={60}>{lines[0]}</text><text y={456} fontSize={92}>{lines[1]}</text>
    </g>
  );
};
const LX = 290, RX = 746;

const Door = () => {
  const { at } = useScene();
  return <Canvas><Over x={RX} from={at('next')} lines={['', 'NEXT DOOR']} /><Over x={LX} from={at('might')} lines={['', 'YOU']} color={GOLD} /></Canvas>;
};

const Payoff = () => {
  const { at, frame } = useScene();
  const list = at('small') + 4, out = at('not') - 2, tick = at('rest');
  const items = ['Drink something warm', 'Text one person', 'Rest'];
  const end = interpolate(frame, [at('counts') + 20, at('counts') + 28], [1, 0], clamp);
  return (
    <Canvas>
      <Over x={LX} from={at('real')} until={out} lines={['YOUR', 'REAL LIFE']} color={GOLD} />
      <Over x={RX} from={at('brave')} until={out} lines={['THEIR', 'BRAVE FACE']} />
      {frame >= list ? items.map((t, i) => {
        const p = interpolate(frame, [list + i * 7, list + i * 7 + 8], [0, 1], clamp), y = 276 + i * 82, hot = i === 2 && frame >= tick;
        return (
          <g key={t} opacity={p * end} transform={`translate(${(1 - p) * -30} 0)`}>
            <rect x={196} y={y - 58} width={60} height={60} rx={8} fill="#171E30" stroke={hot ? GOLD : BONE} strokeWidth={5} />
            <text x={286} y={y} fontFamily={FONT.display} fontSize={72} fill={hot ? GOLD : BONE}>{t.toUpperCase()}</text>
          </g>
        );
      }) : null}
      <g opacity={end}><Thread d={`M206 ${276 + 164 - 30} L224 ${276 + 164 - 10} L262 ${276 + 164 - 70}`} from={tick} frames={9} width={12} /></g>
    </Canvas>
  );
};

const Send = () => {
  const { at, frame } = useScene(), p = useProgress(), from = at('fine') + 14;
  if (frame < from) return null;
  const a = p(from), b = p(from + 7);
  return (
    <Canvas style={{ textAnchor: 'middle' }}>
      <text x={518} y={344 + 50 * (1 - a)} fontFamily={FONT.display} fontSize={122} fill={BONE} opacity={a}>HOW ARE YOU,</text>
      <text x={518} y={484 + 50 * (1 - b)} fontFamily={FONT.serif} fontStyle="italic" fontSize={168} fill={GOLD} opacity={b}>really?</text>
    </Canvas>
  );
};

export const scenes = { hook: Hook, week: Week, proof: Proof, door: Door, payoff: Payoff, send: Send };
