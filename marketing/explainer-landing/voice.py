"""Records the landing page explainer's voice lines with ElevenLabs and writes vo.json (length + when each word is spoken).

Needs the ElevenLabs key in ELEVENLABS_API_KEY (or the environment's `Value` variable) and api.elevenlabs.io allowed.
Two voices: Ifeoma (young Nigerian woman) is the patient and narrator; Pove speaks in his own app voice.

Usage: python3 voice.py            records every line
       python3 voice.py c2 e1      re-records only those lines
"""
import base64, json, os, ssl, subprocess, sys, urllib.request
import numpy as np, soundfile as sf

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

# Pove: exactly the voice and settings the app uses on calls (src/app/api/dr-pove/speak/route.ts).
APP = {"stability": 0.35, "similarity_boost": 0.8, "style": 0.6, "use_speaker_boost": True, "speed": 1.0}
BENNY = "ddDFRErfhdc2asyySOG5"  # relaxed Nigerian male, the patient
MAN = {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True, "speed": 1.0}
CALM = {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True, "speed": 0.98}

# key: (voice, settings, text). Ifeoma narrates and is Ada on the call; Pove speaks in his app voice.
LINES = {
    # 1. the night
    "n1": (NARRATOR, CALM, "It's late at night. Your little one is burning up... and the clinic is closed."),
    "n2": (NARRATOR, CALM, "Google gives you a hundred scary answers."),
    "n3": (NARRATOR, UPBEAT, "What you really need is someone to ask you the right questions. Right now."),
    # 2. meet Pove
    "d1": (POVE, APP, "Hello, I'm Pove."),
    "n4": (NARRATOR, UPBEAT, "Meet Pove, an AI health assistant on Pov-eon. Talk to him in minutes, by voice or by text, for yourself, or for someone you love."),
    # 3. pay, no account, minutes saved
    "n5": (NARRATOR, UPBEAT, "No sign-up needed. Choose your minutes, pay securely with Paystack, and start talking. Any minutes you don't use are saved for your next call."),
    # 4. the call
    "d2": (POVE, APP, "You're not logged in, so we're meeting for the first time. What's your first name, and what's bothering you today?"),
    "p1": (BENNY, MAN, "I'm Benny. My daughter has had a fever since last night."),
    "d3": (POVE, APP, "I'm sorry, Benny. How old is she? And is she drinking and passing urine normally?"),
    "p2": (BENNY, MAN, "She's four. She's drinking, just less than usual."),
    "d4": (POVE, APP, "Thank you, Benny. Let's go through this together."),
    # 5. notes and details
    "n6": (NARRATOR, UPBEAT, "As you talk, Pove takes notes and saves your details, so you're never asked twice."),
    # 6. after the call
    "n7": (NARRATOR, UPBEAT, "When the call ends, you get a clear summary, a checklist for the next few days, and an honest answer on whether to see a doctor, and how soon."),
    # 6b. a real doctor reviews every call
    "n15": (NARRATOR, UPBEAT, "And behind every call is a real doctor. A licensed doctor on the Pov-eon team reviews each case, adds a note or a prescription if you need one, and can reach out to you when your case needs it."),
    # 7. the Poveon team
    "n12": (NARRATOR, UPBEAT, "Need to see a doctor quickly? The Pov-eon team can help. Pove can also suggest tests, and we'll collect your sample at home, or connect you with a licensed physician for a prescription, or anything you want explained."),
    # 8. keep your care
    "n8": (NARRATOR, UPBEAT, "Add your email to keep it all, and Pove will remember you next time."),
    # 9. the health check and the science
    "n9": (NARRATOR, UPBEAT, "Then take the free ten-minute health check. It's built on proven tools, like the World Health Organization's wellbeing index and heart risk charts, and the questionnaires doctors use for mood, anxiety and diabetes risk."),
    # 10. tools and checklist
    "n13": (NARRATOR, UPBEAT, "Your results become a daily checklist, and more than fifteen tools: for stress and mood, sleep, blood pressure and heart health, food and lab results, quitting smoking, and caring for your family."),
    "n14": (NARRATOR, UPBEAT, "Every tool and checklist card is built from medical guidelines and research, from the World Health Organization, NICE and more, and names its sources."),
    # 11. family
    "n10": (NARRATOR, CALM, "For you, your children, and your parents."),
    # 12. end
    "n11": (NARRATOR, UPBEAT, "Feeling unwell? Talk to Pove."),
    "d5": (POVE, APP, "I'm here whenever you need me."),
}

ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

# Pove's name is left as written, so it sounds the same as in the app's own voice.
SAY = lambda t: t

def tts(voice, settings, text, prev, nxt):
    text, prev, nxt = SAY(text), prev and SAY(prev), nxt and SAY(nxt)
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

def clean_end(wav, last_word):
    """Cut the clip right after the last word: no breath, click or noise after the sentence, and a short fade."""
    x, sr = sf.read(wav)
    w = int(0.02 * sr)
    db = lambda i: 20 * np.log10(np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-9)
    i, end, quiet = int(last_word * sr), int(last_word * sr), 0
    while i + w < len(x):
        if db(i) > -42: end, quiet = i + w, 0
        else:
            quiet += w
            if quiet > 0.14 * sr: break
        i += w
    end = min(len(x), end + int(0.06 * sr))
    y = x[:end].copy()
    f = int(0.06 * sr)
    y[-f:] *= np.linspace(1, 0, f) ** 2
    y[: int(0.005 * sr)] *= np.linspace(0, 1, int(0.005 * sr))
    sf.write(wav, y, sr)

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
    words = [[w, round(max(0, t - lead), 3)] for w, t in word_times(al)]
    clean_end(wav, words[-1][1])
    out[key] = {"text": text, "len": round(sf.info(wav).duration, 3),
                "words": words}
    print(key, out[key]["len"], text)
json.dump({k: out[k] for k in keys if k in out}, open(vo_json, "w"), indent=1)
