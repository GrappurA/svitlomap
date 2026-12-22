"""Check single-house answers from LOE's site against its raw records. Pure logic."""
import re

from common.address_key import house_key

SUBQUEUE = re.compile(r"[1-6]\.[12]")


class Answer:
    """One accepted answer: a house on a map street, its підчерга and the buildings it colours."""

    def __init__(self, street, house, subqueue, ids):
        self.street = street  # as the map or the register names it
        self.house = house
        self.subqueue = subqueue
        self.ids = ids


def site_houses(records):
    """{house key: {підчерга or «Не входить»}} of one street's raw records."""
    houses = {}
    for record in records:
        key = house_key(record.get("buildingName") or "")
        if key:
            houses.setdefault(key, set()).add((record.get("chergGpv") or "").strip())
    return houses


def refusal(row, listed, street_names, houses):
    """Why an answer cannot be used, or None. houses: {LOE street id: site_houses()}."""
    if not SUBQUEUE.fullmatch(row["subqueue"]):
        return "not one підчерга"
    if street_names.get(row["street_id"]) != row["street"]:
        return "answer of another street"
    found = houses.get(row["street_id"], {}).get(house_key(row["house"]))
    if not found:
        return "house not on LOE's site"
    if found != {row["subqueue"]}:
        return "LOE's site says otherwise"
    if len(listed) != 1:
        return "not one row in the list"
    if "далеко" in listed[0]["увага"]:
        return "buildings far apart"
    return None


def check_answers(rows, list_rows, street_names, houses):
    """([Answer], {(street, house): reason}). list_rows: grey-houses rows, which hold the ids."""
    slots = {}
    for item in list_rows:
        slots.setdefault((item["місто"], item["вулиця на сайті"], item["будинок"]), []).append(item)
    accepted, refused = [], {}
    for row in rows:
        listed = slots.get((row["city"], row["street"], row["house"]), [])
        reason = refusal(row, listed, street_names, houses)
        if reason:
            refused[row["street"], row["house"]] = reason
            continue
        ids = [int(i) for i in listed[0]["id будівель"].split()]
        accepted.append(Answer(listed[0]["вулиця на мапі"], row["house"], row["subqueue"], ids))
    return accepted, refused
