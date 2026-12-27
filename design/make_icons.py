#!/usr/bin/env python3
"""Generate the DayMark app icons.

Optional design-time dependency: Pillow + numpy. The generated PNG/SVG files are
checked into assets/icons, so people cloning the project do not need to run this.

    python design/make_icons.py
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "icons"
OUT.mkdir(parents=True, exist_ok=True)
S = 1024


def rounded_mask(radius: int) -> Image.Image:
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=255)
    return mask


def gradient(c1, c2, highlight=None):
    y, x = np.mgrid[0:S, 0:S].astype(np.float32)
    t = np.clip((x / S) * 0.58 + (y / S) * 0.42, 0, 1)
    arr = np.zeros((S, S, 4), dtype=np.float32)
    for c in range(3):
        arr[:, :, c] = c1[c] + (c2[c] - c1[c]) * t
    if highlight:
        cx, cy, radius, strength = highlight
        dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2)
        glow = np.clip(1 - dist / radius, 0, 1) ** 2 * strength
        arr[:, :, :3] = arr[:, :, :3] * (1 - glow[:, :, None]) + 255 * glow[:, :, None]
    arr[:, :, 3] = 255
    return Image.fromarray(arr.clip(0, 255).astype("uint8"), "RGBA")


def sparkle(draw, cx, cy, r, fill, inner=0.21):
    points = []
    for i in range(8):
        angle = -math.pi / 2 + i * math.pi / 4
        rad = r if i % 2 == 0 else r * inner
        points.append((cx + rad * math.cos(angle), cy + rad * math.sin(angle)))
    draw.polygon(points, fill=fill)


def rounded_line(draw, points, width, fill):
    draw.line(points, fill=fill, width=width, joint="curve")
    r = width // 2
    for x, y in (points[0], points[-1], points[1]):
        draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def artwork():
    # Pine night background, with a warm sun-glow borrowed from the app hero.
    bg = gradient((13, 50, 43), (30, 102, 81), highlight=(842, 128, 630, 0.27))
    d = ImageDraw.Draw(bg, "RGBA")
    # Fine orbit lines and dots: a quiet "day orbit" motif.
    d.ellipse((-120, -192, 706, 634), outline=(255, 244, 216, 17), width=3)
    d.ellipse((350, -285, 1310, 675), outline=(255, 244, 216, 13), width=3)
    d.ellipse((70, 762, 335, 1027), outline=(255, 244, 216, 12), width=3)

    # Soft shadow under the sun disc.
    shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((179, 187, 753, 761), fill=(5, 31, 26, 120))
    bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(28)))
    d = ImageDraw.Draw(bg, "RGBA")
    # Golden halo ring.
    d.ellipse((149, 154, 761, 766), outline=(255, 214, 142, 60), width=5)
    # Warm ivory sun disc.
    disc_gradient = gradient((255, 250, 233), (248, 208, 134))
    disc_mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(disc_mask).ellipse((168, 169, 732, 733), fill=255)
    bg.paste(disc_gradient, (0, 0), disc_mask)
    d = ImageDraw.Draw(bg, "RGBA")

    # Hand-drawn-weight check mark.
    rounded_line(d, [(321, 464), (439, 582), (665, 344)], 82, (21, 74, 61, 255))
    # Tiny glint on the check's tip for an enamel-pin feeling.
    d.ellipse((667, 335, 690, 358), fill=(255, 231, 166, 220))

    # Coral "missed" badge at the lower right, with a shallow notch around it.
    cx, cy = 718, 704
    d.ellipse((cx - 175, cy - 175, cx + 175, cy + 175), fill=(15, 55, 46, 255))
    d.ellipse((cx - 167, cy - 167, cx + 167, cy + 167), outline=(255, 228, 172, 140), width=5)
    # Overlay a gradient only inside the badge circle.
    circle_mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(circle_mask).ellipse((cx - 148, cy - 148, cx + 148, cy + 148), fill=255)
    coral = gradient((245, 143, 111), (202, 82, 62))
    bg.paste(coral, (0, 0), circle_mask)
    d = ImageDraw.Draw(bg, "RGBA")
    d.arc((cx - 146, cy - 146, cx + 146, cy + 146), 195, 304, fill=(255, 231, 197, 100), width=6)

    # Ivory cross.
    rounded_line(d, [(cx - 52, cy - 52), (cx + 52, cy + 52)], 44, (255, 248, 230, 255))
    rounded_line(d, [(cx + 52, cy - 52), (cx - 52, cy + 52)], 44, (255, 248, 230, 255))

    # A pinch of stardust.
    sparkle(d, 809, 231, 54, (255, 214, 143, 255))
    sparkle(d, 879, 183, 21, (255, 247, 222, 235))
    d.ellipse((204, 800, 226, 822), fill=(130, 218, 178, 235))
    d.ellipse((251, 846, 266, 861), fill=(255, 214, 143, 235))

    # Thin inner highlight around the rounded tile edge.
    d.rounded_rectangle((6, 6, S - 6, S - 6), radius=204, outline=(255, 255, 255, 37), width=5)
    return bg


def save_pngs(source: Image.Image, *, rounded: bool):
    if rounded:
        source.putalpha(rounded_mask(208))
    for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (64, "icon-64.png"), (32, "favicon-32.png")]:
        source.resize((size, size), Image.Resampling.LANCZOS).save(OUT / name, optimize=True)
    if not rounded:
        source.resize((180, 180), Image.Resampling.LANCZOS).save(OUT / "apple-touch-icon.png", optimize=True)


def main():
    art = artwork()
    # "any" icons with a transparent rounded tile.
    save_pngs(art.copy(), rounded=True)

    # Maskable icon: full-bleed opaque square; important content is kept inside
    # the central 80% safe circle.
    maskable = artwork()
    # Paint the tiny rounded corner gaps with the base pine colour, so the PNG
    # is a true full-bleed square for adaptive launchers.
    flat = Image.new("RGBA", (S, S), (17, 67, 56, 255))
    flat.alpha_composite(maskable)
    flat.resize((512, 512), Image.Resampling.LANCZOS).save(OUT / "maskable-512.png", optimize=True)
    flat.resize((180, 180), Image.Resampling.LANCZOS).save(OUT / "apple-touch-icon.png", optimize=True)

    # A standalone scalable vector companion for favicon / docs.
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0d322b"/><stop offset="1" stop-color="#1e6651"/></linearGradient>
    <radialGradient id="glow" cx=".82" cy=".12" r=".62"><stop stop-color="#fbd897" stop-opacity=".44"/><stop offset="1" stop-color="#fbd897" stop-opacity="0"/></radialGradient>
    <linearGradient id="disc" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9e9"/><stop offset="1" stop-color="#f8d086"/></linearGradient>
    <linearGradient id="coral" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f58f6f"/><stop offset="1" stop-color="#ca523e"/></linearGradient>
  </defs>
  <rect width="1024" height="1024" rx="208" fill="url(#bg)"/>
  <rect width="1024" height="1024" rx="208" fill="url(#glow)"/>
  <circle cx="229" cy="221" r="384" fill="none" stroke="#fff4d8" stroke-opacity=".08" stroke-width="3"/>
  <circle cx="830" cy="195" r="480" fill="none" stroke="#fff4d8" stroke-opacity=".06" stroke-width="3"/>
  <circle cx="455" cy="451" r="306" fill="none" stroke="#ffd68e" stroke-opacity=".24" stroke-width="5"/>
  <circle cx="450" cy="451" r="282" fill="url(#disc)"/>
  <path d="M321 464 439 582 665 344" fill="none" stroke="#154a3d" stroke-width="82" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="718" cy="704" r="175" fill="#0f372e"/>
  <circle cx="718" cy="704" r="167" fill="none" stroke="#ffe4ac" stroke-opacity=".55" stroke-width="5"/>
  <circle cx="718" cy="704" r="148" fill="url(#coral)"/>
  <path d="M674 660 762 748M762 660 674 748" fill="none" stroke="#fff8e6" stroke-width="44" stroke-linecap="round"/>
  <path d="M809 177c3 33 20 50 54 54-34 4-51 21-54 54-3-33-20-50-54-54 34-4 51-21 54-54Z" fill="#ffd68f"/>
  <circle cx="215" cy="811" r="11" fill="#82daB2"/>
  <circle cx="258" cy="853" r="7" fill="#ffd68f"/>
</svg>
"""
    (OUT / "icon.svg").write_text(svg, encoding="utf-8")
    print(f"Wrote icons to {OUT}")


if __name__ == "__main__":
    main()
