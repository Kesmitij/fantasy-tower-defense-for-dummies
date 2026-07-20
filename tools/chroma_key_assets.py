#!/usr/bin/env python3
"""Convert chroma-green JPEG-as-PNG game sprites into true transparent PNGs.

Samples corner pixels for the key color (usually #00FF00-ish), then removes
pixels near that color with soft edges. Overwrites files as real PNG (89 50 4E 47).
"""
from __future__ import annotations

import sys
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DIRS = [ROOT / "assets" / "towers", ROOT / "assets" / "enemies"]


def sample_key_color(img: Image.Image) -> tuple[int, int, int]:
    """Estimate background key from corner patches."""
    w, h = img.size
    samples = []
    patches = [
        (0, 0, min(12, w), min(12, h)),
        (max(0, w - 12), 0, w, min(12, h)),
        (0, max(0, h - 12), min(12, w), h),
        (max(0, w - 12), max(0, h - 12), w, h),
    ]
    px = img.load()
    for x0, y0, x1, y1 in patches:
        for y in range(y0, y1):
            for x in range(x0, x1):
                r, g, b, a = px[x, y]
                # quantize to reduce noise
                samples.append((r // 8 * 8, g // 8 * 8, b // 8 * 8))
    if not samples:
        return (0, 255, 0)
    # most common corner color
    key, _ = Counter(samples).most_common(1)[0]
    return key


def color_dist(a: tuple[int, int, int], b: tuple[int, int, int]) -> float:
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5


def is_greenish_key(key: tuple[int, int, int]) -> bool:
    r, g, b = key
    return g >= 120 and g >= r + 20 and g >= b + 20


def convert_file(path: Path) -> dict:
    img = Image.open(path).convert("RGBA")
    key = sample_key_color(img)
    # Fall back to classic chroma green if corners are not green (subject fills frame)
    if not is_greenish_key(key):
        key = (0, 255, 0)

    # Thresholds: hard remove near key, soft feather mid-band
    hard = 55.0
    soft = 95.0

    # If key is very pure green, also use pure-green rule
    pure_green_mode = key[1] >= 180 and key[0] <= 120 and key[2] <= 120

    px = img.load()
    w, h = img.size
    transparent = 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            d = color_dist((r, g, b), key)
            alpha = 255
            if pure_green_mode and g >= 190 and r <= 120 and b <= 120 and g >= r + 50 and g >= b + 50:
                # pure chroma green pixels
                excess = min(g - r, g - b)
                if excess >= 90:
                    alpha = 0
                elif excess >= 55:
                    alpha = int(255 * (1 - (excess - 55) / 35))
            if d <= hard:
                alpha = min(alpha, 0)
            elif d <= soft:
                t = (d - hard) / (soft - hard)
                alpha = min(alpha, int(255 * t))

            if alpha < 255:
                transparent += 1
                if alpha == 0:
                    px[x, y] = (0, 0, 0, 0)
                else:
                    # despill residual green
                    if g > r and g > b:
                        g2 = min(g, max(r, b) + 10)
                        px[x, y] = (r, g2, b, alpha)
                    else:
                        px[x, y] = (r, g, b, alpha)

    img.save(path, format="PNG", optimize=True)
    magic = path.read_bytes()[:8]
    png_magic = b"\x89PNG\r\n\x1a\n"
    return {
        "path": str(path.relative_to(ROOT)),
        "size": path.stat().st_size,
        "transparent_px": transparent,
        "total_px": w * h,
        "ratio": transparent / max(1, w * h),
        "png_magic": magic == png_magic,
        "key": key,
    }


def main() -> int:
    results = []
    for d in DIRS:
        if not d.is_dir():
            print("Missing", d, file=sys.stderr)
            continue
        for p in sorted(list(d.glob("*.png")) + list(d.glob("*.jpg"))):
            results.append(convert_file(p))

    fails = []
    for r in results:
        ok = r["png_magic"] and r["ratio"] >= 0.08
        status = "OK" if ok else "FAIL"
        if not ok:
            fails.append(r)
        print(
            f"{status} {r['path']} key={r['key']} transparent={r['ratio']:.1%} "
            f"size={r['size']} png={r['png_magic']}"
        )
    print(f"\nConverted {len(results)} sprites; fails={len(fails)}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
