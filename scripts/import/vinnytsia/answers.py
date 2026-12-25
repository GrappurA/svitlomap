"""VOE's answers for single houses (data/vinnytsia/voe-answers.csv), added to the street plans. Pure logic.

A row counts when its `queue` holds підчерги («2.2», or «2.2;5.1» or «2.2,5.1» for a house on two). Rows without
one (not found, emergency outage, no answer) say nothing and are only counted. An answer is for its
own house, never for the rest of the street, and VOE's PDF wins where it lists the house.
"""
import csv
import re
from dataclasses import dataclass, field

from addresses.houses import key_of as house_key
from addresses.streets import key_of as street_key
from vinnytsia.city import StreetPlan

COLUMNS = {"city", "street", "house", "status", "queue"}
TOWN = "Вінниця"
_SUBQUEUE = re.compile(r"[1-6]\.[12]")


@dataclass
class Answers:
    houses: dict = field(default_factory=dict)    # (street key, house key) -> sorted subqueues
    rows: int = 0
    empty: int = 0                                # rows without a підчерга
    rejected: list = field(default_factory=list)  # (line number, reason)


def read_answers(lines):
    """Answers from the CSV's lines. Raises ValueError on a wrong header or contradicting rows."""
    reader = csv.DictReader(lines)
    lacking = COLUMNS - set(reader.fieldnames or ())
    if lacking:
        raise ValueError(f"answers file: no column {', '.join(sorted(lacking))}")
    answers = Answers()
    for row in reader:
        answers.rows += 1
        queue = (row["queue"] or "").strip()
        if not queue:
            answers.empty += 1
            continue
        house = house_key(row["house"] or "")
        subqueues = tuple(sorted(set(re.split(r"[;,]", queue))))
        if row["city"] != TOWN:
            answers.rejected.append((reader.line_num, f"town {row['city']}"))
        elif not (row["street"] or "").strip() or not house:
            answers.rejected.append((reader.line_num, f"address {row['street']} {row['house']}"))
        elif not all(_SUBQUEUE.fullmatch(q) for q in subqueues):
            answers.rejected.append((reader.line_num, f"підчерга {queue}"))
        else:
            slot = (street_key(row["street"]), house)
            if answers.houses.setdefault(slot, subqueues) != subqueues:
                raise ValueError(f"answers file, line {reader.line_num}: {row['street']} "
                                 f"{row['house']} is {queue}, earlier {answers.houses[slot]}")
    return answers


def add_answers(plans, answers, osm_keys):
    """Put the answers into plans, new streets included. Returns the report's lines.

    osm_keys: street keys of the city's OSM addresses; an answer on any other street is left out."""
    used, streets, differs, no_street = 0, 0, [], []
    for (street, house), subqueues in sorted(answers.houses.items()):
        name = f"{street[0]} {' '.join(street[1])} {house}"
        listed = plans[street].subqueues([house]) if street in plans else []
        if listed:
            if tuple(listed) != subqueues:
                differs.append(f"{name}: PDF {';'.join(listed)}, answer {';'.join(subqueues)}")
        elif street not in osm_keys:
            no_street.append(name)
        else:
            streets += street not in plans
            plans.setdefault(street, StreetPlan()).answers[house] = subqueues
            used += 1
    lines = [f"VOE answers: {answers.rows} rows, {answers.empty} without a підчерга, "
             f"{len(answers.rejected)} rejected; {len(answers.houses)} houses, {used} used, "
             f"{streets} new streets"]
    lines += [f"  rejected, line {number}: {reason}" for number, reason in answers.rejected]
    lines += [f"  differs, PDF kept: {text}" for text in differs]
    lines += [f"  street not in OSM: {name}" for name in no_street]
    return lines
