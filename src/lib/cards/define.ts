import type { Card, Flag, Kind, Topic } from "./types";

type Opts = { need?: Flag[]; forAll?: boolean; sex?: "male" | "female"; minAge?: number };
/** [kind, title, how to do it, why it works, options] */
export type Row = [Kind, string, string, string, Opts?];

/**
 * Turns a topic's rows into cards. Ids are the topic plus the row number, so ONLY ADD ROWS AT THE END
 * of a list. Moving or deleting a row would change the ids of the cards after it.
 */
export function cards(topic: Topic, need: Flag[], forAll: boolean, rows: Row[]): Card[] {
  return rows.map(([kind, title, body, why, o = {}], i) => ({
    id: `${topic}-${i + 1}`, kind, topic, title, body, why,
    need: o.need ?? need, forAll: o.forAll ?? forAll,
    ...(o.sex ? { sex: o.sex } : {}), ...(o.minAge ? { minAge: o.minAge } : {}),
  }));
}
