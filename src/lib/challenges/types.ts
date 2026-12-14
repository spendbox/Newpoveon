export type GroupId = "heart" | "sugar" | "breath" | "sexual" | "mind" | "pain" | "blood" | "stomach" | "family" | "cost" | "infection" | "senses";

export const GROUPS: { id: GroupId; title: string; tint: string; ink: string }[] = [
  { id: "heart", title: "Heart, blood pressure and stroke", tint: "#FFECE6", ink: "#C2410C" },
  { id: "sugar", title: "Diabetes and weight", tint: "#FFF5DB", ink: "#7A4A00" },
  { id: "breath", title: "Breathing", tint: "#E6F0FB", ink: "#1F5FA8" },
  { id: "sexual", title: "Sexual and reproductive health", tint: "#FDE9F1", ink: "#A21E5A" },
  { id: "mind", title: "Mind, brain and sleep", tint: "#EFEDFE", ink: "#4B3FC2" },
  { id: "pain", title: "Pain and body", tint: "#E3F2EC", ink: "#136F58" },
  { id: "blood", title: "Blood and genes", tint: "#FDE9E4", ink: "#9A2E14" },
  { id: "stomach", title: "Stomach, liver and kidneys", tint: "#FFF5DB", ink: "#7A4A00" },
  { id: "family", title: "Family", tint: "#E3F2EC", ink: "#136F58" },
  { id: "infection", title: "Infections and prevention", tint: "#FFF0E2", ink: "#A14700" },
  { id: "cost", title: "Cost and access", tint: "#EFEDFE", ink: "#4B3FC2" },
  { id: "senses", title: "Skin, eyes and teeth", tint: "#E6F0FB", ink: "#1F5FA8" },
];

/**
 * One "solution card": what a person facing this problem should do, in plain words.
 * Written to be read on a phone. Never tells anyone to start, stop or change a medicine.
 * Cards stay unreviewed (reviewed: false) until a Nigerian doctor has checked and signed off the text.
 */
export interface Challenge {
  slug: string;
  title: string;
  group: GroupId;
  /** One or two sentences: what this is, and a reassurance where it's honest. */
  intro: string;
  /** Extra words people might type (everyday and Nigerian terms, spellings). */
  words: string[];
  /** The three things to do first. */
  first: string[];
  /** What is going on, or the common reasons. */
  understand: string[];
  /** Go to hospital now, or see a doctor soon, if... */
  urgent: string[];
  /** Ways to spend less. Only where it applies. */
  save?: string[];
  /** Slugs of Poveon tools that help. */
  tools?: string[];
  /** What to tell the doctor. */
  tell: string[];
  /** Where the guidance comes from. */
  sources: string;
  /** Set to true only after a doctor has signed this card off. */
  reviewed: boolean;
}
