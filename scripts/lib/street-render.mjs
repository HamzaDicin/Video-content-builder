// Draws Same Street frames with sharp. No browser needed.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { readJson, ROOT, videoDir } from './util.mjs';

const fontConfig = () => {
  const dir = path.join(tmpdir(), 'same-street-fonts');
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'fonts.conf');
  writeFileSync(file, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${path.join(ROOT, 'src/street/fonts')}</dir><cachedir>${dir}</cachedir></fontconfig>`);
  return file;
};
// The drawing library reads this once, when it loads, so it is set before sharp is imported.
if (isMainThread) process.env.FONTCONFIG_FILE = fontConfig();

export const loadFilm = async (slug) => {
  const { film } = await import('../../src/street/engine.mjs');
  const dir = videoDir(slug), timing = readJson(path.join(dir, 'timing.json'));
  const { default: scenes } = await import(pathToFileURL(path.join(dir, 'scenes.mjs')));
  return { draw: film({ scenes, timing, brand: readJson(path.join(ROOT, 'brand.json')) }), timing };
};
const sharpOf = async () => (await import('sharp')).default;

/** Saves stills as JPEG and returns their paths. */
export const stills = async (slug, frames, dir, { scale = 1, guides = false } = {}) => {
  const sharp = await sharpOf(), { draw } = await loadFilm(slug), files = [];
  for (const f of frames) {
    const file = path.join(dir, `${f}.jpeg`);
    await sharp(Buffer.from(draw(f, { guides }))).resize(Math.round(1080 * scale)).flatten().jpeg({ quality: 88 }).toFile(file);
    files.push(file);
  }
  return files;
};

/** Draws the whole video without sound: one worker per core, each encoding its own stretch. */
export const silentMovie = async (slug, out) => {
  const { timing } = await loadFilm(slug), n = timing.durationInFrames, cores = Math.max(1, availableParallelism()), size = Math.ceil(n / cores);
  const parts = Array.from({ length: cores }, (_, i) => ({ slug, from: i * size, to: Math.min(n, (i + 1) * size), file: `${out}.part${i}.mp4` })).filter((q) => q.from < q.to);
  await Promise.all(parts.map((data) => new Promise((ok, bad) => {
    const w = new Worker(new URL(import.meta.url), { workerData: data });
    w.on('message', ok); w.on('error', bad); w.on('exit', (c) => c && bad(new Error(`A drawing worker stopped (${c})`)));
  })));
  return parts.map((q) => q.file);
};

if (!isMainThread && workerData?.file) {
  const { slug, from, to, file } = workerData, sharp = await sharpOf(), { draw, timing } = await loadFilm(slug);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1080x1920', '-r', String(timing.fps), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '1', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close');
  for (let f = from; f < to; f++) {
    const raw = await sharp(Buffer.from(draw(f))).flatten().removeAlpha().raw().toBuffer();
    if (!ff.stdin.write(raw)) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await done;
  if (code) throw new Error(`ffmpeg could not encode frames ${from} to ${to}`);
  parentPort.postMessage('ok');
}
