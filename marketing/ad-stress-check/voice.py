"""Records the stress-check ad's voice lines with ElevenLabs and writes vo.json (length + when each word is spoken).

Needs the ElevenLabs key in ELEVENLABS_API_KEY (or the environment's `Value` variable) and api.elevenlabs.io allowed.
Narrator: Ifeoma (young Nigerian woman). Upbeat for the bingo, slower and calmer for the body scan.

Usage: python3 voice.py            records every line
       python3 voice.py b3 s4      re-records only those lines
"""
import base64, json, os, ssl, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("Value")
NARRATOR = "C0KiHtVXjYRdjHRQE461"  # Ifeoma
MODEL = "eleven_multilingual_v2"
UPBEAT = {"stability": 0.38, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True, "speed": 1.0}
WARM = {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": 0.95}
CALM = {"stability": 0.65, "similarity_boost": 0.8, "style": 0.15, "use_speaker_boost": True, "speed": 0.85}

LINES = {
    # 1. hook
    "h1": (UPBEAT, "Quick stress check. Play along!"),
    # 2. bingo
    "b0": (UPBEAT, "Stress bingo. Tick yours."),
    "b1": (UPBEAT, "Woke up already tired."),
    "b2": (UPBEAT, "Snapped at someone over small thing."),
    "b3": (UPBEAT, "Scrolling at two a.m."),
    "b4": (UPBEAT, "Headache by noon."),
    "b5": (UPBEAT, "Traffic made you shout."),
    "b6": (UPBEAT, "Can't remember your last proper laugh."),
    "b7": (UPBEAT, "Three or more? Your stress is talking."),
    # 3. body scan
    "s1": (WARM, "Now, your body. Is your jaw clenched?"),
    "s2": (WARM, "Shoulders up by your ears?"),
    "s3": (WARM, "Holding your breath, right now?"),
    "s4": (CALM, "Okay. Drop your shoulders. Unclench. And breathe out... slowly."),
    # 4. the real check (GAD-2, published wording and scoring)
    "r0": (WARM, "Feel that? Now, two questions doctors use."),
    "r1": (WARM, "In the last two weeks, how often have you felt nervous, anxious, or on edge?"),
    "r2": (WARM, "And how often could you not stop or control worrying?"),
    "r4": (UPBEAT, "Add them up. Three or more? Your mind is asking for a service."),
    # 5. Poveon
    "p1": (UPBEAT, "Poveon's stress check starts with these same questions. Then it gives you a plan."),
    # 6. end
    "e1": (UPBEAT, "You service everything. Service yourself too."),
}

ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

def tts(settings, text, prev, nxt):
    body = {"text": text, "model_id": MODEL, "voice_settings": settings}
    if prev: body["previous_text"] = prev
    if nxt: body["next_text"] = nxt
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{NARRATOR}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    r = json.loads(urllib.request.urlopen(req, context=ctx, timeout=120).read())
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

def silences(f, d):
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-af", f"silencedetect=n=-45dB:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return out.splitlines()

def lead_silence(mp3):
    lines = silences(mp3, 0.02)
    st = [float(l.split("silence_start: ")[1]) for l in lines if "silence_start" in l]
    en = [float(l.split("silence_end: ")[1].split()[0]) for l in lines if "silence_end" in l]
    return en[0] if st and st[0] <= 0.01 and en else 0.0

def trimmed_length(wav):
    """Length up to where the speech ends (ignores trailing silence)."""
    dur = float(subprocess.run(["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", wav],
                               capture_output=True, text=True).stdout)
    starts = [float(l.split("silence_start: ")[1]) for l in silences(wav, 0.15) if "silence_start" in l]
    return starts[-1] if starts and starts[-1] > dur - 0.6 else dur

os.makedirs(os.path.join(HERE, "vo"), exist_ok=True)
keys = list(LINES)
only = sys.argv[1:] or keys
vo_json = os.path.join(HERE, "vo.json")
out = json.load(open(vo_json)) if os.path.exists(vo_json) else {}
for i, key in enumerate(keys):
    if key not in only: continue
    settings, text = LINES[key]
    prev = LINES[keys[i - 1]][1] if i else None
    nxt = LINES[keys[i + 1]][1] if i + 1 < len(keys) else None
    mp3 = os.path.join(HERE, "vo", f"{key}.mp3")
    audio, al = tts(settings, text, prev, nxt)
    open(mp3, "wb").write(audio)
    lead = lead_silence(mp3)
    wav = os.path.join(HERE, "vo", f"{key}.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "quiet", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB",
                    "-ar", "44100", "-ac", "1", wav], check=True)
    out[key] = {"text": text, "len": round(trimmed_length(wav), 3),
                "words": [[w, round(max(0, t - lead), 3)] for w, t in word_times(al)]}
    print(key, out[key]["len"], text)
json.dump({k: out[k] for k in keys if k in out}, open(vo_json, "w"), indent=1)
