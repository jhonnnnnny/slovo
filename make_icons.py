#!/usr/bin/env python3
"""Vyrobi ikony pre PWA. Znacka su styri dlazdice ako v hre: zelena, zlta, dve sive."""
from PIL import Image, ImageDraw

BG     = (15, 18, 23)
GREEN  = (74, 157, 114)
AMBER  = (207, 162, 63)
GREY1  = (57, 65, 77)
GREY2  = (43, 50, 60)

def icon(size, pad_ratio, radius_ratio=0.0):
    ss = 4  # nadvzorkovanie, nech su hrany hladke
    S = size * ss
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if radius_ratio:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * radius_ratio), fill=BG)
    else:
        d.rectangle([0, 0, S - 1, S - 1], fill=BG)
    pad = S * pad_ratio
    gap = S * 0.045
    t = (S - 2 * pad - gap) / 2
    r = int(t * 0.2)
    for i, color in enumerate((GREEN, AMBER, GREY1, GREY2)):
        x = pad + (i % 2) * (t + gap)
        y = pad + (i // 2) * (t + gap)
        d.rounded_rectangle([x, y, x + t, y + t], radius=r, fill=color)
    return img.resize((size, size), Image.LANCZOS)

icon(192, 0.17, 0.22).save('icon-192.png')
icon(512, 0.17, 0.22).save('icon-512.png')
icon(512, 0.26).save('icon-maskable-512.png')   # bez rohov, obsah v bezpecnej zone
icon(180, 0.17).save('apple-touch-icon.png')    # iOS si rohy zaobli sam
print('ikony hotove')
