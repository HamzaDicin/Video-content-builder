# Video content builder

Claude Code subagents that research and produce vertical videos (TikTok, Reels, Shorts) in one format, **Same Street**: one "what if" changes the same street and the same neighbours.

| Who | Does | Produces |
|---|---|---|
| Orchestrator (`CLAUDE.md`) | Runs the other two, checks that the style stayed and the story changed | The finished video, title and caption |
| `topic-scout` | Finds one "what if" rule on any subject, with a real fact inside it, and checks the fact | `videos/<slug>/brief.md` |
| `video-builder` | Writes the script, generates the voice, animates the street and renders | `out/<slug>.mp4` |

## Use

Run `npm ci`, open Claude Code in this repository and say:

> Make a new video

Or drive one step: "Use topic-scout to find a what-if about friendship", "Use video-builder on `<slug>`".

## Setup

- Node 22+ and ffmpeg.
- The voice is [Kokoro](https://github.com/hexgrad/kokoro), free and offline. `node scripts/voice.mjs setup` installs it once (Python 3.10+, about 190 MB for the voice and more for its libraries). The network must allow PyPI and GitHub.
- ElevenLabs is optional and only used when you ask for it: through its connector in Claude, or an `ELEVENLABS_API_KEY` environment variable.
- `brand.json` holds the channel's handle, sign-off line and narrator voice. Put your handle there once the channel has one.

The format is described in [docs/house-style.md](docs/house-style.md), and drawn by `src/street/`. `node scripts/build.mjs <slug> sheet` makes contact sheets.

The first nine videos use older looks and Remotion; `npm run studio` previews those.

Kokoro's voice model is under the Apache 2.0 licence, which allows commercial use. The street's lettering is Dela Gothic One (SIL Open Font License, in `src/street/fonts`). Remotion, which only the first nine videos need, is free for individuals and small companies; larger ones need a [licence](https://www.remotion.dev/license).
