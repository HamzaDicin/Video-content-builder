// The neighbours. Their looks are fixed: viewers come back for them, so never recolour or restyle one.
import { at, circ, clamp, g, P, path, rect, rnd } from './draw.mjs';

export const CAST = {
  baker: { size: 1, skin: '#B9784F', shirt: P.white, hair: 'hat', pants: P.ink, role: 'Owns the corner bakery. Kind, proud, rarely surprised.' },
  boy: { size: 0.78, skin: '#8A5332', shirt: P.teal, hair: 'curly', pants: P.ink, role: 'Tries everything first.' },
  neighbour: { size: 0.95, skin: '#6E4028', shirt: P.coral, hair: 'scarf', skirt: true, pants: P.ink, role: 'Coral headscarf, teal house. The heart of the street.' },
  striker: { size: 0.95, skin: '#7A4A2E', shirt: P.pink, hair: 'short', pants: P.ink, role: 'Always has a ball. Always late.' },
  mina: { size: 0.93, skin: '#C98E66', shirt: P.plum2, hair: 'bun', skirt: true, pants: P.ink, role: 'Busy, polite, says she is fine.' },
  nan: { size: 0.88, skin: '#A9683F', shirt: P.sun, hair: 'nan', pants: P.plum, role: 'White hair. Has seen it all.' },
  suit: { size: 1.06, skin: '#C98E66', shirt: P.ink, hair: 'short', tie: true, pants: P.plum2, role: 'Coral tie. Everybody\'s boss.' },
};

const HAIR = '#1E0F22';
const hairOf = {
  bun: () => circ(0, -243, 18, HAIR) + path('M-38 -190 Q-42 -236 0 -236 Q42 -236 38 -190 Q20 -214 0 -212 Q-20 -214 -38 -190Z', HAIR),
  short: () => path('M-38 -192 Q-42 -236 0 -236 Q42 -236 38 -192 Q24 -212 -4 -208 Q-24 -206 -38 -192Z', HAIR),
  nan: () => circ(0, -240, 15, '#E6DDEA') + path('M-39 -186 Q-44 -238 0 -238 Q44 -238 39 -186 Q24 -214 0 -214 Q-24 -214 -39 -186Z', '#E6DDEA'),
  curly: () => [-32, -16, 2, 20, 34].map((k, i) => circ(k, -222 - (i % 2) * 10, 20, HAIR)).join('') + circ(-38, -200, 13, HAIR) + circ(38, -200, 13, HAIR),
  hat: () => path('M-40 -222 Q-58 -268 -18 -264 Q0 -284 20 -264 Q58 -266 40 -222Z', P.white) + rect(-37, -230, 74, 20, P.white) + rect(-37, -214, 74, 5, P.shade),
  scarf: (c) => path('M-36 -196 Q0 -240 36 -196 Q44 -236 0 -240 Q-44 -236 -36 -196Z', c),
};
const MOUTH = {
  smile: path('M-13 -172 Q0 -158 13 -172', 'none', P.ink, 4.5),
  grin: path('M-15 -174 Q0 -150 15 -174Z', P.ink),
  o: circ(0, -165, 7, P.ink),
  flat: path('M-10 -166 H10', 'none', P.ink, 4.5),
  sad: path('M-12 -160 Q0 -173 12 -160', 'none', P.ink, 4.5),
};

/**
 * One neighbour standing at (x, y): y is the ground under their feet, 1216 on the pavement.
 *   face   smile | grin | o | flat | sad       look   -1..1, eyes to the left or right
 *   left, right  arm angle in degrees: 0 hangs down, 90 straight out, 170 up. `hold: true` brings both hands to the front
 *   walk   step phase in radians (0 = standing)  hop  pixels off the ground  lean  degrees
 *   item   SVG held in front at chest height     marks [{x, y, r, p}] teal marks on the body, p from 0 to 1
 *   frame  pass the frame so they blink and breathe
 */
export const person = (id, { x, y = 1216, face = 'smile', look = 0, left = 12, right = 12, hold = false, walk = 0, hop = 0, lean = 0, item = '', marks = [], sleepy = false, frame = 0, scale = 1 } = {}) => {
  const c = CAST[id];
  if (!c) throw new Error(`No neighbour called "${id}". The cast: ${Object.keys(CAST).join(', ')}`);
  const arm = (side, a) => {
    const r = (a * Math.PI) / 180, sx = side * 32, sy = -128;
    return path(`M${sx} ${sy} Q${sx + side * (38 * Math.sin(r) + 9)} ${sy + 38 * Math.cos(r)} ${sx + side * 68 * Math.sin(r)} ${sy + 68 * Math.cos(r)}`, 'none', c.skin, 17);
  };
  const held = (side) => path(`M${side * 34} -128 Q${side * 46} -88 ${side * 12} -84`, 'none', c.skin, 17);
  const step = Math.sin(walk) * 15, lift = (k) => Math.max(0, Math.cos(walk + k)) * (walk ? 9 : 0);
  const leg = (bx, dx, up) => path(`M${bx} -66 L${bx + dx} ${-up}`, 'none', c.pants, 22) + path(`M${bx + dx - 6} ${-up} H${bx + dx + 7}`, 'none', P.white, 14);
  const shut = sleepy || (frame + Math.floor(rnd(id) * 110)) % 110 < 4;
  const eye = (ex) => (shut ? path(`M${ex - 6} -185 H${ex + 6}`, 'none', P.ink, 4) : circ(ex + look * 7, -186, 4.8, P.ink));
  const breathe = 1 + 0.008 * Math.sin(frame / 11 + rnd(id) * 6);
  const head = (c.hair === 'scarf' ? path('M-44 -176 Q-52 -242 0 -242 Q52 -242 44 -176 Q48 -140 0 -134 Q-48 -140 -44 -176Z', c.shirt) : '') +
    `<ellipse cx="0" cy="-186" rx="34" ry="36" fill="${c.skin}"/>` + hairOf[c.hair](c.shirt) + eye(-12) + eye(12) + g(MOUTH[face] ?? MOUTH.smile, `translate(${look * 5} 0)`);
  const body = path(c.skirt ? 'M-30 -138 Q0 -150 30 -138 L48 -38 H-48Z' : 'M-34 -126 Q-32 -142 0 -142 Q32 -142 34 -126 L32 -58 H-32Z', c.shirt) +
    path(c.skirt ? 'M8 -144 Q24 -143 30 -138 L48 -38 H14Z' : 'M8 -142 Q32 -142 34 -126 L32 -58 H12Z', P.ink, '', 0, 'opacity=".16"') +
    (c.tie ? path('M-15 -143 L0 -122 L15 -143Z', P.white) + path('M0 -136 L10 -98 L0 -70 L-10 -98Z', P.coral) : '');
  const spots = marks.filter((m) => (m.p ?? 1) > 0).map((m) => at(m.x, m.y, m.p ?? 1, mark(0, 0, m.r ?? 9, `${id}${m.x}${m.y}`, m.fill, m.heart))).join('');
  const k = c.size * scale;
  return `<ellipse cx="${x}" cy="${y + 4}" rx="${(52 - clamp(hop / 12, 0, 26)) * k}" ry="${9 * k}" fill="${P.ink}" opacity=".26"/>` +
    g(leg(-16, step, lift(0)) + leg(16, -step, lift(Math.PI)) +
      g((hold ? '' : arm(-1, left) + arm(1, right)) + body + rect(-9, -152, 18, 18, c.skin) + head + (hold ? held(-1) + held(1) : '') + g(item, 'translate(0 -92)') + spots, `scale(1 ${breathe})`),
    `translate(${x} ${y - hop}) rotate(${lean}) scale(${k})`);
};

/** A teal mark: an uneven blot, or a heart. */
export const mark = (x, y, r, seed = 'm', fill = P.teal, heart = false) => heart
  ? g(path('M0 26 C-36 2 -30 -26 -12 -24 Q-2 -22 0 -11 Q2 -22 12 -24 C30 -26 36 2 0 26Z', fill), `translate(${x} ${y}) scale(${r / 22})`)
  : circ(x, y, r, fill) + Array.from({ length: 7 }, (_, i) => { const a = i * 0.9 + rnd(`${seed}a${i}`) * 0.6, d = r * (0.85 + 0.5 * rnd(`${seed}d${i}`)); return circ(x + d * Math.cos(a), y + d * Math.sin(a), r * (0.2 + 0.24 * rnd(`${seed}r${i}`)), fill); }).join('');

/** Head and shoulders, for counting people: `p` from 0 to 1 covers them in marks. */
export const head = (x, y, s, { marked = false, fill = P.white } = {}) =>
  g(circ(0, -18, 20, fill) + path('M-32 40 Q-32 8 0 8 Q32 8 32 40Z', fill) + (marked ? mark(-6, -20, 7, `h${x}`) + mark(10, 24, 9, `k${x}`) : ''), `translate(${x} ${y}) scale(${s})`);
