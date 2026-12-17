"""Small copies of sat.jpg and far.jpg (a quarter of the width): the web version shows these first and swaps in the full photos while you are in the menu.
usage: python scripts/track/13_previews.py <id> [<id> ...]"""
import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
for id in sys.argv[1:]:
    for n in ('sat', 'far'):
        im = Image.open(f'public/tracks/{id}/{n}.jpg'); im.convert('RGB').resize((max(1, im.width // 4), max(1, im.height // 4)), Image.LANCZOS).save(f'public/tracks/{id}/{n}_s.jpg', quality=88, optimize=True)
