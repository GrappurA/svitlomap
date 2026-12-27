"""Вінниця: every change of the published hours, from Svitlobot's public history (network: GitHub, reads only).

    ./.venv/Scripts/python -X utf8 scripts/grey_houses/schedule_history.py

Writes data/vinnytsia/schedule-history.json: {day: {group: [[time of the change, hours], ...]}}. Run it before
vinnytsia_next.py: a day that is not in the file rules nothing out.
"""
import json
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from lists import DATA

REPO = "Svitlobot-official/timetables"
SINCE = "2026-12-20T20:00:00Z"
GROUPS = [f"{n}.{half}" for n in range(1, 7) for half in (1, 2)]
OUT = DATA / "vinnytsia" / "schedule-history.json"


def get(url):
    request = urllib.request.Request(url, headers={"user-agent": "timetable-history"})
    with urllib.request.urlopen(request, timeout=30) as reply:
        return json.load(reply)


def commits():
    found, page = [], 1
    while True:
        part = get(f"https://api.github.com/repos/{REPO}/commits?path=vinnytsia&since={SINCE}&per_page=100&page={page}")
        found += [c["sha"] for c in part]
        if len(part) < 100:
            return found[::-1]
        page += 1


def main():
    jobs = [(sha, group) for sha in commits() for group in GROUPS]
    with ThreadPoolExecutor(8) as pool:
        files = list(pool.map(
            lambda j: get(f"https://raw.githubusercontent.com/{REPO}/{j[0]}/vinnytsia/{j[1]}.json"), jobs))
    history = {}
    for (_, group), file in zip(jobs, files):
        for day in file["days"]:
            if day["outages"] is None:
                continue
            changes = history.setdefault(day["date"], {}).setdefault(group, [])
            if not changes or changes[-1][1] != day["outages"]:
                changes.append([file["source_updated_at"][:16].replace("T", " "), day["outages"]])
    OUT.write_text(json.dumps(history), encoding="utf-8")
    print(len(jobs) // len(GROUPS), "versions;", {day: sum(map(len, groups.values())) for day, groups in sorted(history.items())})


if __name__ == "__main__":
    main()
