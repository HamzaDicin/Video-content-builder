import type { FC } from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { veins } from './noise';
import { GOLD, type Substyle } from './theme';

const W = 1080, H = 1920;

/** A dark room, one drifting spotlight, embers rising through it. */
const Midnight: FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(900px 1150px at ${50 + 9 * Math.sin(f / 95)}% 34%, #273049 0%, #12151F 45%, #08090D 78%)` }}>
      <svg viewBox={`0 0 ${W} ${H}`}>
        {Array.from({ length: 34 }, (_, i) => {
          const speed = 0.5 + random(`s${i}`) * 1.5, travel = H + 80;
          const y = H + 40 - ((f * speed + random(`y${i}`) * travel) % travel);
          const x = random(`x${i}`) * W + 26 * Math.sin(f / 40 + i);
          return <circle key={i} cx={x} cy={y} r={1.2 + random(`r${i}`) * 2.8} fill={GOLD} opacity={(0.1 + 0.45 * random(`o${i}`)) * (0.6 + 0.4 * Math.sin(f / 9 + i * 2))} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Account-book paper: faint ruling, a red margin, slowly feeding upward. */
const Ledger: FC = () => {
  const y = -(useCurrentFrame() * 0.35) % 72;
  return (
    <AbsoluteFill style={{ background: '#EFE7D4' }}>
      <svg viewBox={`0 0 ${W} ${H}`}>
        {Array.from({ length: 29 }, (_, i) => <line key={i} x1={0} x2={W} y1={i * 72 + y} y2={i * 72 + y} stroke="#5D7C86" strokeOpacity={0.2} strokeWidth={2} />)}
        {[700, 850, 1000].map((x) => <line key={x} x1={x} x2={x} y1={0} y2={H} stroke="#5D7C86" strokeOpacity={0.13} strokeWidth={2} />)}
        <line x1={70} x2={70} y1={0} y2={H} stroke="#B3311D" strokeOpacity={0.35} strokeWidth={3} />
      </svg>
    </AbsoluteFill>
  );
};

/** Green-black veined stone under a raking light. */
const Marble: FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#14201C' }}>
      <AbsoluteFill style={{ backgroundImage: `url(${veins()})`, backgroundSize: 'cover', scale: 1.12 + f * 0.00006, translate: `${-f * 0.03}px ${-f * 0.05}px` }} />
      <AbsoluteFill style={{ background: `linear-gradient(${118 + 8 * Math.sin(f / 140)}deg, rgba(242,182,50,.13), transparent 42%, rgba(0,0,0,.5))` }} />
    </AbsoluteFill>
  );
};

/** Flat hot colour, a hard diagonal, halftone. No softness anywhere. */
const Voltage: FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#E2401B' }}>
      <svg viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <pattern id="dots" width={30} height={30} patternUnits="userSpaceOnUse" patternTransform={`rotate(24) translate(${f * 0.4} 0)`}>
            <circle cx={15} cy={15} r={7} fill="#140805" />
          </pattern>
          <linearGradient id="fall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.5" stopColor="#fff" stopOpacity={0} /><stop offset="1" stopColor="#fff" stopOpacity={0.42} />
          </linearGradient>
          <mask id="fallMask"><rect width={W} height={H} fill="url(#fall)" /></mask>
        </defs>
        <polygon points={`0,0 ${W},0 ${W},${250 + 20 * Math.sin(f / 60)} 0,${470 + 20 * Math.sin(f / 60)}`} fill="#C8330F" />
        <rect width={W} height={H} fill="url(#dots)" mask="url(#fallMask)" />
      </svg>
    </AbsoluteFill>
  );
};

const ridge = (seed: string, base: number, amp: number) =>
  `M0 ${H} L0 ${base} ${Array.from({ length: 13 }, (_, i) => `L${i * 90} ${base - amp * random(`${seed}${i}`) * (i % 2 ? 1 : 0.35)}`).join(' ')} L${W} ${H} Z`;

/** Night turning to day over the length of the video, behind mountain ridges. */
const Horizon: FC = () => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const p = f / durationInFrames;
  const sunY = interpolate(p, [0, 1], [1420, 960]);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#141B3A 0%, #2A2F5E 38%, #7A4468 62%, #D9704F 78%, #F2B267 100%)' }}>
      <AbsoluteFill style={{ background: `radial-gradient(760px 760px at 73% ${sunY}px, rgba(255,205,120,${0.3 + 0.4 * p}), transparent 70%)` }} />
      <svg viewBox={`0 0 ${W} ${H}`}>
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={random(`a${i}`) * W} cy={random(`b${i}`) * 900} r={1 + random(`c${i}`) * 2} fill="#fff" opacity={(1 - p) * 0.7 * random(`d${i}`)} />)}
        <circle cx={790} cy={sunY} r={118} fill="#FFDFA0" />
        <path d={ridge('far', 1400, 210)} fill="#4B3560" transform={`translate(0 ${p * 26})`} />
        <path d={ridge('mid', 1540, 230)} fill="#2C2549" transform={`translate(0 ${p * 60})`} />
        <path d={ridge('near', 1700, 190)} fill="#151630" transform={`translate(0 ${p * 110})`} />
      </svg>
    </AbsoluteFill>
  );
};

export const BACKDROPS: Record<Substyle, FC> = { midnight: Midnight, ledger: Ledger, marble: Marble, voltage: Voltage, horizon: Horizon };
