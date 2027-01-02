// Synthesises the music bed and cut hits for a video. No samples, so nothing to license.
//   node scripts/score.mjs <slug>
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { streetScore } from './lib/street-score.mjs';
import { ffmpeg, loudness, main, readJson, videoDir } from './lib/util.mjs';

const SR = 44100;
const BELOW_VOICE_LU = 15;
// Chords are semitones above the root; one chord lasts `bar` seconds.
const MOODS = {
  midnight: { root: 36.71, bar: 4.8, pulse: 0.6, bright: 0.45, chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [0, 7, 12, 15]] },
  ledger: { root: 43.65, bar: 4, pulse: 0.5, bright: 0.6, chords: [[0, 7, 12, 16], [-3, 4, 9, 12], [5, 9, 12, 17], [-5, 2, 7, 11]] },
  marble: { root: 32.7, bar: 6, pulse: 0, bright: 0.35, chords: [[0, 7, 12, 19], [-2, 5, 10, 17], [-4, 3, 8, 15], [0, 7, 12, 19]] },
  voltage: { root: 41.2, bar: 3.2, pulse: 0.4, bright: 0.8, chords: [[0, 7, 12, 15], [0, 7, 12, 15], [1, 8, 13, 17], [-2, 5, 10, 15]] },
  horizon: { root: 38.89, bar: 4.8, pulse: 0.6, bright: 0.65, chords: [[0, 7, 12, 16], [5, 12, 17, 21], [-3, 4, 9, 16], [-5, 2, 7, 14]] },
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

/** Same Street: the scenes say which sound lands on which word. */
const street = async (dir, timing, L, R, total) => {
  const { default: scenes, sounds = [], hush = [] } = await import(pathToFileURL(path.join(dir, 'scenes.mjs')));
  const { context } = await import('../src/street/engine.mjs');
  const of = (id) => timing.scenes.find((s) => s.id === id) ?? (() => { throw new Error(`No scene "${id}"`); })();
  const sec = (f) => f / timing.fps;
  streetScore(L, R, {
    total,
    events: sounds.map(({ scene, at, nth = 1, kind }) => { const s = of(scene); return { kind, t: sec(s.start + (typeof at === 'number' ? at : context(s, s.start, timing).at(at, nth))) }; }),
    nights: timing.scenes.map((s) => { const mid = Math.round((s.start + s.end) / 2); return { t: sec(s.start), night: scenes[s.id](context(s, mid, timing)).night ?? 0 }; }),
    quiet: hush.map((id) => [sec(of(id).start), sec(of(id).end)]),
    cuts: timing.scenes.slice(1).map((s) => sec(s.start)),
  });
};

main(async () => {
  const dir = videoDir(process.argv[2]);
  const { substyle } = readJson(path.join(dir, 'script.json'));
  const timing = readJson(path.join(dir, 'timing.json'));
  const isStreet = substyle === 'street', mood = isStreet ? { root: 32.7 } : MOODS[substyle];
  if (!mood) throw new Error(`No mood for substyle "${substyle}". Known: street, ${Object.keys(MOODS).join(', ')}`);
  const total = timing.durationInFrames / timing.fps;
  const N = Math.ceil(total * SR);
  const L = new Float32Array(N), R = new Float32Array(N);
  const hz = (semi) => mood.root * 2 ** (semi / 12);

  if (isStreet) await street(dir, timing, L, R, total);
  else {
  // Pad: soft harmonics, slightly detuned left against right, crossfaded chord to chord.
  for (let b = 0; b * mood.bar < total; b++) {
    const from = Math.floor(b * mood.bar * SR), len = Math.floor((mood.bar + 1.6) * SR);
    for (const [v, semi] of mood.chords[b % mood.chords.length].entries()) {
      for (let h = 1; h <= 6; h++) {
        const f = hz(semi + 12) * h, amp = (0.11 / h ** (2.3 - mood.bright)) * (v === 0 ? 1.2 : 0.8);
        const wl = (2 * Math.PI * f * 0.9985) / SR, wr = (2 * Math.PI * f * 1.0015) / SR, ph = v * 1.7 + h;
        for (let i = 0; i < len && from + i < N; i++) {
          const env = Math.min(1, i / (1.6 * SR), (len - i) / (1.6 * SR));
          const a = amp * env * (0.8 + 0.2 * Math.sin((i / SR) * 0.9 + v));
          L[from + i] += a * Math.sin(wl * i + ph);
          R[from + i] += a * Math.sin(wr * i + ph);
        }
      }
    }
  }
  // Heartbeat pulse, growing slightly over the video.
  if (mood.pulse)
    for (let t = mood.bar; t < total - 1.5; t += mood.pulse * 2) {
      const from = Math.floor(t * SR), g = 0.16 + 0.14 * (t / total);
      for (let i = 0; i < 0.3 * SR && from + i < N; i++) {
        const s = i / SR, x = g * Math.exp(-s * 13) * Math.sin(2 * Math.PI * (48 * s + 1.6 * (1 - Math.exp(-s * 30))));
        L[from + i] += x; R[from + i] += x;
      }
    }
  // A breath of air into every cut, then a low hit on it.
  for (const [k, sc] of timing.scenes.entries()) {
    const at = Math.floor((sc.start / timing.fps) * SR), last = k === timing.scenes.length - 1;
    if (k > 0) {
      const len = Math.floor((last ? 1.1 : 0.4) * SR);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len, j = at - len + i;
        lp += (rnd() - lp) * (0.02 + 0.22 * p * p);
        if (j >= 0 && j < N) { const x = lp * p * p * 0.5; L[j] += x * (1 - p * 0.5); R[j] += x * (0.5 + p * 0.5); }
      }
    }
    const g = k === 0 || last ? 0.75 : 0.42;
    for (let i = 0; i < 1.1 * SR && at + i < N; i++) {
      const s = i / SR, x = g * Math.exp(-s * 4.5) * Math.sin(2 * Math.PI * (38 * s + 3 * (1 - Math.exp(-s * 18))));
      L[at + i] += x; R[at + i] += x;
    }
  }
  }
  // Room: four feedback combs per side.
  for (const [buf, delays] of [[L, [1557, 1949, 2477, 3001]], [R, [1613, 2011, 2539, 3067]]]) {
    const dry = Float32Array.from(buf);
    for (const d of delays) {
      const line = new Float32Array(d);
      for (let i = 0, p = 0, lp = 0; i < N; i++, p = (p + 1) % d) {
        lp += (line[p] - lp) * 0.35;
        buf[i] += lp * (isStreet ? 0.05 : 0.14);
        line[p] = dry[i] + lp * 0.78;
      }
    }
  }
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const fade = Math.min(1, i / (0.05 * SR), (N - i) / (1.2 * SR));
    L[i] *= fade; R[i] *= fade;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const pcm = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    pcm.writeInt16LE(Math.round((L[i] / peak) * 29000), i * 4);
    pcm.writeInt16LE(Math.round((R[i] / peak) * 29000), i * 4 + 2);
  }
  const raw = path.join(dir, 'score.pcm'), wav = path.join(dir, 'score.tmp.wav'), out = path.join(dir, 'score.mp3');
  try {
    writeFileSync(raw, pcm);
    ffmpeg(['-f', 's16le', '-ar', String(SR), '-ac', '2', '-i', raw, wav]);
    const gain = Number(loudness(path.join(dir, 'voice.mp3')).input_i) - (isStreet ? 13 : BELOW_VOICE_LU) - Number(loudness(wav).input_i);
    ffmpeg(['-i', wav, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.5`, '-b:a', '160k', out]);
  } finally {
    rmSync(raw, { force: true });
    rmSync(wav, { force: true });
  }
  console.log(`score.mp3 ${total.toFixed(1)}s, "${substyle}", ${isStreet ? 13 : BELOW_VOICE_LU} LU under the voice`);
});
