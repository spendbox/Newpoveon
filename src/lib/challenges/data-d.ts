import type { Challenge } from "./types";

/** Batch 2, part 1: stroke, cholesterol, swollen legs, type 1 diabetes, underweight, allergies, smoking, sex drive, painful sex, menopause. */
export const dataD: Challenge[] = [
  {
    slug: "stroke", group: "heart", title: "Stroke: recovery or prevention", reviewed: false,
    intro: "A stroke is an emergency, but many strokes can be prevented, and with early treatment and rehabilitation many people recover a great deal.",
    words: ["stroke", "paralysis", "weakness one side", "slurred speech", "face drooping", "mini stroke", "tia", "after stroke", "brain attack"],
    first: [
      "Learn the signs, FAST: Face drooping, Arm or leg weakness, Speech slurred or confused, Time to call 112. Treat it as an emergency even if the signs go away within minutes. That can be a warning stroke.",
      "To prevent a stroke, control blood pressure first, since it is the biggest cause. Also treat diabetes and high cholesterol, stop smoking, cut salt and alcohol, and keep moving.",
      "If someone has had a stroke: take every medicine prescribed (blood pressure, blood thinners such as aspirin, cholesterol tablets), and start rehabilitation early with a physiotherapist and, if speech is affected, a speech therapist.",
    ],
    understand: [
      "Most strokes happen when a blood vessel to the brain is blocked. Others are from bleeding. A scan is needed to tell which, which is why you must not give aspirin or other tablets before a doctor has seen the person.",
      "Treatment given within the first few hours can save brain and reduce disability, so every minute counts.",
      "Recovery is slow and steady. Daily practice of movement and speech, with family help, matters most in the first months.",
      "Low mood after a stroke is very common and treatable. Care for the carer too.",
    ],
    urgent: [
      "Sudden face drooping, weakness or numbness on one side, slurred speech, sudden confusion, loss of sight or a very severe headache: call 112 or go to a hospital now. Note the time the signs started.",
      "While waiting: keep the person lying or sitting safely, and don't give food, drink or tablets. If they are unconscious and breathing, turn them onto their side.",
    ],
    save: [
      "Blood pressure tablets and aspirin are among the cheapest and most effective ways to prevent another stroke. Generics work just as well.",
      "Home exercises taught by a physiotherapist cost little and continue the recovery at home. Ask for a written routine.",
    ],
    tools: ["bp-week", "heart-rewind", "family-watch", "quit-coach"],
    tell: ["The time the signs started and how long they lasted", "Your blood pressure readings and diabetes status", "Every medicine, including blood thinners", "Any past stroke, heart problem or irregular heartbeat"],
    sources: "World Stroke Organization; WHO HEARTS; AHA/ASA stroke guidelines; ESH 2023.",
  },
  {
    slug: "high-cholesterol", group: "heart", title: "High cholesterol", reviewed: false,
    intro: "High cholesterol has no symptoms, but over the years it can block blood vessels. It is found by a simple blood test and is very treatable.",
    words: ["cholesterol", "lipid", "lipids", "fat in blood", "ldl", "statin", "triglycerides", "high fat blood"],
    first: [
      "Get a blood test (a lipid profile). You do not usually need to fast. Ask for your results as numbers and keep them.",
      "Change the food that matters most: cut fried food, fatty meat, and processed snacks and pastries. Eat more beans, vegetables, fish, oats and fruit. Use less palm oil and groundnut oil.",
      "Walk briskly 30 minutes most days, stop smoking, and lose weight if you are overweight. Then recheck in about 3 months.",
    ],
    understand: [
      "LDL is the 'bad' cholesterol that clogs vessels, and HDL is the 'good' one. For many people, total cholesterol under about 200 mg/dL (5.2 mmol/L) and LDL under about 130 mg/dL (3.4 mmol/L) are good. Your own target depends on your risk, and is lower if you have had a heart attack, stroke or diabetes.",
      "Some people have high cholesterol that runs in families. If your cholesterol is very high, or a close relative had a heart attack young, tell your doctor.",
      "Statins are safe, effective tablets that lower heart attack and stroke risk. Your doctor decides if you need one by looking at your whole risk, not only the number.",
      "Don't stop a statin because you feel well. It is working quietly.",
    ],
    urgent: [
      "Chest pain or pressure lasting more than 10 to 15 minutes, or sudden weakness on one side: call 112 or go to a hospital now.",
    ],
    save: [
      "Statins are available as low-cost generics. Ask the pharmacist.",
      "Food changes are free. Get tested once and repeat only when your doctor says, rather than paying for tests that you don't need.",
    ],
    tools: ["lab-explainer", "heart-rewind", "bp-week"],
    tell: ["Your cholesterol numbers and the date", "Whether you have diabetes, high blood pressure or smoke", "Any family history of heart attack or stroke before age 55", "All your medicines"],
    sources: "ESC/EAS dyslipidaemia guidelines 2019; WHO CVD risk chart (Lancet Glob Health 2019).",
  },
  {
    slug: "swollen-legs", group: "heart", title: "Swollen legs or ankles", reviewed: false,
    intro: "Swollen ankles are common and often harmless, but sometimes they are a sign of a heart, kidney or liver problem, or a clot. The pattern tells you which.",
    words: ["swelling", "swollen", "oedema", "edema", "legs swollen", "feet swollen", "ankle swelling", "puffy legs", "big legs"],
    first: [
      "Check whether it is both legs or only one, and whether it goes down overnight or after raising your feet. Compare both calves.",
      "Raise your legs above hip level for 30 minutes a few times a day, walk regularly, and avoid standing or sitting for hours.",
      "Cut back on salt and seasoning cubes. If it persists for more than a week, see a doctor to find the cause.",
    ],
    understand: [
      "Swelling in both feet that is worse by evening and gone by morning is often from standing, heat or a long journey.",
      "Some blood pressure tablets (such as amlodipine and nifedipine) can cause ankle swelling. Don't stop them yourself, but tell your doctor.",
      "Swelling that does not go down, with breathlessness, may be the heart. A puffy face with foamy urine may be the kidneys. Swelling with yellow eyes may be the liver.",
      "In pregnancy, mild foot swelling is normal, but sudden swelling of the face and hands is not.",
      "Don't take water tablets (diuretics) or herbal 'swelling' remedies without advice. They can harm the kidneys.",
    ],
    urgent: [
      "One leg that is swollen, painful, red or warm, especially after a long journey, surgery or bed rest: see a doctor today. It can be a blood clot.",
      "Swelling with breathlessness, chest pain or coughing blood: go to a hospital now.",
      "Swelling of the face and hands in pregnancy, with headache or blurred sight: go to a hospital now.",
    ],
    save: [
      "Raising your legs, walking and cutting salt cost nothing and often fix harmless swelling.",
      "Take previous results with you so tests aren't repeated.",
    ],
    tools: ["bp-week", "lab-explainer"],
    tell: ["Whether one leg or both, and how long", "Blood pressure medicines you take", "Any breathlessness, foamy urine or yellow eyes", "Whether you could be pregnant"],
    sources: "NICE clinical knowledge summary on oedema; WHO guidance on pre-eclampsia.",
  },
  {
    slug: "type-1-diabetes", group: "sugar", title: "Type 1 diabetes, or a child with diabetes", reviewed: false,
    intro: "Type 1 diabetes needs insulin every day for life, but with the right routine, children and adults live full, active lives.",
    words: ["type 1", "child diabetes", "insulin", "juvenile diabetes", "sugar in child", "kid diabetes", "diabetic child", "ketones", "dka"],
    first: [
      "Never skip insulin, even when sick or not eating. Your body cannot make any. Ask your team for a written plan for each day and for sick days.",
      "Check blood sugar as often as your team advises, and know what to do for high and for low readings. Keep sugar or glucose tablets in every bag.",
      "Make sure family, teachers and close friends know the signs of low sugar and what to do. Write them down.",
    ],
    understand: [
      "Low sugar (under 70 mg/dL, 3.9 mmol/L): shaky, sweaty, hungry, pale, irritable or confused. Give 15 to 20 grams of fast sugar (3 to 4 glucose tablets or 150 ml of a sugary drink), recheck in 15 minutes, and repeat if still low.",
      "High sugar over days, with vomiting or stomach pain, can lead to ketoacidosis, a dangerous emergency.",
      "Unopened insulin keeps best in a fridge. Insulin in use can be kept at room temperature, away from sun, for about 4 weeks. A clay pot with wet sand helps keep it cool. Ask your clinic for the details for your insulin.",
      "Rotate injection sites to avoid lumps, and use a new needle each time if you can.",
    ],
    urgent: [
      "Vomiting, stomach pain, fast deep breathing, a fruity smell on the breath, or drowsiness and confusion: go to a hospital now. This can be ketoacidosis.",
      "Low sugar with a fit, or someone who cannot swallow safely: call 112. Do not put food or drink in their mouth.",
    ],
    save: [
      "Never stretch or skip insulin to save money. Tell your diabetes team if you can't afford it, and ask about support programmes for children with diabetes.",
      "Ask how many test strips you really need. A routine can save money without losing safety.",
    ],
    tools: ["lab-explainer"],
    tell: ["Your insulin type and doses", "Your recent sugar readings and any lows", "Any vomiting, thirst or weight loss", "How you store your insulin"],
    sources: "ISPAD guidelines 2022; American Diabetes Association Standards of Care 2025.",
  },
  {
    slug: "underweight", group: "sugar", title: "Underweight or can't gain weight", reviewed: false,
    intro: "Being too thin can come from not eating enough or from an illness. If it is new or you are losing weight without trying, find out why.",
    words: ["thin", "skinny", "weight gain", "gain weight", "too thin", "weight loss", "losing weight", "small body", "malnutrition", "bmi low"],
    first: [
      "Check your BMI. Under 18.5 is underweight. Note whether you have been losing weight without trying, as that matters more than the number.",
      "See a doctor if you are losing weight unexpectedly, or are underweight and have a cough, night sweats, diarrhoea, fever or low mood. Tests for TB, HIV, diabetes, worms and thyroid are simple.",
      "Eat more often: 3 meals and 2 to 3 snacks. Add energy-rich foods: groundnuts, beans, eggs, fish, avocado, milk and a little more oil.",
    ],
    understand: [
      "Common causes: not enough food or poor appetite, worms, TB, HIV, diabetes, an overactive thyroid, stomach problems, depression, and stress.",
      "Strength exercises build muscle, so weight gained is healthy weight.",
      "Eating small meals more often is easier than big meals if your appetite is poor.",
      "Don't use 'weight gain' pills or injections from chemists or roadside sellers. Some contain steroids that cause serious harm.",
    ],
    urgent: [
      "Losing weight without trying (more than 5% in 6 months), with fever, night sweats, a long cough, or persistent diarrhoea: see a doctor within days.",
      "Not able to eat or keep food down for several days: see a doctor today.",
    ],
    save: [
      "Beans, groundnuts, eggs, fish and local oil are cheap sources of energy and protein.",
      "Skip expensive supplements and powders until a doctor has found the cause.",
    ],
    tools: ["morning", "lab-explainer"],
    tell: ["How much weight you've lost, and over what time", "Appetite, diarrhoea, cough, fever or night sweats", "Your mood, and any stress", "Medicines and anything bought without a prescription"],
    sources: "WHO guidance on assessing nutritional status; NICE guidance on malnutrition.",
  },
  {
    slug: "allergies-and-catarrh", group: "breath", title: "Allergies, catarrh or blocked nose", reviewed: false,
    intro: "A runny, blocked or itchy nose, sneezing and itchy eyes are usually allergy. Dust, harmattan and smoke are common triggers, and there is a lot you can do.",
    words: ["catarrh", "allergy", "allergies", "sneezing", "blocked nose", "sinus", "runny nose", "itchy eyes", "dust allergy", "rhinitis", "hay fever", "harmattan"],
    first: [
      "Reduce the triggers: wash bedding weekly in hot water, damp-dust instead of sweeping, keep windows closed during dusty harmattan days, and avoid smoke and strong perfumes.",
      "Rinse the nose with a salt water spray or rinse. It clears allergens and mucus, and it is safe.",
      "An antihistamine tablet taken as the label says, or a steroid nose spray from your doctor or pharmacist, relieves most symptoms. Use the spray daily to work well.",
    ],
    understand: [
      "Allergy symptoms: clear runny nose, sneezing in bursts, itchy eyes and nose, and worse in the morning or with dust. Fever and thick yellow-green mucus point more to infection.",
      "Don't use decongestant nose drops for more than 3 days. They make the blockage worse afterwards.",
      "Antibiotics don't help allergies or colds.",
      "Allergy often goes with asthma and eczema. Wheezing or night coughing needs checking.",
    ],
    urgent: [
      "Swelling of the lips, tongue, face or throat, or trouble breathing after a sting, food or medicine: call 112 now. This can be anaphylaxis.",
      "Facial pain with high fever, or swelling around an eye: see a doctor today.",
    ],
    save: [
      "Salt water rinses and simple dust control cost almost nothing.",
      "Generic antihistamines work as well as the well-known brands.",
    ],
    tools: [],
    tell: ["What sets it off and when it is worst", "Whether you wheeze, cough at night or have eczema", "Medicines you've tried"],
    sources: "ARIA guidelines on allergic rhinitis; NICE clinical knowledge summary.",
  },
  {
    slug: "quit-smoking", group: "breath", title: "Quitting smoking", reviewed: false,
    intro: "Stopping smoking is the best single thing you can do for your health, and it is never too late. Most people need a few tries, and that is normal.",
    words: ["smoking", "cigarette", "cigarettes", "tobacco", "shisha", "stop smoking", "quit", "nicotine", "smoker", "vape"],
    first: [
      "Pick a quit date in the next 2 weeks. Tell family and friends, and throw away cigarettes, lighters and ashtrays.",
      "Get help. Nicotine patches or gum, or a prescribed tablet, roughly double your chance of quitting. Ask a pharmacist or doctor.",
      "Plan for cravings. They peak and pass in 5 to 10 minutes. Drink water, chew gum, walk, or breathe slowly until it passes. The Quit Coach tool helps in the moment.",
    ],
    understand: [
      "Within a year of stopping, your risk of heart attack falls by about half. Within 10 years, your risk of lung cancer is much lower.",
      "Shisha, e-cigarettes and 'light' cigarettes are not safe alternatives.",
      "Slips are not failure. Learn what set it off, and carry on.",
      "Smoke harms those around you, especially children. A smoke-free home protects them at once.",
    ],
    urgent: [
      "Chest pain, coughing blood, or sudden breathlessness: see a doctor today.",
      "A cough that lasts more than 3 weeks in a smoker: see a doctor within days.",
    ],
    save: [
      "Work out what smoking costs you in a month: cigarettes a day multiplied by the price, then by 30. Put that money aside as your reward.",
      "Government and teaching hospitals may offer quit support at lower cost. Ask at the nearest clinic.",
    ],
    tools: ["quit-coach", "calm-kit"],
    tell: ["How many cigarettes you smoke and for how long", "What you have tried before", "Any cough, breathlessness, or chest pain", "Whether you have high blood pressure or diabetes"],
    sources: "WHO tobacco cessation guidance; Cochrane reviews on nicotine replacement; Free et al., Lancet 2011.",
  },
  {
    slug: "low-sex-drive", group: "sexual", title: "Low sex drive", reviewed: false,
    intro: "Wanting sex less than before is very common, in men and women, and usually has a cause you can find and ease. It's rarely a sign that something is wrong with the relationship.",
    words: ["libido", "low libido", "no desire", "not in the mood", "sex drive", "no interest in sex", "bedroom", "sex problem", "cold"],
    first: [
      "Think about the last few months. Stress, tiredness, poor sleep, a new baby, money worries and arguments all lower desire. Sleep and time together help most.",
      "Check your medicines. Some blood pressure tablets, antidepressants and hormonal contraceptives can lower desire. Don't stop them yourself, but tell your doctor, as there are often alternatives.",
      "Talk to your partner without blame. Desire for each other grows with closeness, not pressure.",
    ],
    understand: [
      "Common causes: stress, low mood or anxiety, relationship problems, alcohol, tiredness, pain with sex, erection problems, menopause, breastfeeding, and medical problems such as diabetes, thyroid disease or low testosterone.",
      "Alcohol helps desire at first and harms it over time.",
      "A doctor can check your blood pressure, sugar and thyroid, and for men, sometimes a testosterone level.",
      "Don't buy testosterone or 'libido' injections and herbal mixtures from unlicensed sellers. They can be unsafe.",
    ],
    urgent: [
      "A sudden loss of desire with other new symptoms such as severe tiredness, weight change or low mood: see a doctor within days.",
    ],
    save: [
      "Sleep, exercise and time together are free and work best.",
      "A basic check of blood pressure, sugar and thyroid usually costs less than the pills sold for libido.",
    ],
    tools: ["calm-kit", "sleep-reset", "mood-steps"],
    tell: ["How long it has been a problem, and whether it was ever different", "All your medicines and any 'power' products", "Mood, sleep and stress, and any pain with sex", "For women: periods, breastfeeding or menopause"],
    sources: "NICE clinical knowledge summary on sexual dysfunction; EAU guidelines; International Society for the Study of Women's Sexual Health.",
  },
  {
    slug: "painful-sex", group: "sexual", title: "Painful sex", reviewed: false,
    intro: "Pain during sex is common and treatable, and you don't have to put up with it. Finding the cause usually brings relief.",
    words: ["pain during sex", "dyspareunia", "sex hurts", "painful intercourse", "dry", "vaginal dryness", "bedroom", "sex problem", "painful"],
    first: [
      "Stop if it hurts. Pain makes the body tense, which makes it worse. Go slowly, allow time to relax, and talk to your partner.",
      "Use a water-based lubricant. Dryness is the commonest cause, especially after childbirth, while breastfeeding or around the menopause.",
      "See a doctor, as the cause can often be treated: an infection, a skin condition, a scar, fibroids, endometriosis, or in men a tight foreskin or an infection.",
    ],
    understand: [
      "Burning or pain at the entrance often means dryness, infection or tension. Deep pain may come from the womb, ovaries or pelvis.",
      "Fear of pain can cause the muscles to tighten involuntarily (vaginismus). Gentle guidance and relaxation exercises from a trained clinician help a lot.",
      "In men, pain can come from infection, a tight foreskin, or inflammation of the prostate.",
      "Avoid douching, and harsh herbal washes, steaming or tightening products. They upset the natural balance and can cause infection.",
    ],
    urgent: [
      "Pain with fever, foul discharge or heavy bleeding, or severe lower belly pain: see a doctor today.",
      "Bleeding after sex that keeps happening: see a doctor within days.",
    ],
    save: [
      "Lubricant is cheap and often the first step.",
      "An examination and a simple swab can find infections quickly and are usually low cost.",
    ],
    tools: ["calm-kit"],
    tell: ["Where it hurts, and whether it is at the start or deep inside", "Any discharge, itching, bleeding or fever", "Whether you have had a baby or have gone through menopause", "Whether you or your partner might have an infection"],
    sources: "NICE clinical knowledge summary on dyspareunia; ACOG guidance on painful sex; WHO STI guidance.",
  },
  {
    slug: "menopause", group: "sexual", title: "Menopause", reviewed: false,
    intro: "Menopause is a natural change, not an illness. Hot flushes, poor sleep and mood changes are common, and there are safe ways to feel better.",
    words: ["menopause", "hot flush", "hot flashes", "night sweats", "change of life", "periods stopped", "perimenopause", "women", "old age", "menopausal"],
    first: [
      "Know what is normal. Menopause is confirmed when a woman has had no period for 12 months, usually between 45 and 55. Symptoms can start years before.",
      "Ease hot flushes: dress in layers, keep the bedroom cool, avoid triggers such as alcohol, spicy food and hot drinks, and try slow breathing when one starts.",
      "Protect your bones and heart: weight-bearing exercise such as walking, foods with calcium (milk, fish with bones, beans, greens), sunlight, no smoking, and regular blood pressure checks.",
    ],
    understand: [
      "Common symptoms: hot flushes, night sweats, poor sleep, mood changes, vaginal dryness, and needing to pass urine more often.",
      "Hormone treatment (HRT) is effective for many women, but suits some and not others. A doctor looks at your age, health and family history before advising.",
      "Vaginal dryness responds well to lubricants and low-dose vaginal oestrogen, which is safe for most women.",
      "Low mood, anxiety and poor sleep are common. Don't put up with them, as they can be helped.",
    ],
    urgent: [
      "Any bleeding after you have had no period for 12 months: see a doctor within days. It needs checking.",
      "Very heavy bleeding, chest pain, or low mood with thoughts of self-harm: get help now.",
    ],
    save: [
      "Lifestyle steps, lubricants and exercise are low cost.",
      "Avoid expensive 'hormone balancing' supplements and herbal products. Most have not been shown to work, and some are unsafe.",
    ],
    tools: ["sleep-reset", "calm-kit", "mood-steps"],
    tell: ["Your age and when your last period was", "Which symptoms bother you most", "Any bleeding after periods stopped", "Family history of breast cancer, blood clots or heart disease"],
    sources: "NICE guideline NG23 on menopause; International Menopause Society.",
  },
];
