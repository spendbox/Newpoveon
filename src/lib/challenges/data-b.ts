import type { Challenge } from "./types";

/** Sexual and reproductive health, mind and sleep. */
export const dataB: Challenge[] = [
  {
    slug: "erection-problems", group: "sexual", title: "Erection problems", reviewed: false,
    intro: "Trouble getting or keeping an erection is very common, affects most men at some point, and is usually treatable. It can also be an early warning of other health problems, so it is worth checking.",
    words: ["erectile dysfunction", "ed", "weak erection", "cant perform", "bedroom", "sex problem", "impotence", "manhood", "low libido", "performance"],
    first: [
      "Know that it is common and treatable. Seeing a doctor or pharmacist is a sign of strength, and the conversation is private.",
      "Get checked for blood pressure, diabetes and cholesterol. Erection problems can be the first sign of these, because the same blood vessels are involved.",
      "Look at everyday causes: heavy alcohol, smoking, poor sleep, stress and worry, relationship tension, and certain medicines, including some blood pressure tablets. Tell the doctor, and don't stop any medicine yourself.",
    ],
    understand: [
      "Erections need healthy blood flow, nerves, hormones and a calm mind. A problem in any of these can cause trouble.",
      "Worry about performance makes it worse. This is why talking to your partner helps.",
      "Walking, losing weight, stopping smoking and cutting alcohol often help a lot.",
      "Many treatments exist, including tablets a doctor can prescribe safely, once they have checked your heart and medicines.",
    ],
    urgent: [
      "An erection that lasts more than 4 hours and is painful: go to a hospital now. This is an emergency.",
      "Chest pain, dizziness or breathlessness during sex: stop and get help straight away.",
    ],
    save: [
      "Avoid roadside, WhatsApp and online 'men's power' pills, herbal mixtures and injections. Many contain hidden drugs and are not tested. They can be dangerous, especially with heart tablets or chest-pain medicines called nitrates.",
      "Treating the cause (blood pressure, sugar, weight, alcohol) is cheaper than buying pills again and again.",
    ],
    tools: ["bp-week", "calm-kit", "lab-explainer"],
    tell: ["How long it has been happening and whether it happens every time", "Whether you wake with morning erections", "All your medicines and any herbal or 'power' products", "Any diabetes, blood pressure or heart problems"],
    sources: "European Association of Urology guidelines on sexual and reproductive health; WHO.",
  },
  {
    slug: "premature-ejaculation", group: "sexual", title: "Premature ejaculation", reviewed: false,
    intro: "Finishing sooner than you or your partner would like is the most common sexual problem in men. It is not a sign that something is wrong with you, and it can be improved.",
    words: ["quick", "finish fast", "ejaculating early", "pe", "bedroom", "sex problem", "too fast", "performance", "come early"],
    first: [
      "Talk to your partner. Anxiety makes it worse, and a relaxed partner who knows the plan makes it much better.",
      "Try the start-stop method. Stop stimulation when you feel close, wait until the feeling fades, then restart. Repeat 3 to 4 times. Practice a few times a week for several weeks.",
      "Strengthen your pelvic floor. Squeeze the muscles you'd use to stop urine mid-flow for 3 seconds, relax for 3, and repeat 10 times, 3 times a day.",
    ],
    understand: [
      "Stress, worry about performance, and new relationships are common causes. Sometimes it is physical, such as a prostate problem or thyroid issue.",
      "A condom can reduce sensitivity and help, and it also protects against infection.",
      "Alcohol and drugs don't help. Cutting back usually does.",
      "Treatments exist, including medicines and numbing sprays, that a doctor can prescribe once they know your health and medicines.",
    ],
    urgent: [
      "Pain, blood in the semen or urine, discharge, or sudden erection problems along with it: see a doctor within a few days.",
    ],
    save: [
      "The start-stop method and pelvic floor exercises are free.",
      "Avoid delay sprays and pills from roadside sellers or online shops. They are often not tested and can cause harm.",
    ],
    tools: ["calm-kit"],
    tell: ["Whether it has always happened or only recently", "How long it lasts, and whether it happens with every partner", "Any erection problems, pain or urine symptoms", "Medicines and alcohol or drug use"],
    sources: "International Society for Sexual Medicine guidelines on premature ejaculation; EAU guidelines.",
  },
  {
    slug: "sexually-transmitted-infection", group: "sexual", title: "Worried about an STI, or want testing", reviewed: false,
    intro: "STIs are common, and most can be treated or managed. Many have no symptoms, so testing is the only way to know. Getting tested protects you and your partner.",
    words: ["sti", "std", "gonorrhoea", "gonorrhea", "chlamydia", "syphilis", "discharge", "sexually transmitted", "itching", "unprotected sex", "burning urine", "sore"],
    first: [
      "If it happened in the last 72 hours: go to a hospital or clinic today and ask for HIV post-exposure medicine (PEP). It works best the sooner it starts. Women can also ask for emergency contraception, which works for up to 5 days.",
      "Get tested. A full check includes HIV, syphilis, hepatitis B, chlamydia and gonorrhoea. Tests are private, and many clinics offer them free or cheaply.",
      "Use condoms and avoid sex until you've been treated and your partner has been treated too. Otherwise you can pass it back and forth.",
    ],
    understand: [
      "Signs can include unusual discharge, burning when passing urine, sores or blisters, itching, lower belly pain, or pain in the testicles. Many infections have no signs at all.",
      "Most bacterial STIs (gonorrhoea, chlamydia, syphilis) are cured with antibiotics. The right antibiotic matters, so don't treat it yourself.",
      "Left untreated, some STIs cause infertility, long-term pain, and in pregnancy can harm the baby.",
      "Your partner needs testing too, even if they have no signs.",
    ],
    urgent: [
      "Severe lower belly pain with fever, pain or swelling in a testicle, or a high fever: see a doctor today.",
      "Heavy bleeding, or pain with a missed period (a possible pregnancy outside the womb): hospital now.",
    ],
    save: [
      "Government clinics and many NGOs test and treat STIs, and HIV testing and treatment are free. Start there.",
      "Don't use leftover antibiotics or injections from a chemist without a test. They can hide the infection and make it harder to treat.",
    ],
    tools: [],
    tell: ["When the sex happened and whether you used a condom", "Your symptoms and how long you've had them", "Whether you or your partner have been tested before", "Whether there could be a pregnancy"],
    sources: "WHO guidelines for the management of symptomatic STIs; Nigeria national guidelines on HIV prevention.",
  },
  {
    slug: "hiv", group: "sexual", title: "HIV: living with it, or testing", reviewed: false,
    intro: "With treatment, people living with HIV live long, healthy lives. Testing is simple, private, and the first step to protecting yourself and the people you love.",
    words: ["hiv", "aids", "art", "arv", "antiretroviral", "positive", "test", "viral load", "prep", "pep", "undetectable"],
    first: [
      "Get tested if you've never been, or not in the last year and you could have been exposed. Testing is free at government facilities and many supported clinics, and results are confidential.",
      "If you are HIV positive, start treatment (ART) as soon as possible, and take it every day at the same time. Treatment is free through the national programme.",
      "Get a viral load test about every 6 to 12 months. The goal is an undetectable viral load.",
    ],
    understand: [
      "An undetectable viral load means HIV cannot be passed on through sex. People on effective treatment can have healthy relationships and healthy babies.",
      "A mother living with HIV who takes treatment through pregnancy, birth and breastfeeding can protect her baby very well.",
      "If you are HIV negative but at risk, ask about PrEP, a daily tablet that prevents HIV.",
      "Missing doses lets the virus come back and can make treatment stop working. If you run out or struggle, go to the clinic early.",
    ],
    urgent: [
      "Possible exposure in the last 72 hours: go to a hospital or clinic today for post-exposure treatment (PEP). The sooner the better.",
      "A fever with a cough, severe weight loss, or a persistent bad headache in someone living with HIV: see a doctor within a day.",
    ],
    save: [
      "HIV tests, treatment and viral load tests are free through national programme sites. You should not need to pay for the medicine.",
      "Collect refills on time and ask about a longer supply if travelling or struggling with transport costs.",
    ],
    tools: [],
    tell: ["Your last viral load and CD4 results", "Your medicines and any missed doses", "Any new symptoms, a cough, or night sweats", "Whether you could be pregnant, or are trying for a baby"],
    sources: "WHO consolidated HIV guidelines 2021; UNAIDS 'Undetectable = Untransmittable'; Nigeria national HIV guidelines.",
  },
  {
    slug: "family-planning", group: "sexual", title: "Family planning and contraception", reviewed: false,
    intro: "Choosing when to have children protects your health and your family's finances. There are many safe methods, and the right one depends on your body, your life and your plans.",
    words: ["contraception", "birth control", "pills", "injection", "implant", "iud", "coil", "condom", "avoid pregnancy", "emergency contraception", "family planning", "spacing"],
    first: [
      "Pick a method that fits you. Condoms protect against STIs and pregnancy. The pill is taken daily. The injection lasts 3 months. An implant lasts 3 to 5 years. A copper or hormonal IUD lasts 5 to 10 years. Implants and IUDs are the most reliable.",
      "Talk to a trained nurse or doctor at a primary health centre or family planning clinic. Many offer methods free or at low cost, and the counselling is private.",
      "If you had unprotected sex or a condom burst, emergency contraception works best within 72 hours and still works up to 5 days. Get it as soon as you can.",
    ],
    understand: [
      "Side effects, like changes in your periods or spotting, are common in the first 3 months and usually settle. Tell your clinic if they bother you. Another method may suit you better.",
      "Modern contraception does not cause permanent infertility. Most women can get pregnant again soon after stopping.",
      "Waiting at least 2 years between births is safer for the mother and baby.",
      "Withdrawal and counting days are less reliable than other methods.",
    ],
    urgent: [
      "Severe lower belly pain or dizziness with a missed period: hospital now. This can be a pregnancy outside the womb.",
      "Very heavy bleeding, severe leg pain with swelling, or chest pain or breathlessness while on hormonal contraception: see a doctor today.",
    ],
    save: [
      "Ask at a government primary health centre or an NGO clinic. Many methods are free or cheap there.",
      "Long-acting methods (implant, IUD) cost more up front but are cheaper per year than monthly pills or injections.",
    ],
    tools: [],
    tell: ["Your age and any plans for children", "Any high blood pressure, migraines with aura, or past blood clots", "Whether you are breastfeeding", "Any medicines you take"],
    sources: "WHO Medical Eligibility Criteria for Contraceptive Use 2015; WHO family planning handbook.",
  },
  {
    slug: "trying-to-conceive", group: "sexual", title: "Trying to get pregnant", reviewed: false,
    intro: "Most healthy couples conceive within a year of trying. A few simple steps before and during that time improve the chances and the health of the baby.",
    words: ["fertility", "conceive", "pregnant", "baby", "infertility", "trying for a baby", "ovulation", "cant get pregnant", "pregnancy", "childless"],
    first: [
      "Start folic acid, 400 micrograms a day, before you conceive and for the first 12 weeks. It lowers the chance of serious birth defects. If you have diabetes, sickle cell disease or epilepsy, ask a doctor whether you need a higher dose.",
      "Have sex every 2 to 3 days through the month. You don't need to time it exactly. Your most fertile days are the 5 days before ovulation and the day of ovulation.",
      "Both of you should check your health: blood pressure, sugar, HIV, hepatitis B and your genotypes. Know your genotypes before you conceive.",
    ],
    understand: [
      "About 1 in 3 fertility problems come from the man, 1 in 3 from the woman, and the rest from both or are unexplained. Both partners should be tested.",
      "Smoking, heavy alcohol, being very over- or under-weight, and long-untreated infections can all lower fertility.",
      "See a doctor if you have not conceived after 12 months of trying, or 6 months if the woman is 35 or older. See sooner if periods are very irregular or you know of a problem.",
      "Be careful with herbal 'fertility' mixtures and injections. They can be unsafe and delay proper tests.",
    ],
    urgent: [
      "Severe one-sided lower belly pain or dizziness in early pregnancy: hospital now.",
      "A positive pregnancy test with bleeding and pain: see a doctor today.",
    ],
    save: [
      "A basic fertility check (semen test, blood hormone tests, a scan) usually costs far less than repeated trial treatments.",
      "Avoid expensive packages before the basic tests are done.",
    ],
    tools: ["genotype", "morning"],
    tell: ["How long you've been trying and how regular the periods are", "Past pregnancies, miscarriages or infections", "Both partners' genotypes, if known", "Any diabetes, blood pressure, thyroid problems or medicines"],
    sources: "WHO infertility guidance; NICE guideline CG156 on fertility; WHO folic acid guidance.",
  },
  {
    slug: "pregnancy-care", group: "sexual", title: "Pregnancy care", reviewed: false,
    intro: "Going for antenatal care early, and often, is the best way to keep you and your baby safe.",
    words: ["pregnant", "antenatal", "anc", "expecting", "baby", "delivery", "pregnancy", "maternity", "morning sickness"],
    first: [
      "Start antenatal care as soon as you know you are pregnant, ideally before 12 weeks, and attend all your visits. The WHO recommends at least 8.",
      "Take folic acid and iron as advised. Sleep under an insecticide-treated net every night, and take the malaria prevention tablets given at your clinic. Malaria in pregnancy is dangerous.",
      "Ask for the standard tests: blood pressure, urine, blood count, HIV, syphilis, hepatitis B and your genotype and blood group. Plan to deliver at a health facility with a skilled attendant.",
    ],
    understand: [
      "Don't take any medicine, herbal mixture or injection in pregnancy without asking your nurse or doctor. Some are harmful to the baby.",
      "High blood pressure in pregnancy, called pre-eclampsia, can be serious. Your blood pressure and urine are checked at every visit for this reason.",
      "Eat a variety of foods: beans, fish, eggs, vegetables, fruit. Avoid alcohol and smoking.",
      "Feeling your baby move from about 5 months is a good sign. Know how much your baby usually moves.",
    ],
    urgent: [
      "Go to a hospital now for: any vaginal bleeding, severe headache, blurred sight, swelling of the face or hands, a fit, severe belly pain, fever, water breaking early, or your baby moving much less than usual.",
    ],
    save: [
      "Government primary health centres offer antenatal care at low or no cost. Ask what is free, including malaria prevention.",
      "Registering early at the facility where you plan to deliver can save money and trouble later.",
    ],
    tools: ["genotype", "bp-week"],
    tell: ["The date of your last period", "Any past pregnancy problems, miscarriages or caesareans", "Your genotype and your partner's", "Any medicines or herbs you are using"],
    sources: "WHO recommendations on antenatal care for a positive pregnancy experience 2016; WHO malaria in pregnancy guidance.",
  },
  {
    slug: "painful-or-irregular-periods", group: "sexual", title: "Painful or irregular periods", reviewed: false,
    intro: "Period problems are very common and often treatable. Heavy bleeding in particular can quietly cause anaemia, so it is worth getting checked.",
    words: ["period", "menstrual", "cramps", "heavy period", "missed period", "irregular", "fibroid", "pcos", "painful period", "menstruation", "late period"],
    first: [
      "Track your periods on a calendar or phone: the first day, how many days it lasts, how heavy it is and any pain. This helps the doctor a lot.",
      "For cramps: a warm cloth or hot water bottle on the belly, light walking, and a painkiller as the label says, taken with food. Avoid ibuprofen if you have a stomach ulcer, kidney disease or asthma that it triggers.",
      "If you've missed a period and could be pregnant, take a pregnancy test.",
    ],
    understand: [
      "A usual cycle is every 21 to 35 days, with bleeding for 2 to 7 days.",
      "Heavy bleeding is common with fibroids, which are very common in black women and are not cancer. It can cause tiredness and anaemia.",
      "Irregular periods with acne, extra hair growth or weight gain can be polycystic ovary syndrome (PCOS), which is treatable.",
      "Stress, big weight changes, breastfeeding and the menopause also change periods.",
    ],
    urgent: [
      "Soaking a pad or tampon every hour for 2 or more hours, or feeling faint or very weak: go to a hospital now.",
      "Severe pain with a missed period, or pain with fever and foul discharge: see a doctor today.",
    ],
    save: [
      "A simple blood count and a pelvic scan are usually all that is needed to start. Ask for these before paying for packages.",
      "Many period problems are treated with inexpensive medicines. Avoid costly 'womb cleaning' herbal treatments.",
    ],
    tools: ["morning"],
    tell: ["Dates of your last 3 periods and how heavy they were", "Any pain between periods or during sex", "Whether you could be pregnant, or are using contraception", "Any tiredness, dizziness or looking pale"],
    sources: "NICE guideline NG88 on heavy menstrual bleeding; FIGO guidance on abnormal uterine bleeding.",
  },
  {
    slug: "stress-and-anxiety", group: "mind", title: "Stress and anxiety", reviewed: false,
    intro: "Worry and stress are a normal response to a hard life. When they take over, there are proven ways to bring them down, and help is available.",
    words: ["worry", "panic", "anxious", "tension", "nervous", "overthinking", "stressed", "fear", "palpitation", "tight chest", "restless"],
    first: [
      "Slow your breathing for 2 minutes: breathe in through the nose for 4, out slowly through the mouth for 6. Do this when your body feels wound up.",
      "Write down the worry, then one small step you can take today. Solving one small piece lowers the weight of the whole problem. The Bench tool guides you through this.",
      "Tell one person you trust. Carrying it alone makes everything feel bigger.",
    ],
    understand: [
      "Stress can show up in the body: a racing heart, tight chest, headache, stomach upset, trouble sleeping and feeling on edge.",
      "A panic attack feels terrifying but passes within about 10 to 20 minutes. Slow breathing helps.",
      "Regular walking, sleep, and less caffeine and alcohol bring anxiety down.",
      "If worry is there most days for weeks, or stops you working, sleeping or going out, it is anxiety that deserves treatment. Talking therapy and medicine work well.",
    ],
    urgent: [
      "Thoughts of ending your life or harming yourself: tell someone near you now, stay with them, and call 112 or go to a hospital emergency room.",
      "Chest pain that is new or severe, even if you think it is anxiety: get checked the same day. The heart should always be ruled out first.",
    ],
    save: [
      "Breathing, walking, sleep and talking are free and work.",
      "Many hospitals have a mental health clinic at lower cost than private therapy. Ask at the nearest teaching or general hospital.",
    ],
    tools: ["calm-meter", "calm-kit", "bench"],
    tell: ["How long it has lasted and what sets it off", "How it affects your sleep, work and appetite", "Alcohol, cannabis or other substances", "Any medicines you take"],
    sources: "WHO mhGAP guideline; WHO 'Doing What Matters in Times of Stress' (2020); Balban et al., Cell Rep Med 2023.",
  },
  {
    slug: "low-mood", group: "mind", title: "Low mood or depression", reviewed: false,
    intro: "Depression is a real illness, not weakness, and it is common. With support and treatment, most people get better.",
    words: ["depression", "sad", "sadness", "hopeless", "no joy", "crying", "lonely", "unhappy", "empty", "tired of life", "grief"],
    first: [
      "Tell someone. A friend, a family member, a pastor or imam you trust, or a doctor. You don't have to carry it alone.",
      "Do one small thing each day that you used to enjoy or that matters to you, even if you don't feel like it. This is called behavioural activation, and it is a proven treatment. Mood Steps guides you.",
      "Keep a routine: wake at the same time, eat, get some daylight and walk for 10 minutes.",
    ],
    understand: [
      "Signs lasting two weeks or more: feeling low or empty, losing interest, poor sleep or sleeping too much, tiredness, changes in appetite, feeling worthless or guilty, trouble concentrating.",
      "It can follow loss, illness, money stress, loneliness or having a baby. Sometimes it has no clear cause.",
      "Talking therapy and medicines both work, often best together. A doctor can also check for causes like anaemia or thyroid problems.",
      "Alcohol makes low mood worse over time.",
    ],
    urgent: [
      "Thoughts of ending your life or hurting yourself: tell someone now and stay with them. Call 112, or go to the nearest hospital emergency room. These thoughts are a symptom of the illness, and they can pass with help.",
      "Hearing or seeing things others don't, or not eating or drinking for days: see a doctor today.",
    ],
    save: [
      "Self-help steps, talking and walking are free. Some churches, mosques and community groups offer counselling at no charge.",
      "Public hospitals with a psychiatric or mental health unit are usually far cheaper than private ones.",
    ],
    tools: ["mood-steps", "bench", "calm-kit"],
    tell: ["How long you have felt this way", "Your sleep, appetite and energy", "Any thoughts of self-harm", "Alcohol or drug use, and any medicines"],
    sources: "WHO mhGAP guideline; Richards et al., Lancet 2016 (behavioural activation); Chibanda et al., JAMA 2016 (Friendship Bench).",
  },
  {
    slug: "cant-sleep", group: "mind", title: "Can't sleep", reviewed: false,
    intro: "Poor sleep is very common and very fixable. The best treatment is not a pill. It is a set of habits that retrain your sleep.",
    words: ["insomnia", "sleep", "sleepless", "cant sleep", "waking at night", "tired", "sleeping problem", "restless", "night"],
    first: [
      "Fix your wake-up time and keep it 7 days a week. A steady wake-up time anchors your body clock.",
      "Cut caffeine (tea, coffee, cola, energy drinks) after midday, and avoid screens and big meals for an hour before bed.",
      "If you are awake for more than 20 minutes, get up, sit somewhere dim and do something quiet until you feel sleepy. Don't lie in bed worrying. Use the bed only for sleep.",
    ],
    understand: [
      "Short-term insomnia often follows stress, a change, or illness. It usually settles, unless habits like lying in bed awake lock it in.",
      "CBT for insomnia works better than sleeping pills over time, and its effects last. The Sleep Reset tool follows this method.",
      "Other causes: heat, noise, snoring or breathing pauses (sleep apnoea), pain, an overactive bladder, alcohol, and low mood or anxiety.",
      "Sleeping tablets work briefly and can cause dependence. Don't use them for more than a short time, and never share them.",
    ],
    urgent: [
      "Loud snoring with gasping or choking at night and sleepiness in the day: see a doctor within a few weeks. It may be sleep apnoea.",
      "Insomnia with low mood or thoughts of self-harm: see a doctor soon, or go to emergency if thoughts of ending your life.",
    ],
    save: [
      "Habit changes are free. Avoid buying sleeping tablets or herbal sleep mixtures without advice.",
      "A cheap fan, earplugs or a sleep mask can help more than a pill.",
    ],
    tools: ["sleep-reset", "go-slow", "calm-kit"],
    tell: ["How long it has been a problem, and whether it is falling asleep or staying asleep", "Your caffeine, alcohol and screen use at night", "Snoring, pain or night-time urination", "Any medicines or sleeping tablets you take"],
    sources: "American College of Physicians guideline (Qaseem et al., Ann Intern Med 2016); European Insomnia Guideline 2023.",
  },
];
