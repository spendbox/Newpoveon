# Landing page explainer: "How a call with Dr Pove works"

2 min 56 s, 16:9 (1920x1080). Shown on the home page under the hero (`public/video/dr-pove-explainer.mp4`).

1. Late at night: a little one with a fever, the clinic is closed, Google gives 100 scary answers.
2. What you really need: someone to ask the right questions. Right now.
3. Meet Dr. Pove, an AI doctor model, for you or someone you love (not a human doctor, not for emergencies: call 112).
4. No sign-up: choose minutes, pay with Paystack, start talking. Unused minutes are saved for the next call.
5. The call: Dr. Pove knows you're not logged in and takes the history (Benny and his daughter).
6. He takes notes and saves your details, so you're never asked twice.
7. After the call: summary, checklist, an honest answer on seeing a doctor. No medicines.
7b. Behind every call, a real doctor: a licensed Poveon doctor reviews each case, adds a note or prescription, and reaches out when needed.
8. The Poveon team: see a doctor quickly, tests with home sample collection, a licensed physician.
9. Add your email to keep your care; Dr. Pove remembers you.
10. The free health check and what it's built on (WHO-5, WHO heart risk charts, PHQ-9, GAD-7, FINDRISC).
11. Results become a daily checklist and 15+ tools.
12. Every tool and checklist card is built from guidelines and research, and names its source.
13. For you, your children and your parents.
14. End card: "Feeling unwell? Talk to Dr. Pove."

Voices: Ifeoma narrates, Benny is a relaxed Nigerian male voice, and Dr. Pove uses exactly the app's voice and
settings. Each line is cut right after its last word, and the music sits at one steady level (no ducking, no
sound effects), so nothing extra is heard between lines.

Build: `python3 voice.py` (only to re-record), then `python3 build.py && node film.js 30 && python3 mix.py`.
`node film.js 30 4,20,50` saves stills at those seconds to check a scene.
