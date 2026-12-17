"""Records the WhatsApp ad's voice lines with ElevenLabs and writes vo.json (length + when each word is spoken).

Needs the ElevenLabs key in ELEVENLABS_API_KEY (or the environment's `Value` variable) and api.elevenlabs.io allowed.
Two voices: Ifeoma (young Nigerian woman) is the patient and narrator; Pove speaks in his own app voice.

Usage: python3 voice.py            records every line
       python3 voice.py n2 p1      re-records only those lines
"""
import base64, json, os, ssl, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("Value")
NARRATOR = "C0KiHtVXjYRdjHRQE461"  # Ifeoma
POVE = os.environ.get("POVE_VOICE", "bIHbv24MWmeRgasZH58o")  # Pove: Will, the same voice as in the app
MODEL = "eleven_multilingual_v2"
FUN = {"stability": 0.32, "similarity_boost": 0.8, "style": 0.55, "use_speaker_boost": True, "speed": 1.0}
UPBEAT = {"stability": 0.4, "similarity_boost": 0.8, "style": 0.45, "use_speaker_boost": True, "speed": 1.0}
# Pove: calm, warm and natural (more style made him sound odd next to the narrator).
DOC = {"stability": 0.55, "similarity_boost": 0.85, "style": 0.2, "use_speaker_boost": True, "speed": 0.97}
DOC_SLOW = {**DOC, "stability": 0.6, "speed": 0.88}  # the sign-off: unhurried
# The voice Pove has in the app.
APP = {"stability": 0.35, "similarity_boost": 0.8, "style": 0.6, "use_speaker_boost": True, "speed": 1.0}
# The narrator reading Aunty's broadcast: dramatic and over the top.
AUNTY = {"stability": 0.25, "similarity_boost": 0.8, "style": 0.75, "use_speaker_boost": True, "speed": 1.05}

# key: (voice, settings, text)
LINES = {
    # 1. the family group
    "n1": (NARRATOR, FUN, "Every family group has that one message..."),
    "a1": (NARRATOR, AUNTY, "Boil bitter leaf, garlic and lime. It will cure malaria, typhoid and BP in two days! Send to ten people!"),
    # 2. wait o
    "n2": (NARRATOR, FUN, "Wait! Before you drink anything someone forwarded... talk to Pove first."),
    # 3. Pove arrives
    "p1": (POVE, APP, "Hi, I'm Pove. Tell me what's going on."),
    # 4. what Pove does
    "n3": (NARRATOR, UPBEAT, "Pove asks the right questions, tells you what to do next, and a real doctor reviews every call."),
    # 5. end
    "n4": (NARRATOR, UPBEAT, "Feeling unwell? Talk to Pove."),
    "p2": (POVE, APP, "And forward this one instead."),
}

ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

def tts(voice, settings, text, prev, nxt):
    body = {"text": text, "model_id": MODEL, "voice_settings": settings}
    if prev: body["previous_text"] = prev
    if nxt: body["next_text"] = nxt
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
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
    voice, settings, text = LINES[key]
    # Context only from the same speaker, so each voice keeps its own flow.
    prev = next((LINES[k][2] for k in reversed(keys[:i]) if LINES[k][0] == voice), None)
    nxt = next((LINES[k][2] for k in keys[i + 1:] if LINES[k][0] == voice), None)
    mp3 = os.path.join(HERE, "vo", f"{key}.mp3")
    audio, al = tts(voice, settings, text, prev, nxt)
    open(mp3, "wb").write(audio)
    lead = lead_silence(mp3)
    wav = os.path.join(HERE, "vo", f"{key}.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "quiet", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB",
                    "-ar", "44100", "-ac", "1", wav], check=True)
    out[key] = {"text": text, "len": round(trimmed_length(wav), 3),
                "words": [[w, round(max(0, t - lead), 3)] for w, t in word_times(al)]}
    print(key, out[key]["len"], text)
json.dump({k: out[k] for k in keys if k in out}, open(vo_json, "w"), indent=1)
