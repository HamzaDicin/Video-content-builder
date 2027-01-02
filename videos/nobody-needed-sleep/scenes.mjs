/*
 * The street gains eight hours a night, and slowly finds out what it paid for them.
 * hook    Evening. The doorbell rings and every dark window comes on, one house after another.
 * night   3:00 AM: a kite, a football, a baker with fresh bread. It looks like freedom.
 * beds    Day 30: beds crash onto the pavement. The bar at the top fills by a third.
 * work    Day 100: the man in the suit walks in, and everyone is at a desk.
 * dark    Year 1: the teal house switches itself off. The dream she misses floats out of it.
 * payoff  Dreams rise from the other houses too, and the lights follow.
 */
import { at, ball, bed, bubble, CAST, circ, desk, dream, ease, g, GROUND, kite, lerp, loaf, P, path, person, rect, text } from '../../src/street/index.mjs';

const ON = [1, 1, 1, 1, 1];

/** The dream: the neighbour riding the pink cat over the moon. Centred on 0,0. */
const flight = (f) => g(rect(-168, -112, 336, 214, P.plum, 60) + circ(96, -44, 42, P.sun2) + [[-120, -70], [-60, -88], [30, -84], [-140, 10], [140, 40]].map(([x, y]) => circ(x, y, 4, P.white)).join('') +
  g(path('M-62 40 q-8 -44 30 -46 h56 l8 -34 l16 16 h20 l14 -16 q10 40 -4 66 q-20 20 -60 18Z', P.pink) + circ(50, -2, 4.5, P.ink) + circ(70, -2, 4.5, P.ink) + path('M-60 34 q-40 4 -34 -34', 'none', P.pink, 13) +
    g(person('neighbour', { x: 0, y: 24, face: 'grin', left: 100, right: 130, frame: f }), 'translate(-8 -6) scale(.5)'), `translate(0 ${8 * Math.sin(f / 9)}) rotate(${-6 + 3 * Math.sin(f / 13)})`));
const sleeper = rect(236, 870, 118, 34, P.teal2) + rect(240, 852, 44, 20, P.white, 8) + circ(268, 850, 13, CAST.neighbour.skin) + path('M252 852 Q250 832 268 832 Q286 832 284 852 Q276 842 268 842 Q260 842 252 852Z', P.coral);

export const sounds = [
  { scene: 'hook', at: 'sleep', kind: 'doorbell' },
  { scene: 'night', at: 4, kind: 'tick' },
  { scene: 'beds', at: 'beds', kind: 'thud' }, { scene: 'beds', at: 'go', kind: 'thud' }, { scene: 'beds', at: 'first', kind: 'thud' }, { scene: 'beds', at: 'third', kind: 'ding' },
  { scene: 'work', at: 'boss', kind: 'low' }, { scene: 'work', at: 'tomorrow', kind: 'scratch' },
  { scene: 'dark', at: 'dark', kind: 'switch' }, { scene: 'dark', at: 'dreaming', kind: 'shimmer' },
];
export const hush = ['dark', 'payoff'];

export default {
  hook: ({ t, frame, at: when, p }) => {
    const ring = when('sleep');
    return {
      night: 1, question: true, headline: ['NOBODY', 'NEEDED SLEEP?'], camera: { zoom: lerp(1.04, 1, p(0, 60)) },
      lights: [1, ...[0, 1, 2, 3].map((i) => p(ring - 12 + i * 5, 4))],
      people: person('neighbour', { x: 610, face: t > ring ? 'o' : 'smile', look: t > ring ? -1 : 0, right: t > ring ? 120 : 12, frame }) +
        person('boy', { x: 452, face: t > ring ? 'grin' : 'flat', left: t > ring ? 160 : 12, right: t > ring ? 160 : 12, hop: t > ring ? 34 * Math.abs(Math.sin((t - ring) / 5)) : 0, sleepy: t < ring, frame }),
    };
  },

  night: ({ t, frame, at: when, p, pop }) => {
    const run = lerp(170, 400, p(0, 150, (x) => x)), sway = Math.sin(frame / 9), up = Math.abs(Math.sin(t / 8)), toBaker = p(when('The') - 6, 20, ease.inOut);
    return {
      night: 1, lights: ON, clock: '3:00 AM', headline: ['JUST ANOTHER', 'AFTERNOON'], camera: { zoom: lerp(1, 1.34, toBaker), x: lerp(540, 404, toBaker), y: lerp(960, 1040, toBaker) },
      people: kite(run + 190 + sway * 26, lerp(900, 690, p(6, 40)), run + 48, 1095, sway) +
        person('boy', { x: run, walk: t / 3, hop: 5 * Math.abs(Math.sin(t / 3)), right: 140, left: 40, face: 'grin', look: 1, frame }) +
        person('baker', { x: 92, hold: true, face: 'grin', item: loaf() + [0, 1, 2].map((i) => path(`M${-20 + i * 20} -34 q8 -12 0 -24 t0 -24`, 'none', P.white, 5, `opacity="${0.35 + 0.3 * Math.sin(frame / 6 + i)}"`)).join(''), frame }) +
        person('mina', { x: 560, walk: t / 4, right: 60, left: 40, look: 1, frame }) +
        person('striker', { x: 736, face: 'grin', left: 70, right: 70, walk: t / 8, frame }) + ball(736, 1000 - 130 * up, 20, t * 8) +
        person('nan', { x: 968, left: 30, right: 150 + 14 * Math.sin(frame / 4), frame }) + (toBaker ? at(190, 930, pop(when('never')), rect(-58, -30, 116, 60, P.teal, 10) + text(0, 15, 40, 'OPEN', { anchor: 'middle' }), -6) : ''),
    };
  },

  beds: ({ t, frame, at: when, p, pop }) => {
    const fall = (from) => p(from, 16, ease.drop);
    const drop = (x, y, from, color, tilt) => { const q = fall(from); return t < from ? '' : bed(x, lerp(300, y, q), { color, tilt: tilt * q }); };
    const a = when('beds') - 8, b = when('go') - 4, c = when('first') - 4, third = when('third') - 3;
    const shake = [a, b, c].reduce((s, k) => s + (t > k + 5 && t < k + 14 ? 7 * Math.sin(t * 2.6) : 0), 0), fill = p(third, 22);
    return {
      night: 1, lights: ON, clock: 'DAY 30', headline: t < third - 4 ? ['THE BEDS', 'GO FIRST'] : ['1/3 OF YOUR LIFE'], headlineAt: t < third - 4 ? 4 : third - 4, camera: { y: 960 + shake },
      over: t < third - 4 ? '' : g(rect(96, 500, 888, 70, P.ink, 16) + rect(106, 510, 576, 50, P.white, 10) + rect(690, 510, 284 * fill, 50, P.sun, 10) + text(394, 549, 36, 'ALREADY AWAKE', { anchor: 'middle', fill: P.ink }) + (fill > 0.9 ? text(832, 549, 36, 'NEW', { anchor: 'middle', fill: P.ink }) : ''), '', `opacity="${pop(third - 4, 6)}"`),
      people: drop(232, 1214, a, P.coral, 0) + drop(250, 1086, b + 3, P.teal, -4) + drop(222, 966, c + 4, P.sun, 5) + drop(742, 1214, a + 5, P.plum2, 0) + drop(728, 1084, c, P.coral, 5) +
        person('boy', { x: 480, scale: 1.1, hold: true, face: t > third ? 'grin' : 'o', look: t < b ? -1 : t < third ? 1 : 0, item: rect(-50, -18, 100, 50, P.white, 18) + path('M-38 20 Q0 28 38 20', 'none', P.shade, 5), hop: t > a + 5 && t < a + 14 ? 18 * Math.sin(((t - a - 5) / 9) * Math.PI) : 0, frame }) +
        person('nan', { x: 970, face: 'o', look: -1, left: 110, frame }),
    };
  },

  work: ({ t, frame, at: when, p, pop }) => {
    const walk = p(when('Then') - 4, 46, (x) => x), moving = walk > 0 && walk < 1, strike = p('tomorrow', 12);
    const type = (i) => 52 + 14 * Math.sin(frame / 2 + i * 2);
    const worker = (id, x, i) => person(id, { x, face: t > when('Nobody') ? 'sad' : 'flat', left: type(i), right: type(i + 1), look: moving ? 1 : 0, frame }) + desk(x, 1222);
    return {
      night: 0.55, lights: ON, clock: 'DAY 100', headline: ['YOUR BOSS', 'FINDS OUT'], camera: { zoom: lerp(1, 1.12, p(when('Nobody') - 8, 24, ease.inOut)), x: lerp(540, 590, p(when('Nobody') - 8, 24, ease.inOut)), y: lerp(960, 1000, p(when('Nobody') - 8, 24, ease.inOut)) },
      people: worker('baker', 96, 0) + worker('boy', 262, 1) + worker('neighbour', 428, 2) + worker('striker', 592, 3) +
        person('suit', { x: lerp(1180, 810, walk), walk: moving ? t / 3 : 0, face: 'grin', look: -1, left: t > when('Nobody') ? 75 : 30, right: 20, frame }) +
        at(770, 950, pop(when('see') - 4), bubble(0, 0, ['SEE YOU', 'TOMORROW'], { size: 46, side: -0.4 }) + (strike ? path(`M-190 -74 L${lerp(-190, 96, strike)} ${lerp(-74, -104, strike)}`, 'none', P.coral, 13) : '')),
    };
  },

  dark: ({ t, frame, at: when, p, pop }) => {
    const off = when('dark') - 2, inFrom = when('One'), zoom = p(inFrom, 40, ease.inOut), back = p(when('She', 2) - 4, 26, ease.inOut), dreaming = when('dreaming') - 6, lit = 1 - p(off, 5);
    return {
      night: 1, lights: [1, lit, 1, 1, 1], clock: 'YEAR 1', headline: ['ONE HOUSE', 'GOES DARK'], inside: { teal: t > off ? sleeper : '' },
      camera: { zoom: lerp(lerp(1, 1.3, zoom), 1.08, back), x: lerp(lerp(540, 426, zoom), 520, back), y: lerp(lerp(960, 1000, zoom), 965, back) },
      people: person('boy', { x: 440, face: 'o', look: -1, frame }) + person('baker', { x: 560, face: 'o', look: -1, left: t > off ? 95 : 12, frame }) + person('suit', { x: 690, face: 'flat', look: -1, frame }) + person('striker', { x: 938, face: 'o', look: -1, frame }) +
        (t > dreaming ? dream(706, 800, 372, 830, flight(frame), p(dreaming, 20)) : ''),
    };
  },

  payoff: ({ t, frame, at: when, p, pop, last }) => {
    const trade = when('trade');
    const small = (x, y, hx, hy, from, icon) => (t < from ? '' : dream(x, y, hx, hy, at(0, 0, 1.25, icon), p(from, 16)));
    const mini = (x, y, s, inner) => g(inner, `translate(${x * (1 - s)} ${y * (1 - s)}) scale(${s})`);
    return {
      night: 1, lights: [0, 1, 2, 3, 4].map((i) => (i === 1 ? 0 : 1 - p(trade + i * 7, 6))), clock: 'YEAR 1', headline: ['MORE TIME', 'OR DREAMS?'], inside: { teal: sleeper }, cat: { sleep: t > trade + 20 },
      people: mini(150, 770, 0.5, small(150, 770, 96, 900, trade - 4, loaf())) + mini(506, 690, 0.5, small(506, 690, 506, 830, trade + 8, g(kite(0, 0, -60, 90, 0), 'scale(.8)'))) + mini(790, 690, 0.5, small(790, 690, 770, 830, trade + 20, ball(0, 0, 56, frame))) +
        person('boy', { x: 452, sleepy: t > trade + 10, face: t > trade && t < trade + 22 ? 'o' : 'smile', frame }) + person('baker', { x: 130, sleepy: t > trade + 4, face: 'smile', frame }) + person('suit', { x: 690, look: -1, face: t > when('time') ? 'sad' : 'flat', frame }),
    };
  },
};
