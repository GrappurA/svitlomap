"""Чернівці: the city id, the settlements in the box. Data only (the box: common/cities.py)."""
CITY = "chernivtsi"
MAIN = "Чернівці"
FIRST_ID = 700_000_001  # street ids up to 799999999

# settlement as the company writes it -> OSM relation of its boundary
SETTLEMENTS = {
    "Чернівці": 1742393,
    "Буда": 18619155,
    "Магала": 18623131,
    "Стрілецький Кут": 18695991,
    "Заволока": 18696047,
    "Михальча": 18696208,
    "Біла": 18695821,
    "Остриця": 18695668,
    "Задубрівка": 18695809,
}
# Two villages are called Остриця; the one in the box is in the city's own district.
ONLY_DISTRICT = {"Остриця": 1}
