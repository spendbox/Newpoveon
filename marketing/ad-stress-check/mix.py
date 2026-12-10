"""Makes the music to fit the timeline, lays the voice on top (music dips under the voice), and exports the MP4s.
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

# Music: silent for "breathe out... slowly", soft under the two questions,
# a tick on every bingo stamp, whooshes on scene changes, a ding on "Service yourself too".
calm_from = word("s4", "Okay")
env = dict(os.environ,
           QUIET=f"{calm_from}:{S[4][0] + 0.4}",
           WHOOSH=",".join(str(S[n][0]) for n in range(2, 7)),
           TICK=",".join(f"{VO[k] + 0.35:.2f}" for k in ["b1", "b2", "b3", "b4", "b5", "b6"]),
           DING=f"{word('e1', 'Service', 2):.2f}")
run("python3", "beat.py", str(TOTAL), env=env)

inputs, parts = [], []
for i, (key, t) in enumerate(VO.items()):
    inputs += ["-i", f"vo/{key}.wav"]
    parts.append(f"[{i + 1}]adelay={int(t * 1000)}:all=1[d{i}]")
n = len(VO)
soft = f"between(t,{S[4][0] + 0.4},{S[5][0]})"
graph = ";".join(parts) + ";" + "".join(f"[d{i}]" for i in range(n)) + \
    f"amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},asplit=2[voice][key];" \
    f"[0]volume=0.55,volume=0.45:enable='{soft}'[music];" \
    "[music][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[ducked];" \
    f"[ducked][voice]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{TOTAL}[out]"
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", *inputs, "-filter_complex", graph, "-map", "[out]",
    "-ar", "44100", "mix.wav")

video = ["-framerate", "30", "-i", "frames/%05d.jpg"]
enc = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart",
       "-c:a", "aac", "-b:a", "160k", "-shortest"]
run("ffmpeg", "-y", "-v", "error", *video, "-i", "mix.wav", *enc, "Poveon-ad-stress-check.mp4")
run("ffmpeg", "-y", "-v", "error", *video, "-i", "beat.wav", *enc, "Poveon-ad-stress-check-music-only.mp4")
print("exported", TOTAL, "s")
