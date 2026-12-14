/** Prints every line Pove can read aloud in the health check: one per question, plus the shared lead-ins. */
import { QUESTIONS } from "../../src/lib/questions";
import { elderQuestions } from "../../src/lib/family/elder-chat";
import { spokenQuestion, spokenStems, EXTRA_LINES } from "../../src/lib/voice/lines";

const out: { key: string; text: string }[] = [...EXTRA_LINES];
for (const q of QUESTIONS) out.push({ key: `q-${q.id}`, text: spokenQuestion(q) });
for (const q of elderQuestions("together")) out.push({ key: `q-${q.id}`, text: spokenQuestion(q) });
for (const s of spokenStems(QUESTIONS)) out.push(s);
console.log(JSON.stringify(out, null, 1));
