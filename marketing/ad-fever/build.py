"""Writes ad.html: the fever ad for Dr. Pove as one timeline of CSS animations, filmed frame by frame by film.js.
Everything is timed from the voice lines in vo.json (run voice.py first)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
WORDS = json.load(open(os.path.join(HERE, "vo.json")))
_P = json.load(open(os.path.join(HERE, "pove.json")))  # Dr Pove as drawn in the app (doctor / happy / waving)
POVE = {k: re.sub(r' (width|height|class|aria-hidden)="[^"]*"', "", v) for k, v in _P.items()}

# The voice lines in order, grouped by scene, with the pause before each line (seconds).
SEQ = [
    [("f1", 0.5)],                 # 1. fever: malaria? typhoid? village people?
    [("d1", 0.8)],                 # 2. Dr. Pove arrives
    [("q1", 0.6)],                 # 3. he asks the right questions
    [("n1", 0.8)],                 # 4. what he does
    [("e1", 0.8), ("e2", 0.6)],    # 5. end card
]
END_HOLD = 3.4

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


# 1. Fever, body pain, and everybody's guess
heat = "".join(f'<i class="wave" style="top:{y}px;animation:{loop("shimmer", 0.1 + k * 0.2, e[1], 1.1)}"></i>' for k, y in enumerate([180, 420, 1500, 1720]))
guesses = [("malaria", "Malaria?", 120, 980, -6, "#fff", "#161B22"), ("Typhoid", "Typhoid?", 520, 1180, 5, "#161B22", "#fff"), ("Village", "Village people?", 110, 1400, -3, "#FFD166", "#161B22")]
gq = "".join(f'<div class="guess" style="left:{x}px;top:{y}px;rotate:{r}deg;background:{bg};color:{fg};animation:{a("pop", word("f1", w) - 0.1, 0.4)}, {loop("wobble", word("f1", w) + 0.4, e[1], 0.5)}">{txt}</div>'
             for w, txt, x, y, r, bg, fg in guesses)
fever = f'''{heat}
<div class="thermo" {anim(a("pop", 0.15, 0.5))}><div class="tube"><div class="merc" style="animation:{a("mercury", word("f1", "Fever") - 0.1, 1.6, "cubic-bezier(.3,1,.4,1)")}"></div></div><div class="bulb"></div>
 <b {anim(a("pop", word("f1", "Fever") + 1.0, 0.4))}>39.2&deg;</b></div>
<h1 class="fv1" {anim(a("slam", word("f1", "Fever") - 0.08, 0.45))}>Fever.</h1>
<h1 class="fv2" {anim(a("slam", word("f1", "Body") - 0.08, 0.45))}>Body pain.</h1>
<p class="isit" {anim(a("rise", word("f1", "Is") - 0.1, 0.4, EASE_OUT))}>Is it&hellip;</p>
{gq}'''

# 2. Dr. Pove arrives
spark = "".join(f'<i class="spark" style="left:{x}px;top:{y}px;animation:{a("sparkle", VO["d1"] + 0.05 + k * 0.06, 0.8, "ease-out")}"></i>' for k, (x, y) in enumerate([(250, 520), (820, 560), (180, 900), (880, 980), (300, 1180), (780, 1200)]))
arrive = f'''<div class="glow" {anim(a("in", s[2] + 0.2, 0.8, "ease-out"))}></div>{spark}
<div class="bigpove" {anim(a("popbig", VO["d1"] - 0.25, 0.7), loop("bob", VO["d1"] + 0.6, e[2], 1.2))}>{POVE["b"]}</div>
<h1 class="dpT" {anim(a("slam", word("d1", "Dr") - 0.08, 0.45))}>Dr. Pove</h1>
<p class="dpS" {anim(a("rise", word("d1", "Dr") + 0.35, 0.45, EASE_OUT))}>Your AI doctor model</p>
<div class="bub" {anim(a("pop", word("d1", "Let's") - 0.1, 0.45))}>Let&rsquo;s find out properly.</div>'''

# 3. The questions, on a call
qs = [(("How", 1), "How many days now?", 680), (("Any", 1), "Any cough or sore throat?", 930), (("Any", 2), "Any pain when you pass urine?", 1180)]
qhtml = "".join(f'<div class="msg pv" style="top:{top}px;animation:{a("msgin", word("q1", w, n) - 0.12, 0.45)}">{txt}</div>' for (w, n), txt, top in qs)
call = f'''<div class="callTop" {anim(a("rise", s[3] + 0.2, 0.4, EASE_OUT))}><span class="live"></span>On a call with Dr. Pove</div>
<div class="callAv" {anim(a("pop", s[3] + 0.3, 0.5))}><i class="ring" style="animation:{loop("ringout", VO["q1"], end_of("q1"), 0.9, "ease-out")}"></i><div class="callFace">{POVE["b"]}</div></div>
{qhtml}
<div class="cap" {anim(a("stamp", end_of("q1") - 0.6, 0.45))}>Questions first. Not guesswork.</div>'''

# 4. What he does
cards = [("asks", "Asks the right questions", "A proper history, step by step.", "#7C6CF0", "?"),
         ("tells", "Tells you what to do", "A simple plan on your phone.", "#136F58", CHECK),
         ("doctor", "And if you need a doctor", "Plus how soon to go.", "#E2582F", "!")]
cards_html = "".join(f'<div class="wcard" style="top:{470 + i * 330}px;animation:{a("slideIn", word("n1", w) - 0.15, 0.5, EASE_OUT)}"><span class="wi" style="background:{c}">{ic}</span><div><b>{t1}</b><p>{t2}</p></div></div>'
                     for i, (w, t1, t2, c, ic) in enumerate(cards))
does = f'''<div class="minihead" {anim(a("rise", s[4] + 0.3, 0.45, EASE_OUT))}><span class="miniAv">{POVE["a"]}</span>What Dr. Pove does</div>
{cards_html}
<div class="soon" {anim(a("stamp", end_of("n1") - 0.3, 0.45))}>No guessing. Just the next step.</div>'''

# 5. End card
endc = f'''<h1 class="f1" {anim(a("pop", VO["e1"] - 0.05, 0.45))}>Feeling unwell?</h1>
<h1 class="f2" {anim(a("slam", word("e1", "Talk") - 0.08, 0.45))}>Talk to <em>Dr. Pove.</em></h1>
<div class="endpove" {anim(a("popbig", word("e1", "Talk") + 0.2, 0.6), loop("bob", word("e1", "Talk") + 0.8, e[5], 1.1))}>{POVE["c"]}</div>
<div class="bub2" {anim(a("pop", VO["e2"] - 0.1, 0.4))}>I&rsquo;m here whenever you need&nbsp;me.</div>
<div class="free" {anim(a("stamp", VO["e2"] + 0.5, 0.45))}>Any time, <b>day or night.</b></div>
<div class="endlogo" {anim(a("rise", end_of("e2") + 0.1, 0.5, EASE_OUT))}>{LOGO}<span>poveon.com</span></div>
<p class="disc" {anim(a("in", end_of("e2") + 0.4, 0.4, "linear"))}>Dr. Pove is an AI, not a doctor. Guidance, not a diagnosis. In an emergency, call 112.</p>'''

css = open(os.path.join(HERE, "ad.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "radial-gradient(circle at 50% 30%,#FF7A45 0%,#E2412F 55%,#A8231C 100%)", fever)}
{scene(2, "linear-gradient(160deg,#1d2a4d 0%,#24396b 55%,#136f58 120%)", arrive)}
{scene(3, "#ECEFF4", call)}
{scene(4, "#F4EFE6", does)}
{scene(5, "#FFD166", endc)}
<div class="wm" style="animation:life {e[2] - s[1]:.2f}s linear {s[1]:.2f}s 1 none">{LOGO}Poveon</div>
<div class="wm dark" style="animation:life {e[4] - s[3]:.2f}s linear {s[3]:.2f}s 1 none">{LOGO}Poveon</div>
</body></html>'''
open(os.path.join(HERE, "ad.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
