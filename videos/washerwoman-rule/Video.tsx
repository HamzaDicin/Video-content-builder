import type { FC, ReactNode } from 'react';
import { Easing, interpolate, random } from 'remotion';
import { Camera, Canvas, FONT, GOLD, Headline, Label, Reveal, Thread, useProgress, useScene } from '../../src/house';

/*
 * One gold clothesline runs through the film while the sun comes up behind it.
 * hook    She pins a sheet to the line. The wind crosses it: 75 years becomes $150,000.
 * who     The line runs away across her yard; then close on the apron pocket she was paid into.
 * rule    A jar. Money drops in. A hand comes for it, stops, goes back, and the line ties the lid. Suns pass, it fills.
 * turn    Shirts on the line become graduation gowns.
 * payoff  One small jar in a big morning, tied shut. The sheet blows back in with a blank for a name.
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const NAVY = '#1D2547', EARTH = '#12132A', COTTON = '#FBF3E2', SKIN = '#6E422C', SKIN_DARK = '#472818', SKIN_LIGHT = '#94603F';

type TextProps = { x: number; y: number; size: number; children: ReactNode; font?: string; fill?: string; anchor?: 'start' | 'middle' | 'end'; opacity?: number };
const T: FC<TextProps> = ({ x, y, size, children, font = FONT.mono, fill = NAVY, anchor = 'middle', opacity = 1 }) => (
  <text x={x} y={y} fontSize={size} fontFamily={font} fill={fill} textAnchor={anchor} opacity={opacity} fontWeight={font === FONT.mono ? 600 : 400} fontStyle={font === FONT.serif ? 'italic' : undefined}>{children}</text>
);

/** Low fields and a treeline, so the backdrop's peaks sit far behind a flat Southern yard. */
const Ground: FC<{ y?: number }> = ({ y = 1170 }) => (
  <g>
    <path d={`M-200 ${y + 20} ${Array.from({ length: 72 }, (_, i) => {
      const x = -200 + i * 21, r = 16 + 40 * random(`tree${i}`) * (0.55 + 0.45 * Math.sin(i / 5));
      return `Q${x + 10} ${y - r * 1.7} ${x + 21} ${y + 4 - r * 0.25}`;
    }).join(' ')} V2300 H-200Z`} fill="#241F42" />
    <path d={`M-200 ${y + 34} Q300 ${y - 4} 640 ${y + 22} T1300 ${y + 12} V2300 H-200Z`} fill={EARTH} />
    {Array.from({ length: 46 }, (_, i) => {
      const x = random(`gx${i}`) * 1080, gy = y + 40 + random(`gy${i}`) * 90;
      return <path key={i} d={`M${x} ${gy} q-3 -14 -9 -20 M${x} ${gy} q2 -18 8 -26`} stroke="#3B3560" strokeWidth={3} fill="none" />;
    })}
  </g>
);

/** Cloth hung from its top edge: thin strips stretched and shaded by a travelling wave. `children(x)` picks what is printed at that x. */
const Cloth: FC<{ id: string; x: number; y: number; w: number; h: number; t: number; amp: number; fold?: number; children: (x: number) => ReactNode }> = ({ id, x, y, w, h, t, amp, fold = -999, children }) => {
  const step = 4, n = Math.ceil(w / step);
  return (
    <g>
      <defs><linearGradient id={`${id}-fall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={NAVY} stopOpacity={0.25} /><stop offset="0.12" stopColor={NAVY} stopOpacity={0.45} /><stop offset="1" stopColor={NAVY} /></linearGradient>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFDF6" /><stop offset="0.6" stopColor={COTTON} /><stop offset="1" stopColor="#FFD9A0" /></linearGradient></defs>
      {Array.from({ length: n }, (_, i) => {
        const sx = x + i * step, ph = (i / n) * Math.PI * 3.1 - t;
        const near = Math.exp(-(((sx - fold) / 75) ** 2));
        const s = 1 + (amp * (Math.sin(ph) + 0.35 * Math.sin(ph * 2.3 + 1)) - near * 95) / h;
        const dark = Math.max(0, Math.cos(ph)) * 0.2 + Math.max(0, Math.cos(ph * 2.3 + 1)) * 0.07 + near * 0.4 * (sx < fold ? 1 : 0.35);
        return (
          <g key={i}>
            <clipPath id={`${id}-${i}`}><rect x={sx} y={y - 4} width={Math.min(step + 4, x + w - sx)} height={h + 8} /></clipPath>
            <g transform={`translate(0 ${y}) scale(1 ${s}) translate(0 ${-y})`}>
              <g clipPath={`url(#${id}-${i})`}>
                <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-sun)`} />
                <rect x={x} y={y + h - 26} width={w} height={3} fill={NAVY} opacity={0.18} />
                {children(sx)}
                <rect x={sx} y={y} width={step + 4} height={h} fill={`url(#${id}-fall)`} opacity={dark} />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
};

const Peg: FC<{ x: number; y: number; p?: number; s?: number }> = ({ x, y, p = 1, s = 1 }) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y - (1 - p) * 90}) scale(${s})`} opacity={Math.min(1, p * 2)}>
    <path d="M-11 -34 Q-11 -42 0 -42 Q11 -42 11 -34 L13 44 L4 44 L1 6 L-1 6 L-4 44 L-13 44Z" fill="#C08A4E" stroke="#7A4F26" strokeWidth={3} strokeLinejoin="round" />
    <path d="M-12 -10 H12 M-12 -3 H12" stroke="#E9DCC2" strokeWidth={4} />
  </g>
);

/** Four fingers folded over the line from behind the sheet. */
const Grip: FC<{ x: number; y: number; flip?: boolean }> = ({ x, y, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <path d="M-66 18 Q-70 -34 -20 -40 L40 -36 Q74 -28 70 14Z" fill={SKIN_DARK} />
    {[[-48, 66], [-15, 82], [18, 80], [50, 60]].map(([fx, len], i) => (
      <g key={i} transform={`translate(${fx} ${-20 + Math.abs(i - 1.5) * 4}) rotate(${(i - 1.5) * -3})`}>
        <rect x={-13} y={4} width={32} height={len + 6} rx={16} fill={NAVY} opacity={0.22} />
        <rect x={-16} y={-8} width={32} height={len} rx={16} fill={SKIN} />
        <rect x={-11} y={-2} width={9} height={len - 26} rx={5} fill={SKIN_LIGHT} opacity={0.75} />
        <path d="M-10 26 q10 5 20 0 M-9 33 q9 4 18 0" stroke={SKIN_DARK} strokeWidth={3} fill="none" opacity={0.8} />
        <rect x={-9} y={len - 30} width={18} height={18} rx={8} fill="#C99A7C" />
      </g>
    ))}
  </g>
);

/** Dress hem and shoes, seen under the sheet she is standing behind. */
const Feet: FC = () => (
  <g>
    <ellipse cx={520} cy={1222} rx={210} ry={16} fill="#090A18" />
    <path d="M462 1100 L470 1190 M578 1100 L570 1190" stroke={SKIN} strokeWidth={44} strokeLinecap="round" /><path d="M474 1100 L480 1180 M590 1100 L582 1180" stroke={SKIN_DARK} strokeWidth={14} />
    <path d="M440 1222 Q436 1174 474 1176 Q506 1178 500 1222Z M540 1222 Q534 1178 566 1176 Q604 1174 600 1222Z" fill="#33231E" />
    <path d="M452 1192 H494 M546 1192 H588" stroke="#7D5B45" strokeWidth={5} />
    <path d="M372 940 H668 L700 1108 Q520 1136 340 1108Z" fill="#7A4468" />
    <path d="M430 940 L410 1118 M520 940 V1124 M610 940 L632 1118" stroke="#5A2F50" strokeWidth={8} fill="none" />
    <path d="M342 1096 Q520 1124 698 1096" stroke="#C78AA8" strokeWidth={5} fill="none" />
  </g>
);

const LINE_Y = 340;
const Hook = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const gust = at('Then'), land = at('$150,000');
  const wipe = interpolate(frame, [land - 16, land + 10], [-250, 1200], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const wind = interpolate(frame, [gust, land, land + 24], [0, 1, 0.25], clamp);
  const go = p(gust - 18, 14);
  const pop = interpolate(frame, [at('75') - 1, at('75') + 4, at('75') + 14], [1, 1.07, 1], clamp);
  return (
    <Camera from={1} to={1.04} origin="48% 40%">
      <Canvas>
        <g opacity={1 - go}><Feet /></g>
        <path d={`M-40 ${LINE_Y - 30} Q520 ${LINE_Y + 26} 1120 ${LINE_Y - 30}`} stroke={GOLD} strokeWidth={11} fill="none" />
        <Cloth id="hook" x={110} y={LINE_Y - 4} w={820} h={700} t={frame / 13 + wind * 5} amp={13 + 26 * wind} fold={wipe}>
          {(x) => x > wipe ? (
            <g>
              <g transform={`translate(520 660) scale(${pop}) translate(-520 -660)`}><T x={520} y={800} size={420} font={FONT.display}>75</T></g>
              <T x={520} y={942} size={104} font={FONT.display} fill="#A34A2A">YEARS OF LAUNDRY</T>
            </g>
          ) : (
            <g>
              <T x={520} y={560} size={104} font={FONT.display} fill="#A34A2A">GIVEN AWAY</T>
              <T x={520} y={796} size={204} font={FONT.display}>$150,000</T>
              <path d="M166 872 H874" stroke="#D9930F" strokeWidth={13} strokeDasharray="34 16" strokeLinecap="round" />
            </g>
          )}
        </Cloth>
        <Peg x={150} y={LINE_Y} p={p(at('clothes'), 7)} /><Peg x={892} y={LINE_Y} p={p(at('for'), 7)} /><Peg x={520} y={LINE_Y + 4} p={p(at('years'), 7)} />
        <g transform={`translate(0 ${go * 60})`} opacity={1 - p(gust - 14, 9)}><Grip x={262 - 5 * Math.sin(frame / 9)} y={LINE_Y} /><Grip x={778 + 5 * Math.sin(frame / 9)} y={LINE_Y} flip /></g>
      </Canvas>
    </Camera>
  );
};

/** A work shirt hung upside up from its shoulders, top centre at 0,0. */
const Shirt: FC<{ tint?: string; sway?: number }> = ({ tint = COTTON, sway = 0 }) => (
  <g transform={`skewX(${sway})`}>
    <path d="M-52 0 L-112 46 L-92 150 L-60 138 L-64 250 Q0 266 64 250 L60 138 L92 150 L112 46 L52 0 Q0 30 -52 0Z" fill={tint} />
    <path d="M20 20 L16 256 Q44 256 64 250 L60 138 L92 150 L112 46 L52 0Z" fill={NAVY} opacity={0.2} />
    <path d="M-60 138 L-54 70 M60 138 L54 70 M-30 252 Q-22 190 -32 120" stroke={NAVY} strokeWidth={5} opacity={0.28} fill="none" />
    <path d="M-52 0 L-18 44 L0 20 L18 44 L52 0 Q0 30 -52 0Z" fill="#fff" stroke={NAVY} strokeOpacity={0.35} strokeWidth={4} />
    <path d="M0 24 V256" stroke={NAVY} strokeOpacity={0.35} strokeWidth={4} />
    {[80, 130, 180, 226].map((y) => <circle key={y} cx={7} cy={y} r={5} fill={NAVY} opacity={0.45} />)}
  </g>
);

/** Oseola McCarty at work, back three-quarters, as a shape against the dawn. No face. Feet at 0,0, about 480 tall. */
const Worker: FC<{ stir: number }> = ({ stir }) => (
  <g>
    <ellipse cx={6} cy={4} rx={120} ry={12} fill="#090A18" />
    <path d="M-22 -110 L-26 -14 M34 -110 L36 -14" stroke={SKIN_DARK} strokeWidth={26} strokeLinecap="round" />
    <path d="M-62 2 Q-60 -26 -22 -28 L-8 -24 L-8 2Z M2 2 Q4 -26 38 -28 L54 -24 L54 2Z" fill="#241A1C" />
    {/* far arm */}
    <path d={`M-26 -348 L-84 -268 L${-150 + stir} -262`} stroke="#5A2F50" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {/* skirt, bodice */}
    <path d="M-42 -250 Q-78 -150 -84 -76 Q10 -52 100 -76 Q92 -170 50 -250Z" fill="#7A4468" />
    <path d="M20 -250 Q34 -150 36 -66 Q70 -66 100 -76 Q92 -170 50 -250Z" fill="#5A2F50" />
    <path d="M-48 -372 Q-4 -396 40 -370 Q62 -310 50 -244 L-42 -244 Q-56 -310 -48 -372Z" fill="#8A4F76" />
    <path d="M14 -384 Q50 -376 52 -340 Q58 -290 50 -244 L22 -244Z" fill="#5A2F50" />
    {/* apron: band, bow, front edge */}
    <path d="M-44 -250 Q-92 -160 -94 -92 L-52 -82 Q-56 -170 -30 -250Z" fill={COTTON} />
    <path d="M-46 -258 H52 V-236 H-46Z" fill={COTTON} />
    <path d="M40 -248 q40 -30 50 -6 q-4 22 -50 6 q-12 50 12 92 M42 -246 q22 40 38 74" fill="none" stroke={COTTON} strokeWidth={9} strokeLinecap="round" />
    {/* near arm */}
    <path d="M26 -352 L-14 -262" stroke="#9A5F86" strokeWidth={38} strokeLinecap="round" fill="none" />
    <path d={`M-14 -262 L${-138 + stir} -290`} stroke={SKIN} strokeWidth={24} strokeLinecap="round" fill="none" />
    <circle cx={-142 + stir} cy={-291} r={17} fill={SKIN} />
    {/* neck, collar, head, hair gathered low */}
    <path d="M-8 -372 L-10 -412 L22 -412 L22 -372Z" fill={SKIN_DARK} />
    <path d="M-30 -374 Q4 -398 40 -372 L30 -360 Q4 -378 -20 -360Z" fill={COTTON} />
    <path d="M-38 -444 Q-42 -484 -2 -486 Q40 -486 38 -442 Q36 -404 6 -402 Q-24 -400 -34 -420Z" fill={SKIN} />
    <path d="M-30 -462 Q-22 -496 8 -494 Q48 -490 44 -440 Q42 -418 28 -410 Q10 -424 6 -446 Q-12 -448 -30 -462Z" fill="#2A2233" />
    <circle cx={40} cy={-416} r={21} fill="#2A2233" />
    {/* rim light from the sunrise */}
    <path d="M8 -494 Q48 -490 44 -440 M61 -416 q-2 14 -14 19 M44 -368 Q60 -310 51 -258 M52 -236 Q92 -160 100 -78" stroke="#FFC983" strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);

const WashPot: FC<{ stir: number; frame: number }> = ({ stir, frame }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const life = ((frame + i * 13) % 110) / 110;
      return <ellipse key={i} cx={-20 + 44 * Math.sin(i * 2.1) + 60 * life} cy={-190 - life * 420} rx={34 + 80 * life} ry={26 + 52 * life} fill="#fff" opacity={0.2 * Math.sin(life * Math.PI)} />;
    })}
    <path d={`M${stir + 22} -292 L-10 -140`} stroke="#B98A55" strokeWidth={13} strokeLinecap="round" />
    {[-64, -26, 14, 54].map((x, i) => {
      const h = 54 + 18 * Math.sin(frame / 3 + i * 2);
      return <g key={i}><path d={`M${x - 24} 0 Q${x - 26} ${-h * 0.5} ${x + 4 * Math.sin(frame / 4 + i)} ${-h} Q${x + 28} ${-h * 0.5} ${x + 22} 0Z`} fill="#FF7A3C" /><path d={`M${x - 11} 0 Q${x - 12} ${-h * 0.3} ${x} ${-h * 0.58} Q${x + 13} ${-h * 0.3} ${x + 10} 0Z`} fill="#FFD36B" /></g>;
    })}
    <path d="M-100 2 L70 -14 M-84 -14 L96 2" stroke="#4A2F22" strokeWidth={17} strokeLinecap="round" />
    <path d="M-108 -150 Q-116 -34 0 -28 Q116 -34 108 -150Z" fill="#1C1A2A" />
    <path d="M60 -44 Q104 -70 104 -140" stroke="#FF9A5A" strokeWidth={6} fill="none" opacity={0.7} />
    <ellipse cx={0} cy={-150} rx={114} ry={22} fill="#34304A" /><ellipse cx={0} cy={-150} rx={98} ry={15} fill="#D8E4EE" />
    <path d="M-70 -152 q20 -26 44 -8 q24 -20 46 2 q20 -10 40 6" fill={COTTON} />
  </g>
);

const Bill: FC = () => (
  <g>
    <rect x={-150} y={-66} width={300} height={260} rx={6} fill="#8FA38A" stroke="#4D6350" strokeWidth={4} />
    <rect x={-134} y={-50} width={268} height={228} fill="none" stroke="#4D6350" strokeWidth={4} />
    <ellipse cx={0} cy={44} rx={52} ry={66} fill="#C9D3BD" stroke="#4D6350" strokeWidth={4} />
    <T x={0} y={74} size={84} font={FONT.display} fill="#4D6350">1</T>
    <T x={-104} y={6} size={46} font={FONT.display} fill="#4D6350">1</T><T x={104} y={6} size={46} font={FONT.display} fill="#4D6350">1</T>
  </g>
);
const Coin: FC<{ r?: number; silver?: boolean; tilt?: number }> = ({ r = 40, silver, tilt = 1 }) => (
  <g transform={`scale(1 ${tilt})`}>
    <circle cy={r * 0.16} r={r} fill={silver ? '#7E8596' : '#9A6410'} /><circle r={r} fill={silver ? '#D5DAE3' : GOLD} />
    <circle r={r * 0.76} fill="none" stroke={silver ? '#98A0B0' : '#B87A0C'} strokeWidth={r * 0.09} />
    <path d={`M${-r * 0.5} ${-r * 0.3} A${r * 0.6} ${r * 0.6} 0 0 1 ${r * 0.1} ${-r * 0.58}`} stroke="#fff" strokeWidth={r * 0.12} fill="none" opacity={0.8} strokeLinecap="round" />
  </g>
);

/** Close on the apron: bills tuck in, change falls after them. */
const Pocket: FC<{ bills: number[]; coins: number[] }> = ({ bills, coins }) => {
  const { frame } = useScene();
  const p = useProgress();
  const hit = Math.max(0, ...coins.map((c) => interpolate(frame, [c + 9, c + 11, c + 18], [0, 1, 0], clamp)));
  return (
    <g>
      <rect x={-60} y={-60} width={1200} height={2040} fill="#7A4468" />
      {/* apron cloth with a small print */}
      <path d="M-60 -60 H1140 V1980 H-60Z" fill="#E9DCC6" />
      {Array.from({ length: 150 }, (_, i) => {
        const x = (i % 10) * 116 + (Math.floor(i / 10) % 2) * 58, y = Math.floor(i / 10) * 136 - 20;
        return <g key={i} transform={`translate(${x} ${y})`} opacity={0.5}><circle cx={-8} r={7} fill="#B5648B" /><circle cx={8} r={7} fill="#B5648B" /><circle cy={-9} r={7} fill="#B5648B" /><circle cy={8} r={7} fill="#B5648B" /><circle r={5} fill={GOLD} /></g>;
      })}
      <path d="M-60 -60 H210 Q120 900 240 1980 H-60Z" fill={NAVY} opacity={0.16} /><path d="M930 -60 Q840 900 980 1980 H1140 V-60Z" fill={NAVY} opacity={0.24} />
      <path d="M176 700 H864 V800 H176Z" fill="#3A2440" />
      {bills.map((b, i) => {
        const q = p(b, 12);
        return q > 0 ? <g key={i} transform={`translate(${[352, 540, 706][i]} ${-200 + q * [790, 740, 810][i]}) rotate(${[-9, 3, 11][i]})`}><Bill /></g> : null;
      })}
      {coins.map((c, i) => {
        const y = interpolate(frame, [c, c + 10], [120, 850], { ...clamp, easing: Easing.in(Easing.quad) });
        return frame >= c && frame < c + 11 ? <g key={i} transform={`translate(${[430, 640, 520, 700, 380, 590][i % 6]} ${y}) rotate(${frame * 24 + i * 50})`}><Coin r={i % 3 === 1 ? 54 : 46} silver={i % 3 !== 0} tilt={0.55 + 0.45 * Math.abs(Math.sin(frame / 2.2 + i))} /></g> : null;
      })}
      <g transform={`translate(0 ${hit * 12})`}>
        <path d="M170 742 Q520 790 870 742 L852 1210 Q840 1290 760 1290 H280 Q200 1290 188 1210Z" fill={NAVY} opacity={0.3} transform="translate(10 18)" />
        <path d="M170 742 Q520 790 870 742 L852 1210 Q840 1290 760 1290 H280 Q200 1290 188 1210Z" fill="#8A4F76" />
        <path d="M170 742 Q520 790 870 742 L867 816 Q520 862 173 816Z" fill="#A86A92" />
        <path d="M196 850 L210 1204 Q220 1266 284 1268 H756 Q822 1266 830 1204 L845 850" stroke="#F0D9C0" strokeWidth={6} strokeDasharray="18 13" fill="none" />
        <path d="M330 900 Q300 1060 350 1230 M700 890 Q740 1060 690 1230" stroke="#5A2F50" strokeWidth={12} fill="none" opacity={0.5} strokeLinecap="round" />
      </g>
    </g>
  );
};

const Who = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const cut = at('was') - 2, up = p(cut, 9);
  const stir = -4 + 16 * Math.sin(frame / 10);
  const near = { x: -40, y: 640 }, far = { x: 700, y: 1130 };
  return (
    <>
      <Camera from={1} to={1.05} origin="60% 60%">
        <Canvas>
          <Thread d={`M${near.x} ${near.y} L${far.x} ${far.y}`} from={-6} frames={26} width={9} />
          {[0.1, 0.36, 0.55, 0.69, 0.79, 0.86, 0.91].map((k, i) => {
            const s = (1 - k) * 1.32, q = p(2 + i * 3, 10);
            return <g key={i} opacity={q} transform={`translate(${near.x + (far.x - near.x) * k + 60 * (1 - k)} ${near.y + (far.y - near.y) * k + 40 * (1 - k)}) scale(${s * 0.92} ${s})`}><Shirt sway={5 * Math.sin(frame / 12 - i * 0.7)} tint={i % 3 === 1 ? '#C9D8EA' : i % 3 === 2 ? '#F6D9C2' : COTTON} /></g>;
          })}
          <g transform="translate(566 1262)"><WashPot stir={stir * 1.1 + 44} frame={frame} /></g>
          <g transform="translate(800 1268) scale(1.14)"><Worker stir={stir} /></g>
        </Canvas>
      </Camera>
      <div style={{ position: 'absolute', left: 96, top: 236 }}>
        <Headline lines={[['OSEOLA', at('Oseola') - 5], ['McCARTY', at('McCarty') - 4]]} size={156} style={{ textTransform: 'none' }} />
        <Reveal from={at('left')}><Label color="#FFF6E6" style={{ marginTop: 10 }}>Mississippi washerwoman</Label></Reveal>
      </div>
      {frame >= cut ? <Canvas style={{ clipPath: `inset(${(1 - up) * 100}% 0 0 0)` }}>
        <g transform={`translate(518 760) scale(${interpolate(frame, [cut, cut + 95], [1, 1.05], clamp)}) translate(-518 -760)`}>
          <Pocket bills={[at('paid') - 2, at('dollar') - 3, at('bills') - 3]} coins={[at('and', 2) - 2, at('and', 2) + 5, at('change') - 6, at('change') - 1, at('change') + 4]} />
        </g>
        <rect width={1080} height={1920} fill="url(#capfade)" /><defs><linearGradient id="capfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0.6" stopColor={EARTH} stopOpacity={0} /><stop offset="0.69" stopColor={EARTH} stopOpacity={0.86} /></linearGradient></defs>
      </Canvas> : null}
    </>
  );
};

/** A glass savings jar, base centre at 0,0, 400 wide, 560 tall. `fill` 0..1 is how high the coins stand. */
const HEAP = Array.from({ length: 150 }, (_, i) => {
  const row = Math.floor(i / 10);
  return { x: -148 + (i % 10) * 33 + (row % 2) * 14 + 9 * (random(`cx${i}`) - 0.5), y: -34 - row * 27 + 10 * (random(`cy${i}`) - 0.5), silver: random(`cs${i}`) > 0.72, tilt: 0.42 + 0.3 * random(`ct${i}`), rot: (random(`cr${i}`) - 0.5) * 50 };
});
const Jar: FC<{ coins: number; lid: number; glow?: number; tie?: number; label?: string; labelIn?: number; lead?: string }> = ({ lead = 'M-900 -760 C-520 -560 -300 -470 -176 -484 Q0 -452 176 -486', coins, lid, glow = 0, tie = -1, label = 'BANK', labelIn = 1 }) => {
  const { frame } = useScene();
  const body = 'M-150 -500 Q-154 -462 -186 -440 Q-204 -424 -204 -390 V-46 Q-204 0 -156 0 H156 Q204 0 204 -46 V-390 Q204 -424 186 -440 Q154 -462 150 -500Z';
  return (
    <g>
      <defs>
        <radialGradient id="jarglow"><stop offset="0" stopColor="#FFD98A" stopOpacity={0.95} /><stop offset="1" stopColor="#FFB84A" stopOpacity={0} /></radialGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity={0.5} /><stop offset="0.16" stopColor="#CFE0FF" stopOpacity={0.14} /><stop offset="0.8" stopColor="#CFE0FF" stopOpacity={0.1} /><stop offset="1" stopColor="#FFE2B0" stopOpacity={0.5} /></linearGradient>
        <clipPath id="jarbody"><path d={body} /></clipPath>
      </defs>
      <ellipse cx={0} cy={-240} rx={620} ry={620} fill="url(#jarglow)" opacity={glow} />
      <ellipse cx={8} cy={2} rx={236} ry={20} fill="#090A18" opacity={0.7} />
      <path d={body} fill="#2A3160" opacity={0.34} />
      <g clipPath="url(#jarbody)">
        {HEAP.slice(0, Math.ceil(coins)).map((c, i) => <g key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`} opacity={Math.min(1, (coins - i) * 1.5)}><Coin r={34} silver={c.silver} tilt={c.tilt} /></g>)}
      </g>
      <path d={body} fill="url(#glass)" stroke="#E6EDFF" strokeWidth={6} strokeOpacity={0.85} />
      <path d="M-168 -380 V-70" stroke="#fff" strokeWidth={14} strokeLinecap="round" opacity={0.55} /><path d="M-142 -340 V-210" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.4} />
      <path d="M-154 -512 H154 M-152 -492 H152" stroke="#E6EDFF" strokeWidth={7} strokeOpacity={0.8} strokeLinecap="round" />
      <g opacity={labelIn} transform={`translate(0 ${(1 - labelIn) * 30})`}>
        <rect x={-122} y={-318} width={244} height={116} rx={8} fill={NAVY} opacity={0.35} transform="translate(5 8)" />
        <rect x={-122} y={-318} width={244} height={116} rx={8} fill={COTTON} /><rect x={-111} y={-307} width={222} height={94} rx={4} fill="none" stroke="#A34A2A" strokeWidth={4} />
        <T x={0} y={-229} size={88} font={FONT.display}>{label}</T>
      </g>
      {lid > 0 ? (
        <g transform={`translate(${(1 - lid) * 120} ${-(1 - lid) * 260}) rotate(${(1 - lid) * 28})`} opacity={Math.min(1, lid * 2)}>
          <path d="M-172 -524 H172 V-470 Q172 -462 164 -462 H-164 Q-172 -462 -172 -470Z" fill="#A8894F" /><path d="M-172 -524 H172 V-508 H-172Z" fill="#6E5628" opacity={0.6} />
          {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${-160 + i * 17.8} -504 V-466`} stroke="#6E5628" strokeWidth={4} />)}
          <path d="M-172 -524 Q-168 -556 -140 -556 H140 Q168 -556 172 -524Z" fill="#D4B473" /><path d="M-140 -546 H40" stroke="#FFF0C8" strokeWidth={6} strokeLinecap="round" opacity={0.8} />
        </g>
      ) : null}
      {tie >= 0 && frame >= tie ? (
        <g>
          <Thread d={lead} from={tie} frames={10} width={13} />
          <Thread d="M-172 -472 Q0 -438 172 -472" from={tie + 5} frames={7} width={13} />
          <Thread d="M0 -462 C-150 -590 -190 -400 0 -462 C150 -590 190 -400 0 -462" from={tie + 9} frames={12} width={13} />
          <Thread d="M0 -462 Q-24 -410 -62 -366 M0 -462 Q30 -412 58 -356" from={tie + 14} frames={9} width={12} />
        </g>
      ) : null}
    </g>
  );
};

/** A forearm and hand reaching in from the right, palm down. Fingertips near 0,0. `curl` folds the fingers back into the palm. */
const Reach: FC<{ curl: number }> = ({ curl }) => {
  const finger = (i: number) => {
    // root, knuckle, tip for four fingers fanned from far (0) to near (3)
    const rx = 168 + i * 5, ry = -22 + i * 24, kx = 92 + i * 7 + curl * 22, ky = ry - 24 + i * 3, tx = [16, -4, 2, 30][i] + curl * 92, ty = ry + 10 + i * 5 + curl * 42;
    return { d: `M${rx} ${ry} Q${(rx + kx) / 2} ${ky - 6} ${kx} ${ky} Q${kx - 34} ${ky + 2} ${tx} ${ty}`, tx, ty, kx, ky };
  };
  return (
    <g>
      <path d="M250 -46 Q420 -44 760 -96 V74 Q430 96 262 74Z" fill={SKIN} /><path d="M262 74 Q430 96 760 74 V40 Q430 62 262 48Z" fill={SKIN_DARK} opacity={0.75} />
      <path d="M430 -92 L820 -150 V140 L444 124 Q418 14 430 -92Z" fill="#8A4F76" /><path d="M560 -110 Q540 20 570 130 M660 -124 Q640 10 676 134" stroke="#5A2F50" strokeWidth={8} fill="none" opacity={0.7} />
      <path d="M428 -98 L472 -104 Q458 14 486 130 L442 128 Q414 14 428 -98Z" fill={COTTON} />
      <path d={`M236 78 Q176 122 ${122 + curl * 20} ${112 - curl * 6} Q${96 + curl * 20} 108 ${78 + curl * 26} ${98 - curl * 8}`} stroke={SKIN_DARK} strokeWidth={40} fill="none" strokeLinecap="round" />
      {[0, 1, 2, 3].map((i) => {
        const f = finger(i);
        return (
          <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={f.d} stroke={SKIN_DARK} strokeWidth={38} /><path d={f.d} stroke={i === 0 ? '#623925' : SKIN} strokeWidth={31} />
            <path d={`M${f.kx - 7} ${f.ky - 9} q8 6 4 16`} stroke={SKIN_DARK} strokeWidth={3} opacity={0.8} />
            <ellipse cx={f.tx + 3} cy={f.ty - 5} rx={9} ry={7} fill="#C99A7C" />
          </g>
        );
      })}
      <path d="M160 -42 Q212 -66 268 -46 Q300 10 280 76 Q226 100 186 74 Q164 20 160 -42Z" fill={SKIN} />
      <path d="M176 -36 Q218 -52 262 -36" stroke={SKIN_LIGHT} strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.8} />
      <path d="M204 -18 Q236 -14 262 -20 M210 12 Q240 16 266 10 M212 42 Q240 48 262 42" stroke={SKIN_DARK} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.5} />
    </g>
  );
};

const Rule = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const drops = [at('Money'), at('went'), at('into'), at('bank') - 6, at('bank')];
  const grow = at('grew'), full = interpolate(frame, [grow, grow + 46], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const landed = drops.filter((d) => frame >= d + 8).length;
  const coins = landed * 4 + full * 118;
  const lid = p(at('It') - 5, 9);
  const stop = at('never'), back = at('back') - 2;
  const reach = interpolate(frame, [at('It') + 2, stop, back, back + 18], [760, 14, 14, 860], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <Camera from={1} to={1.05} origin="48% 55%">
      <Canvas>
        {/* days going over, faster than anyone counts */}
        {frame >= grow - 4 ? Array.from({ length: 5 }, (_, i) => {
          const k = interpolate(frame, [grow - 6 + i * 9, grow + 22 + i * 9], [0, 1], clamp);
          const a = Math.PI * (1 - k);
          return k > 0 && k < 1 ? <g key={i} transform={`translate(${518 + 640 * Math.cos(a)} ${1180 - 850 * Math.sin(a)})`}><circle r={230} fill="url(#jarglow)" opacity={0.5} /><circle r={84} fill="#FFE7B4" opacity={0.95} /></g> : null;
        }) : null}
        {/* the rail it stands on */}
        <rect x={-60} y={1206} width={1200} height={62} fill="#5B3A2C" /><rect x={-60} y={1206} width={1200} height={12} fill="#A06B49" /><path d="M-60 1240 H400 M470 1250 H1140" stroke="#3B2419" strokeWidth={4} />
        <g transform="translate(518 1212)">
          <Jar coins={coins} lid={lid} glow={0.12 + 0.62 * full} tie={at('out')} />
          {drops.map((d, i) => {
            const y = interpolate(frame, [d - 3, d + 8], [-690, -60], { ...clamp, easing: Easing.in(Easing.quad) });
            return frame >= d - 3 && frame < d + 8 ? <g key={i} transform={`translate(${[-60, 50, -10, 70, -30][i]} ${y}) rotate(${frame * 20})`}><Coin r={40} silver={i % 2 === 1} tilt={0.5 + 0.5 * Math.abs(Math.sin(frame / 2 + i))} /></g> : null;
          })}
        </g>
        <g transform={`translate(${700 + reach} 640)`}><Reach curl={interpolate(frame, [stop, back + 4], [0, 1], clamp)} /></g>
      </Canvas>
      <div style={{ position: 'absolute', left: 96, width: 844, top: 236 }}>
        <Reveal from={-10} until={at('It') + 2}><Headline align="center" size={210} lines={[['One *rule*', at('one') - 6]]} /></Reveal>
      </div>
    </Camera>
  );
};

/** A graduate from behind. `g` 0 is a shirt on the line, 1 is a gown with a person in it. Shoulders at 0,0. */
const Graduate: FC<{ g: number; skin: string; hair: string; cap: number; sway: number; i: number }> = ({ g, skin, hair, cap, sway, i }) => {
  const grow = Math.max(0, Math.min(1, g)), hem = 250 + 250 * grow, flare = 64 + 38 * grow;
  return (
    <g>
      {grow > 0.02 ? (
        <g transform={`translate(0 ${(1 - grow) * 90})`} opacity={Math.min(1, grow * 1.8)}>
          <rect x={-17} y={-34} width={34} height={56} fill={skin} />
          <ellipse cx={0} cy={-66} rx={37} ry={44} fill={skin} />
          <path d={i % 2 ? 'M-40 -66 Q-46 -118 0 -118 Q46 -118 40 -66 Q58 -18 38 10 Q20 26 0 18 Q-20 26 -38 10 Q-58 -18 -40 -66Z' : 'M-39 -62 Q-44 -116 0 -116 Q44 -116 39 -62 Q32 -34 0 -32 Q-32 -34 -39 -62Z'} fill={hair} />
          <g transform={`translate(0 ${-cap}) rotate(${cap / 9 * (i % 2 ? 1 : -1)} 0 -108)`}>
            <path d="M-38 -84 Q0 -72 38 -84 V-112 H-38Z" fill="#15162A" /><path d="M0 -142 L74 -114 L0 -88 L-74 -114Z" fill="#23254A" /><path d="M0 -142 L74 -114 L0 -88" fill="none" stroke="#FFC983" strokeWidth={4} />
            <path d={`M0 -114 Q40 -110 58 -106 l${sway * 1.4} 48`} stroke={GOLD} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        </g>
      ) : null}
      {grow < 1 ? <g opacity={1 - grow}><Shirt sway={sway} /></g> : null}
      <g opacity={grow}>
        <path d={`M-46 2 Q0 22 46 2 L104 52 L${98 + 14 * grow} 226 L70 220 L${flare} ${hem} Q0 ${hem + 16} ${-flare} ${hem} L-70 220 L${-98 - 14 * grow} 226 L-104 52Z`} fill="#15162A" stroke="#3A3D70" strokeWidth={3} />
        <path d={`M-30 30 L-52 ${hem} M0 60 V${hem + 6} M30 30 L52 ${hem}`} stroke="#33366A" strokeWidth={6} fill="none" />
        <path d="M-46 2 Q-34 118 0 156 Q34 118 46 2 Q30 14 24 10 Q20 82 0 104 Q-20 82 -24 10 Q-32 14 -46 2Z" fill={GOLD} />
        <path d={`M48 4 L104 52 L${98 + 14 * grow} 226`} stroke="#FFC983" strokeWidth={5} fill="none" />
      </g>
    </g>
  );
};

const Turn = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const need = at('need'), SKINS = ['#8A5638', '#E3B08C', '#5B3524', '#C78A60', '#75462F'], HAIR = ['#1F1826', '#6B4226', '#1A1520', '#33231E', '#231A24'];
  const y = 772;
  return (
    <>
      <Camera from={1.04} to={1} origin="48% 62%">
        <Canvas>
          <path d={`M-40 ${y - 12} Q518 ${y + 26} 1120 ${y - 12}`} stroke={GOLD} strokeWidth={10} fill="none" />
          {SKINS.map((skin, i) => {
            const g = p(at('used') + i * 6, 15);
            const toss = interpolate(frame, [need + i * 2, need + 11 + i * 2, need + 34 + i * 2], [0, 150 + 30 * (i % 3), 0], { ...clamp, easing: Easing.out(Easing.quad) });
            return (
              <g key={i} transform={`translate(${168 + i * 176} ${y + 8 - Math.abs(i - 2) * 5}) scale(0.86)`}>
                <Graduate g={g} skin={skin} hair={HAIR[i]} cap={toss} sway={5 * Math.sin(frame / 11 - i * 0.8)} i={i} />
                <g opacity={1 - g}><Peg x={-44} y={10} s={0.8} /><Peg x={44} y={10} s={0.8} /></g>
              </g>
            );
          })}
        </Canvas>
      </Camera>
      <div style={{ position: 'absolute', left: 96, top: 222, display: 'flex', alignItems: 'center', gap: 40 }}>
        <Headline lines={[['87', at('87') - 5]]} size={290} color={GOLD} style={{ lineHeight: 1 }} />
        <Reveal from={at('she')}><Label color="#FFF6E6" size={42}>1995<br />University of<br />Southern Mississippi</Label></Reveal>
      </div>
    </>
  );
};

const Payoff = () => {
  const { at, frame } = useScene();
  const p = useProgress();
  const drop = at('money') - 4, zoom = p(at('So'), 22), lid = p(at('comes') - 4, 10);
  const who = at('Who') - 4, blow = p(who, 16);
  const s = 0.36 + 0.42 * zoom + 0.05 * p(at('grows'), 24), ray = p(at('grows'), 34);
  const x = 790 - 272 * zoom, y = 1226;
  const coins = 2 + 40 * p(at('grows'), 30) + 0;
  const fall = interpolate(frame, [drop, drop + 12], [300, y - 40], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <>
      <Canvas>
        {/* morning opens out from the jar */}
        <g opacity={0.17 * ray * (1 - 0.5 * zoom) * (1 - blow)}>
          {Array.from({ length: 14 }, (_, i) => { const a = -Math.PI * (i + 0.5) / 14 + 0.02 * Math.sin(frame / 30), R = 1500 * ray; return <path key={i} d={`M790 1080 L${790 + R * Math.cos(a - 0.06)} ${1080 + R * Math.sin(a - 0.06)} L${790 + R * Math.cos(a + 0.06)} ${1080 + R * Math.sin(a + 0.06)}Z`} fill="#FFE2A6" />; })}
        </g>
        <g transform={`translate(${x - blow * 1100} ${y}) scale(${s})`}>
          <Jar coins={frame >= drop + 12 ? coins : 0} lid={lid} glow={0.25 * ray} tie={at('out')} lead="M-900 -330 C-560 -200 -330 -500 -176 -484 Q0 -452 176 -486" label="2027" labelIn={p(at('one') - 3, 9)} />
        </g>
        {frame >= drop && frame < drop + 12 ? <g transform={`translate(790 ${fall})`}><Coin r={24} tilt={0.5 + 0.5 * Math.abs(Math.sin(frame / 2))} /></g> : null}
      </Canvas>
      {frame < who + 14 ? (
        <div style={{ position: 'absolute', left: 96, width: 844, top: 236, translate: `${-blow * 1000}px 0` }}>
          <Headline lines={[['One account', at('one') - 4], ['left *alone*', at('account') - 5]]} size={160} />
          <Reveal from={at('one')}><Label color="#FFF6E6" size={40} style={{ marginTop: 18 }}>True story. Results differ.<br />Keep emergency savings separate.</Label></Reveal>
        </div>
      ) : null}
      {frame >= who ? (
        <Canvas>
          <g transform={`translate(${(1 - blow) * 1150} 0)`}>
            <path d={`M-1200 ${LINE_Y - 30} H-40 Q520 ${LINE_Y + 26} 1120 ${LINE_Y - 30}`} stroke={GOLD} strokeWidth={11} fill="none" />
            <Cloth id="end" x={110} y={LINE_Y - 4} w={820} h={700} t={frame / 13} amp={13 + 34 * (1 - p(who + 6, 40))}>
              {() => (
                <g>
                  <T x={520} y={560} size={150} font={FONT.display}>WHO TAUGHT</T>
                  <T x={520} y={722} size={170} font={FONT.serif} fill="#A34A2A">you?</T>
                  <Thread d="M190 868 H850" from={at('save')} frames={26} width={12} color="#D9930F" />
                  <T x={520} y={954} size={56} fill={NAVY} opacity={p(at('save') + 6, 12)}>Name them below</T>
                </g>
              )}
            </Cloth>
            <Peg x={150} y={LINE_Y} /><Peg x={892} y={LINE_Y} /><Peg x={520} y={LINE_Y + 4} />
          </g>
        </Canvas>
      ) : null}
    </>
  );
};

/** Mississippi field and treeline, in front of the horizon backdrop's mountains for the whole video. */
export const Setting = () => <Canvas><Ground /></Canvas>;

export const scenes = { hook: Hook, who: Who, rule: Rule, turn: Turn, payoff: Payoff };
