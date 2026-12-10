"""Writes ad.html: the stress-check ad as one timeline of CSS animations, filmed frame by frame by film.js.
Everything is timed from the voice lines in vo.json (run voice.py first)."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
WORDS = json.load(open(os.path.join(HERE, "vo.json")))

# The voice lines in order, grouped by scene, with the pause before each line (seconds).
# Longer pauses after the bingo squares and the two questions give viewers time to tick and answer.
SEQ = [
    [("h1", 0.2)],
    [("b0", 0.35), ("b1", 0.3), ("b2", 0.55), ("b3", 0.55), ("b4", 0.55), ("b5", 0.55), ("b6", 0.55), ("b7", 0.7)],
    [("s1", 0.55), ("s2", 0.55), ("s3", 0.55), ("s4", 0.6)],
    [("r0", 0.7), ("r1", 0.35), ("r2", 1.4), ("r4", 1.5)],
    [("p1", 0.6)],
    [("e1", 0.55)],
]
END_HOLD = 3.4  # end card stays after the last line

VO, S, t = {}, {}, 0.0
for n, group in enumerate(SEQ, 1):
    for i, (key, gap) in enumerate(group):
        t += gap
        if i == 0:
            S[n] = [0.0 if n == 1 else round(t - 0.25, 2), None]
            if n > 1: S[n - 1][1] = S[n][0]
        VO[key] = round(t, 2)
        t += WORDS[key]["len"]
S[len(SEQ)][1] = TOTAL = round(t + END_HOLD, 2)
S = {n: tuple(v) for n, v in S.items()}

def word(line, w, n=1):
    """Absolute time the n-th occurrence of word w is spoken in a voice line."""
    hits = [x for x, _ in WORDS[line]["words"]]
    times = [tt for x, tt in WORDS[line]["words"] if x.lower() == w.lower()]
    assert times, (line, w, hits)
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

s1, s2, s3, s4, s5, s6 = (S[i][0] for i in range(1, 7))
EASE_OUT = "cubic-bezier(.2,1,.3,1)"

# 1. Hook
clip = "".join(f'<div class="row"><span class="box" style="animation:{a("tickbox", s1 + 0.7 + i * 0.25, 0.3)}">{CHECK}</span><i></i></div>' for i in range(3))
hook = f'''<h1 class="hk1" {anim(a("slam", VO["h1"] - 0.05, 0.45))}>Quick<br>stress check</h1>
<div class="clip" {anim(a("pop", s1 + 0.35, 0.5))}><div class="clipTop"></div>{clip}</div>
<h2 class="hk2" {anim(a("rise", word("h1", "Play") - 0.1, 0.45, EASE_OUT))}>Play along!</h2>'''

# 2. Bingo
squares = [("b1", "Woke up already tired"), ("b2", "Snapped at someone over small thing"), ("b3", "Scrolling at 2am"),
           ("b4", "Headache by noon"), ("b5", "Traffic made you shout"), ("b6", "Can&rsquo;t remember your last proper laugh")]
cells = "".join(
    f'''<div class="cell" style="animation:{a("cellpop", s2 + 0.5 + i * 0.07, 0.4)}, {a("cellon", VO[k] - 0.05, 0.3, "ease-out")}">
<p>{txt}</p><span class="stamp" style="animation:{a("stamp", VO[k] + 0.35, 0.35)}">{CHECK}</span></div>'''
    for i, (k, txt) in enumerate(squares))
bingo = f'''<h1 class="bt" {anim(a("pop", VO["b0"] - 0.05, 0.45))}>STRESS BINGO</h1>
<h2 class="bs" {anim(a("rise", word("b0", "Tick") - 0.1, 0.4, EASE_OUT))}>Tick yours <span>{CHECK}</span></h2>
<div class="grid">{cells}</div>
<div class="banner" {anim(a("slam", VO["b7"] - 0.05, 0.45))}><b>3 or more?</b><span style="animation:{a("in", word("b7", "Your") - 0.05, 0.3, "linear")}">Your stress is talking.</span></div>'''

# 3. Body scan
drop, unclench, out = word("s4", "Drop"), word("s4", "Unclench"), word("s4", "out")
spots = [("s1", "jaw", "Jaw clenched?", 300, 300), ("s2", "shoulders", "Shoulders up?", 150, 470), ("s3", "breath", "Holding your breath?", 300, 600)]
spot_html, ask_html = "", ""
for i, (key, w, label, x, y) in enumerate(spots):
    t0 = word(key, w) - 0.1
    t_next = word(spots[i + 1][0], spots[i + 1][1]) - 0.15 if i + 1 < len(spots) else drop - 0.15
    ask_html += f'<div class="ask" style="animation:{a("pop", t0, 0.4)}, {a("out", t_next, 0.15, "linear", "forwards")}">{label}</div>'
    spot_html += (f'<i class="hot" style="left:{x - 45}px;top:{y - 45}px;animation:{a("pop", t0, 0.35)}, {a("hotpulse", t0 + 0.35, 0.5, "ease-in-out", "6 alternate")}, {a("calm", unclench if w != "shoulders" else drop, 0.5, "ease-out", "forwards")}"></i>'
)
body = f'''<h1 class="bodyT" {anim(a("pop", VO["s1"] - 0.05, 0.45))}>Now, your body.</h1>
<div class="fig">
 <div class="breath" style="animation:{a("inhale", word("s4", "And") - 0.1, 0.9, "ease-in-out", "forwards")}, {a("exhale", out - 0.05, end_of("s4") - out + 0.6, "ease-in-out", "forwards")}"></div>
 <svg viewBox="0 0 600 760" width="600" height="760">
  <g style="transform:translateY(-60px);animation:{a("shrugdown", drop, 0.9, "cubic-bezier(.3,1.3,.5,1)", "forwards")}">
   <path d="M40 760 C40 560 140 500 240 480 L262 400 L338 400 L360 480 C460 500 560 560 560 760 Z" fill="#F4EFE6"/>
   <g stroke="#FF6B57" stroke-width="10" stroke-linecap="round" fill="none" style="animation:{a("out", drop, 0.4, "linear", "forwards")}"><path d="M120 470 l25 -30 l20 25 l25 -30"/><path d="M410 440 l25 30 l20 -25 l25 30"/></g>
  </g>
  <ellipse cx="300" cy="230" rx="128" ry="150" fill="#F4EFE6"/>
  <circle cx="252" cy="215" r="13" fill="#10221D"/><circle cx="348" cy="215" r="13" fill="#10221D"/>
  <g style="animation:{a("out", unclench, 0.3, "linear", "forwards")}"><path d="M250 300 h100" stroke="#10221D" stroke-width="12" stroke-linecap="round"/>
   <g stroke="#FF6B57" stroke-width="8" stroke-linecap="round"><path d="M160 300 l-30 -8"/><path d="M162 325 l-32 4"/><path d="M440 300 l30 -8"/><path d="M438 325 l32 4"/></g></g>
  <path d="M250 292 Q300 336 350 292" stroke="#10221D" stroke-width="12" stroke-linecap="round" fill="none" style="opacity:0;animation:{a("in", unclench + 0.1, 0.3, "linear")}"/>
 </svg>
 {spot_html}
</div>
{ask_html}
<div class="steps">
 <span {anim(a("rise", drop - 0.05, 0.4, EASE_OUT))}>Drop.</span>
 <span {anim(a("rise", unclench - 0.05, 0.4, EASE_OUT))}>Unclench.</span>
 <span {anim(a("rise", word("s4", "breathe") - 0.05, 0.4, EASE_OUT))}>Breathe out&hellip;</span>
</div>'''

# 4. The real check (GAD-2: published wording and scoring)
OPTS = [("0", "Not at all"), ("1", "Several days"), ("2", "More than half the days"), ("3", "Nearly every day")]
def qcard(n, title, t_in, t_pause):
    opts = "".join(f'<div class="opt" style="animation:{a("rise", t_in + 0.35 + i * 0.08, 0.35, EASE_OUT)}, {a("optping", t_pause + i * 0.3, 0.3, "ease-out")}"><b>{v}</b>{l}</div>'
                   for i, (v, l) in enumerate(OPTS))
    return f'''<div class="qc q{n}" {anim(a("rise", t_in, 0.45, EASE_OUT))}><small>Question {n}</small><h3>{title}</h3><div class="opts">{opts}</div></div>'''
real = f'''<p class="kick" {anim(a("pop", VO["r0"] + 0.1, 0.4))}>Feel that?</p>
<h1 class="rt" {anim(a("pop", word("r0", "two") - 0.05, 0.45))}>2 questions<br>doctors use</h1>
<p class="stem" {anim(a("rise", VO["r1"] - 0.05, 0.4, EASE_OUT))}>Over the last 2 weeks, how often have you been bothered by:</p>
{qcard(1, "Feeling nervous, anxious, or on edge", word("r1", "how") - 0.1, end_of("r1") + 0.15)}
{qcard(2, "Not being able to stop or control worrying", VO["r2"] - 0.05, end_of("r2") + 0.15)}
<div class="score" {anim(a("slam", word("r4", "Three") - 0.08, 0.45))}><b>Add them up. 3 or more?</b><span style="animation:{a("in", word("r4", "Your") - 0.05, 0.3, "linear")}">Your mind is asking for a service.</span></div>'''

# 5. Poveon
plan_t = word("p1", "plan") - 0.25
phone = f'''<div class="phone" {anim(a("rise", s5 + 0.45, 0.6, EASE_OUT))}><div class="scr">
<div class="pv1" style="animation:{a("out", plan_t, 0.3, "linear", "forwards")}">
 <p class="ph">MOOD AND STRESS</p><div class="bar"><i></i></div>
 <p class="pstem">Over the last 2 weeks, how often have you been bothered by:</p>
 <h4>Feeling nervous, anxious, or on edge</h4>
 {"".join(f'<div class="popt{" on" if v == "1" else ""}">{l}</div>' for v, l in OPTS)}
</div>
<div class="pv2" style="animation:{a("in", plan_t + 0.2, 0.35, "linear")}">
 <p class="ph">YOUR PLAN</p>
 <div class="pc y"><b>5 minutes of slow breathing</b>Breathe in for 4, out for 6.</div>
 <div class="pc"><b>Call someone you care about</b>Just to talk.</div>
 <div class="pc"><b>Phone away an hour before bed</b>Better sleep, calmer days.</div>
</div></div></div>'''
pov = f'''<div class="brand" {anim(a("pop", s5 + 0.15, 0.5))}>{LOGO}<span>Poveon</span></div>
<h2 class="tag" {anim(a("rise", word("p1", "stress") - 0.1, 0.5, EASE_OUT))}>A full stress check.<br><em>Then a plan for you.</em></h2>
<div class="stage">{phone}</div>'''

# 6. End card
end = f'''<h1 class="e1" {anim(a("pop", VO["e1"] - 0.05, 0.5))}>You service everything.</h1>
<h1 class="e2" {anim(a("slam", word("e1", "Service", 2) - 0.08, 0.45))}>Service yourself too.</h1>
<div class="endlogo" {anim(a("rise", s6 + 3.2, 0.5, EASE_OUT))}>{LOGO}<span>Poveon</span></div>
<div class="url" {anim(a("rise", s6 + 3.6, 0.5, EASE_OUT))}>poveon.com</div>
<div class="go" {anim(a("pop", s6 + 4.1, 0.5), a("pulse", s6 + 4.6, 0.6, "ease-in-out", "4 alternate"))}>Check your stress {CHECK}</div>'''

css = open(os.path.join(HERE, "ad.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "#FFD166", hook)}
{scene(2, "#7C6CF0", bingo)}
{scene(3, "#136F58", body)}
{scene(4, "#F4EFE6", real)}
{scene(5, "#0E2A24", pov)}
{scene(6, "#FFD166", end)}
<div class="wm" style="animation:life {S[3][1]:.2f}s linear {S[2][0]:.2f}s 1 none">{LOGO}Poveon</div>
<div class="wm dark" style="animation:life {S[4][1] - S[4][0]:.2f}s linear {S[4][0]:.2f}s 1 none">{LOGO}Poveon</div>
</body></html>'''
open(os.path.join(HERE, "ad.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok", TOTAL, S)
