/**
 * Symptom guides: public pages for people searching for help right now ("fever and headache at night",
 * "is it malaria or typhoid"). Each one answers the search honestly, says clearly when to go to hospital,
 * and offers a call with Pove. Rules: general guidance only, no medicine names or doses, never tell anyone
 * to start, stop or change a prescribed medicine, no invented numbers. Emergency number: 112.
 */
export type SymptomGuide = {
  slug: string;
  /** The page headline, phrased the way people search. */
  title: string;
  /** Short label for lists and links. */
  short: string;
  /** Search result description (under about 155 characters). */
  description: string;
  intro: string;
  /** Go to hospital or call 112 now if… */
  emergency: string[];
  causes: { name: string; text: string }[];
  /** Safe things to do now (no medicines named). */
  doNow: { title: string; text: string }[];
  /** See a doctor soon (within a day or two) if… */
  seeDoctor: string[];
  /** What to have ready when you talk to Pove. */
  tellPove: string[];
  faq: { q: string; a: string }[];
  related: string[];
  /** Public guidance the page is based on. */
  sources: string[];
};

export const SYMPTOMS: SymptomGuide[] = [
  {
    slug: "fever-and-headache",
    title: "Fever and headache: what to do",
    short: "Fever and headache",
    description: "Fever and headache together? What could cause it, what you can do now, and the signs that mean you should go to hospital today.",
    intro: "A fever with a headache is one of the most common reasons people look for help. Most of the time it's an infection your body can fight, but in Nigeria malaria always needs ruling out, and a few signs mean you should get help straight away.",
    emergency: [
      "A stiff neck, a rash that doesn't fade when you press a glass on it, or bright light hurts your eyes",
      "Confusion, unusual sleepiness or a fit (seizure)",
      "A sudden, very severe headache, the worst you've ever had",
      "Headache after a fall or a blow to the head",
      "Trouble breathing",
    ],
    causes: [
      { name: "Malaria", text: "Fever, chills, headache and body aches. Common all year round, and it can get serious quickly, so it should be tested for." },
      { name: "A viral infection (like flu or a cold)", text: "Fever, headache, sore throat, runny nose and tiredness, usually getting better within a week." },
      { name: "Typhoid", text: "A fever that builds up over several days, with stomach pain and weakness." },
      { name: "Not drinking enough", text: "Heat and too little water can cause a headache and make a fever feel worse." },
    ],
    doNow: [
      { title: "Check your temperature", text: "38°C or above is a fever. Write down the reading and the time, so you can see if it's going up or down." },
      { title: "Drink plenty of water", text: "Small sips often if you feel sick. Your urine should be pale." },
      { title: "Rest somewhere cool", text: "Light clothes, a fan, and a cool (not cold) damp cloth on your forehead can help you feel better." },
      { title: "Get a malaria test", text: "A quick finger-prick test at a pharmacy, lab or clinic tells you if it's malaria before any treatment is started." },
    ],
    seeDoctor: [
      "The fever lasts more than 2 to 3 days",
      "The malaria test is positive (you'll need treatment from a health worker)",
      "You're pregnant, or the person with the fever is a young child or an older adult",
      "You keep vomiting or can't keep water down",
    ],
    tellPove: ["When the fever and headache started", "Your temperature readings, if you have them", "Any other symptoms: vomiting, rash, cough, stomach pain", "Any test results and any medicines you've already taken"],
    faq: [
      { q: "Is every fever malaria?", a: "No. Many fevers are viral infections. That's why a malaria test matters: it stops you treating the wrong thing and missing the real cause." },
      { q: "Can I talk to someone at night?", a: "Yes. Pove is available day and night. It asks about your symptoms and tells you what to do next, including when to go to hospital." },
    ],
    related: ["is-it-malaria", "malaria-or-typhoid", "child-has-fever"],
    sources: ["World Health Organization (WHO)", "Nigeria Centre for Disease Control (NCDC)", "NHS (UK)"],
  },
  {
    slug: "is-it-malaria",
    title: "Is it malaria? Signs, testing and danger signs",
    short: "Is it malaria?",
    description: "The common signs of malaria, why you should test before treating, and the danger signs that mean hospital now.",
    intro: "Malaria is common, so it's easy to assume every fever is malaria and treat it at home. The safer way is to test first. Here are the signs, how testing works and when malaria becomes an emergency.",
    emergency: [
      "Confusion, extreme sleepiness, or hard to wake",
      "A fit (seizure)",
      "Can't sit, stand or walk without help",
      "Vomiting everything, or can't drink",
      "Dark or very little urine, or yellow eyes",
      "Fast or difficult breathing",
      "Fever in pregnancy",
    ],
    causes: [
      { name: "Common signs of malaria", text: "Fever, chills and shivering, sweating, headache, body and joint aches, tiredness, loss of appetite, and sometimes vomiting." },
      { name: "Things that look like malaria", text: "Flu and other viral infections, typhoid, urine infections and other infections can all cause a fever. Only a test can tell them apart." },
    ],
    doNow: [
      { title: "Test before treatment", text: "A rapid test (finger prick) or a blood film at a lab confirms malaria. Health guidance is to test first, then treat." },
      { title: "Drink and rest", text: "Keep sipping water and rest while you arrange the test." },
      { title: "Don't wait if you feel worse", text: "Malaria can get serious within a day, especially in children and pregnant women." },
    ],
    seeDoctor: [
      "Your test is positive: a health worker should give the right treatment",
      "Your test is negative but you still have a fever after 2 days",
      "You've been treated but aren't better after 3 days",
    ],
    tellPove: ["When the fever started and how high it's been", "Whether you've had a malaria test, and the result", "Any treatment you've already taken", "If you're pregnant"],
    faq: [
      { q: "Why test if I'm sure it's malaria?", a: "Many fevers that feel like malaria aren't. Treating without a test can delay the right care for the real cause." },
      { q: "Can Pove tell me if I have malaria?", a: "No. Pove can't diagnose. It asks the right questions, tells you whether to test and how soon to be seen, and a real doctor reviews every call." },
    ],
    related: ["fever-and-headache", "malaria-or-typhoid", "child-has-fever"],
    sources: ["World Health Organization (WHO)", "Nigeria Centre for Disease Control (NCDC)"],
  },
  {
    slug: "malaria-or-typhoid",
    title: "Malaria or typhoid? How to tell the difference",
    short: "Malaria or typhoid?",
    description: "Malaria and typhoid can feel alike. How they differ, why the Widal test can mislead, and when to go to hospital.",
    intro: "\"Malaria and typhoid\" is one of the most common things people hear at a clinic. The two can feel similar, but they're different illnesses with different treatments, and getting the right test matters.",
    emergency: [
      "Severe stomach pain, or a hard, swollen stomach",
      "Blood in your stool, or black stool",
      "Confusion, extreme sleepiness or a fit",
      "Vomiting everything, or can't drink",
      "Yellow eyes or very dark urine",
    ],
    causes: [
      { name: "Malaria", text: "Spread by mosquitoes. Fever often comes with chills and sweating, headache and body aches, and can start quickly." },
      { name: "Typhoid", text: "Spread through unsafe food or water. The fever usually builds up over several days, with stomach pain, constipation or diarrhoea, and weakness." },
    ],
    doNow: [
      { title: "Ask for the right tests", text: "A malaria test (rapid test or blood film). For typhoid, a blood culture is the reliable test; the Widal test often gives a positive result when you don't have typhoid." },
      { title: "Avoid antibiotics without a doctor", text: "Taking antibiotics \"just in case\" can hide the real problem and makes typhoid harder to treat over time." },
      { title: "Drink safe water and eat light food", text: "Keep fluids up. Wash hands well, especially before eating and after the toilet." },
    ],
    seeDoctor: [
      "A fever that lasts more than 3 days",
      "A fever that keeps rising day after day",
      "Stomach pain with fever",
      "You were told you have typhoid from a Widal test alone and want to be sure",
    ],
    tellPove: ["How many days you've had the fever, and whether it's rising", "Stomach symptoms: pain, diarrhoea, constipation", "Any tests done and the results (including Widal)", "Any medicines you've taken"],
    faq: [
      { q: "Can I have malaria and typhoid at the same time?", a: "It's possible, but it's diagnosed much more often than it really happens, often because of the Widal test. The right tests give a clearer answer." },
      { q: "Is the Widal test reliable?", a: "It's often positive in people who don't have typhoid. A blood culture is more reliable. Ask the health worker which test they're using." },
    ],
    related: ["is-it-malaria", "fever-and-headache", "stomach-pain"],
    sources: ["World Health Organization (WHO)", "Nigeria Centre for Disease Control (NCDC)"],
  },
  {
    slug: "stomach-pain",
    title: "Stomach pain: causes and when to worry",
    short: "Stomach pain",
    description: "What can cause stomach pain, what you can do now, and the warning signs that mean you should go to hospital.",
    intro: "Most stomach pain comes from something minor, like indigestion, gas or a stomach bug, and settles in a day or two. Some pain is a warning sign. Here's how to tell the difference.",
    emergency: [
      "Sudden, severe pain, or pain so bad you can't stand straight",
      "Pain that moves to the lower right side, with fever or vomiting",
      "A hard, swollen stomach that's painful to touch",
      "Vomiting blood or something that looks like coffee grounds",
      "Black, tarry stool or blood in your stool",
      "Stomach pain while pregnant",
      "Can't pass stool or gas, and you're vomiting",
    ],
    causes: [
      { name: "Indigestion or heartburn", text: "Burning pain in the upper stomach, often after eating, with bloating." },
      { name: "A stomach bug", text: "Cramps with diarrhoea or vomiting, usually after eating or drinking something unsafe." },
      { name: "Constipation or gas", text: "Bloating and cramps that ease after passing stool or gas." },
      { name: "Period pain", text: "Cramps low in the stomach around your period." },
      { name: "Urine infection", text: "Low stomach pain with burning when you pass urine." },
    ],
    doNow: [
      { title: "Rest and sip water", text: "Small sips often, especially if you have diarrhoea or vomiting." },
      { title: "Eat light, plain food", text: "Skip heavy, oily or very spicy food until you feel better." },
      { title: "Notice the details", text: "Where exactly it hurts, whether it comes and goes, and what makes it better or worse. It helps whoever you talk to." },
    ],
    seeDoctor: [
      "The pain lasts more than 2 days or keeps coming back",
      "You're losing weight without trying",
      "You have a fever with the pain",
      "It hurts or burns when you pass urine",
    ],
    tellPove: ["Where the pain is and when it started", "Whether it's constant or comes and goes", "Any vomiting, diarrhoea, fever or blood", "If you could be pregnant"],
    faq: [
      { q: "Is it an ulcer?", a: "Burning upper stomach pain can come from an ulcer, but many other things cause it too. A health worker can check, and Pove can help you decide how soon to be seen." },
      { q: "When is stomach pain an emergency?", a: "Sudden severe pain, a hard swollen stomach, vomiting blood, black stool, or pain in pregnancy. Call 112 or go to hospital." },
    ],
    related: ["diarrhoea-and-vomiting", "malaria-or-typhoid", "burning-when-urinating"],
    sources: ["NHS (UK)", "World Health Organization (WHO)"],
  },
  {
    slug: "diarrhoea-and-vomiting",
    title: "Diarrhoea and vomiting: what to do",
    short: "Diarrhoea and vomiting",
    description: "How to stay safe with diarrhoea and vomiting, how to spot dehydration, and when to go to hospital.",
    intro: "Diarrhoea and vomiting usually come from a stomach infection and get better in a few days. The main danger is losing too much fluid, especially for children and older people.",
    emergency: [
      "Signs of serious dehydration: very little or no urine, dizziness when standing, sunken eyes, very dry mouth",
      "Large amounts of watery stool, like rice water",
      "Blood in the stool or vomit",
      "Confusion or extreme sleepiness",
      "A baby or young child who is floppy, not drinking, or has no wet nappy for many hours",
    ],
    causes: [
      { name: "A stomach infection", text: "From a virus, or from unsafe food or water. Usually gets better on its own within a few days." },
      { name: "Food poisoning", text: "Starts within hours of eating something that wasn't safe, often with cramps." },
      { name: "Cholera", text: "Spreads through unsafe water, with sudden large amounts of watery stool. It's an emergency." },
    ],
    doNow: [
      { title: "Replace fluids", text: "Oral rehydration solution (ORS) from a pharmacy is the best drink. Mix it exactly as the pack says. Take small sips often, even if you're vomiting." },
      { title: "Keep eating if you can", text: "Light food as soon as you feel able. Babies should keep breastfeeding." },
      { title: "Wash your hands", text: "With soap, after the toilet and before handling food, so it doesn't spread to others at home." },
    ],
    seeDoctor: [
      "Diarrhoea lasts more than 2 days, or vomiting more than 1 day",
      "You have a high fever",
      "You can't keep any fluids down",
      "The person is a baby, pregnant, older, or has another health condition",
    ],
    tellPove: ["When it started and how often it's happening", "Whether you can keep fluids down", "How often you're passing urine", "Any blood, fever or stomach pain"],
    faq: [
      { q: "What's the best thing to drink?", a: "Oral rehydration solution (ORS), mixed as the pack says. Water helps too. Avoid very sugary drinks, which can make diarrhoea worse." },
      { q: "How do I know if a child is dehydrated?", a: "Fewer wet nappies, a dry mouth, no tears when crying, sunken eyes, or being unusually sleepy. These need a health worker quickly." },
    ],
    related: ["stomach-pain", "child-has-fever", "malaria-or-typhoid"],
    sources: ["World Health Organization (WHO)", "Nigeria Centre for Disease Control (NCDC)", "NHS (UK)"],
  },
  {
    slug: "cough-that-wont-go-away",
    title: "A cough that won't go away: when to get it checked",
    short: "A cough that won't go away",
    description: "Most coughs clear up in 3 weeks. When a cough needs checking, what could cause it, and the signs that need urgent care.",
    intro: "Most coughs come with a cold or flu and clear up within about 3 weeks. A cough that lasts longer, or comes with certain other signs, should be checked by a health worker.",
    emergency: [
      "Struggling to breathe, or breathing very fast",
      "Blue or grey lips or face",
      "Chest pain that's severe or spreading",
      "Coughing up a lot of blood",
    ],
    causes: [
      { name: "A cold, flu or chest infection", text: "Usually with a runny nose, sore throat or fever, and getting better over 1 to 3 weeks." },
      { name: "Asthma or allergies", text: "A cough that's worse at night, with dust or smoke, often with wheezing." },
      { name: "Tuberculosis (TB)", text: "A cough for more than 2 to 3 weeks, especially with night sweats, weight loss, fever or coughing blood. TB can be tested for and treated." },
      { name: "Smoke and dust", text: "Cooking smoke, generator fumes and smoking can all cause a long-lasting cough." },
    ],
    doNow: [
      { title: "Drink warm fluids", text: "Warm water with honey and lemon can soothe a cough (no honey for babies under 1 year)." },
      { title: "Avoid smoke", text: "Stay away from cigarette smoke and cook in a well-aired space." },
      { title: "Cover your cough", text: "Cough into a tissue or your elbow and wash your hands, to protect people at home." },
    ],
    seeDoctor: [
      "Your cough has lasted more than 3 weeks",
      "You have night sweats, weight loss or a fever that keeps coming back",
      "You're coughing up blood, even a little",
      "You're short of breath doing everyday things",
    ],
    tellPove: ["How long you've had the cough", "Whether you're bringing up mucus or blood", "Any fever, night sweats or weight loss", "Whether anyone at home has a long cough or TB"],
    faq: [
      { q: "Could my cough be TB?", a: "A cough for more than 2 to 3 weeks, with night sweats, weight loss or fever, should be tested for TB. It's treatable, and testing early protects your family." },
    ],
    related: ["fever-and-headache", "chest-pain", "high-blood-pressure-reading"],
    sources: ["World Health Organization (WHO)", "NHS (UK)"],
  },
  {
    slug: "child-has-fever",
    title: "My child has a fever: what to do and when to worry",
    short: "My child has a fever",
    description: "What to do when your child has a fever, the danger signs to watch for, and when to take them to hospital.",
    intro: "A fever is very common in children and is often the body fighting an infection. In Nigeria, a child with fever should be tested for malaria, and some signs mean you should go to hospital straight away.",
    emergency: [
      "A baby under 3 months with a temperature of 38°C or more",
      "A fit (seizure), or your child is floppy, very sleepy or hard to wake",
      "A rash that doesn't fade when you press a glass on it",
      "Fast or difficult breathing, or blue lips",
      "Not drinking, vomiting everything, or no wet nappy for many hours",
      "A stiff neck or a bulging soft spot on a baby's head",
    ],
    causes: [
      { name: "Malaria", text: "A common cause of fever in children. It can get serious quickly, so test early." },
      { name: "Colds and other viral infections", text: "Fever with a runny nose, cough or sore throat. Usually better within a few days." },
      { name: "Ear, throat or urine infections", text: "Your child may pull at their ear, refuse food, or cry when passing urine." },
    ],
    doNow: [
      { title: "Check their temperature", text: "38°C or above is a fever. Write down the readings and times." },
      { title: "Keep them drinking", text: "Offer fluids often. Keep breastfeeding babies." },
      { title: "Keep them comfortable", text: "Light clothes and a cool room. Don't wrap them up, and don't use cold water." },
      { title: "Get a malaria test", text: "A finger-prick test at a clinic or pharmacy, before any treatment." },
    ],
    seeDoctor: [
      "A baby aged 3 to 6 months with a temperature of 39°C or more",
      "The fever lasts more than 2 days",
      "Your child seems to be getting worse, or you're worried",
      "The malaria test is positive",
    ],
    tellPove: ["Your child's age and weight, if you know it", "Their temperature readings and when the fever started", "Whether they're drinking, feeding and passing urine", "Any rash, cough, vomiting or diarrhoea"],
    faq: [
      { q: "Should I trust my instinct?", a: "Yes. If you feel something is seriously wrong with your child, get help. You know your child best." },
      { q: "Can Pove help with my child?", a: "Yes, you can talk to Pove about your child. It asks the right questions and tells you how soon to be seen. In an emergency, call 112." },
    ],
    related: ["is-it-malaria", "fever-and-headache", "diarrhoea-and-vomiting"],
    sources: ["World Health Organization (WHO)", "NHS (UK)"],
  },
  {
    slug: "high-blood-pressure-reading",
    title: "High blood pressure reading: what to do now",
    short: "High blood pressure reading",
    description: "Got a high blood pressure reading? What the numbers mean, how to check again properly, and when it's an emergency.",
    intro: "A single high reading doesn't always mean high blood pressure: stress, rushing, coffee or the wrong cuff size can push it up. Here's how to check it properly, what the numbers mean, and when to get help fast.",
    emergency: [
      "Your reading is 180/120 or higher AND you have chest pain, shortness of breath, a severe headache, blurred vision or confusion",
      "Weakness or numbness on one side, a drooping face, or trouble speaking",
    ],
    causes: [
      { name: "What the numbers mean", text: "Below 120/80 is healthy. 140/90 or above on repeated readings is high blood pressure. In between is raised and worth watching." },
      { name: "Things that push a reading up", text: "Talking, rushing, a full bladder, caffeine, smoking, pain, stress, or a cuff that's too small." },
      { name: "Long-term high blood pressure", text: "Often has no symptoms at all, which is why checking matters. Over time it raises the risk of stroke, heart and kidney problems." },
    ],
    doNow: [
      { title: "Sit and check again", text: "Sit quietly for 5 minutes, back supported, feet flat, arm resting at heart level. Then measure twice, a minute apart." },
      { title: "Write it down", text: "Note both numbers, the date and time. A few days of readings tell much more than one." },
      { title: "Keep taking your medicines as prescribed", text: "If you're on blood pressure medicine, don't stop or change it on your own. Talk to your doctor first." },
    ],
    seeDoctor: [
      "Your readings are 140/90 or above on different days",
      "Your reading is 180/120 or higher, even without symptoms: get it checked the same day",
      "You're pregnant and your reading is high",
    ],
    tellPove: ["Your readings, with dates and times", "Any symptoms: headache, dizziness, chest pain, vision changes", "Any blood pressure medicines you take", "If you're pregnant"],
    faq: [
      { q: "I feel fine. Can my blood pressure still be high?", a: "Yes. High blood pressure usually has no symptoms. Regular checks are the only way to know." },
    ],
    related: ["chest-pain", "fever-and-headache", "cough-that-wont-go-away"],
    sources: ["World Health Organization (WHO)", "NHS (UK)"],
  },
  {
    slug: "chest-pain",
    title: "Chest pain: when it's an emergency",
    short: "Chest pain",
    description: "Chest pain can be serious. The signs of a heart attack, other common causes, and what to do right now.",
    intro: "Chest pain has many causes, from a strained muscle to heartburn. But it can also be a heart attack, and that needs help immediately. If you're not sure, treat it as an emergency.",
    emergency: [
      "Pressure, squeezing or heaviness in the chest that lasts more than a few minutes",
      "Pain that spreads to your arm, jaw, neck, back or stomach",
      "Chest pain with sweating, feeling sick, shortness of breath or feeling faint",
      "Sudden chest pain with trouble breathing, or coughing blood",
    ],
    causes: [
      { name: "Heart attack", text: "Pressure or tightness, often spreading to the arm or jaw, with sweating or breathlessness. Call 112." },
      { name: "Heartburn", text: "A burning feeling behind the breastbone, often after eating or lying down." },
      { name: "Muscle strain", text: "Pain that's worse when you press on the spot, move or breathe deeply, often after lifting or exercise." },
      { name: "Anxiety", text: "Tight chest with a racing heart and fast breathing. It's real, but heart causes should be ruled out first." },
    ],
    doNow: [
      { title: "If any emergency sign: call 112", text: "Stop what you're doing, sit down, and get someone to take you to the nearest hospital. Don't drive yourself." },
      { title: "If it's mild and clearly muscular", text: "Rest, and see a health worker if it doesn't settle within a day or two." },
    ],
    seeDoctor: [
      "Chest pain that comes on when you're active and eases with rest",
      "Chest pain that keeps coming back",
      "Burning chest pain several times a week",
    ],
    tellPove: ["Exactly where the pain is and whether it spreads", "When it started and what you were doing", "Any sweating, breathlessness or sickness", "Your age and any heart or blood pressure conditions"],
    faq: [
      { q: "Can Pove tell me if it's my heart?", a: "No, and no phone call can rule out a heart attack. If you have the emergency signs, call 112 or go to hospital now. Pove can help with milder, ongoing chest pain." },
    ],
    related: ["high-blood-pressure-reading", "cough-that-wont-go-away", "stomach-pain"],
    sources: ["World Health Organization (WHO)", "NHS (UK)"],
  },
  {
    slug: "burning-when-urinating",
    title: "Burning when you urinate: causes and what to do",
    short: "Burning when you urinate",
    description: "Burning or pain when passing urine? The common causes, what you can do, and the signs that need a doctor quickly.",
    intro: "Burning when you pass urine is most often a urine infection, especially in women. It's common and treatable, but it shouldn't be ignored, and some signs mean the infection may have spread.",
    emergency: [
      "High fever with shivering",
      "Pain in your back or side, below the ribs",
      "Vomiting and unable to keep fluids down",
      "Confusion, especially in an older person",
    ],
    causes: [
      { name: "Urine infection (UTI)", text: "Burning, needing to go often and urgently, cloudy or strong-smelling urine, low stomach pain." },
      { name: "Sexually transmitted infection", text: "Burning with discharge, itching or sores. Common, and treatable with the right test." },
      { name: "Not drinking enough", text: "Very dark, concentrated urine can sting." },
    ],
    doNow: [
      { title: "Drink plenty of water", text: "Aim for pale urine." },
      { title: "Get a urine test", text: "A simple test at a lab or clinic shows if there's an infection and which treatment will work." },
      { title: "Avoid antibiotics without a doctor", text: "Leftover or shared antibiotics may be the wrong ones and can make infections harder to treat." },
    ],
    seeDoctor: [
      "It doesn't get better within 2 days",
      "You see blood in your urine",
      "You're pregnant, a man, or it's a child",
      "It keeps coming back",
    ],
    tellPove: ["When it started", "Any fever, back pain or blood in the urine", "Any discharge or itching", "If you're pregnant"],
    faq: [
      { q: "Is it embarrassing to ask about this?", a: "Not at all. It's one of the most common health problems. Talking to Pove is private, and you can ask anything." },
    ],
    related: ["stomach-pain", "fever-and-headache", "diarrhoea-and-vomiting"],
    sources: ["World Health Organization (WHO)", "NHS (UK)"],
  },
];

export const SYMPTOM = Object.fromEntries(SYMPTOMS.map((s) => [s.slug, s])) as Record<string, SymptomGuide>;
