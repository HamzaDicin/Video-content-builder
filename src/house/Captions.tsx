import { type FC, useMemo } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import type { Script, Timing, Word } from './context';
import { FONT, GOLD, INK, SAFE, THEMES } from './theme';

const MAX_CHARS = 19, MAX_WORDS = 4;

/** Short pages that break at punctuation, pauses and scene cuts. */
const paginate = (timing: Timing, hidden: Set<string>) =>
  timing.scenes.filter((s) => !hidden.has(s.id)).flatMap((s) => {
    const pages: { words: Word[]; end: number }[] = [];
    let cur: Word[] = [];
    for (const [i, w] of s.words.entries()) {
      cur.push(w);
      const next = s.words[i + 1];
      const chars = [...cur, ...(next ? [next] : [])].map((x) => x.text).join(' ').length;
      if (!next || /[.,!?;:…]["”']?$/.test(w.text) || next.start - w.end > 10 || cur.length >= MAX_WORDS || chars > MAX_CHARS) {
        pages.push({ words: cur, end: Math.min(next?.start ?? s.end, w.end + 14, s.end) });
        cur = [];
      }
    }
    return pages;
  });

export const Captions: FC<{ script: Script; timing: Timing }> = ({ script, timing }) => {
  const frame = useCurrentFrame();
  const pages = useMemo(() => paginate(timing, new Set(script.scenes.filter((s) => s.captions === false).map((s) => s.id))), [script, timing]);
  const page = pages.find((p) => frame >= p.words[0].start - 1 && frame < p.end);
  if (!page) return null;
  const onLight = script.substyle === 'ledger';
  const theme = THEMES[script.substyle];
  return (
    <div style={{ position: 'absolute', left: SAFE.left, width: SAFE.right - SAFE.left, top: SAFE.captionY, translate: '0 -50%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', gap: '4px 20px' }}>
      {page.words.map((w, i) => {
        const said = frame >= w.start, now = said && frame < (page.words[i + 1]?.start ?? page.end);
        return (
          <span key={i} style={{
            fontFamily: w.em ? FONT.serif : FONT.display, fontStyle: w.em ? 'italic' : 'normal',
            fontSize: w.em ? 106 : 80, lineHeight: 1.08, textTransform: w.em ? 'none' : 'uppercase',
            color: now || (w.em && said) ? (onLight ? theme.accent : script.substyle === 'voltage' ? '#FFF4DC' : GOLD) : theme.fg,
            opacity: said ? 1 : 0.42,
            scale: interpolate(frame, [w.start - 1, w.start + 2, w.start + 6], [0.94, 1.07, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
            textShadow: onLight || script.substyle === 'voltage' ? 'none' : `0 4px 22px ${INK}`,
          }}>{w.text}</span>
        );
      })}
    </div>
  );
};
