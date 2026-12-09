# Video voices

The results summary video and the daily card videos are drawn live in the browser. Their voice
comes from short recordings made once, ahead of time, in `public/voice/`:

- `public/voice/summary/`: every sentence the summary can say (`src/lib/video/lines.ts`), plus the numbers 1 to 110.
- `public/voice/cards/`: one recording per daily card (its step, how to do it, and why it works).
- `public/voice/bed.mp3`: the soft music loop under both.

`src/lib/video/voice-manifest.json` lists each recording's length and a fingerprint of its words.
If a card's words change (in the code, or by an admin edit), its fingerprint no longer matches, so
that card's video plays with captions only until it's recorded again. Nothing breaks.

## Re-recording after words change

From the project root, with the Kokoro voice files downloaded:

    npx jiti scripts/voice/export.ts > scripts/voice/lines.json
    python3 scripts/voice/record.py path/to/kokoro.onnx path/to/voices.bin

Only new or changed lines are recorded. Add keys at the end to re-record specific ones, e.g.
`... voices.bin bp-4 intro`.

Admin edits to cards live in the database, not the code, so the script records the code's wording.
To give an edited card its voice back, copy the edit into the card's data file, then re-record.
