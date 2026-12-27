import { type CSSProperties, type FC, type ReactNode, useContext } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { SceneCtx, useScene } from './context';
import { FONT, GOLD, SAFE } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** 0 -> 1 from frame `from` over `frames`, on the substyle's own easing. */
export const useProgress = () => {
  const { theme, frame } = useScene();
  return (from: number, frames = 14, ease = theme.ease) => interpolate(frame, [from, from + frames], [0, 1], { ...clamp, easing: ease });
};

/** The content box: inside platform UI, above the captions. */
export const Stage: FC<{ children: ReactNode; align?: 'top' | 'center' | 'bottom'; style?: CSSProperties }> = ({ children, align = 'center', style }) => (
  <div style={{
    position: 'absolute', left: SAFE.left, top: SAFE.top, width: SAFE.right - SAFE.left, height: SAFE.bottom - SAFE.top,
    display: 'flex', flexDirection: 'column', justifyContent: { top: 'flex-start', center: 'center', bottom: 'flex-end' }[align], ...style,
  }}>{children}</div>
);

/** A full-frame drawing surface in video pixels (1080 x 1920). */
export const Canvas: FC<{ children: ReactNode; style?: CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={style}><svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ overflow: 'visible' }}>{children}</svg></AbsoluteFill>
);

/** Slow push-in (or pull-out) that keeps a held shot alive. It pushes edges outward: keep `origin` near any headline at the top. */
export const Camera: FC<{ children: ReactNode; from?: number; to?: number; origin?: string }> = ({ children, from = 1, to = 1.06, origin = '50% 20%' }) => {
  const { frame, duration } = useScene();
  return <AbsoluteFill style={{ scale: interpolate(frame, [0, duration], [from, to]), transformOrigin: origin }}>{children}</AbsoluteFill>;
};

/** Fades and lifts its children in at a frame, and optionally out again. */
export const Reveal: FC<{ from: number; until?: number; children: ReactNode; y?: number; style?: CSSProperties }> = ({ from, until, children, y = 36, style }) => {
  const p = useProgress();
  const { frame } = useScene();
  const out = until === undefined ? 1 : interpolate(frame, [until - 6, until], [1, 0], clamp);
  return <div style={{ opacity: Math.min(p(from, 8), out), translate: `0 ${(1 - p(from)) * y}px`, ...style }}>{children}</div>;
};

/**
 * Headline lines that rise out of a mask. Each line is [text, frame].
 * Wrap a word in *asterisks* to set it in the gold serif italic.
 */
export const Headline: FC<{ lines: [string, number][]; size?: number; color?: string; align?: 'left' | 'center'; style?: CSSProperties }> = ({ lines, size = 150, color, align = 'left', style }) => {
  const { theme } = useScene();
  const p = useProgress();
  return (
    <div style={{ fontFamily: FONT.display, fontSize: size, lineHeight: 1.08, color: color ?? theme.fg, textTransform: 'uppercase', textAlign: align, ...style }}>
      {lines.map(([text, from], i) => (
        <div key={i} style={{ overflow: 'hidden', whiteSpace: 'nowrap', padding: '0.05em 0 0.25em', marginBottom: '-0.2em', visibility: p(from - 1, 2) > 0 ? 'visible' : 'hidden' }}>
          <div style={{ translate: `0 ${(1 - p(from, 12)) * 130}%` }}>
            {text.split(/(\*[^*]+\*)/).map((part, k) => part.startsWith('*')
              ? <span key={k} style={{ fontFamily: FONT.serif, fontStyle: 'italic', textTransform: 'none', color: theme.accent, fontSize: '1.16em', lineHeight: 0.8 }}>{part.slice(1, -1)}</span>
              : part)}
          </div>
        </div>
      ))}
    </div>
  );
};

/** A figure that counts from one value to another, in the mono face with steady digits. */
export const CountUp: FC<{ from?: number; to: number; start: number; frames?: number; prefix?: string; suffix?: string; decimals?: number; size?: number; color?: string; style?: CSSProperties }> =
  ({ from = 0, to, start, frames = 30, prefix = '', suffix = '', decimals = 0, size = 150, color, style }) => {
    const { theme } = useScene();
    const v = from + (to - from) * useProgress()(start, frames);
    return (
      <div style={{ fontFamily: FONT.mono, fontWeight: 700, fontSize: size, letterSpacing: '-0.05em', lineHeight: 1, whiteSpace: 'nowrap', color: color ?? theme.fg, ...style }}>
        {prefix}{v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).split(',').map((part, i) => (
          // The mono comma fills a whole cell; tuck it in so the figure reads as one number.
          <span key={i}>{i ? <span style={{ margin: '0 -0.15em' }}>,</span> : null}{part}</span>
        ))}{suffix}
      </div>
    );
  };

/** Small mono caption for axes, dates and sources. */
export const Label: FC<{ children: ReactNode; color?: string; size?: number; style?: CSSProperties }> = ({ children, color, size = 40, style }) => {
  const { theme } = useScene();
  return <div style={{ fontFamily: FONT.mono, fontWeight: 500, fontSize: size, lineHeight: 1.3, color: color ?? theme.muted, ...style }}>{children}</div>;
};

/**
 * THE THREAD: the gold line that runs through every video. Use inside <Canvas>.
 * Draws `d` from frame `from` over `frames`.
 */
export const Thread: FC<{ d: string; from: number; frames?: number; width?: number; color?: string; dashed?: boolean }> = ({ d, from, frames = 30, width = 10, color = GOLD, dashed }) => {
  const frame = useCurrentFrame();
  const ctx = useContext(SceneCtx);
  const p = interpolate(frame, [from, from + frames], [0, 1], { ...clamp, easing: ctx?.theme.ease });
  if (p <= 0) return null;
  const line = { d, fill: 'none', stroke: color, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (!dashed) return <path {...line} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - p} />;
  const id = `thread-${from}-${d.length}-${d.slice(0, 12).replace(/\W/g, '')}`;
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}><path {...line} stroke="#fff" strokeWidth={width * 3} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - p} /></mask>
      <path {...line} strokeDasharray={`${width * 0.1} ${width * 2.4}`} mask={`url(#${id})`} />
    </>
  );
};
