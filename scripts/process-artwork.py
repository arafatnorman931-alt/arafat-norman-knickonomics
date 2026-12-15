#!/usr/bin/env python3
"""Download, optimise and text-check the Higgsfield artwork listed in data/artwork/manifest.json.

Runs in GitHub Actions (.github/workflows/artwork.yml); needs Pillow and the tesseract CLI.

For every player with assets.source URLs:
  1. download the generated PNG/GIF,
  2. banner: centre-crop to 3:1 and save public/artwork/<slug>/banner.webp (1800x600, q80);
     mobile: save public/artwork/<slug>/mobile.webp (800x1000, q80); animation: copy the GIF,
  3. OCR the original image and check that every string in the player's artText (headline,
     nickname, verified stats) is legible. Statistics are only allowed on the site if they read
     back exactly as verified, so a banner is published only when the check passes or the owner
     sets assets.reviewed = true after looking at it.
Results are written back into the manifest (assets.banner, assets.mobile, assets.textCheck).
"""
import difflib
import io
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "data/artwork/manifest.json"
OUT = ROOT / "public/artwork"


def norm(s: str) -> str:
    s = s.upper().replace("×", "X").replace("–", "-").replace("—", "-").replace("·", " ")
    return re.sub(r"[^A-Z0-9.%/\-]+", " ", s).strip()


def ocr(img: Image.Image) -> str:
    g = img.convert("L")
    g = g.resize((g.width * 2, g.height * 2))
    buf = io.BytesIO()
    g.save(buf, format="PNG")
    texts = []
    for psm in ("11", "6"):
        r = subprocess.run(["tesseract", "stdin", "stdout", "--psm", psm], input=buf.getvalue(), capture_output=True)
        texts.append(r.stdout.decode("utf-8", "ignore"))
    return norm(" ".join(texts))


def found(expected: str, text: str) -> bool:
    e = norm(expected)
    if not e:
        return True
    if e in text:
        return True
    # Allow OCR spacing noise but require numbers to match exactly.
    nums_e = re.findall(r"\d[\d.,/]*", e)
    if any(n not in text for n in nums_e):
        return False
    words = text.split()
    n = len(e.split())
    best = 0.0
    for i in range(len(words)):
        cand = " ".join(words[i:i + n])
        best = max(best, difflib.SequenceMatcher(None, e, cand).ratio())
    return best >= 0.8


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "ChamponomicsArtwork/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def crop_to(img: Image.Image, ratio: float) -> Image.Image:
    w, h = img.size
    if w / h > ratio:
        nw = int(h * ratio)
        x = (w - nw) // 2
        return img.crop((x, 0, x + nw, h))
    nh = int(w / ratio)
    y = (h - nh) // 2
    return img.crop((0, y, w, y + nh))


def main() -> int:
    m = json.loads(MANIFEST.read_text())
    report = []
    for p in m["players"]:
        a = p.setdefault("assets", {})
        src = a.get("source") or {}
        slug = p["slug"]
        d = OUT / slug
        missing_all = []
        for kind, size, ratio in (("banner", (1800, 772), 21 / 9), ("mobile", (800, 1000), 0.8)):
            if not src.get(kind):
                continue
            raw = Image.open(io.BytesIO(fetch(src[kind]))).convert("RGB")
            text = ocr(raw)
            missing = [t for t in p.get("artText", []) if not found(t, text)]
            missing_all += [f"{kind}: {t}" for t in missing]
            d.mkdir(parents=True, exist_ok=True)
            crop_to(raw, ratio).resize(size, Image.LANCZOS).save(d / f"{kind}.webp", "WEBP", quality=80, method=6)
            a[kind] = f"/artwork/{slug}/{kind}.webp"
        if src.get("mambaAnimation"):
            d.mkdir(parents=True, exist_ok=True)
            (d / "mamba.gif").write_bytes(fetch(src["mambaAnimation"]))
            a["mambaAnimation"] = f"/artwork/{slug}/mamba.gif"
        if src.get("banner") or src.get("mobile"):
            a["textCheck"] = {"passed": not missing_all, "missing": missing_all}
            report.append(f"{p['name']}: {'PASS' if not missing_all else 'REVIEW ' + '; '.join(missing_all)}")
    MANIFEST.write_text(json.dumps(m, indent=1, ensure_ascii=False) + "\n")
    print("\n".join(report))
    return 0


if __name__ == "__main__":
    sys.exit(main())
