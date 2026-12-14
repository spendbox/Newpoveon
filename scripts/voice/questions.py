"""Records Pove reading the health check questions aloud (ElevenLabs), once.

  npx jiti scripts/voice/questions-export.ts > scripts/voice/question-lines.json
  python3 scripts/voice/questions.py

Writes public/voice/questions/<key>.mp3 and src/lib/voice/question-voice.json (the words recorded for
each key). Only lines whose words changed are recorded again. To change the voice, edit VOICE_ID and
delete src/lib/voice/question-voice.json, then run it again. Needs the ElevenLabs key (ELEVENLABS_API_KEY or `Value`).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import tools  # noqa: E402  (shares the ElevenLabs helpers)

ROOT = tools.ROOT
VOICE_ID = "bIHbv24MWmeRgasZH58o"  # Will: friendly, relaxed male voice
SETTINGS = {"stability": 0.35, "similarity_boost": 0.8, "style": 0.6, "use_speaker_boost": True, "speed": 1.0}
OUT = f"{ROOT}/public/voice/questions"
MAN = f"{ROOT}/src/lib/voice/question-voice.json"

if not tools.KEY: sys.exit("Set ELEVENLABS_API_KEY")
tools.VOICE = VOICE_ID
lines = json.load(open(f"{ROOT}/scripts/voice/question-lines.json"))
have = json.load(open(MAN)) if os.path.exists(MAN) else {}
os.makedirs(OUT, exist_ok=True)
for i, ln in enumerate(lines):
    path = f"{OUT}/{ln['key']}.mp3"
    if have.get(ln["key"]) == ln["text"] and os.path.exists(path): continue
    tools.tidy(tools.tts(tools.voiced(ln["text"]), SETTINGS), path)
    have[ln["key"]] = ln["text"]
    json.dump(have, open(MAN, "w"), indent=1, ensure_ascii=False)
    print("recorded", ln["key"])
