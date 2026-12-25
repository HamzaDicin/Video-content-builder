import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const writeJson = (p, v) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
export const videoDir = (slug) => {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug ?? '')) throw new Error('Give the video slug (lowercase-with-dashes) as the first argument');
  const dir = path.join(ROOT, 'videos', slug);
  if (!existsSync(dir)) throw new Error(`No such video: videos/${slug}`);
  return dir;
};
export const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] });
export const probe = (file) =>
  JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file], { encoding: 'utf8' }));
/** ffmpeg loudnorm analysis, optionally after a filter chain: { input_i, input_tp, input_lra, input_thresh, target_offset } */
export const loudness = (file, pre = 'anull') => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-vn', '-af', `${pre},loudnorm=print_format=json`, '-f', 'null', '-'], { encoding: 'utf8' });
  const m = r.stderr.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!m) throw new Error(`Could not measure loudness of ${file}\n${r.stderr.slice(-800)}`);
  return JSON.parse(m[0]);
};
export const main = (fn) => fn().catch((e) => { console.error(`\n✖ ${e.message}`); process.exit(1); });
