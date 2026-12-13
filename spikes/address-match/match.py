"""Phase 0 spike: how many OSM addressed buildings get an LOE subqueue?

Usage: python -I match.py <buildings.json from Overpass> <cache dir> [sample size]
"""
import json
import random
import re
import sys
import time
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path

API = "https://power-api.loe.lviv.ua/api"
LVIV_ID = 693
TYPE_WORDS = {
    "вулиця", "вул", "проспект", "просп", "пр", "площа", "пл", "провулок", "пров",
    "узвіз", "бульвар", "б-р", "шосе", "тупик", "алея", "дорога",
}


def get_json(url, cache_file):
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))
    request = urllib.request.Request(url, headers={"User-Agent": "generic-research-client"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                data = json.load(response)["hydra:member"]
            break
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == 5:
                raise
            wait = int(error.headers.get("Retry-After") or 30 * 2**attempt)
            print(f"rate limited, waiting {wait}s (headers: {dict(error.headers)})", flush=True)
            time.sleep(wait)
    cache_file.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    time.sleep(4)  # stay well under the operator's rate limit
    return data


def street_words(name):
    name = name.lower().replace("’", "'").replace("ʼ", "'")
    name = re.sub(r"\b\w\.", " ", name)  # initials such as "б."
    words = re.findall(r"[\w'-]+", name)
    return frozenset(w for w in words if w not in TYPE_WORDS and len(w) > 1)


def house_key(number):
    return re.sub(r"[\s\-\"'«»]", "", number).upper()


def find_street(osm_name, loe_streets):
    """Exact word match first, else a single LOE name contained in the OSM name."""
    words = street_words(osm_name)
    exact = [i for i, w in loe_streets if w == words]
    if exact:
        return exact[0] if len(exact) == 1 else None
    partial = [i for i, w in loe_streets if w and w <= words]
    return partial[0] if len(partial) == 1 else None


def main():
    buildings_file, cache = Path(sys.argv[1]), Path(sys.argv[2])
    sample_size = int(sys.argv[3]) if len(sys.argv) > 3 else 80
    cache.mkdir(parents=True, exist_ok=True)

    elements = json.loads(buildings_file.read_text(encoding="utf-8"))["elements"]
    by_street = defaultdict(list)
    for element in elements:
        tags = element.get("tags", {})
        if tags.get("addr:street") and tags.get("addr:housenumber"):
            by_street[tags["addr:street"]].append(tags["addr:housenumber"])
    addressed = sum(map(len, by_street.values()))

    streets = get_json(f"{API}/pw_streets?city.id={LVIV_ID}&pagination=false", cache / "streets.json")
    loe_streets = [(s["id"], street_words(s["name"])) for s in streets]
    matched = {name: find_street(name, loe_streets) for name in by_street}
    on_matched = sum(len(v) for name, v in by_street.items() if matched[name])

    print(f"buildings: {len(elements)}, with address: {addressed}")
    print(f"OSM streets: {len(by_street)}, matched to LOE: {sum(1 for v in matched.values() if v)}")
    print(f"addressed buildings on matched streets: {on_matched / addressed:.1%}")

    random.seed(1)
    sample = random.sample(sorted(n for n, v in matched.items() if v), sample_size)
    totals = Counter()
    for name in sample:
        street_id = matched[name]
        records = get_json(
            f"{API}/pw_accounts?pagination=false&city.id={LVIV_ID}&street.id={street_id}",
            cache / f"street-{street_id}.json",
        )
        queues = defaultdict(set)
        for record in records:
            if re.fullmatch(r"[1-6]\.[12]", record.get("chergGpv") or ""):
                queues[house_key(record["buildingName"])].add(record["chergGpv"])
        for number in by_street[name]:
            found = queues.get(house_key(number))
            totals["none" if not found else "one" if len(found) == 1 else "mixed"] += 1

    checked = sum(totals.values())
    print(f"sample: {sample_size} matched streets, {checked} addressed buildings")
    for key in ("one", "mixed", "none"):
        print(f"  {key}: {totals[key] / checked:.1%}")
    unmatched = sorted((n for n, v in matched.items() if not v), key=lambda n: -len(by_street[n]))
    print("largest unmatched streets:", unmatched[:15])


if __name__ == "__main__":
    main()
