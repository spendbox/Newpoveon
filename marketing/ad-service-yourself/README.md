# "Service yourself too" video ad

30-second vertical ad (1080x1920). Scenes: phone on 1%, fuel light, generator, data, "And you? When last did you get serviced?", Poveon, end card.

- `build.py` + `ad.css` write `ad.html` (every scene as CSS animations); `film.js` films it frame by frame with Playwright.
- `beat.py` makes the music; `voice.py` holds the voice lines (the old robotic voice).
- Scene timings are in `build.py` (`S`). Voice line start times are in the ffmpeg mix (seconds): 0.15, 2.82, 5.62, 8.52, 10.9, 13.6 ("Me? I'm fine o", second voice), 15.9, 18.95, 24.85.

Next step: replace the voice with a natural ElevenLabs voice (key saved as a network secret for api.elevenlabs.io), re-time scenes to the new lines, remix, re-export.

Build: `python3 build.py && node film.js 30 && python3 beat.py 30`, then mix with ffmpeg and join frames + audio.
