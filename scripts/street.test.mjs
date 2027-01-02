import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { textWidth } from '../src/street/draw.mjs';
import { captionPages, context, film } from '../src/street/engine.mjs';
import { KINDS } from './lib/street-score.mjs';
import { readJson, ROOT } from './lib/util.mjs';

const videos = readdirSync(path.join(ROOT, 'videos')).filter((v) => existsSync(path.join(ROOT, 'videos', v, 'scenes.mjs')));
const load = async (slug) => {
  const dir = path.join(ROOT, 'videos', slug), timing = readJson(path.join(dir, 'timing.json'));
  return { timing, script: readJson(path.join(dir, 'script.json')), ...(await import(pathToFileURL(path.join(dir, 'scenes.mjs')))) };
};

for (const slug of videos) test(`${slug}: draws without errors, in the format`, async () => {
  const { timing, script, default: scenes, sounds = [], hush = [] } = await load(slug);
  const draw = film({ scenes, timing, brand: readJson(path.join(ROOT, 'brand.json')) });
  for (let f = 0; f < timing.durationInFrames; f += 3) {
    const bad = draw(f).match(/.{0,80}(NaN|undefined|Infinity|\[object).{0,40}/);
    assert.ok(!bad, `frame ${f}: ${bad?.[0]}`);
  }
  assert.equal(draw(40), draw(40), 'a frame must not depend on the ones drawn before it');
  assert.match(script.title, /^What If /);
  assert.ok(timing.durationInFrames / timing.fps <= 40, 'longer than 40 seconds');
  timing.scenes.forEach((s, i) => {
    const shot = scenes[s.id](context(s, s.start + 20, timing));
    assert.ok(i === 0 ? shot.question : shot.clock, `scene "${s.id}" needs ${i === 0 ? 'question: true' : 'a clock'}`);
  });
  for (const e of sounds) {
    assert.ok(KINDS.includes(e.kind), `unknown sound ${e.kind}`);
    const s = timing.scenes.find((x) => x.id === e.scene);
    assert.ok(s, `no scene ${e.scene}`);
    if (typeof e.at === 'string') context(s, s.start, timing).at(e.at, e.nth ?? 1);
  }
  for (const id of hush) assert.ok(timing.scenes.some((s) => s.id === id), `no scene ${id}`);
});

test('captions never run wider than the safe area', async () => {
  for (const slug of videos) for (const page of captionPages((await load(slug)).timing)) {
    if (page.words.length === 1) continue; // one long word is scaled down instead
    assert.ok(page.words.reduce((w, x) => w + textWidth(x.text.toUpperCase(), 58) + 42, -42) <= 880, page.words.map((x) => x.text).join(' '));
  }
});
