/*
 * Everyone expects the whole street to be covered. It isn't: and the one mark that stays is a kind one.
 * hook     Morning. The suit smiles at the camera. The first mark lands on his cheek.
 * morning  8:00 AM: two small lies, two marks, close up.
 * clean    Midnight: the count. Six heads in ten are clean.
 * few      The suit walks down the middle of the street, covered. Everyone steps back.
 * bread    Day 30: the boy's bread is a brick. The baker tastes it, and takes a heart-shaped mark.
 * payoff   Everybody looks at their own.
 */
import { at, bubble, clamp, ease, g, head, lerp, loaf, mark, P, path, person, rect, rnd, text } from '../../src/street/index.mjs';

const DAY = [0, 0, 0, 0, 0], ON = [1, 1, 1, 1, 1];
const fine = { x: 19, y: -170, r: 10 }, away = { x: -19, y: -168, r: 10 }, first = { x: 20, y: -172, r: 11 }, heart = { x: -12, y: -112, r: 15, heart: true };
/** The suit's collection: starts with the first lie and covers face, jacket and hands. */
const covered = (n) => [first, ...Array.from({ length: 26 }, (_, i) => ({ x: -30 + 60 * rnd(`sx${i}`), y: i % 3 === 0 ? -212 + 50 * rnd(`sy${i}`) : -132 + 72 * rnd(`sy${i}`), r: 5 + 7 * rnd(`sr${i}`) }))].map((m, i) => ({ ...m, p: clamp(n - i) }));

export const sounds = [
  { scene: 'hook', at: 'mark', kind: 'doorbell' }, { scene: 'hook', at: 'mark', kind: 'splat' },
  { scene: 'morning', at: 'spot', kind: 'splat' }, { scene: 'morning', at: 'spot', nth: 2, kind: 'splat' },
  { scene: 'clean', at: 'midnight', kind: 'tick' }, { scene: 'clean', at: 'six', kind: 'ding' },
  { scene: 'few', at: 'half', kind: 'splat' }, { scene: 'few', at: 'lies', kind: 'splat' }, { scene: 'few', at: 'now', kind: 'low' },
  { scene: 'bread', at: 'bread', kind: 'thud' }, { scene: 'bread', at: 'baker', kind: 'shimmer' },
];
export const hush = ['payoff'];

export default {
  hook: ({ t, frame, at: when, p, pop }) => {
    const hit = when('mark');
    return {
      night: 0, lights: DAY, question: true, headline: ['EVERY LIE', 'LEFT A MARK?'], camera: { zoom: lerp(1, 1.06, p(0, 80)), y: 980 },
      people: person('neighbour', { x: 236, look: t > hit ? 1 : 0, face: t > hit ? 'o' : 'smile', frame }) + person('boy', { x: 396, look: t > hit ? 1 : 0, face: t > hit ? 'grin' : 'smile', right: t > hit ? 95 : 12, frame }) +
        person('suit', { x: 560, scale: 1.12, face: t > hit ? 'flat' : 'grin', right: 150 + (t < hit ? 16 * Math.sin(t / 3) : 0), marks: [{ ...first, p: pop(hit, 7) }], lean: t > hit && t < hit + 10 ? 5 * Math.sin((t - hit) / 2) : 0, frame }) +
        person('baker', { x: 750, look: t > hit ? -1 : 0, face: t > hit ? 'o' : 'smile', frame }) + person('nan', { x: 956, look: t > hit ? -1 : 0, face: t > hit ? 'grin' : 'smile', frame }),
    };
  },

  morning: ({ t, frame, at: when, p, pop }) => {
    const pan = p(when('Five') - 9, 12, ease.inOut), s1 = when('spot'), s2 = when('spot', 2);
    return {
      night: 0, lights: DAY, clock: '8:00 AM', camera: { zoom: 1.5, x: lerp(440, 690, pan), y: 1075 },
      people: person('nan', { x: 300, look: 1, face: t > s1 ? 'grin' : 'smile', frame }) + person('mina', { x: 470, look: t < s1 ? -1 : 0, face: t > s1 ? 'sad' : 'smile', left: 60, marks: [{ ...fine, p: pop(s1, 7) }], frame }) +
        person('striker', { x: 720, look: 1, face: t > s2 ? 'flat' : 'grin', right: 158, item: '', marks: [{ ...away, p: pop(s2, 7) }], frame }) + g(rect(0, 0, 22, 40, P.ink, 5), 'translate(766 1012) rotate(14)') +
        person('boy', { x: 880, look: -1, face: t > s2 ? 'grin' : 'flat', left: t < s2 ? 100 : 30, frame }) +
        (pan < 0.5 ? at(480, 980, pop(when("I'm") - 4), bubble(0, 0, ["I'M FINE"], { size: 40 })) : at(720, 974, pop(when('Five') - 3), bubble(0, 0, ['5 MINUTES', 'AWAY!'], { size: 36 }))),
    };
  },

  clean: ({ t, frame, at: when, p, pop }) => {
    const six = when('six') - 3, show = p(when('In') - 2, 12), count = when('survey') - 8;
    return {
      night: 1, lights: ON, clock: 'MIDNIGHT', headline: t < count - 6 ? ['MOSTLY CLEAN'] : ['6 IN 10 SAID NONE'], headlineAt: t < count - 6 ? 4 : count - 6, camera: { y: 960 },
      over: t < count - 6 ? '' : g(rect(96, 500, 888, 132, P.ink, 20, 'opacity=".94"') + Array.from({ length: 10 }, (_, i) => at(146 + i * 87.5, 562, clamp(pop(count + i * 2, 9)), head(0, 0, 1, { marked: i > 5, fill: i < 6 && t > six ? P.sun : P.white }))).join('') + text(540, 672, 30, 'THEIR OWN WORD, US SURVEY, 2010', { anchor: 'middle', outline: 10 }), '', `opacity="${show}"`),
      people: person('baker', { x: 110, frame }) + person('boy', { x: 250, left: 30, right: 30, frame }) + person('neighbour', { x: 400, frame }) + person('mina', { x: 560, marks: [fine], look: -1, face: 'flat', frame }) + person('striker', { x: 720, marks: [away], face: 'flat', frame }) + person('nan', { x: 960, face: 'grin', frame }),
    };
  },

  few: ({ t, frame, at: when, p }) => {
    const walk = p(when('told') - 14, 44, (x) => x), moving = walk > 0 && walk < 1, n = 2 + 25 * p('told', 50, (x) => x), close = p(when('now') - 4, 30, ease.inOut), back = p(when('half'), 14);
    return {
      night: 0, lights: DAY, clock: 'DAY 2', headline: ['1 IN 20 TOLD', 'HALF THE LIES'], camera: { zoom: lerp(1, 1.32, close), x: lerp(540, 560, close), y: lerp(960, 1030, close) },
      people: person('boy', { x: lerp(330, 290, back), face: 'o', look: 1, lean: -6 * back, frame }) + person('neighbour', { x: lerp(440, 406, back), face: 'o', look: 1, left: 30, lean: -4 * back, frame }) + person('baker', { x: 140, face: 'o', look: 1, frame }) +
        person('striker', { x: lerp(720, 750, back), marks: [away], face: 'grin', look: -1, lean: 4 * back, frame }) + person('nan', { x: 960, face: t > when('now') ? 'grin' : 'flat', look: -1, left: t > when('now') ? 92 : 12, frame }) +
        person('suit', { x: lerp(1200, 575, walk), scale: 1.14, walk: moving ? t / 3 : 0, face: t > when('now') ? 'sad' : 'grin', look: moving ? -1 : 0, left: t > when('now') ? 8 : 40, right: 20, marks: covered(n), frame }),
    };
  },

  bread: ({ t, frame, at: when, p, pop }) => {
    const offer = p(when('bakes') - 4, 26, ease.inOut), taste = when('Best') - 14, hit = when('baker'), wash = when('never'), glow = Math.sin(frame / 5) * 0.06, out = p(wash - 4, 26, ease.inOut);
    return {
      night: lerp(0.35, 0, p(0, 40)), lights: [1, 0, 0, 0, 0], clock: 'DAY 30', camera: { zoom: lerp(1.56, 1.34, out), x: lerp(330, 404, out), y: lerp(1085, 1040, out) },
      people: person('boy', { x: lerp(560, 398, offer), scale: 1.1, walk: offer > 0 && offer < 1 ? t / 3 : 0, hold: t < taste, face: t < when('bread') ? 'grin' : t < when('ever') ? 'o' : 'grin', look: -1, left: t > hit ? 155 : 12, right: t > hit ? 155 : 12, hop: t > hit ? 24 * Math.abs(Math.sin((t - hit) / 5)) : 0, item: t < taste ? g(loaf(true), 'scale(1.15)') + [0, 1].map((i) => path(`M${-12 + i * 24} -36 q9 -12 0 -24 t0 -24`, 'none', P.plum2, 5, `opacity="${0.5 + 0.3 * Math.sin(frame / 6 + i)}"`)).join('') : '', frame }) +
        person('baker', { x: 190, scale: 1.1, hold: t >= taste && t < wash, face: t < taste ? 'smile' : t < when('Best') - 2 ? 'flat' : 'smile', look: t < wash ? 1 : 0, right: t >= wash ? 20 : 12, item: t >= taste && t < wash ? g(loaf(true, 0), 'scale(1.1)') : '', marks: [{ ...heart, r: heart.r * (1 + (t > wash ? glow * 2 : 0)), p: pop(hit, 9) }], frame }) +
        (t > wash - 6 ? person('mina', { x: 640, face: 'flat', left: 118 + 16 * Math.sin(frame / 2), marks: [{ ...fine, p: 1 - p(wash, 26) }], frame }) : '') +
        at(212, 918, t < wash - 8 ? pop(when('Best') - 4) : 1 - p(wash - 8, 8), bubble(0, 0, ['BEST I EVER', 'TASTED'], { size: 36, side: 0.35 })),
    };
  },

  payoff: ({ t, frame, at: when, p, pop }) => ({
    night: 0, lights: DAY, clock: 'DAY 31', headline: ['WHICH ONE', 'WOULD YOU KEEP?'], camera: { y: 970 },
    people: person('baker', { x: 130, marks: [heart], left: 10, face: 'grin', frame }) + person('boy', { x: 270, face: 'grin', look: -1, frame }) + person('neighbour', { x: 420, marks: [{ x: 14, y: -96, r: 13, heart: true, p: pop('marks', 9) }], frame }) +
      person('suit', { x: 590, marks: covered(27), look: -1, face: t > when('keep') ? 'smile' : 'sad', frame }) + person('striker', { x: 750, marks: [away], look: -1, face: 'flat', frame }) + person('nan', { x: 960, marks: [{ x: -14, y: -104, r: 13, heart: true, p: pop(when('would'), 9) }], face: 'grin', frame }),
  }),
};
