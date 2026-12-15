# "Dr Pove" video ad

62-second vertical ad (1080x1920), fun and relatable:

1. **2 a.m.:** "My head is banging... and my stomach is doing azonto." BANG! bursts, a dancing tummy.
2. **The spiral:** Google says it's serious, Aunty says it's village people. "Me? I just want somebody to ask me the right questions."
3. **Dr Pove arrives:** "Hello! I'm Dr Pove. Tell me what's going on." (his real app voice)
4. **The call:** a short, everyday back-and-forth on the call screen. Dr Pove asks; he never diagnoses or mentions medicines.
5. **What he does:** asks the right questions, knows your health check, tells you if you need a real doctor and how soon.
6. **The plan:** the plan lands on your phone and ticks off.
7. **End card:** "Feeling funny? Talk to Dr Pove." First 5 minutes free, poveon.com, and "Dr Pove is an AI. Guidance, not a diagnosis. In an emergency, call 112."

- **Voices:** ElevenLabs. Ifeoma (young Nigerian woman) is the patient; Dr Pove uses the same voice as in the app. `voice.py` records the lines into `vo/` and writes `vo.json`.
- **Timing:** `build.py` times every scene and animation from the spoken words (`SEQ` lists the lines and the pause before each). `pove.json` is Dr Pove as drawn in the app.
- `build.py` + `ad.css` write `ad.html`; `film.js` films it frame by frame; `beat.py` makes the music; `mix.py` mixes and exports both MP4s.
- If the free minutes change in admin, change "First 5 minutes free" in `build.py` and line `e1` in `voice.py`.

Build:

```
python3 voice.py      # only if the lines change (needs the ElevenLabs key and api.elevenlabs.io allowed)
python3 build.py && node film.js 30 && python3 mix.py
```

If you skip `voice.py`, turn the saved MP3s into WAVs first: `for f in vo/*.mp3; do ffmpeg -y -i $f -af silenceremove=start_periods=1:start_threshold=-45dB -ar 44100 -ac 1 ${f%.mp3}.wav; done`
