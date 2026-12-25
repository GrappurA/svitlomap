import sqlite3
import unittest

from addresses.export_live_gaps import only_gaps


def db(search="a", subqueue="1.1", lat=None, lon=None):
    base = sqlite3.connect(":memory:")
    base.execute("CREATE TABLE streets (id, name, type, search, city)")
    base.execute("CREATE TABLE houses (street_id, house_key, subqueue, house, lat, lon, city)")
    base.execute("INSERT INTO streets VALUES (1, 'A', 'вулиця', ?, 'lviv')", (search,))
    base.execute("INSERT INTO houses VALUES (1, '2', ?, '2', ?, ?, 'lviv')", (subqueue, lat, lon))
    return base


class OnlyGaps(unittest.TestCase):
    def test_filled_position_and_more_words_pass(self):
        only_gaps(db(), db(search="a b", lat=49.8, lon=24.0))

    def test_moved_position_stops(self):
        with self.assertRaises(ValueError):
            only_gaps(db(lat=49.8, lon=24.0), db(lat=49.9, lon=24.0))

    def test_lost_word_stops(self):
        with self.assertRaises(ValueError):
            only_gaps(db(search="a b"), db(search="a"))

    def test_other_subqueue_stops(self):
        with self.assertRaises(ValueError):
            only_gaps(db(), db(subqueue="1.2"))


if __name__ == "__main__":
    unittest.main()
