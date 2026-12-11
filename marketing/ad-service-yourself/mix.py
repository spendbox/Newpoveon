"""Makes the music to fit the timeline, lays the voice lines on top (music dips under the voice), and exports the MP4s.
Run after build.py, voice.py and film.js: python3 mix.py"""
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
tl = json.load(open(os.path.join(HERE, "timeline.json")))
S = {int(k): v for k, v in tl["scenes"].items()}
VO, TOTAL = tl["vo"], tl["total"]
run = lambda *c, **kw: subprocess.run(c, check=True, cwd=HERE, **kw)

# Music: whooshes on scene changes, quiet for the "And you?" moment, a ding on "Service yourself too".
words = json.load(open(os.path.join(HERE, "vo.json")))
ding = VO["v8"] + next(t for w, t in words["v8"]["words"] if w == "Service")
env = dict(os.environ,
           QUIET=f"{S[5][0]}:{S[6][0] - 0.1}",
           WHOOSH=",".join(str(S[n][0]) for n in range(2, 8)),
           DING=f"{ding:.2f}")
run("python3", "beat.py", str(TOTAL), env=env)

# Voice track: every line at its start time.
inputs, parts = [], []
for i, (key, t) in enumerate(VO.items()):
    inputs += ["-i", f"vo/{key}.wav"]
    parts.append(f"[{i + 1}]adelay={int(t * 1000)}:all=1[d{i}]")
n = len(VO)
graph = ";".join(parts) + ";" + "".join(f"[d{i}]" for i in range(n)) + \
    f"amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},asplit=2[voice][key];" \
    "[0]volume=0.55[music];" \
    "[music][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[ducked];" \
    f"[ducked][voice]amix=inputs=2:normalize=0,alimiter=limit=0.95,atrim=0:{TOTAL}[out]"
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", *inputs, "-filter_complex", graph, "-map", "[out]",
    "-ar", "44100", "mix.wav")

video = ["-framerate", "30", "-i", "frames/%05d.jpg"]
enc = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "slow", "-movflags", "+faststart",
       "-c:a", "aac", "-b:a", "160k", "-shortest"]
run("ffmpeg", "-y", "-v", "error", *video, "-i", "mix.wav", *enc, "Poveon-ad-service-yourself.mp4")
run("ffmpeg", "-y", "-v", "error", *video, "-i", "beat.wav", *enc, "Poveon-ad-service-yourself-music-only.mp4")
print("exported", TOTAL, "s")
