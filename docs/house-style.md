# House style

Every video shares one identity. The substyle changes the world it happens in.

## Constant in every video

These live in `src/house/` and apply automatically.

| Element | Rule |
|---|---|
| The thread | One gold line (`#F2B632`). It climbs the left edge for the whole video, underlines the sign-off, and is drawn into scenes with `Thread`. This is the channel's signature. |
| Type | Anton, uppercase, for headlines and captions. Instrument Serif italic for the single word that carries the feeling. IBM Plex Mono for money, dates and labels. |
| Captions | Word by word at a fixed height; the spoken word lights up. |
| Finish | Vignette and film grain. |
| Sound | One narrator (`brand.json`), a synthesised bed 15 LU below the voice, a low hit on each cut, mastered to -14 LUFS. |
| Ending | The same sign-off card, held after the last word. |
| Format | 1080x1920, 30 fps. |

## Substyles

| Substyle | World | Use when the topic feels like | Motion |
|---|---|---|---|
| `midnight` | Dark room, a spotlight, rising embers | Discipline, solitude, the grind, self-confrontation | Fades out of black, slow push-ins |
| `ledger` | Account-book paper, ruled lines, ink | Money maths, habits that cost or compound, budgets, comparisons | Pages slide up, lines are ruled and struck through |
| `marble` | Green-black veined stone, raking light | Stoicism, old money, patience, documented history | Slow dissolves, weighty and still |
| `voltage` | Flat vermilion, halftone, hard diagonal | Wake-up calls, contrarian claims, urgency, anger at a system | Hard cuts with a punch-in, fast type |
| `horizon` | Night turning to dawn over mountains | Comebacks, long-term vision, hope, starting late | Everything rises |

Mood words in a brief point to a row; the topic decides, not the calendar. A new substyle needs an entry in `THEMES` (`theme.ts`), `BACKDROPS` (`Backdrop.tsx`), `MOODS` (`scripts/score.mjs`) and this table.

## Layout

Content sits in `SAFE`: x 96 to 940, y 230 to 1240. Captions are centred on y 1375. Below 1560, above 200, and the right-hand column from 860 down belong to the platforms' own buttons. Minimum sizes: headline 84 px, supporting text 40 px.
