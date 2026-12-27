// Turns script.json into voice.mp3 + timing.json.
//
//   node scripts/voice.mjs <slug> text                     print the exact text to send to ElevenLabs
//   node scripts/voice.mjs <slug> import <audio> <words>   use a take from the ElevenLabs connector
//                                                          (<audio> is a URL or file, <words> a file of
//                                                          "word start end" lines or the connector's words JSON)
//   node scripts/voice.mjs <slug> generate                 call the API directly (needs ELEVENLABS_API_KEY)
//   node scripts/voice.mjs <slug> retime                   re-align the saved take after caption-only edits
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildTiming, charsToWords, parseHeard, snapToSilences, validateScript, voiceText } from './lib/script.mjs';
import { main, probe, readJson, ROOT, silences, videoDir, writeJson } from './lib/util.mjs';

const [slug, mode, audioArg, wordsArg] = process.argv.slice(2);

main(async () => {
  const dir = videoDir(slug);
  const script = validateScript(readJson(path.join(dir, 'script.json')));
  const brand = readJson(path.join(ROOT, 'brand.json'));
  const text = voiceText(script);
  const mp3 = path.join(dir, 'voice.mp3');
  const heardFile = path.join(dir, 'heard.json');
  const voiceId = script.voiceId ?? brand.voice.id;

  if (mode === 'text') {
    const words = text.replace(/\[[^\]]*\]/g, '').split(/\s+/).filter(Boolean).length;
    console.log(text);
    console.error(`\nvoice_id ${voiceId} | model ${brand.voice.model} | ${words} words, about ${Math.round(words / 2.5 + 2)}s of video | ${text.length} characters`);
    return;
  }

  let heard;
  let take = mp3; // an import is checked where it is; voice.mp3 is only replaced once it passes
  if (mode === 'generate') {
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key) throw new Error('ELEVENLABS_API_KEY is not set. Use the ElevenLabs connector and "import" instead.');
    if (existsSync(mp3) && !process.argv.includes('--force')) throw new Error('voice.mp3 already exists; a new take costs credits. Pass --force to replace it.');
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: brand.voice.model }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 500)}`);
    const body = await res.json();
    if (!body.alignment) throw new Error('ElevenLabs returned no alignment for this model');
    writeFileSync(mp3, Buffer.from(body.audio_base64, 'base64'));
    heard = charsToWords(body.alignment);
  } else if (mode === 'import') {
    if (!audioArg || !wordsArg) throw new Error('Usage: voice.mjs <slug> import <audio url or file> <words file>');
    heard = parseHeard(readFileSync(wordsArg, 'utf8'));
    if (/^https:/.test(audioArg)) {
      const res = await fetch(audioArg).catch((e) => ({ ok: false, status: e.cause?.message ?? e.message }));
      if (!res.ok) throw new Error(`Download failed (${res.status}). The host may be blocked: use the fallback_download_url.`);
      take = path.join(mkdtempSync(path.join(tmpdir(), 'voice-')), 'take.mp3');
      writeFileSync(take, Buffer.from(await res.arrayBuffer()));
    } else take = path.resolve(audioArg);
  } else if (mode === 'retime') heard = readJson(heardFile);
  else throw new Error('Mode must be text, import, generate or retime');

  const audioSeconds = Number(probe(take).format.duration);
  if (Math.abs(heard.at(-1).end - audioSeconds) > 3)
    throw new Error(`Word timings end at ${heard.at(-1).end}s but the audio lasts ${audioSeconds.toFixed(1)}s: wrong file or an incomplete word list`);
  const timing = buildTiming(script, snapToSilences(heard, silences(take)), audioSeconds);
  if (timing.matched < 0.85)
    throw new Error(`Only ${Math.round(timing.matched * 100)}% of the script was heard in the audio: the take does not match script.json`);
  if (take !== mp3) copyFileSync(take, mp3);
  writeJson(heardFile, heard);
  writeJson(path.join(dir, 'timing.json'), timing);
  console.log(`voice.mp3 ${audioSeconds.toFixed(1)}s, ${Math.round(timing.matched * 100)}% matched, video ${(timing.durationInFrames / timing.fps).toFixed(1)}s`);
  for (const s of timing.scenes) console.log(`  ${s.id.padEnd(16)} ${(s.start / 30).toFixed(2)}s -> ${(s.end / 30).toFixed(2)}s  (${s.end - s.start} frames)`);
});
