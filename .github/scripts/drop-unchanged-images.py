"""Undo the regeneration of README images that only differ by rendering noise.

Two runs of `npm run images` never give byte-identical files (font anti-aliasing,
WebP/GIF encoding, animation timing). For each image under docs/images that git sees
as modified, compare it with the committed version frame by frame. A pixel has really
changed when its colour is found nowhere around the same spot in the other version:
text whose edges are smoothed differently passes, an edited digit or a button moved by
two pixels does not. Images without real changes are restored, so only visible changes
are left for the "update README images" PR.
"""
import io
import subprocess
import sys

from PIL import Image, ImageChops, ImageFilter, ImageSequence

THRESHOLD = 24    # per-channel difference that counts as a visible change
# Really changed pixels up to which the image is "the same"
MAX_PIXELS = 20         # screenshots (PNG)
MAX_PIXELS_WEBP = 400   # WebP compression adds its own specks
MAX_SHARE = 0.003       # animations: share of each frame, their timing varies too


def frames(data):
    img = Image.open(io.BytesIO(data))
    return [f.convert("RGB") for f in ImageSequence.Iterator(img)]


def outside(x, y):
    """How far each pixel of x is from the range of colours of its 3x3 neighbourhood in y."""
    above = ImageChops.subtract(x, y.filter(ImageFilter.MaxFilter(3)))
    below = ImageChops.subtract(y.filter(ImageFilter.MinFilter(3)), x)
    return ImageChops.lighter(above, below)


def changed_pixels(x, y):
    r, g, b = ImageChops.lighter(outside(x, y), outside(y, x)).split()
    largest = ImageChops.lighter(ImageChops.lighter(r, g), b)
    return sum(largest.histogram()[THRESHOLD + 1:])


def visibly_changed(path):
    old = subprocess.run(["git", "show", f"HEAD:{path}"], capture_output=True, check=True).stdout
    with open(path, "rb") as f:
        new = f.read()
    a, b = frames(old), frames(new)
    if len(a) != len(b) or any(x.size != y.size for x, y in zip(a, b)):
        return True
    if len(a) > 1:
        limit = MAX_SHARE * a[0].size[0] * a[0].size[1]
    else:
        limit = MAX_PIXELS if path.endswith(".png") else MAX_PIXELS_WEBP
    return any(changed_pixels(x, y) > limit for x, y in zip(a, b))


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
