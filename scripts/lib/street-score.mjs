// Same Street's sound: a bouncy plucked tune, the street itself (crickets or birds), and effects on exact words.
// Everything is synthesised, so there is nothing to license. Fills L and R in place.

const SR = 44100, BPM = 100;
const CHORDS = [[0, 4, 7, 12], [-3, 0, 4, 9], [5, 9, 12, 17], [7, 11, 14, 17]]; // C, Am, F, G above C4

export const KINDS = ['doorbell', 'tick', 'thud', 'ding', 'splat', 'low', 'scratch', 'switch', 'shimmer'];

/**
 * events: [{ t: seconds, kind }]    nights: [{ t: seconds, night: 0..1 }], one per scene
 * quiet: [[from, to]] in seconds: the tune drops to long notes so a tender moment can land
 */
export const streetScore = (L, R, { total, events, nights, quiet, cuts }) => {
  const N = L.length;
  let seed = 11;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const hz = (semi) => 261.63 * 2 ** (semi / 12);
  const add = (t, len, fn, pan = 0) => {
    const from = Math.floor(t * SR), lg = Math.sqrt((1 - pan) / 2) * 1.41, rg = Math.sqrt((1 + pan) / 2) * 1.41;
    for (let i = Math.max(0, -from); i < len * SR && from + i < N; i++) { const x = fn(i / SR); L[from + i] += x * lg; R[from + i] += x * rg; }
  };
  const sin = (f, s) => Math.sin(2 * Math.PI * f * s);
  const pluck = (t, f, g, pan) => add(t, 0.7, (s) => g * Math.min(1, s * 400) * (Math.exp(-s * 7) * sin(f, s) + 0.35 * Math.exp(-s * 16) * sin(f * 4, s) + 0.1 * Math.exp(-s * 30) * sin(f * 9.2, s)), pan);
  const bell = (t, f, g, decay = 2.6) => add(t, 1.9, (s) => g * Math.min(1, s * 300) * Math.exp(-s * decay) * (sin(f, s) + 0.45 * sin(f * 2.76, s) * Math.exp(-s * 3) + 0.2 * sin(f * 5.4, s) * Math.exp(-s * 7)));
  const isQuiet = (t) => quiet.some(([a, b]) => t >= a && t < b);
  const nightAt = (t) => nights.findLast((n) => t >= n.t)?.night ?? 0;

  // Tune.
  const eighth = 30 / BPM, pattern = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let k = 0, t = 0.12; t < total - 2.4; k++, t += eighth) {
    const chord = CHORDS[Math.floor(k / 8) % 4], step = k % 8, swing = k % 2 ? eighth * 0.16 : 0;
    if (isQuiet(t)) {
      if (step === 0) for (const [v, semi] of chord.entries()) pluck(t + v * 0.11, hz(semi), 0.1, (v - 1.5) * 0.3);
      continue;
    }
    pluck(t + swing, hz(chord[pattern[step]] + (step === 6 ? 12 : 0)), step % 4 === 0 ? 0.17 : 0.11, step % 2 ? 0.35 : -0.35);
    if (step === 0 || step === 3 || step === 6) add(t + swing, 0.4, (s) => 0.26 * Math.exp(-s * 8) * Math.min(1, s * 200) * (sin(hz(chord[0] - 24), s) + 0.3 * sin(hz(chord[0] - 12), s)));
    if (step % 2) add(t + swing, 0.05, (s) => 0.035 * Math.exp(-s * 90) * noise(), 0.2);
  }
  // Last chord, under the sign-off.
  for (const [v, semi] of [0, 4, 7, 12, 16].entries()) bell(total - 2 + v * 0.07, hz(semi), 0.08, 1.6);

  // The street: crickets at night, a few birds by day.
  for (let t = 0.3; t < total - 1; t += 0.9) {
    if (nightAt(t) > 0.6) add(t, 0.36, (s) => 0.016 * Math.max(0, Math.sin(2 * Math.PI * 14 * s)) * sin(4300, s), t % 2 < 1 ? -0.6 : 0.6);
    else if (Math.floor(t / 0.9) % 4 === 1) for (let j = 0; j < 3; j++) add(t + j * 0.13, 0.09, (s) => 0.022 * Math.sin((Math.PI * s) / 0.09) * sin(2600 + 700 * Math.sin(s * 40 + j), s), 0.5);
  }
  // A soft whoosh into every time jump.
  for (const t of cuts) { let lp = 0; add(t - 0.22, 0.5, (s) => { const p = s / 0.5; lp += (noise() - lp) * (0.05 + 0.3 * Math.sin(Math.PI * p)); return lp * 0.24 * Math.sin(Math.PI * p) ** 2; }); }

  const play = {
    doorbell: (t) => { bell(t, 659.3, 0.3); bell(t + 0.3, 523.3, 0.3); },
    tick: (t) => { for (let j = 0; j < 4; j++) add(t + j * 0.13, 0.05, (s) => 0.2 * Math.exp(-s * 110) * sin(j % 2 ? 1500 : 2100, s)); },
    thud: (t) => { let lp = 0; add(t, 0.45, (s) => { lp += (noise() - lp) * 0.12; return 0.6 * Math.exp(-s * 13) * Math.sin(2 * Math.PI * (62 * s + 2.2 * (1 - Math.exp(-s * 30)))) + 0.5 * Math.exp(-s * 28) * lp; }); },
    ding: (t) => bell(t, 1046.5, 0.2, 4),
    splat: (t) => { let lp = 0; add(t, 0.3, (s) => { lp += (noise() - lp) * Math.max(0.03, 0.5 - s * 2.4); return 0.62 * Math.exp(-s * 15) * lp + 0.26 * Math.exp(-s * 20) * Math.sin(2 * Math.PI * (420 * s - 900 * s * s)); }); },
    low: (t) => { for (const [j, f] of [196, 185, 174.6].entries()) add(t + j * 0.16, 0.5, (s) => 0.15 * Math.min(1, s * 60) * Math.exp(-s * 6) * (sin(f, s) + 0.5 * sin(f * 2, s) + 0.3 * sin(f * 3, s))); },
    scratch: (t) => { let lp = 0; add(t, 0.35, (s) => { lp += (noise() - lp) * 0.5; return 0.22 * lp * (0.5 + 0.5 * Math.sin(s * 90)) * Math.sin((Math.PI * s) / 0.35); }); },
    switch: (t) => { for (const j of [0, 0.045]) add(t + j, 0.04, (s) => 0.5 * Math.exp(-s * 160) * noise()); },
    shimmer: (t) => { for (const [j, semi] of [12, 16, 19, 24, 28].entries()) bell(t + j * 0.09, hz(semi), 0.1, 2.2); },
  };
  for (const e of events) {
    if (!play[e.kind]) throw new Error(`Unknown sound "${e.kind}". Known: ${KINDS.join(', ')}`);
    play[e.kind](e.t);
  }
};
