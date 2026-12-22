#!/usr/bin/env python3
"""Lays pictures out in a grid, each with its folder and file name underneath.

    tools/watch3d-sheet.py OUT.jpg COLUMNS CELL_WIDTH PICTURE...

Every picture is used whole. tools/watch3d-shots.sh cuts its pictures to the watch itself, from where the canvas really
is; never cut them at fixed numbers, which go wrong when the page's layout changes.
"""
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
pics = []
for p in sys.argv[4:]:
    im = Image.open(p).convert('RGB')
    pics.append(('/'.join(p.rsplit('.', 1)[0].split('/')[-2:]), im))
h = max(round(im.height * w / im.width) for _, im in pics)
rows = -(-len(pics) // cols)
sheet = Image.new('RGB', (cols * w, rows * (h + 24)), '#101114')
draw = ImageDraw.Draw(sheet)
for i, (name, im) in enumerate(pics):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    x, y = (i % cols) * w, (i // cols) * (h + 24)
    sheet.paste(im, (x, y + (h - im.height) // 2))
    draw.text((x + 8, y + h + 6), name, fill='#e8e8e8')
sheet.save(out, quality=90)
