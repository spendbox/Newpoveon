import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";
import type { CardView } from "@/components/daily-card";
import { LIBRARY } from "./library";
import { deck, profileFrom, todaysCards, type Pick } from "./pick";
import type { Card, Topic } from "./types";

const view = ({ card, reason }: Pick): CardView => ({ id: card.id, kind: card.kind, topic: card.topic, title: card.title, body: card.body, why: card.why, reason });

/**
 * Today's three cards and a dozen more, ready to send to the page.
 * `focus`: the topics of the goals they chose. Today's cards come from those first; if there
 * aren't enough there for them, the rest of their cards fill the gaps.
 */
export function cardsFor(answers: Answers | null, results: Results | null, seed: string, day: string, library: Card[] = LIBRARY, focus: Topic[] = []): { today: CardView[]; more: CardView[] } {
  const p = profileFrom(answers, results);
  const inFocus = (c: Card) => focus.includes(c.topic);
  let today = focus.length ? todaysCards(p, seed, day, library.filter(inFocus)) : [];
  if (today.length < 3) {
    const extra = todaysCards(p, seed, day, library).filter((x) => !today.some((t) => t.card.id === x.card.id));
    today = [...today, ...extra].slice(0, 3);
  }
  const ids = new Set(today.map((x) => x.card.id));
  const all = deck(p, seed, library).filter((x) => !ids.has(x.card.id));
  const more = [...all.filter((x) => inFocus(x.card)), ...all.filter((x) => !inFocus(x.card))].slice(0, 12);
  return { today: today.map(view), more: more.map(view) };
}
