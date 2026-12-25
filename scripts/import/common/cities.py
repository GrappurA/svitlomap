"""The cities beside Lviv whose places and zones are built the same way. Data only.

A new city is one entry. Its inputs are in data/<id>/ (osm-places.json, overture.parquet,
osm-roads.json), its outputs in data/out/<id>/ and data/seed/<id>_places.sql. The box decides
which places are the city's (the table has no city column), so boxes must not overlap.
"""
from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class City:
    box: tuple     # west, south, east, north
    centre: tuple  # lon, lat: the zones' projection; changing it moves every zone vertex
    # An empty sliver is filled from its neighbour only this close (m) to a coloured building, so
    # colour does not creep along a chain of them into ground with no data. None: no limit.
    fill_reach: Optional[float] = 100


CITIES = {
    "vinnytsia": City((28.365, 49.185, 28.595, 49.335), (28.47, 49.25), fill_reach=None),  # its zones were built before the limit
    "ivano-frankivsk": City((24.635, 48.855, 24.795, 48.975), (24.71, 48.92)),
    "khmelnytskyi": City((26.885, 49.355, 27.105, 49.475), (26.99, 49.42)),
    "poltava": City((34.42, 49.525, 34.67, 49.685), (34.55, 49.59)),
    "chernivtsi": City((25.80, 48.235, 26.05, 48.40), (25.94, 48.29)),
}


def inside_box(box, lat, lon):
    west, south, east, north = box
    return south <= lat <= north and west <= lon <= east


def box_sql(box):
    west, south, east, north = box
    return f"lat BETWEEN {south} AND {north} AND lon BETWEEN {west} AND {east}"
