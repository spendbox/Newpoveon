/**
 * Developmental milestones: what most children (75% or more) can do by each age.
 * From the CDC's "Learn the Signs. Act Early." checklists (2022 update), lightly adapted for
 * Nigerian English. Not a test: it helps parents notice early and talk to a doctor.
 */

export type Area = "social" | "language" | "thinking" | "movement";
export const AREA_LABEL: Record<Area, string> = { social: "Social and feelings", language: "Talking and understanding", thinking: "Learning and thinking", movement: "Moving and using hands" };

export interface Checkpoint { months: number; label: string; items: { id: string; area: Area; text: string }[] }

const cp = (months: number, label: string, areas: Partial<Record<Area, string[]>>): Checkpoint => ({
  months, label,
  items: (Object.entries(areas) as [Area, string[]][]).flatMap(([area, list]) => list.map((text, i) => ({ id: `m${months}_${area[0]}${i + 1}`, area, text }))),
});

export const CHECKPOINTS: Checkpoint[] = [
  cp(2, "2 months", {
    social: ["Calms down when spoken to or picked up", "Looks at your face", "Seems happy to see you when you walk up", "Smiles when you talk to or smile at them"],
    language: ["Makes sounds other than crying", "Reacts to loud sounds"],
    thinking: ["Watches you as you move", "Looks at a toy for several seconds"],
    movement: ["Holds head up when on tummy", "Moves both arms and both legs", "Opens hands briefly"],
  }),
  cp(4, "4 months", {
    social: ["Smiles on their own to get your attention", "Chuckles (not yet a full laugh) when you try to make them laugh", "Looks at you, moves, or makes sounds to get or keep your attention"],
    language: ["Makes sounds like \"oooo\" and \"aahh\" (cooing)", "Makes sounds back when you talk to them", "Turns head towards the sound of your voice"],
    thinking: ["If hungry, opens mouth when they see breast or bottle", "Looks at their hands with interest"],
    movement: ["Holds head steady without support when you are holding them", "Holds a toy when you put it in their hand", "Uses their arm to swing at toys", "Brings hands to mouth", "Pushes up onto elbows or forearms when on tummy"],
  }),
  cp(6, "6 months", {
    social: ["Knows familiar people", "Likes to look at themself in a mirror", "Laughs"],
    language: ["Takes turns making sounds with you", "Blows \"raspberries\" (sticks tongue out and blows)", "Makes squealing noises"],
    thinking: ["Puts things in their mouth to explore them", "Reaches to grab a toy they want", "Closes lips to show they don't want more food"],
    movement: ["Rolls from tummy to back", "Pushes up with straight arms when on tummy", "Leans on hands to support themself when sitting"],
  }),
  cp(9, "9 months", {
    social: ["Is shy, clingy, or fearful around strangers", "Shows several facial expressions, like happy, sad, angry and surprised", "Looks when you call their name", "Reacts when you leave (looks, reaches for you, or cries)", "Smiles or laughs when you play peek-a-boo"],
    language: ["Makes different sounds like \"mamamama\" and \"babababa\"", "Lifts arms up to be picked up"],
    thinking: ["Looks for objects when dropped out of sight", "Bangs two things together"],
    movement: ["Gets to a sitting position by themself", "Moves things from one hand to the other", "Uses fingers to \"rake\" food towards themself", "Sits without support"],
  }),
  cp(12, "1 year", {
    social: ["Plays games with you, like pat-a-cake"],
    language: ["Waves \"bye-bye\"", "Calls a parent \"mama\", \"dada\" or another special name", "Understands \"no\" (pauses briefly or stops when you say it)"],
    thinking: ["Puts something in a container, like a block in a cup", "Looks for things they see you hide, like a toy under a cloth"],
    movement: ["Pulls up to stand", "Walks, holding on to furniture", "Drinks from a cup without a lid, as you hold it", "Picks things up between thumb and pointer finger, like small bits of food"],
  }),
  cp(15, "15 months", {
    social: ["Copies other children while playing", "Shows you an object they like", "Claps when excited", "Hugs a doll or other soft toy", "Shows you affection (hugs, cuddles or kisses you)"],
    language: ["Tries to say one or two words besides \"mama\" or \"dada\"", "Looks at a familiar object when you name it", "Follows directions given with both a gesture and words, like giving you a toy when you hold out your hand and ask", "Points to ask for something or to get help"],
    thinking: ["Tries to use things the right way, like a phone, cup or book", "Stacks at least two small objects, like blocks"],
    movement: ["Takes a few steps on their own", "Uses fingers to feed themself some food"],
  }),
  cp(18, "18 months", {
    social: ["Moves away from you, but looks to make sure you are close by", "Points to show you something interesting", "Puts hands out for you to wash them", "Looks at a few pages in a book with you", "Helps you dress them by pushing an arm through a sleeve or lifting a foot"],
    language: ["Tries to say three or more words besides \"mama\" or \"dada\"", "Follows one-step directions without gestures, like giving you a toy when you say \"Give it to me\""],
    thinking: ["Copies you doing chores, like sweeping with a broom", "Plays with toys in a simple way, like pushing a toy car"],
    movement: ["Walks without holding on to anyone or anything", "Scribbles", "Drinks from a cup without a lid and may spill sometimes", "Feeds themself with their fingers", "Tries to use a spoon", "Climbs on and off a couch or chair without help"],
  }),
  cp(24, "2 years", {
    social: ["Notices when others are hurt or upset, like pausing or looking sad when someone is crying", "Looks at your face to see how to react in a new situation"],
    language: ["Points to things in a book when you ask, like \"Where is the goat?\"", "Says at least two words together, like \"More milk\"", "Points to at least two body parts when you ask", "Uses more gestures than waving and pointing, like blowing a kiss or nodding yes"],
    thinking: ["Holds something in one hand while using the other, like holding a container and taking the lid off", "Tries to use switches, knobs or buttons on a toy", "Plays with more than one toy at the same time, like putting toy food on a toy plate"],
    movement: ["Kicks a ball", "Runs", "Walks (not climbs) up a few stairs with or without help", "Eats with a spoon"],
  }),
  cp(30, "2½ years", {
    social: ["Plays next to other children and sometimes plays with them", "Shows you what they can do by saying \"Look at me!\"", "Follows simple routines when told, like helping to pick up toys"],
    language: ["Says about 50 words", "Says two or more words together, with one action word, like \"Doggie run\"", "Names things in a book when you point and ask \"What is this?\"", "Says words like \"I\", \"me\" or \"we\""],
    thinking: ["Uses things to pretend, like feeding a block to a doll as if it were food", "Shows simple problem-solving, like standing on a small stool to reach something", "Follows two-step instructions like \"Put the toy down and close the door\"", "Shows they know at least one colour, like pointing to a red crayon when you ask"],
    movement: ["Uses hands to twist things, like turning door handles or unscrewing lids", "Takes some clothes off by themself, like loose trousers or an open jacket", "Jumps off the ground with both feet", "Turns book pages, one at a time, when you read to them"],
  }),
  cp(36, "3 years", {
    social: ["Calms down within 10 minutes after you leave them, like at school or crèche drop-off", "Notices other children and joins them to play"],
    language: ["Talks with you in conversation with at least two back-and-forth exchanges", "Asks \"who\", \"what\", \"where\" or \"why\" questions", "Says what action is happening in a picture or book, like \"running\" or \"eating\"", "Says their first name when asked", "Talks well enough for others to understand, most of the time"],
    thinking: ["Draws a circle, when you show them how", "Avoids touching hot things, like a stove or pot, when you warn them"],
    movement: ["Strings things together, like large beads", "Puts on some clothes by themself, like loose trousers or a jacket", "Uses a fork"],
  }),
  cp(48, "4 years", {
    social: ["Pretends to be something else during play, like a teacher, a superhero or a dog", "Asks to go and play with children if none are around", "Comforts others who are hurt or sad", "Avoids danger, like not jumping from high places", "Likes to be a \"helper\"", "Changes behaviour based on where they are, like church, mosque or the playground"],
    language: ["Says sentences with four or more words", "Says some words from a song, story or nursery rhyme", "Talks about at least one thing that happened during their day", "Answers simple questions like \"What is a coat for?\""],
    thinking: ["Names a few colours of things", "Tells what comes next in a well-known story", "Draws a person with three or more body parts"],
    movement: ["Catches a large ball most of the time", "Serves themself food or pours water, with an adult watching", "Unbuttons some buttons", "Holds a crayon or pencil between fingers and thumb (not a fist)"],
  }),
  cp(60, "5 years", {
    social: ["Follows rules or takes turns when playing games with other children", "Sings, dances or acts for you", "Does simple chores at home, like matching socks or clearing the table"],
    language: ["Tells a story they heard or made up with at least two events", "Answers simple questions about a book or story after you read or tell it", "Keeps a conversation going with more than three back-and-forth exchanges", "Uses or recognises simple rhymes, like bat and cat"],
    thinking: ["Counts to 10", "Names some numbers between 1 and 5 when you point to them", "Uses words about time, like \"yesterday\", \"tomorrow\", \"morning\" or \"night\"", "Pays attention for 5 to 10 minutes during activities (screen time doesn't count)", "Writes some letters in their name", "Names some letters when you point to them"],
    movement: ["Buttons some buttons", "Hops on one foot"],
  }),
];

/**
 * The checklist for a child's age. Babies born 3 or more weeks early use their corrected age
 * until 2 years. Returns the latest checkpoint they've reached.
 */
export function checkpointFor(months: number, weeksEarly = 0): Checkpoint | null {
  const corrected = months < 24 && weeksEarly >= 3 ? months - weeksEarly / 4.345 : months;
  let found: Checkpoint | null = null;
  for (const c of CHECKPOINTS) if (corrected >= c.months) found = c;
  return found;
}

export type MilestoneAnswer = "yes" | "unsure" | "not_yet";
export interface MilestoneInput { checkpoint: number; answers: Record<string, MilestoneAnswer>; lostSkills: boolean; weeksEarly: number }

export function scoreMilestones(input: MilestoneInput) {
  const c = CHECKPOINTS.find((x) => x.months === input.checkpoint);
  if (!c) return null;
  const notYet = c.items.filter((i) => input.answers[i.id] === "not_yet");
  const unsure = c.items.filter((i) => input.answers[i.id] === "unsure");
  const status: "good" | "check" | "act" = input.lostSkills ? "act" : notYet.length ? "check" : "good";
  const summary = input.lostSkills
    ? "Losing skills they once had is a sign to see a doctor soon. Please don't wait."
    : notYet.length
      ? `${notYet.length} thing${notYet.length > 1 ? "s" : ""} not yet. Every child grows at their own pace, but talk to your child's doctor about these at the next visit. Don't wait: if help is needed, starting early works best.`
      : unsure.length
        ? "Nothing marked \"not yet\". Watch for the ones you weren't sure about over the next few weeks."
        : "Doing all the things most children do at this age.";
  return { checkpoint: c.months, label: c.label, status, summary, notYet: notYet.map((i) => i.text), unsure: unsure.map((i) => i.text), lostSkills: input.lostSkills };
}

export function cleanMilestones(input: unknown): MilestoneInput | null {
  if (!input || typeof input !== "object") return null;
  const r = input as Record<string, unknown>;
  const c = CHECKPOINTS.find((x) => x.months === Number(r.checkpoint));
  if (!c || !r.answers || typeof r.answers !== "object") return null;
  const a = r.answers as Record<string, unknown>;
  const answers: Record<string, MilestoneAnswer> = {};
  for (const i of c.items) {
    const v = a[i.id];
    if (v !== "yes" && v !== "unsure" && v !== "not_yet") return null;
    answers[i.id] = v;
  }
  const we = Number(r.weeksEarly);
  return { checkpoint: c.months, answers, lostSkills: r.lostSkills === true, weeksEarly: Number.isFinite(we) && we >= 0 && we <= 16 ? Math.round(we) : 0 };
}
