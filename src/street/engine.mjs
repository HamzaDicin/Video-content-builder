// Turns a video's scenes.mjs + timing.json into one SVG per frame.
import { at, circ, clamp, ease, g, H, lerp, P, path, rect, text, textWidth, W } from './draw.mjs';
import { front, sky, street } from './street.mjs';

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const SAFE_WIDTH = 880, CAPTION = 58, GAP = 42;
const JUMP = 16; // frames a time jump takes

/** What a scene function receives. `t` counts from the scene's first frame. */
export const context = (scene, frame, timing) => {
  const t = frame - scene.start;
  const when = (word, nth = 1) => {
    const w = norm(word), hit = scene.words.filter((x) => norm(x.text) === w || x.spoken.includes(w))[nth - 1];
    if (!hit) throw new Error(`Scene "${scene.id}": "${word}" (#${nth}) is not spoken here. Words: ${scene.words.map((x) => x.text).join(' ')}`);
    return hit.start - scene.start;
  };
  /** 0 to 1 from a frame, or from the frame a word is spoken, over `frames`. */
  const p = (from, frames = 14, e = ease.out) => e(clamp((t - (typeof from === 'string' ? when(from) : from)) / frames));
  return { t, frame, at: when, p, pop: (from, frames = 12) => p(from, frames, ease.pop), duration: scene.end - scene.start, last: timing.scenes.at(-1).words.at(-1).end - scene.start };
};

/** Lines that fit the caption width, broken at punctuation, pauses and scene changes. */
export const captionPages = (timing) => timing.scenes.flatMap((s) => {
  const pages = [];
  let cur = [];
  s.words.forEach((w, i) => {
    cur.push(w);
    const next = s.words[i + 1];
    const wide = next && [...cur, next].reduce((a, x) => a + textWidth(x.text.toUpperCase(), CAPTION) + GAP, -GAP) > SAFE_WIDTH;
    if (!next || /[.,!?;:…]["”']?$/.test(w.text) || next.start - w.end > 10 || cur.length >= 4 || wide) { pages.push({ words: cur, end: Math.min(next?.start ?? s.end, w.end + 14, s.end) }); cur = []; }
  });
  return pages;
});

const captions = (pages, frame) => {
  const page = pages.find((q) => frame >= q.words[0].start - 1 && frame < q.end);
  if (!page) return '';
  const ws = page.words.map((w) => textWidth(w.text.toUpperCase(), CAPTION)), total = ws.reduce((a, b) => a + b + GAP, -GAP), k = Math.min(1, SAFE_WIDTH / total);
  let x = -total / 2;
  return g(page.words.map((w, i) => {
    const said = frame >= w.start, now = said && frame < (page.words[i + 1]?.start ?? page.end), cx = x + ws[i] / 2;
    x += ws[i] + GAP;
    return at(cx, 0, now ? 1 + 0.1 * (1 - clamp((frame - w.start) / 5)) : 1, (now ? rect(-ws[i] / 2 - 18, -65, ws[i] + 36, 88, w.em ? P.coral : P.sun, 16) : '') + text(0, 0, CAPTION, w.text.toUpperCase(), { anchor: 'middle', fill: now && !w.em ? P.ink : P.white, outline: now ? 0 : 14, extra: said ? '' : 'opacity=".72"' }));
  }).join(''), `translate(540 1429) scale(${k})`);
};

/** The teal street sign: the channel's logo. */
export const sign = (x = 96, y = 250, s = 1) => at(x + 186, y + 52, s, rect(-186, -52, 372, 104, P.teal, 16) + rect(-177, -43, 354, 86, 'none', 10, `stroke="${P.white}" stroke-width="5"`) + text(0, 21, 58, 'WHAT IF', { anchor: 'middle' }));
const chip = (label, p) => at(96, 318, p, rect(0, -48, textWidth(label, 62) + 64, 96, P.ink, 18) + text(32, 22, 62, label, { fill: P.sun }));
const headline = (lines, p, top) => lines.map((l, i) => {
  const size = Math.min(104, (SAFE_WIDTH + 30) / textWidth(l, 1)), q = clamp(p * 1.5 - i * 0.25);
  return q <= 0 ? '' : g(text(96, top + i * 106, size, l, { outline: 20 }), `translate(0 ${(1 - q) * 46})`, `opacity="${clamp(q * 2)}"`);
}).join('');

/** Same ending on every video: the sign again, waiting for the next rule. It matches frame 0, so the video loops. */
const signOff = (p, brand) => p <= 0 ? '' : at(540, 430, lerp(0.8, 1, p), rect(-444, -196, 888, 330, P.ink, 34, `opacity="${0.94 * clamp(p * 2)}"`) + g(sign(-186, -164, 1) + text(0, 24, 74, 'NEW RULE', { anchor: 'middle' }) + text(0, 92, Math.min(52, 800 / textWidth(brand.signoff.toUpperCase(), 1)), brand.signoff.toUpperCase(), { anchor: 'middle', fill: P.sun }), '', `opacity="${clamp(p * 2)}"`));

const guides = () => [[0, 0, 1080, 200], [960, 860, 120, 700], [0, 1560, 1080, 360]].map(([x, y, w, h]) => rect(x, y, w, h, '#00C8FF', 0, 'opacity=".3"')).join('');

/** video = { scenes, timing, brand }. Returns (frame, {guides}) => SVG string. */
export const film = ({ scenes, timing, brand }) => {
  for (const s of timing.scenes) if (typeof scenes[s.id] !== 'function') throw new Error(`scenes.mjs has no scene "${s.id}"`);
  const pages = captionPages(timing), end = timing.scenes.at(-1).words.at(-1).end;
  const still = (i, frame) => ({ night: 0, lights: [0, 0, 0, 0, 0], camera: {}, ...scenes[timing.scenes[i].id](context(timing.scenes[i], frame, timing)) });
  return (frame, opts = {}) => {
    const i = Math.max(0, timing.scenes.findLastIndex((s) => frame >= s.start)), scene = timing.scenes[i], t = frame - scene.start;
    const shot = still(i, frame), prev = i && t < JUMP ? still(i - 1, scene.start - 1) : null;
    // Between scenes the camera and light carry on from where they were: nothing ever cuts away from the street.
    const q = prev ? ease.inOut(clamp(t / JUMP)) : 1;
    const cam = { x: 540, y: 960, zoom: 1, ...shot.camera }, was = { x: 540, y: 960, zoom: 1, ...prev?.camera };
    const zoom = lerp(was.zoom, cam.zoom, q), x = lerp(was.x, cam.x, q), y = lerp(was.y, cam.y, q);
    let night = prev ? lerp(prev.night, shot.night, q) : shot.night;
    if (prev && shot.clock) night = clamp(night + (shot.night > 0.5 ? -1 : 1) * Math.sin(q * Math.PI) * 0.85); // days flash past
    const lights = shot.lights.map((v, k) => (prev ? lerp(prev.lights[k], v, q) : v));
    const world = { ...shot, night, lights, frame };
    const top = shot.question || shot.clock ? 462 : 350, cover = ease.out(clamp((frame - end - 12) / 12));
    const over = (shot.question ? sign(96, 250, 1) : shot.clock ? chip(shot.clock, prev ? lerp(0.6, 1, ease.pop(clamp(t / 10))) : 1) : '') +
      (shot.headline ? headline(shot.headline, i === 0 ? 1 : clamp((t - (shot.headlineAt ?? 4)) / 14), top) : '') + (shot.over ?? '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${sky(night, frame)}` +
      g(street(world) + (shot.people ?? '') + front(world), `translate(540 960) scale(${zoom.toFixed(4)}) translate(${-x.toFixed(2)} ${-y.toFixed(2)})`) +
      g(over, '', cover ? `opacity="${1 - cover}"` : '') + captions(pages, frame) + signOff(cover, brand) + (opts.guides ? guides() : '') + '</svg>';
  };
};
