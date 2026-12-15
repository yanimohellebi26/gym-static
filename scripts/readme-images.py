"""Compose README and portfolio images from the Playwright screenshots.

Usage (requires Pillow):
  npx playwright test --project=chrome-390
  python3 -I scripts/readme-images.py artifacts/mobile/after docs/images/serie-ecrans.png <portfolio_png>
The screenshots come from the isolated test notebook (fictitious data).
"""
import sys
from PIL import Image, ImageDraw

src, readme_out, card_out = sys.argv[1:4]
names = ["home", "session", "progress", "pose-real-model"]
shots = [Image.open(f"{src}/chrome-390-{n}.png").convert("RGB") for n in names]

# README strip: four phone screens on a light background.
gap, pad, radius = 28, 32, 26
w, h = shots[0].size
bg = (238, 241, 246)
strip = Image.new("RGB", (pad * 2 + w * 4 + gap * 3, pad * 2 + h), bg)
for i, shot in enumerate(shots):
    mask = Image.new("L", shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius, fill=255)
    x = pad + i * (w + gap)
    ImageDraw.Draw(strip).rounded_rectangle((x - 1, pad - 1, x + w, pad + h), radius + 1, outline=(214, 219, 228))
    strip.paste(shot, (x, pad), mask)
strip.save(readme_out, optimize=True)

# Portfolio card 800x440: the top of three screens, scaled to fit the height.
card = Image.new("RGB", (800, 440), bg)
scale = 0.62
cw, ch = int(w * scale), int(h * scale)
visible = 440 - 24
left = (800 - (cw * 3 + 20 * 2)) // 2
xs = [left + i * (cw + 20) for i in range(3)]
for x, shot in zip(xs, [shots[1], shots[2], shots[3]]):
    small = shot.resize((cw, ch), Image.LANCZOS).crop((0, 0, cw, visible))
    mask = Image.new("L", small.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cw - 1, visible + 40), 18, fill=255)
    card.paste(small, (x, 24), mask)
card.save(card_out, optimize=True)
print(readme_out, strip.size, card_out, card.size)
