"""Coverage and agreement figures for the printed report. Pure logic."""
from collections import Counter

from addresses.catalog import SUBQUEUE
from addresses.houses import parse_house_list
from addresses.streets import key_of


def coverage(matches):
    """Counter of one / several / none, plus why the none happened."""
    totals = Counter()
    for match in matches:
        if match.subqueues:
            totals["one" if len(match.subqueues) == 1 else "several"] += 1
        else:
            totals["none"] += 1
            totals["none:" + match.reason] += 1
    return totals


def live_by_street(saved_streets, saved_records):
    """{LOE key: {house key: Counter of live subqueues, one per account}} from saved lookups.

    saved_streets: LOE street list; saved_records: {street id: records}.
    """
    names = {street["id"]: street["name"] for street in saved_streets}
    result = {}
    for street_id, records in saved_records.items():
        if street_id not in names:
            continue
        houses = result.setdefault(key_of(names[street_id]), {})
        for record in records:
            queue = (record.get("chergGpv") or "").strip()
            if not SUBQUEUE.fullmatch(queue):
                continue
            for _, house in parse_house_list(record.get("buildingName") or "")[0]:
                houses.setdefault(house, Counter())[queue] += 1
    return result


def pdf_agreement(catalog, live):
    """Live accounts whose house is also in the PDF: same subqueue or not."""
    totals = Counter()
    for key, houses in live.items():
        street = catalog.streets.get(key)
        for house, queues in houses.items():
            entry = street and street.houses.get(house)
            if entry:
                for queue, count in queues.items():
                    totals["same" if queue in entry["subqueues"] else "different"] += count
    return totals


def building_agreement(matches, live):
    """Matched OSM buildings on saved streets: does any subqueue agree with the live lookup?"""
    totals, differing = Counter(), Counter()
    for match in matches:
        if not match.subqueues or match.street is None:
            continue
        houses = live.get(match.street.key)
        if houses is None:
            continue
        queues = set()
        for house in match.keys:
            queues |= set(houses.get(house, ()))
        if not queues:
            totals["not in live"] += 1
        elif queues & set(match.subqueues):
            totals["same"] += 1
        else:
            totals["different"] += 1
            differing[match.street.name] += 1
    return totals, differing


def percent(part, whole):
    return f"{part / whole:.1%}" if whole else "n/a"


def format_report(catalog, totals, pdf_agree, building_agree, differing, extra):
    addressed = totals["one"] + totals["several"] + totals["none"]
    lines = [
        f"PDF, Lviv: {catalog.rows} rows, {len(catalog.streets)} streets, "
        f"{catalog.house_count()} houses, {sum(catalog.skipped.values())} entries skipped",
        f"OSM buildings: {extra['buildings']}, outlines written: {extra['features']}",
        f"OSM addressed buildings in Lviv: {addressed} (left out as other towns by addr:city "
        f"or postcode: {extra['other_town']})",
    ]
    for key in ("one", "several", "none"):
        lines.append(f"  {key}: {totals[key]} ({percent(totals[key], addressed)})")
    coloured = totals["one"] + totals["several"]
    everyone = addressed + extra["other_town"]
    lines.append(f"  (of all {everyone} addressed buildings in the box, incl. other towns: "
                 f"{percent(totals['one'], everyone)} one, {percent(totals['several'], everyone)}"
                 f" several, {percent(everyone - coloured, everyone)} none)")
    for reason, label in (("street", "street not matched"), ("house", "house not on street"),
                          ("number", "number not readable")):
        count = totals["none:" + reason]
        lines.append(f"    {label}: {count} ({percent(count, addressed)})")
    total = pdf_agree["same"] + pdf_agree["different"]
    lines.append(f"Saved live lookups, accounts also in PDF: {total}, same subqueue: "
                 f"{percent(pdf_agree['same'], total)}")
    total = building_agree["same"] + building_agree["different"]
    lines.append(f"Matched OSM buildings on saved streets: {total} with a live answer, same "
                 f"subqueue: {percent(building_agree['same'], total)}; "
                 f"{building_agree['not in live']} not in live data")
    if differing:
        lines.append("  differing by street: " + ", ".join(
            f"{name} {count}" for name, count in differing.most_common(8)))
    return "\n".join(lines)
