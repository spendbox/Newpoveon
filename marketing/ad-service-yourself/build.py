"""Writes ad.html: the whole ad as one timeline of CSS animations, filmed frame by frame by film.js."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
PH = "file:///home/user/Newpoveon/public/photos/"
LOGO = '<svg viewBox="0 0 400 400"><path fill="#8FD3BF" d="M160 136 L160 12 Q160 5 164.9 9.9 L233 78 Q250 95 250 119 L250 136 Q250 140 246 140 L164 140 Q160 140 160 136Z"/><path fill="#3FA88A" d="M12 160 L136 160 Q140 160 140 164 L140 246 Q140 250 136 250 L119 250 Q95 250 78 233 L9.9 164.9 Q5 160 12 160Z"/><path fill="#136F58" d="M168 160 L279 160 Q305 160 323.4 178.4 L390.1 245.1 Q395 250 388 250 L266 250 Q250 250 250 266 L250 388 Q250 395 245.1 390.1 L178.4 323.4 Q160 305 160 279 L160 168 Q160 160 168 160Z"/></svg>'
CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'

# Scenes: (start, end), timed to the ElevenLabs voice lines in vo.json
S = {1: (0, 3.5), 2: (3.5, 6.5), 3: (6.5, 9.9), 4: (9.9, 12.6), 5: (12.6, 19.35), 6: (19.35, 31.45), 7: (31.45, 37.6)}
TOTAL = 37.6
# When each voice line starts (seconds). "me" is the second voice: "Me??? I'm fine ooooo"
VO = {"v1": 0.15, "v2": 3.6, "v3": 6.6, "v4": 10.0, "v5": 12.85, "me": 16.1, "v6": 19.5, "v7": 23.9, "v8": 31.65}
WORDS = json.load(open(os.path.join(HERE, "vo.json")))

def word(line, w, n=1):
    """Absolute time the n-th occurrence of word w is spoken in a voice line."""
    hits = [t for x, t in WORDS[line]["words"] if x.lower() == w.lower()]
    return VO[line] + hits[n - 1]

def a(name, t, d=0.45, ease="cubic-bezier(.2,1.5,.4,1)", extra="both"):
    return f"{name} {d}s {ease} {t:.2f}s {extra}"

def anim(*parts):
    return f'style="animation:{", ".join(parts)}"'

def scene(n, bg, body):
    s, e = S[n]
    return f'<section class="sc" style="background:{bg};animation:life {e - s:.2f}s linear {s:.2f}s 1 none">{body}</section>'

def q_and_a(n, question, answer, ans_at, color="#FFD166"):
    """ans_at is an absolute time."""
    s, _ = S[n]
    return (f'<h1 class="q" {anim(a("pop", s + 0.08))}>{question}</h1>'
            f'<h2 class="ans" style="color:{color};animation:{a("slam", ans_at - 0.08, 0.4)}">{answer}</h2>')

s1, s2, s3, s4, s5, s6, s7 = (S[i][0] for i in range(1, 8))
c1, c2, c3, c4 = word("v1", "And") + 0.1, word("v2", "Straight") + 0.05, word("v3", "Mechanic") + 0.05, word("v4", "Bundle") + 0.05

# 1. Phone on 1%
battery = f'''<div class="icon" {anim(a("pop", s1 + 0.15, 0.5), a("shake", s1 + 0.3, 0.12, "linear", "8 alternate"))}>
<svg viewBox="0 0 520 260" width="620">
 <rect x="10" y="10" width="450" height="240" rx="44" fill="none" stroke="#fff" stroke-width="18"/>
 <rect x="470" y="85" width="34" height="90" rx="12" fill="#fff"/>
 <rect class="fill" x="36" y="36" width="398" height="188" rx="24" fill="#3FD18A" style="transform-origin:36px 0;animation:{a("charge", c1, 1.1, "cubic-bezier(.3,0,.2,1)")}"/>
 <rect x="36" y="36" width="22" height="188" rx="10" fill="#FF4D3D" style="animation:{a("blink", s1, 0.35, "steps(2)", "4 both")}"/>
 <text x="235" y="162" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="110" fill="#fff" style="animation:{a("out", c1, 0.2, "linear")}">1%</text>
 <text x="235" y="162" text-anchor="middle" font-family="Bricolage Grotesque" font-weight="800" font-size="110" fill="#10221D" style="animation:{a("in", c1 + 0.65, 0.3, "linear")}">100%</text>
</svg>
<svg class="plug" viewBox="0 0 100 60" width="230" style="animation:{a("plugin", c1 - 0.15, 0.35, "cubic-bezier(.3,1.4,.5,1)")}"><rect x="30" y="10" width="60" height="40" rx="10" fill="#FFD166"/><rect x="6" y="18" width="26" height="8" rx="3" fill="#FFD166"/><rect x="6" y="34" width="26" height="8" rx="3" fill="#FFD166"/><rect x="88" y="24" width="300" height="12" fill="#FFD166"/></svg>
</div>'''

# 2. Fuel light
gauge = f'''<div class="icon" {anim(a("pop", s2 + 0.15, 0.5))}>
<svg viewBox="0 0 600 420" width="640">
 <path d="M60 320 A240 240 0 0 1 540 320" fill="none" stroke="#ffffff40" stroke-width="40" stroke-linecap="round"/>
 <path d="M60 320 A240 240 0 0 1 540 320" fill="none" stroke="#fff" stroke-width="40" stroke-linecap="round" pathLength="100" stroke-dasharray="100" style="stroke-dashoffset:100;animation:{a("fillarc", c2, 1.0, "cubic-bezier(.3,0,.2,1)")}"/>
 <text x="38" y="410" font-family="Bricolage Grotesque" font-weight="800" font-size="64" fill="#fff">E</text>
 <text x="522" y="410" font-family="Bricolage Grotesque" font-weight="800" font-size="64" fill="#fff">F</text>
 <g style="transform-origin:300px 320px;transform:rotate(-82deg);animation:{a("needle", c2, 1.0, "cubic-bezier(.3,1.3,.5,1)")}"><rect x="292" y="110" width="16" height="215" rx="8" fill="#FFD166"/></g>
 <circle cx="300" cy="320" r="30" fill="#FFD166"/>
</svg>
<div class="lamp" style="animation:{a("blink", s2, 0.3, "steps(2)", "3 both")}"><svg viewBox="0 0 24 24" width="120" height="120" fill="#FFD166"><path d="M5 3h9a1 1 0 0 1 1 1v7h1.5a2.5 2.5 0 0 1 2.5 2.5V17a1 1 0 0 0 2 0V9.4l-2.7-2.7 1.4-1.4L22 8.6V17a3 3 0 0 1-6 0v-3.5a.5.5 0 0 0-.5-.5H15v8H4V4a1 1 0 0 1 1-1zm1 2v5h7V5H6z"/></svg></div>
</div>'''

# 3. Generator
puffs = "".join(
    f'<span class="puff" style="left:{60 + (i % 3) * 30}px;animation:{a("puff", s3 + 0.1 + i * 0.22, 0.9, "ease-out")}"></span>'
    for i in range(5))
gen = f'''<div class="icon" {anim(a("pop", s3 + 0.15, 0.5))}>
<div class="gen" style="animation:{a("shake", s3 + 0.2, 0.08, "linear", "12 alternate")}">
 <div class="pipe">{puffs}</div>
 <div class="body"><div class="panel"><i></i><i></i><i></i></div><b>GEN</b></div>
 <div class="wheels"><i></i><i></i></div>
</div>
<svg class="wrench" viewBox="0 0 24 24" width="230" fill="none" stroke="#FFD166" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="animation:{a("spinin", c3, 0.5)}"><path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3z"/><path d="M14.7 6.3 17 4a4 4 0 0 1 3 3l-2.3 2.3"/></svg>
</div>'''

# 4. Data finished
data = f'''<div class="icon" {anim(a("pop", s4 + 0.15, 0.5))}>
<div class="dcard">
 <div class="dtop"><svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="#10221D" stroke-width="2.6" stroke-linecap="round"><path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.4" fill="#10221D"/></svg><span>Data balance</span></div>
 <div class="dnum"><span style="animation:{a("out", c4, 0.15, "linear")}">0.01 GB</span><span class="dnew" style="animation:{a("in", c4 + 0.2, 0.25, "linear")}">10 GB</span></div>
 <div class="dbar"><i style="animation:{a("datafill", c4, 0.7, "cubic-bezier(.3,0,.2,1)")}"></i></div>
 <div class="dok" style="animation:{a("pop", c4 + 0.5)}">{CHECK} Bundle active</div>
</div></div>'''

# 5. And you?
you = f'''<div class="photo" style="background-image:url({PH}man-glasses.jpg);animation:{a("kb", s5, S[5][1] - s5, "linear")}"></div>
<div class="shade"></div>
<h1 class="you" {anim(a("pop", s5 + 0.25, 0.5))}>And you?</h1>
<h2 class="when" {anim(a("rise", word("v5", "When") - 0.1, 0.5, "cubic-bezier(.2,1,.3,1)"))}>When last did <em>you</em> get serviced?</h2>
<div class="bubble" {anim(a("pop", VO["me"] - 0.1, 0.45), a("wobble", VO["me"] + 0.35, 0.5, "ease-in-out", "4 alternate"))}>&ldquo;Me?? I&rsquo;m fine ooo.&rdquo;</div>'''

# 6. Poveon
chips = [(w, word("v7", w) - 0.05, x, y) for w, x, y in [("Heart", -330, -260), ("Sugar", 330, -120), ("Pressure", -350, 60), ("Sleep", 340, 230), ("Stress", -320, 380)]]
chip_html = "".join(f'<div class="chip" style="transform:translate({x}px,{y}px);animation:{a("chippop", t)}"><span>{CHECK}</span>{w}</div>' for w, t, x, y in chips)
phone = f'''<div class="phone" {anim(a("rise", s6 + 0.45, 0.6, "cubic-bezier(.2,1,.3,1)"))}><div class="scr">
<div class="hero"><p>YOUR HEART AGE</p><div class="heart"><svg viewBox="0 0 150 134" width="170" height="150"><path d="M75 128 C26 96 6 70 12 44 C18 18 50 8 75 34 C100 8 132 18 138 44 C144 70 124 96 75 128 Z" fill="#FF7A59"/></svg><span>41</span></div><small>You&rsquo;re 46. Nice one.</small></div>
<div class="cards">
<div class="c"><span class="dot g">Looking good</span><br>Blood sugar<b>Low risk</b></div>
<div class="c"><span class="dot w">Worth checking</span><br>Pressure<b>138/88</b></div>
<div class="c"><span class="dot g">Looking good</span><br>Sleep<b>7 to 9 hrs</b></div>
<div class="c"><span class="dot g">Looking good</span><br>Stress<b>Calm</b></div></div>
<div class="plan">This week: a 20-minute walk after dinner<small>Built around your life</small></div>
</div></div>'''
pov = f'''<div class="brand" {anim(a("pop", s6 + 0.15, 0.5))}>{LOGO}<span>Poveon</span></div>
<h2 class="tag" {anim(a("rise", word("v6", "A") - 0.1, 0.5, "cubic-bezier(.2,1,.3,1)"))}>A full service.<br><em>Right on your phone.</em></h2>
<div class="stage">{phone}{chip_html}</div>
<div class="strip" {anim(a("rise", word("v7", "Checked") - 0.1, 0.45, "cubic-bezier(.2,1,.3,1)"))}><b>Done in minutes</b><span>+ a plan that fits your life</span></div>'''

# 7. End card
end = f'''<h1 class="e1" {anim(a("pop", VO["v8"] - 0.05, 0.5))}>You service everything.</h1>
<h1 class="e2" {anim(a("slam", word("v8", "Service") - 0.08, 0.45))}>Service yourself too.</h1>
<div class="endlogo" {anim(a("rise", s7 + 3.3, 0.5, "cubic-bezier(.2,1,.3,1)"))}>{LOGO}<span>Poveon</span></div>
<div class="url" {anim(a("rise", s7 + 3.7, 0.5, "cubic-bezier(.2,1,.3,1)"))}>poveon.com</div>
<div class="go" {anim(a("pop", s7 + 4.2, 0.5), a("pulse", s7 + 4.7, 0.6, "ease-in-out", "4 alternate"))}>Start your check {CHECK}</div>'''

css = open(os.path.join(HERE, "ad.css")).read()
html = f'''<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{css}</style></head><body>
{scene(1, "#1D2A4D", q_and_a(1, "Phone on 1%?", "And you&rsquo;re charging it now.", word("v1", "And")) + battery)}
{scene(2, "#D9452B", q_and_a(2, "Fuel light on?", "Straight to the filling station.", word("v2", "Straight"), "#FFE7A3") + gauge)}
{scene(3, "#136F58", q_and_a(3, "Gen making noise?", "Mechanic. Immediately.", word("v3", "Mechanic")) + gen)}
{scene(4, "#7C6CF0", q_and_a(4, "Data finished?", "Bundle. Bought.", word("v4", "Bundle"), "#FFE7A3") + data)}
{scene(5, "#000", you)}
{scene(6, "#0E2A24", pov)}
{scene(7, "#FFD166", end)}
<div class="wm" style="animation:life {S[6][0]:.2f}s linear 0s 1 none">{LOGO}Poveon</div>
</body></html>'''
open(os.path.join(HERE, "ad.html"), "w").write(html)
json.dump({"total": TOTAL, "scenes": S, "vo": VO}, open(os.path.join(HERE, "timeline.json"), "w"))
print("ok")
