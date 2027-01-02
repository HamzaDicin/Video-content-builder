# House style: Same Street

One rule of the world changes. The street stays. That is the whole channel.

## Always the same

| Element | Rule |
|---|---|
| The place | Five houses (bakery, tall teal, yellow gable, pink balcony, plum), one lamp, one wall with a planter. The camera may pan and zoom, but it never leaves the street and never cuts. |
| The neighbours | Seven people and a pink cat, listed below. Their faces, clothes and names in code are fixed. Use three to six per video. |
| The sign | The teal "WHAT IF" street sign opens every video with the question, and returns at the end with "NEW RULE". |
| The clock | Each scene after the hook carries a time: 3:00 AM, DAY 30, YEAR 1. Time always moves forward, and the sky flashes past between scenes. |
| Colour | Only the palette `P` in `src/street/draw.mjs`. Night is plum, day is yellow, dusk is coral. |
| Type | Dela Gothic One, capitals, ink outline. Captions at a fixed height, the spoken word on a yellow chip, the emotional word on a coral one. |
| Sound | One narrator (`brand.json`), a bouncy plucked tune 13 LU below the voice, crickets or birds, a doorbell when the rule changes, effects on exact words. Mastered to -14 LUFS. |
| Format | 1080x1920, 30 fps, 20 to 35 seconds. |

## The story shape

1. **Hook, 0 to 3 s.** The question, on the sign, over a picture that already shows something odd. Frame 0 must work as a thumbnail.
2. **First change.** Funny, and understood with the sound off.
3. **It goes further** than the viewer expected. This is where the real fact usually lands.
4. **The turn.** The cost, or the surprise, seen through one neighbour.
5. **The ending.** The thing people would miss, or would keep. Then one question that is easy to answer in a comment.

The shape repeats. What happens inside it must not: change who the turn belongs to, whether the rule turns out good or bad, and the feeling it ends on.

## The cast

| Id | Who | Use them for |
|---|---|---|
| `baker` | White hat, the corner bakery | Kindness, work, pride |
| `boy` | Curly hair, teal shirt | Trying it first, joy, mischief |
| `neighbour` | Coral headscarf, lives in the teal house | The heart of the story, the quiet turn |
| `striker` | Pink shirt, always has a ball | Excuses, play, being late |
| `mina` | Bun, plum dress | Being busy, politeness |
| `nan` | White hair, yellow top | Wisdom, a knowing look |
| `suit` | Dark suit, coral tie | Bosses, rules, the one who overdoes it |
| the cat | Pink, on the wall | A reaction at the edge of the frame |

Do not add a neighbour, recolour one or give one a real person's likeness. Nobody on this street is a villain by nature, and the joke is never their looks, clothes or beliefs.

## Layout

Signs, clocks and headlines sit from y 250 to 590, people stand on y 1216, captions are centred on y 1400. Below 1560, above 200, and the right-hand 120 pixels from y 860 to 1560 belong to the platforms' own buttons: nothing that matters goes there. Smallest text: 36 px, or 30 px for a source line.

## Older looks

`src/house/` holds the five looks used by the first nine videos (midnight, ledger, marble, voltage, horizon). They are kept so those videos can be rebuilt. No new video uses them.
