# "Stress check" play-along video ad

84-second vertical ad (1080x1920) that viewers play along with:

1. **Hook:** "Quick stress check. Play along!"
2. **Stress bingo:** six everyday stress signs, each stamped (with a tick sound) as it's read. "3 or more? Your stress is talking."
3. **Body scan:** jaw, shoulders, breath light up red, then "Drop. Unclench. Breathe out... slowly." The shoulders drop, the face relaxes, a breathing circle shrinks. Music goes silent here.
4. **The real check:** the two questions doctors use (GAD-2), in the app's exact wording and 0-3 scale, with a pause to answer each. "Add them up. 3 or more? Your mind is asking for a service." It never says anyone has anxiety.
5. **Poveon:** the app's stress check on a phone, switching to a plan on the word "plan" (cards from the app's real plan content).
6. **End card:** "You service everything. Service yourself too." / poveon.com / Check your stress.

- **Voice:** ElevenLabs, narrator Ifeoma (young Nigerian woman): upbeat for the bingo, calmer for the body scan. `voice.py` records the lines into `vo/` and writes `vo.json` (length + when each word is spoken).
- **Timing:** `build.py` works out every scene and animation from the voice: `SEQ` lists the lines per scene and the pause before each.
- `build.py` + `ad.css` write `ad.html`; `film.js` films it frame by frame; `beat.py` makes the music; `mix.py` fits it, dips it under the voice and exports both MP4s.

Build:

```
python3 voice.py      # only if the lines change (needs the ElevenLabs key and api.elevenlabs.io allowed)
python3 build.py && node film.js 30 && python3 mix.py
```

If you skip `voice.py`, turn the saved MP3s into WAVs first: `for f in vo/*.mp3; do ffmpeg -y -i $f -af silenceremove=start_periods=1:start_threshold=-45dB -ar 44100 -ac 1 ${f%.mp3}.wav; done`
