"""
Records the video voice lines with the Kokoro voice (the same voice as the explainer video).

    python3 scripts/voice/record.py path/to/kokoro.onnx path/to/voices.bin

Reads scripts/voice/lines.json (made by export.ts). Only records lines that are new or whose
words changed, writes small MP3s to public/voice/, and updates src/lib/video/voice-manifest.json
with each line's length and fingerprint. Needs: pip install kokoro-onnx soundfile; ffmpeg.
"""
import json, os, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VOICE, SPEED = "af_heart", 1.0
MAN = os.path.join(ROOT, "src/lib/video/voice-manifest.json")

lines = json.load(open(os.path.join(ROOT, "scripts/voice/lines.json")))
man = json.load(open(MAN)) if os.path.exists(MAN) else {"summary": {}, "cards": {}}
only = set(sys.argv[3:])  # optional: only these keys
k = Kokoro(sys.argv[1], sys.argv[2])
done = 0
for ln in lines:
    g, key = ln["group"], ln["key"]
    out = os.path.join(ROOT, "public/voice", g, f"{key}.mp3")
    have = man.setdefault(g, {}).get(key)
    if (only and key not in only) or (not only and have and have["fp"] == ln["fp"] and os.path.exists(out)):
        continue
    a, sr = k.create(ln["speech"], voice=VOICE, speed=SPEED, lang="en-us")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as t:
        sf.write(t.name, a, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", t.name, "-af",
                        "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-18:TP=-2",
                        "-ar", "24000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "32k", out], check=True)
    d = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out]))
    man[g][key] = {"d": round(d, 2), "fp": ln["fp"]}
    done += 1
    if done % 20 == 0:
        print(done, "recorded", flush=True)
        json.dump(man, open(MAN, "w"), indent=0, sort_keys=True)
keep = {g: {l["key"] for l in lines if l["group"] == g} for g in ("summary", "cards")}
for g in man:
    man[g] = {k2: v for k2, v in man[g].items() if k2 in keep.get(g, set())}
json.dump(man, open(MAN, "w"), indent=0, sort_keys=True)
print("done", done, "recorded")
