import unittest

from citylist.colour import colour
from citylist.plans import street_plans
from citylist.seed import build, seed_sql, spellings_of
from citylist.settlements import outlines, place_by_id
from oeif.parse import Row


def row(settlement, street, houses, subqueue):
    return Row(subqueue, "Р", settlement, street, houses)


def building(number, lon, tags):
    points = [(lon, 0.0), (lon + 0.001, 0.0), (lon + 0.001, 0.001), (lon, 0.001), (lon, 0.0)]
    return {"id": number, "tags": tags, "geometry": [{"lon": x, "lat": y} for x, y in points]}


def square(west, east):
    return [[[west, -1], [east, -1], [east, 1], [west, 1], [west, -1]]]


BOUNDS = {"Місто": square(0, 1), "Село": square(1, 2)}


def tags(number):
    return {"addr:street": "Садова вулиця", "addr:housenumber": number}


class City(unittest.TestCase):
    def setUp(self):
        elements = [building(1, 0.1, tags("1")), building(2, 0.2, tags("2")),
                    building(3, 1.1, tags("1")), building(4, 0.3, tags("9")),
                    building(5, 0.4, {})]
        node = {"lon": 0.4005, "lat": 0.0005, "tags": tags("3")}
        self.items = outlines(elements, BOUNDS, [node])
        self.names = spellings_of(self.items)
        rows = {"Місто": [row("Місто", "Садова", "1, 2, 3", "1.1"), row("Місто", "Садова", "2", "2.1"),
                          row("Місто", "Садова", "", "3.1"), row("Місто", "Нема", "5", "4.1")],
                "Село": [row("Село", "Садова", "1", "5.1")]}
        plans = {s: street_plans(r, self.names[s]) for s, r in rows.items()}
        self.matched = {s: p[0] for s, p in plans.items()}
        self.unmatched = {s: p[1] for s, p in plans.items()}
        self.features, self.points, self.cov = colour(self.items, self.matched)

    def test_each_settlement_uses_its_own_rows(self):
        found = [f["properties"].get("q") for f in self.features]
        self.assertEqual(found, [["1.1"], ["1.1", "2.1"], ["5.1"], None, ["1.1"]])

    def test_hand_placing_fills_only_a_missing_settlement(self):
        items = outlines([building(1, 0.1, tags("1")), building(2, 5.0, tags("2")),
                          building(3, 6.0, tags("3"))], {**BOUNDS, "Хутір": []})
        placed = place_by_id(items, {1: "Хутір", 2: "Хутір"})
        self.assertEqual([i[2] for i in items], ["Місто", None, None])
        self.assertEqual([i[2] for i in placed], ["Місто", "Хутір", None])

    def test_counts(self):
        total = self.cov.total
        self.assertEqual((total.one, total.several, total.no_house), (3, 1, 1))

    def test_seed_keeps_unmapped_streets_and_marks_villages(self):
        entries, rows = build(self.matched, self.unmatched, self.points, self.names, "Місто",
                              400_000_001)
        self.assertEqual(sorted(e["name"] for e in entries), ["Нема", "Садова", "Садова (Село)"])
        self.assertTrue(all(400_000_001 <= e["id"] < 500_000_000 for e in entries))
        sql = seed_sql("c", "-- x\n", entries, rows)
        self.assertIn("DELETE FROM houses WHERE city = 'c';", sql)
        self.assertEqual(len(rows), 6)


if __name__ == "__main__":
    unittest.main()
