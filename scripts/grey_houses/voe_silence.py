"""What «no cut shown» says about a house: it is in none of the groups that still had cuts ahead at that minute.

Tested on 2026-12-25 on houses with a known підчерга: on 24 and 25.12 it held for 2,925 of 2,927. On 21.12 half of
them were silent all the same, on 22.12 81 of 2,933, so before TRUSTED silence rules nothing out. Pure logic but for the readers.
"""
import json
import re
from collections import defaultdict
from datetime import datetime, timedelta

GROUPS = {f"{n}.{half}" for n in range(1, 7) for half in (1, 2)}
TRUSTED = "2026-12-24"
MARGIN = timedelta(minutes=20)  # VOE and Svitlobot do not change at the same minute
STAMP = "%Y-%m-%d %H:%M"
LOG_LINE = re.compile(r"(\d{4}-\d\d-\d\d \d\d:\d\d).*?[|\]] Вінниця \| (.+?) \| (.+?)\s*$")


def ahead(history, day, asked_at):
    """The groups with cuts still ahead a little before and a little after this minute."""
    moment, found = datetime.strptime(asked_at, STAMP), set(GROUPS)
    for at in (moment - MARGIN, moment + MARGIN):
        text, now = at.strftime(STAMP), set()
        for group, changes in history.get(day, {}).items():
            hours = next((h for since, h in reversed(changes) if since <= text), [])
            if any(f"{day} {end}" > text for _, end in hours):
                now.add(group)
        found &= now
    return found


def still_possible(silences, history):
    """{address: groups it can still be in}. silences: [(address, day, minute asked)] of «no cut shown»."""
    left = {}
    for asked, day, minute in silences:
        gone = ahead(history, day, minute) if minute and day >= TRUSTED else set()
        left[asked] = left.get(asked, GROUPS) - gone
    return left


def held_groups(old, possible):
    """The old groups of a held answer that silence has not ruled out; empty means the answer is no longer held."""
    return old & possible


def asked_times(log_path):
    """{(street, house): [minutes asked]} from the lookup script's log, for replies saved without a time."""
    times = defaultdict(list)
    with open(log_path, encoding="utf-8", errors="replace") as lines:
        for line in lines:
            found = LOG_LINE.match(line)
            if found:
                times[(found[2].strip(), found[3].strip())].append(found[1])
    return times


def read_silences(folder):
    """[((city, street, house), day, minute asked or "")] of the replies with no cut shown."""
    times, found = asked_times(folder / "voe_fast.log"), []
    with (folder / "voe_results_full.jsonl").open(encoding="utf-8") as lines:
        for event in map(json.loads, lines):
            if event.get("event") != "success" or (event.get("parsed") or {}).get("status") != "no_outage":
                continue
            days = [row["date"] for table in event["response"].get("tables") or [] for row in table["rows"]]
            if not days:
                continue
            asked, day = event["input"], min(days)
            minute = event.get("asked_at", "")[:16] or next(
                (t for t in reversed(times[(asked["street"], asked["house"])]) if t[:10] == day), "")
            found.append(((asked["city"], asked["street"], asked["house"]), day, minute))
    return found
