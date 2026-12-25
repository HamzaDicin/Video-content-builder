import type { FC, ReactNode } from 'react';
import { interpolate } from 'remotion';
import { BONE, Camera, Canvas, FONT, GOLD, INK, Thread, useProgress, useScene } from '../../src/house';

/*
 * One gold ribbon runs through the film. It ties the gift, circles the minimum, becomes the road to 2030,
 * the rope the $40 drags down, the line that climbs to $3,795, and finally ties the gift again.
 */
const CX = 518;
const RED = '#B3311D', RED_DARK = '#8A2213', PAPER = '#FBF6EA', PINE = '#2F4A3C';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Fixed 22.36% APR, one month's interest before each payment. Balance after payment n, n = 0 is the start.
const balances = (payment: number) => {
  const out = [1200];
  while (out.at(-1)! > 0) out.push(Math.max(0, out.at(-1)! * (1 + 0.2236 / 12) - payment));
  return out;
};
const SLOW = balances(40), FAST = balances(115);
const MONTHS = SLOW.length - 1, CLEAR = FAST.length - 1; // 45 and 12

type TextProps = { x: number; y: number; size: number; children: ReactNode; font?: string; fill?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number; weight?: number };
const T: FC<TextProps> = ({ x, y, size, children, font = FONT.mono, fill = '#1B1813', anchor = 'middle', opacity = 1, weight }) => (
  <text x={x} y={y} fontSize={size} fontFamily={font} fill={fill} textAnchor={anchor} opacity={opacity} fontWeight={weight ?? (font === FONT.mono ? 600 : 400)}>{children}</text>
);

/** The gift: red paper, gold ribbon, and a price tag hung across the front. */
const Gift: FC<{ sway?: number; children?: ReactNode; lift?: number }> = ({ sway = 0, children, lift = 0 }) => (
  <g>
    <ellipse cx={CX + 10} cy={1228} rx={390} ry={22} fill={INK} opacity={0.2} />
    <polygon points="800,790 880,745 880,1180 800,1225" fill="#6E190D" />
    <rect x={196} y={790} width={604} height={435} fill={RED} />
    {Array.from({ length: 24 }, (_, i) => {
      const col = i % 6, row = Math.floor(i / 6);
      return <circle key={i} cx={245 + col * 102 + (row % 2) * 40} cy={880 + row * 100} r={9} fill={BONE} opacity={0.32} />;
    })}
    <rect x={196} y={790} width={604} height={40} fill={INK} opacity={0.2} />
    <rect x={452} y={790} width={92} height={435} fill={GOLD} />
    <rect x={452} y={790} width={20} height={435} fill="#C98B12" />
    <g transform={`translate(0 ${-lift})`}>
      <polygon points="172,690 250,640 900,640 826,690" fill="#C94230" />
      <polygon points="826,690 900,640 900,745 826,798" fill="#6E190D" />
      <rect x={172} y={690} width={654} height={108} fill={RED_DARK} />
      <rect x={172} y={690} width={654} height={10} fill="#D9604C" />
      <rect x={446} y={690} width={104} height={108} fill={GOLD} />
      <polygon points="446,690 512,640 610,640 550,690" fill="#FFD067" />
      <path d="M500 655 C430 520 270 470 236 552 C212 622 370 668 500 655Z" fill={GOLD} />
      <path d="M500 655 C430 570 320 536 288 572 C272 612 390 650 500 655Z" fill="#B87A0C" />
      <path d="M520 655 C590 520 750 470 784 552 C808 622 650 668 520 655Z" fill={GOLD} />
      <path d="M520 655 C590 570 700 536 732 572 C748 612 630 650 520 655Z" fill="#B87A0C" />
      <path d="M482 660 L400 762 L446 756 L470 798 L516 670Z M538 660 L620 762 L574 756 L552 798 L504 670Z" fill="#E0A021" />
      <rect x={466} y={614} width={88} height={72} rx={22} fill="#FFD067" />
    </g>
    <g transform={`rotate(${sway} 510 650)`}>
      <path d="M510 660 L300 912" stroke="#FFE2A0" strokeWidth={7} fill="none" />
      <path d="M262 870 L816 870 Q836 870 836 890 L836 1130 Q836 1150 816 1150 L262 1150 L200 1080 L200 940Z" fill={INK} opacity={0.28} transform="translate(8 14)" />
      <path d="M262 870 L816 870 Q836 870 836 890 L836 1130 Q836 1150 816 1150 L262 1150 L200 1080 L200 940Z" fill={PAPER} stroke="#CDBE9C" strokeWidth={4} />
      <circle cx={258} cy={1010} r={19} fill={RED_DARK} stroke="#CDBE9C" strokeWidth={6} />
      {children}
    </g>
  </g>
);

const Hook = () => {
  const { at, frame } = useScene();
  const flips = [at('could'), at('be'), at('on'), at('2030')]; // 2027, 2028, 2029, 2030
  const n = flips.slice(1).filter((f) => frame >= f).length;
  const since = frame - (n ? flips[n] : -30);
  const squash = interpolate(since, [0, 5], [0.15, 1], clamp);
  const final = n === 3;
  return (
    <Camera from={1} to={1.05} origin="48% 14%">
      <Canvas>
        <T x={CX} y={350} size={130} font={FONT.display}>STILL PAYING FOR</T>
        <T x={CX} y={488} size={130} font={FONT.display}>CHRISTMAS IN</T>
        <Gift sway={-3 + 3.2 * Math.sin(frame / 11) + (since < 12 ? (12 - since) * 0.25 : 0)}>
          <g transform={`translate(0 ${1010 * (1 - squash)}) scale(1 ${squash})`}>
            <T x={555} y={1098} size={final ? 252 : 232} font={FONT.display} fill={final ? RED : '#1B1813'}>{2027 + n}</T>
          </g>
        </Gift>
      </Canvas>
    </Camera>
  );
};

/** The card statement. `grow` moves attention from the balance to the minimum. */
const Statement: FC<{ balance?: number; apr?: number; min?: number; grow?: number }> = ({ balance = 1, apr = 1, min = 1, grow = 0 }) => (
  <g transform={`rotate(-1.6 ${CX} 600)`}>
    <rect x={126} y={262} width={800} height={740} fill={INK} opacity={0.16} />
    <path d={`M112 240 H912 V970 ${Array.from({ length: 20 }, (_, i) => `L${892 - i * 40} ${i % 2 ? 970 : 988} L${872 - i * 40} 970`).join(' ')} L112 970Z`} fill={PAPER} stroke="#CDBE9C" strokeWidth={3} />
    <rect x={112} y={240} width={800} height={92} fill={PINE} />
    <T x={152} y={302} size={44} fill={PAPER} anchor="start">CARD STATEMENT</T>
    <T x={872} y={302} size={44} fill={PAPER} anchor="end">JAN</T>
    <g opacity={balance * (1 - 0.72 * grow)}>
      <T x={152} y={412} size={42} fill="#7A705D" anchor="start">CHRISTMAS, ALL OF IT</T>
      <T x={152} y={542} size={136} anchor="start" weight={700}>$1,200</T>
    </g>
    <g opacity={apr * (1 - 0.72 * grow)}>
      <T x={152} y={636} size={42} fill="#7A705D" anchor="start">INTEREST RATE</T>
      <T x={872} y={636} size={52} anchor="end">22.36% APR</T>
    </g>
    <path d="M152 680 H872" stroke="#1B1813" strokeWidth={4} strokeDasharray="14 12" opacity={0.5} />
    <g opacity={min}>
      <T x={152} y={738} size={42} fill="#7A705D" anchor="start">MINIMUM PAYMENT</T>
      <T x={152} y={912} size={92 + 72 * grow} anchor="start" weight={700} opacity={Math.min(1, grow * 2)}>$40</T>
    </g>
  </g>
);

const Bill = () => {
  const { at, frame, theme } = useScene();
  const p = useProgress();
  const stamp = at('handled'), s = p(stamp, 7);
  return (
    <Camera from={1} to={1.05} origin="48% 14%">
      <Canvas>
        <Statement balance={p(at('$1,200') - 3, 8)} apr={p(at('22%') - 3, 8)} min={p(at('bill'), 8)} grow={p(at('$40') - 2, 12)} />
        <Thread d="M118 915 C96 810 230 768 370 772 C540 778 570 930 400 962 C290 982 140 975 112 890" from={at('$40') + 4} frames={18} width={11} />
        {frame >= stamp - 1 ? (
          <g transform={`translate(720 856) rotate(-11) scale(${1.7 - 0.7 * s})`} opacity={s}>
            <rect x={-158} y={-62} width={316} height={124} rx={12} fill="none" stroke={PINE} strokeWidth={9} />
            <T x={0} y={32} size={86} font={FONT.display} fill={PINE}>HANDLED</T>
          </g>
        ) : null}
        <g opacity={p(at('about'), 10)}>
          <T x={CX} y={1086} size={40} fill={theme.muted}>Example. Fixed rate, $40 minimum,</T>
          <T x={CX} y={1140} size={40} fill={theme.muted}>no fees or new purchases.</T>
          <T x={CX} y={1194} size={40} fill={theme.muted}>Your card will differ.</T>
        </g>
      </Canvas>
    </Camera>
  );
};

const Split = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const tear = p(at('half'), 14), drop = p(at('interest') - 2, 14), strike = at("isn't");
  const L = 96, R = 940, top = 530, bot = 960, cut = L + (R - L) * (22.36 / 40); // to scale
  const zig = Array.from({ length: 10 }, (_, i) => `${cut + (i % 2 ? 15 : -15)},${top + (i * (bot - top)) / 9}`);
  const whole = 1 - p(at('half'), 6);
  const month = p(at('month'), 10);
  return (
    <Canvas>
      <g opacity={1 - p(at('in') - 2, 6)}>
        <T x={CX} y={400} size={190} font={FONT.display} fill={PINE}>HANDLED</T>
        <Thread d="M190 345 L850 318" from={strike} frames={8} width={20} color={RED} />
      </g>
      <g opacity={month}>
        <T x={CX} y={300} size={44} fill="#7A705D">YOUR FIRST PAYMENT, TO SCALE</T>
        <T x={CX} y={440} size={120} font={FONT.display}>MONTH 1</T>
      </g>
      {/* right piece: what comes off the debt */}
      <g opacity={tear > 0 ? 1 : 0} transform={`translate(${tear * 6} ${-tear * 14}) rotate(${tear * 1.5} ${R} ${top})`}>
        <polygon points={`${zig.join(' ')} ${R},${bot} ${R},${top}`} fill={PINE} />
        <g opacity={tear}>
          <T x={(cut + R) / 2 + 10} y={735} size={84} fill={PAPER} weight={700}>$17.64</T>
          <T x={(cut + R) / 2 + 10} y={812} size={42} fill={PAPER}>OFF THE DEBT</T>
        </g>
      </g>
      {/* left piece: interest, torn off and gone */}
      <g opacity={tear > 0 ? 1 : 0} transform={`translate(${-tear * 8} ${tear * 26 + drop * 190}) rotate(${-tear * 2 - drop * 5} ${L} ${bot})`}>
        <polygon points={`${L},${top} ${zig.join(' ')} ${L},${bot}`} fill={RED} />
        <g opacity={tear}>
          <T x={(L + cut) / 2 - 6} y={750} size={116} fill={PAPER} weight={700}>$22.36</T>
          <T x={(L + cut) / 2 - 6} y={836} size={66} fill={PAPER} font={FONT.display}>INTEREST</T>
        </g>
      </g>
      <g opacity={whole}>
        {tear > 0 ? null : <rect x={L} y={top} width={R - L} height={bot - top} fill={PINE} />}
        <rect x={L + 22} y={top + 22} width={R - L - 44} height={bot - top - 44} fill="none" stroke={PAPER} strokeWidth={5} opacity={0.5} />
        <circle cx={L + 110} cy={745} r={46} fill="none" stroke={PAPER} strokeWidth={5} opacity={0.5} /><circle cx={R - 110} cy={745} r={46} fill="none" stroke={PAPER} strokeWidth={5} opacity={0.5} />
        <T x={CX} y={830} size={250} fill={PAPER} weight={700}>$40</T>
      </g>
      {tear > 0 && frame < at('half') + 18 ? Array.from({ length: 9 }, (_, i) => {
        const f = frame - at('half');
        return <rect key={i} opacity={1 - f / 18} x={cut + (i - 4) * f * 1.6} y={top + 40 * i + f * f * 0.25} width={13} height={9} fill={i % 2 ? RED : PINE} transform={`rotate(${f * 9 + i * 40} ${cut + (i - 4) * f * 1.6} ${top + 40 * i + f * f * 0.25})`} />;
      }) : null}
    </Canvas>
  );
};

const roadX = (t: number) => CX + 318 * Math.sin((t / MONTHS) * 3 * Math.PI);
const roadY = (t: number) => 1190 - (t / MONTHS) * 700;
const ROAD_STEPS = Array.from({ length: 181 }, (_, i) => (i / 180) * MONTHS);
const roadEdge = (side: number) => ROAD_STEPS.map((t) => {
  const dx = roadX(t + 0.1) - roadX(t - 0.1), dy = roadY(t + 0.1) - roadY(t - 0.1), l = Math.hypot(dx, dy), w = 60 - (t / MONTHS) * 32;
  return `${roadX(t) - (dy / l) * w * side},${roadY(t) + (dx / l) * w * side}`;
});
const ROAD = [...roadEdge(1), ...roadEdge(-1).reverse()].join(' ');
const ROAD_LINE = ROAD_STEPS.map((t, i) => `${i ? 'L' : 'M'}${roadX(t)} ${roadY(t)}`).join(' ');

const Tree: FC<{ x: number; y: number; p: number; year: number }> = ({ x, y, p, year }) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={p > 0 ? 1 : 0}>
    <rect x={-9} y={-14} width={18} height={26} fill="#6B4423" />
    <path d="M0 -146 L44 -84 L24 -84 L58 -42 L32 -42 L70 -8 L-70 -8 L-32 -42 L-58 -42 L-24 -84 L-44 -84Z" fill={PINE} />
    <circle cx={0} cy={-146} r={12} fill={GOLD} /><circle cx={-18} cy={-62} r={7} fill={RED} /><circle cx={20} cy={-34} r={7} fill={GOLD} /><circle cx={-30} cy={-22} r={7} fill={GOLD} /><circle cx={14} cy={-88} r={6} fill={RED} />
    <T x={0} y={-172} size={52} weight={700}>{year}</T>
  </g>
);

const Road = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const end = at('2030');
  const go = interpolate(frame, [4, end], [0, 1], clamp);
  const t = go * MONTHS;
  const paid = interpolate(frame, [at('still'), at('one')], [0, MONTHS], clamp);
  const flag = p(at('September'), 12);
  return (
    <Camera from={1.05} to={1} origin="48% 30%">
      <Canvas>
        <polygon points={ROAD} fill="#3B362E" />
        {/* the ribbon is the centre line, unrolled by the gift */}
        <path d={ROAD_LINE} pathLength={1} fill="none" stroke={GOLD} strokeWidth={11} strokeLinecap="round" strokeDasharray="1 1.1" strokeDashoffset={1 - go} />
        {Array.from({ length: Math.floor(paid) }, (_, i) => <circle key={i} cx={roadX(i + 1)} cy={roadY(i + 1)} r={13 - i * 0.12} fill={RED} stroke={PAPER} strokeWidth={3} />)}
        <Tree x={745} y={roadY(12) - 72} p={p(at('three'), 10)} year={2027} />
        <Tree x={205} y={roadY(24) - 62} p={p(at('more'), 10)} year={2028} />
        <Tree x={868} y={roadY(36) - 50} p={p(at('Christmases'), 10)} year={2029} />
        <T x={279} y={1230} size={42} fill="#7A705D" opacity={1 - go * 0.4}>JAN 2027</T>
        <g transform={`translate(${roadX(t)} ${roadY(t) - 6}) scale(${1.15 - 0.5 * go}) rotate(${4 * Math.sin(frame / 3)})`}>
          <rect x={-46} y={-64} width={92} height={72} fill={RED} /><rect x={-54} y={-84} width={108} height={26} fill={RED_DARK} /><rect x={-9} y={-84} width={18} height={92} fill={GOLD} />
          <path d="M0 -84 C-16 -122 -58 -116 -44 -94 C-36 -84 -14 -84 0 -84 C16 -122 58 -116 44 -94 C36 -84 14 -84 0 -84Z" fill={GOLD} stroke="#B87A0C" strokeWidth={4} />
        </g>
        <g opacity={flag} transform={`translate(0 ${(1 - flag) * 40})`}>
          <T x={CX} y={338} size={128} font={FONT.display} fill={RED}>SEPTEMBER 2030</T>
        </g>
        <g opacity={p(at('still'), 8)}>
          <rect x={96} y={1010} width={366} height={160} fill={PAPER} stroke="#CDBE9C" strokeWidth={3} />
          <T x={279} y={1078} size={48} weight={700}>{`${Math.max(1, Math.floor(paid))} × $40`}</T>
          <T x={279} y={1140} size={40} fill={RED}>+$574 interest</T>
        </g>
      </Canvas>
    </Camera>
  );
};

const Pull = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const land = at('trap'), less = at('less'), down = at('down');
  const hit = p(land, 10);
  const wobble = (from: number, a: number) => (frame > from ? a * Math.exp(-(frame - from) / 9) * Math.sin((frame - from) / 2.4) : 0);
  const sag = 40 * hit + 190 * p(less - 2, 12) + 130 * p(down - 3, 9) + wobble(land + 3, 26) + wobble(less + 5, 30) + wobble(down + 4, 34);
  const rope = (x: number) => 520 + sag * Math.max(0, 1 - (Math.hypot(x - CX, 130) - 130) / 490) ** 1.15;
  const word = 'WHAT YOU PAY';
  const spread = sag * 0.05;
  const xs = [136, 219, 288, 348, 400, 438, 512, 586, 640, 694, 762, 830].map((x) => x + Math.sign(x - 512) * spread); // hand-kerned centres
  const wy = rope(CX) + 108 - (1 - hit) * 900;
  return (
    <>
      <Canvas>
        <path d={`M-40 -500 H1120 V1262 ${Array.from({ length: 30 }, (_, i) => `L${1120 - (i + 1) * 39} ${1262 + (i % 2 ? 0 : 16)}`).join(' ')}Z`} fill="#1B1813" />
        {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M96 ${520 + i * 150} H940`} stroke={BONE} strokeWidth={2} opacity={0.12} />)}
        <g opacity={p(at('experiments'), 8)}>
          <T x={CX} y={290} size={42} fill="#B9AE98">EXPERIMENTS: STEWART 2009,</T>
          <T x={CX} y={344} size={42} fill="#B9AE98">SAKAGUCHI ET AL. 2022</T>
        </g>
        {[...word].map((c, i) => {
          const y = rope(xs[i]), a = (Math.atan2(rope(xs[i] + 14) - rope(xs[i] - 14), 28) * 180) / Math.PI;
          return <g key={i} transform={`translate(${xs[i]} ${y - 12}) rotate(${a})`}><T x={0} y={0} size={124} font={FONT.display} fill={BONE}>{c}</T></g>;
        })}
        <path d={Array.from({ length: 57 }, (_, i) => `${i ? 'L' : 'M'}${-20 + i * 20} ${rope(-20 + i * 20)}`).join(' ')} fill="none" stroke={GOLD} strokeWidth={12} />
        {/* the $40 as a cast-iron weight hooked over the ribbon */}
        <g transform={`translate(${CX} ${wy}) rotate(${wobble(land, 5) + wobble(less, 4) + 1.6 * Math.sin(frame / 13)})`}>
          <path d="M-46 0 C-60 -120 60 -120 46 0" fill="none" stroke="#6B645A" strokeWidth={26} />
          <path d="M-104 -8 H104 L150 214 Q152 236 128 236 H-128 Q-152 236 -150 214Z" fill="#4A453D" />
          <path d="M-104 -8 H-62 L-96 236 H-128 Q-152 236 -150 214Z" fill="#8A8172" opacity={0.55} />
          <T x={4} y={130} size={118} fill={frame >= at('minimum') ? GOLD : BONE} weight={700}>$40</T>
          <T x={4} y={196} size={42} fill={BONE}>MINIMUM</T>
        </g>
      </Canvas>
    </>
  );
};

/** One pen stroke of the handwritten "$115". */
const Ink: FC<{ d: string; p: number }> = ({ d, p }) => p > 0 ? <path d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={24} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1.1" strokeDashoffset={1 - p} /> : null;

const Cover = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const w = at('write'), h = at('$115'), m = at('month');
  const note = p(at('cover') - 3, 10);
  const lin = (a: number, b: number) => interpolate(frame, [a, b], [0, 1], clamp);
  const strokes: [string, number, number][] = [
    ['M330 520 C300 470 210 480 214 535 C220 590 332 575 330 635 C326 690 220 690 200 640', w, w + 11],
    ['M268 455 L262 715', w + 12, w + 16],
    ['M410 535 L456 480 L450 690', h - 4, h + 3],
    ['M540 530 L588 476 L582 690', h + 5, h + 11],
    ['M800 480 L696 484 L684 572 C770 540 830 580 812 640 C796 700 710 706 672 660', h + 13, h + 25],
  ];
  const tips = [
    [330, 520, 262, 478, 214, 535, 272, 578, 330, 635, 270, 686, 200, 640], [268, 455, 262, 715],
    [410, 535, 456, 480, 450, 690], [540, 530, 588, 476, 582, 690], [800, 480, 696, 484, 684, 572, 770, 560, 812, 640, 750, 700, 672, 660],
  ];
  const active = Math.max(0, strokes.filter(([, a]) => frame >= a).length - 1);
  const q = lin(strokes[active][1], strokes[active][2]), path = tips[active], stops = path.length / 2;
  const along = (axis: 0 | 1) => interpolate(q, Array.from({ length: stops }, (_, i) => i / (stops - 1)), Array.from({ length: stops }, (_, i) => path[i * 2 + axis]), clamp);
  const penOut = p(m, 10);
  const bx = (i: number) => 104 + i * 64.5;
  const lit = interpolate(frame, [m, at('gone')], [0, 12.99], clamp);
  return (
    <Canvas>
      <g transform="translate(0 -270)">
        <g transform={`rotate(-1.6 ${CX} 600)`}>
          <rect x={92} y={500} width={852} height={580} fill={PAPER} stroke="#CDBE9C" strokeWidth={3} />
          <T x={140} y={610} size={52} fill="#7A705D" anchor="start">MINIMUM PAYMENT</T>
          <T x={CX} y={980} size={300} weight={700}>$40</T>
        </g>
      </g>
      {/* the slip that covers it */}
      <g transform={`translate(${(1 - note) * 1000} ${(1 - note) * 120}) rotate(${2 + (1 - note) * 14} ${CX} 590)`} opacity={note > 0 ? 1 : 0}>
        <rect x={128} y={404} width={788} height={366} fill={INK} opacity={0.2} />
        <path d="M118 388 H904 V730 L878 758 H118Z" fill={GOLD} /><path d="M904 730 L878 758 L872 724Z" fill="#B87A0C" />
        {strokes.map(([d, a, b], i) => <Ink key={i} d={d} p={lin(a, b)} />)}
      </g>
      <g transform={`translate(${along(0) + penOut * 500} ${along(1) + penOut * 300}) rotate(38)`} opacity={note * (1 - penOut)}>
        <path d="M0 0 L-17 -56 H17Z" fill="#8A8172" /><path d="M0 0 V-40" stroke={INK} strokeWidth={3} />
        <rect x={-22} y={-150} width={44} height={96} rx={8} fill={INK} /><rect x={-26} y={-164} width={52} height={16} fill={GOLD} /><rect x={-25} y={-440} width={50} height={278} rx={18} fill={PINE} /><rect x={-14} y={-420} width={9} height={240} fill="#fff" opacity={0.25} />
      </g>
      {/* what is left after each $115 payment, to scale */}
      <g opacity={p(m - 4, 8)}>
        <path d="M96 1160 H940" stroke="#1B1813" strokeWidth={5} />
        {FAST.map((b, i) => {
          const g = Math.min(1, Math.max(0, lit - i + 1)), hh = (b / 1200) * 290 * g;
          return <rect key={i} x={bx(i)} y={1158 - hh} width={48} height={hh} fill={RED} opacity={i === 0 ? 1 : 0.86} />;
        })}
        <T x={96} y={1218} size={42} fill="#7A705D" anchor="start">NOW</T>
        <T x={940} y={1218} size={42} fill="#7A705D" anchor="end">DEC 2027</T>
        <T x={940} y={890} size={42} fill="#7A705D" anchor="end">DEBT LEFT</T>
      </g>
      <g transform={`translate(878 1158) scale(${p(at('gone'), 10)})`}>
        <T x={-10} y={-72} size={130} font={FONT.display} fill={PINE}>$0</T>
      </g>
    </Canvas>
  );
};

const gx = (t: number) => 112 + (t / MONTHS) * 800;
const gy = (v: number) => 1150 - (v / 3795) * 640;
const line = (pts: [number, number][]) => pts.map(([t, v], i) => `${i ? 'L' : 'M'}${gx(t)} ${gy(v)}`).join(' ');
/** The points of a monthly series up to a fractional month. */
const upTo = (vals: number[], t: number, first = 0): [number, number][] => {
  const k = Math.min(Math.floor(t), first + vals.length - 1), f = t - k;
  const pts = Array.from({ length: k - first + 1 }, (_, i): [number, number] => [first + i, vals[i]]);
  const next = vals[k - first + 1];
  if (next !== undefined && f > 0) pts.push([t, vals[k - first] + (next - vals[k - first]) * f]);
  return pts;
};
const SAVED = Array.from({ length: MONTHS - CLEAR + 1 }, (_, i) => i * 115);

const Climb = () => {
  const { at, frame, theme } = useScene();
  const p = useProgress();
  const t = interpolate(frame, [2, at('stop') + 8, at('$115') + 4, at('$3,795') + 8], [0, CLEAR, CLEAR + 0.01, MONTHS], clamp);
  const month = Math.floor(t + 1e-6), saved = Math.max(0, month - CLEAR) * 115;
  const slow = upTo(SLOW, t), fast = upTo(FAST, Math.min(t, CLEAR)), up = t > CLEAR ? upTo(SAVED, t, CLEAR) : [];
  const tip = up.at(-1) ?? fast.at(-1)!, win = p(at('$3,795') + 8, 14);
  const m0 = Math.max(1, month) - 1, date = `${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][m0 % 12]} ${2027 + Math.floor(m0 / 12)}`;
  return (
    <Canvas>
      {[0, 1000, 2000, 3000].map((v) => <path key={v} d={`M112 ${gy(v)} H912`} stroke="#1B1813" strokeWidth={v ? 2 : 5} opacity={v ? 0.16 : 1} />)}
      {SAVED.map((v, i) => i > 0 && t >= CLEAR + i ? <rect key={i} x={gx(CLEAR + i) - 14} y={gy(v)} width={14} height={gy(0) - gy(v)} fill={GOLD} opacity={0.42 + 0.3 * win} /> : null)}
      <path d={line(slow)} fill="none" stroke={RED} strokeWidth={10} strokeLinejoin="round" />
      <path d={line([...fast, ...up])} fill="none" stroke={GOLD} strokeWidth={15} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={gx(tip[0])} cy={gy(tip[1])} r={20 + 8 * win} fill={GOLD} stroke="#1B1813" strokeWidth={6} />
      <T x={112} y={286} size={44} fill={theme.muted} anchor="start">{t > CLEAR ? 'PAID TO YOURSELF' : 'STILL OWED'}</T>
      <g transform={`translate(112 446) scale(${1 + 0.16 * win})`}>
        <T x={0} y={0} size={150} anchor="start" weight={700} fill={t > CLEAR ? '#1B1813' : RED}>{`$${(t > CLEAR ? saved : Math.round(FAST[Math.min(month, CLEAR)])).toLocaleString('en-US')}`}</T>
      </g>
      <T x={112} y={516} size={42} fill={theme.muted} anchor="start" opacity={win}>33 × $115, no growth</T>
      <T x={112} y={1212} size={42} fill={theme.muted} anchor="start" opacity={t > 26 ? 1 : 0}>JAN 2027</T>
      <T x={Math.max(330, gx(t))} y={1212} size={46} anchor="end" weight={700}>{date}</T>
      <g opacity={p(at('$3,795') + 14, 10)}>
        <circle cx={gx(MONTHS)} cy={gy(0)} r={18} fill={RED} stroke={PAPER} strokeWidth={5} />
        <rect x={112} y={640} width={400} height={130} fill={PAPER} stroke={RED} strokeWidth={4} />
        <T x={312} y={694} size={42} fill={RED}>$40 a month</T><T x={312} y={746} size={42} fill={RED}>only now at $0</T>
      </g>
    </Canvas>
  );
};

const Payoff = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const paid = at('yours'), ask = at('number', 2);
  const glow = p(at('pick'), 40), flip = interpolate(frame, [paid - 4, paid, paid + 5], [1, 0.05, 1], clamp);
  const isPaid = frame >= paid;
  const head = 1 - p(ask - 8, 6), q = p(ask - 3, 10);
  return (
    <Camera from={1.05} to={1} origin="48% 14%">
      <Canvas>
        <defs><radialGradient id="dawn"><stop offset="0" stopColor="#FFD067" stopOpacity={0.95} /><stop offset="0.5" stopColor="#F6B94A" stopOpacity={0.4} /><stop offset="1" stopColor="#F6B94A" stopOpacity={0} /></radialGradient></defs>
        <g opacity={glow}>
          {Array.from({ length: 18 }, (_, i) => <polygon key={i} points="0,0 1300,-62 1300,62" fill={GOLD} opacity={0.17} transform={`translate(${CX} 800) rotate(${i * 20 + frame * 0.12})`} />)}
          <circle cx={CX} cy={800} r={760} fill="url(#dawn)" />
        </g>
        <g opacity={head}>
          <T x={CX} y={350} size={130} font={FONT.display}>{isPaid ? 'DONE BY' : 'THE MINIMUM IS'}</T>
          <T x={CX} y={488} size={130} font={FONT.display} fill={isPaid ? PINE : RED}>{isPaid ? 'DECEMBER 2027' : 'THEIR NUMBER'}</T>
        </g>
        <g opacity={q} transform={`translate(0 ${(1 - q) * 40})`}>
          <T x={CX} y={330} size={114} font={FONT.display}>MY NUMBER: $____</T>
          <T x={CX} y={410} size={42} >Always at least the minimum.</T>
        </g>
        <Gift sway={-3 + 2 * Math.sin(frame / 14)}>
          <g transform={`translate(0 ${1010 * (1 - flip)}) scale(1 ${flip})`}>
            <T x={555} y={1098} size={232} font={FONT.display} fill={isPaid ? PINE : RED}>{isPaid ? 'PAID' : '$40'}</T>
          </g>
        </Gift>
      </Canvas>
    </Camera>
  );
};

export const scenes = { hook: Hook, bill: Bill, split: Split, road: Road, pull: Pull, cover: Cover, climb: Climb, payoff: Payoff };
