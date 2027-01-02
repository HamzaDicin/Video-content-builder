// The street. Five houses, one lamp, one pink cat: the same in every video, whatever the rule does to them.
import { at, circ, clamp, g, lerp, mix, P, path, rect, rnd, text, textWidth, W, H } from './draw.mjs';

export const GROUND = 1200;
/** Centre of each house, left to right, for placing people and props. */
export const HOUSES = { bakery: 95, teal: 294, yellow: 506, pink: 736, plum: 966 };

const window_ = (x, y, w, h, lit, r = 4, inside = '') => {
  const id = `w${x}${y}`;
  return rect(x - 7, y - 7, w + 14, h + 14, P.white, r + 4) + rect(x, y, w, h, mix(P.ink, P.sun, lit), r) +
    (lit > 0.05 ? rect(x, y + h * 0.55, w, h * 0.45, P.sun2, r, `opacity="${0.55 * lit}"`) : '') +
    (lit < 0.9 ? path(`M${x + w * 0.15} ${y + h * 0.55} L${x + w * 0.55} ${y + h * 0.12}`, 'none', P.plum2, 5, `opacity="${0.8 * (1 - lit)}"`) : '') +
    (inside ? `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` : '') +
    path(`M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}`, 'none', P.white, 5) + rect(x - 12, y + h + 4, w + 24, 10, P.white, 3);
};
const shade = (x, y, w, h) => rect(x + w * 0.72, y, w * 0.28, h, P.ink, 0, 'opacity=".14"');

/** Sky, sun and moon. `night` runs from 0 (day) to 1 (night). It never moves with the camera. */
export const sky = (night, frame = 0) => {
  // Day to night goes through a coral dusk; mixing yellow straight into purple turns to mud.
  const c = [['#FFC629', '#C2456B', '#2B1445'], ['#FFD558', '#FF7A5C', '#5A2A7A'], ['#FFE9A3', '#FFC078', '#A8487F']].map(([d, dusk, k]) => (night < 0.5 ? mix(d, dusk, night * 2) : mix(dusk, k, night * 2 - 1)));
  const stars = night < 0.15 ? '' : Array.from({ length: 46 }, (_, i) => circ(rnd(`s${i}`) * W, rnd(`t${i}`) * 640, 1.6 + rnd(`r${i}`) * 3, P.white, `opacity="${(night * (0.3 + 0.5 * rnd(`o${i}`)) * (0.75 + 0.25 * Math.sin(frame / 9 + i * 2))).toFixed(2)}"`)).join('');
  const drift = (frame * 0.35) % 1400;
  return `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".45" stop-color="${c[1]}"/><stop offset=".66" stop-color="${c[2]}"/></linearGradient>` + rect(0, 0, W, H, 'url(#sky)') + stars +
    circ(945, lerp(330, 900, night), 78, P.white, `opacity="${clamp(1 - night * 2)}"`) +
    (night > 0.6 ? g(path('M0 -62 A62 62 0 1 1 -60 16 A50 50 0 0 0 0 -62Z', P.sun2), `translate(958 ${lerp(900, 300, night)}) rotate(14)`, `opacity="${clamp(night * 2.5 - 1.5)}"`) : '') +
    g(path('M60 470 q40 -60 100 -30 q50 -60 110 0 q60 -10 60 40 H60Z', P.white), `translate(${drift - 150} 130)`, `opacity="${0.7 * (1 - night)}"`);
};

/**
 * Everything on the ground.
 *   night  0..1      lights [5 values 0..1], one per house     lift [5 pixel values] raises a house off the ground
 *   inside {bakery, teal, yellow, pink, plum}: SVG seen through that house's big window
 *   behind SVG between the houses and the pavement (things in doorways)
 *   cat    {sleep: true} curls it up
 */
export const street = ({ night = 0, lights = [0, 0, 0, 0, 0], lift = [0, 0, 0, 0, 0], inside = {}, behind = '', cat = {}, frame = 0 } = {}) => {
  const G = GROUND, o = [], [a, b, c, d, e] = lights, house = (i, s) => g(s, `translate(0 ${-lift[i]})`);
  o.push(path(`M-400 ${G} V800 L-200 720 L-10 800 L70 740 L150 800 V770 H260 V830 L350 760 L430 830 V720 H520 V800 L620 730 L710 800 V760 H820 V820 L900 750 L990 820 V780 H1480 V${G}Z`, mix('#F5A623', '#45205F', night), '', 0, `opacity="${lerp(0.45, 0.75, night)}"`));
  o.push(house(0, rect(-200, 800, 402, G - 800, P.coral) + shade(-12, 800, 214, G - 800) + rect(-210, 780, 420, 30, P.white, 4) + window_(28, 845, 54, 76, a) + window_(116, 845, 54, 76, a) + window_(-60, 845, 54, 76, a) +
    rect(8, 1010, 180, 190, P.ink, 4) + rect(16, 1020, 104, 112, mix(P.plum, P.sun, a), 4) + [34, 68, 100].map((x) => path(`M${x - 14} 1118 q14 -24 28 0Z`, P.bread)).join('') + rect(16, 1118, 104, 8, P.white) + rect(128, 1020, 50, 180, P.teal2, 3) + circ(137, 1110, 4, P.sun) +
    Array.from({ length: 12 }, (_, k) => path(`M${-208 + k * 34} 965 h34 v44 q-17 20 -34 0Z`, k % 2 ? P.white : P.coral2)).join('') + text(95, 958, 30, 'BAKERY', { anchor: 'middle' })));
  o.push(house(1, rect(206, 640, 176, G - 640, P.teal) + shade(206, 640, 176, G - 640) + path('M196 646 L294 556 L392 646Z', P.plum) + path('M294 556 L392 646 H330Z', P.ink, '', 0, 'opacity=".25"') + rect(338, 566, 24, 60, P.plum) + window_(236, 690, 46, 70, b, 22) + window_(308, 690, 46, 70, b, 22) + window_(236, 812, 118, 92, b, 4, inside.teal) + window_(236, 962, 46, 70, b) + rect(306, 1030, 56, 170, P.sun, 26) + rect(312, 1036, 44, 164, P.coral2, 22) + circ(346, 1116, 4, P.sun)));
  o.push(house(2, path(`M386 ${G} V842 L506 712 L626 842 V${G}Z`, P.sun) + path(`M560 770 L626 842 V${G} H560Z`, P.ink, '', 0, 'opacity=".12"') + path('M374 856 L506 712 L638 856', 'none', P.plum, 24) + circ(506, 820, 30, P.white) + circ(506, 820, 22, mix(P.ink, P.sun2, c)) + window_(416, 896, 70, 86, c, 4, inside.yellow) + window_(528, 896, 70, 86, c) + rect(470, 1030, 74, 170, P.plum, 6) + rect(480, 1042, 54, 56, mix(P.plum2, P.sun2, c), 4) + circ(482, 1126, 5, P.sun)));
  o.push(house(3, rect(660, 676, 70, 54, P.plum2, 6) + path('M668 730 V752 M722 730 V752', 'none', P.ink, 7) + rect(634, 750, 204, G - 750, P.pink) + shade(634, 750, 204, G - 750) + rect(626, 738, 220, 22, P.plum, 3) + window_(660, 790, 60, 66, d) + window_(752, 790, 60, 66, d) + window_(660, 912, 152, 92, d, 4, inside.pink) + rect(648, 1020, 176, 8, P.plum) + Array.from({ length: 9 }, (_, k) => rect(652 + k * 20.5, 980, 5, 42, P.plum)).join('') + rect(648, 976, 176, 8, P.plum) + rect(706, 1050, 64, 150, P.teal2, 4) + circ(758, 1126, 4, P.sun)));
  o.push(house(4, path(`M846 ${G} V800 Q846 690 966 690 H1400 V${G}Z`, P.plum2) + path(`M1030 690 H1400 V${G} H1030Z`, P.ink, '', 0, 'opacity=".18"') + window_(880, 790, 64, 90, e, 30, inside.plum) + window_(988, 790, 64, 90, e, 30) + window_(880, 950, 64, 74, e) + rect(984, 1016, 78, 184, P.coral, 38) + circ(998, 1116, 5, P.sun)));
  o.push(behind);
  o.push(rect(-400, G, 1880, 34, P.white), rect(-400, G + 26, 1880, 10, mix('#E8D9B0', '#C9B2CF', night)), rect(-400, G + 34, 1880, 900, P.ink), path(`M-400 ${G + 112} H1480`, 'none', P.sun, 9, 'stroke-dasharray="70 56"'));
  o.push((night > 0.1 ? `<radialGradient id="lamp"><stop offset="0" stop-color="${P.sun2}" stop-opacity="${0.75 * night}"/><stop offset="1" stop-color="${P.sun2}" stop-opacity="0"/></radialGradient>` + circ(858, 930, 170, 'url(#lamp)') : '') +
    path(`M858 ${G + 10} V944`, 'none', P.ink, 13) + rect(840, G - 6, 36, 20, P.ink, 4) + path('M834 944 L842 902 H874 L882 944Z', mix(P.white, P.sun2, night)) + path('M832 902 H884 L868 884 H848Z', P.ink));
  return o.join('');
};

/** The near wall, planter and cat, in front of everybody. */
export const front = ({ night = 0, cat = {}, frame = 0 } = {}) => {
  const tail = Math.sin(frame / 14) * 9, blink = frame % 97 < 4 || cat.sleep;
  return rect(-400, 1560, 1880, 26, mix(P.white, '#8E6E97', night)) + rect(-400, 1586, 1880, 800, mix('#4B2160', '#3E1D4D', night)) +
    [0, 1, 2, 3, 4].map((r) => path(`M-400 ${1660 + r * 84} H1480`, 'none', P.ink, 4, 'opacity=".5"')).join('') + Array.from({ length: 40 }, (_, k) => path(`M${-380 + (k % 10) * 190 + (Math.floor(k / 10) % 2) * 95} ${1586 + Math.floor(k / 10) * 84} v74`, 'none', P.ink, 4, 'opacity=".5"')).join('') +
    circ(70, 1600, 90, P.teal2) + circ(170, 1630, 70, P.teal) + circ(-10, 1640, 80, P.teal) + rect(-420, 1630, 680, 120, P.coral2, 10) + rect(-420, 1630, 680, 26, P.coral, 8) +
    g(path('M800 1590 q-10 -70 50 -76 q10 -50 20 -56 l16 18 h24 l16 -18 q14 40 2 76 q40 10 34 56Z', P.pink) + path(`M958 1580 q60 8 50 -50 q-6 -26 ${14 + tail} -36`, 'none', P.pink, 15) +
      (blink ? path('M874 1496 h12 M902 1496 h12', 'none', P.ink, 4) : circ(880 + (cat.look ?? 0) * 4, 1496, 5, P.ink) + circ(908 + (cat.look ?? 0) * 4, 1496, 5, P.ink)) + path('M886 1510 q8 8 16 0', 'none', P.ink, 4));
};

// ---- Props that come back. Add one here only when a second video needs it. ----

/** Speech bubble whose tail points at (x, y). `p` pops it in. */
export const bubble = (x, y, lines, { p = 1, size = 44, side = 0, fill = P.white, color = P.ink } = {}) => {
  const w = Math.max(...lines.map((l) => textWidth(l, size))) + 64, h = lines.length * size * 1.16 + 48, top = -44 - h, lx = -w / 2 + side * (w / 2 - 60);
  return at(x, y, p, rect(lx, top, w, h, fill, 30) + path(`M-20 ${-50} L0 0 L26 ${-50}Z`, fill) + lines.map((l, i) => text(lx + w / 2, top + 24 + size * (0.92 + i * 1.16), size, l, { fill: color, anchor: 'middle' })).join(''));
};
export const loaf = (burnt = false, bitten = 0) => path('M-48 14 Q-56 -20 0 -22 Q56 -20 48 14 Q46 20 36 20 H-36 Q-46 20 -48 14Z', burnt ? '#3A2430' : P.bread) + path('M-24 -12 l10 16 M-4 -14 l10 18 M18 -12 l10 16', 'none', burnt ? '#5B3A45' : '#F3B76B', 5) + (bitten ? circ(50, -8, 20 * bitten, P.white) : '');
export const ball = (x, y, r = 20, spin = 0) => g(circ(0, 0, r, P.white, `stroke="${P.ink}" stroke-width="${r * 0.2}"`) + path(`M${-r} 0 H${r} M0 ${-r} V${r}`, 'none', P.coral, 5), `translate(${x} ${y}) rotate(${spin})`);
export const bed = (x, y, { color = P.teal, tilt = 0, scale = 1 } = {}) => at(x, y, scale, rect(-130, -60, 260, 50, P.white, 10) + path('M-130 -40 H130 V-14 H-130Z', color) + rect(-142, -130, 18, 140, P.plum2, 6) + rect(128, -90, 18, 100, P.plum2, 6) + rect(-112, -88, 76, 36, P.white, 14) + rect(-112, -60, 76, 8, P.shade, 4), tilt);
export const kite = (x, y, hx, hy, sway = 0) => path(`M${hx} ${hy} Q${(hx + x) / 2 + 20} ${(hy + y) / 2 - 60} ${x} ${y}`, 'none', P.white, 4) + g(path('M-40 0 L0 -70 L40 0 L0 80Z', P.coral) + path('M0 -70 L40 0 L0 80Z', P.coral2) + path(`M0 80 q${20 + sway * 10} 30 -4 56 q${-20 - sway * 12} 26 8 50`, 'none', P.sun, 6), `translate(${x} ${y}) rotate(${sway * 12})`);
/** Thought cloud with your own drawing inside (about 380 x 230, centred on 0,0). Dots lead back to (fromX, fromY). */
export const dream = (x, y, fromX, fromY, inner, p = 1) => [0.2, 0.45, 0.68].map((k, i) => at(lerp(fromX, x, k), lerp(fromY, y, k), clamp(p * 3 - i * 0.5), circ(0, 0, 10 + i * 7, P.white))).join('') +
  at(x, y, clamp(p * 1.6 - 0.6), [[-170, 20, 74], [-96, -66, 84], [10, -92, 92], [118, -58, 84], [178, 24, 70], [96, 84, 78], [-16, 96, 84], [-118, 82, 70]].map(([a, b, r]) => circ(a, b, r, P.white)).join('') + rect(-170, -70, 340, 150, P.white, 40) + inner);
export const desk = (x, y, glow = 1) => g(rect(-70, -74, 140, 14, P.white, 4) + path('M-56 -60 V0 M56 -60 V0', 'none', P.white, 10) + rect(-34, -120, 68, 46, P.plum2, 6) + rect(-27, -113, 54, 32, mix(P.ink, P.sun2, glow), 3), `translate(${x} ${y})`);
