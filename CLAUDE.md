# Video content builder

Short vertical "what if" videos in one format, **Same Street**, made by you (the orchestrator) and two subagents.

Every video changes one rule of the world and shows what it does to the same five houses and the same neighbours. The user chose this on 2 January 2027 so viewers recognise the channel whatever the topic. Topics may come from anywhere: science, habits, money, honesty, history. The format may not change. `docs/house-style.md` defines it.

## Making a video

1. Run `topic-scout`. It returns a slug and a title that starts with "What If".
2. Show the user the proposed titles and wait for approval. Skip this only when they have asked for finished videos without choosing topics.
3. Run `video-builder` with the slug. It reads the brief from step 1.
4. Before you hand it over, check it against the gate below. Send it back to `video-builder` with the exact failure if it misses one.
5. Send the user `out/<slug>.mp4` with its title and caption. Never post it anywhere yourself.

For several videos, finish each `topic-scout` run before starting the next, so that `topics/ledger.json` prevents repeats.

## The gate

- **Same:** opens on the street under the teal "What if" sign, stays on the street for the whole video, uses only the cast in `src/street/people.mjs` unchanged, and ends on the sign.
- **Different:** the rule, the story, the real fact and the ending are all new compared with the last five entries in `topics/ledger.json`. YouTube can refuse to monetise videos that only swap words in a template, so two videos with the same turn or the same kind of ending fail, however good each one is.
- **True:** every fact spoken or shown is in the brief's fact sheet with a source that was opened.
- **Length:** 20 to 35 seconds, 40 at most.

If a request can't be told as one changed rule on this street, say so and suggest the nearest one that can. Use another style only when the user asks for one.

## Costs and files

- The narrator is Kokoro: free, on this computer, one fixed American voice (`brand.json`). Never use ElevenLabs, or any paid voice, unless the user asks for it in that request; then make one take per script.
- The two Same Street videos made on 2 January 2027 and everything older keep their ElevenLabs takes. Do not replace them unless asked.
- `out/` and `score.mp3` are not committed; both rebuild from what is.
- The first nine videos use older looks (`src/house/`, `Video.tsx`). Keep them buildable, but never use them as a model.

Checks: `npm test`, and `npm run typecheck` if you touched `src/house/`.
