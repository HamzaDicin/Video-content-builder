import { Easing } from 'remotion';

/** Constant in every video, whatever the substyle. */
export const GOLD = '#F2B632';
export const INK = '#0C0B0A';
export const BONE = '#F3ECDD';

export const FONT = {
  /** Headlines and captions. Always uppercase. */
  display: 'Anton',
  /** The one word that carries the feeling. Always italic. */
  serif: 'Instrument Serif',
  /** Money, dates, labels, anything counted. */
  mono: 'IBM Plex Mono',
} as const;

/** Where content may go. Platform buttons, handles and captions cover the rest. */
export const SAFE = { left: 96, right: 940, top: 230, bottom: 1240, captionY: 1375 } as const;

export type Substyle = 'midnight' | 'ledger' | 'marble' | 'voltage' | 'horizon';

export type Theme = {
  bg: string;
  fg: string;
  muted: string;
  /** Emphasis colour that stays legible as text on `bg`. */
  accent: string;
  /** Filled panels and shapes behind content. */
  surface: string;
  /** Loss, debt, the thing going wrong. */
  bad: string;
  /** How a scene arrives. */
  enter: 'fade' | 'page' | 'dissolve' | 'punch' | 'rise';
  enterFrames: number;
  ease: (t: number) => number;
};

export const THEMES: Record<Substyle, Theme> = {
  midnight: {
    bg: '#08090D', fg: BONE, muted: '#8B8D98', accent: GOLD, surface: '#171A23', bad: '#E4573D',
    enter: 'fade', enterFrames: 9, ease: Easing.bezier(0.16, 1, 0.3, 1),
  },
  ledger: {
    bg: '#EFE7D4', fg: '#1B1813', muted: '#7A705D', accent: '#9A6200', surface: '#E0D5BC', bad: '#B3311D',
    enter: 'page', enterFrames: 10, ease: Easing.bezier(0.22, 1, 0.36, 1),
  },
  marble: {
    bg: '#14201C', fg: '#EFEBDF', muted: '#94A39B', accent: GOLD, surface: '#22332D', bad: '#D9694F',
    enter: 'dissolve', enterFrames: 16, ease: Easing.bezier(0.4, 0, 0.2, 1),
  },
  voltage: {
    bg: '#E2401B', fg: '#140805', muted: '#6B1D0B', accent: '#FFF4DC', surface: '#140805', bad: '#140805',
    enter: 'punch', enterFrames: 6, ease: Easing.bezier(0.1, 1, 0.1, 1),
  },
  horizon: {
    bg: '#1D2547', fg: '#FFF6E6', muted: '#C3BBCB', accent: '#FFD36B', surface: '#2E3563', bad: '#FF8464',
    enter: 'rise', enterFrames: 12, ease: Easing.bezier(0.25, 1, 0.5, 1),
  },
};
