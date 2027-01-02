import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { probe, ROOT, silences } from './lib/util.mjs';

const python = path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const model = path.join(process.env.KOKORO_DIR ?? path.join(homedir(), '.cache/kokoro'), 'voices-v1.0.bin');
const skip = existsSync(python) && existsSync(model) ? false : 'run "node scripts/voice.mjs setup" first';

test('the free narrator times every word, and sentences start where the sound does', { skip }, () => {
  const scenes = ['Three a.m. One of the best, for the kids.', 'Day one. [pause] Dr. Lee\'s twenty-five dollars — gone!'];
  const wav = path.join(mkdtempSync(path.join(tmpdir(), 'kokoro-')), 'a.wav');
  const r = spawnSync(python, [path.join(ROOT, 'scripts/kokoro.py'), 'speak', wav], { input: JSON.stringify({ scenes, voice: 'am_michael' }), encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const words = JSON.parse(r.stdout);
  assert.deepEqual(words.map((w) => w.text), ['Three', 'a.m.', 'One', 'of', 'the', 'best,', 'for', 'the', 'kids.', 'Day', 'one.', 'Dr', "Lee's", 'twenty-five', 'dollars,', 'gone!']);
  words.forEach((w, i) => {
    assert.ok(w.end > w.start, w.text);
    if (i) assert.ok(w.start >= words[i - 1].end - 0.001, `${w.text} overlaps the word before`);
  });
  assert.ok(words.at(-1).end <= Number(probe(wav).format.duration) + 0.01);
  const gaps = silences(wav);
  for (const first of ['Day', 'Dr']) {
    const { start } = words.find((w) => w.text === first);
    assert.ok(gaps.some((g) => Math.abs(g.end - start) < 0.15), `${first} starts at ${start}, silences end at ${gaps.map((g) => g.end)}`);
  }
});
