import type { ComponentType, FC, ReactNode } from 'react';
import { Audio } from '@remotion/media';
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import brand from '../../brand.json';
import { BACKDROPS } from './Backdrop';
import { Captions } from './Captions';
import { SceneCtx, type Script, type Timing } from './context';
import './fonts';
import { grain } from './noise';
import { FONT, GOLD, SAFE, type Theme, THEMES } from './theme';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Arrive: FC<{ theme: Theme; first: boolean; children: ReactNode }> = ({ theme, first, children }) => {
  const f = useCurrentFrame();
  // The very first frame must already be a complete picture: it is the thumbnail and the hook.
  const p = first ? 1 : interpolate(f, [0, theme.enterFrames], [0, 1], { ...clamp, easing: theme.ease });
  const style = {
    fade: { opacity: p, scale: 1.05 - 0.05 * p },
    page: { opacity: Math.min(1, p * 3), translate: `0 ${(1 - p) * 420}px`, rotate: `${(1 - p) * 1.6}deg` },
    dissolve: { opacity: p },
    punch: { scale: 1.22 - 0.22 * p },
    rise: { opacity: Math.min(1, 0.4 + p), translate: `0 ${(1 - p) * 150}px` },
  }[theme.enter];
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/** The thread on the left edge climbs for the whole video: progress bar and signature in one. */
const Climb: FC = () => {
  const f = useCurrentFrame(), { durationInFrames } = useVideoConfig();
  const top = 1660, y = interpolate(f, [0, durationInFrames - 30], [top - 40, 260], clamp);
  return (
    <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <line x1={38} x2={38} y1={top} y2={y} stroke={GOLD} strokeWidth={8} strokeLinecap="round" />
      <circle cx={38} cy={y} r={11 + 1.5 * Math.sin(f / 6)} fill={GOLD} />
    </svg>
  );
};

/** Same sign-off on every video, over the tail after the last word. */
const SignOff: FC<{ theme: Theme }> = ({ theme }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: theme.ease });
  const cy = SAFE.captionY;
  return (
    <AbsoluteFill>
      <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        <path d={`M38 ${cy + 62} H${38 + 880 * p}`} stroke={GOLD} strokeWidth={8} strokeLinecap="round" />
      </svg>
      <div style={{ position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: cy, translate: `0 ${-50 + (1 - p) * 30}%`, opacity: p, color: theme.fg, fontFamily: FONT.serif, fontStyle: 'italic', fontSize: 82, lineHeight: 1 }}>
        {brand.signoff}{brand.handle ? <span style={{ fontFamily: FONT.mono, fontStyle: 'normal', fontSize: 44, marginLeft: 24 }}>{brand.handle}</span> : null}
      </div>
    </AbsoluteFill>
  );
};

/** What TikTok, Reels and Shorts draw over the video. Preview only. */
const Guides: FC = () => {
  const zone = { position: 'absolute', background: 'rgba(0,200,255,.22)', outline: '3px solid rgba(0,200,255,.7)' } as const;
  return (
    <AbsoluteFill>
      <div style={{ ...zone, left: 0, top: 0, width: 1080, height: 200 }} />
      <div style={{ ...zone, left: 960, top: 860, width: 120, height: 700 }} />
      <div style={{ ...zone, left: 0, top: 1560, width: 1080, height: 360 }} />
    </AbsoluteFill>
  );
};

export const HouseVideo: FC<{ script: Script; timing: Timing; scenes: Record<string, ComponentType>; Setting?: ComponentType; guides: boolean }> = ({ script, timing, scenes, Setting, guides }) => {
  const frame = useCurrentFrame();
  const theme = THEMES[script.substyle];
  if (!theme) throw new Error(`Unknown substyle "${script.substyle}". Known: ${Object.keys(THEMES).join(', ')}`);
  const Backdrop = BACKDROPS[script.substyle];
  const lastWord = timing.scenes.at(-1)!.words.at(-1)!.end;
  return (
    <AbsoluteFill style={{ background: theme.bg, color: theme.fg }}>
      <Backdrop />
      {/* A place this video stays in: it holds still while scenes come and go. */}
      {Setting ? <Setting /> : null}
      {timing.scenes.map((s, i) => {
        const Scene = scenes[s.id];
        if (!Scene) throw new Error(`Video.tsx exports no scene "${s.id}"`);
        return (
          <Sequence key={s.id} name={s.id} from={s.start} durationInFrames={s.end - s.start}>
            <SceneCtx.Provider value={{ theme, scene: s }}><Arrive theme={theme} first={i === 0}><Scene /></Arrive></SceneCtx.Provider>
          </Sequence>
        );
      })}
      {/* Finish: vignette and film grain bind every substyle to one camera. */}
      <AbsoluteFill style={{ background: 'radial-gradient(120% 85% at 50% 45%, transparent 55%, rgba(0,0,0,.34))' }} />
      <AbsoluteFill style={{ backgroundImage: `url(${grain()})`, backgroundPosition: `${(frame * 97) % 256}px ${(frame * 61) % 256}px`, opacity: 0.09, mixBlendMode: 'overlay' }} />
      <Climb />
      <Captions script={script} timing={timing} />
      <Sequence name="Sign-off" from={lastWord + 14}><SignOff theme={theme} /></Sequence>
      {guides ? <Guides /> : null}
      <Audio src={staticFile(`${script.slug}/voice.mp3`)} />
      <Audio src={staticFile(`${script.slug}/score.mp3`)} />
    </AbsoluteFill>
  );
};
