"""Speaks a script with Kokoro, offline and free, and reports when every word is said.

Called by voice.mjs, not by hand.
  kokoro.py setup                 download the voice model (190 MB, once)
  kokoro.py speak <out.wav>       stdin: {"scenes": [text], "voice": "am_michael", "speed": 1}
                                  stdout: [{"text", "start", "end"}]
"""
import difflib
import hashlib
import json
import os
import re
import sys
import urllib.request
import wave

HOST = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/"
FILES = {
    "kokoro-v1.0.fp16.onnx": "f3a290d384fbb27966d462905c71a46cef9e5fd00516b40df32a0b4afe77ac96",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
CACHE = os.environ.get("KOKORO_DIR") or os.path.join(os.path.expanduser("~"), ".cache", "kokoro")
# Silence, in seconds, after a clause, a sentence, a [pause] tag and a scene.
CLAUSE, SENTENCE, PAUSE, SCENE = 0.12, 0.35, 0.6, 0.5


def setup():
    os.makedirs(CACHE, exist_ok=True)
    for name, want in FILES.items():
        path = os.path.join(CACHE, name)
        if os.path.exists(path):
            continue
        print(f"downloading {name}", file=sys.stderr)
        part = path + ".part"
        urllib.request.urlretrieve(HOST + name, part)
        with open(part, "rb") as f:
            got = hashlib.sha256(f.read()).hexdigest()
        if got != want:
            os.remove(part)
            sys.exit(f"{name} is not the expected file (sha256 {got})")
        os.replace(part, path)


def clean(text):
    text = re.sub(r"\[[^\]]*\]", " ", text)
    text = re.sub(r"\b(Mr|Mrs|Ms|Dr|St|vs)\.", r"\1", text)  # no pause after a title
    # A dash becomes a comma's pause; a hyphen inside a word stays.
    text = re.sub(r"\s*[—–]\s*|\s+-\s+", ", ", text)
    return " ".join(text.split())


def phonemize(k, text):
    # "a.m." comes back as "eɪ.ɛm."; its inner stop would be read as a sentence end.
    return re.sub(r"(?<=\S)\.(?=\S)", "", " ".join(k.tokenizer.phonemize(text, "en-us").split()))


def word_spans(words, solo, groups):
    """Which phoneme characters belong to each word, as [(first, last)].

    eSpeak runs some small words together ("of the" is one group), so each group is
    matched to one, two or three words by how they sound alone, and split between them.
    """
    units = [(w, g) for w, s in enumerate(solo) for g in s.split()]
    n, m = len(units), len(groups)
    INF = float("inf")
    best = [[(INF, 0)] * (m + 1) for _ in range(n + 1)]
    best[0][0] = (0, 0)
    for j in range(1, m + 1):
        for i in range(j, n + 1):
            for run in range(1, min(3, i) + 1):
                before = best[i - run][j - 1][0]
                if before == INF:
                    continue
                said = "".join(u[1] for u in units[i - run : i])
                diff = 1 - difflib.SequenceMatcher(None, said, groups[j - 1], autojunk=False).ratio()
                if before + diff < best[i][j][0]:
                    best[i][j] = (before + diff, run)
    if best[n][m][0] == INF:
        raise ValueError(f"cannot match the sounds to the words: {' '.join(words)}")
    starts, at = [], 0
    for g in groups:
        starts.append(at)
        at += len(g) + 1
    spans = [None] * len(words)
    i = n
    for j in range(m, 0, -1):
        run = units[i - best[i][j][1] : i]
        i -= len(run)
        size, total, done = len(groups[j - 1]), sum(len(u[1]) for u in run), 0
        for w, u in run:
            a = starts[j - 1] + round(size * done / total)
            done += len(u)
            b = max(a, starts[j - 1] + round(size * done / total) - 1)
            old = spans[w]
            spans[w] = (min(a, old[0]), max(b, old[1])) if old else (a, b)
    return spans


def speak(out):
    try:
        import numpy as np
        import onnxruntime
        onnxruntime.set_default_logger_severity(3)
        from kokoro_onnx import Kokoro
    except ImportError as e:
        sys.exit(f"Kokoro is not installed ({e}). Run: node scripts/voice.mjs setup")
    missing = [f for f in FILES if not os.path.exists(os.path.join(CACHE, f))]
    if missing:
        sys.exit("The Kokoro voice model is missing. Run: node scripts/voice.mjs setup")
    job = json.load(sys.stdin)
    k = Kokoro(*(os.path.join(CACHE, f) for f in FILES))
    rate, now, sound, words_out = 24000, 0.0, [], []

    def silence(seconds):
        nonlocal now
        block = np.zeros(int(seconds * rate), dtype=np.float32)
        sound.append(block)
        now += len(block) / rate

    for s, scene in enumerate(job["scenes"]):
        if s:
            silence(SCENE)
        # [pause] adds its own silence; every other tag is for ElevenLabs and is dropped.
        for p, part in enumerate(scene.split("[pause]")):
            if p:
                silence(PAUSE)
            text = clean(part)
            words = text.split()
            if not words:
                continue
            ph = phonemize(k, text)
            audio, rate, timed = k.create_timed(
                ph, job["voice"], speed=job.get("speed", 1), is_phonemes=True,
                sentence_pause=SENTENCE, clause_pause=CLAUSE,
            )
            if "".join(t.phoneme for t in timed) != ph:
                sys.exit(f"Kokoro did not time every sound in: {text}")
            solo = [phonemize(k, w) for w in words]
            marks = ".,!?;:…\"“”'’"
            for word, (a, b) in zip(words, word_spans(words, solo, ph.split(" "))):
                while b > a and ph[b] in marks:  # the gap after a word belongs to its mark
                    b -= 1
                while a < b and ph[a] in marks:
                    a += 1
                words_out.append({"text": word, "start": round(now + timed[a].start, 3), "end": round(now + timed[b].end, 3)})
            sound.append(audio)
            now += len(audio) / rate
    pcm = (np.clip(np.concatenate(sound), -1, 1) * 32767).astype("<i2")
    with wave.open(out, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes(pcm.tobytes())
    sys.stdout.reconfigure(encoding="utf-8")
    json.dump(words_out, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    if sys.argv[1:2] == ["setup"]:
        setup()
    elif sys.argv[1:2] == ["speak"] and len(sys.argv) == 3:
        speak(sys.argv[2])
    else:
        sys.exit(__doc__)
