"""Records the ad's voice lines and writes their lengths to vo.json."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
LINES = {
    "v1": "Phone on one percent? And you're charging it now.",
    "v2": "Fuel light on? Straight to the filling station.",
    "v3": "Gen making noise? Mechanic, immediately.",
    "v4": "Data finished? Bundle, bought.",
    "v5": "And you? When last did you get serviced?",
    "v6": "Poveon. A full service for you, right on your phone.",
    "v7": "Heart, sugar, pressure, sleep, stress. Checked in minutes, with a plan that fits your life.",
    "v8": "You service everything. Service yourself too.",
}
k = Kokoro(os.path.join(HERE, "kok/kokoro.onnx"), os.path.join(HERE, "kok/voices.bin"))
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
out = {}
os.makedirs(os.path.join(HERE, "vo"), exist_ok=True)
for key, text in LINES.items():
    a, sr = k.create(text, voice=voice, speed=1.08, lang="en-us")
    sf.write(os.path.join(HERE, "vo", f"{key}.wav"), a, sr)
    out[key] = {"text": text, "len": round(len(a) / sr, 3)}
    print(key, out[key]["len"])
json.dump(out, open(os.path.join(HERE, "vo.json"), "w"), indent=1)
