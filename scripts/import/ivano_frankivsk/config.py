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

# Listed villages OSM has no boundary for: only buildings in PLACED are theirs.
NO_BOUNDARY = ("Підлужжя",)

# OSM way -> settlement, for addressed buildings outside every OSM boundary. Each stands on a plot whose
# cadastral number starts with that village's code (docs/frankivsk-villages-plan.md).
PLACED = {
    545083916: "Підлужжя",
    545083931: "Підлужжя",
    1002102950: "Підлужжя",
    1200958259: "Підлужжя",
    1213246137: "Підлужжя",
    1346757474: "Підлужжя",
    1500761221: "Підлужжя",
    1563649527: "Підлужжя",
    347337545: "Загвіздя",
    1157778622: "Загвіздя",
    1327383459: "Загвіздя",
    292436553: "Угринів",
    547308239: "Угринів",
}
