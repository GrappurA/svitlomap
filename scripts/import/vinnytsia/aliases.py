"""Hand fixes: VOE street names that OSM writes differently. Data only.

(VOE name as parsed, VOE type or None) -> the OSM name (addr:street) it stands for. Filled from
the import report's «PDF streets not found», only where the match is plain (a typo, a short
form or an old spelling of the same street). Streets that are not in OSM's addresses at all
stay out: there is nothing to match them to.
"""
ALIASES = {
    ("Ш Алейхема", "вулиця"): "вулиця Шолом-Алейхема",
    ("Матроса Кошки", "вулиця"): "вулиця Матроса Кішки",
    ("М. Кошки", "вулиця"): "вулиця Матроса Кішки",
    ("М. Вовчка", "бульвар"): "бульвар Марко Вовчок",
    ("Марка Вовчка", "вулиця"): "вулиця Марко Вовчок",
    # OSM has only the проспект; VOE's «вул. Коцюбинського 78, 102» are its houses
    ("Коцюбинського", "вулиця"): "проспект Коцюбинського",
    ("Брацлавська", "провулок"): "Брацлавський провулок",
    ("3-й Варшавська", "провулок"): "3-й Варшавський провулок",
    ("Паневежинська", "вулиця"): "Паневежиська вулиця",
    ("Магістрацька", "вулиця"): "Магістратська вулиця",
    ("Д. Гальцького", "вулиця"): "вулиця Данила Галицького",
    ("А. Первозваного", "вулиця"): "вулиця Андрія Первозванного",
    ("Андрія Первозваного", "вулиця"): "вулиця Андрія Первозванного",
    ("Левка Лукяненка", "вулиця"): "вулиця Левка Лукʼяненка",
    ("Левка Лукяненка", None): "вулиця Левка Лукʼяненка",
    ("Л. Лукяненка", "вулиця"): "вулиця Левка Лукʼяненка",
    ("Эрмака", "вулиця"): "вулиця Єрмака",
}


# Стрижавка: VOE name -> OSM road name.
TOWN_ALIASES = {
    ("Аллеї", None): "вулиця Алеї",
    ("1-й Аллеї", "провулок"): "провулок 1-й Алеї",
}


def osm_name_for(name, kind):
    return ALIASES.get((name, kind))


def town_name_for(name, kind):
    return TOWN_ALIASES.get((name, kind))
