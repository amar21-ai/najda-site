"""
Generate the full favicon set from najda-symbol-cradle.svg (the navy-bg variant).

Outputs at the project root so they're served at:
  /favicon.ico              ← multi-size 16/32/48; the URL Google crawls first
  /favicon-32.png           ← browser tab
  /favicon-48.png           ← Google search results
  /favicon-192.png          ← Android home screen
  /favicon-512.png          ← PWA / large displays
  /apple-touch-icon.png     ← iOS Add-to-Home-Screen (180x180)
  /site.webmanifest         ← PWA manifest

The SVG is rendered manually via svgelements + Pillow because cairosvg requires
a system Cairo DLL that isn't installable on this Windows box. Reuses the same
path-flattening approach as scripts/export-brand-pngs.py.

Run from the project root:
  python scripts/export-favicons.py
"""
import os
import json
from PIL import Image, ImageDraw
from svgelements import (SVG, Path, Move, Line, Close, CubicBezier,
                         QuadraticBezier, Arc, Rect)

ROOT      = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SVG_PATH  = os.path.join(ROOT, 'assets', 'images', 'brand', 'najda-symbol-cradle.svg')

NAVY  = (0x0a, 0x16, 0x28, 255)


def flatten_path(path, samples_per_curve=64):
    """Walk svgelements Path, sample curves, return list of subpath polygons."""
    polygons = []
    current  = []
    for seg in path:
        if isinstance(seg, Move):
            if current: polygons.append(current)
            current = [(seg.end.x, seg.end.y)]
        elif isinstance(seg, Line):
            current.append((seg.end.x, seg.end.y))
        elif isinstance(seg, (CubicBezier, QuadraticBezier, Arc)):
            for i in range(1, samples_per_curve + 1):
                t = i / samples_per_curve
                p = seg.point(t)
                current.append((p.x, p.y))
        elif isinstance(seg, Close):
            if current: polygons.append(current)
            current = []
    if current: polygons.append(current)
    return polygons


def hex_to_rgba(color_str):
    if color_str is None:
        return (255, 255, 255, 255)
    if hasattr(color_str, 'red'):
        return (color_str.red, color_str.green, color_str.blue, 255)
    s = str(color_str).lstrip('#')
    if len(s) == 3:
        s = ''.join(c*2 for c in s)
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), 255)


def render(size):
    """Render the cradle SVG at `size` x `size` pixels with the navy bg."""
    svg   = SVG.parse(SVG_PATH)
    vb_w  = float(svg.viewbox.width)
    scale = size / vb_w

    canvas = Image.new('RGBA', (size, size), NAVY)
    draw   = ImageDraw.Draw(canvas, 'RGBA')

    # Render at 4x supersample then downsample for crisper edges at small sizes.
    super_size = size * 4
    super_scale = super_size / vb_w
    high = Image.new('RGBA', (super_size, super_size), NAVY)
    hdraw = ImageDraw.Draw(high, 'RGBA')

    for elem in svg.elements():
        if isinstance(elem, Rect):
            continue   # background rect is already painted as canvas color
        if isinstance(elem, Path):
            fill = hex_to_rgba(elem.fill)
            for poly in flatten_path(elem):
                if len(poly) < 3:
                    continue
                pts = [(x * super_scale, y * super_scale) for (x, y) in poly]
                hdraw.polygon(pts, fill=fill)

    return high.resize((size, size), Image.LANCZOS)


def main():
    # 1. PNGs at standard sizes
    for sz in (32, 48, 192, 512):
        img = render(sz)
        out = os.path.join(ROOT, f'favicon-{sz}.png')
        img.save(out, optimize=True)
        print(f'wrote {out}  ({sz}x{sz})')

    # 2. apple-touch-icon at 180 — convert to RGB (no alpha) per Apple's guideline.
    apple = render(180).convert('RGB')
    apple_out = os.path.join(ROOT, 'apple-touch-icon.png')
    apple.save(apple_out, optimize=True)
    print(f'wrote {apple_out}  (180x180, no alpha)')

    # 3. favicon.ico — render once at 48 then let Pillow embed 16/32/48 variants.
    ico_src = render(48)
    ico_out = os.path.join(ROOT, 'favicon.ico')
    ico_src.save(ico_out, format='ICO', sizes=[(16, 16), (32, 32), (48, 48)])
    print(f'wrote {ico_out}  (multi: 16/32/48)')

    # 4. Web manifest — points Android + PWA installs at the right icons.
    manifest = {
        "name":             "NAJDA — Maritime Safety",
        "short_name":       "NAJDA",
        "description":      "Maritime safety wearables. GPS, vital signs, and shark deterrence on one wrist.",
        "icons": [
            {"src": "/favicon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable"},
            {"src": "/favicon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"},
        ],
        "theme_color":      "#0a1628",
        "background_color": "#0a1628",
        "display":          "standalone",
        "start_url":        "/",
        "scope":            "/",
    }
    mf_out = os.path.join(ROOT, 'site.webmanifest')
    with open(mf_out, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, indent=2)
    print(f'wrote {mf_out}')

    print('\nDone.')


if __name__ == '__main__':
    main()
