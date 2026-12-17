"""Writes explainer.html: the landing page explainer (16:9) as one timeline of CSS animations, filmed by film.js.
Everything is timed from the voice lines in vo.json (run voice.py first)."""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PH = "../../public/photos/"
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>'
WORDS = json.load(open(os.path.join(HERE, "vo.json")))
_P = json.load(open(os.path.join(HERE, "pove.json")))  # Dr Pove as drawn in the app (doctor / happy / waving)
_ICONS = dict(re.findall(r"^  (\w+): (.*),$", open(os.path.join(HERE, "../../src/components/icons.tsx")).read(), re.M))
def icon(name):
    inner = _ICONS[name].replace("<>", "").replace("</>", "")
    return f'<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">{inner}</svg>'
POVE = {k: re.sub(r' (width|height|class|aria-hidden)="[^"]*"', "", v) for k, v in _P.items()}

# The voice lines in order, grouped by scene, with the pause before each line (seconds).
SEQ = [
    [("n1", 0.7), ("n2", 0.6)],                                         # 1. late at night
    [("n3", 0.7)],                                                      # 2. the right questions
    [("d1", 0.8), ("n4", 0.45)],                                        # 3. meet Dr. Pove
    [("n5", 0.7)],                                                      # 4. no sign-up, pay, talk, minutes saved
    [("d2", 0.8), ("p1", 0.45), ("d3", 0.4), ("p2", 0.4), ("d4", 0.4)],  # 5. the call
    [("n6", 0.8)],                                                      # 6. notes and details
    [("n7", 0.8)],                                                      # 7. summary, checklist, verdict
    [("n15", 0.8)],                                                     # 8. a real doctor reviews every call
    [("n12", 0.8)],                                                     # 8. the Poveon team: doctor, tests, physician
    [("n8", 0.8)],                                                      # 9. keep your care
    [("n9", 0.8)],                                                      # 10. the health check and its science
    [("n13", 0.8)],                                                     # 11. checklist and tools
    [("n14", 0.7)],                                                     # 12. built from guidelines, sources named
    [("n10", 0.7)],                                                     # 13. the whole family
    [("n11", 0.8), ("d5", 0.55)],                                       # 14. end card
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
loved_t = word("n4", "someone") - 0.1
chips = "".join(f'<span class="chip{" on" if i == 0 else ""}" style="animation:{a("pop", t0 - 0.1, 0.4)}">{txt}</span>' for i, (txt, t0) in enumerate(chip_t))
meet = f'''<div class="glow" {anim(a("in", s[3] + 0.2, 0.8, "ease-out"))}></div>{spark}
<div class="bigpove" {anim(a("popbig", VO["d1"] - 0.35, 0.75), loop("bob", VO["d1"] + 0.5, e[3] + WIPE, 1.2))}>{POVE["b"]}</div>
<div class="hello" {anim(a("pop", VO["d1"] + 0.05, 0.4))}>Hello, I&rsquo;m Dr.&nbsp;Pove.</div>
<div class="meet"><small {anim(a("rise", VO["n4"] - 0.05, 0.4, EASE_OUT))}>Meet</small>
 <h1 {anim(a("slam", word("n4", "Doctor") - 0.08, 0.5))}>Dr. Pove</h1>
 <p {anim(a("rise", word("n4", "AI") - 0.1, 0.45, EASE_OUT))}>An AI doctor model on Poveon</p></div>
<div class="chips">{chips}</div>
<div class="loved" {anim(a("pop", loved_t, 0.45))}>{icon("family")}For you, or someone you love</div>
<p class="honest" {anim(a("in", word("n4", "love") + 0.4, 0.5, "linear"))}>Not a human doctor. Not for emergencies: call 112.</p>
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
save_t = word("n5", "Any") - 0.1
steps_html = "".join(f'<div class="step" style="animation:{a("slideL", t0 - 0.1, 0.45, EASE_OUT)}"><i>{n}</i>{txt}</div>' for n, txt, t0 in steps)
pay = f'''{wm()}
<div class="hl"><h1 {anim(a("slam", VO["n5"] - 0.08, 0.5))}>No sign-up <em>needed.</em></h1></div>
<div class="steps">{steps_html}</div>
<div class="savedmin" {anim(a("rise", save_t, 0.5, EASE_OUT))}><b>{icon("clock")}Unused minutes are saved</b><span>Didn&rsquo;t need them all? Use the rest on your next call.</span></div>
<div class="phone pay" {anim(a("slideR", s[4] + 0.35, 0.6, EASE_OUT))}><div class="scr">
 <p class="pk">HOW MANY MINUTES?</p>
 <div class="mins">{nums}</div><p class="minl">minutes with Dr.&nbsp;Pove</p>
 <div class="track"><div class="trfill" style="animation:fill {sl1 - sl0:.2f}s ease-in-out {sl0:.2f}s both"></div><div class="thumbk" style="animation:thumb {sl1 - sl0:.2f}s ease-in-out {sl0:.2f}s both"></div></div>
 <div class="qp"><span>5</span><span class="on" style="animation:{a("pop", sl1, 0.3)}">10</span><span>15</span><span>30</span></div>
 <div class="paybtn" {anim(a("press", press, 0.35, "ease-in-out"))}>Pay securely</div>
 <p class="secure">Secured by Paystack</p>
 <div class="paid" {anim(a("in", paid_t, 0.3, "linear"))}><div class="ok" {anim(a("pop", paid_t + 0.1, 0.45))}>{CHECK}</div><b>You&rsquo;re all set</b><span>Connecting you to Dr.&nbsp;Pove&hellip;</span></div>
 <div class="left4" {anim(a("pop", word("n5", "saved") - 0.1, 0.45))}>4 minutes left &middot; saved for next time</div>
</div></div>'''

# 5. The call: Dr Pove knows you're a guest, and takes the history.
def bubble(key, who, text):
    return f'<div class="msg {who}" style="animation:{a("msgin", VO[key] - 0.1, 0.45)}">{text}</div>'
pove_lines, benny_lines = ("d2", "d3", "d4"), ("p1", "p2")
rings = "".join(f'<i class="ring" style="animation:{loop("ringout", VO[k], end_of(k), 0.9, "ease-out")}"></i>' for k in pove_lines)
wave_bars = "".join(f'<i style="animation-delay:{k * 0.07:.2f}s"></i>' for k in range(9))
mics = "".join(f'<div class="mic" style="animation:{a("in", VO[k] - 0.1, 0.2, "linear")}, {a("out", end_of(k), 0.2, "linear", "forwards")}">{wave_bars}</div>'
               f'<p class="miclab" style="animation:{a("in", VO[k] - 0.1, 0.2, "linear")}, {a("out", end_of(k), 0.2, "linear", "forwards")}">Benny is speaking</p>' for k in benny_lines)
call = f'''<div class="phone call" {anim(a("rise", s[5] + 0.3, 0.6, EASE_OUT))}><div class="scr">
 <span class="live"><i style="animation:{loop("blink", s[5], e[5] + WIPE, 0.8)}"></i>On a call</span><br>
 <span class="guest">Guest &middot; not logged in</span>
 <div class="callAv">{rings}<div class="callFace">{POVE["b"]}</div></div>
 <p class="cname">Dr.&nbsp;Pove</p><p class="ctime">AI doctor model</p>
 {mics}
 <div class="hang">{PHONE}</div>
</div></div>
<div class="chat">
 {bubble("d2", "pv", "We&rsquo;re meeting for the first time. What&rsquo;s your first name, and what&rsquo;s bothering you today?")}
 {bubble("p1", "you", "I&rsquo;m Benny. My daughter has had a fever since last night.")}
 {bubble("d3", "pv", "I&rsquo;m sorry, Benny. How old is she? Is she drinking and passing urine normally?")}
 {bubble("p2", "you", "She&rsquo;s four. She&rsquo;s drinking, just less than usual.")}
 {bubble("d4", "pv", "Thank you, Benny. Let&rsquo;s go through this together.")}
</div>'''

# 6. Dr. Pove takes notes and saves your details as you talk.
rows = [("Your name", "Benny &middot; saved for next time", word("n6", "talk")), ("Calling about", "His daughter, 4 years old", word("n6", "notes")),
        ("Main worry", "Fever since last night", word("n6", "saves")), ("Drinking", "Yes, less than usual", word("n6", "details"))]
rows_html = "".join(f'''<div class="row"><div><small>{lab}</small><p><span class="type" style="animation:typing .6s steps(20) {t0:.2f}s both">{val}</span></p></div>
 <span class="tk" style="animation:{a("tickbox", t0 + 0.6, 0.3)}">{CHECK}</span></div>''' for lab, val, t0 in rows)
details = f'''{wm()}
<div class="big2"><h1 {anim(a("rise", VO["n6"] - 0.1, 0.5, EASE_OUT))}>As you talk, Dr.&nbsp;Pove <em>takes notes.</em></h1>
 <span class="never" {anim(a("stamp", word("n6", "never") - 0.08, 0.45))}>Never asked twice</span></div>
<div class="card det" {anim(a("slideR", s[6] + 0.35, 0.6, EASE_OUT))}>
 <h3><span class="mini">{POVE["a"]}</span>Call notes</h3>
 <p class="pen" style="animation:{loop("blink", s[6] + 0.6, e[6], 0.7)}">Dr.&nbsp;Pove is writing this down&hellip;</p>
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
 <p style="margin-top:22px">Dr.&nbsp;Pove explains what it may be, in plain words.</p>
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

# 8. Behind every call, a real doctor: reviews each case, adds a note or prescription, reaches out when needed.
dsteps = [("1", "Reviews each case", word("n15", "reviews")), ("2", "Adds a note or prescription", word("n15", "note")), ("3", "Reaches out when needed", word("n15", "reach"))]
dsteps_html = "".join(f'<div class="step" style="animation:{a("slideL", t0 - 0.1, 0.45, EASE_OUT)}"><i>{n}</i>{txt}</div>' for n, txt, t0 in dsteps)
rv_t = word("n15", "real") + 0.3
doctor = f'''{wm()}
<div class="big2" style="top:170px"><h1 {anim(a("rise", VO["n15"] - 0.1, 0.5, EASE_OUT))}>Behind every call, <em>a&nbsp;real doctor.</em></h1></div>
<div class="steps" style="top:560px">{dsteps_html}</div>
<div class="card rvw" {anim(a("slideR", rv_t, 0.6, EASE_OUT))}>
 <div class="rvhead"><span class="rvic">{icon("stethoscope")}</span><div><b>Reviewed by your Poveon doctor</b><small>Licensed by the MDCN</small></div></div>
 <div class="rvbody">
  <p class="rvok" {anim(a("pop", word("n15", "case") - 0.05, 0.4))}>{CHECK}Agrees with Dr.&nbsp;Pove&rsquo;s plan</p>
  <p class="rvnote" {anim(a("rise", word("n15", "note") - 0.1, 0.45, EASE_OUT))}>Keep up the fluids and rest. If the fever isn&rsquo;t down by tomorrow, bring her in.</p>
  <div class="rvrx" {anim(a("rise", word("n15", "prescription") - 0.1, 0.45, EASE_OUT))}><small>Prescription</small><b>Paracetamol syrup</b><span>Every 6 hours if needed, for 3 days</span></div>
 </div>
</div>
<div class="rvping" {anim(a("pop", word("n15", "reach") - 0.05, 0.45), loop("bob", word("n15", "reach") + 0.5, e[8] + WIPE, 1.1))}>{icon("chat")}<div><small>Your doctor</small>How is she feeling this morning?</div></div>'''

# 9. The Poveon team: see a doctor fast, tests with home sample collection, a licensed physician.
helps = [("stethoscope", "#FDE9E4", "#9A2E14", "See a doctor quickly", "If you need a doctor soon, our team helps you see one fast.", word("n12", "Need")),
         ("flask", "#FFF4DC", "#7A4A00", "Tests, collected at home", "Dr.&nbsp;Pove can suggest tests. We collect your sample at home or at a partner lab.", word("n12", "tests")),
         ("chat", "#E8F0EC", "#136F58", "A licensed physician", "For a prescription, or anything you want explained.", word("n12", "physician"))]
helps_html = "".join(f'''<div class="card col help" style="left:{120 + i * 575}px;animation:{a("rise", t0 - 0.2, 0.5, EASE_OUT)}">
 <span class="hic" style="background:{bg};color:{fg}">{icon(ic)}</span><h3>{t1}</h3><p>{t2}</p></div>''' for i, (ic, bg, fg, t1, t2, t0) in enumerate(helps))
team = f'''{wm()}
<div class="after"><h1 {anim(a("rise", VO["n12"] + 0.4, 0.5, EASE_OUT))}>The <em>Poveon team</em> can help.</h1></div>
{helps_html}
<div class="teambtn" {anim(a("pop", word("n12", "explained") - 0.2, 0.45))}>{icon("chat")}Chat with our team</div>'''

# 10. Keep your care, and Dr. Pove remembers you.
keep_t = word("n8", "keep") - 0.1
rem_t = word("n8", "remember") - 0.2
keep = f'''{wm()}
<div class="card keep" {anim(a("rise", s[10] + 0.35, 0.55, EASE_OUT))}>
 <h3>Keep your care</h3>
 <p>Your summary, checklist and call, saved for later.</p>
 <div class="field"><span class="type" style="animation:typing .9s steps(15) {word("n8", "email") - 0.2:.2f}s both">benny@email.com</span><span class="caret"></span></div>
 <div class="keepbtn" {anim(a("press", keep_t + 0.3, 0.35, "ease-in-out"))}>Keep my care</div>
 <div class="saved" {anim(a("pop", keep_t + 0.7, 0.4))}>{CHECK}Saved to your account</div>
</div>
<div class="endpove rem" {anim(a("popbig", word("n8", "Doctor") - 0.2, 0.6), loop("bob", word("n8", "Doctor") + 0.4, e[10] + WIPE, 1.1))}>{POVE["c"]}</div>
<div class="wb" {anim(a("pop", rem_t, 0.45))}>Welcome back, Benny.<br>How is your daughter today?</div>
<div class="memo" {anim(a("rise", word("n8", "next") - 0.1, 0.45, EASE_OUT))}><b>Dr.&nbsp;Pove remembers:</b> your name, your daughter, and what you talked about last time.</div>'''

# 11. The free health check, and the proven tools it is built on.
ring_t = word("n9", "health") - 0.1
basis = [("WHO", "WHO-5 Wellbeing Index", "World Health Organization", word("n9", "wellbeing")),
         ("WHO", "Heart risk charts", "World Health Organization, 2019", word("n9", "heart")),
         ("PHQ", "PHQ-9 &middot; mood", "Used by doctors worldwide", word("n9", "mood")),
         ("GAD", "GAD-7 &middot; anxiety", "Used by doctors worldwide", word("n9", "anxiety")),
         ("FIN", "FINDRISC &middot; diabetes risk", "Finnish Diabetes Risk Score", word("n9", "diabetes")),
         ("BMI", "Body mass and blood pressure", "WHO guidelines", word("n9", "risk", 2))]
basis_html = "".join(f'''<div class="basis" style="animation:{a("pop", t0 - 0.1, 0.4)}"><span>{tag}</span><div><b>{t1}</b><small>{t2}</small></div></div>''' for tag, t1, t2, t0 in basis)
health = f'''{wm()}
<div class="hc"><span class="free" {anim(a("pop", word("n9", "free") - 0.1, 0.4))}>Free &middot; 10 minutes</span>
 <h1 {anim(a("rise", VO["n9"] - 0.05, 0.5, EASE_OUT))}>Then take the <em>health check.</em></h1>
 <p {anim(a("rise", word("n9", "proven") - 0.15, 0.45, EASE_OUT))}>Built on proven tools that doctors trust.</p></div>
<div class="card res" {anim(a("slideR", ring_t - 0.3, 0.55, EASE_OUT))}>
 <div class="ringsvg"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="none" stroke="#E2E6EC" stroke-width="18"/>
 <circle cx="100" cy="100" r="90" fill="none" stroke="#136F58" stroke-width="18" stroke-linecap="round" stroke-dasharray="565" style="animation:ring72 1.4s cubic-bezier(.3,0,.2,1) {ring_t + 0.2:.2f}s both"/></svg>
 <b {anim(a("pop", ring_t + 1.2, 0.4))}>72</b></div>
 <div><h3>Your results</h3><p>Wellbeing, heart age, mood, sleep and more, explained simply.</p></div>
</div>
<div class="basisgrid">{basis_html}</div>'''

# 12. Results become a daily checklist and 15+ tools.
todo = [("Morning check-in", "3 taps, then your plan for today"), ("Walk for 30 minutes", "Why: it lowers your blood pressure"), ("Measure your blood pressure", "BP Week, day 3 of 7")]
ck1 = word("n13", "checklist") + 0.2
todo_html = "".join(f'<div class="ci"><span class="pbox" style="animation:{a("tickbox", ck1 + 0.5 + i * 0.5, 0.3)}">{CHECK}</span><div><b>{t1}</b><small>{t2}</small></div></div>' for i, (t1, t2) in enumerate(todo))
tools = [("wind", "Calm Kit", "Stress", "#7C6CF0", word("n13", "stress")), ("sun", "Mood Steps", "Mood", "#E2582F", word("n13", "mood")),
         ("moon", "Sleep Reset", "Sleep", "#5B7FBF", word("n13", "sleep")), ("gauge", "BP Week", "Blood pressure", "#136F58", word("n13", "blood")),
         ("heart", "Heart Age Rewind", "Heart health", "#C2416B", word("n13", "heart")), ("flask", "Lab Explainer", "Lab results", "#B7791F", word("n13", "lab")),
         ("smoke", "Quit Coach", "Stop smoking", "#4B5563", word("n13", "smoking")), ("family", "Family Watch", "Your family", "#1F9A78", word("n13", "family"))]
tools_html = "".join(f'<div class="tool" style="animation:{a("pop", t0 - 0.12, 0.4)}"><span style="background:{c}">{icon(ic)}</span><b>{t1}</b><small>{t2}</small></div>' for ic, t1, t2, c, t0 in tools)
toolsc = f'''{wm()}
<div class="after"><h1 {anim(a("rise", VO["n13"] - 0.1, 0.5, EASE_OUT))}>A daily checklist, and <em>15+ tools.</em></h1></div>
<div class="card todo" {anim(a("slideL", word("n13", "checklist") - 0.3, 0.5, EASE_OUT))}><span class="lab" style="background:#FFF4DC;color:#7A4A00">Today</span>{todo_html}</div>
<div class="toolgrid">{tools_html}</div>
<div class="more" {anim(a("pop", word("n13", "fifteen") - 0.1, 0.4))}>+ Tinnitus Relief, Genotype Match, The Bench and more</div>'''

# 13. Every tool and checklist card is built from guidelines, and names its source.
src_t = [("WHO", word("n14", "World"), 1250, 130), ("NICE", word("n14", "NICE"), 1560, 260), ("ESH", word("n14", "more") - 0.1, 1290, 760),
         ("ADA", word("n14", "more") + 0.15, 1600, 640), ("Research trials", word("n14", "research") - 0.1, 1180, 470)]
src_html = "".join(f'<span class="srcb" style="left:{x}px;top:{y}px;animation:{a("popbig", t0 - 0.1, 0.55)}, {loop("bob", t0 + 0.5, e[13] + WIPE, 1.3 + k * 0.15)}">{t}</span>' for k, (t, t0, x, y) in enumerate(src_t))
sources = f'''{wm()}
<div class="big2" style="top:200px"><h1 {anim(a("rise", VO["n14"] - 0.1, 0.5, EASE_OUT))}>Built from <em>medical guidelines</em> and research.</h1></div>
<div class="card cardx" {anim(a("rise", word("n14", "card") - 0.2, 0.55, EASE_OUT))}>
 <span class="lab" style="background:#E8F0EC;color:#136F58">Checklist card</span>
 <h3>Walk for 30 minutes, 5 days a week</h3>
 <p><b>Why:</b> regular walking lowers blood pressure and protects your heart.</p>
 <div class="srcline" {anim(a("in", word("n14", "names") - 0.1, 0.4, "linear"), loop("pulse", word("n14", "names") + 0.3, e[13] + WIPE, 0.6))}>{icon("shield")}Source: WHO guidelines on physical activity, 2020</div>
</div>
{src_html}'''

# 14. For you, your children and your parents.
fam = [("phone-woman.jpg", "50% 30%", "You", word("n10", "you")), ("baby-hat.jpg", "50% 35%", "Your children", word("n10", "children")),
       ("papa-hat.jpg", "50% 25%", "Your parents", word("n10", "parents"))]
fam_html = "".join(f'''<div class="fam" style="left:{120 + i * 580}px;animation:{a("rise", t0 - 0.35, 0.6, EASE_OUT)}"><img src="{PH}{img}" style="object-position:{pos};animation:kb 5s linear {t0 - 0.35:.2f}s both">
 <b style="animation:{a("pop", t0 - 0.05, 0.4)}">{lab}</b></div>''' for i, (img, pos, lab, t0) in enumerate(fam))
family = fam_html

# 15. End card.
tk = word("n11", "Talk")
endc = f'''<h1 class="f1" {anim(a("rise", VO["n11"] - 0.1, 0.45, EASE_OUT))}>Feeling unwell?</h1>
<h1 class="f2" {anim(a("slam", tk - 0.08, 0.5))}>Talk to <em>Dr.&nbsp;Pove.</em></h1>
<div class="endpove endbig" {anim(a("popbig", tk + 0.1, 0.65), loop("bob", tk + 0.8, TOTAL, 1.1))}>{POVE["c"]}</div>
<div class="bub2" {anim(a("pop", VO["d5"] - 0.1, 0.4))}>I&rsquo;m here whenever you need&nbsp;me.</div>
<div class="cta" {anim(a("pop", end_of("n11") + 0.2, 0.45), loop("pulse", end_of("n11") + 0.7, TOTAL, 0.7))}>{PHONE}Start a call now</div>
<div class="endlogo" {anim(a("rise", end_of("d5") + 0.1, 0.5, EASE_OUT))}>{LOGO}Poveon<span>poveon.com</span></div>
<p class="disc" {anim(a("in", end_of("d5") + 0.4, 0.4, "linear"))}>Dr.&nbsp;Pove is an AI doctor model, not a human doctor. Not for emergencies: call 112.</p>'''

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
{scene(8, "#E6F4EE", doctor)}
{scene(9, "#F4EFE6", team)}
{scene(10, "#E6F4EE", keep)}
{scene(11, "#F4EFE6", health)}
{scene(12, "#ECEFF4", toolsc)}
{scene(13, "#E6F4EE", sources)}
{scene(14, "#161B22", family)}
{scene(15, "radial-gradient(circle at 75% 40%,#1F9A78 0%,#136F58 45%,#0C4F3F 100%)", endc, reveal="iris")}
</body></html>'''
open(os.path.join(HERE, "explainer.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
