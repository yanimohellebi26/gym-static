"""Draw the app icons (a weight plate), same geometry as dist/assets/favicon.svg.

Usage (requires Pillow): python3 -I scripts/icons.py dist/assets
"""
import sys
from PIL import Image, ImageDraw

out = sys.argv[1]
S = 2048
u = S / 64
img = Image.new("RGB", (S, S), "#432b35")
d = ImageDraw.Draw(img)


def disc(r, fill):
    d.ellipse((S / 2 - r * u, S / 2 - r * u, S / 2 + r * u, S / 2 + r * u), fill=fill)


# Slightly smaller than the favicon: Android masks crop to the central 80 %.
k = 0.88
disc(27 * k, "#d63a31")
disc(21.25 * k, "#faf4ef")
disc(18.75 * k, "#d63a31")
disc(10.5 * k, "#1b1115")
disc(4.5 * k, "#faf4ef")
for name, size in (("icon-512", 512), ("icon-192", 192), ("apple-touch-icon", 180)):
    img.resize((size, size), Image.LANCZOS).save(f"{out}/{name}.png", optimize=True)
