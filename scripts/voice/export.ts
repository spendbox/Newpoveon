/**
 * Lists every line the videos say, as JSON, for record.py to turn into voice files.
 * Run from the project root: npx jiti scripts/voice/export.ts > scripts/voice/lines.json
 */
import { LIBRARY } from "../../src/lib/cards/library";
import { allSummaryClips, cardSpeech, fingerprint, forSpeech } from "../../src/lib/video/lines";

const out = [
  ...allSummaryClips().map(({ key, text }) => ({ group: "summary", key, text, speech: forSpeech(text), fp: fingerprint(text) })),
  ...LIBRARY.map((c) => { const text = cardSpeech(c); return { group: "cards", key: c.id, text, speech: forSpeech(text), fp: fingerprint(text) }; }),
];
process.stdout.write(JSON.stringify(out, null, 1));
