"""Makes the music to fit the timeline, lays the voices on top (music dips under them), and exports the MP4 + poster.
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

# Music: soft chords only through the night and "the right questions", then the groove comes in with Dr Pove.
# Soft whooshes on scene changes, a ding when Dr Pove appears and on the end card.
env = dict(os.environ,
           QUIET=f"0:{S[3][0]}",
           WHOOSH=",".join(str(S[n][0]) for n in range(2, 12)),
           DING=f"{VO['d1'] - 0.3:.2f},{word('n11', 'Talk'):.2f}",
           TICK=",".join(f"{VO[k] - 0.1:.2f}" for k in ("d2", "p1", "d3", "p2", "d4")))
run("python3", "beat.py", str(TOTAL), env=env)

def measure(f):
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", f, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True, cwd=HERE).stderr
    loud = float([l for l in out.splitlines() if l.strip().startswith("I:")][-1].split()[1])
    dur = float(subprocess.run(["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", f],
                               capture_output=True, text=True, cwd=HERE).stdout)
    return loud, dur
inputs, parts = [], []
for i, (key, t) in enumerate(VO.items()):
    f = f"vo/{key}.wav"
    loud, dur = measure(f)
    inputs += ["-i", f]
    fx = (f"highpass=f=80,volume={-17 - loud:.2f}dB,afade=t=in:d=0.02,afade=t=out:st={max(0, dur - 0.12):.3f}:d=0.12,"
          "acompressor=threshold=-22dB:ratio=2:attack=10:release=200:makeup=1.3,equalizer=f=3200:t=q:w=1.2:g=1.5")
    parts.append(f"[{i + 1}]{fx},adelay={int(t * 1000)}:all=1[d{i}]")
n = len(VO)
soft = f"between(t,{S[5][0]},{S[5][1]})"  # softer under the call itself
graph = ";".join(parts) + ";" + "".join(f"[d{i}]" for i in range(n)) + \
    f"amix=inputs={n}:normalize=0,apad=whole_dur={TOTAL},asplit=2[voice][key];" \
    f"[0]lowpass=f=9000,volume=0.30,volume=0.5:enable='{soft}'[music];" \
    "[music][key]sidechaincompress=threshold=0.02:ratio=4:attack=60:release=1500[ducked];" \
    f"[ducked][voice]amix=inputs=2:normalize=0,atrim=0:{TOTAL}[out]"
run("ffmpeg", "-y", "-v", "error", "-i", "beat.wav", *inputs, "-filter_complex", graph, "-map", "[out]", "-ar", "44100", "mix-raw.wav")
loud, _ = measure("mix-raw.wav")
run("ffmpeg", "-y", "-v", "error", "-i", "mix-raw.wav", "-af", f"volume={-14 - loud:.2f}dB,alimiter=limit=0.84:attack=5:release=80:level=disabled",
    "-ar", "44100", "mix.wav")

out = os.path.join(HERE, "../../public/video/dr-pove-explainer.mp4")
run("ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", "frames/%05d.jpg", "-i", "mix.wav",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-preset", "slow", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "128k", "-shortest", out)
# Poster: Dr Pove saying hello.
poster = round((VO["n4"] + 1.0) * 30)
run("ffmpeg", "-y", "-v", "error", "-i", f"frames/{poster:05d}.jpg", "-vf", "scale=1280:-2", "-q:v", "4",
    os.path.join(HERE, "../../public/video/dr-pove-explainer-poster.jpg"))
print("exported", TOTAL, "s")
