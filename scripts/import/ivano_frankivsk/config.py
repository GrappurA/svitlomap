"""Івано-Франківськ: the city id, the box, the settlements in it and hand fixes. Data only."""
from common.cities import CITIES

CITY = "ivano-frankivsk"
MAIN = "Івано-Франківськ"
DISTRICT = "Івано-Франківський"  # equal village names exist in other districts
FIRST_ID = 400_000_001
BOX = CITIES["ivano-frankivsk"].box  # west, south, east, north

# settlement as the lists write it -> OSM relation of its boundary
SETTLEMENTS = {
    "Івано-Франківськ": 2362670,
    "Вовчинець": 2362665,
    "Крихівці": 2362666,
    "Микитинці": 2362667,
    "Угорники": 2362668,
    "Хриплин": 2362669,
    "Угринів": 3715661,
    "Клузів": 18690347,
    "Чукалівка": 18690243,
    "Загвіздя": 2362671,
    "Черніїв": 3763387,
}
