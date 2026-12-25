import { createContext, useContext } from 'react';
import { useCurrentFrame } from 'remotion';
import type { Substyle, Theme } from './theme';

export type Word = { text: string; spoken: string[]; em: boolean; start: number; end: number };
export type SceneTiming = { id: string; start: number; end: number; words: Word[] };
export type Timing = { fps: number; durationInFrames: number; scenes: SceneTiming[] };
export type Script = {
  slug: string; title: string; substyle: Substyle; voiceId?: string;
  scenes: { id: string; say: string; captions?: boolean }[];
};

export type SceneContext = { theme: Theme; scene: SceneTiming };
export const SceneCtx = createContext<SceneContext | null>(null);

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Everything a scene needs to stay locked to the voice.
 * `at('compound')` is the local frame on which that word starts being spoken;
 * `at('day', 2)` is its second occurrence. A word that is not in the scene throws.
 */
export const useScene = () => {
  const ctx = useContext(SceneCtx);
  const frame = useCurrentFrame();
  if (!ctx) throw new Error('useScene() only works inside a scene component');
  const { theme, scene } = ctx;
  const at = (word: string, nth = 1) => {
    const w = norm(word);
    const hit = scene.words.filter((x) => norm(x.text) === w || x.spoken.includes(w))[nth - 1];
    if (!hit) throw new Error(`Scene "${scene.id}": "${word}" (#${nth}) is not spoken here. Words: ${scene.words.map((x) => x.text).join(' ')}`);
    return hit.start - scene.start;
  };
  return { theme, frame, at, duration: scene.end - scene.start, words: scene.words };
};
