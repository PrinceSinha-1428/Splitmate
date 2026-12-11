"""Generate the app icon, Android adaptive foreground, splash logo and favicon.

Usage: python3 scripts/make-icons.py <background hex> <glow hex> [output dir]
The mark is a white disc split by a diagonal gap, with the halves nudged
apart: one bill, two shares.
"""
import math
import sys
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[3] if len(sys.argv) > 3 else "assets/images"
SS = 4  # supersampling factor for smooth edges


def rgb(hex_color):
    h = hex_color.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def mark_mask(size, scale):
    """The split-disc mark as an L mask; `scale` = disc diameter / canvas."""
    big = size * SS
    mask = Image.new("L", (big, big), 0)
    cx = cy = big / 2
    r = big * scale / 2
    angle = math.radians(-35)
    dx, dy = math.cos(angle), math.sin(angle)
    nx, ny = -dy, dx
    shift = r * 0.11
    far = big * 2

    for side in (1, -1):
        half = Image.new("L", (big, big), 0)
        d = ImageDraw.Draw(half)
        ox, oy = cx + nx * shift * side, cy + ny * shift * side
        d.ellipse([ox - r, oy - r, ox + r, oy + r], fill=255)
        # Erase the far side of the diagonal through this half's centre.
        p1 = (ox - dx * far, oy - dy * far)
        p2 = (ox + dx * far, oy + dy * far)
        p3 = (p2[0] - nx * far * side, p2[1] - ny * far * side)
        p4 = (p1[0] - nx * far * side, p1[1] - ny * far * side)
        d.polygon([p1, p2, p3, p4], fill=0)
        mask = Image.composite(Image.new("L", (big, big), 255), mask, half)

    return mask.resize((size, size), Image.LANCZOS)


def background(size, bg, glow_color):
    """Solid colour with a soft lighter glow in the top-left corner."""
    img = Image.new("RGB", (size, size), bg)
    glow = Image.new("L", (size, size), 0)
    ImageDraw.Draw(glow).ellipse(
        [-size * 0.35, -size * 0.45, size * 0.75, size * 0.65], fill=150
    )
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.12))
    return Image.composite(Image.new("RGB", (size, size), glow_color), img, glow)


def main():
    bg, glow_color = rgb(sys.argv[1]), rgb(sys.argv[2])
    white = Image.new("RGB", (1024, 1024), (255, 255, 255))

    # Full-bleed app icon (iOS, legacy Android).
    icon = background(1024, bg, glow_color)
    icon.paste(white, (0, 0), mark_mask(1024, 0.5))
    icon.save(f"{OUT}/app-icon.png")

    # Adaptive foreground: mark only, inside the centre safe zone.
    fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    fg.paste(white, (0, 0), mark_mask(1024, 0.36))
    fg.save(f"{OUT}/adaptive-foreground.png")

    # Splash logo: the icon as a rounded tile on a transparent canvas.
    tile = Image.new("L", (1024, 1024), 0)
    ImageDraw.Draw(tile).rounded_rectangle([0, 0, 1023, 1023], 236, fill=255)
    splash = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    splash.paste(icon, (0, 0), tile)
    splash.save(f"{OUT}/splash-icon.png")

    splash.resize((48, 48), Image.LANCZOS).save(f"{OUT}/favicon.png")


main()
