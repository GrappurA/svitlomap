"""Ukrainian labels drawn over the Russian ones on two iPhone screenshots.

Names follow Apple's Ukrainian iPhone guide («На Початковий екран», «Додати»):
https://support.apple.com/uk-ua/guide/iphone/iph42ab2f3a7/ios
Uses Windows' Segoe UI, the closest font at hand to the iPhone's own.
"""
from PIL import Image, ImageDraw, ImageFont

FONTS = "C:/Windows/Fonts/"
REGULAR, SEMIBOLD = FONTS + "segoeui.ttf", FONTS + "seguisb.ttf"
WHITE, BLUE = "#ffffff", "#3a82f7"

# screenshot: (box to clear, text, anchor point, anchor, font, colour)
LABELS = {
    "IMG_1070.PNG": [
        ((72, 1140, 660, 1204), "Знайти на сторінці", (80, 1171), "lm", REGULAR, WHITE),
        ((72, 1240, 660, 1304), "На Початковий екран", (80, 1270), "lm", REGULAR, WHITE),
        ((72, 1358, 660, 1422), "Розмітка", (80, 1389), "lm", REGULAR, WHITE),
    ],
    "IMG_1071.PNG": [
        ((30, 140, 220, 206), "Скасувати", (40, 172), "lm", REGULAR, BLUE),
        ((236, 140, 596, 206), "На Початковий екран", (414, 172), "mm", SEMIBOLD, WHITE),
        ((612, 140, 800, 206), "Додати", (788, 172), "rm", SEMIBOLD, BLUE),
    ],
}


def translate(shot: str, picture: Image.Image) -> None:
    draw = ImageDraw.Draw(picture)
    for (left, top, right, bottom), text, at, anchor, font, colour in LABELS.get(shot, []):
        for y in range(top, bottom):  # line by line, as the background is slightly uneven
            draw.line((left, y, right, y), fill=picture.getpixel((right + 2, y)))
        draw.text(at, text, font=ImageFont.truetype(font, 34), fill=colour, anchor=anchor)
