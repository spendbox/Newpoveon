"""Writes explainer.html: the landing page explainer (16:9) as one timeline of CSS animations, filmed by film.js.
Everything is timed from the voice lines in vo.json (run voice.py first)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PH = "../../public/photos/"
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'
LEAF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12c3-1 5 0 8 3M2 12h2M20 12h2M12 4c2 3 2 5 0 8-2-3-2-5 0-8z"/><path d="M5 18c4 2 10 2 14 0"/></svg>'
HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/><path d="M3.5 12h4l2-3 3 6 2-3h6"/></svg>'
WORDS = json.load(open(os.path.join(HERE, "vo.json")))
_P = json.load(open(os.path.join(HERE, "pove.json")))  # Dr Pove as drawn in the app (doctor / happy / waving)
POVE = {k: re.sub(r' (width|height|class|aria-hidden)="[^"]*"', "", v) for k, v in _P.items()}

# The voice lines in order, grouped by scene, with the pause before each line (seconds).
SEQ = [
    [("n1", 0.7), ("n2", 0.6)],                                         # 1. late at night
    [("n3", 0.7)],                                                      # 2. the right questions
    [("d1", 0.8), ("n4", 0.45)],                                        # 3. meet Dr Pove
    [("n5", 0.7)],                                                      # 4. no sign-up, pay, talk
    [("d2", 0.8), ("p1", 0.45), ("d3", 0.4), ("p2", 0.4), ("d4", 0.4)],  # 5. the call
    [("n6", 0.8)],                                                      # 6. fills in your details
    [("n7", 0.8)],                                                      # 7. summary, checklist, verdict
    [("n8", 0.8)],                                                      # 8. keep your care
    [("n9", 0.8)],                                                      # 9. health check + tools
    [("n10", 0.7)],                                                     # 10. the whole family
    [("n11", 0.8), ("d5", 0.55)],                                       # 11. end card
]
END_HOLD = 3.4
WIPE = 0.55  # each new scene wipes in over the last one

VO, S, t = {}, {}, 0.0
for n, group in enumerate(SEQ, 1):
    for i, (key, gap) in enumerate(group):
        t += gap
        if i == 0:
            S[n] = [0.0 if n == 1 else round(t - 0.55, 2), None]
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

BOUNCE = "cubic-bezier(.2,1.5,.4,1)"
EASE_OUT = "cubic-bezier(.2,1,.3,1)"

def a(name, t, d=0.45, ease=BOUNCE, extra="both"):
    return f"{name} {d}s {ease} {t:.2f}s {extra}"

def anim(*parts):
    return f'style="animation:{", ".join(parts)}"'

def loop(name, t0, t1, d, ease="ease-in-out"):
    """A looping animation running from t0 to t1 (whole cycles)."""
    n = max(1, int((t1 - t0) / d))
    return f"{name} {d}s {ease} {t0:.2f}s {n} alternate both"

def scene(n, bg, body, cls="", reveal="wipe"):
    s, e = S[n]
    e = e + (WIPE if n < len(SEQ) else 0)  # stay up while the next scene wipes in
    parts = [f"life {e - s:.2f}s linear {s:.2f}s 1 none"]
    if n > 1: parts.append(f"{reveal} {WIPE}s cubic-bezier(.7,0,.2,1) {s:.2f}s 1 both")
    return f'<section class="sc {cls}" style="background:{bg};animation:{", ".join(parts)}">{body}</section>'

def wm(light=False):
    return f'<div class="wm{" lt" if light else ""}">{LOGO}Poveon</div>'

s = {i: S[i][0] for i in S}
e = {i: S[i][1] for i in S}

# 1. Late at night: the photo, the fever, the closed clinic, then Google.
stars = "".join(f'<i class="star" style="left:{x}px;top:{y}px;width:{r}px;height:{r}px;animation:{loop("twinkle", 0.1 + k * 0.2, e[1], 0.9 + (k % 3) * 0.3)}"></i>'
                for k, (x, y, r) in enumerate([(90, 80, 6), (420, 120, 4), (760, 70, 5), (980, 160, 4), (60, 980, 5), (640, 1010, 4)]))
g0 = VO["n2"] - 0.15
lines1 = [("It&rsquo;s late at night.", word("n1", "It's"), 330),
          ("Your little one is <em>burning&nbsp;up.</em>", word("n1", "Your"), 440),
          ("The clinic is closed.", word("n1", "clinic") - 0.1, 650)]
night_lines = "".join(f'<h1 class="nl" style="top:{top}px;animation:{a("rise", t0 - 0.1, 0.55, EASE_OUT)}, {a("outUp", g0 - 0.25, 0.35, "ease-in", "forwards")}">{txt}</h1>'
                      for txt, t0, top in lines1)
results = [("health-answers.com", "Is it something <em>serious?</em>"), ("fever-facts.net", "12 <em>dangerous</em> causes of fever"),
           ("worried-parents.org", "When a fever means <em>emergency</em>")]
gres = "".join(f'<div class="gres" style="animation:{a("rise", word("n2", "hundred") - 0.35 + i * 0.22, 0.4, EASE_OUT)}"><small>{src}</small><b>{t1}</b></div>'
               for i, (src, t1) in enumerate(results))
night = f'''<div class="photo"><img src="{PH}baby-sleeping.jpg" style="object-position:50% 40%;animation:kb {e[1] + WIPE:.2f}s linear 0s both"></div>
<div class="shade"></div>{stars}
<div class="clock" {anim(a("drop", 0.25, 0.5, EASE_OUT), a("out", g0 - 0.25, 0.3, "linear", "forwards"))}><i></i>11:47 pm</div>
{night_lines}
<div class="therm" {anim(a("pop", word("n1", "burning") - 0.05, 0.45), loop("bob", word("n1", "burning") + 0.4, g0, 0.9), a("out", g0 - 0.2, 0.3, "linear", "forwards"))}><b>39.2&deg;C</b><span>since this evening</span></div>
<div class="closed" {anim(a("stamp", word("n1", "closed") - 0.05, 0.45), a("out", g0 - 0.2, 0.3, "linear", "forwards"))}>CLOSED</div>
<div class="gwrap" {anim(a("rise", g0, 0.45, EASE_OUT))}>
 <div class="gbar"><span class="mag"></span><p><span class="type" style="animation:typing 1.0s steps(26) {g0 + 0.3:.2f}s both">child fever at night</span></p></div>
 {gres}
</div>
<div class="gcount" {anim(a("slam", word("n2", "hundred") - 0.08, 0.45))}><b>100</b><span>scary answers</span></div>'''

# 2. What you really need: the right questions, right now.
qs = "".join(f'<span class="q" style="left:{x}px;top:{y}px;animation:{a("pop", s[2] + 0.5 + k * 0.12, 0.5)}, {loop("floaty", s[2] + 0.9, e[2] + WIPE, 1.4 + k * 0.2)}">?</span>'
             for k, (x, y) in enumerate([(150, 120), (1650, 160), (260, 760), (1580, 720), (900, 880)]))
right = f'''{qs}
<p class="rq rq1" {anim(a("rise", VO["n3"] - 0.1, 0.5, EASE_OUT))}>What you really need is someone to ask you</p>
<h1 class="rq rq2" {anim(a("slam", word("n3", "the") - 0.1, 0.5))}>the right questions.</h1>
<div class="uline" {anim(a("underline", word("n3", "questions"), 0.5, EASE_OUT))}></div>
<div class="now" {anim(a("stamp", word("n3", "Right") - 0.08, 0.45))}>Right now.</div>'''

# 3. Meet Dr Pove.
spark = "".join(f'<i class="spark" style="left:{x}px;top:{y}px;animation:{a("sparkle", VO["d1"] - 0.1 + k * 0.07, 0.9, "ease-out")}"></i>'
                for k, (x, y) in enumerate([(280, 260), (900, 300), (220, 700), (940, 760), (420, 900), (760, 180)]))
chip_t = [("In minutes", word("n4", "minutes")), ("By voice", word("n4", "voice")), ("By text", word("n4", "text"))]
chips = "".join(f'<span class="chip{" on" if i == 0 else ""}" style="animation:{a("pop", t0 - 0.1, 0.4)}">{txt}</span>' for i, (txt, t0) in enumerate(chip_t))
meet = f'''<div class="glow" {anim(a("in", s[3] + 0.2, 0.8, "ease-out"))}></div>{spark}
<div class="bigpove" {anim(a("popbig", VO["d1"] - 0.35, 0.75), loop("bob", VO["d1"] + 0.5, e[3] + WIPE, 1.2))}>{POVE["b"]}</div>
<div class="hello" {anim(a("pop", VO["d1"] + 0.05, 0.4))}>Hello, I&rsquo;m Dr Pove.</div>
<div class="meet"><small {anim(a("rise", VO["n4"] - 0.05, 0.4, EASE_OUT))}>Meet</small>
 <h1 {anim(a("slam", word("n4", "Dr") - 0.08, 0.5))}>Dr Pove</h1>
 <p {anim(a("rise", word("n4", "AI") - 0.1, 0.45, EASE_OUT))}>An AI doctor model on Poveon</p></div>
<div class="chips">{chips}</div>
<p class="honest" {anim(a("in", word("n4", "text") + 0.3, 0.5, "linear"))}>Not a human doctor. Not for emergencies: call 112.</p>
{wm(True)}'''

# 4. No sign-up: choose minutes, pay with Paystack, start talking.
sl0, sl1 = word("n5", "minutes") - 0.45, word("n5", "minutes") + 0.45
nums = ""
for i, m in enumerate(range(5, 11)):
    t_in = s[4] + 0.6 if i == 0 else sl0 + (sl1 - sl0) * i / 5
    t_out = sl0 + (sl1 - sl0) * (i + 1) / 5
    parts = [a("in", t_in, 0.05, "linear")] + ([a("out", t_out, 0.05, "linear", "forwards")] if m < 10 else [])
    nums += f'<span class="num" {anim(*parts)}>{m}</span>'
press = word("n5", "Paystack") - 0.05
paid_t = word("n5", "start") - 0.15
steps = [("1", "Choose your minutes", word("n5", "Choose")), ("2", "Pay with Paystack", word("n5", "pay")), ("3", "Start talking", word("n5", "start"))]
steps_html = "".join(f'<div class="step" style="animation:{a("slideL", t0 - 0.1, 0.45, EASE_OUT)}"><i>{n}</i>{txt}</div>' for n, txt, t0 in steps)
pay = f'''{wm()}
<div class="hl"><h1 {anim(a("slam", VO["n5"] - 0.08, 0.5))}>No sign-up <em>needed.</em></h1></div>
<div class="steps">{steps_html}</div>
<div class="phone pay" {anim(a("slideR", s[4] + 0.35, 0.6, EASE_OUT))}><div class="scr">
 <p class="pk">HOW MANY MINUTES?</p>
 <div class="mins">{nums}</div><p class="minl">minutes with Dr Pove</p>
 <div class="track"><div class="trfill" style="animation:fill {sl1 - sl0:.2f}s ease-in-out {sl0:.2f}s both"></div><div class="thumbk" style="animation:thumb {sl1 - sl0:.2f}s ease-in-out {sl0:.2f}s both"></div></div>
 <div class="qp"><span>5</span><span class="on" style="animation:{a("pop", sl1, 0.3)}">10</span><span>15</span><span>30</span></div>
 <div class="paybtn" {anim(a("press", press, 0.35, "ease-in-out"))}>Pay securely</div>
 <p class="secure">Secured by Paystack</p>
 <div class="paid" {anim(a("in", paid_t, 0.3, "linear"))}><div class="ok" {anim(a("pop", paid_t + 0.1, 0.45))}>{CHECK}</div><b>You&rsquo;re all set</b><span>Connecting you to Dr Pove&hellip;</span></div>
</div></div>'''

# 5. The call: Dr Pove knows you're a guest, and takes the history.
def bubble(key, who, text):
    return f'<div class="msg {who}" style="animation:{a("msgin", VO[key] - 0.1, 0.45)}">{text}</div>'
pove_lines, ada_lines = ("d2", "d3", "d4"), ("p1", "p2")
rings = "".join(f'<i class="ring" style="animation:{loop("ringout", VO[k], end_of(k), 0.9, "ease-out")}"></i>' for k in pove_lines)
wave_bars = "".join(f'<i style="animation-delay:{k * 0.07:.2f}s"></i>' for k in range(9))
mics = "".join(f'<div class="mic" style="animation:{a("in", VO[k] - 0.1, 0.2, "linear")}, {a("out", end_of(k), 0.2, "linear", "forwards")}">{wave_bars}</div>'
               f'<p class="miclab" style="animation:{a("in", VO[k] - 0.1, 0.2, "linear")}, {a("out", end_of(k), 0.2, "linear", "forwards")}">Ada is speaking</p>' for k in ada_lines)
call = f'''<div class="phone call" {anim(a("rise", s[5] + 0.3, 0.6, EASE_OUT))}><div class="scr">
 <span class="live"><i style="animation:{loop("blink", s[5], e[5] + WIPE, 0.8)}"></i>On a call</span><br>
 <span class="guest">Guest &middot; not logged in</span>
 <div class="callAv">{rings}<div class="callFace">{POVE["b"]}</div></div>
 <p class="cname">Dr Pove</p><p class="ctime">AI doctor model</p>
 {mics}
 <div class="hang">{PHONE}</div>
</div></div>
<div class="chat">
 {bubble("d2", "pv", "We&rsquo;re meeting for the first time. What&rsquo;s your first name, and what&rsquo;s bothering you today?")}
 {bubble("p1", "you", "I&rsquo;m Ada. My daughter has had a fever since last night.")}
 {bubble("d3", "pv", "I&rsquo;m sorry, Ada. How old is she? Is she drinking and passing urine normally?")}
 {bubble("p2", "you", "She&rsquo;s four. She&rsquo;s drinking, just less than usual.")}
 {bubble("d4", "pv", "Thank you. Let&rsquo;s go through this together.")}
</div>'''

# 6. Dr Pove fills in your details as you talk.
rows = [("Your name", "Ada", word("n6", "talk")), ("Who is unwell", "Daughter, 4 years old", word("n6", "fills")),
        ("Main worry", "Fever since last night", word("n6", "details")), ("Drinking", "Yes, less than usual", word("n6", "for"))]
rows_html = "".join(f'''<div class="row"><div><small>{lab}</small><p><span class="type" style="animation:typing .6s steps(20) {t0:.2f}s both">{val}</span></p></div>
 <span class="tk" style="animation:{a("tickbox", t0 + 0.6, 0.3)}">{CHECK}</span></div>''' for lab, val, t0 in rows)
details = f'''{wm()}
<div class="big2"><h1 {anim(a("rise", VO["n6"] - 0.1, 0.5, EASE_OUT))}>As you talk, Dr Pove <em>fills in your details.</em></h1>
 <span class="never" {anim(a("stamp", word("n6", "never") - 0.08, 0.45))}>Never asked twice</span></div>
<div class="card det" {anim(a("slideR", s[6] + 0.35, 0.6, EASE_OUT))}>
 <h3><span class="mini">{POVE["a"]}</span>Your details</h3>
 <p class="pen" style="animation:{loop("blink", s[6] + 0.6, e[6], 0.7)}">Dr Pove is filling this in&hellip;</p>
 {rows_html}
</div>'''

# 7. After the call: summary, checklist, and an honest answer.
checks = ["Small sips of water, often", "Check her temperature every 4 hours", "Let her rest in light clothes"]
ck0 = word("n7", "checklist") + 0.35
checks_html = "".join(f'<div class="ci"><span class="pbox" style="animation:{a("tickbox", ck0 + i * 0.45, 0.3)}">{CHECK}</span>{c}</div>' for i, c in enumerate(checks))
after = f'''{wm()}
<div class="after"><h1 {anim(a("rise", VO["n7"] - 0.1, 0.5, EASE_OUT))}>When the call ends, <em>you get a plan.</em></h1></div>
<div class="card col" style="left:120px;animation:{a("rise", word("n7", "summary") - 0.2, 0.5, EASE_OUT)}">
 <span class="lab" style="background:#E8F0EC;color:#136F58">Call summary</span>
 <h3>Fever in a 4-year-old since last night</h3>
 <p>Still drinking, but less than usual. Passing urine. No other worries mentioned.</p>
 <p style="margin-top:22px">Dr Pove explains what it may be, in plain words.</p>
</div>
<div class="card col" style="left:695px;animation:{a("rise", word("n7", "checklist") - 0.2, 0.5, EASE_OUT)}">
 <span class="lab" style="background:#FFF4DC;color:#7A4A00">Checklist</span>
 <h3>For the next few days</h3>
 {checks_html}
</div>
<div class="card col" style="left:1270px;animation:{a("rise", word("n7", "honest") - 0.2, 0.5, EASE_OUT)}">
 <span class="lab" style="background:#FDE9E4;color:#9A2E14">Should she see a doctor?</span>
 <h3>An honest answer</h3>
 <div class="verdict" {anim(a("stamp", word("n7", "soon") - 0.1, 0.45))}>Yes. See a doctor today.</div>
 <p class="watch" {anim(a("in", word("n7", "soon") + 0.4, 0.4, "linear"))}>Go to hospital now if she is very drowsy, can&rsquo;t drink, or has a fit.</p>
</div>'''

# 8. Keep your care, and Dr Pove remembers you.
keep_t = word("n8", "keep") - 0.1
rem_t = word("n8", "remember") - 0.2
keep = f'''{wm()}
<div class="card keep" {anim(a("rise", s[8] + 0.35, 0.55, EASE_OUT))}>
 <h3>Keep your care</h3>
 <p>Your summary, checklist and call, saved for later.</p>
 <div class="field"><span class="type" style="animation:typing .9s steps(13) {word("n8", "email") - 0.2:.2f}s both">ada@email.com</span><span class="caret"></span></div>
 <div class="keepbtn" {anim(a("press", keep_t + 0.3, 0.35, "ease-in-out"))}>Keep my care</div>
 <div class="saved" {anim(a("pop", keep_t + 0.7, 0.4))}>{CHECK}Saved to your account</div>
</div>
<div class="endpove rem" {anim(a("popbig", word("n8", "Dr") - 0.2, 0.6), loop("bob", word("n8", "Dr") + 0.4, e[8] + WIPE, 1.1))}>{POVE["c"]}</div>
<div class="wb" {anim(a("pop", rem_t, 0.45))}>Welcome back, Ada.<br>How is your daughter today?</div>
<div class="memo" {anim(a("rise", word("n8", "next") - 0.1, 0.45, EASE_OUT))}><b>Dr Pove remembers:</b> your name, your daughter, and what you talked about last time.</div>'''

# 9. The free health check, then Poveon's tools.
tiles = [("Sleep better", "Sleep Reset", "#5B7FBF", MOON, word("n9", "sleep")),
         ("Ease stress", "Breathing and mood", "#7C6CF0", LEAF, word("n9", "stress")),
         ("Blood pressure", "BP Week", "#136F58", HEART, word("n9", "blood"))]
tiles_html = "".join(f'<div class="tile" style="background:{c};animation:{a("rise", t0 - 0.15, 0.45, EASE_OUT)}"><span class="ic">{ic}</span><b>{t1}</b><span>{t2}</span></div>'
                     for t1, t2, c, ic, t0 in tiles)
ring_t = word("n9", "health") - 0.1
health = f'''{wm()}
<div class="hc"><span class="free" {anim(a("pop", word("n9", "free") - 0.1, 0.4))}>Free &middot; 10 minutes</span>
 <h1 {anim(a("rise", VO["n9"] - 0.05, 0.5, EASE_OUT))}>Then take the <em>health check.</em></h1>
 <p {anim(a("rise", word("n9", "tools") - 0.15, 0.45, EASE_OUT))}>And use Poveon&rsquo;s tools to feel better, day by day.</p></div>
<div class="card res" {anim(a("slideR", ring_t - 0.3, 0.55, EASE_OUT))}>
 <div class="ringsvg"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="none" stroke="#E2E6EC" stroke-width="18"/>
 <circle cx="100" cy="100" r="90" fill="none" stroke="#136F58" stroke-width="18" stroke-linecap="round" stroke-dasharray="565" style="animation:ring72 1.4s cubic-bezier(.3,0,.2,1) {ring_t + 0.2:.2f}s both"/></svg>
 <b {anim(a("pop", ring_t + 1.2, 0.4))}>72</b></div>
 <div><h3>Your results</h3><p>Wellbeing score, heart age, sleep and stress, explained simply.</p></div>
</div>
<div class="tiles">{tiles_html}</div>'''

# 10. For you, your children and your parents.
fam = [("phone-woman.jpg", "50% 30%", "You", word("n10", "you")), ("baby-hat.jpg", "50% 35%", "Your children", word("n10", "children")),
       ("papa-hat.jpg", "50% 25%", "Your parents", word("n10", "parents"))]
fam_html = "".join(f'''<div class="fam" style="left:{120 + i * 580}px;animation:{a("rise", t0 - 0.35, 0.6, EASE_OUT)}"><img src="{PH}{img}" style="object-position:{pos};animation:kb 5s linear {t0 - 0.35:.2f}s both">
 <b style="animation:{a("pop", t0 - 0.05, 0.4)}">{lab}</b></div>''' for i, (img, pos, lab, t0) in enumerate(fam))
family = fam_html

# 11. End card.
tk = word("n11", "Talk")
endc = f'''<h1 class="f1" {anim(a("rise", VO["n11"] - 0.1, 0.45, EASE_OUT))}>Feeling unwell?</h1>
<h1 class="f2" {anim(a("slam", tk - 0.08, 0.5))}>Talk to <em>Dr&nbsp;Pove.</em></h1>
<div class="endpove endbig" {anim(a("popbig", tk + 0.1, 0.65), loop("bob", tk + 0.8, TOTAL, 1.1))}>{POVE["c"]}</div>
<div class="bub2" {anim(a("pop", VO["d5"] - 0.1, 0.4))}>I&rsquo;m here whenever you need&nbsp;me.</div>
<div class="cta" {anim(a("pop", end_of("n11") + 0.2, 0.45), loop("pulse", end_of("n11") + 0.7, TOTAL, 0.7))}>{PHONE}Start a call now</div>
<div class="endlogo" {anim(a("rise", end_of("d5") + 0.1, 0.5, EASE_OUT))}>{LOGO}Poveon<span>poveon.com</span></div>
<p class="disc" {anim(a("in", end_of("d5") + 0.4, 0.4, "linear"))}>Dr Pove is an AI doctor model, not a human doctor. Not for emergencies: call 112.</p>'''

css = open(os.path.join(HERE, "explainer.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "#0B1230", night, "night")}
{scene(2, "radial-gradient(circle at 50% 40%,#22305A 0%,#0B1230 75%)", right, reveal="iris")}
{scene(3, "linear-gradient(135deg,#1d2a4d 0%,#1d3d5a 50%,#136f58 120%)", meet)}
{scene(4, "#ECEFF4", pay)}
{scene(5, "#E6F4EE", call)}
{scene(6, "#F4EFE6", details)}
{scene(7, "#ECEFF4", after)}
{scene(8, "#E6F4EE", keep)}
{scene(9, "#F4EFE6", health)}
{scene(10, "#161B22", family)}
{scene(11, "radial-gradient(circle at 75% 40%,#1F9A78 0%,#136F58 45%,#0C4F3F 100%)", endc, reveal="iris")}
</body></html>'''
open(os.path.join(HERE, "explainer.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
