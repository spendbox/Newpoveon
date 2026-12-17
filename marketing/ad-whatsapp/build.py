"""Writes ad.html: the WhatsApp ad as one timeline of CSS animations, filmed frame by frame by film.js.
Everything is timed from the voice lines in vo.json (run voice.py first)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
WORDS = json.load(open(os.path.join(HERE, "vo.json")))
_P = json.load(open(os.path.join(HERE, "pove.json")))  # Pove as drawn in the app (doctor / happy / waving)
POVE = {k: re.sub(r' (width|height|class|aria-hidden)="[^"]*"', "", v) for k, v in _P.items()}

# The voice lines in order, grouped by scene, with the pause before each line (seconds).
SEQ = [
    [("n1", 0.4), ("a1", 0.5)],   # 1. the family group and Aunty's broadcast
    [("n2", 2.8)],                # 2. Wait o!
    [("p1", 0.7)],                # 3. Pove arrives
    [("n3", 0.8)],                # 4. what Pove does
    [("n4", 0.8), ("p2", 0.4)],   # 5. end card
]
END_HOLD = 3.6

VO, S, t = {}, {}, 0.0
for n, group in enumerate(SEQ, 1):
    for i, (key, gap) in enumerate(group):
        t += gap
        if i == 0:
            S[n] = [0.0 if n == 1 else round(t - 0.5, 2), None]
            if n > 1: S[n - 1][1] = S[n][0]
        VO[key] = round(t, 2)
        t += WORDS[key]["len"]
S[len(SEQ)][1] = TOTAL = round(t + END_HOLD, 2)
S = {n: tuple(v) for n, v in S.items()}

def word(line, w, n=1):
    """Absolute time the n-th occurrence of word w is spoken in a voice line."""
    times = [tt for x, tt in WORDS[line]["words"] if x.lower() == w.lower()]
    assert times, (line, w, [x for x, _ in WORDS[line]["words"]])
    return VO[line] + times[n - 1]

def end_of(line):
    return VO[line] + WORDS[line]["len"]

def a(name, t, d=0.45, ease="cubic-bezier(.2,1.5,.4,1)", extra="both"):
    return f"{name} {d}s {ease} {t:.2f}s {extra}"

def anim(*parts):
    return f'style="animation:{", ".join(parts)}"'

def scene(n, bg, body):
    s, e = S[n]
    return f'<section class="sc" style="background:{bg};animation:life {e - s:.2f}s linear {s:.2f}s 1 none">{body}</section>'

def loop(name, t0, t1, d, ease="ease-in-out"):
    """A looping animation running from t0 to t1 (whole cycles)."""
    n = max(1, int((t1 - t0) / d))
    return f"{name} {d}s {ease} {t0:.2f}s {n} alternate both"

s = {i: S[i][0] for i in S}
e = {i: S[i][1] for i in S}
EASE_OUT = "cubic-bezier(.2,1,.3,1)"

FWD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l7 7-7 7"/><path d="M21 12H9a6 6 0 0 0-6 6v1"/></svg>'
STETH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M10 14v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="12" r="2"/></svg>'

# 1. The family group chat
def chat(who, color, text, t, cls="", time="7:42 AM"):
    return f'<div class="cb {cls}" style="animation:{a("msgin", t, 0.45)}"><p class="cbN" style="color:{color}">{who}</p><p class="cbT">{text}</p><p class="cbTime">{time}</p></div>'
amen = word("a1", "people") + 0.35
group = f'''<div class="chatTop" {anim(a("in", 0.0, 0.3, "linear"))}><span class="back">&#8249;</span><span class="gAv">&#127968;</span><div><b>Family Group</b><small>Aunty Ngozi, Uncle Femi, Mummy, You</small></div></div>
<h2 class="hook" {anim(a("slam", VO["n1"] - 0.05, 0.45), a("out", VO["a1"] - 0.2, 0.3, "linear", "forwards"))}>Every family group has <em>that one message&hellip;</em></h2>
<div class="chatBody">
 <div class="fwd" {anim(a("msgin", VO["a1"] - 0.25, 0.5))}>
  <p class="fwdTag">{FWD}{FWD}Forwarded many times</p>
  <p class="cbN" style="color:#B5338A">Aunty Ngozi</p>
  <p class="fwdT"><span {anim(a("in", word("a1", "Boil") - 0.05, 0.25, "linear"))}>&#128680;&#128680; URGENT!!! Boil <b>bitter leaf, garlic and lime</b>.</span>
  <span {anim(a("in", word("a1", "cure") - 0.25, 0.25, "linear"))}> It will CURE <b>malaria, typhoid AND high BP</b> in 2 days!!! &#127807;&#127819;</span>
  <span {anim(a("in", word("a1", "Send") - 0.1, 0.25, "linear"))}> Send to 10 people &#128591;&#128591;</span></p>
  <p class="cbTime">7:41 AM</p>
 </div>
 {chat("Uncle Femi", "#1F7A4D", "Amen &#128591;&#128591;&#128591;", amen)}
 {chat("Mummy", "#C2571B", "Sent to 10 groups &#9989;", amen + 0.55)}
 {chat("You", "#136F58", "&#129300;", amen + 1.1, "me")}
</div>'''

# 2. Wait o!
wait_t = word("n2", "Wait") - 0.08
waito = f'''<div class="mini" {anim(a("rise", s[2] + 0.2, 0.45, EASE_OUT))}><p class="fwdTag">{FWD}{FWD}Forwarded many times</p><p>Boil bitter leaf, garlic and lime&hellip; CURES malaria, typhoid AND high BP in 2 days!!!</p>
 <span class="nope" {anim(a("stamp", wait_t + 0.15, 0.45))}>Not checked</span></div>
<h1 class="wait" {anim(a("slam", wait_t, 0.5))}>WAIT O! <span>&#9995;</span></h1>
<h2 class="before" {anim(a("rise", word("n2", "Before") - 0.05, 0.45, EASE_OUT))}>Before you drink anything wey dem forward&hellip;</h2>
<h2 class="talk" {anim(a("pop", word("n2", "talk") - 0.08, 0.45))}>talk to <em>Pove.</em></h2>'''

# 3. Pove arrives
spark = "".join(f'<i class="spark" style="left:{x}px;top:{y}px;animation:{a("sparkle", VO["p1"] + 0.05 + k * 0.06, 0.8, "ease-out")}"></i>' for k, (x, y) in enumerate([(250, 520), (820, 560), (180, 900), (880, 980), (300, 1180), (780, 1200)]))
arrive = f'''<div class="glow" {anim(a("in", s[3] + 0.2, 0.8, "ease-out"))}></div>{spark}
<div class="bigpove" {anim(a("popbig", VO["p1"] - 0.35, 0.7), loop("bob", VO["p1"] + 0.6, e[3], 1.2))}>{POVE["b"]}</div>
<h1 class="dpT" {anim(a("slam", word("p1", "Pove") - 0.08, 0.45))}>Pove</h1>
<p class="dpS" {anim(a("rise", word("p1", "Pove") + 0.3, 0.45, EASE_OUT))}>Your AI health assistant</p>
<div class="bub" {anim(a("pop", word("p1", "Tell") - 0.1, 0.45))}>Tell me what&rsquo;s going on.</div>'''

# 4. What Pove does
cards = [("asks", "Asks the right questions", "About how you really feel.", "#7C6CF0", "?"),
         ("tells", "Tells you what to do next", "Rest, a test, or see a doctor, and how soon.", "#E2582F", "&#10140;"),
         ("real", "A real doctor reviews every call", "A licensed doctor checks what Pove said.", "#136F58", STETH)]
cards_html = "".join(f'<div class="wcard" style="top:{470 + i * 340}px;animation:{a("slideIn", word("n3", w) - 0.12, 0.5, EASE_OUT)}"><span class="wi" style="background:{c}">{ic}</span><div><b>{t1}</b><p>{t2}</p></div></div>'
                     for i, (w, t1, t2, c, ic) in enumerate(cards))
does = f'''<div class="minihead" {anim(a("rise", s[4] + 0.3, 0.45, EASE_OUT))}><span class="miniAv">{POVE["a"]}</span>What Pove does</div>
{cards_html}
<div class="soon" {anim(a("stamp", word("n3", "every") - 0.05, 0.45))}>No guesswork. No forwarded cures.</div>'''

# 5. End card
endc = f'''<h1 class="f1" {anim(a("pop", VO["n4"] - 0.05, 0.45))}>Feeling unwell?</h1>
<h1 class="f2" {anim(a("slam", word("n4", "Talk") - 0.08, 0.45))}>Talk to <em>Pove.</em></h1>
<div class="endpove" {anim(a("popbig", word("n4", "Talk") + 0.2, 0.6), loop("bob", word("n4", "Talk") + 0.8, e[5], 1.1))}>{POVE["c"]}</div>
<div class="fwdEnd" {anim(a("msgin", VO["p2"] - 0.15, 0.5), loop("pulse", VO["p2"] + 0.6, e[5], 0.7))}>
 <p class="fwdTag">{FWD}Forwarded</p><p class="fwdEndT">Feeling unwell? Talk to Pove &#128172;<br><b>poveon.com</b></p></div>
<div class="bub2" {anim(a("pop", word("p2", "forward") - 0.1, 0.4))}>Forward this one instead &#128521;</div>
<div class="endlogo" {anim(a("rise", end_of("p2") + 0.2, 0.5, EASE_OUT))}>{LOGO}<span>poveon.com</span></div>
<p class="disc" {anim(a("in", end_of("p2") + 0.5, 0.4, "linear"))}>Pove is an AI health assistant, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.</p>'''

css = open(os.path.join(HERE, "ad.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "#EFE6DA", group)}
{scene(2, "#E0352B", waito)}
{scene(3, "linear-gradient(160deg,#1d2a4d 0%,#24396b 55%,#136f58 120%)", arrive)}
{scene(4, "#F4EFE6", does)}
{scene(5, "#FFD166", endc)}
<div class="wm" style="animation:life {e[3] - s[3]:.2f}s linear {s[3]:.2f}s 1 none">{LOGO}Poveon</div>
<div class="wm dark" style="animation:life {e[4] - s[4]:.2f}s linear {s[4]:.2f}s 1 none">{LOGO}Poveon</div>
</body></html>'''
open(os.path.join(HERE, "ad.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
