"""Cuts the install guide's pictures out of the phone screenshots and marks where to tap.

Run from the project root (needs Pillow):  python scripts/install-guide/pictures.py
The cuts leave out the status bar, so no clock shows.
"""
from pathlib import Path

from PIL import Image, ImageDraw

from labels import translate

SOURCE = Path("docs/install-screenshots")
TARGET = Path("apps/web/src/features/install/pictures")
WIDTH = 640  # twice the widest size on screen
RING = "#e5484d"

# name: (screenshot, cut box, ring box), both as left, top, right, bottom in screenshot pixels
PICTURES = {
    "iphone-share": ("IMG_1069.PNG", (0, 1350, 828, 1740), (360, 1632, 460, 1728)),
    "iphone-menu": ("IMG_1070.PNG", (0, 1126, 828, 1440), (44, 1224, 784, 1316)),
    "iphone-add": ("IMG_1071.PNG", (0, 118, 828, 440), (650, 134, 806, 212)),
    "iphone-icon": ("IMG_1067.PNG", (0, 100, 828, 440), (46, 124, 210, 316)),
    "android-menu": ("android-0-toolbar.png", (0, 148, 1080, 268), (972, 160, 1062, 262)),
    "android-add": ("android-1-menu.png", (340, 1780, 1080, 2180), (400, 1930, 1052, 2046)),
    "android-install": ("android-2-install.png", (0, 1050, 1080, 1660), (752, 1474, 1024, 1584)),
    "android-confirm": ("android-3-add-icon.png", (0, 1690, 1080, 2350), (410, 2190, 1026, 2322)),
    "android-icon": ("android-4-home.png", (0, 150, 1080, 450), (54, 164, 262, 430)),
}


def make(name: str, shot: str, cut: tuple, ring: tuple) -> None:
    picture = Image.open(SOURCE / shot).convert("RGB")
    translate(shot, picture)
    ImageDraw.Draw(picture).rounded_rectangle(ring, radius=30, outline=RING, width=8)
    picture = picture.crop(cut)
    height = round(WIDTH * picture.height / picture.width)
    picture = picture.resize((WIDTH, height), Image.Resampling.LANCZOS)
    path = TARGET / f"{name}.webp"
    picture.save(path, quality=80, method=6)
    print(f"{path.name}: {WIDTH}x{height}, {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    TARGET.mkdir(parents=True, exist_ok=True)
    for name, picture in PICTURES.items():
        make(name, *picture)
