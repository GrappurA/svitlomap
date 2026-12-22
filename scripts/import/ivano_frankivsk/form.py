"""The company's address form, asked politely and cached. Network and files.

One request at a time, PAUSE apart; every raw answer is kept in data/ivano-frankivsk/lookup/raw/,
so a stopped run goes on where it was. Anything that looks like a refusal raises Blocked: no
workaround (docs/lviv-frankivsk-coverage-plan.md).
"""
import hashlib
import json
import subprocess
import time
from urllib.parse import urlencode

URL = "https://be-svitlo.oe.if.ua/schedule-by-search"
PAUSE = 1.6
NOT_FOUND = "не знайдена"
NO_QUEUE = "Інформація про чергу не знайдена"  # the whole note, sent with HTTP 400
_MARKS = ("captcha", "cf-chl", "challenge-platform", "access denied", "are you human")


class Blocked(Exception):
    pass


class Missing(Exception):
    """Not in the cache, and this Form may not ask."""


def body_of(address):
    """The POST body, all ASCII, so no command line can spoil the Ukrainian letters."""
    return urlencode({"accountNumber": "", "userSearchChoice": "pob", "address": address})


def judge(status, text):
    """The answer as kept ({"status", "body"}), None to try again later, or raise Blocked."""
    if status in ("401", "403", "429"):
        raise Blocked(f"HTTP {status}")
    if any(mark in text.lower() for mark in _MARKS):
        raise Blocked(f"bot check, HTTP {status}: {text[:300]}")
    if status.startswith("5") or status == "000":
        return None
    try:
        body = json.loads(text)
        note = body["current"]["note"] or ""
    except (ValueError, KeyError, TypeError):
        raise Blocked(f"unexpected page, HTTP {status}: {text[:300]}")
    several = status == "300" and body["current"].get("hasQueue") == "many"  # several підчерги
    unknown = status == "400" and no_queue(body)
    if status == "200" or several or unknown or (status == "404" and NOT_FOUND in note):
        return {"status": int(status), "body": body}
    raise Blocked(f"unexpected answer, HTTP {status}: {text[:300]}")


def no_queue(body):
    """The form's «no queue known for this address»: that note, no queue, no schedule."""
    current = body["current"]
    return (current.get("note") == NO_QUEUE and current.get("queue") == "" == current.get("subQueue")
            and "hasQueue" not in current and body.get("schedule") == [])


class Form:
    def __init__(self, folder, online=False):
        self.folder, self.online, self.asked, self._last = folder, online, 0, 0.0
        folder.mkdir(parents=True, exist_ok=True)

    def answer(self, address):
        """{"status": 200 | 300 | 400 | 404, "body": the form's JSON} for «settlement,street,house»."""
        name = hashlib.sha1(address.encode("utf-8")).hexdigest()[:16]
        path = self.folder / f"{name}.json"
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))["answer"]
            except ValueError:
                pass  # cut off while being written: ask again
        if not self.online:
            raise Missing(address)
        answer = self._ask(address)
        kept = {"address": address, "asked_at": time.strftime("%Y-%m-%d %H:%M:%S"), "answer": answer}
        path.write_text(json.dumps(kept, ensure_ascii=False), encoding="utf-8")
        return answer

    def _ask(self, address, tries=3):
        for attempt in range(tries):
            time.sleep(max(0.0, self._last + PAUSE - time.monotonic()))
            done = subprocess.run(
                ["curl", "-s", "-m", "30", "-w", "\n%{http_code}", "--data", body_of(address), URL],
                capture_output=True)
            self._last = time.monotonic()
            self.asked += 1
            text, _, status = done.stdout.decode("utf-8", "replace").rpartition("\n")
            answer = judge(status.strip() or "000", text)
            if done.returncode == 0 and answer:
                return answer
            time.sleep(30 * (attempt + 1))  # a dropped line or a server fault: wait, do not hurry
        raise Blocked(f"{tries} failed requests: curl {done.returncode}, HTTP {status}")
