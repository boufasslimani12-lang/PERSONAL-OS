# BFS Organisation — logo generator. One geometry, every variant.
import os, sys
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
f = lambda n: ("%.2f" % n).rstrip("0").rstrip(".")

# ---------- Symbol: pillar + two stacked modules (a modular "B") on a 48 grid ----------
def module(x, y, w, h, rl):
    r = h / 2
    return (f"M{f(x+rl)} {f(y)}H{f(x+w-r)}A{f(r)} {f(r)} 0 0 1 {f(x+w-r)} {f(y+h)}H{f(x+rl)}"
            f"A{f(rl)} {f(rl)} 0 0 1 {f(x)} {f(y+h-rl)}V{f(y+rl)}A{f(rl)} {f(rl)} 0 0 1 {f(x+rl)} {f(y)}Z")
def pillar(x, y, w, h, r):
    return (f"M{f(x+r)} {f(y)}H{f(x+w-r)}A{f(r)} {f(r)} 0 0 1 {f(x+w)} {f(y+r)}V{f(y+h-r)}A{f(r)} {f(r)} 0 0 1 {f(x+w-r)} {f(y+h)}"
            f"H{f(x+r)}A{f(r)} {f(r)} 0 0 1 {f(x)} {f(y+h-r)}V{f(y+r)}A{f(r)} {f(r)} 0 0 1 {f(x+r)} {f(y)}Z")
X0 = 9
MARK = {
    "pillar": pillar(X0, 6, 9, 36, 2.5),
    "top": module(X0 + 11, 6, 15, 16.5, 2.5),
    "base": module(X0 + 11, 25.5, 19, 16.5, 2.5),
}

def mark_group(c_main, c_accent, tx=0, ty=0, s=1):
    return (f'<g transform="translate({f(tx)} {f(ty)}) scale({f(s)})">'
            f'<path d="{MARK["pillar"]}" fill="{c_main}"/><path d="{MARK["base"]}" fill="{c_main}"/>'
            f'<path d="{MARK["top"]}" fill="{c_accent}"/></g>')

# ---------- Logotype "BFS": geometric strokes, cap height 24, stroke 4.6 ----------
W = 4.6; h = W / 2
def B(x):
    return [f'<rect x="{f(x)}" y="0" width="{f(W)}" height="24" stroke="none"/>',
            f'<path d="M{f(x+h)} {f(h)}H{f(x+9)}A4.85 4.85 0 0 1 {f(x+9)} 12H{f(x+h)}M{f(x+h)} 12H{f(x+10.4)}A4.85 4.85 0 0 1 {f(x+10.4)} {f(24-h)}H{f(x+h)}" fill="none" stroke-width="{f(W)}"/>'], 10.4 + 4.85 + h
def F(x):
    return [f'<rect x="{f(x)}" y="0" width="{f(W)}" height="24" stroke="none"/>',
            f'<path d="M{f(x+h)} {f(h)}H{f(x+14.5)}M{f(x+h)} 12H{f(x+12)}" fill="none" stroke-width="{f(W)}"/>'], 14.5
def S(x):
    return [f'<path d="M{f(x+15.2)} {f(h)}H{f(x+7.15)}A4.85 4.85 0 0 0 {f(x+7.15)} 12H{f(x+9.35)}A4.85 4.85 0 0 1 {f(x+9.35)} {f(24-h)}H{f(x)}" fill="none" stroke-width="{f(W)}"/>'], 9.35 + 4.85 + h
def logotype(color):
    parts, x = [], 0
    for g, gap in ((B, 3.6), (F, 3.0), (S, 0)):
        p, w = g(x); parts += p; x += w + gap
    return f'<g fill="{color}" stroke="{color}" stroke-linejoin="round">{"".join(parts)}</g>', x

# ---------- Descriptor "ORGANISATION": monoline, cap height 6, stroke 1.05 ----------
D = 6; sw = 1.05; q = sw / 2
def dl(ch, x):
    t, b, m = q, D - q, D / 2
    if ch == "O": return f'<ellipse cx="{f(x+3.1)}" cy="{f(m)}" rx="{f(3.1-q)}" ry="{f(m-q)}"/>', 6.2
    if ch == "R": return f'<path d="M{f(x+q)} {f(D)}V{f(t)}H{f(x+3.3)}A1.48 1.48 0 0 1 {f(x+3.3)} {f(m+0.2)}H{f(x+q)}M{f(x+2.9)} {f(m+0.2)}L{f(x+4.9)} {f(D)}"/>', 5.0
    if ch == "G": return f'<path d="M{f(x+5.6)} {f(1.25)}A{f(2.9)} {f(m-q)} 0 1 0 {f(x+5.9)} {f(m+0.4)}V{f(m+0.2)}H{f(x+3.6)}"/>', 6.2
    if ch == "A": return f'<path d="M{f(x)} {f(D)}L{f(x+2.7)} {f(t)}L{f(x+5.4)} {f(D)}M{f(x+1.15)} {f(4.1)}H{f(x+4.25)}"/>', 5.4
    if ch == "N": return f'<path d="M{f(x+q)} {f(D)}V{f(t)}L{f(x+4.8-q)} {f(b)}V0"/>', 4.8
    if ch == "I": return f'<path d="M{f(x+q)} 0V{f(D)}"/>', sw
    if ch == "S": return f'<path d="M{f(x+4.5)} {f(t)}H{f(x+1.9)}A1.24 1.24 0 0 0 {f(x+1.9)} {f(m)}H{f(x+2.6)}A1.24 1.24 0 0 1 {f(x+2.6)} {f(b)}H{f(x)}"/>', 4.5
    if ch == "T": return f'<path d="M{f(x)} {f(t)}H{f(x+5)}M{f(x+2.5)} {f(t)}V{f(D)}"/>', 5.0
    raise ValueError(ch)
def descriptor(color, track=2.35):
    parts, x = [], 0
    for ch in "ORGANISATION":
        p, w = dl(ch, x); parts.append(p); x += w + track
    return f'<g fill="none" stroke="{color}" stroke-width="{f(sw)}" stroke-linecap="butt" stroke-linejoin="round">{"".join(parts)}</g>', x - track

PALETTE = {
    "light": dict(main="#0d7363", accent="#4fc3a8", ink="#111816", sub="#5d6c67"),
    "dark": dict(main="#3fd2b2", accent="#a8eedd", ink="#f1f5f4", sub="#93a39e"),
}

def write(name, svg):
    open(os.path.join(OUT, name), "w").write(svg + "\n")

# Primary lockup: symbol + logotype + descriptor (horizontal)
for mode, c in PALETTE.items():
    lt, lw = logotype(c["ink"]); ds, dw = descriptor(c["sub"])
    mark_h = 48; tx = 48 + 12          # symbol box, then gap
    s_desc = (lw + 0) / dw             # descriptor spans the logotype width
    width = tx + max(lw, dw * s_desc)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {f(width+2)} 48" role="img" aria-label="BFS Organisation">'
           f'{mark_group(c["main"], c["accent"])}'
           f'<g transform="translate({f(tx)} 8)">{lt}</g>'
           f'<g transform="translate({f(tx)} 36.2) scale({f(s_desc)})">{ds}</g></svg>')
    write(f"bfs-logo-{mode}.svg", svg)
    write(f"bfs-symbol-{mode}.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" role="img" aria-label="BFS Organisation">{mark_group(c["main"], c["accent"])}</svg>')

# App icon / favicon: deep-teal tile, white pillar + base, mint top module. Works on light and dark tabs.
def tile(size=48, pad_scale=0.74):
    s = pad_scale; off = size * (1 - s) / 2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" role="img" aria-label="BFS Organisation">'
            f'<rect width="{size}" height="{size}" rx="{f(size*0.23)}" fill="#0d7363"/>'
            f'{mark_group("#ffffff", "#8fe6d1", off, off, s)}</svg>')
write("bfs-icon.svg", tile())
write("bfs-icon-square.svg", tile().replace('rx="11.04"', 'rx="0"'))

# Export pieces for the React component
import json
lt, lw = logotype("currentColor")
json.dump({"mark": MARK, "logotype": lt, "logotypeWidth": lw}, open(os.path.join(OUT, "parts.json"), "w"), indent=1)
print("ok", round(lw, 2))
