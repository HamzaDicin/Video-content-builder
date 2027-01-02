// Turns script.json into voice.mp3 + timing.json.
//
//   node scripts/voice.mjs setup                  install the free narrator, once per computer
//   node scripts/voice.mjs <slug> text            print the spoken text and the estimated length
//   node scripts/voice.mjs <slug> generate        speak it with Kokoro: free, offline, no account
//   node scripts/voice.mjs <slug> retime          re-align the saved take after caption-only edits
//
// ElevenLabs costs credits, so it is used only when the user asks for it by name:
//   node scripts/voice.mjs <slug> text --elevenlabs        also print the voice and model ids
//   node scripts/voice.mjs <slug> import <audio> <words>   use a take from the ElevenLabs connector
//                                                          (<audio> is a URL or file, <words> a file of
//                                                          "word start end" lines or the connector's words JSON)
//   node scripts/voice.mjs <slug> generate --elevenlabs    call its API (needs ELEVENLABS_API_KEY)
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildTiming, charsToWords, parseHeard, sayToVoice, snapToSilences, validateScript, voiceText } from './lib/script.mjs';
import { ffmpeg, main, probe, readJson, ROOT, silences, videoDir, writeJson } from './lib/util.mjs';

const [slug, mode, audioArg, wordsArg] = process.argv.slice(2);
const elevenlabs = process.argv.includes('--elevenlabs');
const WORDS_PER_SECOND = { kokoro: 2.4, elevenlabs: 2.5 };

const VENV = path.join(ROOT, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
const kokoro = (args, input) => {
  if (!existsSync(VENV)) throw new Error('The free narrator is not installed here. Run: node scripts/voice.mjs setup');
  const r = spawnSync(VENV, [path.join(ROOT, 'scripts/kokoro.py'), ...args], { input, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`Kokoro failed: ${(r.stderr || r.error?.message || '').trim().slice(-800)}`);
  return r.stdout;
};

const setup = () => {
  const python = ['python3', 'python'].find((c) => spawnSync(c, ['-c', 'import sys; sys.exit(sys.version_info < (3, 10))']).status === 0);
  if (!existsSync(VENV)) {
    if (!python) throw new Error('Python 3.10 or newer is needed for the free narrator');
    execFileSync(python, ['-m', 'venv', path.join(ROOT, '.venv')], { stdio: 'inherit' });
  }
  execFileSync(VENV, ['-m', 'pip', 'install', '-q', '--disable-pip-version-check', '-r', path.join(ROOT, 'requirements.txt')], { stdio: 'inherit' });
  kokoro(['setup']);
  console.log('The free narrator is ready.');
};

main(async () => {
  if (slug === 'setup') return setup();
  const dir = videoDir(slug);
  const script = validateScript(readJson(path.join(dir, 'script.json')));
  const brand = readJson(path.join(ROOT, 'brand.json'));
  const text = voiceText(script);
  const mp3 = path.join(dir, 'voice.mp3');
  const heardFile = path.join(dir, 'heard.json');
  const timingFile = path.join(dir, 'timing.json');
  const saved = existsSync(timingFile) ? readJson(timingFile).voice : undefined;
  const voiceId = script.voiceId ?? brand.elevenlabs.id;
  let voice = saved;

  if (mode === 'text') {
    const words = text.replace(/\[[^\]]*\]/g, '').split(/\s+/).filter(Boolean).length;
    console.log(text);
    const who = elevenlabs ? `voice_id ${voiceId} | model ${brand.elevenlabs.model} | ${text.length} characters` : `Kokoro ${brand.voice.id}, free`;
    console.error(`\n${who} | ${words} words, about ${Math.round(words / WORDS_PER_SECOND[elevenlabs ? 'elevenlabs' : 'kokoro'] + 2)}s of video`);
    return;
  }

  let heard;
  let take = mp3; // an import is checked where it is; voice.mp3 is only replaced once it passes
  if (mode === 'generate' && existsSync(mp3) && !saved?.startsWith('kokoro') && !process.argv.includes('--force'))
    throw new Error('voice.mp3 already exists and may be a paid ElevenLabs take. Pass --force only if the user wants it replaced.');
  if (mode === 'generate' && !elevenlabs) {
    voice = `kokoro/${brand.voice.id}`;
    const tmp = mkdtempSync(path.join(tmpdir(), 'voice-'));
    const wav = path.join(tmp, 'take.wav');
    const job = { scenes: script.scenes.map((s) => sayToVoice(s.say)), voice: brand.voice.id, speed: brand.voice.speed };
    heard = JSON.parse(kokoro(['speak', wav], JSON.stringify(job)));
    take = path.join(tmp, 'take.mp3');
    ffmpeg(['-i', wav, '-ar', '44100', '-b:a', '128k', take]);
  } else if (mode === 'generate') {
    voice = `elevenlabs/${voiceId}`;
    const key = process.env.ELEVENLABS_API_KEY;
    if (!key) throw new Error('ELEVENLABS_API_KEY is not set. Use the ElevenLabs connector and "import" instead.');
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: brand.elevenlabs.model }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 500)}`);
    const body = await res.json();
    if (!body.alignment) throw new Error('ElevenLabs returned no alignment for this model');
    writeFileSync(mp3, Buffer.from(body.audio_base64, 'base64'));
    heard = charsToWords(body.alignment);
  } else if (mode === 'import') {
    if (!audioArg || !wordsArg) throw new Error('Usage: voice.mjs <slug> import <audio url or file> <words file>');
    voice = `elevenlabs/${voiceId}`;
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
  writeJson(timingFile, voice ? { voice, ...timing } : timing);
  console.log(`voice.mp3 ${audioSeconds.toFixed(1)}s, ${Math.round(timing.matched * 100)}% matched, video ${(timing.durationInFrames / timing.fps).toFixed(1)}s`);
  for (const s of timing.scenes) console.log(`  ${s.id.padEnd(16)} ${(s.start / 30).toFixed(2)}s -> ${(s.end / 30).toFixed(2)}s  (${s.end - s.start} frames)`);
});
