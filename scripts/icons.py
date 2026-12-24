"""Draw the app icons (a weight plate), same geometry as dist/assets/favicon.svg.

Usage (requires Pillow): python3 -I scripts/icons.py dist/assets
"""
import math
import sys
from PIL import Image, ImageDraw

out = sys.argv[1]
S = 2048
u = S / 64
img = Image.new("RGB", (S, S), "#dcdfde")
d = ImageDraw.Draw(img)


def disc(r, fill):
    d.ellipse((S / 2 - r * u, S / 2 - r * u, S / 2 + r * u, S / 2 + r * u), fill=fill)


# Slightly smaller than the favicon: Android masks crop to the central 80 %.
k = 0.88
disc(27 * k, "#292d2e")
for i in range(20):
    a = math.tau * i / 20
    p = [(S / 2 + math.cos(a) * r * k * u, S / 2 + math.sin(a) * r * k * u) for r in (20.2, 22.8)]
    d.line(p, fill="#f4f5f2", width=int(1.6 * k * u))
disc(14 * k, "#9d3029")
disc(5 * k, "#dcdfde")
for name, size in (("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180)):
    img.resize((size, size), Image.LANCZOS).save(f"{out}/{name}.png", optimize=True)
