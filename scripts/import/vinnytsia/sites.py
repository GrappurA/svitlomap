"""Named sites in VOE's list («ЗОШ№17», «ЖК "Набережний квартал 2"») -> OSM buildings. Pure logic.

Only an exact name counts: the site as VOE writes it, or for «ЖК "…"» and the like the quoted
part, equal (case, quotes and spaces aside) to a building's OSM `name`. Every building with
that name takes the subqueue (a housing estate has several). The rest go in the report.
"""
import re


def norm(text):
    text = re.sub(r"[\"«»“”„']", "", text or "").lower()
    return " ".join(text.replace("№", " № ").split())


def site_names(site):
    """The names a site may have in OSM."""
    names = {norm(site)}
    quoted = re.search(r"\"([^\"]+)\"?", site)
    if quoted:
        names.add(norm(quoted.group(1)))
    return {n for n in names if n}


def match_sites(rows, buildings):
    """({building id: subqueues}, [site rows not matched]).

    buildings: [(id, OSM name)] of the town's outlines that have a name."""
    by_name = {}
    for building_id, name in buildings:
        by_name.setdefault(norm(name), []).append(building_id)
    found, missed = {}, []
    for row in rows:
        if row.area != "vinnytsia" or row.site is None:
            continue
        ids = [i for name in site_names(row.site) for i in by_name.get(name, [])]
        if not ids:
            missed.append(row)
        for building_id in ids:
            found.setdefault(building_id, set()).add(row.subqueue)
    return found, missed
