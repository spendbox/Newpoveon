"""Records the Go-Slow Calm tracks (src/app/tools/go-slow) with ElevenLabs, then joins the lines with
silences and soft background pad into public/audio/tools/<track>.mp3, plus <track>.json with when
each line starts (for the on-screen captions).

Needs the ElevenLabs key in ELEVENLABS_API_KEY (or `Value`), api.elevenlabs.io allowed, and ffmpeg.
Usage: python3 make.py            all tracks
       python3 make.py traffic    one track
"""
import json, os, ssl, subprocess, sys, tempfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "public", "audio", "tools")
KEY = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("Value")
VOICE = "C0KiHtVXjYRdjHRQE461"  # Ifeoma
CALM = {"stability": 0.7, "similarity_boost": 0.8, "style": 0.12, "use_speaker_boost": True, "speed": 0.85}

# Each line: (text, seconds of quiet after it)
TRACKS = {
    "traffic": [
        ("Hello. You're in traffic, and that's okay. Keep your eyes open and on the road. This will take two minutes.", 2),
        ("Let your hands rest lightly on the wheel. Not tight. Just resting.", 3),
        ("Now, breathe in through your nose... two, three, four.", 1),
        ("And out, slowly, through your mouth... two, three, four, five, six.", 2),
        ("Again. In through your nose... two, three, four.", 1),
        ("And out... long and slow... two, three, four, five, six.", 2),
        ("One more time. In...", 3),
        ("and out... let it all go.", 4),
        ("Now drop your shoulders. Feel them come down, away from your ears.", 3),
        ("Unclench your jaw. Let your teeth part a little.", 3),
        ("The traffic will move when it moves. Shouting won't make it faster. Your heart is worth more than five minutes.", 3),
        ("Keep breathing slowly, in for four, out for six, in your own time.", 8),
        ("Well done. You're calmer now than when you started. Drive safely.", 1),
    ],
    "arrive": [
        ("You're almost there. Let's make sure you arrive calm, not carrying the road with you.", 2),
        ("Take one deep breath in through your nose. Then a little extra sip of air on top.", 2),
        ("Now let it all out, slowly, through your mouth.", 4),
        ("That's called a sigh. It's the fastest way to tell your body it's safe.", 2),
        ("Let's do two more. Breathe in... and a little more...", 2),
        ("and out, long and slow.", 4),
        ("Last one. In... and top it up...", 2),
        ("and all the way out.", 4),
        ("Now think of one thing you're looking forward to today. Small is fine. A meal. A person. Your bed.", 5),
        ("Hold that in your mind.", 3),
        ("When you get there, before you step out, take one more slow breath. Then go and have a good day.", 1),
    ],
    "unclench": [
        ("Stress hides in your muscles. Let's find it and let it go. Eyes stay on the road.", 2),
        ("Start with your hands. Grip the wheel firmly for a moment... hold it...", 4),
        ("and soften. Let your fingers relax.", 3),
        ("Now your shoulders. Lift them up towards your ears... hold...", 4),
        ("and drop them. Feel the weight fall away.", 3),
        ("Your jaw. Press your teeth together gently... hold...", 4),
        ("and let go. Let your mouth rest slightly open.", 3),
        ("Your forehead. Raise your eyebrows... hold...", 3),
        ("and let your face go soft.", 3),
        ("Last, your belly. Pull it in tight... hold...", 4),
        ("and let it go. Breathe into your belly, slow and easy.", 5),
        ("Notice the difference. Your body knows how to relax. Come back to this any time the road gets heavy.", 1),
    ],
}

ctx = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or os.environ.get("REQUESTS_CA_BUNDLE"))

def tts(text, prev, nxt):
    body = {"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": CALM}
    if prev: body["previous_text"] = prev
    if nxt: body["next_text"] = nxt
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
        data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    return urllib.request.urlopen(req, context=ctx, timeout=120).read()

def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).decode())

def make(name):
    lines = TRACKS[name]
    tmp = tempfile.mkdtemp()
    parts, caps, t = [], [], 1.5
    for i, (text, gap) in enumerate(lines):
        p = os.path.join(tmp, f"{i}.mp3")
        open(p, "wb").write(tts(text, lines[i - 1][0] if i else None, lines[i + 1][0] if i + 1 < len(lines) else None))
        d = dur(p)
        caps.append({"t": round(t, 2), "text": text})
        parts.append((p, t))
        t += d + gap
    total = t + 2.5
    # Voice lines placed at their times, over a quiet low pad that fades in and out.
    inputs, filt = [], []
    for k, (p, at) in enumerate(parts):
        inputs += ["-i", p]
        filt.append(f"[{k}]adelay={int(at*1000)}|{int(at*1000)},apad=whole_dur={total}[v{k}]")
    n = len(parts)
    pad = (f"sine=f=110:d={total},volume=0.05[a];sine=f=164.8:d={total},volume=0.035[b];sine=f=220:d={total},volume=0.02[c];"
           f"[a][b][c]amix=3:normalize=0,lowpass=f=600,tremolo=f=0.1:d=0.5,afade=t=in:d=3,afade=t=out:st={total-4}:d=4[pad]")
    filt.append(pad)
    filt.append("".join(f"[v{k}]" for k in range(n)) + f"amix={n}:normalize=0[vo]")
    filt.append("[vo][pad]amix=2:normalize=0,loudnorm=I=-18:TP=-1.5[out]")
    dst = os.path.join(OUT, f"{name}.mp3")
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[out]", "-ac", "1", "-b:a", "64k", dst])
    json.dump({"duration": round(total, 1), "captions": caps}, open(os.path.join(OUT, f"{name}.json"), "w"), indent=1)
    print(name, round(total, 1), "s")

if __name__ == "__main__":
    for name in (sys.argv[1:] or TRACKS):
        make(name)
