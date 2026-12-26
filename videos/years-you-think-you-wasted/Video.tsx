import type { FC, ReactNode } from 'react';
import { Easing, interpolate, random, useCurrentFrame } from 'remotion';
import { Canvas, FONT, GOLD, Headline, INK, Label, Reveal, Stage, Thread, useScene } from '../../src/house';
import timing from './timing.json';

/*
 * Fifteen blocks of stone, one for each year. They start as a wall and end as a staircase; only three of them ever move.
 * hook    A tired figure slumped on a wall carved WASTED. The thread finds a staircase hidden in its joints.
 * fear    Close on a phone. A bright young stranger at 25; then the screen goes black and shows your own face.
 * turn    Little companies hire and grow, one shoots up. Stone ages roll past 25 and stop dead on 45.
 * twice   Two stacks of the same blocks, two high and four high.
 * cook    Fifteen years light up over a cook at the stove; then three slabs of what those years taught.
 * payoff  The figure gets up. Three blocks move, the wall is a staircase, and they were already halfway up it.
 *
 * The world is drawn in Setting on the video's own clock, so shots dissolve into each other and nothing blinks at a cut.
 * Scenes hold the type.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const slow = Easing.bezier(0.45, 0, 0.15, 1), out = Easing.bezier(0.16, 1, 0.3, 1);
const ramp = (f: number, from: number, len: number, easing = slow) => interpolate(f, [from, from + len], [0, 1], { ...clamp, easing });
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The video frame on which a word starts. */
const on = (scene: string, word: string, nth = 1) => {
  const hit = timing.scenes.find((s) => s.id === scene)?.words.filter((w) => norm(w.text) === norm(word))[nth - 1];
  if (!hit) throw new Error(`"${word}" is not in ${scene}`);
  return hit.start;
};
const cut = (scene: string) => timing.scenes.find((s) => s.id === scene)!.start;

const DEEP = '#0D1613', COAT = '#6F867C', COAT_DARK = '#45584F', COAT_LIGHT = '#9DB2A7', IVORY = '#EADFC4', ENGRAVE = '#6B4708';
const BW = 216, BH = 130, FLOOR = 1240;

const Text: FC<{ x: number; y: number; size: number; children: ReactNode; fill?: string; font?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number }> = ({ x, y, size, children, fill = IVORY, font = FONT.display, anchor = 'middle', opacity = 1 }) => (
  <text x={x} y={y} fontSize={size} fontFamily={font} fill={fill} textAnchor={anchor} opacity={opacity} fontWeight={font === FONT.mono ? 600 : 400}>{children}</text>
);
/** Letters cut into stone: a lit lower lip, a dark hollow. */
const Carved: FC<{ x: number; y: number; size: number; children: ReactNode; lit?: number; depth?: number; gold?: number }> = ({ x, y, size, children, lit = 0, depth = 4, gold = 0 }) => (
  <g>
    <Text x={x + depth * 0.7} y={y + depth} size={size} fill={lit > 0.5 ? '#FFFBEF' : '#A9BDB2'} opacity={0.75}>{children}</Text>
    <Text x={x} y={y} size={size} fill="#0A110F">{children}</Text>
    {lit > 0 ? <Text x={x} y={y} size={size} fill={ENGRAVE} opacity={lit}>{children}</Text> : null}
    {gold > 0 ? <Text x={x} y={y} size={size} fill={GOLD} opacity={gold}>{children}</Text> : null}
  </g>
);

const Defs: FC = () => (
  <defs>
    <linearGradient id="yStone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5B7067" /><stop offset="0.5" stopColor="#43564E" /><stop offset="1" stopColor="#2C3B35" /></linearGradient>
    <linearGradient id="yLit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FBF3DC" /><stop offset="0.55" stopColor="#E3D3A9" /><stop offset="1" stopColor="#B99B5C" /></linearGradient>
    <linearGradient id="yFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#24332D" /><stop offset="0.35" stopColor="#111C18" /><stop offset="1" stopColor="#0A110F" /></linearGradient>
    <radialGradient id="yGlow"><stop offset="0" stopColor="#FFE2A0" stopOpacity={0.9} /><stop offset="0.35" stopColor={GOLD} stopOpacity={0.42} /><stop offset="1" stopColor={GOLD} stopOpacity={0} /></radialGradient>
    <radialGradient id="yCold"><stop offset="0" stopColor="#B9D6CA" stopOpacity={0.42} /><stop offset="1" stopColor="#B9D6CA" stopOpacity={0} /></radialGradient>
    <linearGradient id="ySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F9C64B" /><stop offset="1" stopColor="#FFF0C4" /></linearGradient>
    <linearGradient id="yCoat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={COAT_DARK} /><stop offset="0.6" stopColor={COAT} /><stop offset="1" stopColor={COAT_LIGHT} /></linearGradient>
  </defs>
);

/** One year: a block of veined stone, cold until it is lit. */
const Block: FC<{ x: number; y: number; w?: number; h?: number; seed: string; lit?: number; children?: ReactNode }> = ({ x, y, w = BW, h = BH, seed, lit = 0, children }) => {
  const r = (k: string) => random(`${seed}${k}`);
  const vein = (k: string) => {
    const y0 = r(`${k}a`) * h, y1 = r(`${k}b`) * h;
    return `M0 ${y0} L${w * 0.28} ${mix(y0, y1, 0.3) + (r(`${k}c`) - 0.5) * h * 0.35} L${w * 0.62} ${mix(y0, y1, 0.65) + (r(`${k}d`) - 0.5) * h * 0.4} L${w} ${y1}`;
  };
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} fill="url(#yStone)" />
      <rect width={w} height={h} fill={r('t') > 0.5 ? '#000' : '#C8DDD2'} opacity={0.03 + 0.09 * r('u')} />
      {lit > 0 ? <rect width={w} height={h} fill="url(#yLit)" opacity={lit} /> : null}
      <path d={vein('p')} fill="none" stroke={lit > 0.5 ? '#A88A4E' : '#B9CFC3'} strokeWidth={2.5} opacity={0.34} />
      <path d={vein('q')} fill="none" stroke={lit > 0.5 ? '#FFFFFF' : '#15201C'} strokeWidth={4} opacity={0.3} />
      <path d={`M0 ${h} V0 H${w} l-9 9 H9 V${h - 9}Z`} fill="#fff" opacity={0.2 + 0.4 * lit} />
      <path d={`M${w} 0 V${h} H0 l9 -9 H${w - 9} V9Z`} fill="#000" opacity={0.42 - 0.14 * lit} />
      {children}
      <rect x={1.5} y={1.5} width={w - 3} height={h - 3} fill="none" stroke="#070D0B" strokeWidth={3} />
    </g>
  );
};

const Floor: FC<{ warm?: number }> = ({ warm = 0 }) => (
  <g>
    <rect x={-20} y={FLOOR} width={1120} height={700} fill="url(#yFloor)" />
    <rect x={-20} y={FLOOR} width={1120} height={5} fill="#9DB2A7" opacity={0.5} />
    <ellipse cx={620} cy={FLOOR + 40} rx={640} ry={130} fill="url(#yGlow)" opacity={0.35 * warm} />
  </g>
);

/* ---- The figure: one body, posed by its joints, so it can get up. Origin: the top of the third column. ---- */
type P = [number, number];
type Pose = { hip: P; neck: P; head: P; kneeF: P; footF: P; kneeB: P; footB: P; elbow: P; hand: P };
const SIT: Pose = { hip: [-78, -42], neck: [-34, -192], head: [28, -212], kneeF: [72, -152], footF: [92, -14], kneeB: [54, -140], footB: [66, -14], elbow: [16, -118], hand: [84, -112] };
const RISE: Pose = { hip: [-46, -128], neck: [16, -246], head: [58, -282], kneeF: [54, -120], footF: [44, -14], kneeB: [22, -106], footB: [0, -14], elbow: [14, -180], hand: [58, -138] };
const STAND: Pose = { hip: [0, -188], neck: [6, -318], head: [22, -366], kneeF: [16, -100], footF: [18, -14], kneeB: [-10, -100], footB: [-22, -14], elbow: [-14, -246], hand: [8, -180] };
const REACH: Pose = { hip: [52, -204], neck: [96, -326], head: [120, -372], kneeF: [148, -238], footF: [166, -144], kneeB: [30, -108], footB: [-18, -14], elbow: [62, -256], hand: [118, -222] };
const move = (p: Pose, dx: number, dy: number) => Object.fromEntries(Object.entries(p).map(([k, [x, y]]) => [k, [x + dx, y + dy]])) as Pose;
const TOP = move(STAND, BW, -BH);
const LOOK: Pose = { ...TOP, head: [TOP.head[0] - 14, TOP.head[1] - 2] };
const pose = (keys: [number, Pose][], f: number): Pose => {
  let i = 0;
  while (i < keys.length - 2 && f >= keys[i + 1][0]) i++;
  const [a, A] = keys[i], [b, B] = keys[Math.min(i + 1, keys.length - 1)];
  const p = b > a ? interpolate(f, [a, b], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) : 0;
  return Object.fromEntries(Object.keys(A).map((k) => { const u = A[k as keyof Pose], v = B[k as keyof Pose]; return [k, [mix(u[0], v[0], p), mix(u[1], v[1], p)]]; })) as Pose;
};
const Figure: FC<{ p: Pose; x: number; y: number; warm?: number; breathe?: number }> = ({ p, x, y, warm = 0, breathe = 0 }) => {
  const limb = (pts: P[], w: number, c: string) => <path d={`M${pts.map((q) => q.join(' ')).join(' L')}`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
  const { hip, neck } = p, head: P = [p.head[0], p.head[1] + breathe];
  const dx = neck[0] - hip[0], dy = neck[1] - hip[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len; // nx,ny points to the front
  const tilt = (Math.atan2(head[0] - neck[0], neck[1] - head[1]) * 180) / Math.PI;
  const shoe = (f: P, c: string) => <path d={`M${f[0] - 17} ${f[1] + 14} v-22 h26 q22 4 27 22Z`} fill={c} />;
  const back = (o: number, u: number): P => [hip[0] + dx * u - nx * o, hip[1] + dy * u - ny * o];
  const upright = interpolate(-dy / len, [0.85, 0.97], [0, 1], clamp);
  const a = back(0, 0.02), b = back(-2, 0.86), m = back(mix(24, 5, upright), 0.55);
  const spine = (shift: number) => `M${a[0] + nx * shift} ${a[1] + ny * shift} Q${m[0] + nx * shift} ${m[1] + ny * shift} ${b[0] + nx * shift} ${b[1] + ny * shift}`;
  const rim = warm > 0.4 ? '#FFDD8A' : '#D5E6DD';
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={(p.footF[0] + p.footB[0]) / 2 - 6} cy={Math.max(p.footB[1], p.footF[1]) + 15} rx={86} ry={9} fill="#050908" opacity={0.6} />
      {limb([hip, p.kneeB, p.footB], 36, '#24322C')}{shoe(p.footB, '#0C1411')}
      {limb([hip, p.kneeF, p.footF], 40, '#374A42')}{shoe(p.footF, '#141E1A')}
      {limb([neck, head], 28, '#B59A84')}
      <path d={spine(0)} fill="none" stroke={COAT_DARK} strokeWidth={80} strokeLinecap="round" />
      <path d={spine(4)} fill="none" stroke={COAT} strokeWidth={70} strokeLinecap="round" />
      <path d={spine(-34)} fill="none" stroke="#B4CABF" strokeWidth={5} strokeLinecap="round" opacity={0.5 * (1 - upright)} />
      <path d={spine(36)} fill="none" stroke={rim} strokeWidth={6} strokeLinecap="round" opacity={upright * (0.3 + 0.7 * warm)} />
      <g transform={`translate(${head[0]} ${head[1]}) rotate(${tilt - 8})`}>
        <path d="M-30 6 Q-34 -40 4 -42 Q36 -40 34 -8 L40 6 L33 10 Q34 36 8 36 Q-22 36 -30 6Z" fill="#C7AB93" />
        <path d="M-36 14 Q-44 -50 4 -52 Q38 -50 38 -20 Q14 -16 2 -24 Q0 4 -14 12 Q-20 26 -28 26Z" fill="#26211E" />
        <path d="M37 -18 Q34 -8 40 6 L33 10 Q34 30 14 36" stroke={rim} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.4 + 0.6 * warm} />
      </g>
      {limb([back(4, 0.86), p.elbow, p.hand], 34, '#1A2622')}{limb([back(4, 0.86), p.elbow, p.hand], 28, '#839B90')}
      <circle cx={p.hand[0]} cy={p.hand[1]} r={14} fill="#C7AB93" />
    </g>
  );
};

/* ---- Shot 1: the wall ---- */
const STAIRS = `M-10 ${FLOOR - BH} H${BW} V${FLOOR - 2 * BH} H${BW * 2} V${FLOOR - 3 * BH} H${BW * 3} V${FLOOR - 4 * BH} H${BW * 4} V${FLOOR - 5 * BH} H1100`;
const cells = Array.from({ length: 15 }, (_, i) => ({ col: i % 5, row: Math.floor(i / 5) })); // row 0 is the bottom course
const Wall: FC<{ f: number }> = ({ f }) => {
  const head = on('hook', 'head'), line = ramp(f, head - 6, 34);
  return (
    <g>
      <ellipse cx={540} cy={680} rx={620} ry={520} fill="url(#yCold)" />
      <ellipse cx={980} cy={640} rx={560} ry={520} fill="url(#yGlow)" opacity={0.6 * line} />
      <Floor warm={line * 0.6} />
      {cells.map(({ col, row }, i) => <Block key={i} x={col * BW} y={FLOOR - (row + 1) * BH} seed={`w${i}`} />)}
      <Carved x={540} y={FLOOR - 43} size={352} depth={7}>WASTED</Carved>
      {/* The joints run through the letters: it is one word cut into fifteen stones. */}
      {[1, 2, 3, 4].map((c) => <path key={c} d={`M${c * BW} ${FLOOR - 3 * BH} V${FLOOR}`} stroke="#070D0B" strokeWidth={6} />)}
      {[1, 2].map((r) => <path key={r} d={`M0 ${FLOOR - r * BH} H1080`} stroke="#070D0B" strokeWidth={6} />)}
      <Figure p={SIT} x={540} y={FLOOR - 3 * BH} breathe={3 * Math.sin(f / 16)} warm={line * 0.8} />
      <Thread d={STAIRS} from={head - 6} frames={34} width={26} color="rgba(242,182,50,.25)" />
      <Thread d={STAIRS} from={head - 6} frames={34} width={11} />
    </g>
  );
};

/* ---- Shot 2: the phone ---- */
const Phone: FC<{ f: number }> = ({ f }) => {
  const c = cut('fear'), hit = on('fear', '25,'), quiet = on('fear', 'quiet.');
  const scroll = ramp(f, c + 10, 18, out), swipe = Math.sin(Math.PI * interpolate(f, [c + 6, c + 26], [0, 1], clamp));
  const dark = ramp(f, on('fear', 'and') + 4, quiet - on('fear', 'and') + 2), pop = 1 + 0.1 * Math.sin(Math.PI * interpolate(f, [hit, hit + 10], [0, 1], clamp));
  const face = ramp(f, quiet - 8, 20);
  return (
    <g>
      <ellipse cx={540} cy={720} rx={760} ry={820} fill="url(#yGlow)" opacity={0.5 * (1 - dark)} />
      <g transform={`rotate(-3 540 720) translate(540 720) scale(${mix(1, 1.05, ramp(f, c, 115, Easing.linear))}) translate(-540 -720)`}>
        {/* palm and wrist behind, fingers over the far edge */}
        <path d="M330 1960 L300 1400 Q250 1200 262 900 L820 860 Q850 1180 800 1400 L830 1960Z" fill="#6A5647" />
        <clipPath id="yScreen"><rect x={274} y={234} width={532} height={992} rx={50} /></clipPath>
        <rect x={254} y={214} width={572} height={1032} rx={70} fill="#070A09" stroke="#7F948A" strokeWidth={5} />
        <g clipPath="url(#yScreen)">
          <rect x={270} y={230} width={540} height={1000} fill="#F6F0E2" />
          <g transform={`translate(0 ${-scroll * 1000})`}>
            <circle cx={336} cy={330} r={34} fill="#B9C6BF" /><rect x={390} y={302} width={210} height={22} rx={11} fill="#B9C6BF" /><rect x={390} y={338} width={130} height={18} rx={9} fill="#D6DDD8" />
            <rect x={274} y={400} width={532} height={560} fill="#9FB4AA" /><path d="M274 960 V800 L420 640 L540 780 L640 680 L806 860 V960Z" fill="#5E766B" /><circle cx={680} cy={520} r={50} fill="#DDE7E1" />
            <rect x={306} y={1000} width={380} height={22} rx={11} fill="#C9D2CC" /><rect x={306} y={1044} width={280} height={22} rx={11} fill="#DDE2DD" />
            <g transform="translate(0 1000)">
              <rect x={270} y={230} width={540} height={1000} fill="url(#ySky)" />
              {Array.from({ length: 16 }, (_, i) => <path key={i} d="M0 0 L-46 -900 L46 -900Z" transform={`translate(540 920) rotate(${i * 22.5 + f * 0.25})`} fill="#fff" opacity={0.24} />)}
              <g transform={`translate(540 500) scale(${pop}) translate(-540 -500)`}><Text x={540} y={548} size={330} fill="#1B1813">25</Text></g>
              <path d="M270 1230 V1090 H430 V1020 H650 V1090 H810 V1230Z" fill="#fff" /><path d="M430 1020 H650 V1036 H430Z" fill={GOLD} />
              {/* arms up, on top of the podium */}
              <g stroke="#1B1813" strokeLinecap="round" fill="none">
                <path d="M540 890 L508 1008 M540 890 L574 1008" strokeWidth={34} /><path d="M540 780 V890" strokeWidth={66} />
                <path d="M518 768 L446 660 M562 768 L634 660" strokeWidth={26} />
              </g><circle cx={540} cy={690} r={38} fill="#1B1813" />
              {Array.from({ length: 34 }, (_, i) => (
                <rect key={i} width={18} height={10} fill={['#C8330F', '#1B1813', '#fff', '#D08A00'][i % 4]}
                  transform={`translate(${290 + random(`cx${i}`) * 500} ${240 + ((random(`cy${i}`) * 940 + f * (3 + 3 * random(`cv${i}`))) % 940)}) rotate(${f * 9 * (random(`cr${i}`) - 0.5) + i * 40})`} />
              ))}
              <path d="M0 12 C-34 -22 -8 -48 0 -22 C8 -48 34 -22 0 12Z" transform={`translate(748 1165) scale(${1.25 * pop})`} fill="#C8330F" />
            </g>
          </g>
          <rect x={270} y={230} width={540} height={1000} fill="#0A100E" opacity={dark} />
          {/* the black mirror */}
          <g opacity={face}>
            <ellipse cx={540} cy={640} rx={330} ry={420} fill="url(#yCold)" opacity={0.7} />
            <path d="M262 1240 Q270 1040 440 990 L470 900 H612 L642 990 Q812 1040 820 1240Z" fill="#3B4D45" />
            <path d="M440 990 Q540 1070 642 990 L656 1012 Q540 1110 424 1012Z" fill="#53685F" />
            <path d="M476 860 H606 V980 Q540 1034 476 980Z" fill="#4E5F57" />
            <path d="M404 660 Q400 480 541 476 Q682 480 678 660 Q676 800 626 868 Q584 914 541 914 Q498 914 456 868 Q406 800 404 660Z" fill="#7C8F86" />
            <path d="M541 476 Q682 480 678 660 Q676 800 626 868 Q584 914 541 914 Q600 800 590 640Z" fill="#56695F" />
            <path d="M392 690 Q374 440 541 426 Q708 440 690 690 Q672 660 664 590 Q600 580 560 540 Q500 590 420 596 Q412 660 392 690Z" fill="#1C2723" />
            <g fill="none" stroke="#1C2723" strokeLinecap="round" strokeWidth={8}>
              <path d="M444 706 Q474 726 508 710 M574 710 Q608 726 638 706" /><path d="M440 654 Q476 642 510 660 M572 660 Q606 642 642 654" strokeWidth={10} />
              <path d="M540 712 Q528 766 524 782 Q540 794 558 784" strokeWidth={6} /><path d="M500 846 Q541 834 582 848" />
              <path d="M452 738 Q476 752 502 740 M580 740 Q606 752 630 738" strokeWidth={4} opacity={0.6} />
            </g>
          </g>
          <path d="M640 230 L806 230 L806 700 L420 1230 L274 1230Z" fill="#fff" opacity={0.05} />
        </g>
        {[[930, 0], [1022, 10], [1112, 6]].map(([y, d], i) => <g key={i}><rect x={772 + d} y={y} width={120} height={78} rx={39} fill="#A98A72" /><rect x={772 + d} y={y + 44} width={110} height={34} rx={17} fill="#7E6452" /></g>)}
        <g transform={`translate(${swipe * 24} ${-swipe * 150})`}>
          <path d="M120 2200 Q130 1290 250 1130 Q330 1062 384 1064 Q426 1070 414 1112 Q350 1160 340 1240 Q330 1500 420 2200Z" fill="#B5957C" />
          <path d="M340 1240 Q350 1160 414 1112 Q420 1090 408 1074 Q330 1110 306 1220 Q290 1500 360 2200 L420 2200 Q330 1500 340 1240Z" fill="#8B6F5B" />
          <path d="M350 1080 Q392 1064 406 1080 Q408 1100 380 1108 Q352 1108 350 1080Z" fill="#D9C0AC" />
        </g>
      </g>
      <rect x={-20} width={1120} height={1920} fill="#050908" opacity={0.45 * dark} />
    </g>
  );
};

/* ---- Shot 3a: companies, counted in people ---- */
const Person: FC<{ x: number; y: number; c: string; p: number }> = ({ x, y, c, p }) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y + (1 - p) * 26}) scale(${0.6 + 0.4 * p})`} opacity={p}><circle cy={-34} r={11} fill={c} /><path d="M-19 0 V-8 Q-18 -22 0 -22 Q18 -22 19 -8 V0Z" fill={c} /></g>
);
const Companies: FC<{ f: number }> = ({ f }) => {
  const c = cut('turn'), fast = on('turn', 'fastest-growing');
  const firms = [{ x: 180, n: 3, s: 34 }, { x: 350, n: 2, s: 44 }, { x: 520, n: 4, s: 26 }, { x: 710, n: 39, s: 1.25 }, { x: 890, n: 3, s: 32 }];
  return (
    <g>
      <ellipse cx={710} cy={620} rx={420} ry={760} fill="url(#yGlow)" opacity={0.55 * ramp(f, fast, 40)} />
      <Floor warm={0.8 * ramp(f, fast, 40)} />
      {firms.map(({ x, n, s }, k) => {
        const star = k === 3, begin = star ? fast - 4 : c + 6;
        return (
          <g key={k}>
            <rect x={x - 76} y={1130} width={152} height={110} fill={star ? '#D8C28C' : '#3B4D45'} /><rect x={x - 60} y={1172} width={56} height={44} fill={star ? '#FFF3CF' : '#1A2622'} /><rect x={x + 14} y={1166} width={44} height={74} fill="#16211D" />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M${x - 84 + i * 42} 1118 h42 v26 q-21 20 -42 0Z`} fill={i % 2 ? (star ? '#FFF3CF' : '#879B91') : star ? '#B4530F' : '#596E64'} />)}
            {Array.from({ length: n }, (_, i) => <Person key={i} x={x - 48 + (i % 3) * 48} y={1106 - Math.floor(i / 3) * 62} c={star ? GOLD : '#8FA59A'} p={ramp(f, begin + i * s, 7, out)} />)}
          </g>
        );
      })}
    </g>
  );
};

/* ---- Shot 3b: the ages roll by ---- */
const Ages: FC<{ f: number }> = ({ f }) => {
  const start = on('turn', 'Their'), land = on('turn', '45,');
  const age = interpolate(f, [start + 2, land + 4], [25, 45], { ...clamp, easing: Easing.bezier(0.5, 0, 0.12, 1) });
  const w = 700, y = 420, h = 600, lit = ramp(f, land, 8), jolt = 9 * Math.exp(-Math.max(0, f - land - 1) / 4) * Math.sin(Math.max(0, f - land - 1) * 1.3);
  const push = mix(1, 1.05, ramp(f, land, 60, Easing.linear));
  return (
    <g>
      <ellipse cx={540} cy={720} rx={800} ry={640} fill="url(#yGlow)" opacity={0.75 * lit} />
      <g transform={`translate(540 ${720 + jolt}) scale(${push}) translate(-540 -720)`}>
        {Array.from({ length: 23 }, (_, i) => 25 + i).filter((n) => Math.abs(n - age) < 1.6).map((n) => (
          <Block key={n} x={540 - w / 2 + (n - age) * w} y={y} w={w} h={h} seed={`age${n}`} lit={n === 45 ? lit : 0}>
            <Carved x={w / 2} y={h / 2 + 190} size={510} depth={8} lit={n === 45 ? lit : 0}>{n}</Carved>
          </Block>
        ))}
      </g>
      <path d={`M540 ${y - 24} l-20 -28 h40Z`} fill={GOLD} />
      <Thread d={`M190 ${y + h + 48} H890`} from={land + 2} frames={18} width={12} />
    </g>
  );
};

/* ---- Shot 4: twice, to scale: two blocks against four ---- */
const Stacks: FC<{ f: number }> = ({ f }) => {
  const c = cut('twice'), third = on('twice', 'about'), fourth = on('twice', 'twice'), base = 1110, h = 170, w = 300;
  const fall = (at: number) => interpolate(f, [at - 7, at], [-900, 0], { ...clamp, easing: Easing.in(Easing.quad) });
  const lit = ramp(f, on('twice', 'knew'), 12);
  const thud = (at: number) => (f > at ? 8 * Math.exp(-(f - at) / 3) : 0);
  return (
    <g transform={`translate(0 ${thud(third) + thud(fourth)})`}>
      <ellipse cx={760} cy={760} rx={520} ry={620} fill="url(#yGlow)" opacity={0.6 * ramp(f, fourth, 14)} />
      <rect x={-20} y={base} width={1120} height={850} fill="url(#yFloor)" /><rect x={-20} y={base} width={1120} height={5} fill="#9DB2A7" opacity={0.5} />
      {[0, 1].map((i) => <Block key={i} x={110} y={base - (i + 1) * h} w={w} h={h} seed={`L${i}`} />)}
      {[0, 1].map((i) => <Block key={i} x={600} y={base - (i + 1) * h} w={w} h={h} seed={`R${i}`} lit={lit} />)}
      {f >= third - 7 ? <Block x={600} y={base - 3 * h + fall(third)} w={w} h={h} seed="R2" lit={1} /> : null}
      {f >= fourth - 7 ? <Block x={600} y={base - 4 * h + fall(fourth)} w={w} h={h} seed="R3" lit={1} /> : null}
      <Thread d={`M96 ${base - 2 * h} H930`} from={c + 14} frames={24} width={9} />
      <Thread d={`M570 ${base - 2 * h} V${base - 4 * h}`} from={fourth} frames={14} width={9} />
      <Thread d={`M555 ${base - 4 * h} H930`} from={fourth + 10} frames={12} width={9} />
    </g>
  );
};

/* ---- Shot 5a: the cook under fifteen years ---- */
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
const Cook: FC<{ f: number }> = ({ f }) => {
  const count = on('cook', '15'), end = on('cook', 'kitchens.'), flare = ramp(f, on('cook', 'cook.') - 4, 6, out) * (1 - 0.45 * ramp(f, on('cook', 'cook.') + 8, 24));
  const toss = Math.max(0, Math.sin((f - cut('cook')) / 9)), warm = 0.4 + 0.6 * flare, py = 1120 - toss * 24;
  return (
    <g>
      <ellipse cx={380} cy={1000} rx={640} ry={560} fill="url(#yGlow)" opacity={0.7 * warm} />
      {ROMAN.map((n, i) => {
        const lit = ramp(f, count + (i * (end - count)) / 14, 7);
        return <Block key={n} x={(i % 5) * BW} y={240 + Math.floor(i / 5) * BH} seed={`c${i}`} lit={lit}><Carved x={BW / 2} y={92} size={78} depth={3} lit={lit}>{n}</Carved></Block>;
      })}
      <rect x={-20} y={630} width={1120} height={18} fill="#070D0B" />
      <g transform={`rotate(${-1.5 + toss * 2} 590 1240)`}>
        {/* jacket, neckerchief, apron */}
        <path d="M400 1250 Q396 960 480 918 L560 892 H640 L722 918 Q806 960 806 1250Z" fill="#D9DED6" />
        <path d="M640 892 L722 918 Q806 960 806 1250 H690 Q720 1040 640 892Z" fill="#8FA39A" />
        <path d="M480 918 Q420 950 408 1100 L402 1250 H436 Q440 1040 480 918Z" fill="#FFE7B4" opacity={warm} />
        {[980, 1040].map((y) => [566, 634].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r={8} fill="#22332D" />))}
        <path d="M600 910 V1080" stroke="#7C8F86" strokeWidth={4} /><path d="M470 1080 H730 V1250 H470Z" fill="#22332D" />
        <path d="M552 884 Q600 936 648 884 L656 916 Q600 962 544 916Z" fill="#B4530F" />
        {/* head bent to the pan */}
        <g transform="rotate(-9 600 880)">
          <path d="M566 850 H634 V902 Q600 924 566 902Z" fill="#A98A72" />
          <path d="M538 800 Q534 742 600 742 Q666 742 662 800 Q660 884 600 890 Q540 884 538 800Z" fill="#C7AB93" />
          <path d="M600 742 Q666 742 662 800 Q660 884 600 890 Q640 830 626 748Z" fill="#8B6F5B" />
          <path d="M532 806 Q524 756 540 744 H660 Q676 756 668 806 Q656 790 654 768 H546 Q544 790 532 806Z" fill="#26211E" />
          <path d="M536 760 V716 Q500 700 516 672 Q536 648 562 662 Q600 632 638 662 Q664 648 684 672 Q700 700 664 716 V760Z" fill="#F3ECDD" />
          <path d="M638 662 Q664 648 684 672 Q700 700 664 716 V760 H630 Q650 700 638 662Z" fill="#A9BAB1" /><path d="M536 734 H664" stroke="#8FA39A" strokeWidth={5} />
          <path d="M560 812 q12 8 24 0 M612 812 q12 8 24 0 M584 862 q16 6 30 0" stroke="#3B2B22" strokeWidth={6} fill="none" strokeLinecap="round" />
        </g>
      </g>
      {/* flame, pan, arm */}
      {[-90, -40, 14, 66].map((dx, i) => {
        const h = (60 + 210 * flare) * (0.75 + 0.25 * Math.sin(f / 2.4 + i * 1.9)) * (i % 3 ? 1.15 : 0.8);
        return <g key={i} transform={`translate(${250 + dx} ${py})`}><path d={`M-40 0 Q-46 ${-h * 0.5} ${8 * Math.sin(f / 3 + i)} ${-h} Q46 ${-h * 0.5} 40 0Z`} fill="#F07A26" opacity={0.9} /><path d={`M-20 0 Q-24 ${-h * 0.32} 0 ${-h * 0.62} Q24 ${-h * 0.32} 20 0Z`} fill="#FFE08A" /></g>;
      })}
      <path d={`M100 ${py - 8} Q110 ${py + 62} 170 ${py + 62} H330 Q390 ${py + 62} 400 ${py - 8}Z`} fill="#0A100E" /><path d={`M100 ${py - 8} H400`} stroke="#8FA39A" strokeWidth={9} strokeLinecap="round" />
      <path d={`M396 ${py + 8} L540 ${py - 14}`} stroke="#1A2622" strokeWidth={24} strokeLinecap="round" />
      <path d={`M446 990 Q420 1090 498 ${py - 14}`} stroke="#8FA39A" strokeWidth={76} strokeLinecap="round" fill="none" /><path d={`M440 990 Q414 1084 484 ${py - 18}`} stroke="#E9ECE4" strokeWidth={58} strokeLinecap="round" fill="none" />
      <circle cx={512} cy={py - 10} r={32} fill="#C7AB93" />
      <rect x={-20} y={1196} width={1120} height={760} fill="#111B17" /><rect x={-20} y={1190} width={1120} height={14} fill="#A9BAB1" />
      {[150, 350].map((x) => <g key={x}><circle cx={x} cy={1250} r={24} fill="#2C3B35" stroke="#7F948A" strokeWidth={4} /><path d={`M${x} 1250 V1232`} stroke={GOLD} strokeWidth={5} /></g>)}
    </g>
  );
};

/* ---- Shot 5b: what the years taught, three slabs ---- */
const Crate = <g>
  {[[-62, '#C8542B'], [-8, '#8FA83E'], [52, '#C8542B']].map(([x, c]) => <g key={x}><circle cx={Number(x)} cy={-34} r={36} fill={String(c)} /><path d={`M${x} -68 q4 -18 18 -20`} stroke="#3D5A2A" strokeWidth={8} fill="none" strokeLinecap="round" /></g>)}
  {[-18, 22, 62].map((y) => <rect key={y} x={-112} y={y} width={224} height={32} rx={3} fill="#A06D33" stroke="#5A3A15" strokeWidth={4} />)}
  <path d="M-98 -24 V98 M98 -24 V98" stroke="#7B4F20" strokeWidth={20} />
</g>;
const Tickets = <g>
  <rect x={-122} y={-92} width={244} height={20} rx={6} fill="#5B7067" stroke="#1A2622" strokeWidth={4} />
  {[[-80, 128, -3], [0, 168, 2], [80, 112, -2]].map(([x, h, r]) => <g key={x} transform={`translate(${x} -80) rotate(${r})`}><path d={`M-34 0 H34 V${h} l-11 -9 -11 9 -12 -9 -12 9 -11 -9 -11 9Z`} fill="#FFFDF4" stroke="#5A3A15" strokeWidth={4} />{[30, 50, 70].map((y) => <path key={y} d={`M-22 ${y} H${y === 50 ? 8 : 20}`} stroke="#4A3A20" strokeWidth={6} />)}</g>)}
</g>;
const Plate = <g>
  <g transform="translate(-10 4) rotate(-6)"><path d="M0 -92 A92 92 0 1 0 -8 92 L10 40 L-14 8 L12 -36Z" fill="#FFFDF4" stroke="#5A3A15" strokeWidth={5} strokeLinejoin="round" /><path d="M-8 -56 A56 56 0 0 0 -6 58" fill="none" stroke="#B9A67C" strokeWidth={5} /></g>
  <g transform="translate(18 0) rotate(9)"><path d="M0 -92 A92 92 0 0 1 -8 92 L10 40 L-14 8 L12 -36Z" fill="#FFFDF4" stroke="#5A3A15" strokeWidth={5} strokeLinejoin="round" /><path d="M22 -52 A56 56 0 0 1 16 54" fill="none" stroke="#B9A67C" strokeWidth={5} /></g>
</g>;
const LESSONS: [string, string, ReactNode, string, string][] = [['suppliers.', 'who', Crate, 'WHO TO', 'TRUST'], ['rush.', 'how', Tickets, 'HOW TO', 'STAY CALM'], ['mistakes.', 'what', Plate, 'WHAT NOT', 'TO REPEAT']];
const Lessons: FC<{ f: number }> = ({ f }) => (
  <g>
    <ellipse cx={540} cy={720} rx={760} ry={760} fill="url(#yGlow)" opacity={0.2 + 0.4 * ramp(f, on('cook', 'suppliers.'), 80)} />
    {LESSONS.map(([word, k, icon, a, b], i) => {
      const at = on('cook', word) - 2, lit = ramp(f, at, 7), press = 1 + 0.035 * Math.sin(Math.PI * interpolate(f, [at, at + 9], [0, 1], clamp));
      const y = 240 + i * 336;
      return (
        <g key={k} transform={`translate(518 ${y + 158}) scale(${press}) translate(-518 ${-y - 158})`}>
          <Block x={96} y={y} w={844} h={316} seed={`les${i}`} lit={lit}>
            <g transform="translate(178 160)"><g opacity={lit} transform={`scale(${0.86 + 0.22 * lit})`}>{icon}</g></g>
            <g opacity={lit}><Text x={346} y={146} size={112} anchor="start" fill="#1B1813">{a}</Text><Text x={346} y={268} size={112} anchor="start" fill="#8A4A06">{b}</Text></g>
            {lit < 1 ? <g opacity={1 - lit}><Carved x={422} y={214} size={150} depth={5}>{ROMAN[i * 5 + 4]}</Carved></g> : null}
          </Block>
        </g>
      );
    })}
  </g>
);

/* ---- Shot 6: three blocks move and the wall is a staircase ---- */
const Stairs: FC<{ f: number }> = ({ f }) => {
  const c = cut('payoff'), learn = on('payoff', 'learning.'), what = on('payoff', 'What');
  const begin = on('payoff', 'behind.') - 4, dawn = ramp(f, c, 110, Easing.linear);
  // Bottom to top in each finished column: 1, 2, 3, 4, 5 blocks.
  const slots = [0, 1, 2, 3, 4].flatMap((col) => Array.from({ length: col + 1 }, (_, row) => ({ col, row })));
  const from = (col: number, row: number) => col === 3 && row === 3 ? { col: 1, row: 2, d: 0, arc: 210 } : col === 4 && row === 3 ? { col: 0, row: 2, d: 10, arc: 330 } : col === 4 && row === 4 ? { col: 0, row: 1, d: 20, arc: 430 } : null;
  const place = ({ col, row }: { col: number; row: number }) => {
    const a = from(col, row);
    if (!a) return { x: col * BW, y: FLOOR - (row + 1) * BH, moving: false };
    const p = ramp(f, begin + a.d, 36, slow);
    // Out over the figure's head and down into place.
    return { x: mix(a.col, col, p) * BW, y: FLOOR - (mix(a.row, row, p) + 1) * BH - Math.sin(Math.PI * p) * a.arc, moving: true };
  };
  const P = pose([[c + 4, SIT], [c + 22, RISE], [c + 40, STAND], [what, STAND], [what + 22, REACH], [what + 48, TOP], [what + 62, TOP], [what + 80, LOOK]], f);
  // The trailing foot swings up and over the edge of the step.
  const swing = Math.sin(Math.PI * interpolate(f, [what + 22, what + 48], [0, 1], clamp));
  P.footB = [P.footB[0] - swing * 34, P.footB[1] - swing * 78]; P.kneeB = [P.kneeB[0] + swing * 22, P.kneeB[1] - swing * 44];
  const drawn = slots.map((s, i) => ({ ...place(s), i }));
  return (
    <g>
      <ellipse cx={900} cy={mix(760, 440, dawn)} rx={mix(700, 1150, dawn)} ry={mix(700, 1150, dawn)} fill="url(#yGlow)" opacity={mix(0.55, 1, dawn)} />
      <circle cx={900} cy={mix(860, 400, dawn)} r={104} fill="#FFE9B5" opacity={0.95 * dawn} />
      <g opacity={0.14 * ramp(f, learn, 30)}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0 L-60 -1600 L60 -1600Z" transform={`translate(900 ${mix(860, 400, dawn)}) rotate(${i * 30 + f * 0.12})`} fill="#FFE9B5" />)}</g>
      <Floor warm={1} />
      {drawn.sort((a, b) => Number(a.moving) - Number(b.moving)).map(({ x, y, i }) => <Block key={i} x={x} y={y} seed={`s${i}`} lit={1}><Carved x={BW / 2} y={92} size={78} depth={3} lit={1}>{ROMAN[i]}</Carved></Block>)}
      <Thread d={STAIRS} from={learn - 2} frames={34} width={12} color="#B87A08" />
      <Thread d={STAIRS} from={learn - 2} frames={34} width={7} color="#FFD36B" />
      <Figure p={P} x={540} y={FLOOR - 3 * BH} warm={1} breathe={2 * Math.sin(f / 16)} />
    </g>
  );
};

/* ---- The film: each shot dissolves into the next over the same dark stone ---- */
const SHOTS: [FC<{ f: number }>, number, number][] = [
  [Wall, 0, 0], [Phone, cut('fear'), 10], [Companies, cut('turn'), 10], [Ages, on('turn', 'Their') - 4, 8],
  [Stacks, cut('twice'), 10], [Cook, cut('cook'), 10], [Lessons, on('cook', 'The') - 5, 8], [Stairs, cut('payoff') - 3, 10],
];
export const Setting: FC = () => {
  const f = useCurrentFrame();
  return (
    <Canvas>
      <Defs />
      <rect x={-20} width={1120} height={1920} fill={DEEP} opacity={0.5} />
      {SHOTS.map(([Shot, from, fade], i) => {
        const next = SHOTS[i + 1], a = fade ? ramp(f, from, fade, Easing.linear) : 1, z = next ? 1 - ramp(f, next[1], next[2], Easing.linear) : 1;
        return f < from || a * z <= 0 ? null : <g key={i} opacity={Math.min(a, z)}><Shot f={f} /></g>;
      })}
    </Canvas>
  );
};

/* ---- Type ---- */
const shade = { textShadow: `0 4px 26px ${INK}` };
const Hook = () => {
  const { at, duration } = useScene();
  const turn = at('might');
  return (
    <>
      <Stage align="top"><Reveal from={-30} until={turn}><Headline size={128} style={shade} lines={[['The years', -30], ['you think you', -30]]} /></Reveal></Stage>
      <Stage align="top"><Reveal from={turn} until={duration} y={0}><Headline size={128} style={shade} lines={[['might be your', turn], ['*head start*', at('head') - 2]]} /></Reveal></Stage>
    </>
  );
};
const Fear = () => null;
const Turn = () => {
  const { at, duration } = useScene();
  const swap = at('Their') - 2, land = at('45');
  return (
    <>
      <Stage align="top"><Reveal from={at('fastest-growing') + 4} until={swap}><Headline size={88} style={shade} lines={[['Hiring', at('fastest-growing') + 4], ['*fastest*', at('fastest-growing') + 9]]} /></Reveal></Stage>
      <Stage align="top"><Reveal from={swap + 4} until={duration}><Headline size={92} align="center" style={shade} lines={[['Age they started', swap + 4]]} /></Reveal></Stage>
      <Stage align="bottom"><Reveal from={land + 12} until={duration}><Label style={{ textAlign: 'center' }}>Average founder age<br />Azoulay et al., 2020</Label></Reveal></Stage>
    </>
  );
};
const Twice = () => {
  const { at, duration, theme } = useScene();
  const hit = at('about');
  return (
    <>
      <Stage align="top"><Reveal from={4} until={hit - 2}><Headline size={92} style={shade} lines={[['Odds of', 4], ['building one', 8]]} /></Reveal></Stage>
      <Stage align="top"><Reveal from={hit} until={duration} y={0}><Headline size={92} style={shade} lines={[['about', hit]]} /><Headline size={192} style={{ ...shade, marginTop: -16 }} lines={[['*twice*', at('twice')]]} /></Reveal></Stage>
      <Stage align="bottom" style={{ top: 0, height: 1246 }}>
        <Reveal from={6} until={duration}><div style={{ display: 'flex' }}>
          <Label color={theme.fg} style={{ width: 330, textAlign: 'center' }}>New to the<br />industry</Label>
          <Label color={theme.accent} style={{ width: 340, marginLeft: 150, textAlign: 'center' }}>3+ years<br />in it</Label>
        </div></Reveal>
      </Stage>
      <div style={{ position: 'absolute', left: 96, top: 640 }}><Reveal from={at('likely')} until={duration}><Label>A link, not<br />a guarantee</Label></Reveal></div>
    </>
  );
};
const CookType = () => null;
const Payoff = () => {
  const { at } = useScene();
  const t = at('learning');
  return <Stage align="top"><Headline size={132} style={shade} lines={[['Not', t + 4], ['*wasted*', t + 10]]} /></Stage>;
};

export const scenes = { hook: Hook, fear: Fear, turn: Turn, twice: Twice, cook: CookType, payoff: Payoff };
