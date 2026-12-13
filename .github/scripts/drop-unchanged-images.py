"""Undo the regeneration of README images that only differ by rendering noise.

Two runs of `npm run images` never give byte-identical files (font anti-aliasing,
WebP/GIF encoding, animation timing). For each image under docs/images that git sees
as modified, compare it with the committed version frame by frame: if fewer than
0.3% of the pixels differ noticeably (more than 24 levels on a channel), restore the
committed file. Only real visual changes are left for the "update README images" PR.
"""
import io
import subprocess
import sys

from PIL import Image, ImageChops, ImageSequence

THRESHOLD = 24       # per-channel difference that counts as a visible change
MAX_SHARE = 0.003    # share of changed pixels below which the image is "the same"


def frames(data):
    img = Image.open(io.BytesIO(data))
    return [f.convert("RGB") for f in ImageSequence.Iterator(img)]


def visibly_changed(path):
    old = subprocess.run(["git", "show", f"HEAD:{path}"], capture_output=True, check=True).stdout
    with open(path, "rb") as f:
        new = f.read()
    a, b = frames(old), frames(new)
    if len(a) != len(b) or any(x.size != y.size for x, y in zip(a, b)):
        return True
    for x, y in zip(a, b):
        diff = ImageChops.difference(x, y).convert("L").point(lambda v: 255 if v > THRESHOLD else 0)
        if diff.histogram()[255] > MAX_SHARE * x.size[0] * x.size[1]:
            return True
    return False


changed = subprocess.run(["git", "diff", "--name-only", "--", "docs/images"],
                         capture_output=True, text=True, check=True).stdout.split()
kept = 0
for path in changed:
    if not path.endswith((".png", ".webp", ".gif")):
        continue
    if visibly_changed(path):
        print(f"changed   {path}")
        kept += 1
    else:
        subprocess.run(["git", "checkout", "--", path], check=True)
        print(f"same look {path} (restored)")
print(f"{kept} image(s) really changed")
sys.exit(0)
