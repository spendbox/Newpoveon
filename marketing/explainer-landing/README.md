# Landing page explainer: "How a call with Dr Pove works"

1 min 49 s, 16:9 (1920x1080). Shown on the home page under the hero (`public/video/dr-pove-explainer.mp4`).

1. Late at night: a little one with a fever, the clinic is closed, Google gives 100 scary answers.
2. What you really need: someone to ask the right questions. Right now.
3. Meet Dr Pove, an AI doctor model (not a human doctor, not for emergencies: call 112).
4. No sign-up: choose minutes, pay with Paystack, start talking.
5. The call: Dr Pove knows you're not logged in and takes the history (Ada and her daughter).
6. He fills in your details as you talk, so you're never asked twice.
7. After the call: summary, checklist, an honest answer on seeing a doctor. No medicines.
8. Add your email to keep your care; Dr Pove remembers you.
9. The free health check and Poveon's tools.
10. For you, your children and your parents.
11. End card: "Feeling unwell? Talk to Dr Pove."

Build: `python3 voice.py` (only to re-record), then `python3 build.py && node film.js 30 && python3 mix.py`.
`node film.js 30 4,20,50` saves stills at those seconds to check a scene.
