"""Вінниця, from round 8 on: what the user asks VOE next, one list per kind of day. No network.

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/vinnytsia_next.py <folder with the lookup script's files> \\
        day-all=1.1,1.2,4.1,4.2,6.1 day-41-42=4.1,4.2 day-11-12-41-61=1.1,1.2,4.1,6.1

VOE shows a підчерга only on a day its group has cuts, so each list is for the groups with cuts that day.
Reads the inputs of the live build (data/vinnytsia-rounds-1-5/), schedule-history.json (schedule_history.py) and, in
the folder, the later rounds, voe_results_full.jsonl and voe_fast.log. Writes docs/grey-houses/vinnytsia-round9/<name>.csv
in the columns the lookup script reads, and check-groups.csv: one house with a known підчерга per group, to ask first.
Left out: houses an earlier answer colours at the next build.
A house can be in several lists: make them again after each run, or the second run asks it twice.
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

from lists import DATA, ROOT, key_of, natural
from voe_silence import GROUPS, held_groups, read_silences, still_possible

from vinnytsia.name_pairs import PAIRS
from vinnytsia.names_check import address, check, read_names, reason_to_refuse
from vinnytsia.rounds import join, queues

IN = DATA / "vinnytsia-rounds-1-5" / "inputs"
OUT = ROOT / "docs" / "grey-houses" / "vinnytsia-round9"
FIXED_SCRIPT = "2026-12-25"  # from this day the lookup script answers for the exact address only
ALL_GROUPS_DAY = "2026-12-22"  # nearly every group had cuts, but see voe_silence.py: a hint, not a proof


def read(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as lines:
        return list(csv.DictReader(lines))


def later_rounds(folder):
    """Round 6 on: numbered files, then the last run, which has no number yet."""
    paths, number = [], 6
    while (path := folder / f"voe_results_round{number}.csv").exists():
        paths.append(path)
        number += 1
    return [read(p) for p in (*paths, folder / "voe_results.csv")]


def known_houses(kept, recent, names):
    """[(address, group)]: for each group a house with only that підчерга, from the newest round that has one."""
    newest = {address(r): n for n, rows in enumerate(recent, 1) for r in rows if r["queue"].strip()}
    found = []
    for group in sorted(GROUPS):
        able = [a for a, row in kept.items() if queues(row) == {group} and row["status"] == "outage" and a in names]
        found.append((max(sorted(able), key=lambda a: newest.get(a, 0)), group))
    return found


def write(name, rows, names):
    with (OUT / f"{name}.csv").open("w", encoding="utf-8-sig", newline="") as out:
        csv.writer(out).writerows([["town", "street", "house", "why", "voe_street"],
                                   *([*a, why, names[a]["street_label"]] for a, why in rows)])


def load(folder):
    """(joined answers of all rounds, VOE's names per address, the rounds from 3 on, addresses with exact names)."""
    old_names = read_names(read(IN / "voe-names.csv"))
    recent = [read(IN / f"voe-results-{n}.csv") for n in (3, 4, 5)] + later_rounds(folder)
    own = lambda rows: read_names([r for r in rows if r["street_label"] and r["house_label"]])  # noqa: E731
    live = [r for r in read(IN / "voe-answers-live.csv") if r["queue"].strip()]
    joined = join(*(check(rows, names, PAIRS)[0] for rows, names in (
        (live, old_names), *((read(IN / f"voe-results-{n}.csv"), old_names) for n in (1, 2)),
        *((rows, own(rows)) for rows in recent))))
    names = {**old_names, **{a: n for rows in recent for a, n in own(rows).items()}}
    exact = {a for a, n in old_names.items() if reason_to_refuse({"street": a[1], "house": a[2]}, n, PAIRS) is None}
    return joined, names, recent, exact


def main(folder, *wanted):
    folder = Path(folder)
    joined, names, recent, exact = load(folder)
    history = json.loads((DATA / "vinnytsia" / "schedule-history.json").read_text(encoding="utf-8"))
    silences = [s for s in read_silences(folder) if s[1] >= FIXED_SCRIPT or s[0] in exact]
    possible = still_possible(silences, history)
    doubtful = {asked for asked, day, _ in silences if day == ALL_GROUPS_DAY}
    silent = {address(r) for rows in recent for r in rows if r["status"] == "no_outage"}
    todo = {}
    for asked in silent - set(joined.kept):
        why = "maybe outside the schedule" if asked in doubtful else "no cut shown"
        todo[asked] = (possible[asked], f"{why}, can be " + " ".join(sorted(possible[asked])))
    for asked, (row, _) in joined.held.items():
        left = held_groups(queues(row), possible.get(asked, GROUPS))
        if left:  # else its old group is ruled out: listed above with the groups it can still be in
            todo[asked] = (left, f"held {row['queue']}")

    OUT.mkdir(parents=True, exist_ok=True)
    print("still to ask:", len(todo), "no group fits:", sum(not g for g, _ in todo.values()), "colour at the next build:", len(joined.kept))
    for name, text in (w.split("=") for w in wanted):
        today = queues({"queue": text})
        rows = [(a, groups, why) for a, (groups, why) in todo.items() if groups & today]
        # held ones first, houses that were silent on ALL_GROUPS_DAY last
        rows.sort(key=lambda r: (not r[2].startswith("held"), r[2].startswith("maybe"), key_of(r[0][1]), natural(r[0][2])))
        write(name, [(a, why) for a, _, why in rows], names)
        print(f"{name}.csv", len(rows), Counter(why for _, _, why in rows).most_common(14))
    write("check-groups", [(a, f"known {g}") for a, g in known_houses(joined.kept, recent, names)], names)
    covered = set().union(*(queues({"queue": w.split("=")[1]}) for w in wanted))
    print("in no list:", Counter(why for groups, why in todo.values() if not groups & covered).most_common(8))


if __name__ == "__main__":
    main(*sys.argv[1:])
