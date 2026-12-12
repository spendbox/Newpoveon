"""Records the tool explainer videos and the spoken guides (breathing, 5-4-3-2-1, Unclench) with
ElevenLabs.

  Explainers: src/lib/video/tool-scripts.json -> public/voice/tools/<slug>/<n>.mp3
              + src/lib/video/tool-voice.json (length and fingerprint of each line)
  Guides:     src/lib/tools/guide-cues.json   -> public/audio/tools/cues/<key>.mp3
  (The quiet music under the guides is made live on the phone: see src/lib/tools/sound.ts.)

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

# The brand name is said "Pov-eon" (short, no gap). Left alone, the voice drops the "e".
voiced = lambda s: s.replace("Poveon", "Pov-eon")
fp = lambda s: hashlib.sha1(voiced(s).encode()).hexdigest()[:10]

def tts(text, settings, prev=None, nxt=None):
    body = {"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": settings}
    if prev: body["previous_text"] = prev
    if nxt: body["next_text"] = nxt
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    return urllib.request.urlopen(req, context=ctx, timeout=120).read()

def tidy(raw, out):
    """Trim long silence at both ends (keeping a little), set an even loudness without squashing the
    voice (two-pass, linear), then fade the very start and end so clips never click when they join."""
    tmp = out + ".raw.mp3"
    open(tmp, "wb").write(raw)
    trim = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse,"
            "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.12,areverse")
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", tmp, "-af", f"{trim},loudnorm=I=-17:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
    norm = (f"loudnorm=I=-17:TP=-1.5:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
            f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
    fades = "afade=t=in:d=0.03,areverse,afade=t=in:d=0.15,areverse,apad=pad_dur=0.08"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", f"{trim},{norm},aresample=44100,{fades}",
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
            tidy(tts(voiced(ln["say"]), WARM, prev and voiced(prev), nxt and voiced(nxt)), path)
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
        tidy(tts(voiced(text), CALM), path)
        man[key] = fp(text)
        print("recorded cue", key)
    json.dump(man, open(man_path, "w"), indent=1)

if __name__ == "__main__":
    if not KEY: sys.exit("Set ELEVENLABS_API_KEY")
    cues(); explainers()
