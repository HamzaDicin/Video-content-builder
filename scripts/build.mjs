// Preview and render.
//   node scripts/build.mjs <slug> sheet          contact sheet with platform UI zones drawn on it
//   node scripts/build.mjs <slug> frames 45,130  full-size stills of those frames
//   node scripts/build.mjs <slug> render         final vertical MP4 in out/, mastered and checked
import { execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { silentMovie, stills } from './lib/street-render.mjs';
import { ffmpeg, loudness, main, probe, readJson, ROOT, videoDir } from './lib/util.mjs';

const [slug, mode, arg] = process.argv.slice(2);
const bin = (n) => path.join(ROOT, 'node_modules/.bin', n);

// Remotion downloads its own browser; use a preinstalled one where that download is blocked.
const preinstalled = process.env.REMOTION_BROWSER ??
  globSync('/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell')[0];
const browser = preinstalled ? [`--browser-executable=${preinstalled}`] : [];
// The shared bundle cache deadlocks when two videos build at once, so it stays off.
const remotion = (args) => execFileSync(bin('remotion'), [...args, ...browser, '--log=error', '--bundle-cache=false'], { cwd: ROOT, stdio: 'inherit' });

main(async () => {
  const dir = videoDir(slug);
  // Same Street videos are drawn by src/street; the first nine videos are Remotion components.
  const isStreet = existsSync(path.join(dir, 'scenes.mjs'));
  for (const f of ['script.json', 'timing.json', 'voice.mp3', isStreet ? 'scenes.mjs' : 'Video.tsx'])
    if (!existsSync(path.join(dir, f))) throw new Error(`videos/${slug}/${f} is missing`);
  // The street's sounds are placed by scenes.mjs, which may have changed, so its score is always made again.
  if ((isStreet && mode === 'render') || (!isStreet && !existsSync(path.join(dir, 'score.mp3')))) execFileSync('node', [path.join(ROOT, 'scripts/score.mjs'), slug], { stdio: 'inherit' });
  if (!isStreet) execFileSync(bin('tsc'), ['--noEmit'], { cwd: ROOT, stdio: 'inherit' });
  const timing = readJson(path.join(dir, 'timing.json'));
  const work = path.join(ROOT, 'out', slug);
  mkdirSync(work, { recursive: true });

  if (mode === 'sheet' || mode === 'frames') {
    const frames = mode === 'frames'
      ? arg.split(',').map(Number)
      : [...new Set([0, ...timing.scenes.flatMap((s) => {
          // Frame 0, then about one frame every 1.5 s, always near the start and the end of a scene.
          const n = Math.max(3, Math.round((s.end - s.start) / 45));
          return Array.from({ length: n }, (_, i) => Math.round(s.start + (s.end - 1 - s.start) * (0.12 + (0.83 * i) / (n - 1))));
        })])];
    if (frames.some((f) => !Number.isInteger(f) || f < 0 || f >= timing.durationInFrames)) throw new Error(`Frames must be 0..${timing.durationInFrames - 1}`);
    const tmp = path.join(work, mode);
    rmSync(tmp, { recursive: true, force: true });
    if (isStreet) { mkdirSync(tmp, { recursive: true }); await stills(slug, frames, tmp, mode === 'sheet' ? { scale: 0.4, guides: true } : {}); }
    else remotion(['render', slug, tmp, '--sequence', `--frames=${frames.join(',')}`, '--image-format=jpeg', '--muted',
      ...(mode === 'sheet' ? ['--scale=0.4', '--props={"guides":true}'] : [])]);
    const files = readdirSync(tmp).filter((f) => f.endsWith('.jpeg')).sort((a, b) => Number(a.match(/\d+/)) - Number(b.match(/\d+/)));
    if (mode === 'frames') return console.log(files.map((f) => path.join(tmp, f)).join('\n'));
    // One sheet per six frames keeps each one readable.
    const sheets = [];
    for (let i = 0; i < files.length; i += 6) {
      const group = files.slice(i, i + 6), out = path.join(work, `sheet-${i / 6 + 1}.jpg`);
      ffmpeg([...group.flatMap((f) => ['-i', path.join(tmp, f)]), '-filter_complex',
        group.length > 1 ? `${group.map((_, k) => `[${k}]`).join('')}xstack=inputs=${group.length}:layout=${group.map((_, k) => `${k % 3 ? Array(k % 3).fill('w0').join('+') : 0}_${k > 2 ? 'h0' : 0}`).join('|')}:fill=black` : 'null',
        '-q:v', '3', '-update', '1', out]);
      sheets.push(`${out}  frames ${group.map((f) => Number(f.match(/\d+/)[0])).join(', ')}`);
    }
    return console.log(sheets.join('\n'));
  }

  if (mode !== 'render') throw new Error('Mode must be sheet, frames or render');
  const rough = path.join(work, 'rough.mp4'), final = path.join(ROOT, 'out', `${slug}.mp4`);
  if (isStreet) {
    const parts = await silentMovie(slug, path.join(work, 'silent')), list = path.join(work, 'parts.txt');
    writeFileSync(list, parts.map((f) => `file '${f}'`).join('\n'));
    ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-i', path.join(dir, 'voice.mp3'), '-i', path.join(dir, 'score.mp3'),
      '-filter_complex', '[1:a]aresample=48000,apad[v];[2:a]aresample=48000[m];[v][m]amix=inputs=2:duration=shortest:normalize=0[a]',
      '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', String(timing.durationInFrames / timing.fps), rough]);
    for (const f of [...parts, list]) rmSync(f);
  } else remotion(['render', slug, rough, '--codec=h264', '--crf=22', '--x264-preset=veryfast', '--audio-bitrate=256k', '--concurrency=100%', '--jpeg-quality=92']);
  // Speech is too peaky to reach -14 LUFS by gain alone: compress, then push into a limiter until it lands.
  // Limiting at 192 kHz catches the peaks between samples; the ceiling leaves room for AAC overshoot.
  const chain = (gain) => `acompressor=threshold=-22dB:ratio=3:attack=5:release=140,volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.7:level=false:attack=2:release=60,aresample=48000`;
  let gain = 0;
  for (let i = 0; i < 4; i++) {
    const off = -14 - Number(loudness(rough, chain(gain)).input_i);
    gain += off;
    if (Math.abs(off) < 0.3) break;
  }
  ffmpeg(['-i', rough, '-c:v', 'copy', '-af', chain(gain), '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', final]);
  rmSync(rough);

  const info = probe(final), v = info.streams.find((s) => s.codec_type === 'video'), a = info.streams.find((s) => s.codec_type === 'audio');
  const secs = Number(info.format.duration), want = timing.durationInFrames / timing.fps, heard = loudness(final), lufs = Number(heard.input_i), peak = Number(heard.input_tp);
  const problems = [
    (v?.width !== 1080 || v?.height !== 1920) && `size is ${v?.width}x${v?.height}`,
    !a && 'no audio track',
    Math.abs(secs - want) > 0.2 && `length ${secs}s, expected ${want}s`,
    !(Math.abs(lufs + 14) < 1.5) && `loudness ${lufs} LUFS, expected -14`,
    !(peak <= -0.8) && `true peak ${peak} dBTP, must stay under -0.8`,
  ].filter(Boolean);
  if (problems.length) throw new Error(`Render failed its checks: ${problems.join('; ')}`);
  console.log(`${final}\n1080x1920, ${secs.toFixed(1)}s, ${v.codec_name}/${a.codec_name}, ${lufs} LUFS, peak ${peak} dBTP, ${(info.format.size / 1e6).toFixed(1)} MB`);
});
