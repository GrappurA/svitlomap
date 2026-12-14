"""Read the city address register (Lviv open data «Адресний реєстр», CC BY). Pure logic but for
the file read.

https://opendata.city-adm.lviv.ua/dataset/adreslviv, saved by hand as data/register.csv
(the portal shows scripts a bot check). The portal warns that the field names will change, so
the columns are checked and the import stops with a clear message if they differ.
A «корпус» (pavilion) is part of the same house number and is ignored.
"""
import csv

COLUMNS = ("city_name", "street_type", "street_s_name", "housenumber", "x", "y")
LVIV = "Львів"
BOX = (23.85, 49.75, 24.20, 49.92)  # min lon, min lat, max lon, max lat: generous around Lviv


class RegisterError(Exception):
    pass


def check_columns(header):
    missing = [name for name in COLUMNS if name not in (header or [])]
    if missing:
        raise RegisterError(
            "register.csv: missing columns " + ", ".join(missing)
            + ". The portal may have renamed them; update addresses/register.py.")


def _number(text):
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def register_addresses(rows):
    """[(street name as OSM writes it, house number, lon, lat)] for Lviv rows with a point.

    "вулиця" + "В. Янева" gives "вулиця В. Янева", which the OSM street matcher reads.
    """
    out = []
    for row in rows:
        if (row.get("city_name") or "").strip() != LVIV:
            continue
        lon, lat = _number(row.get("x")), _number(row.get("y"))
        if lon is None or lat is None or not (BOX[0] <= lon <= BOX[2] and BOX[1] <= lat <= BOX[3]):
            continue
        street = f'{(row.get("street_type") or "").strip()} {(row.get("street_s_name") or "").strip()}'
        number = (row.get("housenumber") or "").strip()
        if street.strip() and number and number.lower() != "null":
            out.append((street.strip(), number, lon, lat))
    return out


def read_register(path):
    """Addresses from the saved CSV, or [] when it is not there."""
    if not path.exists():
        return []
    with path.open(encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        check_columns(reader.fieldnames)
        return register_addresses(reader)
