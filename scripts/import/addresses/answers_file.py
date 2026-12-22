"""Read data/loe-answers: hand-picked answers from LOE's site and the raw records behind them.

answers.csv (the user's list), list.csv (docs/grey-houses/grey.csv as it was: the building ids),
streets.json and street-<id>.json (LOE's own answers).
"""
import csv
import json

from addresses.answers import check_answers, site_houses
from addresses.streets import key_of

# Rows known to be unusable. Any other refused row stops the import.
LEFT_OUT = {("Юрія Руфа", "35/2"): "house not on LOE's site"}

# Register street -> LOE's PDF street, for these answers only. Same street: 203 house numbers are
# under both Хмельницький names, 194 of them within 100 m; LOE has one Руфа street.
STREETS = {
    "вулиця Б. Хмельницького": "Богдана Хмельницького",
    "вулиця Ю. Руфа": "Юрія Руфа",
}


def with_answer_streets(street_of):
    """street_of plus STREETS; a street already matched keeps its match."""
    pairs = {name: key_of(loe) for name, loe in STREETS.items()}
    return {**street_of, **{n: k for n, k in pairs.items() if not street_of.get(n)}}


def _csv(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def _json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_answers(folder):
    """The accepted answers; [] if the folder has none."""
    if not (folder / "answers.csv").exists():
        return []
    names = {str(s["id"]): s["name"] for s in _json(folder / "streets.json")}
    houses = {path.stem.split("-", 1)[1]: site_houses(_json(path)["hydra:member"])
              for path in folder.glob("street-*.json")}
    accepted, refused = check_answers(_csv(folder / "answers.csv"), _csv(folder / "list.csv"),
                                      names, houses)
    if refused != LEFT_OUT:
        raise SystemExit(f"loe-answers: refused rows are not the known ones: {refused}")
    return accepted
