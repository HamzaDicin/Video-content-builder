# Video content builder

Short vertical videos on motivational speaking and wealth building, made by two subagents.

- "Make a video" means: run `topic-scout`, then run `video-builder` with the slug it returns, then send the user `out/<slug>.mp4`. Run them in that order; the second reads the first one's brief.
- Show the user the proposed titles and wait for approval before running `video-builder`. Videos run 20 to 35 seconds, 40 at most.
- For several videos, finish each `topic-scout` run before starting the next, so that `topics/ledger.json` prevents repeats.
- ElevenLabs takes cost credits. Never regenerate a voice-over unless the spoken words changed or the user asks.
- `out/` and `score.mp3` are not committed; both rebuild from what is.

Checks: `npm test`, `npm run typecheck`.
