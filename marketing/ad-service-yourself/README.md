# "Service yourself too" video ad

37.6-second vertical ad (1080x1920). Scenes: phone on 1%, fuel light, generator, data, "And you? When last did you get serviced?", Poveon, end card.

- **Voice:** ElevenLabs. Narrator is Ifeoma (young Nigerian woman, upbeat, sped up 1.1x); "Me??? I'm fine ooooo" is a relaxed Nigerian male voice on the expressive v3 model (take #11 of 12, picked by ear; `python3 voice.py v1 v2 ...` re-records only the lines you name, so it stays). `voice.py` records the lines into `vo/` and writes `vo.json` (length + when each word is spoken).
- **Timing:** `build.py` holds the scene times (`S`) and when each voice line starts (`VO`). Answers, chips and the end card pop on the exact spoken word, read from `vo.json`.
- `build.py` + `ad.css` write `ad.html` (every scene as CSS animations); `film.js` films it frame by frame with Playwright.
- `beat.py` makes the music; `mix.py` fits it to the timeline, dips it under the voice and exports both MP4s.

Build (voice only needs re-recording if the lines change; the recordings are saved in `vo/`):

```
python3 voice.py      # needs the ElevenLabs key and api.elevenlabs.io allowed
python3 build.py && node film.js 30 && python3 mix.py
```

If you skip `voice.py`, turn the saved MP3s into WAVs first: `for f in vo/*.mp3; do ffmpeg -y -i $f -af silenceremove=start_periods=1:start_threshold=-45dB -ar 44100 -ac 1 ${f%.mp3}.wav; done`
