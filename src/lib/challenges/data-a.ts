import type { Challenge } from "./types";

/** Heart and blood pressure, diabetes and weight, breathing. */
export const dataA: Challenge[] = [
  {
    slug: "blood-pressure-wont-come-down", group: "heart", title: "Blood pressure that won't come down", reviewed: false,
    intro: "You take your tablets, but the numbers are still high. This is common, and there is usually a reason that can be fixed.",
    words: ["uncontrolled hypertension", "high bp", "htn", "bp high", "pressure", "hypertension not controlled", "bp wont drop", "resistant"],
    first: [
      "Measure it properly. Sit quietly for 5 minutes, back supported, feet flat, arm resting at heart level. Use an upper-arm cuff, not a wrist one. Take 2 readings in the morning and 2 in the evening for 7 days.",
      "Write the numbers down. Your doctor needs the 7-day average, not a single reading.",
      "Book a medicine review. If your home average stays at 135/85 or above, your treatment probably needs adjusting. That is your doctor's decision, so don't change tablets yourself.",
    ],
    understand: [
      "Missed doses, or running out before the refill, are the most common reason.",
      "Too much salt, especially from seasoning cubes, instant noodles, and salted or smoked fish.",
      "A cuff that is the wrong size, or a wrist monitor, can read too high or too low.",
      "Some things raise blood pressure: painkillers like diclofenac and ibuprofen, some cold and decongestant tablets, herbal mixtures, heavy drinking and poor sleep.",
      "Sometimes the dose or the type of tablet is not enough yet. Many people need two or three medicines working together.",
    ],
    urgent: [
      "A reading of 180/120 or higher together with a bad headache, chest pain, trouble breathing, confusion, blurred sight or weakness on one side: go to a hospital now or call 112.",
      "A reading of 180/120 or higher with no symptoms: rest for 5 minutes and measure again. If it is still that high, see a doctor the same day.",
    ],
    save: [
      "Ask the pharmacist for the generic version of the same medicine. It has the same active ingredient and often costs much less.",
      "Ask your doctor whether a once-a-day tablet, or a combination tablet, would suit you. Fewer tablets can cost less and are easier to remember.",
      "Never stop, skip or split tablets to save money. Tell your doctor if you can't afford them. There is usually a cheaper option.",
    ],
    tools: ["bp-week", "heart-rewind", "family-watch"],
    tell: ["Your 7-day home average", "The name and dose of every tablet, and any doses you miss", "Painkillers, herbal mixtures and anything else you take", "Headaches, swelling in your legs, or feeling tired"],
    sources: "European Society of Hypertension 2023 guidelines; WHO HEARTS technical package.",
  },
  {
    slug: "high-blood-pressure-new", group: "heart", title: "High blood pressure (just found)", reviewed: false,
    intro: "A high reading is a warning, not a verdict. Most people feel completely well, which is why it is called the silent killer. Found early, it can be controlled.",
    words: ["hypertension", "htn", "high bp", "bp", "pressure high", "newly diagnosed", "first time"],
    first: [
      "Confirm it. One high reading is not enough. Measure at home morning and evening for 7 days (BP Week does this for you) and see a doctor with the numbers.",
      "Start the lifestyle steps now: less salt, a 30-minute brisk walk most days, cut back on alcohol, and lose weight if you are overweight.",
      "See a doctor within a few weeks. Most people need tablets as well. They are usually taken for life and they work best when taken every day.",
    ],
    understand: [
      "A normal reading is below 120/80. High blood pressure is 140/90 or above in the clinic, or 135/85 or above at home, on repeated readings.",
      "It rarely causes symptoms until it has damaged the heart, brain, kidneys or eyes, so measuring is the only way to know.",
      "It is common in Nigeria and often starts earlier in black adults, so regular checks matter more.",
      "Lowering your top number by just 10 points cuts the risk of stroke by about a quarter.",
    ],
    urgent: [
      "180/120 or higher with a bad headache, chest pain, trouble breathing, confusion or blurred sight: hospital now, or call 112.",
      "Sudden face drooping, arm weakness or slurred speech: call 112. This is a stroke.",
    ],
    save: [
      "Lifestyle changes cost almost nothing and can lower pressure by as much as a tablet.",
      "A home monitor is a one-time cost that saves many clinic visits. Choose an upper-arm cuff.",
      "Ask for generic tablets, and don't buy herbal products that claim to cure blood pressure. None has been shown to replace treatment.",
    ],
    tools: ["bp-week", "heart-rewind"],
    tell: ["Your home readings and the dates", "Any family history of high blood pressure, stroke, diabetes or kidney disease", "Whether you smoke or drink alcohol", "Any other medicines or herbs you take"],
    sources: "ESH 2023 hypertension guidelines; WHO guideline on pharmacological treatment of hypertension 2021.",
  },
  {
    slug: "heart-disease", group: "heart", title: "Heart disease or a past heart attack", reviewed: false,
    intro: "After a heart problem, daily habits and the right tablets protect you from a second one. Most people go on to live full lives.",
    words: ["heart attack", "cardiac", "angina", "heart failure", "heart problem", "stent", "bypass", "chest", "palpitations"],
    first: [
      "Take every heart tablet your doctor prescribed, every day, even when you feel well. Don't stop any of them on your own.",
      "Keep your clinic appointments and your blood tests. Ask what your blood pressure, cholesterol and sugar targets are.",
      "Learn your warning signs and have a plan: who takes you to hospital, and how.",
    ],
    understand: [
      "Heart attacks happen when a blood vessel to the heart is blocked. Medicines, healthy food and walking keep the vessels open.",
      "Walking a little more each week helps, once your doctor says it is safe. Stop and rest if you get chest pain or breathlessness.",
      "Stopping smoking is the most powerful thing you can do. Within a year of quitting, your risk drops sharply.",
      "Swollen ankles, breathlessness when lying flat, or a sudden rise in weight can mean the heart is struggling. Tell your doctor.",
    ],
    urgent: [
      "Chest pain, pressure or heaviness lasting more than 10 to 15 minutes, or spreading to the arm, jaw or back, especially with cold sweat, sickness or breathlessness: call 112 or go to a hospital now. Don't drive yourself.",
      "Fainting, a very fast or uneven heartbeat, or sudden severe breathlessness: go to a hospital now.",
    ],
    save: [
      "Ask which tablets are generic. Many heart medicines (aspirin, statins, blood pressure tablets) have low-cost generics.",
      "Ask your doctor which medicines matter most, and whether any can be combined into one tablet.",
      "Don't skip tablets to save money. A second heart attack costs far more.",
    ],
    tools: ["bp-week", "heart-rewind", "family-watch", "quit-coach"],
    tell: ["When the heart problem was found and what was done", "Every medicine, with doses, and any you've missed", "Any chest pain, breathlessness or swelling since your last visit"],
    sources: "WHO guidelines on secondary prevention of cardiovascular disease; ESC guidelines.",
  },
  {
    slug: "type-2-diabetes", group: "sugar", title: "Diabetes", reviewed: false,
    intro: "Diabetes is serious but very manageable. Good control protects your eyes, kidneys, feet and heart, and the steps are the same each day.",
    words: ["sugar", "type 2", "type two", "dm", "high sugar", "blood sugar", "diabetic", "insulin", "glucose"],
    first: [
      "Know your numbers. Many people are advised to aim for a fasting sugar of about 80 to 130 mg/dL (4.4 to 7.2 mmol/L) and an HbA1c of about 7% (53 mmol/mol) or lower. Your doctor sets your own target.",
      "Take your tablets or insulin as prescribed, every day. Don't stop because you feel well.",
      "Get your yearly checks: HbA1c, kidney test (urine and blood), eye check and a foot check. These catch damage early.",
    ],
    understand: [
      "Walking 30 minutes after meals lowers blood sugar. Half your plate vegetables, a quarter protein and a quarter starch, with smaller portions of swallow, rice and yam, helps.",
      "Sugary drinks, zobo with sugar, malt drinks and fruit juice raise sugar fast. Water is best.",
      "Check your feet every day for cuts, blisters or colour changes. Wear closed shoes and never walk barefoot.",
      "Don't believe anyone who says diabetes can be cured by a herbal mixture. Stopping medicines can be dangerous.",
    ],
    urgent: [
      "Very thirsty, passing lots of urine, vomiting, stomach pain, fast breathing, or drowsy and confused: hospital now. This can be a dangerous high sugar.",
      "Shaky, sweaty, confused or faint: this is low sugar. Take 3 to 4 glucose tablets or a sugary drink (about 150 ml), recheck in 15 minutes, and get help if it doesn't clear.",
      "A foot sore that is not healing, turns black, is hot and swollen, or smells: see a doctor today.",
    ],
    save: [
      "Metformin and several other diabetes tablets are available as low-cost generics. Ask your pharmacist.",
      "If insulin is hard to afford, tell your doctor. Never skip or stretch doses to save money. There may be an option that costs less.",
      "You usually don't need to test every day. Ask your doctor how often you should test, to save on strips.",
    ],
    tools: ["lab-explainer", "bp-week", "family-watch"],
    tell: ["Your recent sugar readings or HbA1c", "All your diabetes medicines and doses", "Any numbness, tingling, blurred sight or foot sores", "Any episodes of low sugar"],
    sources: "American Diabetes Association Standards of Care 2025; WHO guidance on diabetes management.",
  },
  {
    slug: "prediabetes", group: "sugar", title: "Prediabetes or high blood sugar", reviewed: false,
    intro: "Your sugar is higher than normal, but not yet diabetes. This is the best moment to act, because many people bring it back to normal.",
    words: ["sugar", "pre diabetes", "borderline diabetes", "high sugar", "glucose", "hba1c", "diabetes risk", "insulin resistance"],
    first: [
      "Get the right test. Prediabetes means a fasting sugar of 100 to 125 mg/dL (5.6 to 6.9 mmol/L) or an HbA1c of 5.7% to 6.4%. A single result should be repeated.",
      "Aim to lose 5 to 7% of your body weight if you are overweight. For an 80 kg person that is 4 to 6 kg. In large studies this cut the chance of developing diabetes by more than half.",
      "Walk briskly for 30 minutes on most days, 150 minutes a week in total.",
    ],
    understand: [
      "Prediabetes usually has no symptoms. It is found only by testing.",
      "Without changes, many people with prediabetes develop type 2 diabetes within a few years. With changes, many return to normal.",
      "Cut sugary drinks, cut back on white bread, large portions of swallow and rice, and fried snacks. Add vegetables, beans and fish.",
      "Poor sleep and stress also raise sugar. Aim for 7 hours of sleep.",
    ],
    urgent: [
      "Extreme thirst, lots of urine, weight loss without trying, blurred sight or very frequent infections: see a doctor within a day or two. You may already have diabetes.",
    ],
    save: [
      "Lifestyle change is the main treatment and it costs very little.",
      "Test once a year, or as your doctor advises. Paying for one test now is far cheaper than treating diabetes later.",
    ],
    tools: ["lab-explainer", "heart-rewind", "morning"],
    tell: ["Your test results with dates", "Your weight, and how it has changed", "Family history of diabetes", "Whether you have high blood pressure or high cholesterol"],
    sources: "American Diabetes Association Standards of Care 2025; Diabetes Prevention Program (NEJM 2002).",
  },
  {
    slug: "overweight", group: "sugar", title: "Overweight or obesity", reviewed: false,
    intro: "Losing even a little weight lowers your blood pressure, blood sugar and joint pain. Slow, steady changes work better than strict diets.",
    words: ["weight", "fat", "belly", "big stomach", "obese", "lose weight", "bmi", "tummy", "weight loss"],
    first: [
      "Know your starting point. Overweight is a BMI of 25 or more, and obesity is 30 or more. A waist over 94 cm for men or 80 cm for women also raises risk.",
      "Aim for small steps: lose about half a kilo a week, or 5 to 10% of your weight over 6 months.",
      "Change two things first: swap sugary drinks for water, and cut your portion of swallow, rice or yam by one third and fill the plate with vegetables.",
    ],
    understand: [
      "Weight comes from what we eat, how much we move, how we sleep and our stress. Genes play a part too, so it isn't about willpower alone.",
      "Fried snacks, soft drinks, alcohol and large starchy portions are the biggest sources of extra calories.",
      "Walk 30 minutes on most days. Take the stairs, and walk after meals.",
      "Fast diets, 'weight loss' teas and slimming pills are often unsafe. Many contain hidden drugs.",
    ],
    urgent: [
      "Chest pain, breathlessness, or swelling of both legs: see a doctor today.",
      "Rapid, unexplained weight gain, or weight loss without trying: see a doctor within a few days.",
    ],
    save: [
      "Walking, home exercise and cooking at home cost far less than gyms and diet products.",
      "Skip supplements and teas that promise quick weight loss. They waste money and can harm you.",
    ],
    tools: ["morning", "heart-rewind", "calm-kit"],
    tell: ["Your weight and height, and how your weight has changed", "Other conditions: blood pressure, diabetes, joint pain, snoring", "What you have already tried"],
    sources: "WHO obesity guidance; NICE guideline CG189; IDF ethnic-specific waist thresholds for sub-Saharan Africa.",
  },
  {
    slug: "asthma", group: "breath", title: "Asthma", reviewed: false,
    intro: "Asthma can be kept under control so you can live normally. The key is the right inhaler, used the right way, and knowing what sets it off.",
    words: ["wheezing", "wheeze", "inhaler", "breathless", "short of breath", "tight chest", "cough at night", "dust"],
    first: [
      "Know your two inhalers. The reliever (often blue) opens the airways quickly. The preventer (often brown, red or orange) is taken every day, even when you feel well, to stop attacks.",
      "Carry your reliever everywhere. Check your technique with a pharmacist or nurse. A spacer helps get the medicine into the lungs.",
      "Spot and avoid your triggers: dust, mosquito coil smoke, firewood and charcoal smoke, cigarette smoke, harmattan dust, strong perfumes, cold air and colds.",
    ],
    understand: [
      "If you need your reliever more than 2 or 3 times a week, or wake at night coughing or wheezing, your asthma isn't well controlled. See a doctor.",
      "Rinse your mouth after using a steroid preventer inhaler.",
      "Don't use mosquito coils indoors. Use a net instead.",
      "Asthma in children is common. A child who coughs at night or when running may have asthma, so get them checked.",
    ],
    urgent: [
      "Struggling to speak a full sentence, blue or grey lips, a reliever that isn't helping, or needing it more often than every 4 hours: this is an asthma attack. Call 112 or go to a hospital now.",
      "While getting help: sit upright, loosen tight clothes and stay calm. If you have a reliever and a spacer, take 1 puff every 30 to 60 seconds, up to 10 puffs.",
    ],
    save: [
      "Ask for a generic salbutamol reliever. It is the same medicine for less money.",
      "Taking your preventer daily means fewer attacks and fewer expensive emergency visits.",
      "Using a spacer makes each puff work better, so inhalers last longer.",
    ],
    tools: ["calm-kit"],
    tell: ["How often you use your reliever each week", "Night-time cough or wheeze", "Your triggers", "All inhalers, with how you use them"],
    sources: "Global Initiative for Asthma (GINA) 2024; Asthma UK guidance on asthma attacks.",
  },
  {
    slug: "cough-wont-go-away", group: "breath", title: "A cough that won't go away", reviewed: false,
    intro: "A cough lasting more than 2 weeks needs checking. Often the cause is simple, but one cause, TB, is serious, and it is curable if found early.",
    words: ["cough", "tb", "tuberculosis", "chronic cough", "coughing", "catarrh", "night sweats", "chest"],
    first: [
      "Get a TB test. Ask for a sputum test (GeneXpert) at a government TB (DOTS) centre. TB testing and treatment are free in Nigeria.",
      "Cover your mouth when you cough, open the windows, and sleep in a room with fresh air until you know the result.",
      "If TB is negative, see a doctor to look for other causes such as asthma, reflux, smoking or a medicine.",
    ],
    understand: [
      "TB signs: a cough for more than 2 weeks, fever, night sweats, weight loss and tiredness. It can spread to people close to you.",
      "Other causes: asthma, acid reflux, post-nasal drip, smoking, dust, a past chest infection, or a side effect of some blood pressure tablets (ACE inhibitors such as lisinopril or enalapril).",
      "TB is curable with 6 months of tablets. The tablets must be taken every day for the full course, even once you feel better.",
      "People with HIV or diabetes are more likely to get TB, so a long cough matters more for them.",
    ],
    urgent: [
      "Coughing up blood, or breathlessness at rest: go to a hospital now.",
      "A cough with fever, night sweats and weight loss: see a doctor within a day or two, and get the TB test.",
    ],
    save: [
      "TB tests and treatment at government DOTS centres are free. Don't pay for a private test before trying these.",
      "Don't buy cough syrups for weeks. They treat the symptom, not the cause.",
    ],
    tools: ["quit-coach"],
    tell: ["How long you have been coughing", "Any blood, fever, night sweats or weight loss", "Whether you smoke or live with someone who has TB", "Any blood pressure tablets you take"],
    sources: "WHO TB guidelines; Nigeria National TB Programme; NICE guidance on persistent cough.",
  },
];
