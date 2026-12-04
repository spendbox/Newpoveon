import type { Answers } from "@/lib/questions";
import type { Results } from "@/lib/scoring/results";
import type { CardView } from "@/components/daily-card";
import { deck, profileFrom, todaysCards, type Pick } from "./pick";
import type { Card } from "./types";

const view = ({ card, reason }: Pick): CardView => ({ id: card.id, kind: card.kind, topic: card.topic, title: card.title, body: card.body, why: card.why, reason });

/** Today's three cards and a dozen more, ready to send to the page. */
export function cardsFor(answers: Answers | null, results: Results | null, seed: string, day: string, library?: Card[]): { today: CardView[]; more: CardView[] } {
  const p = profileFrom(answers, results);
  const today = todaysCards(p, seed, day, library);
  const ids = new Set(today.map((x) => x.card.id));
  const more = deck(p, seed, library).filter((x) => !ids.has(x.card.id)).slice(0, 12);
  return { today: today.map(view), more: more.map(view) };
}
