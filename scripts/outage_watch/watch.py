"""Collects outages outside the hourly schedule (docs/hidden-outages-check.md) into data/hidden-outages/.

Read only, one request at a time. A refusal (403, 429) ends that source for the rest of the run.
Usage: python scripts/outage_watch/watch.py [hours] [minutes between rounds]
"""
import datetime
import hashlib
import json
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

OUT = pathlib.Path(__file__).resolve().parents[2] / "data" / "hidden-outages"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; outage-source-check)", "X-Requested-With": "XMLHttpRequest"}
HOE = "https://hoe.com.ua/shutdown/eventlist"
POE = "https://www.poe.pl.ua/customs/"
LOE = "https://power-api.loe.lviv.ua/api/"


def sources(now):
    dots, dashes = now.strftime("%d.%m.%Y"), now.strftime("%d-%m-%Y")
    hoe = {"RemId": "21", "PageNumber": "1", "DateRange": f"{dots} - {dots}"}
    return {
        "lviv": (LOE + "pw_accidents?page=1&otg.id=&city.id=693&street.id=", None),
        "lviv-region": (LOE + "pw_accidents?page=1&otg.id=&city.id=&street.id=", None),
        "khmelnytskyi-emergency": (HOE, {"TypeId": "1", **hoe}),
        "khmelnytskyi-planned": (HOE, {"TypeId": "2", **hoe}),
        "poltava-list": (POE + "disconnection-gavapi.php", {"disconngav": json.dumps({"filialid": "23", "date_in": dashes})}),
        "poltava-notices": (POE + "unloading-info.php", {"seldate": json.dumps({"date_in": dashes})}),
    }


def read(url, form):
    data = urllib.parse.urlencode(form).encode() if form else None
    with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=HEADERS), timeout=60) as answer:
        return answer.read().decode("utf-8-sig", "replace")


def main(hours, minutes):
    OUT.mkdir(parents=True, exist_ok=True)
    last, refused = {}, set()
    end = time.time() + hours * 3600
    while True:
        now = datetime.datetime.now(ZoneInfo("Europe/Kyiv"))
        for name, (url, form) in sources(now).items():
            if name in refused:
                continue
            line = {"at": now.isoformat(timespec="seconds"), "source": name}
            try:
                body = read(url, form)
                digest = hashlib.sha1(body.encode()).hexdigest()
                line.update(status=200, length=len(body), changed=digest != last.get(name))
                if line["changed"]:  # the text itself is kept only when it is new
                    line["body"] = body
                    last[name] = digest
            except urllib.error.HTTPError as error:
                line["status"] = error.code
                if error.code in (403, 429):
                    refused.add(name)
            except Exception as error:  # a timeout must not end the watch
                line["error"] = repr(error)
            with open(OUT / "log.jsonl", "a", encoding="utf-8") as log:
                log.write(json.dumps(line, ensure_ascii=False) + "\n")
            time.sleep(2)
        if time.time() + minutes * 60 > end:
            return
        time.sleep(minutes * 60)


if __name__ == "__main__":
    main(float(sys.argv[1]) if len(sys.argv) > 1 else 24, float(sys.argv[2]) if len(sys.argv) > 2 else 15)
