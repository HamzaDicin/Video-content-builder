// Small SVG vocabulary. Every function returns a string; nothing here keeps state.
import { readFileSync } from 'node:fs';

export const W = 1080, H = 1920;
/** The whole palette. A Same Street video uses no other colour, apart from skin, hair and bread. */
export const P = {
  ink: '#2B1436', plum: '#4B2160', plum2: '#6B3584', sun: '#FFC629', sun2: '#FFE07A', coral: '#FF5A4F', coral2: '#D93F45',
  teal: '#12A594', teal2: '#0B7A74', white: '#FFF8E7', pink: '#FF9EB0', bread: '#D98A3D', shade: '#D9CBB4',
};
export const FONT = 'Dela Gothic One';
const widths = JSON.parse(readFileSync(new URL('./fonts/widths.json', import.meta.url), 'utf8'));
/** Width of a line of text in pixels, from the font's own metrics. */
export const textWidth = (s, size) => [...String(s)].reduce((w, c) => w + (widths[c] ?? 0.9), 0) * size;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, p) => a + (b - a) * p;
export const ease = {
  out: (p) => 1 - (1 - p) ** 3,
  inOut: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  /** Overshoots, then settles: for anything that pops in. */
  pop: (p) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2),
  /** Lands and bounces: for anything that falls. */
  drop: (p) => { const n = 7.5625, d = 2.75; return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + 0.75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + 0.9375 : n * (p -= 2.625 / d) * p + 0.984375; },
};
/** Repeatable "random" number from 0 to 1. Never use Math.random: frames are drawn in parallel. */
export const rnd = (seed) => { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const mix = (a, b, p) => `#${[1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), clamp(p))).toString(16).padStart(2, '0')).join('')}`;

const n = (v) => Math.round(v * 100) / 100;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const g = (inner, t = '', extra = '') => (inner ? `<g${t ? ` transform="${t}"` : ''} ${extra}>${inner}</g>` : '');
export const rect = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}" rx="${r}" fill="${fill}" ${extra}/>`;
export const circ = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(Math.max(0, r))}" fill="${fill}" ${extra}/>`;
export const path = (d, fill = 'none', stroke = '', w = 0, extra = '') => `<path d="${d}" fill="${fill}" ${stroke ? `stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ''} ${extra}/>`;
/** anchor: start | middle | end. `outline` draws an ink edge so the text reads on any background. */
export const text = (x, y, size, s, { fill = P.white, anchor = 'start', outline = 0, extra = '' } = {}) =>
  `<text x="${n(x)}" y="${n(y)}" font-family="${FONT}" font-size="${n(size)}" fill="${fill}" text-anchor="${anchor}" ${outline ? `stroke="${P.ink}" stroke-width="${outline}" paint-order="stroke" stroke-linejoin="round"` : ''} ${extra}>${esc(s)}</text>`;
/** Scale around a point. */
export const at = (x, y, s, inner, r = 0) => (s <= 0 ? '' : g(inner, `translate(${n(x)} ${n(y)}) rotate(${n(r)}) scale(${n(s)})`));
