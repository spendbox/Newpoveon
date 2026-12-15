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

inputs, parts = [], []
for i, (key, t) in enumerate(VO.items()):
    inputs += ["-i", f"vo/{key}.wav"]
    parts.append(f"[{i + 1}]adelay={int(t * 1000)}:all=1[d{i}]")
n = len(VO)
soft = f"between(t,{S[4][0]},{S[4][1]})"  # softer under the call itself
graph = ";".join(parts) + ";" + "".join(f"[d{i}]" for i in range(n)) + \
    f"amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},asplit=2[voice][key];" \
    f"[0]volume=0.55,volume=0.5:enable='{soft}'[music];" \
    "[music][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[ducked];" \
    f"[ducked][voice]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{TOTAL}[out]"
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", *inputs, "-filter_complex", graph, "-map", "[out]",
    "-ar", "44100", "mix.wav")

video = ["-framerate", "30", "-i", "frames/%05d.jpg"]
enc = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart",
       "-c:a", "aac", "-b:a", "160k", "-shortest"]
run("ffmpeg", "-y", "-v", "error", *video, "-i", "mix.wav", *enc, "Poveon-ad-dr-pove.mp4")
run("ffmpeg", "-y", "-v", "error", *video, "-i", "beat.wav", *enc, "Poveon-ad-dr-pove-music-only.mp4")
print("exported", TOTAL, "s")
