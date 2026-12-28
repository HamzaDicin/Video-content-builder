import type { FC } from 'react';
import { Easing, interpolate, interpolateColors, random, useCurrentFrame } from 'remotion';
import { BONE, Canvas, FONT, GOLD, INK, Thread } from '../../src/house';
import timing from './timing.json';

/*
 * One blank name tag, one dark stage, one continuous take. Everything lives in Setting so nothing flashes at a cut.
 *  hook    the giant blank tag; it shrinks into a head drawn by the gold thread; the line fills while the viewer says their name
 *  switch  I / CAN'T / DO THIS lands on a small figure; the tag knocks the "I" out, the 'T falls off, the figure stands up
 *  study   the figure splits in two at two microphones, a 5:00 clock running down; one thinks "I", one thinks own name and "you"
 *  result  judges in the foreground; the second figure is lifted; afterwards its scribble of shame is the smaller one
 *  payoff  the thread draws a friend beside them; the tag types MAYA; they take the step
 *  send    MAYA is deleted, the tag is yours again, and a second one slides in for a friend
 */
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** Setting has no scene context: absolute frame of the nth time a word is spoken in a scene. */
const on = (scene: string, word: string, nth = 1) => {
  const hit = timing.scenes.find((s) => s.id === scene)?.words.filter((w) => clean(w.text) === clean(word))[nth - 1];
  if (!hit) throw new Error(`"${word}" #${nth} is not in scene ${scene}`);
  return hit.start;
};
type Ease = (t: number) => number;
const IN = Easing.in(Easing.quad), OUT = Easing.out(Easing.cubic), IO = Easing.inOut(Easing.cubic), BACK = Easing.out(Easing.back(1.7));
/** 0 to 1 from frame a to frame b. */
const pr = (f: number, a: number, b: number, easing: Ease = OUT) => interpolate(f, [a, b], [0, 1], { ...clamp, easing });
/** In from a over 6 frames, out by b. */
const win = (f: number, a: number, b: number, d = 6) => Math.min(pr(f, a, a + d), 1 - pr(f, b - d, b));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const lin = (f: number, keys: [number, number][]) => interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), clamp);

const T = {
  say: 0, your: on('hook', 'your'), own: on('hook', 'own'), name: on('hook', 'name'), inn: on('hook', 'In'), head: on('hook', 'head'), right: on('hook', 'Right'), now: on('hook', 'now'),
  scared: on('switch', 'Scared'), start: on('switch', 'start'), drop: on('switch', 'Drop'), i: on('switch', 'I'), cant: on('switch', "can't"), doo: on('switch', 'do'), use: on('switch', 'Use'), hit: on('switch', 'name'),
  study: timing.scenes[2].start, people: on('study', 'people'), five: on('study', '5'), some: on('study', 'Some'), bubI: on('study', 'I'), others: on('study', 'Others'), ownName: on('study', 'own'), you: on('study', 'you'),
  result: timing.scenes[3].start, rated: on('result', 'rated'), higher: on('result', 'higher'), after: on('result', 'And'), felt: on('result', 'felt'), less: on('result', 'less'),
  payoff: timing.scenes[4].start, friend: on('payoff', 'friend'), maya: on('payoff', 'Maya'), can: on('payoff', 'can'), first: on('payoff', 'first'), step: on('payoff', 'step'),
  send: timing.scenes[5].start, to: on('send', 'to'), pal: on('send', 'friend'), put: on('send', 'Put'), their: on('send', 'their'), theirName: on('send', 'name'),
};
const FLOOR = 1240, RED = '#E4573D', PAPER = '#F7F0E0';

/* ------------------------------------------------------------------ the tag */
type TagProps = { id: string; x: number; y: number; s: number; r: number; f: number; text?: string; cursor?: boolean; line?: number; hint?: number; gold?: boolean; serif?: boolean; caretFrom?: number };
const Tag: FC<TagProps> = ({ id, x, y, s, r, f, text = '', cursor = true, line = 0, hint = 0, gold, serif, caretFrom = 0 }) => {
  const W = 880, H = 640, typed = text.length, lit = (f - caretFrom) % 18 < 11;
  const tw = typed * 108 + 14;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <rect x={-W / 2 + 14} y={-H / 2 + 26} width={W} height={H} rx={54} fill="#000" opacity={0.42} />
      <clipPath id={`c${id}`}><rect x={-W / 2} y={-H / 2} width={W} height={H} rx={54} /></clipPath>
      <g clipPath={`url(#c${id})`}>
        <rect x={-W / 2} y={-H / 2} width={W} height={H} fill={gold ? GOLD : RED} />
        <path d={`M${-W / 2} ${-H / 2} H${W / 2} V${-H / 2 + 40} Q0 ${-H / 2 + 100} ${-W / 2} ${-H / 2 + 150}Z`} fill="#fff" opacity={0.13} />
        <rect x={-W / 2} y={-62} width={W} height={320} fill={PAPER} />
        <rect x={-W / 2} y={-62} width={W} height={320} fill="url(#paper)" />
        <text x={0} y={-160} textAnchor="middle" fontFamily={FONT.display} fontSize={158} letterSpacing={10} fill={gold ? INK : PAPER}>HELLO</text>
        <text x={0} y={-88} textAnchor="middle" fontFamily={FONT.display} fontSize={56} letterSpacing={3} fill={gold ? INK : PAPER}>my name is</text>
        <path d="M-350 196 H350" stroke="#C6B894" strokeWidth={8} strokeLinecap="round" />
        {line > 0 ? <path d={`M-350 196 H${-350 + 700 * line}`} stroke={GOLD} strokeWidth={14} strokeLinecap="round" /> : null}
        {serif ? <text x={0} y={160} textAnchor="middle" fontFamily={FONT.serif} fontStyle="italic" fontSize={205} fill={INK}>{text}</text>
          : <text x={-tw / 2} y={164} fontFamily={FONT.display} fontSize={210} fill={INK}>{text}</text>}
        {hint > 0 ? <text x={12} y={150} textAnchor="middle" fontFamily={FONT.serif} fontStyle="italic" fontSize={150} fill="#A89668" opacity={hint}>their name</text> : null}
        {cursor && lit && !serif ? <rect x={hint > 0 ? -340 : typed ? tw / 2 + 18 : -340} y={-24} width={20} height={190} fill={INK} /> : null}
      </g>
      <rect x={-W / 2 + 2} y={-H / 2 + 2} width={W - 4} height={H - 4} rx={52} fill="none" stroke="#fff" strokeOpacity={0.28} strokeWidth={4} />
    </g>
  );
};

/* --------------------------------------------------------------- the people */
type Pt = [number, number];
type Pose = { hip: Pt; sh: Pt; hl: Pt; hr: Pt; fl: Pt; fr: Pt; head: Pt; tilt: number };
/** Feet on y = 0, up is negative, about 430 units tall. */
const STAND: Pose = { hip: [0, -190], sh: [0, -322], hl: [-80, -162], hr: [80, -162], fl: [-34, 0], fr: [34, 0], head: [0, -390], tilt: 0 };
const SLUMP: Pose = { ...STAND, sh: [0, -312], hl: [-66, -156], hr: [66, -156], head: [0, -368], tilt: 9 };
const TALL: Pose = { ...STAND, sh: [0, -328], hl: [-90, -172], hr: [90, -172], head: [0, -400], tilt: 0 };
const CROUCH: Pose = { hip: [0, -98], sh: [0, -205], hl: [-108, -322], hr: [108, -322], fl: [-66, 0], fr: [66, 0], head: [0, -250], tilt: 7 };
const DEEP: Pose = { ...CROUCH, hip: [0, -80], sh: [0, -178], hl: [-112, -288], hr: [112, -288], head: [0, -216], tilt: 11 };
const PUSH: Pose = { hip: [0, -190], sh: [0, -320], hl: [-92, -448], hr: [92, -448], fl: [-48, 0], fr: [48, 0], head: [0, -384], tilt: 0 };
const blend = (a: Pose, b: Pose, t: number): Pose => {
  const q = (u: Pt, v: Pt): Pt => [mix(u[0], v[0], t), mix(u[1], v[1], t)];
  return { hip: q(a.hip, b.hip), sh: q(a.sh, b.sh), hl: q(a.hl, b.hl), hr: q(a.hr, b.hr), fl: q(a.fl, b.fl), fr: q(a.fr, b.fr), head: q(a.head, b.head), tilt: mix(a.tilt, b.tilt, t) };
};
/** Two-bone limb from a towards b, bending to `side`. */
const limb = (a: Pt, b: Pt, len: number, side: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], raw = Math.hypot(dx, dy) || 1, d = Math.min(raw, len * 2 - 1), ux = dx / raw, uy = dy / raw;
  const h = Math.sqrt(len * len - (d * d) / 4), end: Pt = [a[0] + ux * d, a[1] + uy * d];
  const k: Pt = [a[0] + (ux * d) / 2 - uy * h * side, a[1] + (uy * d) / 2 + ux * h * side];
  return { d: `M${a[0]} ${a[1]} Q${mix(a[0], k[0], 0.86)} ${mix(a[1], k[1], 0.86)} ${k[0]} ${k[1]} Q${mix(end[0], k[0], 0.86)} ${mix(end[1], k[1], 0.86)} ${end[0]} ${end[1]}`, end };
};
const rig = (p: Pose) => {
  const { hip: h, sh: s } = p;
  return {
    ll: limb([h[0] - 24, h[1]], [p.fl[0], p.fl[1] - 16], 89, 1), lr: limb([h[0] + 24, h[1]], [p.fr[0], p.fr[1] - 16], 89, -1),
    al: limb([s[0] - 54, s[1] + 14], p.hl, 78, p.hl[1] < s[1] ? -1 : 1), ar: limb([s[0] + 54, s[1] + 14], p.hr, 78, p.hr[1] < s[1] ? 1 : -1),
    torso: `M${s[0] - 60} ${s[1] + 6} Q${s[0] - 50} ${s[1] - 14} ${s[0] - 20} ${s[1] - 16} H${s[0] + 20} Q${s[0] + 50} ${s[1] - 14} ${s[0] + 60} ${s[1] + 6} L${h[0] + 52} ${h[1] + 12} Q${h[0]} ${h[1] + 26} ${h[0] - 52} ${h[1] + 12}Z`,
  };
};
const HAIR = 'M-52 6 Q-64 -66 0 -68 Q64 -66 52 6 Q46 -26 22 -36 Q-20 -22 -40 -34 Q-48 -18 -52 6Z';
const shoe = (e: Pt, k: number) => `M${e[0] - 24} ${e[1] + 17} Q${e[0] - 27} ${e[1] - 12} ${e[0]} ${e[1] - 12} Q${e[0] + 27} ${e[1] - 12} ${e[0] + 24} ${e[1] + 17} Q${e[0] + k * 3} ${e[1] + 22} ${e[0] - 24} ${e[1] + 17}Z`;

/** The union of the body, used for the rim of light and for the friend drawn in thread. */
const Shape: FC<{ p: Pose; color: string; grow: number }> = ({ p, color, grow }) => {
  const g = rig(p), st = { fill: 'none', stroke: color, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <g>
      <path d={g.ll.d} {...st} strokeWidth={48 + grow * 2} /><path d={g.lr.d} {...st} strokeWidth={48 + grow * 2} />
      {[g.ll.end, g.lr.end].map((e, i) => <path key={i} d={shoe(e, i ? 1 : -1)} fill={color} stroke={color} strokeWidth={grow * 2} />)}
      <path d={g.torso} fill={color} stroke={color} strokeWidth={grow * 2} strokeLinejoin="round" />
      <path d={g.al.d} {...st} strokeWidth={36 + grow * 2} /><path d={g.ar.d} {...st} strokeWidth={36 + grow * 2} />
      <g transform={`translate(${p.head[0]} ${p.head[1]}) rotate(${p.tilt})`}><ellipse cx={0} cy={0} rx={50 + grow} ry={54 + grow} fill={color} /><circle cx={12} cy={-70} r={24 + grow} fill={color} /><path d={HAIR} fill={color} stroke={color} strokeWidth={grow * 2} /></g>
    </g>
  );
};

type Look = { eyes?: number; mouth?: number; look?: number };
const Person: FC<{ p: Pose; x: number; y?: number; s: number; look?: Look; badge?: number; dim?: number; o?: number; badgeText?: boolean }> = ({ p, x, y = FLOOR, s, look: { eyes = 1, mouth = 0, look = 0 } = {}, badge = 0, dim = 0, o = 1 }) => {
  const g = rig(p), sleeve = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <ellipse cx={p.hip[0]} cy={(p.fl[1] + p.fr[1]) / 2 + 6} rx={105} ry={16} fill="#000" opacity={0.5} />
      <g transform="translate(-3 -5)"><Shape p={p} color="#FFE2A6" grow={2.5} /></g>
      <path d={g.ll.d} {...sleeve} stroke="#2B3553" strokeWidth={48} /><path d={g.lr.d} {...sleeve} stroke="#232C47" strokeWidth={48} />
      {[g.ll.end, g.lr.end].map((e, i) => <g key={i}><path d={shoe(e, i ? 1 : -1)} fill={BONE} /><path d={`M${e[0] - 24} ${e[1] + 14} H${e[0] + 24}`} stroke="#A99F8A" strokeWidth={6} strokeLinecap="round" /></g>)}
      <path d={`M${p.sh[0] - 15} ${p.sh[1] + 4} L${p.head[0] - 14} ${p.head[1] + 34} H${p.head[0] + 14} L${p.sh[0] + 15} ${p.sh[1] + 4}Z`} fill="#7D4F33" />
      <path d={g.torso} fill="#3C7A82" />
      <path d={`M${p.sh[0] + 22} ${p.sh[1] - 15} Q${p.sh[0] + 50} ${p.sh[1] - 14} ${p.sh[0] + 60} ${p.sh[1] + 6} L${p.hip[0] + 52} ${p.hip[1] + 12} Q${p.hip[0] + 30} ${p.hip[1] + 20} ${p.hip[0] + 14} ${p.hip[1] + 20}Z`} fill="#0F3238" opacity={0.35} />
      <path d={`M${p.sh[0] - 32} ${p.sh[1] - 14} Q${p.sh[0]} ${p.sh[1] + 34} ${p.sh[0] + 32} ${p.sh[1] - 14}`} stroke="#2A5A61" strokeWidth={15} fill="none" strokeLinecap="round" />
      <path d={`M${p.sh[0] - 11} ${p.sh[1] + 14} v32 M${p.sh[0] + 11} ${p.sh[1] + 14} v26`} stroke={BONE} strokeWidth={4} strokeLinecap="round" />
      <path d={`M${p.hip[0] - 34} ${p.hip[1]} L${p.hip[0] - 24} ${p.hip[1] - 34} H${p.hip[0] + 24} L${p.hip[0] + 34} ${p.hip[1]}`} stroke="#2A5A61" strokeWidth={5} fill="none" strokeLinejoin="round" />
      {badge > 0 ? <g transform={`translate(${p.sh[0] + 31} ${p.sh[1] + 48}) rotate(4) scale(${badge})`}><rect x={-22} y={-16} width={44} height={33} rx={4} fill={RED} /><rect x={-22} y={-4} width={44} height={16} fill={PAPER} /></g> : null}
      <g transform={`translate(${p.head[0]} ${p.head[1]}) rotate(${p.tilt})`}>
        <circle cx={12} cy={-70} r={24} fill="#1B1412" />
        <ellipse cx={-49} cy={6} rx={8} ry={12} fill="#8A5A3A" /><ellipse cx={49} cy={6} rx={8} ry={12} fill="#7D4F33" />
        <path d="M-48 -8 Q-48 -52 0 -52 Q48 -52 48 -8 Q47 38 0 54 Q-47 38 -48 -8Z" fill="#B47C55" />
        <path d="M20 -50 Q48 -44 48 -8 Q47 38 0 54 Q30 28 30 -10 Q30 -36 20 -50Z" fill="#7D4F33" opacity={0.4} />
        {[-19, 19].map((ex) => (
          <g key={ex}>
            {eyes > 0.15 ? <><ellipse cx={ex} cy={4} rx={9.5} ry={8 * eyes} fill="#FFF8EC" /><circle cx={ex + look * 4} cy={4} r={5 * Math.min(1, eyes + 0.2)} fill={INK} /></> : <path d={`M${ex - 10} 4 Q${ex} 11 ${ex + 10} 4`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />}
            <path d={`M${ex - Math.sign(ex) * 9} ${-15 - 4 * Math.abs(mouth)} L${ex + Math.sign(ex) * 11} ${-14 - (mouth > 0 ? 3 * mouth : 0)}`} stroke="#1B1412" strokeWidth={5.5} strokeLinecap="round" />
          </g>
        ))}
        <path d={`M-14 ${31 - 3 * mouth} Q0 ${31 + 12 * mouth} 14 ${31 - 3 * mouth}`} stroke="#5B261C" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d={HAIR} fill="#1B1412" />
      </g>
      <path d={g.al.d} {...sleeve} stroke="#468A93" strokeWidth={36} /><path d={g.ar.d} {...sleeve} stroke="#33696F" strokeWidth={36} />
      <circle cx={g.al.end[0]} cy={g.al.end[1]} r={19} fill="#B47C55" /><circle cx={g.ar.end[0]} cy={g.ar.end[1]} r={19} fill="#A06C48" />
      {dim > 0 ? <g opacity={dim}><Shape p={p} color="#0C101B" grow={5} /></g> : null}
    </g>
  );
};

/* ----------------------------------------------------------------- the stage */
const Spot: FC<{ x: number; o: number; w?: number; y?: number }> = ({ x, o, w = 210, y = FLOOR }) => (o <= 0 ? null : (
  <g opacity={o}><path d={`M${x - 26} -60 H${x + 26} L${x + w} ${y + 8} H${x - w}Z`} fill="url(#cone)" /><ellipse cx={x} cy={y + 8} rx={w} ry={34} fill="url(#pool)" /></g>
));
const Mic: FC<{ x: number; up: number; y?: number }> = ({ x, up, y = FLOOR }) => (up <= 0 ? null : (
  <g transform={`translate(${x} ${y + (1 - up) * 470})`} opacity={Math.min(1, up ** 6)}>
    <ellipse cx={0} cy={14} rx={46} ry={11} fill="#6F7890" /><path d="M0 10 V-268 L-34 -300" stroke="#8E98B2" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <g transform="translate(-42 -308) rotate(-46)"><path d="M-9 4 H9 L6 44 H-6Z" fill="#525B73" /><circle cx={0} cy={-6} r={21} fill="#C7CEDD" /><path d="M-20 -8 H20 M-16 -18 H16 M-16 5 H16 M-8 -26 V14 M8 -26 V14" stroke="#7C869E" strokeWidth={3} /></g>
  </g>
));
/** A tangle over the head. */
const TANGLE = Array.from({ length: 26 }, (_, i) => { const a = i * 2.39, r = 0.3 + 0.7 * random(`t${i}`); return [Math.cos(a) * 104 * r, Math.sin(a) * 58 * r] as Pt; });
const Scribble: FC<{ x: number; y: number; s: number; p: number; f: number }> = ({ x, y, s, p, f }) => (p <= 0 || s <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${3 * Math.sin(f / 5)})`}>
    <path d={`M${TANGLE[0]} ${TANGLE.slice(1).map((q, i) => `Q${(TANGLE[i][0] + q[0]) / 2 + 34 * Math.sin(i * 1.9)} ${(TANGLE[i][1] + q[1]) / 2 + 34 * Math.cos(i * 1.3)} ${q}`).join(' ')}`} pathLength={1} strokeDasharray="1 1.1" strokeDashoffset={1 - p} fill="none" stroke={RED} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
  </g>
));
const Slab: FC<{ x: number; y: number; w: number; text: string; r?: number; hot: number; o?: number; dx?: number }> = ({ x, y, w, text, r = 0, hot, dx = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d={`M${-w / 2} ${88} l12 16 H${w / 2 + 12} V${-72} L${w / 2} -88Z`} fill="#0A0D16" />
    <rect x={-w / 2} y={-88} width={w} height={176} rx={6} fill={interpolateColors(hot, [0, 1], ['#2A334E', '#7E2618'])} />
    <path d={`M${-w / 2 + 6} -84 H${w / 2 - 6}`} stroke="#7584AB" strokeWidth={6} strokeLinecap="round" />
    <text x={dx} y={62} textAnchor="middle" fontFamily={FONT.display} fontSize={148} fill={BONE}>{text}</text>
  </g>
);

const HEAD = 'M330 1330 C352 1230 330 1130 268 1050 C190 950 150 840 156 690 C166 430 330 262 520 262 C690 262 812 370 828 520 C832 560 822 590 830 622 C842 680 905 760 908 790 C910 812 870 818 850 824 C846 840 868 858 868 874 C868 888 850 892 848 900 C852 910 864 918 858 936 C850 956 842 960 846 990 C850 1040 800 1068 740 1064 C690 1060 664 1080 660 1130 C656 1200 670 1270 700 1330';

const Hook: FC<{ f: number }> = ({ f }) => {
  const out = 1 - pr(f, T.inn - 2, T.inn + 8, IN), gone = 1 - pr(f, T.scared - 8, T.scared - 1, IN);
  const word = (t: string, x: number, y: number, from: number, next: number) => {
    const now = f >= from && f < next;
    return <text x={x} y={y} fontFamily={FONT.display} fontSize={196} fill={now ? GOLD : BONE} transform={`translate(0 ${now ? -8 * (1 - pr(f, from, from + 7)) : 0})`}>{t}</text>;
  };
  const hush = pr(f, T.now + 14, T.now + 26);
  return (
    <g>
      {f >= T.inn - 2 ? <g opacity={gone} transform="translate(31 16) scale(0.94)"><path d={`${HEAD}Z`} fill="#1C2540" opacity={pr(f, T.inn + 6, T.head + 18)} /><Thread d={HEAD} from={T.inn - 2} frames={34} width={13} /></g> : null}
      {out > 0 ? <g opacity={out} transform={`translate(0 ${-60 * (1 - out)})`}>
        {word('SAY', 118, 398, T.say, T.your)}{word('YOUR', 420, 398, T.your, T.own)}{word('OWN', 118, 606, T.own, T.name)}{word('NAME', 482, 606, T.name, T.inn)}
      </g> : null}
      {f < T.right + 2 ? <text x={518} y={1452} textAnchor="middle" fontFamily={FONT.serif} fontStyle="italic" fontSize={mix(150, 164, pr(f, T.inn, T.inn + 8))} fill={GOLD} opacity={1 - pr(f, T.right - 4, T.right + 1)}>in your head</text> : null}
      {f >= T.right ? <text x={518} y={1480} textAnchor="middle" fontFamily={FONT.display} fontSize={156 * mix(1.35, 1, pr(f, T.right, T.right + 7))} fill={f >= T.now ? GOLD : BONE} opacity={Math.min(pr(f, T.right, T.right + 3), gone, 1 - 0.35 * hush)}>RIGHT NOW</text> : null}
    </g>
  );
};

/** The one tag, followed through the whole video. */
const tagAt = (f: number, stackTop: number) => {
  const swing = 5.5 * Math.cos(f / 3.4) * Math.exp(-f / 16);
  if (f < T.study + 14) {
    if (f < T.scared + 6) {
      const a = pr(f, T.inn - 2, T.inn + 18, IO), up = pr(f, T.scared - 8, T.scared + 2, IN), breathe = 0.012 * Math.sin(f / 9);
      return { x: mix(518, 488, a), y: mix(972, 622, a) - up * 1100, s: mix(0.95, 0.54, a) + breathe, r: mix(-3 + swing, -4, a) - 14 * up };
    }
    const t = pr(f, T.use, T.hit, IN), k = f - T.hit, jolt = k >= 0 ? 7 * Math.cos(k / 1.6) * Math.exp(-k / 5) : 0;
    return { x: mix(-420, 518, t), y: mix(120, stackTop - 124, t), s: 0.4, r: mix(-50, -3, t) + jolt };
  }
  if (f < T.result + 16) {
    const t = pr(f, T.ownName - 6, T.ownName + 6, BACK), up = pr(f, T.result - 2, T.result + 10, IN);
    return { x: mix(1300, 750, t), y: mix(300, 594, t) - 900 * up, s: 0.38, r: mix(30, 4, t) + 1.2 * Math.sin(f / 11) };
  }
  const d = pr(f, T.friend + 4, T.maya - 10, BACK), g = pr(f, T.send - 4, T.send + 12, IO);
  return { x: mix(518, 440, g), y: mix(mix(-420, 446, d), 505, g), s: mix(0.66, 0.78, g), r: mix(-2, -5, g) + 1 * Math.sin(f / 13) };
};

export const Setting = () => {
  const f = useCurrentFrame();

  /* switch: the weight and the figure under it */
  const land = pr(f, T.scared - 6, T.scared + 1, IN), press = pr(f, T.start - 2, T.start + 6), stand = pr(f, T.hit + 5, T.hit + 18, BACK);
  const launch = pr(f, T.study - 1, T.study + 13, IN);
  const buckle = f >= T.scared + 1 ? 16 * Math.exp(-(f - T.scared - 1) / 4) : 0;
  const strain = f > T.start && f < T.hit ? 2.5 * Math.sin(f * 1.7) : 0;
  let pose = blend(blend(blend(STAND, CROUCH, pr(f, T.scared - 2, T.scared + 3)), DEEP, press), PUSH, stand);
  pose = blend(pose, STAND, pr(f, T.study + 5, T.study + 16));
  const S1 = 0.87, bottom = mix(-900, FLOOR + (pose.hl[1] - 17) * S1 + buckle, land) - launch * 1500;
  const rowTop = bottom - 368, shake = f >= T.hit ? 9 * Math.sin(f * 2.4) * Math.exp(-(f - T.hit) / 5) : 0;
  const hot = (from: number, to: number) => (f < T.hit ? win(f, from, to, 4) : 0);
  const kick = Math.max(0, f - T.hit), tFall = Math.max(0, f - T.hit - 5);
  const tag = tagAt(f, rowTop), upWithStack = f >= T.study - 1 && f < T.study + 14;

  /* study and result: two of them */
  const split = pr(f, T.people - 6, T.people + 8, IO), S = mix(S1, 0.96, split);
  const move = pr(f, T.payoff - 4, T.payoff + 12, IO);
  const lx = mix(518, 270, split), rx = mix(mix(518, 752, split), 480, move);
  const rise = pr(f, T.higher - 2, T.higher + 12, BACK) * (1 - pr(f, T.payoff - 6, T.payoff + 8, IO)), lift = 118 * rise;
  const shame = pr(f, T.felt - 4, T.less - 1), ease = pr(f, T.less - 1, T.less + 12, IO);
  const mic = pr(f, T.people - 2, T.people + 14, BACK) * (1 - pr(f, T.payoff - 8, T.payoff, IN));
  const secs = Math.round(lin(f, [[T.five + 14, 300], [T.result - 2, 0]])), clock = Math.min(pr(f, T.study + 14, T.study + 24), 1 - pr(f, T.result, T.result + 8));
  const talk = f >= T.some && f < T.result ? 1 : 0;
  const dimL = talk ? pr(f, T.others - 4, T.others + 6) * 0.62 : f >= T.result ? 0.35 + 0.25 * pr(f, T.higher - 2, T.higher + 6) - 0.45 * pr(f, T.after - 2, T.after + 8) : 0;
  const dimR = talk ? 0.72 * pr(f, T.some - 2, T.some + 8) * (1 - pr(f, T.others - 4, T.others + 6)) : 0;
  const leftO = split * (1 - pr(f, T.payoff - 6, T.payoff + 6));

  /* payoff: the step */
  const reach = pr(f, T.first - 4, T.first + 5, IO), arrive = pr(f, T.first + 3, T.step + 7, IO), sX = 186;
  const down = pr(f, T.send - 8, T.send + 6, IN);
  const slumpL = f >= T.felt - 4 ? shame : 0, slumpR = slumpL * mix(1, 0.1, ease);
  let right = blend(f < T.people ? pose : blend(STAND, SLUMP, slumpR * (1 - move)), TALL, rise * (1 - shame * 0.6) * (1 - move));
  if (f >= T.payoff + 8) {
    const base = blend(STAND, TALL, arrive), off = (p: Pt, t: number, y = 80): Pt => [p[0] + sX * t, p[1] - y * t];
    const body = 0.38 * reach + 0.62 * arrive, hop = 16 * Math.sin(Math.PI * arrive);
    right = { ...base, hip: off(base.hip, body), sh: off(base.sh, body), head: off(base.head, body), hl: off(base.hl, body), hr: [base.hr[0] + sX * body + 22 * reach * (1 - arrive), base.hr[1] - 80 * body - 40 * reach * (1 - arrive)], fl: [base.fl[0] + sX * arrive, -80 * arrive - hop], fr: [base.fr[0] + sX * reach, -80 * reach - 18 * Math.sin(Math.PI * reach)] };
  }
  const friend = pr(f, T.friend - 6, T.friend + 16, IO), friendPose: Pose = { ...STAND, head: [4, -392], tilt: 5, hr: [mix(160, 196, reach), mix(-330, -296, reach)], hl: [-84, -182] };
  const stair = pr(f, T.maya + 6, T.can + 2);
  const bubble = (o: number) => Math.max(0, o * (1 - pr(f, T.result - 4, T.result + 6)));
  const bI = pr(f, T.bubI - 4, T.bubI + 5, BACK);
  const letters = f < T.maya || f > T.send + 14 ? '' : f < T.send - 4 ? 'MAYA'.slice(0, Math.floor((f - T.maya) / 3) + 1) : 'MAYA'.slice(0, Math.max(0, 4 - Math.floor((f - T.send + 4) / 3)));
  const stageO = f < T.scared - 8 ? 0 : pr(f, T.scared - 8, T.scared - 2) * (1 - 0.7 * down);
  const two = pr(f, T.send + 12, T.pal - 4, BACK);
  const cam = 1 + 0.035 * pr(f, T.higher, T.payoff - 4, (t) => t) * (1 - move);
  const blink = f % 74 < 4 ? 0.1 : 1;

  return (
    <Canvas>
      <defs>
        <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0.4" stopColor="#D9C99E" stopOpacity={0} /><stop offset="1" stopColor="#D9C99E" stopOpacity={0.55} /></linearGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFE3A8" stopOpacity={0.42} /><stop offset="1" stopColor="#FFE3A8" stopOpacity={0.07} /></linearGradient>
        <radialGradient id="pool"><stop offset="0" stopColor="#FFE3A8" stopOpacity={0.6} /><stop offset="1" stopColor="#FFE3A8" stopOpacity={0.04} /></radialGradient>
        <radialGradient id="halo"><stop offset="0" stopColor="#FFDFA0" stopOpacity={0.34} /><stop offset="1" stopColor="#FFDFA0" stopOpacity={0} /></radialGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1A2236" /><stop offset="1" stopColor="#08090D" /></linearGradient>
      </defs>

      <g opacity={stageO} transform={`translate(${rx * (1 - cam)} ${FLOOR * (1 - cam)}) scale(${cam})`}>
        <rect x={-200} y={FLOOR - 26} width={1480} height={720} fill="url(#floor)" />
        <path d={`M-200 ${FLOOR - 26} H1280`} stroke="#4A577A" strokeWidth={4} />
        <Spot x={518} o={f < T.people + 8 ? 1 - split : 0} w={330} />
        <Spot x={lx} o={leftO * (1 - dimL)} />
        <Spot x={rx + sX * S * 0.9 * arrive} o={split * (1 - dimR) * (1 - down) * (1 + 0.6 * rise)} w={mix(210, 300, move)} y={FLOOR - lift - 77 * arrive} />
        {rise > 0 ? <circle cx={rx} cy={FLOOR - 330} r={330} fill="url(#halo)" opacity={Math.min(1, rise)} /> : null}

        {/* the clock */}
        {clock > 0 ? <g opacity={clock} transform={`translate(518 ${mix(300, 366, clock)}) scale(${1 + 0.16 * win(f, T.five - 2, T.five + 12)})`}>
          <rect x={-230} y={-104} width={460} height={190} rx={22} fill="#0B0E18" stroke="#4A577A" strokeWidth={6} />
          <text x={0} y={46} textAnchor="middle" fontFamily={FONT.mono} fontWeight={700} fontSize={158} letterSpacing={-6} fill={f >= T.five ? GOLD : BONE}>{`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`}</text>
          <path d={`M-196 66 H${-196 + 392 * (secs / 300)}`} stroke={GOLD} strokeWidth={8} strokeLinecap="round" />
        </g> : null}

        {/* left: "I" */}
        <Person p={blend(STAND, SLUMP, slumpL)} x={lx} s={S} o={f < T.people - 6 ? 0 : leftO} dim={dimL} look={{ eyes: (0.9 - 0.45 * slumpL) * blink, mouth: -0.7 }} />
        <g opacity={leftO}><Mic x={lx + 66} up={mic} /></g>
        <g opacity={bubble(1)}>
          {[0, 1].map((k) => <circle key={k} cx={lx - 16 + k * -8} cy={788 - k * 34} r={9 + k * 6} fill={PAPER} opacity={pr(f, T.some + k * 5, T.some + 5 + k * 5) * (1 - 0.6 * dimL)} />)}
          <g transform={`translate(${lx} 622) scale(${bI})`} opacity={1 - 0.6 * dimL}><path d="M-120 6 Q-134 -58 -78 -74 Q-40 -120 18 -96 Q82 -112 106 -58 Q150 -10 108 40 Q84 102 22 88 Q-42 114 -78 72 Q-122 62 -120 6Z" fill={PAPER} /><text x={0} y={70} textAnchor="middle" fontFamily={FONT.display} fontSize={176} fill={RED}>I</text></g>
        </g>

        {/* right: own name and "you" */}
        {rise > 0.01 ? <g><rect x={rx - 168} y={FLOOR - lift + 6} width={336} height={lift + 14} fill="#27304A" /><path d={`M${rx - 168} ${FLOOR - lift + 8} H${rx + 168}`} stroke={GOLD} strokeWidth={13} strokeLinecap="round" /></g> : null}
        {friend > 0 ? <g opacity={1 - down}>
          <clipPath id="grow"><rect x={-200} y={FLOOR + 40 - 540 * friend} width={1480} height={900} /></clipPath>
          <g clipPath="url(#grow)"><g transform={`translate(296 ${FLOOR}) scale(${S * 1.03})`}><Shape p={friendPose} color={GOLD} grow={6} /><Shape p={friendPose} color="#141B2E" grow={0} />
            <path d="M-14 -392 q8 7 16 0 M20 -390 q8 7 16 0 M-6 -368 q14 14 30 2" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" /></g></g>
        </g> : null}
        {stair > 0 ? <g opacity={1 - down}>
          <path d={`M556 ${FLOOR + 10} V${FLOOR - 78 * stair} H1280 V${FLOOR + 10}Z`} fill="#27304A" />
          <Thread d={`M-20 ${FLOOR + 10} H556 V${FLOOR - 78} H1120`} from={T.maya + 8} frames={26} width={12} />
        </g> : null}
        <Person p={right} x={rx} y={FLOOR - lift} s={S} o={(f < T.payoff ? 1 : 1 - down)} dim={dimR} badge={pr(f, T.ownName, T.ownName + 8, BACK)}
          look={{ eyes: (f < T.hit ? mix(1, 0.05, pr(f, T.scared, T.scared + 6)) : 1 - 0.5 * slumpR * (1 - move)) * blink, mouth: f < T.hit ? -1 : f < T.study ? mix(-1, 0.9, stand) : f < T.others ? mix(0.4, -0.7, pr(f, T.people, T.people + 10)) : f < T.felt ? mix(-0.6, 0.6, pr(f, T.ownName, T.ownName + 12)) : f < T.payoff ? mix(-0.5, 0.35, ease) : 0.9, look: f > T.friend && f < T.first - 6 ? -1 : f >= T.first - 6 ? 1 : 0 }} />
        <Mic x={rx + 66} up={mic} y={FLOOR - lift} />
        {f >= T.others && f < T.result + 8 ? <g opacity={bubble(1)}>
          {[0, 1].map((k) => <circle key={k} cx={rx - 90 - k * 14} cy={796 - k * 32} r={8 + k * 6} fill={PAPER} opacity={pr(f, T.others + k * 5, T.others + 5 + k * 5)} />)}
        </g> : null}
        <g opacity={leftO}><Scribble x={lx} y={FLOOR - 368 * S - 176} s={1.1} p={shame} f={f} /></g>
        <Scribble x={rx} y={FLOOR - lift - 390 * S - mix(170, 128, ease)} s={mix(1.05, 0.4, ease) * (1 - move)} p={shame} f={f + 9} />

        {/* the weight */}
        {f >= T.scared - 6 && f < T.study + 14 ? <g transform={`translate(${518 + shake + strain} 0)`}>
          <Slab x={0} y={bottom - 88 - 6} w={610} text="DO THIS" hot={hot(T.doo, T.use)} />
          <Slab x={mix(-88, 0, pr(f, T.hit + 10, T.hit + 20, IO))} y={bottom - 272 - 6} w={344} text="CAN" dx={mix(26, 0, pr(f, T.hit + 10, T.hit + 20))} hot={hot(T.cant, T.doo + 2)} />
          <Slab x={172 + tFall * 13} y={bottom - 272 - 6 - tFall * 9 + tFall * tFall * 2} w={164} text="’T" dx={-16} r={tFall * 7} hot={hot(T.cant, T.doo + 2)} />
          <Slab x={kick * 34} y={bottom - 456 - 6 - kick * 12 + kick * kick * 1.6} w={170} text="I" r={kick * 15} hot={hot(T.i, T.cant + 2)} />
        </g> : null}
        {/* dust when it lands */}
        {[...Array(12)].map((_, i) => { const k = f - T.scared, q = pr(f, T.scared, T.scared + 16); return k > 0 && k < 16 ? <circle key={i} cx={518 + (i - 5.5) * mix(40, 92, q)} cy={FLOOR - 6 - 60 * random(`d${i}`) * q} r={mix(12, 40, q)} fill="#8C97B5" opacity={0.4 * (1 - q)} /> : null; })}
      </g>

      {/* words that add to the captions */}
      {f >= T.result && f < T.after ? <text x={518} y={330} textAnchor="middle" fontFamily={FONT.mono} fontWeight={500} fontSize={44} fill="#B4B8C6" opacity={win(f, T.result + 8, T.after)}>Kross et al., 2014</text> : null}
      {f >= T.after - 2 && f < T.payoff + 4 ? <text x={518} y={400 - 20 * (1 - pr(f, T.after - 2, T.after + 6))} textAnchor="middle" fontFamily={FONT.display} fontSize={132} fill={BONE} opacity={win(f, T.after - 2, T.payoff + 4)}>AFTERWARD</text> : null}

      {/* the judges, from behind */}
      {f >= T.result - 2 && f < T.payoff + 10 ? [232, 518, 804].map((jx, i) => {
        const up = pr(f, T.result - 2 + i * 3, T.result + 14 + i * 3), turn = pr(f, T.rated + i * 3, T.rated + 10 + i * 3, IO), go = pr(f, T.after - 4, T.after + 10, IN);
        return <g key={i} transform={`translate(${jx} ${1612 + (1 - up) * 420 + go * 460}) rotate(${8 * turn - 2 * i * turn})`}>
          <path d="M-196 430 Q-196 60 -52 34 L-40 -30 H40 L52 34 Q196 60 196 430Z" fill="#05070C" stroke="#36425F" strokeWidth={5} /><ellipse cx={0} cy={-76} rx={70} ry={82} fill="#05070C" stroke="#36425F" strokeWidth={5} />
          {i === 1 ? <circle cx={0} cy={-164} r={30} fill="#05070C" stroke="#36425F" strokeWidth={5} /> : null}<path d="M-40 -28 H40 L46 20 H-46Z" fill="#05070C" />
        </g>;
      }) : null}

      <Hook f={f} />

      {/* the tag */}
      {f < T.scared + 4 || (f >= T.use && f < T.study + 14) || (f >= T.ownName - 6 && f < T.result + 12) || f >= T.friend + 4
        ? <Tag id="a" {...tag} f={f} y={upWithStack ? rowTop - 124 : tag.y}
          text={f >= T.ownName - 8 && f < T.result + 14 ? 'own name' : letters} serif={f >= T.ownName - 8 && f < T.result + 14}
          line={f < T.scared ? pr(f, T.now + 14, T.scared - 12, (t) => t) : 0} />
        : null}
      {f >= T.you - 3 && f < T.result + 8 ? <g transform={`translate(846 ${728 - 900 * pr(f, T.result - 2, T.result + 10, IN)}) rotate(-6) scale(${pr(f, T.you - 3, T.you + 6, BACK)})`}><rect x={-100} y={-52} width={200} height={104} rx={14} fill={GOLD} /><text x={0} y={35} textAnchor="middle" fontFamily={FONT.display} fontSize={86} fill={INK}>+ YOU</text></g> : null}
      {two > 0 ? <Tag id="b" gold x={mix(1500, 604, two)} y={972} s={0.78} r={mix(24, 4, two) - 0.9 * Math.sin(f / 13)} f={f} caretFrom={T.put} cursor={f >= T.put} line={pr(f, T.put, T.theirName + 8, IO)} hint={pr(f, T.their, T.theirName + 4)} /> : null}
    </Canvas>
  );
};

const Empty = () => null;
export const scenes = { hook: Empty, switch: Empty, study: Empty, result: Empty, payoff: Empty, send: Empty };
