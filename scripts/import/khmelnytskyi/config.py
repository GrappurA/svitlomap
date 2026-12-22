"""Хмельницький: the city id, the box, the settlements in it. Data only."""
CITY = "khmelnytskyi"
MAIN = "Хмельницький"
FIRST_ID = 500_000_001  # street ids up to 599999999
BOX = (26.885, 49.355, 27.105, 49.475)  # west, south, east, north

# settlement as the list writes it -> OSM relation of its boundary (every one the box touches)
SETTLEMENTS = {
    "Хмельницький": 1792913,
    "Лісові Гринівці": 18443660,
    "Олешин": 11133923,
    "Шаровечка": 18678954,
    "Давидківці": 18680659,
    "Копистин": 18483626,
    "Ружичанка": 18681059,
    "Мацьківці": 18680798,
    "Шумівці": 18680660,
}
