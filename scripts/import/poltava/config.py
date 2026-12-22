"""Полтава: the city id, the box, the settlements in it. Data only."""
CITY = "poltava"
MAIN = "Полтава"
FIRST_ID = 600_000_001  # 400 million is Івано-Франківськ, 500 million is left for Хмельницький
BOX = (34.42, 49.525, 34.67, 49.685)  # west, south, east, north: the city (34.447-34.660 E, 49.548-49.658 N) and every settlement below in full
# settlement name in the list -> its OSM relation
SETTLEMENTS = {
    "Полтава": 1641691, "Затурино": 2266130, "Шмиглі": 18690499, "Гожули": 18690548, "Зінці": 18690632,
    "Копили": 18690666, "Мильці": 18694790, "Тахтаулово": 18694819, "Патлаївка": 18695267,
    "Терешки": 18695775, "Макухівка": 18696189, "Розсошенці": 18726723, "Горбанівка": 18726748,
    "Супрунівка": 18726753, "Н. Млини": 18726759, "Щербані": 19037698, "Говтвянчик": 19425455,
    "Жуки": 19693941,
}
# listed as a settlement, but a suburb inside the city: 14 of its 16 streets are in the company's own
# street list for Полтава (lookup/streets.json), and OSM has it inside the city boundary
MERGED = {"Дублянщина": "Полтава"}
# names of the company's address form -> the list's
FORM_NAMES = {"Затурине": "Затурино", "Тахтаулове": "Тахтаулово"}
