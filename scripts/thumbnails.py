"""Small WebP copies of the exercise photos, for lists and the home screen.

Every exercise gets its start photo at 200 px (assets/mini/<id>.webp); the 30 essential
exercises, which have local originals, also get 480 px (assets/mini/<id>-480.webp).
The exercise sheet keeps the full-size photos.

Usage (requires Pillow and network access to raw.githubusercontent.com):
    python3 -I scripts/thumbnails.py dist
"""
import io
import json
import pathlib
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

root = pathlib.Path(sys.argv[1])
out = root / "assets/mini"
out.mkdir(parents=True, exist_ok=True)
SOURCE = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/"


def save(image, width, path):
    height = round(image.height * width / image.width)
    image.resize((width, height), Image.LANCZOS).save(path, "WEBP", quality=62, method=6)


def make(exercise):
    small = out / f"{exercise['id']}.webp"
    large = out / f"{exercise['id']}-480.webp" if exercise.get("essential") else None
    if small.exists() and (not large or large.exists()):
        return
    source = exercise["images"][0]
    if source.startswith("./"):
        data = (root / source).read_bytes()
    elif source.startswith(SOURCE):
        with urllib.request.urlopen(source, timeout=20) as response:
            data = response.read(5_000_000)
    else:
        raise ValueError(f"Unexpected image source: {source}")
    image = Image.open(io.BytesIO(data)).convert("RGB")
    save(image, 200, small)
    if large:
        save(image, 480, large)


with ThreadPoolExecutor(8) as pool:
    list(pool.map(make, json.loads((root / "data/exercises.json").read_text())))
files = list(out.glob("*.webp"))
print(f"{len(files)} files, {sum(f.stat().st_size for f in files) / 1e6:.1f} MB")
