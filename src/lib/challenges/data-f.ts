import type { Challenge } from "./types";

/** Batch 2, part 3: children, malaria, vaccines, access to care, skin, eyes, teeth. */
export const dataF: Challenge[] = [
  {
    slug: "child-often-sick", group: "family", title: "A child who is often sick", reviewed: false,
    intro: "Young children catch many infections, and most are mild. A few steps cut how often they get sick, and knowing the danger signs tells you when not to wait.",
    words: ["child", "baby", "toddler", "kids", "sick child", "child fever", "baby sick", "child cough", "frequent illness", "my baby", "children"],
    first: [
      "Keep vaccines up to date, wash hands with soap before eating and after the toilet, use clean drinking water, and have the child sleep under an insecticide-treated net every night.",
      "Breastfeed exclusively for the first 6 months, and keep breastfeeding with other foods up to 2 years or beyond. It protects against many infections.",
      "When a child is sick, keep feeding and giving fluids. For diarrhoea, give ORS and zinc. For fever, check for malaria. Give paracetamol by the child's weight, as the label says.",
    ],
    understand: [
      "Children under 5 may get 6 to 10 colds a year. A cough or runny nose without other signs usually needs only rest and fluids.",
      "Fever in a child in Nigeria should be tested for malaria the same day.",
      "Many children who are sick very often are underfed, anaemic, have worms, or have an underlying problem such as sickle cell or HIV. Ask the doctor to look for a cause.",
      "Don't give cough and cold medicines to young children, aspirin, or antibiotics and anti-diarrhoea medicines without a doctor's advice.",
    ],
    urgent: [
      "Go to a hospital now if the child: can't drink or breastfeed, vomits everything, has a fit, is very sleepy or hard to wake, is floppy, has a stiff neck, or breathes fast or with the chest pulling in.",
      "Any fever in a baby under 3 months, or a child with sickle cell disease with a fever: go to a hospital now.",
    ],
    save: [
      "Childhood vaccines are free at government health centres, and prevention costs far less than treating illness.",
      "Treat diarrhoea early with ORS. It is low cost and prevents hospital stays.",
    ],
    tools: [],
    tell: ["The child's age and weight", "How long they've been sick and what the symptoms are", "Whether their vaccines are up to date", "Any malaria tests, and any medicines already given"],
    sources: "WHO Integrated Management of Childhood Illness (IMCI); WHO guidelines on diarrhoea and pneumonia in children.",
  },
  {
    slug: "child-growth-and-feeding", group: "family", title: "Child's growth and feeding", reviewed: false,
    intro: "Good feeding in the first 2 years shapes a child's health and brain for life. The basics are simple and use food you already have.",
    words: ["feeding", "baby food", "weaning", "growth", "child food", "pap", "breastfeeding", "underweight child", "not eating", "malnutrition", "thin child", "complementary food"],
    first: [
      "Breastfeed exclusively for 6 months. Babies under 6 months don't need water, pap or other drinks. Then continue breastfeeding while adding food, up to 2 years or longer.",
      "From 6 months, give 3 meals and 1 to 2 snacks a day, and make each meal thick and varied: pap or mashed yam or potato with added beans, groundnut paste, egg, fish, or crayfish, plus vegetables and fruit.",
      "Weigh and measure the child every month at the clinic, and keep the growth card.",
    ],
    understand: [
      "A thin band around the middle upper arm, under 11.5 cm in a child aged 6 months to 5 years, means severe malnutrition. 11.5 to 12.5 cm is moderate.",
      "Swollen feet or face with a thin, miserable child can be a type of severe malnutrition.",
      "Eggs, fish, beans, groundnuts, orange-flesh fruit and green leaves are affordable foods that build a child.",
      "Offer new foods many times, as babies often refuse at first. Don't force. Avoid sugary drinks and sweets.",
    ],
    urgent: [
      "A child with swollen feet, very thin arms, refusing feeds, very sleepy, or with a fever: see a health worker today. Ask about therapeutic feeding (ready-to-use food), which is given free at many health centres.",
      "Not gaining weight for 2 months in a row: see a health worker within days.",
    ],
    save: [
      "Locally available foods like beans, groundnuts, eggs and fish cost much less than baby formulas and cereals sold in packets.",
      "Free growth checks and nutrition advice are given at government health centres along with vaccines.",
    ],
    tools: [],
    tell: ["The child's age, weight and feeding pattern", "Any recent illness, diarrhoea or poor appetite", "Whether they are vaccinated", "Whether you have enough food at home"],
    sources: "WHO infant and young child feeding recommendations; WHO child growth standards; WHO/UNICEF guidance on severe acute malnutrition.",
  },
  {
    slug: "malaria", group: "infection", title: "Malaria: treatment and prevention", reviewed: false,
    intro: "Malaria is very common here and can be serious, but it is easy to test for and treat, and it is largely preventable.",
    words: ["malaria", "fever", "chills", "mosquito", "mosquito net", "typhoid", "body hot", "plasmodium", "rdt", "antimalarial", "act", "body aches"],
    first: [
      "If you have a fever, get a malaria test (a quick finger-prick RDT, or a blood film) before you take treatment. Many fevers are not malaria, and the wrong treatment wastes money and can be harmful.",
      "If it is positive, take the full course of the artemisinin-based tablets (ACT) exactly as prescribed, even if you feel better after a day.",
      "Prevent it: sleep under an insecticide-treated net every night, screen windows if you can, clear standing water, and use repellent.",
    ],
    understand: [
      "Signs: fever, chills and sweats, headache, body aches, tiredness, sickness and vomiting.",
      "Children under 5, pregnant women, and people with sickle cell disease or weak immunity are at the highest risk.",
      "Pregnant women should take the malaria prevention tablets given at antenatal visits and sleep under a net.",
      "Don't take antimalarial tablets 'just in case' unless a doctor advises. Don't use old medicines like chloroquine.",
    ],
    urgent: [
      "Go to a hospital now for: confusion or unusual drowsiness, a fit, unable to drink or repeated vomiting, trouble breathing, very pale or yellow eyes, dark urine, or a pregnant woman, a baby, or a child with sickle cell with a fever.",
      "A fever that continues for more than 2 days despite treatment, or comes back: go back to the clinic.",
    ],
    save: [
      "A rapid test costs a few hundred naira at many pharmacies, and avoids paying for treatment you don't need.",
      "Treated nets are given free through campaigns and at antenatal and vaccine clinics. Ask at your health centre.",
      "Prevention is much cheaper than treating a severe attack.",
    ],
    tools: [],
    tell: ["When the fever started and how high it was", "Any test results and which medicines you have already taken", "Whether you are pregnant, or have sickle cell disease", "Whether you sleep under a treated net"],
    sources: "WHO Guidelines for malaria 2023; Nigeria National Malaria Elimination Programme treatment guidelines.",
  },
  {
    slug: "vaccines", group: "infection", title: "Vaccines: for me or my child", reviewed: false,
    intro: "Vaccines are among the safest and most effective ways to prevent serious illness. For children in Nigeria they are free at government health centres.",
    words: ["vaccine", "vaccination", "immunisation", "immunization", "jab", "injection", "polio", "measles", "yellow fever", "hpv", "tetanus", "immunization card"],
    first: [
      "For children: start at birth and follow the immunisation card. Take the child to the health centre on each date. If you missed one, go anyway, since it is never too late to catch up.",
      "For girls aged 9 to 14, ask about the HPV vaccine, which prevents cervical cancer.",
      "For adults, ask which you need: tetanus (especially in pregnancy and after injuries), hepatitis B, yellow fever if you travel, and yearly flu for older adults or people with long-term conditions.",
    ],
    understand: [
      "Childhood vaccines protect against diseases such as tuberculosis, polio, measles, whooping cough, tetanus, hepatitis B, pneumonia, rotavirus diarrhoea and yellow fever. Ask the health centre for the current schedule.",
      "Mild fever, a sore or slightly swollen arm, and fussiness for a day or two are normal. Give paracetamol as the label says if needed.",
      "Vaccines do not cause infertility or illness. Bad myths spread fast, so ask a health worker if you hear one.",
      "Keep the immunisation card safe. It is needed for school and travel.",
    ],
    urgent: [
      "Swelling of the face or lips, trouble breathing, or a child who is limp or has a seizure shortly after a vaccine: call 112 or go to a hospital now. This is very rare.",
      "A high fever lasting more than 2 days after a vaccine: see a doctor.",
    ],
    save: [
      "Routine childhood vaccines are free at government health centres.",
      "Don't pay for vaccines from unregistered sellers. They may be stored badly and not work.",
    ],
    tools: [],
    tell: ["The child's age and immunisation card", "Any previous reaction to a vaccine", "Whether the child is unwell with a fever today", "For adults: pregnancy, travel plans, and long-term conditions"],
    sources: "WHO immunization schedule recommendations; Nigeria National Primary Health Care Development Agency routine immunization schedule.",
  },
  {
    slug: "where-to-go-for-care", group: "cost", title: "Not sure where to go for care", reviewed: false,
    intro: "Going to the right place first saves time, money and worry. This is a simple guide to where to go for what.",
    words: ["which hospital", "where to go", "clinic", "hospital", "pharmacy", "referral", "doctor", "nearest", "phc", "emergency", "dont know where"],
    first: [
      "For an emergency, go to the nearest hospital with an emergency room, or call 112. Emergencies include trouble breathing, chest pain, a fit, heavy bleeding, signs of a stroke, severe injury, and a very sick child. Don't wait.",
      "For everyday problems and long-term conditions, start at a primary health centre or your regular doctor. Most problems can be sorted there, and they refer you if needed.",
      "For minor problems like a cold, mild diarrhoea or a small cut, a pharmacist can advise. Make sure it is a registered pharmacy.",
    ],
    understand: [
      "Teaching and general hospitals have specialists and clinics for long-term problems such as diabetes, sickle cell, epilepsy and kidney disease. You usually need a referral or an appointment.",
      "Check the facility is registered. Ask the clinic's name and registration, and look for a licence on display.",
      "Take with you: any old results or records, a list of your medicines, your ID and your insurance card if you have one.",
      "Write down your questions and your main symptoms before you go.",
    ],
    urgent: [
      "Don't delay for an emergency because you don't know the right place. Go to the nearest hospital, or call 112.",
    ],
    save: [
      "Starting at a primary health centre is usually cheapest.",
      "Ask the cost before tests and treatment, and ask which tests are really needed.",
    ],
    tools: [],
    tell: ["Your main symptoms and when they began", "Your medicines and allergies", "Your past conditions and any test results you have"],
    sources: "WHO primary health care guidance; Nigeria National Primary Health Care Development Agency.",
  },
  {
    slug: "far-from-care", group: "cost", title: "Far from a hospital or pharmacy", reviewed: false,
    intro: "Distance is a real barrier to care. With a little planning ahead, you can be ready for the moment you need help.",
    words: ["far", "distance", "rural", "village", "transport", "remote", "no hospital", "far hospital", "no clinic", "no road", "ambulance"],
    first: [
      "Find out now where your nearest primary health centre and nearest hospital are, how long it takes to get there, and how you would travel at night. Save the numbers of a driver and of 112.",
      "Keep a small home kit: ORS sachets, paracetamol, a thermometer, malaria test kits, a treated net, plasters and clean water for wounds. Check expiry dates.",
      "If you take regular medicines, collect refills before you run out, and keep a spare supply for a few days.",
    ],
    understand: [
      "Community health workers and outreach clinics often visit villages for vaccines, antenatal care and basic treatment. Ask when they come.",
      "Many problems can be discussed by phone first. Call the clinic, or the Poveon team, to ask whether you need to travel.",
      "Pregnant women should plan the place of birth early, and arrange transport and a companion for when labour starts.",
      "Agree a family emergency fund and a plan for who goes with a sick person.",
    ],
    urgent: [
      "Don't wait for a serious problem to 'get a little better'. If you have chest pain, trouble breathing, a fit, heavy bleeding, signs of a stroke, a very sick child or a woman in labour with danger signs, leave for the hospital now.",
    ],
    save: [
      "A little set aside each month for emergency transport can save a life, and often costs less than waiting.",
      "Ask neighbours to share the cost of a vehicle for emergencies.",
    ],
    tools: ["family-watch"],
    tell: ["How far you live from care and how you travel", "Any long-term conditions and regular medicines", "Who can help you in an emergency"],
    sources: "WHO primary health care and community health worker guidance; WHO emergency preparedness guidance.",
  },
  {
    slug: "afraid-of-hospitals", group: "cost", title: "Afraid of hospitals or don't trust doctors", reviewed: false,
    intro: "Many people fear hospitals, because of bad past experiences, fear of bad news, or cost. These worries are real, and there are ways to make care feel safer.",
    words: ["fear", "afraid", "scared", "trust", "hospital fear", "doctor fear", "distrust", "anxious about hospital", "bad experience", "dont like hospital", "fear of doctors"],
    first: [
      "Start small. Visit a pharmacist or a nurse at a primary health centre for a simple check such as blood pressure. You can build trust step by step.",
      "Bring someone you trust to appointments. They can listen, take notes and speak up for you.",
      "Write your questions down. It is fine to ask 'What is this test for?', 'What are my options?' and 'What happens if I wait?'.",
    ],
    understand: [
      "You have the right to understand your care, to ask questions, to say no to a treatment, and to ask for a second opinion.",
      "Knowing early gives you more options. Many serious illnesses are far easier to treat when found early.",
      "Your health information is private. A good clinic won't share it without your permission.",
      "Faith and prayer can sit alongside treatment. They are not a reason to stop medicine or delay care.",
    ],
    urgent: [
      "Don't let fear delay an emergency. Chest pain, trouble breathing, a fit, heavy bleeding, signs of a stroke or a very sick child need a hospital now.",
    ],
    save: [
      "Starting at a primary health centre is often cheaper and less intimidating.",
      "Ask about the cost first, so there are no surprises.",
    ],
    tools: ["calm-kit", "calm-meter"],
    tell: ["That you feel nervous, and what worries you", "Any past bad experience, so they can take extra care"],
    sources: "WHO patient safety and people-centred care guidance.",
  },
  {
    slug: "skin-problems", group: "senses", title: "Skin problems (acne, eczema, fungus, itching)", reviewed: false,
    intro: "Most skin problems are not dangerous, but they can be itchy, painful or upsetting. Many clear up with the right simple treatment.",
    words: ["skin", "rash", "itch", "itching", "acne", "pimples", "eczema", "ringworm", "fungus", "boils", "scabies", "dark spots", "skin lightening", "ringworm", "itchy skin"],
    first: [
      "Be gentle: use mild unscented soap, avoid scrubbing, pat dry, and moisturise dry skin right after bathing. Wear loose cotton clothes in the heat.",
      "Match what you do to what you have. Ringworm (round, scaly, itchy patch) needs an antifungal cream for 2 to 4 weeks. Scabies (intense night itching, family members affected) needs treatment of the whole household. Acne improves with gentle washing and not squeezing spots.",
      "If it is not clearing in 2 to 3 weeks, see a doctor or pharmacist to find the cause, instead of trying one cream after another.",
    ],
    understand: [
      "Eczema is dry, itchy, red patches that come and go, often in the folds of elbows and knees. Daily moisturising is the main treatment, and a doctor can prescribe a short course of mild steroid cream.",
      "Avoid skin-lightening creams, soaps and injections. Many contain strong steroids, hydroquinone or mercury, which can thin and scar the skin and harm the kidneys.",
      "Don't use steroid creams on the face or on children without advice.",
      "In darker skin, spots and scars from acne can leave long-lasting dark marks. Treat acne early.",
    ],
    urgent: [
      "Swelling of the face, lips or tongue, or trouble breathing: call 112 now.",
      "A red, hot, painful area spreading fast, or a rash with fever, or with blisters in the mouth or eyes: see a doctor today.",
      "A mole or dark patch that changes, bleeds or doesn't heal, including under the nails or on the palms or soles: see a doctor within days.",
    ],
    save: [
      "Simple moisturiser, gentle soap and sun protection cost less than many treatments.",
      "Avoid expensive creams and injections that promise fast results. See a pharmacist or doctor first.",
    ],
    tools: [],
    tell: ["How long it's been there and whether it spreads", "Itch, pain or fever", "What you have already put on it, including herbal and skin-lightening products", "Whether others at home have it"],
    sources: "WHO guidance on common skin diseases; British Association of Dermatologists patient guidance; Minamata Convention on mercury in skin lightening products.",
  },
  {
    slug: "eyesight", group: "senses", title: "Eyesight and eye strain", reviewed: false,
    intro: "Good sight is easy to take for granted. Regular eye checks catch problems early, and glasses are one of the cheapest ways to improve daily life.",
    words: ["eyes", "eye", "sight", "vision", "blurry", "glasses", "eye strain", "cataract", "glaucoma", "red eyes", "itchy eyes", "cant see", "eye pain"],
    first: [
      "Get an eye test. Every 1 to 2 years for adults, yearly if you have diabetes or high blood pressure, and from about 40 regular checks matter more, because glaucoma is more common in black people and causes no pain until sight is lost.",
      "For screen strain, use the 20-20-20 rule: every 20 minutes, look at something 20 feet (6 metres) away for 20 seconds. Blink often, and reduce glare.",
      "If glasses are advised, wear them. They don't weaken your eyes.",
    ],
    understand: [
      "Blurry sight at a distance, or trouble reading, is usually fixed with glasses. Cataract (a cloudy lens) can be removed with a short operation, and many outreach programmes offer it.",
      "Diabetes and high blood pressure damage the back of the eye long before sight changes. Yearly eye checks protect against this.",
      "Don't use eye drops, steroids or herbal mixtures without advice. Steroid drops can cause glaucoma and cataract.",
      "Wear sunglasses in strong sun, and eye protection for dust, chemicals and welding.",
    ],
    urgent: [
      "Sudden loss or blurring of sight, a curtain or shadow, new flashes or lots of floaters, a painful red eye with blurred sight, or an eye injury: go to a hospital or eye clinic now.",
      "A chemical splash in the eye: rinse with clean running water for 15 minutes, then go to a hospital.",
    ],
    save: [
      "Government and teaching hospital eye clinics and charity outreach programmes are far cheaper than private clinics. Ask for the next outreach.",
      "A basic eye test and simple glasses cost much less than the damage of leaving a problem untreated.",
    ],
    tools: ["lab-explainer"],
    tell: ["Whether sight changed suddenly or slowly", "Whether you have diabetes or high blood pressure", "Any eye pain, redness, flashes or floaters", "Any drops or products you use"],
    sources: "WHO World Report on Vision 2019; International Council of Ophthalmology guidelines; American Academy of Ophthalmology.",
  },
  {
    slug: "toothache", group: "senses", title: "Toothache and gum problems", reviewed: false,
    intro: "Tooth and gum pain is common and much easier to treat early. Sorting it quickly saves pain, teeth and money.",
    words: ["tooth", "teeth", "toothache", "dental", "gum", "gums", "dentist", "mouth", "bleeding gums", "cavity", "wisdom tooth", "bad breath"],
    first: [
      "Rinse with warm salt water several times a day. Brush gently around the sore tooth with a fluoride toothpaste.",
      "Take paracetamol, or ibuprofen if you have no ulcer, kidney disease or asthma that it triggers, as the label says. Don't put aspirin or any tablet on the gum.",
      "See a dentist in the next few days. The pain may ease, but the cause remains and will return.",
    ],
    understand: [
      "A toothache usually means decay or an infection in the tooth or gum. Pain that wakes you at night, or is worsened by hot or cold, or biting, suggests it needs treatment.",
      "Bleeding gums usually mean plaque and gum disease. Brushing twice a day, cleaning between the teeth and a dental clean help.",
      "Brush twice a day with fluoride toothpaste, cut sugary drinks and snacks, replace your brush every 3 months, and check your teeth every 6 to 12 months.",
      "Diabetes and gum disease make each other worse. Look after both.",
    ],
    urgent: [
      "Swelling of the face, jaw or neck, fever, trouble swallowing, breathing or opening the mouth: go to a hospital now. A dental infection can spread.",
      "A knocked-out adult tooth: keep it in milk, don't scrub it, and see a dentist within an hour if you can.",
    ],
    save: [
      "Fixing a small cavity early costs far less than a root canal or an extraction later.",
      "Teaching hospital and government dental clinics are usually cheaper than private ones. Ask for a price before treatment.",
    ],
    tools: [],
    tell: ["Which tooth, and whether pain is constant or with hot, cold or biting", "Any swelling, fever or a bad taste", "Whether you have diabetes or take blood thinners"],
    sources: "WHO oral health fact sheet; FDI World Dental Federation guidance; NICE guidance on dental problems.",
  },
];
