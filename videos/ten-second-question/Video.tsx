import type { FC, ReactNode } from 'react';
import { interpolate, random } from 'remotion';
import { BONE, Camera, Canvas, FONT, GOLD, INK, Thread, useProgress, useScene } from '../../src/house';

/*
 * One speech bubble in a dark room. It outweighs an empty pan until the money lands and balances it, it asks for $65,000,
 * it comes back as a YES that turns into ten years of blocks, and at the end it is waiting for you to say it.
 */
const CX = 518;
const PAPER = '#FBF6EA', RED = '#E4573D', GOLD_DARK = '#B87A0C', NIGHT = '#0E1119';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** The mono comma sits in a full-width cell; pull its neighbours in so a price reads as one number. */
const price = (v: string) => v.split(',').flatMap((part, i) => (i ? [<tspan key={`c${i}`} dx="-0.15em">,</tspan>, <tspan key={i} dx="-0.15em">{part}</tspan>] : [<tspan key={i}>{part}</tspan>]));

type TextProps = { x: number; y: number; size: number; children: ReactNode; font?: string; fill?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number; weight?: number; tight?: boolean };
const T: FC<TextProps> = ({ x, y, size, children, font = FONT.mono, fill = BONE, anchor = 'middle', opacity = 1, weight, tight }) => (
  <text x={x} y={y} fontSize={size} fontFamily={font} fill={fill} textAnchor={anchor} opacity={opacity} letterSpacing={tight ? '-0.05em' : undefined} fontWeight={weight ?? (font === FONT.mono ? 700 : 400)}>{tight && typeof children === 'string' && children.startsWith('$') ? price(children) : children}</text>
);

/** Outline of a speech bubble whose tail points down at (tx, bottom + tail). Starts at the tail, so a Thread runs right round it. */
const bubble = (cx: number, cy: number, w: number, h: number, tx: number, tail = 60, r = 56) => {
  const l = cx - w / 2, R = cx + w / 2, t = cy - h / 2, b = cy + h / 2;
  return `M${tx} ${b + tail} L${tx - 14} ${b} H${l + r} Q${l} ${b} ${l} ${b - r} V${t + r} Q${l} ${t} ${l + r} ${t} H${R - r} Q${R} ${t} ${R} ${t + r} V${b - r} Q${R} ${b} ${R - r} ${b} H${tx + 48} Z`;
};
/** Light spilling off a bright object into the dark room. */
const Glow: FC<{ x: number; y: number; r: number; o?: number; id: string; color?: string }> = ({ x, y, r, o = 0.5, id, color = '#FFD98A' }) => (
  <>
    <radialGradient id={id}><stop offset="0" stopColor={color} stopOpacity={o} /><stop offset="0.45" stopColor={color} stopOpacity={o * 0.3} /><stop offset="1" stopColor={color} stopOpacity={0} /></radialGradient>
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
  </>
);

/** $10,000 in hundreds: one bank bundle. (x, y) is the centre of its bottom edge. */
const BH = 62;
const Bundle: FC<{ x: number; y: number; rot?: number }> = ({ x, y, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot} 0 ${-BH / 2})`}>
    <polygon points={`-132,${-BH + 3} -112,${-BH - 13} 136,${-BH - 13} 132,${-BH + 3}`} fill="#DDE3CC" />
    <rect x={-132} y={-BH + 3} width={264} height={BH - 5} rx={3} fill="#A9B69A" />
    {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={-130} x2={130} y1={-BH + 13 + i * 10} y2={-BH + 13 + i * 10} stroke="#6F7F66" strokeWidth={2} opacity={0.75} />)}
    <polygon points={`-60,${-BH + 3} -46,${-BH - 13} 72,${-BH - 13} 60,${-BH + 3}`} fill="#FFD67A" />
    <rect x={-60} y={-BH + 3} width={120} height={BH - 5} fill={GOLD} />
    <T x={0} y={-15} size={42} fill={INK} tight>$10K</T>
  </g>
);

const Hook = () => {
  const { at, frame } = useScene();
  // Five bundles of $10,000. Each lands on a word; the last lands on the figure itself.
  const lands = [-20, at('10-second'), at('question'), at('could'), at('$50,000')];
  const FALL = 9, STEP = 4.6;
  // The beam swings level as the weight arrives, each landing with its own damped knock.
  const angle = lands.reduce((a, f) => {
    const t = frame - f;
    return t < 0 ? a : a + STEP * (1 - Math.exp(-t / 5) * Math.cos(t / 4.2)) * (f < 0 ? 0.2 : 1.05);
  }, -20.2);
  const rad = (angle * Math.PI) / 180, ARM = 268, PY = 985;
  const L = { x: CX - ARM * Math.cos(rad), y: PY - ARM * Math.sin(rad) }, R = { x: CX + ARM * Math.cos(rad), y: PY + ARM * Math.sin(rad) };
  const lit = interpolate(frame, [lands[4], lands[4] + 5], [0, 1], clamp), hit = frame - lands[4];
  const pop = hit >= 0 ? 1 + 0.09 * Math.exp(-hit / 5) : 1;
  const landed = lands.filter((f) => frame >= f).length;
  const plate = (p: { x: number; y: number }) => p.y - 74;
  return (
    <Camera from={1} to={1.05} origin="48% 30%">
      <Canvas>
        <Glow x={L.x} y={plate(L) - 160} r={430} o={0.4} id="hb" />
        {lit ? <Glow x={R.x - 60} y={plate(R) - 170} r={620} o={0.42 * lit} id="hm" /> : null}
        <g transform={`translate(${CX} 402) scale(${pop})`}>
          <text x={0} y={0} textAnchor="middle" fontFamily={FONT.mono} fontWeight={700} fontSize={222} letterSpacing="-0.06em"
            fill={GOLD} fillOpacity={0.24 + 0.76 * lit} stroke={GOLD} strokeWidth={4}>{price('$50,000')}</text>
        </g>
        {/* Stand */}
        <ellipse cx={CX} cy={1236} rx={270} ry={16} fill="#000" opacity={0.5} />
        <path d={`M${CX - 16} ${PY} H${CX + 16} L${CX + 34} 1180 H${CX - 34} Z`} fill="#7C5711" />
        <path d={`M${CX - 16} ${PY} H${CX - 2} L${CX - 10} 1180 H${CX - 34} Z`} fill="#D79C27" />
        <path d={`M${CX - 200} 1232 Q${CX - 190} 1180 ${CX - 60} 1176 H${CX + 60} Q${CX + 190} 1180 ${CX + 200} 1232 Z`} fill="#A87416" />
        <path d={`M${CX - 200} 1232 Q${CX - 190} 1180 ${CX - 60} 1176 H${CX + 60}`} stroke="#FFD67A" strokeWidth={4} fill="none" />
        {/* Posts and plates stay upright while the beam turns. */}
        {[L, R].map((p, i) => (
          <g key={i}>
            <rect x={p.x - 7} y={p.y - 70} width={14} height={70} fill="#A87416" />
            <path d={`M${p.x - 162} ${p.y - 74} H${p.x + 162} Q${p.x + 140} ${p.y - 46} ${p.x} ${p.y - 44} Q${p.x - 140} ${p.y - 46} ${p.x - 162} ${p.y - 74}Z`} fill="#A87416" />
            <path d={`M${p.x - 164} ${p.y - 75} H${p.x + 164}`} stroke="#FFD67A" strokeWidth={7} strokeLinecap="round" />
          </g>
        ))}
        <path d={`M${L.x} ${L.y} L${CX} ${PY - 16} L${R.x} ${R.y}`} stroke={GOLD} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {[L, R, { x: CX, y: PY - 12 }].map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={i === 2 ? 24 : 13} fill="#FFD67A" stroke="#7C5711" strokeWidth={5} />)}
        {/* The question */}
        <path d={bubble(L.x, plate(L) - 178, 318, 214, L.x - 20, 66, 46)} fill={PAPER} stroke={GOLD} strokeWidth={9} strokeLinejoin="round" />
        <T x={L.x} y={plate(L) - 170} size={96} font={FONT.display} fill={INK}>10 SEC</T>
        {[0, 1, 2].map((i) => <circle key={i} cx={L.x - 42 + i * 42} cy={plate(L) - 122} r={11} fill={GOLD_DARK} opacity={0.35 + 0.65 * Math.max(0, Math.sin(frame / 5 - i * 0.9))} />)}
        {/* The money */}
        {lands.map((f, i) => {
          const rest = plate(R) - 4 - i * (BH + 13);
          const wait = 560;
          if (frame >= f) return <Bundle key={i} x={R.x + (random(`b${i}`) - 0.5) * 18} y={rest} />;
          if (frame < f - FALL && i > landed) return null;
          const p = interpolate(frame, [f - FALL, f], [0, 1], clamp);
          return <Bundle key={i} x={R.x} y={wait + 6 * Math.sin(frame / 8) + (rest - wait) * p * p} rot={(1 - p) * -7} />;
        })}
      </Canvas>
    </Camera>
  );
};

/** The offer letter, drawn around (0, 0), 680 x 820. */
const Letter: FC<{ ink?: number }> = ({ ink = 0 }) => (
  <g>
    <rect x={-328} y={-392} width={680} height={820} fill="#000" opacity={0.4} />
    <rect x={-340} y={-410} width={680} height={820} fill={PAPER} />
    <path d="M340 -410 V410 H-340" stroke="#CDBE9C" strokeWidth={5} fill="none" />
    <T x={-288} y={-285} size={104} font={FONT.display} fill={INK} anchor="start">JOB OFFER</T>
    <rect x={-288} y={-250} width={576} height={7} fill={INK} />
    {[-206, -168].map((y, i) => <rect key={y} x={-288} y={y} width={i ? 430 : 560} height={13} rx={6} fill="#CFC4AC" />)}
    <T x={-288} y={-72} size={44} fill="#7A705D" anchor="start">SALARY</T>
    <T x={-296} y={74} size={164} fill={INK} anchor="start" tight>$60,000</T>
    {[164, 200].map((y, i) => <rect key={y} x={-288} y={y} width={i ? 350 : 540} height={13} rx={6} fill="#CFC4AC" />)}
    <T x={-288} y={330} size={44} fill="#7A705D" anchor="start">SIGN</T>
    <path d="M-160 334 H288" stroke={INK} strokeWidth={5} />
    {ink > 0 ? <path d="M-130 318 C-118 270 -92 262 -96 300 C-98 330 -76 330 -62 296" stroke="#27407A" strokeWidth={8} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - ink} /> : null}
  </g>
);

/** A fountain pen with its nib at (0, 0). */
const Pen: FC = () => (
  <g transform="rotate(74)">
    <polygon points="0,0 -20,-74 20,-74" fill="#FFD67A" /><path d="M0 -4 V-52" stroke="#7C5711" strokeWidth={3} />
    <rect x={-25} y={-112} width={50} height={42} rx={6} fill="#B87A0C" />
    <path d="M-27 -112 H27 L34 -330 H-34Z" fill="#232838" /><path d="M-20 -118 L-25 -326" stroke="#59627E" strokeWidth={8} />
    <rect x={-35} y={-348} width={70} height={22} fill={GOLD} />
    <path d="M-35 -348 H35 V-500 Q35 -530 0 -530 Q-35 -530 -35 -500Z" fill="#232838" /><path d="M-22 -352 V-498" stroke="#59627E" strokeWidth={8} />
  </g>
);

const Ask = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const ask = at('Ask'), stop = at("Don't"), typed = '$65,000?';
  const arrive = p(0, 14), away = p(ask - 4, 16), jerk = p(stop, 7), pop = p(ask, 11);
  const type = Math.floor(interpolate(frame, [at('room') - 2, at('$65,000') + 6], [0, typed.length], clamp));
  // The pen has begun to sign when the voice stops it.
  const ink = interpolate(frame, [stop - 22, stop - 2], [0, 1], clamp);
  const come = p(stop - 38, 15);
  const penX = interpolate(ink, [0, 1], [-130, -62]) + 760 * (1 - come), penY = 318 - 120 * (1 - come) - 22 * Math.sin(ink * 9) * (ink < 1 ? 1 : 0);
  const by = 445;
  return (
    <Canvas>
      <g opacity={1 - 0.62 * away} transform={`translate(${CX} ${735 + 235 * away + (1 - arrive) * 900}) rotate(${-3 + 5 * away}) scale(${1 - 0.22 * away})`}>
        <Letter ink={ink} />
        <Thread d="M-292 106 C-150 90 80 96 262 104" from={at('$60,000') + 2} frames={14} width={12} />
        <g transform={`translate(${penX + 480 * jerk} ${penY - 210 * jerk}) rotate(${26 * jerk})`} opacity={1 - away}><Pen /></g>
      </g>
      {frame >= ask - 1 ? (
        <>
          <Glow x={CX} y={by} r={720} o={0.5 * pop} id="ab" />
          <g transform={`translate(${CX - 180} ${by + 270}) scale(${0.3 + 0.7 * pop}) translate(${-(CX - 180)} ${-(by + 270)})`} opacity={Math.min(1, pop * 3)}>
            <path d={bubble(CX, by, 800, 340, CX - 200, 96, 80)} fill={PAPER} />
            {frame >= at('Is') - 2 ? <T x={162} y={by - 58} size={76} font={FONT.display} fill={GOLD_DARK} anchor="start">ROOM FOR</T> : null}
            {type === 0 ? null : <T x={150} y={by + 108} size={164} fill={INK} anchor="start" tight>{typed.slice(0, type)}</T>}
            {frame % 16 < 9 || (type > 0 && type < typed.length) ? <rect x={160 + type * 90.2 - (type > 3 ? 49 : type > 2 ? 25 : 0)} y={by - 24} width={11} height={150} fill={GOLD_DARK} /> : null}
          </g>
          {/* The thread runs once round the bubble: that is how long asking takes. */}
          <Thread d={bubble(CX, by, 800, 340, CX - 200, 96, 80)} from={ask + 8} frames={62} width={15} />
        </>
      ) : null}
    </Canvas>
  );
};

const X0 = 104, COL = 83.4, BLK = 57, BASE = 1078;
const Sum = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const yes = at('yes'), first = at('$5,000'), year = at('year'), ten = at('10');
  // Column n stands for n years of the extra $5,000: one block a year, all drawn to one scale.
  const born = (n: number) => (n === 1 ? first : n === 2 ? year - 4 : interpolate(n, [3, 10], [year + 12, ten - 2]));
  const years = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => frame >= born(n)).length;
  const wide = p(year + 2, 34);
  const z = 4.2 - 3.2 * wide, fx = CX + (X0 + COL / 2 - CX) * wide, fy = 790 + (BASE - BLK / 2 - 790) * wide;
  const done = p(ten, 12), gone = p(first - 3, 8), pop = p(yes, 8), bIn = p(0, 10);
  return (
    <Canvas>
      {gone < 1 ? (
        <g opacity={1 - gone} transform={`translate(${CX} ${700 + 90 * gone}) scale(${(0.6 + 0.4 * bIn) * (1 - 0.6 * gone)}) translate(${-CX} -700)`}>
          <Glow x={CX} y={690} r={640} o={0.18 + 0.4 * pop} id="sy" />
          <path d={bubble(CX, 690, 620, 380, CX + 150, 100, 90)} fill={frame >= yes ? GOLD : '#2A3044'} />
          {frame >= yes
            ? <g transform={`translate(${CX} 690) scale(${0.7 + 0.3 * pop})`}><T x={0} y={100} size={270} font={FONT.display} fill={INK}>YES</T></g>
            : [0, 1, 2].map((i) => <circle key={i} cx={CX - 110 + i * 110} cy={690 - 26 * Math.max(0, Math.sin(frame / 3.4 - i * 0.9))} r={32} fill={BONE} opacity={0.85} />)}
        </g>
      ) : null}
      {frame >= first ? (
        <>
          <Glow x={870} y={760} r={520} o={0.4 * done} id="st" />
          <g transform={`translate(${fx} ${fy}) scale(${z}) translate(${-(X0 + COL / 2)} ${-(BASE - BLK / 2)})`}>
            {Array.from({ length: 10 }, (_, c) => Array.from({ length: c + 1 }, (_, r) => {
              const t = frame - born(c + 1) - r * 0.7;
              if (t < 0) return null;
              const drop = interpolate(t, [0, 6], [1, 0], clamp), last = c === 9;
              return (
                <g key={`${c}-${r}`} transform={`translate(${X0 + c * COL} ${BASE - (r + 1) * BLK - drop * drop * 90})`} opacity={(1 - drop) * (last ? 1 : 1 - 0.45 * done)}>
                  <rect width={COL - 8} height={BLK - 6} rx={3} fill={last ? GOLD : '#B98A2A'} />
                  <rect width={COL - 8} height={6} rx={3} fill="#FFE2A0" opacity={0.85} />
                  <T x={(COL - 8) / 2} y={36} size={27} fill={INK} opacity={1 - wide} tight>$5K</T>
                </g>
              );
            }))}
            <path d={`M${X0 - 6} ${BASE + 1} H${X0 + 10 * COL - 2}`} stroke={BONE} strokeWidth={4} opacity={0.6} />
          </g>
          {Array.from({ length: 10 }, (_, i) => <T key={i} x={X0 + i * COL + 37} y={BASE + 48} size={42} fill={i === 9 && done ? GOLD : '#A9ABB6'} opacity={wide > 0.9 && years > i ? 1 : 0}>{i + 1}</T>)}
          <T x={X0} y={264} size={44} fill="#A9ABB6" anchor="start" weight={500}>{years === 1 ? 'EXTRA PAY, YEAR 1' : `EXTRA PAY, ${years} YEARS`}</T>
          <T x={X0 - 8} y={438} size={186} fill={done ? GOLD : BONE} anchor="start" tight>{`$${(years * 5000).toLocaleString('en-US')}`}</T>
          <Thread d={`M${X0 + 6} ${BASE - BLK - 26} L${X0 + 9 * COL - 30} ${BASE - 10 * BLK - 4}`} from={ten} frames={22} width={11} />
          <T x={X0} y={516} size={44} anchor="start" opacity={p(at('single'), 8)}>RAISES: 0</T>
          <g opacity={p(ten + 6, 8)}>
            <T x={X0} y={1184} size={40} fill="#A9ABB6" anchor="start" weight={500} tight>Example, before tax. Assumes a yes</T>
            <T x={X0} y={1232} size={40} fill="#A9ABB6" anchor="start" weight={500} tight>and the same gap for all 10 years.</T>
          </g>
        </>
      ) : null}
    </Canvas>
  );
};

// 27 envelopes in staggered rows of 5, 6, 5, 6, 5. Number 13 sits in the exact centre.
const ENV = [5, 6, 5, 6, 5].flatMap((n, r) => Array.from({ length: n }, (_, i) => ({ x: CX + (i - (n - 1) / 2) * 142, y: 500 + r * 132 })));
const EW = 122, EH = 84;
const Envelope: FC<{ fill?: string; flap?: string }> = ({ fill = PAPER, flap = '#D8CBAE' }) => (
  <g>
    <rect x={-EW / 2} y={-EH / 2} width={EW} height={EH} rx={5} fill={fill} />
    <path d={`M${-EW / 2} ${EH / 2} L-12 2 M${EW / 2} ${EH / 2} L12 2`} stroke={flap} strokeWidth={3} />
    <path d={`M${-EW / 2} ${-EH / 2 + 3} L0 12 L${EW / 2} ${-EH / 2 + 3}`} fill={flap} stroke={flap} strokeWidth={3} strokeLinejoin="round" />
    <circle cx={0} cy={6} r={10} fill={GOLD_DARK} />
  </g>
);

const Fear = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const pull = at('pull'), survey = at('In') + 4, full = at('27'), two = at('2'), out = at('pulled');
  const shrink = p(survey, 16), arrive = p(0, 9);
  // Two tugs on the string, then it goes slack.
  const tug = frame < pull ? 0 : 150 * Math.exp(-(frame - pull) / 11) * Math.abs(Math.sin((frame - pull) / 5.5)) + 60 * p(pull, 6) * (1 - shrink);
  const order = ENV.map((e, i) => ({ i, d: Math.hypot(e.x - CX, e.y - 764) + random(`e${i}`) * 40 })).sort((a, b) => a.d - b.d);
  const show = (i: number) => (i === 13 ? survey + 12 : interpolate(order.findIndex((o) => o.i === i), [1, 26], [survey + 14, full + 4]));
  const count = ENV.filter((_, i) => frame >= show(i)).length;
  const red = p(two - 2, 8), lift = interpolate(frame, [out, out + 26], [0, 1], { ...clamp, easing: (t) => t * t }), end = p(out + 14, 16);
  // On average 1.73 of about 27: one whole envelope and 73% of a second.
  const gone: Record<number, number> = { 1: 1, 3: 0.73 };
  const s = 1.0 - 0.83 * shrink;
  return (
    <Canvas>
      {frame < survey + 14 ? (
        <g transform={`translate(${CX} ${(780 - tug) * (1 - shrink) + 764 * shrink}) rotate(${(1 - shrink) * (2 + tug * 0.03)}) scale(${s * (0.84 + 0.04 * arrive)})`}>
          {shrink === 0 ? <path d="M0 -400 V-1300" stroke={GOLD} strokeWidth={10} /> : null}
          <Letter />
          {shrink === 0 ? <g><rect x={-62} y={-436} width={124} height={62} rx={8} fill="#A87416" /><rect x={-62} y={-436} width={124} height={12} rx={6} fill="#FFD67A" /></g> : null}
        </g>
      ) : null}
      {count > 0 ? (
        <>
          <Glow x={CX} y={764} r={760} o={0.12 + 0.014 * count * (0.6 + 0.4 * end)} id="fg" />
          {ENV.map((e, i) => {
            const a = p(show(i), 9);
            if (frame < show(i)) return null;
            const part = gone[i];
            const base = `translate(${e.x} ${e.y}) scale(${0.4 + 0.6 * a})`;
            if (!part || frame < two - 2) return <g key={i} transform={base} opacity={a}><Envelope /></g>;
            return (
              <g key={i} transform={base}>
                <rect x={-EW / 2} y={-EH / 2} width={EW * part} height={EH} rx={5} fill="none" stroke={RED} strokeWidth={4} strokeDasharray="10 9" opacity={lift} />
                {part < 1 ? <g clipPath="url(#keep)"><Envelope /></g> : null}
                <g transform={`translate(0 ${-62 * p(out, 10)})`} opacity={1 - interpolate(lift, [0.3, 0.9], [0, 1], clamp)}>
                  <g clipPath={part < 1 ? 'url(#take)' : undefined}><Envelope fill={red > 0.4 ? RED : PAPER} flap={red > 0.4 ? '#A93420' : '#D8CBAE'} /></g>
                </g>
              </g>
            );
          })}
          <defs>
            <clipPath id="take"><rect x={-EW / 2} y={-EH / 2 - 4} width={EW * 0.73} height={EH + 8} /></clipPath>
            <clipPath id="keep"><rect x={-EW / 2 + EW * 0.73} y={-EH / 2 - 4} width={EW * 0.27} height={EH + 8} /></clipPath>
          </defs>
          {frame < two - 2
            ? <T x={CX} y={388} size={146} font={FONT.display}>{`${count} OFFER${count === 1 ? '' : 'S'} MADE`}</T>
            : <g transform={`translate(${CX} 388) scale(${1.15 - 0.15 * red})`}><T x={0} y={0} size={146} font={FONT.display} fill={RED}>1.73 PULLED</T></g>}
          <g opacity={p(survey + 20, 10)}>
            <T x={CX} y={1174} size={40} fill="#A9ABB6" weight={500} tight>Average per manager, all offers made.</T>
            <T x={CX} y={1226} size={40} fill="#A9ABB6" weight={500} tight>Hart, Bear &amp; Ren, 2024</T>
          </g>
        </>
      ) : null}
    </Canvas>
  );
};

const Payoff = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const secs = at('10'), or = at('or'), yrs = at('10', 2), did = at('Did'), ask = at('ask');
  const HX = CX, HY = 835;
  const sec = Math.floor(interpolate(frame, [secs, or - 6], [1, 10.99], clamp));
  const yr = Math.floor(interpolate(frame, [yrs, did - 6], [1, 10.99], clamp));
  const late = frame >= or + 4, fade = 1 - p(did - 2, 10), pop = p(ask - 3, 10), lit = p(ask - 3, 20);
  return (
    <Camera from={1} to={1.05} origin="48% 40%">
      <Canvas>
        {/* Ten ticks for the seconds. Then ten rings for the years, each wider than the last. */}
        {!late ? Array.from({ length: 10 }, (_, i) => {
          const a = (-162 + i * 16) * (Math.PI / 180), on = i < sec && frame >= secs;
          return <line key={i} x1={HX + 262 * Math.cos(a)} y1={HY + 262 * Math.sin(a)} x2={HX + (on ? 336 : 306) * Math.cos(a)} y2={HY + (on ? 336 : 306) * Math.sin(a)} stroke={on ? GOLD : '#4A4F60'} strokeWidth={on ? 17 : 12} strokeLinecap="round" />;
        }) : Array.from({ length: 10 }, (_, i) => {
          const g = p(interpolate(i, [0, 9], [or + 4, did - 8]), 12);
          return g > 0 ? <circle key={i} cx={HX} cy={HY} r={(190 + i * 28) * (0.85 + 0.15 * g)} fill="none" stroke="#8B8D98" strokeWidth={6} opacity={g * fade * (0.95 - i * 0.055)} /> : null;
        })}
        {lit > 0 ? <Glow x={CX} y={440} r={980} o={0.62 * lit} id="pg" /> : null}
        {/* You */}
        <linearGradient id="torso" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stopColor={NIGHT} /><stop offset="1" stopColor={NIGHT} stopOpacity={0} /></linearGradient>
        <path d={`M148 1262 C156 1106 262 1046 420 1022 L616 1022 C774 1046 880 1106 888 1262Z`} fill="url(#torso)" />
        <path d={`M444 940 H592 V1050 Q518 1100 444 1050Z`} fill="#0A0C12" />
        <ellipse cx={HX} cy={HY} rx={122} ry={150} fill={NIGHT} />
        <path d={`M148 1262 C156 1106 262 1046 420 1022 Q444 1014 444 976`} stroke={GOLD} strokeWidth={6} fill="none" opacity={0.35 + 0.65 * lit} strokeLinecap="round" />
        <path d={`M888 1262 C880 1106 774 1046 616 1022 Q592 1014 592 976`} stroke={GOLD} strokeWidth={6} fill="none" opacity={0.35 + 0.65 * lit} strokeLinecap="round" />
        <path d={`M430 938 A122 150 0 1 1 606 938`} stroke={GOLD} strokeWidth={6} fill="none" opacity={0.35 + 0.65 * lit} strokeLinecap="round" />
        {frame < did
          ? <T x={CX} y={390} size={150} font={FONT.display} fill={late ? '#C6C7CE' : GOLD}>{late ? `YEAR ${yr}` : `${sec} SEC`}</T>
          : null}
        {frame >= ask - 3 ? (
          <g transform={`translate(${CX} 660) scale(${0.3 + 0.7 * pop}) translate(${-CX} -660)`}>
            <path d={bubble(CX, 420, 640, 330, CX - 60, 82, 80)} fill={PAPER} />
            <T x={CX} y={510} size={250} font={FONT.display} fill={INK}>ASK.</T>
          </g>
        ) : null}
        <Thread d={bubble(CX, 420, 640, 330, CX - 60, 82, 80)} from={ask + 4} frames={26} width={15} />
      </Canvas>
    </Camera>
  );
};

export const scenes = { hook: Hook, ask: Ask, sum: Sum, fear: Fear, payoff: Payoff };
