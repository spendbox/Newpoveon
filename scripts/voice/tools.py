"""Records the tool explainer videos and the spoken guides (breathing, 5-4-3-2-1, Unclench) with
ElevenLabs, and makes the quiet music bed the guides play over.

  Explainers: src/lib/video/tool-scripts.json -> public/voice/tools/<slug>/<n>.mp3
              + src/lib/video/tool-voice.json (length and fingerprint of each line)
  Guides:     src/lib/tools/guide-cues.json   -> public/audio/tools/cues/<key>.mp3
  Music bed:  public/audio/tools/calm-bed.mp3 (a 64-second loop, made with ffmpeg)

Only lines whose words changed are recorded again. Needs the ElevenLabs key in ELEVENLABS_API_KEY
(or `Value`), api.elevenlabs.io allowed, and ffmpeg.   Usage: python3 scripts/voice/tools.py
"""
import hashlib, json, os, ssl, subprocess, sys, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
KEY = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("Value")
VOICE = "C0KiHtVXjYRdjHRQE461"  # Ifeoma, the same voice as Go-Slow Calm
WARM = {"stability": 0.55, "similarity_boost": 0.8, "style": 0.2, "use_speaker_boost": True, "speed": 0.95}
CALM = {"stability": 0.75, "similarity_boost": 0.8, "style": 0.1, "use_speaker_boost": True, "speed": 0.82}
ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

fp = lambda s: hashlib.sha1(s.encode()).hexdigest()[:10]

def tts(text, settings, prev=None, nxt=None):
    body = {"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": settings}
    if prev: body["previous_text"] = prev
    if nxt: body["next_text"] = nxt
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    return urllib.request.urlopen(req, context=ctx, timeout=120).read()

def tidy(raw, out):
    """Trim silence at both ends and even out the loudness."""
    tmp = out + ".raw.mp3"
    open(tmp, "wb").write(raw)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af",
        "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-17:TP=-1.5",
        "-ar", "44100", "-b:a", "96k", out], check=True)
    os.remove(tmp)

def dur(path):
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).decode()), 3)

def explainers():
    scripts = json.load(open(f"{ROOT}/src/lib/video/tool-scripts.json"))
    man_path = f"{ROOT}/src/lib/video/tool-voice.json"
    man = json.load(open(man_path)) if os.path.exists(man_path) else {}
    for slug, lines in scripts.items():
        os.makedirs(f"{ROOT}/public/voice/tools/{slug}", exist_ok=True)
        got = man.get(slug, [])
        out = []
        for i, ln in enumerate(lines):
            path = f"{ROOT}/public/voice/tools/{slug}/{i}.mp3"
            f = fp(ln["say"])
            if i < len(got) and got[i]["fp"] == f and os.path.exists(path):
                out.append(got[i]); continue
            prev = lines[i - 1]["say"] if i else None
            nxt = lines[i + 1]["say"] if i + 1 < len(lines) else None
            tidy(tts(ln["say"], WARM, prev, nxt), path)
            out.append({"d": dur(path), "fp": f})
            print("recorded", slug, i)
        man[slug] = out
        json.dump(man, open(man_path, "w"), indent=1)

def cues():
    cues = json.load(open(f"{ROOT}/src/lib/tools/guide-cues.json"))
    os.makedirs(f"{ROOT}/public/audio/tools/cues", exist_ok=True)
    man_path = f"{ROOT}/public/audio/tools/cues/manifest.json"
    man = json.load(open(man_path)) if os.path.exists(man_path) else {}
    for key, text in cues.items():
        path = f"{ROOT}/public/audio/tools/cues/{key}.mp3"
        if man.get(key) == fp(text) and os.path.exists(path): continue
        tidy(tts(text, CALM), path)
        man[key] = fp(text)
        print("recorded cue", key)
    json.dump(man, open(man_path, "w"), indent=1)

def bed():
    """A soft, warm chord that slowly breathes in and out. Whole-number frequencies and a 16-second
    swell make the 64-second file loop without a seam."""
    out = f"{ROOT}/public/audio/tools/calm-bed.mp3"
    notes = [(110, 0.05), (165, 0.035), (220, 0.025), (277, 0.012), (330, 0.01)]
    ins = "".join(f"sine=f={f}:d=64:sample_rate=44100,volume={v}[n{i}];" for i, (f, v) in enumerate(notes))
    mix = "".join(f"[n{i}]" for i in range(len(notes)))
    graph = f"{ins}{mix}amix={len(notes)}:normalize=0,lowpass=f=900,volume='6*(0.72+0.28*sin(2*PI*t/16))':eval=frame[out]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-filter_complex", graph, "-map", "[out]", "-ac", "2", "-b:a", "96k", out], check=True)

if __name__ == "__main__":
    if not KEY: sys.exit("Set ELEVENLABS_API_KEY")
    bed(); cues(); explainers()
