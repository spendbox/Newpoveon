"""Writes ad.html: the Dr Pove ad as one timeline of CSS animations, filmed frame by frame by film.js.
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
    [("h1", 0.5)],                                  # 1. 2 a.m.
    [("g1", 0.8), ("g2", 0.45), ("g3", 0.7)],       # 2. Google and Aunty
    [("d1", 0.9)],                                  # 3. Dr Pove arrives
    [("c1", 0.7), ("c2", 0.35), ("c3", 0.35), ("c4", 0.35)],  # 4. the call
    [("w1", 0.9)],                                  # 5. what he does
    [("p1", 0.8)],                                  # 6. the plan
    [("e1", 0.9), ("e2", 0.7)],                     # 7. end card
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

# 1. 2 a.m.: head banging, stomach doing azonto
stars = "".join(f'<i class="star" style="left:{x}px;top:{y}px;width:{r}px;height:{r}px;animation:{loop("twinkle", 0.1 + k * 0.17, e[1], 0.9 + (k % 3) * 0.3)}"></i>'
                for k, (x, y, r) in enumerate([(90, 150, 10), (260, 90, 6), (420, 210, 8), (980, 380, 7), (130, 520, 6), (930, 700, 9), (60, 900, 7), (1000, 1050, 6), (180, 1320, 8), (950, 1500, 7)]))
bang_t = word("h1", "banging") - 0.05
bursts = "".join(f'<div class="burst" style="left:{x}px;top:{y}px;rotate:{r}deg;animation:{a("pop", bang_t + k * 0.18, 0.35)}, {loop("throb", bang_t + 0.4 + k * 0.1, e[1], 0.32)}"><b>{w}</b></div>'
                 for k, (x, y, r, w) in enumerate([(70, 560, -14, "BANG!"), (700, 520, 12, "BANG!"), (690, 860, -6, "KPOM!")]))
az = word("h1", "azonto")
notes = "".join(f'<span class="note" style="left:{x}px;animation:{a("pop", az + 0.1 + k * 0.15, 0.35)}, {loop("floaty", az + 0.4, e[1], 0.6)}">&#9835;</span>' for k, x in enumerate([150, 820, 700]))
night = f'''{stars}<div class="moon" {anim(a("pop", 0.1, 0.6))}></div>
<h1 class="clock" {anim(a("slam", VO["h1"] - 0.05, 0.5))}>2 a.m.</h1>
<div class="head" {anim(a("pop", word("h1", "My") - 0.1, 0.45), loop("headshake", bang_t, e[1], 0.16))}>
 <svg viewBox="0 0 300 330"><ellipse cx="150" cy="175" rx="125" ry="140" fill="#8D5A3B"/><path d="M28 150 Q40 30 150 28 Q262 30 272 150 Q240 70 150 70 Q60 70 28 150Z" fill="#1E1410"/>
 <path d="M92 175 q20 -14 40 0" stroke="#1E1410" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M168 175 q20 -14 40 0" stroke="#1E1410" stroke-width="9" fill="none" stroke-linecap="round"/>
 <path d="M120 250 q30 -22 60 0" stroke="#1E1410" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="230" cy="120" rx="14" ry="20" fill="#8FD3EF" opacity=".9"/></svg>
</div>
{bursts}
<div class="tum" {anim(a("pop", word("h1", "stomach") - 0.1, 0.45))}>
 <div class="tumIn" style="animation:{loop("azonto", az - 0.1, e[1], 0.28)}">
 <svg viewBox="0 0 260 300"><path d="M70 40 Q30 40 30 110 Q30 230 140 250 Q240 262 236 170 Q232 110 180 120 Q140 128 140 80 Q140 40 100 40Z" fill="#FF8FA3"/>
 <circle cx="88" cy="110" r="11" fill="#1E1410"/><circle cx="128" cy="108" r="11" fill="#1E1410"/><path d="M90 150 q20 22 40 0" stroke="#1E1410" stroke-width="8" fill="none" stroke-linecap="round"/>
 <path d="M90 245 l-26 45 M170 252 l22 42" stroke="#FF8FA3" stroke-width="16" stroke-linecap="round"/><path d="M40 140 l-34 -40 M232 160 l26 -46" stroke="#FF8FA3" stroke-width="16" stroke-linecap="round"/></svg></div>
</div>
{notes}
<p class="azonto" {anim(a("slam", az - 0.05, 0.45))}>doing <b>azonto</b></p>'''

# 2. Google says, Aunty says, and what you really want
fly = word("g3", "Me") - 0.1
spiral = f'''<div class="search" {anim(a("rise", s[2] + 0.4, 0.45, EASE_OUT), a("out", fly, 0.25, "linear", "forwards"))}><span class="mag"></span><p><span class="type" style="animation:typing 1.1s steps(28) {s[2] + 0.7:.2f}s both">headache + stomach 2am</span></p></div>
<div class="gcard" {anim(a("pop", VO["g1"] - 0.05, 0.45), a("flyL", fly, 0.45, "cubic-bezier(.5,0,.8,.3)", "forwards"))}>
 <p class="gsrc">Google</p><h3>Something <em>SERIOUS?!</em></h3><p class="gsub">Symptoms may mean&hellip; 47 scary things</p></div>
<div class="wa" {anim(a("pop", VO["g2"] - 0.05, 0.45), a("flyR", fly + 0.05, 0.45, "cubic-bezier(.5,0,.8,.3)", "forwards"))}>
 <p class="waN">Aunty Bisi</p><p class="waT">It&rsquo;s village people o! Pray about it&hellip;</p><p class="waTime">2:04 AM &#10003;&#10003;</p></div>
<h2 class="me" {anim(a("slam", fly, 0.45))}>Me?</h2>
<h2 class="want" {anim(a("rise", word("g3", "I") - 0.05, 0.45, EASE_OUT))}>I just want somebody to ask me <em>the right questions.</em></h2>'''

# 3. Dr Pove arrives
spark = "".join(f'<i class="spark" style="left:{x}px;top:{y}px;animation:{a("sparkle", VO["d1"] + 0.05 + k * 0.06, 0.8, "ease-out")}"></i>' for k, (x, y) in enumerate([(250, 520), (820, 560), (180, 900), (880, 980), (300, 1180), (780, 1200)]))
arrive = f'''<div class="glow" {anim(a("in", s[3] + 0.2, 0.8, "ease-out"))}></div>{spark}
<div class="bigpove" {anim(a("popbig", VO["d1"] - 0.25, 0.7), loop("bob", VO["d1"] + 0.6, e[3], 1.2))}>{POVE["b"]}</div>
<h1 class="dpT" {anim(a("slam", word("d1", "Dr") - 0.08, 0.45))}>Dr Pove</h1>
<p class="dpS" {anim(a("rise", word("d1", "Dr") + 0.35, 0.45, EASE_OUT))}>Your AI doctor model</p>
<div class="bub" {anim(a("pop", word("d1", "Tell") - 0.1, 0.45))}>Tell me what&rsquo;s going on.</div>'''

# 4. The call
def bubble(key, who, text, top):
    t0 = VO[key] - 0.1
    return f'<div class="msg {who}" style="top:{top}px;animation:{a("msgin", t0, 0.45)}">{text}</div>'
talk = "".join(f'<i class="ring" style="animation:{loop("ringout", VO[k], end_of(k), 0.9, "ease-out")}"></i>' for k in ("c2", "c4"))
wave_bars = "".join(f'<i style="animation-delay:{k * 0.07:.2f}s"></i>' for k in range(9))
mics = "".join(f'<div class="mic" style="animation:{a("in", VO[k] - 0.1, 0.2, "linear")}, {a("out", end_of(k), 0.2, "linear", "forwards")}">{wave_bars}</div>' for k in ("c1", "c3"))
secs = [(round(e[4] - s[4]))]
call = f'''<div class="callTop" {anim(a("rise", s[4] + 0.2, 0.4, EASE_OUT))}><span class="live"></span>On a call with Dr Pove</div>
<div class="callAv" {anim(a("pop", s[4] + 0.3, 0.5))}>{talk}<div class="callFace">{POVE["b"]}</div></div>
{bubble("c1", "you", "Headache since evening, and my stomach is not settling.", 640)}
{bubble("c2", "pv", "Sorry about that. Any fever? And how much water have you had today?", 925)}
{bubble("c3", "you", "Small fever. Water&hellip; not really.", 1235)}
{bubble("c4", "pv", "Okay. Let&rsquo;s sort this out together.", 1440)}
{mics}
<div class="hang">{PHONE}</div>'''

# 5. What he does
cards = [("asks", "Asks the right questions", "Like an experienced medic would.", "#7C6CF0", "?"),
         ("knows", "Knows your health check", "And remembers your earlier calls.", "#136F58", "&#9829;"),
         ("tells", "Tells you if you need a real doctor", "And how soon.", "#E2582F", "!")]
cards_html = "".join(f'<div class="wcard" style="top:{430 + i * 330}px;animation:{a("slideIn", word("w1", w) - 0.1, 0.5, EASE_OUT)}"><span class="wi" style="background:{c}">{ic}</span><div><b>{t1}</b><p>{t2}</p></div></div>'
                     for i, (w, t1, t2, c, ic) in enumerate(cards))
does = f'''<div class="minihead" {anim(a("rise", s[5] + 0.3, 0.45, EASE_OUT))}><span class="miniAv">{POVE["a"]}</span>What Dr Pove does</div>
{cards_html}
<div class="soon" {anim(a("stamp", word("w1", "soon") - 0.05, 0.45))}>See a doctor within 24 hours</div>'''

# 6. The plan, on your phone
items = [("Drink 8 glasses of water today", "Water"), ("Check your temperature tonight", "Tonight"), ("Get a malaria test this week", "This week")]
p0 = VO["p1"] + 1.4
plan_items = "".join(f'''<div class="pi" style="animation:{a("rise", s[6] + 0.9 + i * 0.12, 0.4, EASE_OUT)}"><span class="pbox" style="animation:{a("tickbox", p0 + i * 0.55, 0.3)}">{CHECK}</span><div><b>{t1}</b><small>{t2}</small></div></div>'''
                     for i, (t1, t2) in enumerate(items))
plan = f'''<h1 class="planT" {anim(a("pop", VO["p1"] - 0.05, 0.45))}>A plan, right<br>on <em>your phone.</em></h1>
<div class="phone2" {anim(a("rise", s[6] + 0.5, 0.6, EASE_OUT))}><div class="scr2">
 <p class="ph2">YOUR PLAN FROM DR POVE</p>
 {plan_items}
 <div class="sum"><b>Your call summary</b>What you told me &middot; What you can do &middot; Go to hospital if&hellip;</div>
</div></div>'''

# 7. End card
endc = f'''<h1 class="f1" {anim(a("pop", VO["e1"] - 0.05, 0.45))}>Feeling funny?</h1>
<h1 class="f2" {anim(a("slam", word("e1", "Talk") - 0.08, 0.45))}>Talk to <em>Dr Pove.</em></h1>
<div class="endpove" {anim(a("popbig", word("e1", "Talk") + 0.2, 0.6), loop("bob", word("e1", "Talk") + 0.8, e[7], 1.1))}>{POVE["c"]}</div>
<div class="bub2" {anim(a("pop", VO["e2"] - 0.1, 0.4))}>I&rsquo;m here whenever you need&nbsp;me.</div>
<div class="free" {anim(a("stamp", word("e1", "first") - 0.08, 0.45), loop("pulse", word("e1", "first") + 0.5, e[7], 0.6))}>First 5 minutes <b>free</b></div>
<div class="endlogo" {anim(a("rise", end_of("e2") + 0.2, 0.5, EASE_OUT))}>{LOGO}<span>poveon.com</span></div>
<p class="disc" {anim(a("in", end_of("e2") + 0.5, 0.4, "linear"))}>Dr Pove is an AI. Guidance, not a diagnosis. In an emergency, call 112.</p>'''

css = open(os.path.join(HERE, "ad.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "radial-gradient(circle at 80% 10%,#2B3A6B 0%,#131A33 55%,#0B0F22 100%)", night)}
{scene(2, "#7C6CF0", spiral)}
{scene(3, "linear-gradient(160deg,#1d2a4d 0%,#24396b 55%,#136f58 120%)", arrive)}
{scene(4, "#ECEFF4", call)}
{scene(5, "#F4EFE6", does)}
{scene(6, "#136F58", plan)}
{scene(7, "#FFD166", endc)}
<div class="wm" style="animation:life {e[3] - s[2]:.2f}s linear {s[2]:.2f}s 1 none">{LOGO}Poveon</div>
<div class="wm dark" style="animation:life {e[5] - s[4]:.2f}s linear {s[4]:.2f}s 1 none">{LOGO}Poveon</div>
<div class="wm" style="animation:life {e[6] - s[6]:.2f}s linear {s[6]:.2f}s 1 none">{LOGO}Poveon</div>
</body></html>'''
open(os.path.join(HERE, "ad.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
