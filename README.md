# Video content builder

Two Claude Code subagents that research and produce vertical videos (TikTok, Reels, Shorts) on motivational speaking and wealth building.

| Subagent | Does | Produces |
|---|---|---|
| `topic-scout` | Researches what is moving now, scores the finalists, checks the facts, picks one topic | `videos/<slug>/brief.md` |
| `video-builder` | Writes the script, sets the length, picks a substyle, generates the ElevenLabs voice, animates and renders | `out/<slug>.mp4` |

## Use

Run `npm ci`, open Claude Code in this repository and say:

> Make a new video

Or drive one step: "Use topic-scout to find a topic about getting out of debt", "Use video-builder on `<slug>`".

## Setup

- Node 22+ and ffmpeg.
- ElevenLabs, either way: the ElevenLabs connector in Claude, or an `ELEVENLABS_API_KEY` environment variable.
- `brand.json` holds the channel's handle, sign-off line and narrator voice.

`npm run studio` previews every video in the browser. The shared look is described in [docs/house-style.md](docs/house-style.md).

Remotion, the rendering library, is free for individuals and small companies; larger ones need a [licence](https://www.remotion.dev/license).
