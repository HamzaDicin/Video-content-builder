// Script parsing and word alignment. Pure functions, no I/O.
//
// `say` syntax inside script.json:
//   {$25|twenty-five dollars}  captions show "$25", the voice says the words
//   *word*                     emphasis: captions set it in the gold serif
//   [pause]                    a longer silence, never captioned (ElevenLabs takes other tags too)

export const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const splitWords = (s) => s.split(/[\s\-–—]+/).map(norm).filter(Boolean);

export const parseSay = (say) => {
  const tokens = [];
  const re = /\[[^\]]*\]|(\*?)\{([^|{}]+)\|([^{}]+)\}(\*?)([.,!?;:…]*)|\S+/g;
  let emOpen = false;
  for (const m of say.matchAll(re)) {
    if (m[0].startsWith('[')) continue;
    let display = m[0], spoken, em;
    if (m[2]) {
      display = m[2].trim() + m[5];
      spoken = splitWords(m[3]);
      em = Boolean(m[1]) || emOpen;
      if (m[1] && !m[4]) emOpen = true;
      if (!m[1] && m[4]) emOpen = false;
    } else {
      const stars = (display.match(/\*/g) ?? []).length;
      em = emOpen || stars > 0;
      if (stars === 1) emOpen = !emOpen;
      display = display.replaceAll('*', '');
      spoken = splitWords(display);
    }
    if (spoken.length) tokens.push({ display, spoken, em });
    else if (tokens.length && display) tokens.at(-1).display += ` ${display}`; // lone dash etc.
  }
  return tokens;
};

export const sayToVoice = (say) =>
  say.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1').replaceAll('*', '').replace(/\s+/g, ' ').trim();

export const voiceText = (script) => script.scenes.map((s) => sayToVoice(s.say)).join('\n\n');

export const validateScript = (script) => {
  const errs = [];
  for (const k of ['slug', 'title', 'substyle']) if (!script[k]) errs.push(`missing "${k}"`);
  if (!Array.isArray(script.scenes) || !script.scenes.length) errs.push('"scenes" must be a non-empty array');
  const ids = new Set();
  for (const s of script.scenes ?? []) {
    if (!s.id || ids.has(s.id)) errs.push(`scene id missing or duplicated: ${s.id}`);
    ids.add(s.id);
    if (!s.say || !parseSay(s.say).length) errs.push(`scene "${s.id}" has nothing to say`);
  }
  if (errs.length) throw new Error(`script.json: ${errs.join('; ')}`);
  return script;
};

const similar = (a, b) => a === b || (a.length > 3 && b.length > 3 && a.slice(0, 4) === b.slice(0, 4));

/**
 * Align script words to heard words, which may differ ("25" vs "twenty five").
 * Returns one {start,end,exact} per script word; unheard words are interpolated.
 */
export const align = (want, heardRaw) => {
  const heard = heardRaw.flatMap((h) => {
    const parts = splitWords(h.text);
    const step = (h.end - h.start) / Math.max(1, parts.length);
    return parts.map((text, i) => ({ text, start: h.start + i * step, end: h.start + (i + 1) * step }));
  });
  if (!heard.length) throw new Error('No heard words to align');
  const n = want.length, m = heard.length;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 0; i <= n; i++) D[i][0] = i;
  for (let j = 0; j <= m; j++) D[0][j] = j;
  const sub = (i, j) => (want[i] === heard[j].text ? 0 : similar(want[i], heard[j].text) ? 0.4 : 1.1);
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      D[i][j] = Math.min(D[i - 1][j - 1] + sub(i - 1, j - 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const out = new Array(n).fill(null);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    if (D[i][j] === D[i - 1][j - 1] + sub(i - 1, j - 1)) {
      const h = heard[j - 1];
      out[i - 1] = { start: h.start, end: h.end, exact: similar(want[i - 1], h.text) };
      i--; j--;
    } else if (D[i][j] === D[i - 1][j] + 1) i--;
    else j--;
  }
  const last = heard.at(-1).end;
  for (let i = 0; i < n; i++) {
    if (out[i]) continue;
    let k = i;
    while (k < n && !out[k]) k++;
    // Share the gap, borrowing the previous word's slot when there is no gap.
    const from = i > 0 ? i - 1 : i;
    const a = i > 0 ? out[i - 1].start : 0;
    const b = k < n ? out[k].start : Math.max(last, i > 0 ? out[i - 1].end : 0);
    const step = (b - a) / (k - from);
    for (let q = from; q < k; q++)
      out[q] = { start: a + (q - from) * step, end: a + (q - from + 1) * step, exact: q < i ? out[q].exact : false };
  }
  return { words: out, matched: out.filter((w) => w.exact).length / n };
};

/**
 * ElevenLabs can report the first word after a pause up to 0.7s late. Where the audio shows
 * sound resuming just before a sentence or clause starts, trust the audio.
 * `silences` is [{start,end}] in seconds.
 */
export const snapToSilences = (heard, silences) => {
  const out = heard.map((w) => ({ ...w }));
  for (const gap of silences) {
    let best = -1;
    for (let i = 1; i < out.length; i++) {
      if (!/[.,!?;:…—]["”']?$/.test(out[i - 1].text)) continue;
      if (best < 0 || Math.abs(heard[i].start - gap.end) < Math.abs(heard[best].start - gap.end)) best = i;
    }
    if (best < 0) continue;
    const late = heard[best].start - gap.end;
    if (late < 0.05 || late > 0.8 || gap.end <= out[best - 1].start) continue;
    out[best].start = gap.end;
    out[best - 1].end = Math.max(out[best - 1].start + 0.05, Math.min(out[best - 1].end, gap.start));
  }
  return out;
};

export const FPS = 30;
const TAIL_SECONDS = 2.2; // the sign-off holds after the last word

export const buildTiming = (script, heard, audioSeconds) => {
  const scenes = script.scenes.map((s) => ({ id: s.id, tokens: parseSay(s.say) }));
  const { words, matched } = align(scenes.flatMap((s) => s.tokens.flatMap((t) => t.spoken)), heard);
  const f = (sec) => Math.round(sec * FPS);
  let w = 0;
  const timed = scenes.map((s) => ({
    id: s.id,
    words: s.tokens.map((t) => {
      const span = words.slice(w, (w += t.spoken.length));
      return { text: t.display, spoken: t.spoken, em: t.em, start: f(span[0].start), end: Math.max(f(span[0].start) + 1, f(span.at(-1).end)) };
    }),
  }));
  const durationInFrames = f(Math.max(audioSeconds, words.at(-1).end) + TAIL_SECONDS);
  // Cut a hair before the first word so the new picture is already there when it is spoken.
  const starts = timed.map((s, i) => {
    if (i === 0) return 0;
    const first = s.words[0].start, prevEnd = timed[i - 1].words.at(-1).end;
    return Math.max(prevEnd < first ? Math.ceil((prevEnd + first) / 2) : first - 1, first - 5);
  });
  return {
    fps: FPS,
    audioSeconds,
    matched: Number(matched.toFixed(3)),
    durationInFrames,
    scenes: timed.map((s, i) => ({ id: s.id, start: starts[i], end: starts[i + 1] ?? durationInFrames, words: s.words })),
  };
};

/** ElevenLabs character alignment -> words, ignoring [audio tags]. */
export const charsToWords = ({ characters, character_start_times_seconds: s, character_end_times_seconds: e }) => {
  const words = [];
  let cur = null, tag = false;
  characters.forEach((c, i) => {
    if (c === '[') tag = true;
    if (tag || /\s/.test(c)) { cur = null; if (c === ']') tag = false; return; }
    if (!cur) words.push((cur = { text: '', start: s[i], end: e[i] }));
    cur.text += c;
    cur.end = e[i];
  });
  return words;
};

/** "word start end" separated by newlines or "|", or the connector's words JSON. */
export const parseHeard = (raw) => {
  const text = raw.trim();
  if (/^[[{]/.test(text)) {
    const j = JSON.parse(text);
    return (Array.isArray(j) ? j : j.words).filter((x) => !x.type || x.type === 'word');
  }
  return text.split(/[\n|]+/).filter((l) => l.trim()).map((line) => {
    const m = line.trim().match(/^(.+?)\s+([\d.]+)\s+([\d.]+)$/);
    if (!m) throw new Error(`Bad word line: "${line}" (expected: word start end)`);
    return { text: m[1], start: Number(m[2]), end: Number(m[3]) };
  });
};
