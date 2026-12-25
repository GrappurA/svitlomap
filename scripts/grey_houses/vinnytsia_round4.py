"""Вінниця, from round 4 on: what the user asks VOE again with voe_fast.py. No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_round4.py <folder with the script's files> <groups with cuts today>

VOE shows a підчерга only on a day it has cuts, so the list is split by the day's groups («2.1,5.1»).
Reads the build in data/vinnytsia-rounds-1-4/inputs/ and, in the given folder, voe_results_full.jsonl. Writes to
docs/grey-houses/vinnytsia-round4/, in the columns the lookup script reads:
- grey-now.csv: held answers in a group with cuts today, not asked yet on the day of rounds 3 and 4;
- grey-later.csv: the other held answers, then the houses that showed no cut; `why` names the groups to wait for.
grey.csv there is the list round 4 ran, made from rounds 1-3; it is not written again.
"""
import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from lists import DATA, ROOT, key_of, natural

from vinnytsia.names_check import PAIRS, address, read_names, reason_to_refuse

IN = DATA / "vinnytsia-rounds-1-4" / "inputs"
OUT = ROOT / "docs" / "grey-houses" / "vinnytsia-round4"
CITY = "Вінниця"
GROUPS = {f"{n}.{half}" for n in range(1, 7) for half in (1, 2)}
ENOUGH = 3  # answers that prove a group had cuts on a day


def read(name):
    with (IN / name).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def queues(text):
    return set(text.replace(";", ",").split(","))


def raw_answers(path):
    """[(address, day, status, підчерга)] of the replies the script understood."""
    found = []
    with Path(path).open(encoding="utf-8") as lines:
        for event in map(json.loads, lines):
            if event.get("event") != "success" or not event.get("parsed"):
                continue
            days = sorted({row["date"] for table in event["response"].get("tables") or [] for row in table["rows"]})
            if days:
                found.append((address(event["input"]), days[0], event["parsed"]["status"], event["parsed"]["queue"]))
    return found


def still_possible(answers):
    """{address: groups a house with no cut shown can still be in}, from the days it was asked."""
    seen = defaultdict(Counter)
    for _, day, status, queue in answers:
        if status == "outage":
            seen[day].update(queues(queue))
    cuts = {day: {g for g, n in groups.items() if n >= ENOUGH} for day, groups in seen.items()}
    left = {}
    for asked, day, status, _ in answers:
        if status == "no_outage":
            left[asked] = left.get(asked, GROUPS) - cuts.get(day, set())
    return left


def main(folder, today):
    recent = read("voe-results-3.csv") + read("voe-results-4.csv")  # both on 2026-12-25, no address in both
    old_names = read_names(read("voe-names.csv"))
    names = {**old_names, **read_names([r for r in recent if r["house_label"]])}
    asked_today = {address(r) for r in recent if r["status"] in ("outage", "no_outage")}
    exact = {a for a, n in old_names.items() if reason_to_refuse({"street": a[1], "house": a[2]}, n) is None}

    answers = raw_answers(Path(folder) / "voe_results_full.jsonl")
    last_day = max(day for _, day, _, _ in answers)
    # earlier replies count only if they were for this very address
    possible = still_possible([a for a in answers if a[1] == last_day or a[2] == "outage" or a[0] in exact])
    silent = {address(r) for r in recent if r["status"] == "no_outage"}

    now, later = [], []
    for row in read("voe-held.csv"):
        asked, groups = (CITY, row["street"], row["house"]), queues(row["queue"])
        if asked in silent:
            continue  # its old group had cuts and VOE showed none: listed below with the groups it can still be in
        if groups & today and asked not in asked_today:
            now.append((asked, "5.1" not in groups, f"held {row['queue']}"))
        else:
            later.append((asked, 0, f"held {row['queue']}"))
    held = {a for a, _, _ in now + later}

    outside = 0
    for row in recent:
        asked = address(row)
        if row["status"] != "no_outage" or asked in held:
            continue
        if possible[asked]:
            later.append((asked, 1, "no cut shown, can be " + " ".join(sorted(possible[asked]))))
        else:
            outside += 1

    OUT.mkdir(parents=True, exist_ok=True)
    for name, rows in (("grey-now.csv", now), ("grey-later.csv", later)):
        rows.sort(key=lambda r: (r[1], r[2] if r[1] else "", key_of(r[0][1]), natural(r[0][2])))
        with (OUT / name).open("w", encoding="utf-8-sig", newline="") as out:
            csv.writer(out).writerows([["town", "street", "house", "why", "voe_street"],
                                       *([*a, why, names[a]["street_label"]] for a, _, why in rows)])
        print(name, len(rows), Counter(why for _, _, why in rows).most_common(12))
    print("left out, no group fits:", outside)


if __name__ == "__main__":
    main(sys.argv[1], queues(sys.argv[2]))
