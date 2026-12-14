import type { Challenge } from "./types";

/** Batch 2, part 2: burnout, grief, alcohol and drugs, epilepsy, ringing in the ears, constipation and piles, hepatitis B, kidneys, urine infection, prostate. */
export const dataE: Challenge[] = [
  {
    slug: "burnout", group: "mind", title: "Burnout", reviewed: false,
    intro: "Burnout is deep exhaustion from long-term pressure at work or at home. It is not weakness. It is what happens when demands outrun rest, and it can be reversed.",
    words: ["burnout", "burn out", "exhausted", "overworked", "tired of work", "work stress", "fatigue", "drained", "tired", "no energy"],
    first: [
      "Protect your sleep. It is the base of everything. Fix a bedtime and a wake time, and keep the phone out of the bedroom.",
      "Make one real boundary this week, for example no work messages after 8 pm, or one full day off. Say it out loud to someone.",
      "Take small recovery breaks: 5 minutes away from the screen every hour, a proper lunch, and a short walk. Small and regular beats a holiday once a year.",
    ],
    understand: [
      "Signs: constant tiredness, dreading work, feeling cynical or detached, making more mistakes, headaches or stomach trouble, trouble sleeping, and no joy in things.",
      "It builds slowly. The earlier you act the easier it is to recover.",
      "Ask what you can drop, delegate or say no to. You are not required to carry everything.",
      "Tiredness that does not lift can also come from anaemia, thyroid problems, diabetes, sleep apnoea or depression. If it lasts more than 2 weeks, get a check.",
    ],
    urgent: [
      "Thoughts of ending your life or hurting yourself: tell someone near you now and call 112 or go to a hospital emergency room.",
      "Chest pain, fainting or a racing heart: see a doctor today. Don't assume it is stress.",
    ],
    save: [
      "Sleep, breaks, walking and boundaries are free and are the treatment.",
      "Talk to your employer about workload before paying for expensive retreats. Many are not backed by evidence.",
    ],
    tools: ["calm-kit", "bench", "sleep-reset", "mood-steps"],
    tell: ["How long you've felt this way and what changed", "Sleep, appetite and mood", "Alcohol, caffeine or sleeping tablets", "Whether you've had blood tests recently"],
    sources: "WHO ICD-11 burn-out definition; WHO 'Doing What Matters in Times of Stress' (2020).",
  },
  {
    slug: "grief", group: "mind", title: "Grief or loss", reviewed: false,
    intro: "Grief is the natural price of love. It comes in waves, it looks different in everyone, and it softens with time and support.",
    words: ["grief", "bereavement", "lost someone", "death", "mourning", "loss", "widow", "widower", "passed away", "funeral", "sad"],
    first: [
      "Let yourself feel it. Crying, anger, numbness, guilt and even laughter are all normal parts of grief. There is no right way or timetable.",
      "Keep a simple routine: eat, sleep, drink water and get some daylight. Grief is tiring for the body.",
      "Stay connected. Talk about the person with someone who will listen. Faith communities, family and friends are a real strength, so accept help.",
    ],
    understand: [
      "Grief can bring headaches, tiredness, loss of appetite, poor sleep and aches. It is not 'all in the mind'.",
      "Avoid big decisions in the first months, such as selling property or moving, if you can.",
      "Rituals and remembrance, like visiting a grave or sharing stories, can help.",
      "If, after 6 to 12 months, grief is as strong as ever and stops you living your life, a professional can help.",
    ],
    urgent: [
      "Thoughts of ending your life, or of wanting to join the person who died: tell someone now, stay with someone, and call 112 or go to a hospital emergency room.",
      "Not eating, drinking or sleeping for days, or hearing or seeing things: see a doctor today.",
    ],
    save: [
      "Talking, routine and community support are free.",
      "Some hospitals, churches, mosques and charities offer bereavement counselling at no or low cost. Ask.",
    ],
    tools: ["calm-kit", "mood-steps", "bench"],
    tell: ["Who you lost and how long ago", "Sleep, appetite and mood", "Any thoughts of self-harm", "Alcohol or sleeping tablets you are using"],
    sources: "WHO mhGAP guideline; NICE guideline on depression (bereavement); Stroebe & Schut dual-process model of grief.",
  },
  {
    slug: "alcohol-and-drugs", group: "mind", title: "Alcohol or drug use", reviewed: false,
    intro: "If drink, tramadol, codeine syrup, cannabis or other drugs are causing problems, you are not weak and you are not alone. Treatment works, and the first step is being honest with yourself.",
    words: ["alcohol", "drinking", "drunk", "drugs", "tramadol", "codeine", "cannabis", "weed", "addiction", "hard drugs", "substance", "dependence", "sniffing"],
    first: [
      "Ask yourself honestly: Do I drink or use more than I meant to? Have others worried about it? Do I need it to get through the day, or first thing in the morning? Yes to any of these means it is worth getting help.",
      "Don't stop suddenly if you drink heavily every day, or use tramadol or codeine heavily. Stopping suddenly can cause seizures and be dangerous. See a doctor to stop safely.",
      "Tell someone you trust, and plan your next step: a doctor, a counsellor, or a treatment centre. Federal neuropsychiatric hospitals and many general hospitals treat addiction.",
    ],
    understand: [
      "No level of alcohol is completely safe. If you drink, less is better, and having alcohol-free days helps.",
      "Dependence is a health condition that changes the brain. It is not a lack of willpower.",
      "Tramadol and codeine cough syrup misuse is serious. Both can cause seizures and overdose and are habit-forming. Getting them 'for pain' or 'to work harder' can lead to dependence.",
      "Using together with alcohol or other sedatives is especially dangerous.",
    ],
    urgent: [
      "A seizure, severe confusion, hallucinations or severe shaking after stopping: go to a hospital now.",
      "Someone who won't wake, has slow or shallow breathing or blue lips after using: call 112 now.",
      "Thoughts of ending your life: tell someone now and call 112.",
    ],
    save: [
      "Public psychiatric and teaching hospitals are usually far cheaper than private rehabilitation centres. Ask about costs first.",
      "Money spent on alcohol or drugs each week: add it up. It shows what stopping gives back.",
    ],
    tools: ["calm-kit", "bench", "sleep-reset"],
    tell: ["What you use, how much and for how long", "Whether you have tried to cut down", "Any seizures, blackouts or withdrawal when you stop", "Mood, sleep and any other health problems"],
    sources: "WHO mhGAP guideline on substance use; WHO Global Status Report on Alcohol; NICE guidelines on alcohol-use disorders.",
  },
  {
    slug: "epilepsy", group: "mind", title: "Epilepsy or seizures", reviewed: false,
    intro: "Epilepsy is a medical condition of the brain. It is not contagious, it is not a curse or a spirit, and for most people medicine stops the seizures.",
    words: ["epilepsy", "seizure", "seizures", "fits", "fit", "convulsion", "convulsions", "falling sickness", "epileptic"],
    first: [
      "Take your anti-seizure medicine every day at the same time, and never stop it suddenly. Stopping can bring on a dangerous run of seizures. Don't change brands or doses without your doctor.",
      "Keep a seizure diary: date, time, what happened, how long, and what came before it. Take it to every visit.",
      "Reduce triggers: enough sleep, no alcohol, regular meals and not missing doses. Make your home and routine safe: no swimming or bathing alone, avoid open fires and heights, and ask about driving rules.",
    ],
    understand: [
      "With the right medicine, about 7 in 10 people become seizure-free.",
      "Older medicines such as phenobarbital and carbamazepine are low cost and work well for many people.",
      "If you are a woman planning a pregnancy, speak to your doctor first. Don't stop medicine, but some doses and types may need to change, and higher-dose folic acid is advised.",
      "Children with epilepsy can go to school and play. Tell the teacher what to do.",
    ],
    urgent: [
      "A seizure lasting more than 5 minutes, one seizure after another, a first-ever seizure, a seizure in water, an injury, trouble breathing afterwards, or a seizure in pregnancy: call 112 or go to a hospital now.",
      "During a seizure: stay with the person, move hard objects away, cushion the head, time it, and afterwards turn them onto their side. Do not put anything in their mouth, do not hold them down, and do not give drink until fully awake.",
    ],
    save: [
      "Ask for generic anti-seizure medicine, and for a larger supply when you can, so you never run out.",
      "A missed dose or running out can cause a seizure, which costs far more than the tablets.",
    ],
    tools: ["sleep-reset"],
    tell: ["How often seizures happen, and what they look like", "Your medicines, doses and any missed doses", "Any triggers you've noticed", "Whether you could be pregnant, or are planning to be"],
    sources: "WHO mhGAP guideline on epilepsy; ILAE guidance; NICE guideline NG217.",
  },
  {
    slug: "ringing-in-ears", group: "pain", title: "Ringing in the ears", reviewed: false,
    intro: "Ringing, buzzing or hissing in the ears (tinnitus) is very common. It is usually harmless, and there are proven ways to make it bother you much less.",
    words: ["tinnitus", "ringing", "buzzing", "hissing", "noise in ear", "ear noise", "hearing", "ear", "ears"],
    first: [
      "See a doctor or nurse to check your ears (for wax or infection), your blood pressure and your hearing, especially if the ringing is new or only in one ear.",
      "Don't fight the sound. Quiet makes it louder. Use gentle background sound such as a fan, soft music or nature sounds, especially at night.",
      "Try the proven approach: CBT for tinnitus, which teaches you to shift attention away from the sound and calm your body. The Tinnitus Relief tool follows it.",
    ],
    understand: [
      "Common causes: loud noise exposure, ear wax, hearing loss with age, high blood pressure, ear infection, stress, and some medicines.",
      "Ask your doctor about your medicines. Some, including certain antibiotics, water tablets, high-dose aspirin and quinine, can cause ringing. Don't stop any yourself.",
      "Protect your hearing: keep headphone volume below 60%, and use ear protection around loud noise.",
      "Stress, poor sleep and caffeine can make it louder.",
    ],
    urgent: [
      "Sudden hearing loss in one ear, with or without ringing: see a doctor the same day. Treatment works best within the first days.",
      "Ringing with dizziness, facial weakness or a severe headache, a pulsing sound in time with your heartbeat, or ringing after a head injury: see a doctor today.",
    ],
    save: [
      "Sound enrichment, relaxation and CBT cost little. Avoid costly 'tinnitus cures', supplements and drops. None has been proven to work.",
      "A basic hearing test is inexpensive and finds the cause in many people.",
    ],
    tools: ["tinnitus", "sleep-reset", "calm-kit"],
    tell: ["Which ear, and whether it is constant or comes and goes", "Any hearing loss, dizziness or ear discharge", "Medicines you take", "Exposure to loud noise"],
    sources: "NICE guideline NG155 on tinnitus; Cochrane review of CBT for tinnitus (Fuller et al. 2020).",
  },
  {
    slug: "constipation-and-piles", group: "stomach", title: "Constipation or piles", reviewed: false,
    intro: "Hard, difficult stools and the swollen veins called piles (haemorrhoids) are very common. They are usually fixed by food, water and toilet habits.",
    words: ["constipation", "piles", "haemorrhoids", "hemorrhoids", "hard stool", "cant poo", "toilet", "straining", "bleeding when pooping", "belle", "belly"],
    first: [
      "Eat more fibre: vegetables, fruit, beans, whole grains, and fewer refined foods. Add fibre slowly.",
      "Drink 6 to 8 glasses of water a day, and walk every day. Movement helps the bowel work.",
      "Go when you feel the urge, and don't sit for long or strain. Sit with your feet on a small stool, with knees above hips. Aim for a regular time, such as after breakfast.",
    ],
    understand: [
      "Piles are swollen veins around the anus, caused by straining and long toilet sits. They cause itching, a lump, and bright red blood on the paper or in the bowl.",
      "Warm water baths for 10 to 15 minutes ease the pain and swelling.",
      "Don't use strong laxatives or herbal purgatives regularly. They can damage the bowel and cause dependence.",
      "Some medicines (certain painkillers, iron tablets, some blood pressure tablets) cause constipation. Ask about alternatives.",
    ],
    urgent: [
      "Black or tarry stool, blood mixed through the stool, or a change in bowel habit lasting more than 3 weeks: see a doctor within days, especially over 45 or with weight loss.",
      "Severe belly pain with vomiting, a swollen belly, and no stool or wind: go to a hospital now.",
      "A very painful hard lump at the anus: see a doctor within a day or two.",
    ],
    save: [
      "Vegetables, beans, fruit, water and walking cost far less than laxatives and treatments.",
      "Piles often settle by themselves with simple care. See a doctor if they bleed often or don't improve.",
    ],
    tools: ["morning"],
    tell: ["How long you've had it and how often you go", "Any blood, pain or weight loss", "Medicines you take, including painkillers and iron", "What you eat and drink"],
    sources: "NICE clinical knowledge summaries on constipation and haemorrhoids; World Gastroenterology Organisation guidance.",
  },
  {
    slug: "hepatitis-b", group: "stomach", title: "Hepatitis B", reviewed: false,
    intro: "Hepatitis B is a liver infection that is common in Nigeria. Most people feel well for years, so testing matters. It can be managed, and it can be prevented with a vaccine.",
    words: ["hepatitis", "hep b", "hbv", "liver", "hbsag", "jaundice", "yellow eyes", "liver disease", "liver infection"],
    first: [
      "Get tested for hepatitis B (the HBsAg test), especially if you have never been tested, are pregnant, or have a family member with it. Many people carry it without knowing.",
      "If you are not infected and not vaccinated, get the vaccine. It is a series of 3 doses and protects for life. Everyone in the household of an infected person should be vaccinated.",
      "If you have hepatitis B, see a doctor regularly. Liver blood tests and an ultrasound every 6 to 12 months show if treatment is needed.",
    ],
    understand: [
      "It spreads through blood and body fluids: from mother to baby at birth, unprotected sex, sharing razors, needles, toothbrushes or clippers, and unsafe injections or cutting. It does not spread by hugging, sharing food or sitting together.",
      "Babies born to mothers with hepatitis B need the vaccine within 24 hours of birth. This prevents most infections.",
      "Avoid alcohol and herbal liver 'cures'. Some herbs damage the liver.",
      "Some people need daily antiviral tablets to protect their liver. A doctor decides this using blood tests.",
    ],
    urgent: [
      "Yellow eyes or skin, dark urine, vomiting blood, a swollen belly, confusion or extreme sleepiness: go to a hospital now.",
      "Severe tiredness, nausea and pain under the right ribs with yellow eyes: see a doctor today.",
    ],
    save: [
      "Get the vaccine for your family. It is much cheaper than treating liver disease.",
      "Ask about low-cost testing at government hospitals and public health campaigns.",
      "Don't pay for herbal 'liver clearing' products. They don't clear the virus.",
    ],
    tools: ["lab-explainer"],
    tell: ["Your test results and dates", "Whether you are pregnant, or have a baby", "Alcohol use and any herbal products", "Family history of liver disease or liver cancer"],
    sources: "WHO guidelines on hepatitis B 2024; WHO hepatitis B fact sheet.",
  },
  {
    slug: "kidney-problems", group: "stomach", title: "Kidney problems", reviewed: false,
    intro: "Kidney disease usually causes no symptoms until it is advanced. Found early, it can often be slowed or even stopped.",
    words: ["kidney", "kidneys", "renal", "kidney failure", "dialysis", "creatinine", "egfr", "protein in urine", "ckd", "foamy urine", "kidney disease"],
    first: [
      "If you have high blood pressure, diabetes, sickle cell disease, or a family history of kidney disease, get tested once a year: a urine test for protein and a blood test (creatinine and eGFR).",
      "Protect your kidneys: keep your blood pressure below the target your doctor sets (often under 130/80), and keep blood sugar well controlled if you have diabetes.",
      "Avoid kidney-harming habits: painkillers such as ibuprofen and diclofenac, herbal mixtures with unknown ingredients, and skin-lightening products.",
    ],
    understand: [
      "Early signs may be none. Later: swelling of the legs or face, foamy urine, passing less urine, tiredness, itching, nausea, breathlessness.",
      "Treating the cause (blood pressure, diabetes) slows the damage. Some medicines protect the kidneys, so ask your doctor.",
      "Drink enough water, but don't force huge amounts. Follow your doctor's advice if the kidneys are weak.",
      "If kidney disease becomes advanced, treatments such as dialysis or a transplant exist, so early care matters.",
    ],
    urgent: [
      "Very little or no urine, severe swelling, breathlessness, confusion, vomiting that won't stop, or chest pain: go to a hospital now.",
      "New foamy urine with swelling, or blood in the urine: see a doctor within days.",
    ],
    save: [
      "Treating blood pressure and sugar early is cheap compared with dialysis.",
      "Ask your doctor which medicines are safe for your kidneys, and avoid buying painkillers over the counter.",
    ],
    tools: ["lab-explainer", "bp-week"],
    tell: ["Your recent creatinine, eGFR and urine tests", "Your blood pressure and sugar", "Every medicine and herbal product", "Family history of kidney disease, and any sickle cell"],
    sources: "KDIGO 2024 clinical practice guideline on CKD; WHO guidance on chronic kidney disease.",
  },
  {
    slug: "urine-infection", group: "stomach", title: "Burning or frequent urine (UTI)", reviewed: false,
    intro: "Burning when passing urine, going often, and strong-smelling urine are usually a urine infection. It is very common, especially in women, and easy to treat once confirmed.",
    words: ["uti", "urine infection", "burning urine", "pepper", "pain when urinating", "frequent urination", "peeing often", "pee", "urine", "cystitis", "urinate", "kidney infection"],
    first: [
      "Drink plenty of water and don't hold your urine in.",
      "Get a urine test (urinalysis, and culture if possible) before taking an antibiotic, so you get the right one. Ask a doctor or pharmacist.",
      "Take the full course exactly as prescribed, even when you feel better. Don't use leftover antibiotics.",
    ],
    understand: [
      "In women, urinating after sex, wiping front to back, and avoiding harsh washes and douching help prevent infections.",
      "Men and children with urine symptoms should always see a doctor, because it is less common and may have a cause that needs checking.",
      "Diabetes makes urine infections more likely. If you pass a lot of urine and are very thirsty, check your sugar.",
      "Burning with a discharge may be an STI rather than a urine infection, and needs a different test.",
    ],
    urgent: [
      "Fever, shaking chills, vomiting, or pain in the side or back: see a doctor today. This can be a kidney infection.",
      "Unable to pass urine, blood in the urine, or a urine infection in pregnancy: see a doctor today.",
    ],
    save: [
      "A urine test costs far less than repeated wrong treatments.",
      "Don't buy antibiotics without a test. Using the wrong one wastes money and makes future infections harder to treat.",
    ],
    tools: ["lab-explainer"],
    tell: ["How long you've had the symptoms", "Any fever, back pain or blood in the urine", "Whether you are pregnant, or have diabetes", "Any discharge, and any antibiotics you took recently"],
    sources: "WHO antibiotic guidance (AWaRe); NICE guideline NG109 on urinary tract infection (lower).",
  },
  {
    slug: "enlarged-prostate", group: "sexual", title: "Men's urine problems (prostate)", reviewed: false,
    intro: "A weak stream, getting up to pass urine at night, and dribbling are very common in men over 45. Often it is a harmless enlarged prostate, but it should be checked.",
    words: ["prostate", "weak stream", "dribbling", "getting up at night", "men's health", "psa", "urinating at night", "enlarged prostate", "old man", "bph", "nocturia"],
    first: [
      "See a doctor for a check. It usually includes questions, a urine test, a blood test, and an examination. The doctor may discuss a PSA blood test, with its pros and cons.",
      "Cut back on drinks in the evening, and on caffeine and alcohol. Pass urine before you go to bed.",
      "Avoid cold and decongestant tablets, which can make passing urine harder, until you have asked a pharmacist or doctor.",
    ],
    understand: [
      "The prostate grows with age. It can squeeze the urine tube, giving a slow stream, a feeling of not emptying, urgency and night-time trips.",
      "Prostate cancer is common in black men and runs in families. Men over 45, or over 40 with a father or brother who had it, should discuss testing.",
      "Medicines can shrink or relax the prostate, and surgery is an option for some. A doctor decides.",
      "Herbal 'prostate' remedies are unproven, and may delay a proper check.",
    ],
    urgent: [
      "Unable to pass urine at all, or a painful full bladder: go to a hospital now. This is an emergency.",
      "Fever with urine symptoms, blood in the urine, or new bone or back pain: see a doctor today.",
    ],
    save: [
      "Early testing costs far less than emergency care for blocked urine.",
      "Ask about generic prostate medicines, which are available at low cost.",
    ],
    tools: ["lab-explainer"],
    tell: ["How long, and how often you get up at night", "Any blood in the urine, pain or fever", "Family history of prostate cancer", "All medicines, including cold tablets"],
    sources: "European Association of Urology guidelines on male lower urinary tract symptoms and prostate cancer; WHO.",
  },
];
