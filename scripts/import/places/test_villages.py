import sqlite3
import unittest

from places.villages import clear_sql, village_places

BOUNDARY = [[[23.80, 49.70], [23.90, 49.70], [23.90, 49.80], [23.80, 49.80], [23.80, 49.70]]]


def node(number, name, lon):
    return {"type": "node", "id": number, "lat": 49.75, "lon": lon,
            "tags": {"amenity": "cafe", "name": name}}


class VillagePlacesTest(unittest.TestCase):
    def test_only_inside_and_no_doubles(self):
        row = {"id": "o", "name": "Козачок", "category": "cafe", "leaf": "cafe",
               "confidence": 0.9, "operating_status": None, "lon": 23.8501, "lat": 49.75}
        data = {"boundary": BOUNDARY, "places": [node(1, "Козачок", 23.85), node(2, "Інше", 23.95)],
                "overture": [row, {**row, "id": "p", "name": "Журавлі", "lon": 23.87}]}
        places, _ = village_places(data)
        self.assertEqual([p["id"] for p in places], ["osm:node/1", "overture:p"])

    def test_clears_only_the_village_box(self):
        db = sqlite3.connect(":memory:")
        db.executescript("CREATE TABLE places (id, lat, lon);"
                         "INSERT INTO places VALUES ('lviv', 49.84, 24.03), ('here', 49.75, 23.85);")
        db.executescript(clear_sql([BOUNDARY]))
        self.assertEqual(db.execute("SELECT id FROM places").fetchall(), [("lviv",)])


if __name__ == "__main__":
    unittest.main()
