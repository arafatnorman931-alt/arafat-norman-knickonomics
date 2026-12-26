#!/usr/bin/env python3
"""Finds where each player's head sits in his NBA portrait, so the holiday hats fit.
The portraits have a clear background: the first solid row is the top of the head. Saves numbers only, no photos.
Usage: measure-heads.py [contact-sheet.png]  (the sheet is for checking by eye and is never committed)"""
import io, json, statistics, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw

OUT = 'public/holiday/heads.json'
ids = [str(p[0]) for p in json.load(open('public/search/players.json'))['players']]

def read(i):
    for n in range(3):
        try:
            req = urllib.request.Request(f'https://cdn.nba.com/headshots/nba/latest/260x190/{i}.png', headers={'User-Agent': 'Mozilla/5.0'})
            return urllib.request.urlopen(req, timeout=20).read()
        except urllib.error.HTTPError:
            return None
        except Exception:
            time.sleep(1 + n)
    return None

def head(raw):
    im = Image.open(io.BytesIO(raw)).convert('RGBA')
    if im.size != (260, 190): im = im.resize((260, 190))
    px = im.getchannel('A').load()
    def span(y):
        xs = [x for x in range(260) if px[x, y] > 128]
        return (xs[0], xs[-1]) if len(xs) > 9 else None
    top = next((y for y in range(110) if span(y)), None)
    if top is None or span(0) and span(0)[1] - span(0)[0] > 200: return None
    rows = [s for s in (span(y) for y in range(top + 18, min(top + 34, 189))) if s]
    if not rows: return None
    a, b = statistics.median(s[0] for s in rows), statistics.median(s[1] for s in rows)
    return [top, round((a + b) / 2), round(b - a)] if 45 <= b - a <= 130 else None

def one(i):
    raw = read(i)
    try: return i, head(raw) if raw else None, raw
    except Exception: return i, None, None

found, raws = {}, {}
with ThreadPoolExecutor(12) as ex:
    for i, h, raw in ex.map(one, ids):
        if h: found[i] = h; raws[i] = raw
if len(found) < 400: sys.exit(f'Only {len(found)} heads measured, keeping the old file')
# Most retired players share one stand-in picture. The page's usual position (USUAL in hats.tsx) already fits it.
saved = {i: h for i, h in found.items() if h != [7, 128, 70]}
json.dump(saved, open(OUT, 'w'), separators=(',', ':'))
print(len(found), 'of', len(ids), 'measured. Median', [statistics.median(h[k] for h in found.values()) for k in range(3)])
if len(sys.argv) > 1:
    show = [i for i in '1641705 1628973 203507 1628369 2544 1630559 1628983 1630162 203999 201939 1626157 1630178 1629029 201942 1628384 1628404 1628969 203076 201935 201142'.split() if i in found]
    sheet = Image.new('RGB', (260 * 5, 240 * 4), '#1d4e74'); d = ImageDraw.Draw(sheet)
    for n, i in enumerate(show):
        x, y = n % 5 * 260, n // 5 * 240 + 45; im = Image.open(io.BytesIO(raws[i])).convert('RGBA').resize((260, 190)); sheet.paste(im, (x, y), im)
        t, m, w = found[i]; d.line([(x + m - w / 2, y + t), (x + m + w / 2, y + t)], fill='red', width=2); d.text((x + 4, y - 40), f'{i} {found[i]}', fill='white')
    sheet.save(sys.argv[1])
