"""Cuts the location guide's pictures out of the phone screenshots and marks where to tap.

Run from the project root (needs Pillow):  python scripts/location-guide/pictures.py
Screenshots live in docs/location-screenshots/ (gitignored). Android ones come from the Pixel_10a
emulator with Settings in Ukrainian; iPhone ones from the user's phone. A picture whose screenshot
is missing is skipped, and the guide then shows that step as text only.
"""
from pathlib import Path

from PIL import Image, ImageDraw

SOURCE = Path("docs/location-screenshots")
TARGET = Path("apps/web/src/features/location-help/pictures")
WIDTH = 640  # twice the widest size on screen
RING = "#e5484d"

# name: (screenshot, cut box, ring box), both as left, top, right, bottom in screenshot pixels
PICTURES = {
    "android-apps": ("android-1-settings.png", (0, 1010, 1080, 1310), (42, 1053, 1036, 1285)),
    "android-chrome": ("android-2-apps.png", (0, 340, 1080, 830), (42, 430, 1036, 620)),
    "android-permissions": ("android-3-chrome.png", (0, 1180, 1080, 1720), (42, 1349, 1036, 1537)),
    "android-location": ("android-4-permissions.png", (0, 840, 1080, 1140), (42, 920, 1036, 1107)),
    "android-while-using": ("android-5-location.png", (0, 840, 1080, 1800), (42, 920, 1036, 1107)),
}


def make(name: str, shot: str, cut: tuple, ring: tuple) -> None:
    picture = Image.open(SOURCE / shot).convert("RGB")
    ImageDraw.Draw(picture).rounded_rectangle(ring, radius=30, outline=RING, width=8)
    picture = picture.crop(cut)
    height = round(WIDTH * picture.height / picture.width)
    picture = picture.resize((WIDTH, height), Image.Resampling.LANCZOS)
    path = TARGET / f"{name}.webp"
    picture.save(path, quality=80, method=6)
    print(f"{path.name}: {WIDTH}x{height}, {path.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    TARGET.mkdir(parents=True, exist_ok=True)
    for name, (shot, cut, ring) in PICTURES.items():
        if (SOURCE / shot).exists():
            make(name, shot, cut, ring)
        else:
            print(f"{name}: no {shot}, skipped")
