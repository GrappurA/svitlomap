"""The company's address form, asked politely and cached. Network and files.

One request at a time, PAUSE apart; every raw answer is kept in data/poltava/lookup/raw/, so a
stopped run goes on where it was. Anything that looks like a refusal raises Blocked: no workaround.
"""
import hashlib
import json
import subprocess
import time

FORM = "https://www.poe.pl.ua/customs/"
FILIAL = "123"
PAUSE = 1.6
_MARKS = ("captcha", "cf-chl", "challenge-platform", "access denied", "are you human")


class Blocked(Exception):
    pass


class Missing(Exception):
    """Not in the cache, and this Form may not ask."""


class Form:
    def __init__(self, folder, online=False):
        self.folder, self.online, self.asked, self._last = folder, online, 0, 0.0
        folder.mkdir(parents=True, exist_ok=True)

    def houses(self, city_id, street_id):
        return self._get(f"houses_{city_id}_{street_id}", "search-disconnection-cabinet.php", {
            "operation_type": "building", "filial_id": FILIAL, "city_id": str(city_id),
            "street_id": str(street_id)})

    def answer(self, city_id, street_id, house):
        name = hashlib.sha1(house.encode("utf-8")).hexdigest()[:10]
        return self._get(f"answer_{city_id}_{street_id}_{name}", "disconnectinforesult-cabinet.php",
                         {"cityid": str(city_id), "streerid": str(street_id), "house": house})

    def _get(self, name, page, question):
        path = self.folder / f"{name}.json"
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))["answer"]
            except ValueError:
                pass  # cut off while being written: ask again
        if not self.online:
            raise Missing(name)
        answer = self._ask(page, question)
        kept = {"question": question, "asked_at": time.strftime("%Y-%m-%d %H:%M:%S"), "answer": answer}
        path.write_text(json.dumps(kept, ensure_ascii=False), encoding="utf-8")
        return answer

    def _ask(self, page, question, tries=3):
        for attempt in range(tries):
            time.sleep(max(0.0, self._last + PAUSE - time.monotonic()))
            done = subprocess.run(
                ["curl", "-s", "-m", "30", "-w", "\n%{http_code}", "--data-urlencode",
                 "disconn=" + json.dumps(question), FORM + page], capture_output=True)
            self._last = time.monotonic()
            self.asked += 1
            body, _, status = done.stdout.decode("utf-8", "replace").rpartition("\n")
            if done.returncode == 0 and status == "200":
                if any(mark in body.lower() for mark in _MARKS):
                    raise Blocked(f"bot check on {page}: {body[:300]}")
                try:
                    return json.loads(body)
                except ValueError:
                    raise Blocked(f"not JSON from {page}: {body[:300]}")
            if status in ("401", "403", "429"):
                raise Blocked(f"HTTP {status} from {page}")
            time.sleep(30 * (attempt + 1))  # a dropped line or a server fault: wait, do not hurry
        raise Blocked(f"{tries} failed requests to {page}: curl {done.returncode}, HTTP {status}")
