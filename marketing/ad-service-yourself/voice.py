"""Records the ad's voice lines with ElevenLabs and writes their lengths to vo.json.

Needs the ElevenLabs key in ELEVENLABS_API_KEY (or the environment's `Value` variable)
and api.elevenlabs.io allowed on the network.
Narrator: Ifeoma (young Nigerian woman, upbeat). "Me??? I'm fine ooooo": a relaxed Nigerian male voice on
ElevenLabs' expressive v3 model (take picked by ear from 12 options; that model varies each time).

Usage: python3 voice.py            records every line
       python3 voice.py v1 v7      re-records only those lines (keeps the picked "me" take)
"""
import base64, json, os, ssl, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("Value")
NARRATOR = "C0KiHtVXjYRdjHRQE461"  # Ifeoma
GUY = "ddDFRErfhdc2asyySOG5"       # relaxed Nigerian male
GAIN = {"me": "2dB"}               # match the narrator's loudness
MODEL = "eleven_multilingual_v2"
UPBEAT = {"stability": 0.38, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True, "speed": 1.1}
RELAXED = {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True}

LINES = {
    "v1": (NARRATOR, "Phone on one percent? And you're charging it now!"),
    "v2": (NARRATOR, "Fuel light on? Straight to the filling station."),
    "v3": (NARRATOR, "Gen making noise? Mechanic, immediately."),
    "v4": (NARRATOR, "Data finished? Bundle, bought."),
    "v5": (NARRATOR, "And you? When last did you get serviced?"),
    "me": (GUY, "[relaxed, casual] Me??? [chuckles] I'm fine ooooooo."),
    "v6": (NARRATOR, "Poveon. A full service for you, right on your phone."),
    "v7": (NARRATOR, "Heart, sugar, pressure, sleep, stress. Checked in minutes, with a plan that fits your life."),
    "v8": (NARRATOR, "You service everything. Service yourself too."),
}

ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

def tts(voice, text, prev, nxt):
    if voice == GUY:  # expressive model: no timestamps, no context
        body = {"text": text, "model_id": "eleven_v3", "voice_settings": {"stability": 0.0, "similarity_boost": 0.8}}
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128"
    else:
        body = {"text": text, "model_id": MODEL, "voice_settings": UPBEAT}
        if prev: body["previous_text"] = prev
        if nxt: body["next_text"] = nxt
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    raw = urllib.request.urlopen(req, context=ctx, timeout=120).read()
    if voice == GUY:
        return raw, {"characters": [], "character_start_times_seconds": []}
    r = json.loads(raw)
    return base64.b64decode(r["audio_base64"]), r["alignment"]

def word_times(al):
    """Start time (seconds, in the untrimmed audio) of each word."""
    words, cur, t0 = [], "", None
    for ch, st in zip(al["characters"], al["character_start_times_seconds"]):
        if ch.isalnum() or ch in "'’":
            if not cur: t0 = st
            cur += ch
        elif cur:
            words.append([cur, round(t0, 3)]); cur = ""
    if cur: words.append([cur, round(t0, 3)])
    return words

def lead_silence(mp3):
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", mp3, "-af", "silencedetect=n=-45dB:d=0.02", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    for l in out.splitlines():
        if "silence_end" in l:
            s0 = [x for x in out.splitlines() if "silence_start" in x][0]
            if float(s0.split("silence_start: ")[1]) <= 0.01:
                return float(l.split("silence_end: ")[1].split()[0])
            return 0.0
    return 0.0

def trimmed_length(wav):
    """Length up to where the speech ends (ignores trailing silence)."""
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", wav, "-af", "silencedetect=n=-45dB:d=0.15", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    dur = float(subprocess.run(["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", wav],
                               capture_output=True, text=True).stdout)
    starts = [float(l.split("silence_start: ")[1]) for l in out.splitlines() if "silence_start" in l]
    return starts[-1] if starts and starts[-1] > dur - 0.6 else dur

os.makedirs(os.path.join(HERE, "vo"), exist_ok=True)
keys = list(LINES)
only = sys.argv[1:] or keys
vo_json = os.path.join(HERE, "vo.json")
out = json.load(open(vo_json)) if os.path.exists(vo_json) else {}
for i, key in enumerate(keys):
    if key not in only: continue
    voice, text = LINES[key]
    prev = LINES[keys[i - 1]][1] if i and LINES[keys[i - 1]][0] == voice else None
    nxt = LINES[keys[i + 1]][1] if i + 1 < len(keys) and LINES[keys[i + 1]][0] == voice else None
    mp3 = os.path.join(HERE, "vo", f"{key}.mp3")
    audio, al = tts(voice, text, prev, nxt)
    open(mp3, "wb").write(audio)
    lead = lead_silence(mp3)
    wav = os.path.join(HERE, "vo", f"{key}.wav")
    # trim leading silence so a line starts exactly when it's placed
    subprocess.run(["ffmpeg", "-y", "-v", "quiet", "-i", mp3, "-af",
                    "silenceremove=start_periods=1:start_threshold=-45dB,volume=" + GAIN.get(key, "0dB"),
                    "-ar", "44100", "-ac", "1", wav], check=True)
    out[key] = {"text": text, "len": round(trimmed_length(wav), 3),
                "words": [[w, round(max(0, t - lead), 3)] for w, t in word_times(al)]}
    print(key, out[key]["len"], text)
json.dump({k: out[k] for k in keys if k in out}, open(vo_json, "w"), indent=1)
