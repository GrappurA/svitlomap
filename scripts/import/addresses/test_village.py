import sqlite3
import unittest

from addresses.catalog import build_catalog, street_id
from addresses.streets import key_of
from addresses.village import (
    REPORT_POINT_M, build_villages, report_points, village_seed,
)
from common.villages import Village
from places.dedupe import metres

VILLAGE = Village("Оброшине", "x", 1, "4.2")
ROWS = [
    ["1.1", "Львів", "Шевченка Т.", "1"],
    ["4.1", "Оброшине", "Шевченка Т.", "1, 3"],
    ["6.1", "Оброшине", "Шевченка Т.", "гараж"],
]
BOUNDARY = [[[23.80, 49.70], [23.90, 49.70], [23.90, 49.80], [23.80, 49.80], [23.80, 49.70]]]


def house(number, lon, lat, tags=None):
    corners = [(0, 0), (1e-4, 0), (1e-4, 1e-4), (0, 1e-4), (0, 0)]
    return {"id": number, "tags": {"building": "yes", **(tags or {})},
            "geometry": [{"lon": lon + x, "lat": lat + y} for x, y in corners]}


DATA = {"boundary": BOUNDARY, "buildings": [
    house(1, 23.85, 49.75, {"addr:street": "вулиця Тараса Шевченка", "addr:housenumber": "3"}),
    house(2, 23.86, 49.75),
    house(3, 23.95, 49.75),   # outside
]}


class VillageTest(unittest.TestCase):
    def test_same_street_name_in_lviv_and_the_village(self):
        lviv = build_catalog(ROWS).ordered()[0]
        [result] = build_villages(ROWS, [(VILLAGE, DATA)])
        street = result.streets[0]
        self.assertEqual(lviv.id, street_id(key_of("Шевченка Т.")))
        self.assertEqual(lviv.id, 154667866)   # saved addresses hold it: it must never change
        self.assertNotEqual(street.id, lviv.id)
        self.assertEqual((lviv.name, street.name), ("Шевченка Т.", "Шевченка Т. (Оброшине)"))
        self.assertEqual(street.search(), "оброшине тараса шевченка")
        self.assertEqual(sorted(lviv.houses), ["1"])

    def test_outlines_inside_take_the_village_subqueue(self):
        [result] = build_villages(ROWS, [(VILLAGE, DATA)])
        self.assertEqual([(f["id"], f["properties"]) for f in result.features],
                         [(1, {"q": ["4.2"]}), (2, {"q": ["4.2"]})])
        self.assertEqual(result.printed, "4.1")
        self.assertEqual({q for s in result.streets for h in s.houses.values()
                          for q in h["subqueues"]}, {"4.2"})
        self.assertEqual(list(result.points), [(key_of("Шевченка Т."), "3")])
        self.assertEqual(len(result.reports), 1)   # the numbered house has its own point

    def test_several_subqueues_stop_the_import(self):
        rows = ROWS + [["5.1", "Оброшине", "Нова", "7"]]
        with self.assertRaises(SystemExit):
            build_villages(rows, [(VILLAGE, DATA)])

    def test_every_outline_has_a_report_point_near(self):
        rings = [[[23.85 + i * 2e-4, 49.75], [23.8501 + i * 2e-4, 49.7501], [23.85 + i * 2e-4, 49.7501],
                  [23.85 + i * 2e-4, 49.75]] for i in range(30)]
        points = report_points(rings, [])
        self.assertLess(len(points), len(rings))
        for ring in rings:
            middle = (ring[0][0] + 5e-5, 49.75005)
            self.assertLessEqual(min(metres(middle, (lon, lat)) for lat, lon in points),
                                 REPORT_POINT_M + 1)   # rounding to 5 digits

    def test_seed_replaces_only_the_village(self):
        db = sqlite3.connect(":memory:")
        db.executescript("CREATE TABLE streets (id INTEGER PRIMARY KEY, name, type, search,"
                         " city TEXT NOT NULL DEFAULT 'lviv');"
                         "CREATE TABLE houses (street_id, house, house_key, subqueue, lat, lon,"
                         " city TEXT NOT NULL DEFAULT 'lviv',"
                         " PRIMARY KEY (street_id, house_key, subqueue));"
                         "INSERT INTO streets (id, name, type, search, city)"
                         " VALUES (7, 'Львівська', 'вулиця', 'львівська', 'lviv');"
                         "INSERT INTO houses (street_id, house, house_key, subqueue, lat, lon, city)"
                         " VALUES (7, '1', '1', '1.1', NULL, NULL, 'lviv');")
        _, replace = village_seed(build_villages(ROWS, [(VILLAGE, DATA)]))
        db.executescript(replace)
        db.executescript(replace)   # loading it twice changes nothing
        count = lambda table: db.execute(f"SELECT count(*) FROM {table}").fetchone()[0]
        self.assertEqual((count("streets"), count("houses")), (2, 1 + 2 + 1))


if __name__ == "__main__":
    unittest.main()
