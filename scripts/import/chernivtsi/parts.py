"""The seed in two files: the free plan allows 100,000 row writes a day, and a house takes about 3.

Part 1 clears the city and holds every street and the houses with a position (map, search, alerts);
part 2 adds the houses without one, on another day. Pure logic.
"""
from citylist.seed import seed_sql
from common.sql import insert_statements
from vinnytsia.seed import HOUSE_COLUMNS


def split_seed(city, header, entries, rows):
    placed = [r for r in rows if r[4] is not None]
    rest = [r for r in rows if r[4] is None]
    return (seed_sql(city, header, entries, placed),
            header + "-- After part 1, once.\n"
            + "".join(insert_statements("houses", HOUSE_COLUMNS, [(*r, city) for r in rest])))
