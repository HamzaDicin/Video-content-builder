import type { FC, ReactNode } from 'react';
import { interpolate, random } from 'remotion';
import { Camera, Canvas, FONT, GOLD, Headline, Stage, Thread, useProgress, useScene } from '../../src/house';

/*
 * The dotted hero. Someone who is not there is being handed a gym card (hook); he gets a name, an alarm and a perfect
 * January (ghost). What believing in him cost: two price tags to scale (proof), then sixty $10 visits running out of a
 * gym bag (cost). Real visits get counted instead (rule), the hero falls apart, and the solid person keeps the card (payoff).
 * Dotted always means "not real"; solid always means "real".
 */
const INK = '#140805', CREAM = '#FFF4DC', RED = '#E2401B', DEEP = '#A92A0B', GOLD_DARK = '#B87A0C';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

type TProps = { x: number; y: number; size: number; children: ReactNode; font?: string; fill?: string; anchor?: 'start' | 'middle' | 'end'; ls?: string };
const T: FC<TProps> = ({ x, y, size, children, font = FONT.display, fill = INK, anchor = 'middle', ls }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={font} fontWeight={font === FONT.mono ? 700 : 400} fontStyle={font === FONT.serif ? 'italic' : 'normal'} fontSize={size} fill={fill} letterSpacing={ls}>{children}</text>
);

/* ---------- The two people ---------- */

const HALF: [number, number][] = [
  [26, -240], [92, -226], [138, -262], [172, -252], [166, -318], [172, -372], [226, -376], [240, -312], [238, -204], [204, -168], [132, -142],
  [106, -82], [74, 14], [86, 66], [108, 250], [88, 418], [142, 440], [142, 456], [34, 456], [32, 262], [0, 118],
];
const OUTLINE = [...HALF, ...HALF.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
/** A closed curve through the midpoints: soft corners, no hand-tuned beziers. */
const soft = (pts: [number, number][]) => {
  const mid = (a: [number, number], b: [number, number]) => `${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}`;
  return `M${mid(pts[pts.length - 1], pts[0])} ${pts.map((p, i) => `Q${p[0]} ${p[1]} ${mid(p, pts[(i + 1) % pts.length])}`).join(' ')} Z`;
};
const BODY = soft(OUTLINE);
const HEAD = 'M0 -386 C40 -386 62 -358 60 -318 C58 -276 32 -246 0 -246 C-32 -246 -58 -276 -60 -318 C-62 -358 -40 -386 0 -386 Z';
/** Points round the hero, for when he comes apart. */
const BITS = [
  ...OUTLINE.flatMap(([x, y], i) => { const [u, v] = OUTLINE[(i + 1) % OUTLINE.length]; return [[x, y], [(x + u) / 2, (y + v) / 2]]; }),
  ...Array.from({ length: 12 }, (_, i) => [62 * Math.cos(i * 0.524), -316 + 70 * Math.sin(i * 0.524)]),
];

/** The person who does not exist: nothing but dashes. `gone` is frames since he came apart (negative = still here). */
const Hero: FC<{ x: number; y: number; s: number; frame: number; gone?: number; floor?: number; id: string; draw?: number }> = ({ x, y, s, frame, gone = -1, floor = 456, id, draw = 1 }) => {
  if (gone >= 0) return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {BITS.map(([bx, by], i) => {
        const vx = (bx / 40 + (random(`${id}x${i}`) - 0.5) * 9), vy = -4 - random(`${id}y${i}`) * 11;
        const py = Math.min(by + vy * gone + 0.85 * gone * gone, floor - 4), down = py >= floor - 4;
        const land = (-vy + Math.sqrt(vy * vy + 3.4 * Math.max(0, floor - by))) / 1.7, t = Math.min(gone, land);
        return <rect key={i} x={-13} y={-5} width={26} height={10} rx={5} fill={CREAM} opacity={down ? interpolate(gone - land, [0, 40], [1, 0.45], clamp) : 1}
          transform={`translate(${bx + vx * t} ${py}) rotate(${down ? random(`${id}r${i}`) * 24 - 12 : gone * 22 * (random(`${id}r${i}`) - 0.5) + i * 40})`} />;
      })}
    </g>
  );
  const dash = { fill: 'none', stroke: CREAM, strokeWidth: 11, strokeLinecap: 'round' as const, strokeDasharray: '20 22', strokeDashoffset: -frame * 1.1 };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={draw}>
      <defs><pattern id={`${id}p`} width={22} height={22} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx={11} cy={11} r={3.6} fill={CREAM} /></pattern></defs>
      <path d={BODY} fill={DEEP} opacity={0.35} /><path d={HEAD} fill={DEEP} opacity={0.35} />
      <path d={BODY} fill={`url(#${id}p)`} opacity={0.5} /><path d={HEAD} fill={`url(#${id}p)`} opacity={0.5} />
      <path d={BODY} {...dash} /><path d={HEAD} {...dash} />
      <path d="M-58 -338 Q0 -352 58 -338" {...dash} />
      <path d="M-26 -290 Q0 -268 26 -290" {...dash} strokeDasharray="none" strokeWidth={8} />
      <path d="M-62 -132 Q-30 -112 -4 -132 M62 -132 Q30 -112 4 -132" {...dash} strokeWidth={8} strokeDasharray="12 16" />
      <path d="M-84 60 Q0 80 84 60" {...dash} strokeWidth={8} strokeDasharray="12 16" />
    </g>
  );
};

/** Duffel bag; (0,0) is its centre, 400 x 200. */
const Bag: FC<{ body?: string; trim?: string; line?: string }> = ({ body = CREAM, trim = RED, line = INK }) => (
  <g>
    <path d="M-120 -88 C-110 -210 110 -210 120 -88" fill="none" stroke={line} strokeWidth={30} /><path d="M-120 -88 C-110 -210 110 -210 120 -88" fill="none" stroke={trim} strokeWidth={18} />
    <path d="M-160 -95 H160 Q205 -95 205 -40 V50 Q205 100 160 100 H-160 Q-205 100 -205 50 V-40 Q-205 -95 -160 -95Z" fill={body} stroke={line} strokeWidth={10} />
    <path d="M-150 -95 Q-128 0 -150 100 M150 -95 Q128 0 150 100" stroke={line} strokeWidth={7} fill="none" />
    <path d="M-134 -58 H134" stroke={line} strokeWidth={9} strokeDasharray="13 7" /><rect x={108} y={-72} width={40} height={28} rx={6} fill={trim} stroke={line} strokeWidth={5} />
    <rect x={-120} y={-95} width={30} height={195} fill={trim} /><rect x={90} y={-30} width={30} height={130} fill={trim} />
  </g>
);

/** The person who shows up: solid, ordinary, bag in hand. */
const Real: FC<{ x: number; y: number; s: number; lift?: number }> = ({ x, y, s, lift = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-38 90 L-52 270 L-58 426" strokeWidth={66} /><path d="M38 90 L56 270 L60 426" strokeWidth={66} />
      <path d="M-86 -168 L-122 -40 L-124 84" strokeWidth={50} />
      <path d={`M86 -168 L${128 + 22 * lift} ${-40 - 60 * lift} L${128 + 92 * lift} ${84 - 260 * lift}`} strokeWidth={50} />
    </g>
    <path d="M-30 -262 H30 V-226 Q104 -216 112 -166 L88 -20 L84 116 H-84 L-88 -20 L-112 -166 Q-104 -216 -30 -226Z" fill={INK} />
    <path d="M-84 64 H84 L96 236 H16 L0 132 L-16 236 H-96Z" fill={CREAM} />
    <ellipse cx={0} cy={-316} rx={60} ry={70} fill={INK} />
    <path d="M-61 -330 Q0 -350 61 -330 V-356 Q0 -376 -61 -356Z" fill={CREAM} />
    <path d="M-100 404 H-24 V456 H-134 Q-134 424 -100 420Z" fill={CREAM} /><path d="M100 404 H24 V456 H134 Q134 424 100 420Z" fill={CREAM} />
    <path d="M-134 452 H-24 M24 452 H134" stroke={INK} strokeWidth={9} />
    <path d="M-46 -205 Q0 -168 46 -205" fill="none" stroke={RED} strokeWidth={10} />
    <g transform="translate(-140 208) scale(0.6)"><Bag trim={GOLD} /></g>
    <circle cx={-124} cy={96} r={28} fill={INK} />
  </g>
);

/** A made-up membership card, 420 x 264, centred. */
const Card: FC = () => (
  <g>
    <rect x={-204} y={-122} width={420} height={264} rx={24} fill={INK} opacity={0.55} />
    <rect x={-210} y={-132} width={420} height={264} rx={24} fill={GOLD} />
    <path d="M-210 26 L210 -74 V-108 Q210 -132 186 -132 H-186 Q-210 -132 -210 -108Z" fill="#FFD067" />
    <T x={-72} y={-36} size={92} anchor="start">GYM</T>
    <T x={-72} y={32} size={50} anchor="start">MEMBERSHIP</T>
    <T x={-72} y={100} size={42} anchor="start" font={FONT.mono} ls="-0.03em">12 MONTHS</T>
    <g transform="translate(150 -72)" fill={INK}><rect x={-34} y={-6} width={68} height={12} /><rect x={-46} y={-28} width={18} height={56} rx={4} /><rect x={28} y={-28} width={18} height={56} rx={4} /></g>
  </g>
);

/* ---------- Scenes ---------- */

const Hook = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const pop = at('exist'), offer = p(at('buy') - 2, 20), take = p(at('someone') - 2, 16);
  const cx = 292 + 46 * offer + 40 * take, cy = 1010 - 26 * offer - 24 * take;
  const shock = frame >= pop ? 9 * Math.exp(-(frame - pop) / 4) * Math.sin((frame - pop) * 1.9) : 0;
  return (
    <Camera from={1} to={1.05} origin="60% 45%">
      <Canvas>
        {/* Where he ought to be standing */}
        <ellipse cx={690} cy={1232} rx={250} ry={20} fill={DEEP} opacity={0.75} />
        <Hero id="hk" x={690} y={820 + 5 * Math.sin(frame / 9)} s={0.9} frame={frame} gone={frame - pop} />
        <g transform={`translate(${cx + shock} ${cy}) rotate(${-9 + 3 * offer})`}>
          <path d="M-560 250 L-190 66" stroke={INK} strokeWidth={122} strokeLinecap="round" />
          <path d="M-352 146 L-300 120" stroke={CREAM} strokeWidth={126} />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M-190 ${40 + i * 24} L${-10 - i * 26} ${128 + i * 13}`} stroke={INK} strokeWidth={50} strokeLinecap="round" />)}
          <Card />
          <path d="M-236 74 C-226 0 -176 -6 -104 -2" stroke={INK} strokeWidth={56} strokeLinecap="round" fill="none" />
          <path d="M-124 -14 C-108 -16 -92 -12 -88 -2" stroke={CREAM} strokeWidth={7} strokeLinecap="round" fill="none" />
        </g>
      </Canvas>
      <Stage align="top">
        <Headline size={172} lines={[["Don't buy it", -30]]} />
        <Headline size={190} lines={[['*yet*', -30]]} style={{ marginTop: -62 }} />
      </Stage>
    </Camera>
  );
};

const JAN1 = 5; // 1 January 2027 is a Friday
const KEEP = [2, 5, 11, 19];
const Ghost = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const you = at('you') + 2, six = at('6'), never = at('Never'), skips = at('skips');
  const up = at('Up') - 1, slap = p(you, 7), aside = p(up, 9), cal = p(never - 3, 9);
  const fall = skips + 13;
  const ring = frame > six ? 5 * Math.sin((frame - six) * 2.3) : 0;
  return (
    <Canvas>
      {cal < 1 ? (
        <g transform={`translate(0 ${-1500 * cal})`}>
          <defs><linearGradient id="legs" x1="0" y1="1080" x2="0" y2="1270" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity={aside} /></linearGradient><mask id="legsM" maskUnits="userSpaceOnUse" x={-200} y={0} width={1500} height={1920}><rect x={-200} width={1500} height={1920} fill="url(#legs)" /></mask></defs>
          <g mask="url(#legsM)"><Hero id="gh" x={518 - 220 * aside} y={960 - 160 * aside} s={1.66 - 0.82 * aside} frame={frame} /></g>
          {frame >= you ? (
            <g transform={`translate(${518 - 220 * aside} ${900 - 100 * aside}) rotate(-7) scale(${(1.7 - 0.7 * slap) * (1 - 0.3 * aside)})`}>
              <rect x={-262} y={-138} width={540} height={300} rx={26} fill={INK} opacity={0.5} />
              <rect x={-270} y={-150} width={540} height={300} rx={26} fill={INK} />
              <T x={0} y={-82} size={46} fill={CREAM} font={FONT.mono} ls="-0.03em">MY NAME IS</T>
              <rect x={-250} y={-56} width={500} height={180} fill={CREAM} />
              <T x={0} y={72} size={98}>JANUARY YOU</T>
            </g>
          ) : null}
          {frame >= up ? (
            <g transform={`translate(${736 + 700 * (1 - aside) + ring} 800) rotate(${ring * 0.6}) scale(0.86)`}>
              <path d="M-120 190 L-164 252 M120 190 L164 252" stroke={INK} strokeWidth={34} strokeLinecap="round" />
              <circle cx={-138} cy={-190} r={66} fill={INK} /><circle cx={138} cy={-190} r={66} fill={INK} />
              <path d="M-176 -148 L-92 -222 M176 -148 L92 -222" stroke={RED} strokeWidth={16} />
              <circle r={226} fill={INK} /><circle r={186} fill={CREAM} />
              {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-6} y={-174} width={12} height={i % 3 ? 20 : 36} fill={INK} transform={`rotate(${i * 30})`} />)}
              {/* The hands swing round and stop on six. */}
              <path d="M0 22 V96" stroke={INK} strokeWidth={24} strokeLinecap="round" transform={`rotate(${-110 * (1 - p(up + 2, six - up + 4))})`} />
              <path d="M0 24 V-136" stroke={INK} strokeWidth={15} strokeLinecap="round" transform={`rotate(${-1320 * (1 - p(up + 2, six - up + 4))})`} />
              <circle r={17} fill={RED} />
              {frame > six ? [-1, 1].map((d) => [0, 1].map((k) => <path key={`${d}${k}`} d={`M${d * (224 + k * 34)} ${-240 - k * 8} Q${d * (268 + k * 34)} -196 ${d * (262 + k * 34)} -142`} stroke={CREAM} strokeWidth={13} fill="none" strokeLinecap="round" opacity={(frame + k * 3) % 8 < 5 ? 1 : 0.15} />)) : null}
            </g>
          ) : null}
        </g>
      ) : null}
      {cal > 0 ? (
        <g transform={`translate(0 ${1500 * (1 - cal)})`}>
          <rect x={110} y={262} width={830} height={950} rx={18} fill={DEEP} />
          <rect x={96} y={246} width={830} height={950} rx={18} fill={CREAM} />
          <path d="M96 420 V264 Q96 246 114 246 H908 Q926 246 926 264 V420Z" fill={INK} />
          {[210, 511, 812].map((x) => <rect key={x} x={x - 13} y={214} width={26} height={74} rx={13} fill={GOLD} />)}
          <T x={140} y={392} size={112} fill={CREAM} anchor="start">JANUARY</T>
          <T x={884} y={388} size={86} fill={frame >= fall ? RED : GOLD} anchor="end" font={FONT.mono} ls="-0.06em">
            {frame >= fall ? '?/31' : `${Math.round(interpolate(frame, [never, skips + 8], [0, 31], clamp))}/31`}
          </T>
          {Array.from({ length: 31 }, (_, d) => {
            const cell = d + JAN1, x = 165 + (cell % 7) * 115.5, y = 496 + Math.floor(cell / 7) * 123;
            const born = never + (d / 30) * (skips + 6 - never), t = frame - born, real = KEEP.includes(d);
            const drop = Math.max(0, frame - fall - random(`d${d}`) * 5);
            const s = interpolate(t, [0, 4], [1.8, 1], clamp);
            return (
              <g key={d} transform={`translate(${x} ${y})`}>
                <circle r={46} fill="none" stroke="#C9B58E" strokeWidth={4} strokeDasharray="7 9" />
                {t < 0 ? null : real
                  ? <g transform={`scale(${s})`}><circle r={47} fill={INK} /><path d="M-22 2 L-6 20 L24 -18" stroke={GOLD} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>
                  : <g opacity={interpolate(drop, [0, 12], [1, 0], clamp)} transform={`translate(${(random(`v${d}`) - 0.5) * 3 * drop} ${0.9 * drop * drop}) rotate(${drop * 7 * (random(`w${d}`) - 0.5)}) scale(${s})`}>
                      <circle r={44} fill={RED} /><path d="M-22 2 L-6 20 L24 -18" stroke={CREAM} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>}
              </g>
            );
          })}
        </g>
      ) : null}
    </Canvas>
  );
};

const RAIL = 372, UNIT = 45; // pixels per dollar
const Tag: FC<{ x: number; h: number; dark?: boolean; swing: number; name: string; price: string; show: boolean }> = ({ x, h, dark, swing, name, price, show }) => {
  const bg = dark ? INK : CREAM, fg = dark ? CREAM : INK;
  return (
    <g transform={`translate(${x} ${RAIL}) rotate(${swing})`}>
      {/* The tag's body hangs 40px below the rail; that body, $1 = 45px, is the bar. */}
      <path d={`M-155 40 L-120 40 H120 L155 40 V${40 + h} H-155Z`} fill={DEEP} transform="translate(14 14)" />
      <path d="M0 0 V74" stroke={GOLD} strokeWidth={9} />
      <rect x={-165} y={40} width={330} height={h} fill={bg} />
      <circle cx={0} cy={78} r={19} fill={RED} /><circle cx={0} cy={0} r={13} fill={GOLD} />
      <T x={0} y={152} size={46} fill={fg} >{name}</T>
      {show ? <><T x={0} y={40 + h - 106} size={dark ? 178 : 178} fill={dark ? GOLD : INK}>{price}</T><T x={0} y={40 + h - 40} size={44} font={FONT.mono} fill={fg} ls="-0.03em">A VISIT</T></> : null}
    </g>
  );
};
const Proof = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const monthly = at('monthly') - 3, paid = at('paid'), big = at('$17'), could = at('could'), ten = at('$10');
  const out = p(monthly, 8), grow = interpolate(frame, [paid - 26, big + 3], [0, 0.5], clamp) + 0.5 * p(big + 3, 9), h1 = 240 + (17 * UNIT - 240) * grow;
  const sway = (f: number, a: number) => (frame < f ? a : a * Math.exp(-(frame - f) / 13) * Math.cos((frame - f) / 4.5));
  const drop2 = p(ten - 1, 7), gap = p(ten + 7, 9), ghost2 = p(could - 6, 8);
  const y10 = RAIL + 40 + 10 * UNIT, y17 = RAIL + 40 + 17 * UNIT;
  return (
    <Camera from={1} to={1.03} origin="50% 30%">
      <Canvas>
        {out < 1 ? (
          <g transform={`translate(${-1200 * out} 0)`}>
            <T x={96} y={640} size={330} anchor="start">{Math.round(interpolate(frame, [-14, at('study') + 6], [0, 7752], clamp)).toLocaleString('en-US')}</T>
            <T x={104} y={786} size={78} anchor="start" fill={CREAM}>GYM MEMBERS</T>
            <T x={104} y={868} size={50} anchor="start" font={FONT.mono} ls="-0.03em">1 study. 3 US gyms.</T>
            <Thread d="M104 920 H860" from={-8} frames={30} width={14} />
            {/* One mark for each hundred members. */}
            {Array.from({ length: 78 }, (_, i) => { const t = p(2 + i * 0.32, 5); return t ? <g key={i} transform={`translate(${128 + (i % 20) * 39} ${986 + Math.floor(i / 20) * 66}) scale(${t})`} fill={INK}><circle cy={-14} r={10} /><path d="M-13 30 V10 Q-13 0 0 0 Q13 0 13 10 V30Z" /></g> : null; })}
          </g>
        ) : null}
        {frame >= monthly ? (
          <>
            <Thread d={`M-20 ${RAIL} H1100`} from={monthly} frames={12} width={13} />
            <T x={96} y={302} size={44} anchor="start" font={FONT.mono} ls="-0.03em">PRICE PER VISIT, ONE STUDY</T>
            {[5, 10, 15].map((d) => <g key={d} opacity={0.55 * p(monthly + 4 + d / 2, 10) * (1 - drop2)}><path d={`M96 ${RAIL + 40 + d * UNIT} H930`} stroke={INK} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" /><T x={930} y={RAIL + 26 + d * UNIT} size={40} anchor="end" font={FONT.mono}>${d}</T></g>)}
            <g transform={`translate(0 ${-1100 * (1 - p(monthly + 2, 8))})`}><Tag x={290} h={h1} dark swing={sway(monthly + 8, 5) + (frame > big ? sway(big + 6, 1.6) : 0)} name="MONTHLY PLAN" price="$17+" show={frame >= big + 1} /></g>
            {ghost2 && !drop2 ? <rect x={557} y={RAIL + 40} width={330} height={10 * UNIT} fill="none" stroke={CREAM} strokeWidth={9} strokeDasharray="20 20" strokeDashoffset={-frame} opacity={ghost2} /> : null}
            {drop2 ? <g transform={`translate(0 ${-900 * (1 - drop2)})`}><Tag x={722} h={10 * UNIT} swing={sway(ten + 5, 4)} name="10-VISIT PASS" price="$10" show /></g> : null}
            {gap ? (
              <g>
                <path d={`M557 ${y17} H887`} stroke={INK} strokeWidth={9} strokeDasharray="22 16" opacity={gap} />
                <path d={`M722 ${y10 + 22} V${y10 + 22 + (y17 - y10 - 40) * gap}`} stroke={INK} strokeWidth={9} />
                <rect x={552} y={y10 + 92} width={385} height={150} fill={RED} />
                <g transform={`translate(722 ${y10 + 168}) scale(${1.5 - 0.5 * gap})`}><T x={0} y={36} size={104} fill={CREAM}>$7+ MORE</T></g>
              </g>
            ) : null}
          </>
        ) : null}
      </Canvas>
    </Camera>
  );
};

const Coin: FC<{ r?: number }> = ({ r = 30 }) => (
  <g><circle r={r} fill={GOLD_DARK} /><circle cx={-2} cy={-3} r={r - 3} fill={GOLD} /><circle cx={-2} cy={-3} r={r - 9} fill="none" stroke={GOLD_DARK} strokeWidth={3} /><T x={-2} y={8} size={29} fill={INK}>10</T></g>
);
/** 14+13+12+11+10 = 60 coins of $10: the $600, to the coin. */
const HEAP = [14, 13, 12, 11, 10].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ x: 518 + (i - (n - 1) / 2) * 61, y: 1184 - row * 52, k: random(`h${row}-${i}`) + row * 1.2 }))).sort((a, b) => a.k - b.k);
const Cost = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const hit = at('$600.'), num = p(hit, 7), sway = 5 * Math.sin(frame / 8), bagY = 800, bs = 1 - 0.24 * p(hit - 3, 9);
  const rip = { x: 518 + 120 * bs, y: bagY + 80 * bs };
  return (
    <Canvas>
      {/* The colours invert: this is the loss. Oversized so the punch-in never shows an edge. */}
      <polygon points="-200,-200 1280,-200 1280,1216 -200,1290" fill={INK} />
      <path d="M-200 1290 L1280 1216" stroke={CREAM} strokeWidth={8} />
      <g opacity={0.12}>{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M518 -60 L${-300 + i * 200} 1250 L${-220 + i * 200} 1250Z`} fill={GOLD} />)}</g>
      {/* The thread is the strap the bag hangs from. */}
      <g transform={`translate(0 ${-290 + 290 * p(hit - 3, 9)}) rotate(${sway * 0.5} 518 0)`}>
        <Thread d={`M400 ${bagY - 92} L518 -400 L636 ${bagY - 92}`} from={-60} frames={2} width={12} />
        <g transform={`translate(518 ${bagY}) scale(${bs})`}><Bag line="#FFF4DC" body={RED} trim={CREAM} /><path d="M86 104 L104 66 L122 92 L142 60 L160 104Z" fill={INK} stroke={CREAM} strokeWidth={6} /></g>
      </g>
      <g transform={`translate(0 ${(1 - num) * -30})`} opacity={frame >= hit ? 1 : 0}>
        <g transform={`translate(518 504) scale(${1.35 - 0.35 * num})`}><text textAnchor="middle" fontFamily={FONT.display} fontSize={300} fill={GOLD} stroke={INK} strokeWidth={44} strokeLinejoin="round" paintOrder="stroke">$600</text></g>
        <rect x={170} y={546} width={696} height={66} fill={INK} /><T x={518} y={594} size={48} fill={CREAM} font={FONT.mono} ls="-0.04em">average savings given up</T>
      </g>
      {HEAP.map((c, i) => {
        const land = 9 + i * 1.02, t = interpolate(frame, [land - 13, land], [0, 1], clamp);
        if (t <= 0) return null;
        const oy = rip.y - 290 * (1 - p(hit - 3, 9));
        return <g key={i} transform={`translate(${rip.x + (c.x - rip.x) * t} ${oy + (c.y - oy) * t * t}) rotate(${(1 - t) * 300 + (random(`q${i}`) - 0.5) * 30})`}><Coin /></g>;
      })}
      {num ? <g opacity={num}><g transform="translate(130 880)"><Coin /></g><T x={176} y={896} size={44} anchor="start" fill={CREAM} font={FONT.mono} ls="-0.04em">= $10</T></g> : null}
    </Canvas>
  );
};

const Ticket: FC<{ n: number }> = ({ n }) => {
  const d = 'M-330 -150 H330 V-44 A44 44 0 0 0 330 44 V150 H-330 V44 A44 44 0 0 0 -330 -44Z';
  return (
    <g>
      <path d={d} fill={INK} opacity={0.4} transform="translate(12 14)" /><path d={d} fill={n % 2 ? CREAM : '#FFE3A8'} stroke={INK} strokeWidth={7} />
      <path d="M170 -140 V140" stroke={INK} strokeWidth={7} strokeDasharray="4 17" strokeLinecap="round" />
      <T x={-62} y={58} size={168}>1 VISIT</T>
      <g transform="translate(246 0) rotate(90)"><T x={0} y={18} size={52} fill={RED}>PAID</T></g>
    </g>
  );
};
const Rule = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const beats = [at('First'), at('pay'), at('per'), at('visit'), at('month.')];
  const count = at('Count'), then = at('Then'), choose = at('choose');
  const swap = p(count - 3, 7), lift = p(then - 2, 9), end = p(choose, 7);
  // Five visits, scratched like a tally: four strokes and a slash.
  const TY = 810 - 30 * lift;
  return (
    <Canvas>
      {swap < 1 ? (
        <g transform={`translate(${-1200 * swap} 0)`}>
          <T x={96} y={398} size={168} anchor="start">BEFORE YOU</T>
          <T x={96} y={560} size={210} anchor="start" font={FONT.serif} fill={CREAM}>join</T>
          {beats.map((b, i) => {
            const t = p(b - 2, 6);
            return t ? <g key={i} transform={`translate(${500 + (i - 2) * 9 + 900 * (1 - t)} ${772 + i * 76}) rotate(${[-6, 4, -3, 5, -4][i] + 20 * (1 - t)})`}><Ticket n={i} /></g> : null;
          })}
          {frame >= beats[4] + 3 ? (
            <g>
              <Thread d="M160 1024 C300 1134 700 1144 880 1014" from={beats[4] + 3} frames={8} width={20} />
              <g transform={`translate(720 1126) rotate(-8) scale(${1.6 - 0.6 * p(beats[4] + 5, 6)})`} opacity={p(beats[4] + 5, 2)}><rect x={-190} y={-66} width={380} height={132} fill={INK} /><T x={0} y={38} size={104} fill={GOLD}>1 MONTH</T></g>
            </g>
          ) : null}
        </g>
      ) : null}
      {swap > 0 ? (
        <g transform={`translate(${1200 * (1 - swap)} 0)`}>
          {[0, 1, 2, 3].map((i) => { const t = p(count + i * 3.2, 5); return t ? <path key={i} d={`M${306 + i * 138} ${TY - 170 + 60 * lift} l${-10 + i * 4} ${(340 - 120 * lift) * t}`} stroke={INK} strokeWidth={46 - 8 * lift} strokeLinecap="round" /> : null; })}
          <g transform={`translate(0 ${-30 * lift})`}><Thread d="M206 906 L826 712" from={count + 14} frames={6} width={40} /></g>
          <T x={518} y={TY + 278 - 44 * lift} size={84}>YOUR REAL VISITS</T>
          {lift ? (
            <g>
              <g transform={`translate(0 ${-700 * (1 - lift)})`}><rect x={130} y={262} width={776} height={200} fill={INK} /><T x={518} y={410} size={124} fill={CREAM}>MONTHLY PRICE</T></g>
              <path d={`M${518 - 388 * lift} 540 H${518 + 388 * lift}`} stroke={INK} strokeWidth={18} />
            </g>
          ) : <T x={518} y={470} size={150} fill={CREAM}>HOW MANY?</T>}
          {end ? <g transform={`translate(518 1148) rotate(-3) scale(${1.5 - 0.5 * end})`}><rect x={-388} y={-76} width={776} height={152} fill={CREAM} /><T x={0} y={40} size={104} fill={RED}>VS DAY PASS PRICE</T></g> : null}
        </g>
      ) : null}
    </Canvas>
  );
};

/** Things people keep paying for, drawn in the hero's dashes because nobody uses them. */
const D = { fill: 'none', stroke: CREAM, strokeWidth: 9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, strokeDasharray: '16 17' };
const UNUSED = [
  { name: 'STREAMING', nth: 1, at: 'What', art: <><rect x={-120} y={-92} width={240} height={156} rx={14} {...D} /><path d="M-58 104 H58 M0 64 V104" {...D} /><path d="M-24 -52 L42 -14 L-24 24Z" fill={CREAM} /></> },
  { name: 'THE APP', nth: 2, at: 'you', art: <><rect x={-68} y={-108} width={136} height={218} rx={24} {...D} /><path d="M-36 4 L-10 -28 L10 0 L36 -40" {...D} strokeDasharray="none" /><path d="M-18 82 H18" {...D} strokeDasharray="none" /></> },
  { name: 'THE BOX', nth: 3, at: 'for', art: <><path d="M-112 -40 L0 -92 L112 -40 V66 L0 118 L-112 66Z M-112 -40 L0 12 L112 -40 M0 12 V118" {...D} /></> },
];
const Payoff = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const be = at('be') + 5, pay = at('Pay', 2), shows = at('shows'), ask = at('What') - 2, use = at('use');
  const near = p(pay - 1, 12), step = p(shows, 8), out = p(ask, 8), mine = p(use, 8);
  const FLOOR = 1196, tilt = interpolate(frame, [at('hope'), be], [0, 1], clamp);
  return (
    <Canvas>
      {out < 1 ? (
        <g transform={`translate(${-1200 * out} 0)`}>
          {step ? (
            <g transform={`translate(518 720) scale(${step})`}>
              {Array.from({ length: 18 }, (_, i) => <path key={i} d="M0 0 L-52 -900 H52Z" fill={DEEP} opacity={0.55} transform={`rotate(${i * 20 + frame * 0.35})`} />)}
              <circle r={372} fill={GOLD} />
            </g>
          ) : null}
          <Thread d={`M-20 ${FLOOR} H1100`} from={-4} frames={16} width={14} />
          <g transform={`translate(${-60 * near} 0)`}>
            <Hero id="po" x={292 + 5 * tilt * Math.sin(frame * 1.7)} y={FLOOR - 456 * 0.82} s={0.82} frame={frame} gone={frame - be} />
          </g>
          <Real x={792 - 274 * near} y={FLOOR - 456 * (0.88 + 0.17 * near)} s={0.88 + 0.17 * near} lift={step} />
          {step ? <g transform={`translate(${518 + 252} ${FLOOR - 456 * 1.05 - 236}) rotate(${10 - 18 * step}) scale(${0.72 * step})`}><Card /></g> : null}
          {frame < be ? <T x={292} y={410} size={130} fill={CREAM}>HOPE</T> : null}
          {frame < pay ? <T x={792} y={410} size={130}>REAL</T> : null}
        </g>
      ) : null}
      {out > 0 ? (
        <g transform={`translate(${1200 * (1 - out)} 0)`}>
          {UNUSED.map((u, i) => {
            const t = p(i ? at(u.at, u.nth) : ask, 7), x = 300 + (i % 2) * 436, y = 640 + Math.floor(i / 2) * 372;
            return t ? (
              <g key={u.name} transform={`translate(${x} ${y}) scale(${0.6 + 0.4 * t})`} opacity={t}>
                <rect x={-200} y={-168} width={400} height={336} rx={20} fill={DEEP} opacity={0.6} />
                <g transform="translate(0 -30) scale(0.86)">{u.art}</g><T x={0} y={144} size={54} fill={CREAM}>{u.name}</T>
              </g>
            ) : null;
          })}
          {frame >= at('never') - 2 ? (
            <g transform={`translate(736 1012) scale(${(0.5 + 0.5 * p(at('never') - 2, 7)) * (1 + 0.025 * Math.sin(frame / 7) * mine)})`}>
              <rect x={-188} y={-156} width={400} height={336} rx={20} fill={INK} opacity={0.5} /><rect x={-200} y={-168} width={400} height={336} rx={20} fill={GOLD} />
              <T x={0} y={98} size={270}>?</T>
            </g>
          ) : null}
        </g>
      ) : null}
      {frame >= use - 4 ? <g transform={`translate(0 ${-30 * (1 - mine)})`}><text x={96} y={400} fontSize={142} fontFamily={FONT.display} fill={INK}>WHAT&#8217;S <tspan fontFamily={FONT.serif} fontStyle="italic" fontSize={178} fill={CREAM}>yours?</tspan></text></g> : null}
    </Canvas>
  );
};

export const scenes = { hook: Hook, ghost: Ghost, proof: Proof, cost: Cost, rule: Rule, payoff: Payoff };
