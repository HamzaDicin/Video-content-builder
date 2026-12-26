import assert from 'node:assert/strict';
import test from 'node:test';
import { align, buildTiming, charsToWords, parseHeard, parseSay, snapToSilences, voiceText } from './lib/script.mjs';

const heard = (s) => s.split(' ').map((text, i) => ({ text, start: i * 0.5, end: i * 0.5 + 0.4 }));

test('display text and spoken text diverge, tags stay out of captions', () => {
  const t = parseSay('[pause] Save {$25|twenty-five dollars}. Every *single day*.');
  assert.deepEqual(t.map((x) => x.display), ['Save', '$25.', 'Every', 'single', 'day.']);
  assert.deepEqual(t[1].spoken, ['twenty', 'five', 'dollars']);
  assert.deepEqual(t.map((x) => x.em), [false, false, false, true, true]);
  assert.equal(voiceText({ scenes: [{ say: '[pause] Save *{$5|five dollars}*' }] }), '[pause] Save five dollars');
});

test('digits heard for spelled-out words still give monotonic times', () => {
  const { words } = align(['save', 'twenty', 'five', 'dollars', 'a', 'day'], heard('Save $25 a day'));
  for (let i = 1; i < words.length; i++) assert.ok(words[i].start >= words[i - 1].start, `word ${i}`);
  assert.equal(words[4].start, 1.0);
});

test('unrelated audio is reported as a poor match', () => {
  assert.ok(align(['save', 'money', 'now'], heard('completely different speech')).matched < 0.5);
});

test('scenes are contiguous and cover the whole video', () => {
  const script = { scenes: [{ id: 'a', say: 'One two' }, { id: 'b', say: 'three four' }] };
  const t = buildTiming(script, heard('one two three four'), 2);
  assert.equal(t.scenes[0].start, 0);
  assert.equal(t.scenes[0].end, t.scenes[1].start);
  assert.equal(t.scenes[1].end, t.durationInFrames);
  assert.ok(t.scenes[1].start <= t.scenes[1].words[0].start);
});

test('character alignment and pasted word lists', () => {
  const text = '[sad] Go on.';
  const characters = [...text];
  const w = charsToWords({ characters, character_start_times_seconds: characters.map((_, i) => i), character_end_times_seconds: characters.map((_, i) => i + 1) });
  assert.deepEqual(w.map((x) => x.text), ['Go', 'on.']);
  assert.deepEqual(parseHeard('Go 0 0.4|on. 0.5 0.9')[1], { text: 'on.', start: 0.5, end: 0.9 });
  assert.throws(() => parseHeard('Go zero'));
});

test('a sentence reported late is pulled back to where the voice resumes', () => {
  const words = [{ text: 'exist.', start: 0, end: 1.4 }, { text: 'January', start: 1.7, end: 2 }, { text: 'you.', start: 2.1, end: 2.4 }];
  const [a, b, c] = snapToSilences(words, [{ start: 0.6, end: 1.0 }]);
  assert.equal(b.start, 1.0);
  assert.equal(a.end, 0.6);
  assert.equal(c.start, 2.1);
  assert.equal(snapToSilences(words, [{ start: 0.1, end: 0.2 }])[1].start, 1.7); // too far away to be the same pause
});
