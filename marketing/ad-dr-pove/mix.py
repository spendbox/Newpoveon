"""Makes the music to fit the timeline, lays the voices on top (music dips under them), and exports the MP4s.
Run after build.py, voice.py and film.js: python3 mix.py"""
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
tl = json.load(open(os.path.join(HERE, "timeline.json")))
S = {int(k): v for k, v in tl["scenes"].items()}
VO, TOTAL = tl["vo"], tl["total"]
words = json.load(open(os.path.join(HERE, "vo.json")))
run = lambda *c, **kw: subprocess.run(c, check=True, cwd=HERE, **kw)
def word(line, w, n=1):
    return VO[line] + [t for x, t in words[line]["words"] if x.lower() == w.lower()][n - 1]

# Music: silent at 2 a.m. (just the voice and a tick on each BANG), drops in with Google,
# whooshes on scene changes, a pop on each chat message, a ding when Dr Pove appears and on "free".
bang = word("h1", "banging")
env = dict(os.environ,
           QUIET=f"0:{S[2][0]}",
           WHOOSH=",".join(str(S[n][0]) for n in range(2, 8)),
           TICK=",".join([f"{bang + k * 0.18:.2f}" for k in range(3)] + [f"{VO[k] - 0.1:.2f}" for k in ("c1", "c2", "c3", "c4")]),
           DING=f"{VO['d1'] - 0.2:.2f},{word('e1', 'free'):.2f}")
run("python3", "beat.py", str(TOTAL), env=env)

# Every line at the same loudness, cleaned up and gently compressed so the two voices match.
VOICE_FX = "highpass=f=80,loudnorm=I=-16:TP=-2:LRA=7,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.5,equalizer=f=3200:t=q:w=1.2:g=1.5"
inputs, parts = [], []
for i, (key, t) in enumerate(VO.items()):
    inputs += ["-i", f"vo/{key}.wav"]
    parts.append(f"[{i + 1}]{VOICE_FX},adelay={int(t * 1000)}:all=1[d{i}]")
n = len(VO)
soft = f"between(t,{S[4][0]},{S[4][1]})"  # softer under the call itself
graph = ";".join(parts) + ";" + "".join(f"[d{i}]" for i in range(n)) + \
    f"amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},asplit=2[voice][key];" \
    f"[0]lowpass=f=9000,volume=0.32,volume=0.6:enable='{soft}'[music];" \
    "[music][key]sidechaincompress=threshold=0.02:ratio=5:attack=15:release=400[ducked];" \
    f"[ducked][voice]amix=inputs=2:normalize=0,atrim=0:{TOTAL},loudnorm=I=-14:TP=-1:LRA=9[out]"
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", *inputs, "-filter_complex", graph, "-map", "[out]",
    "-ar", "44100", "mix.wav")
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", "-af", "lowpass=f=9000,loudnorm=I=-16:TP=-1", "-ar", "44100", "beat-norm.wav")

video = ["-framerate", "30", "-i", "frames/%05d.jpg"]
enc = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart",
       "-c:a", "aac", "-b:a", "160k", "-shortest"]
run("ffmpeg", "-y", "-v", "error", *video, "-i", "mix.wav", *enc, "Poveon-ad-dr-pove.mp4")
run("ffmpeg", "-y", "-v", "error", *video, "-i", "beat-norm.wav", *enc, "Poveon-ad-dr-pove-music-only.mp4")
print("exported", TOTAL, "s")
