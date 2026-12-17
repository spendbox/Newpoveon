# WhatsApp ad: "Forward this one instead"

About 40 seconds, vertical 1080x1920, made for WhatsApp Status and family groups.

1. **The family group:** "Every family group has that one message..." Aunty Ngozi's *Forwarded many times* broadcast: bitter leaf, garlic and lime that "cures malaria, typhoid AND high BP in 2 days". Uncle Femi: "Amen 🙏🙏🙏". Mummy: "Sent to 10 groups ✅". You: 🤔
2. **Wait!** The broadcast gets a NOT CHECKED stamp. "Before you drink anything someone forwarded... talk to Pove first."
3. **Pove arrives:** "Hi, I'm Pove. Tell me what's going on." (his app voice)
4. **What Pove does:** asks the right questions, tells you what to do next, and a real doctor reviews every call.
5. **End card:** "Feeling unwell? Talk to Pove." A forwarded-style message with poveon.com, and Pove: "And forward this one instead 😉". Disclaimer: "Pove is an AI health assistant, not a doctor. Guidance, not a diagnosis. In an emergency, call 112."

Rules kept: no prices or "free", Pove is never called "Dr.", no medical claims for Pove. The chat screen is a generic chat look (no WhatsApp logo or name).

Build (same pipeline as `../ad-dr-pove`):

```
python3 voice.py      # only if the lines change (needs the ElevenLabs key)
python3 build.py && node film.js 30 && python3 mix.py
```

`caption.txt` is the message to send with the video.
