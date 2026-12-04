import { EAT, MOVE, WEIGHT } from "./data-body";
import { BP, HEART, KIDNEY, SUGAR } from "./data-conditions";
import { ALCOHOL, CHECKS, DAILY, MIND, SLEEP, SMOKE } from "./data-life";
import type { Card } from "./types";

/** Every card, in one list. Written and reviewed by people, chosen per person by `pick.ts`. */
export const LIBRARY: Card[] = [
  ...MOVE, ...EAT, ...WEIGHT, ...BP, ...SUGAR, ...HEART, ...KIDNEY,
  ...SLEEP, ...MIND, ...SMOKE, ...ALCOHOL, ...CHECKS, ...DAILY,
];
