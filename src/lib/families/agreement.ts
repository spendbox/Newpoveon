/**
 * The family agreement, in plain words. Joining means reading this and agreeing. Change the words
 * and bump AGREEMENT_VERSION: every new joiner is recorded against the version they agreed to.
 * A lawyer should read this before launch.
 */
export const AGREEMENT_VERSION = "2026-12-v2";

export interface AgreementPart { title: string; points: string[] }

export const SHARED: string[] = [
  "Your name, and the label the family gave you (for example “Dad”).",
  "A basic summary of each health area: Looking good, Worth a look, or Needs action. No numbers.",
  "Whether you have done your health check, and when.",
];
export const NOT_SHARED: string[] = [
  "Your answers to any question.",
  "Your blood pressure, sugar, weight, lab results or any other number.",
  "Anything about your mood, worries, alcohol or smoking.",
  "Your email, phone number or address.",
];

export const AGREEMENT: AgreementPart[] = [
  { title: "What joining means", points: [
    "You become part of a family on Poveon. Everyone in the family who has joined can see your basic summary, and you can see theirs.",
    "It is there so you can look out for each other, and so your next steps can take your family into account.",
  ] },
  { title: "What is shared", points: [...SHARED, "That is all. It is a summary, not your records."] },
  { title: "What is never shared", points: NOT_SHARED },
  { title: "You are in charge", points: [
    "You can hide your summary from the family at any time. Suggestions that depend on it are hidden too.",
    "If you hide your summary, the summaries of the people you look after are hidden too.",
    "You can leave the family at any time, with no reason needed. Your summary disappears from everyone’s screen straight away.",
    "Your own account and results stay yours when you leave.",
  ] },
  { title: "Children and people looked after", points: [
    "If an adult in the family has added a child or a parent they look after, that person’s basic summary can be seen by the family members who joined.",
    "The adult who added them looks after their details, and can remove them from the family.",
  ] },
  { title: "Please be kind with what you see", points: [
    "Use what you see to help, not to pressure. Do not share another person’s summary outside the family.",
    "The family’s creator can remove someone who is misusing it.",
  ] },
  { title: "Not medical advice", points: [
    "A summary is a guide from standard screening tools. It is not a diagnosis and does not replace a doctor.",
    "In an emergency, call 112.",
  ] },
];

export const AGREE_LABEL = (family: string) => `I have read this. I agree to join ${family} and to share what is listed above.`;
