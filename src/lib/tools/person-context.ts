"use client";
import { createContext, useContext } from "react";
import type { Facts, Person } from "./people";

export interface PersonCtx {
  /** Who the tool is being used for right now. */
  person: Person;
  people: Person[];
  /** Signed in: tool data is kept in the account. Otherwise on this phone. */
  signedIn: boolean;
  /** Remember numbers about this person for every tool (age, blood pressure...). */
  saveFacts: (patch: Facts) => void;
}

export const PersonContext = createContext<PersonCtx | null>(null);
export const usePerson = () => useContext(PersonContext);
