"""Finishes the fest picture: glow, haze and a dark left side for the words.
Usage: python scripts/fest-poster.py raw.png src/assets/images/iedc-fest.webp"""
import sys
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

raw, out = sys.argv[1:3]
im = Image.open(raw).convert("RGB")
w, h = im.size
bright = im.point(lambda v: max(0, v - 120) * 1.75)
for radius, power in ((6, 0.42), (22, 0.5), (70, 0.55)):
    glow = ImageEnhance.Brightness(bright.filter(ImageFilter.GaussianBlur(radius))).enhance(power)
    im = ImageChops.screen(im, glow)
# The front rows are out of focus.
soft = im.filter(ImageFilter.GaussianBlur(3.2))
near = Image.linear_gradient("L").resize((w, h)).point(lambda v: max(0, min(255, (v - 190) * 6)))
im = Image.composite(soft, im, near)
shade = Image.linear_gradient("L").rotate(90, expand=True).resize((w, h)).point(lambda v: int(max(0, min(1, (v / 255 - 0.12) / 0.5)) ** 0.9 * 255))
im = Image.composite(im, Image.new("RGB", (w, h), "#04171d"), shade)
im.save(out, quality=86, method=6)
print(out, im.size)
