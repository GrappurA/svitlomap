"""Map OSM amenity values and Overture categories onto PlaceCategory."""

PLACE_CATEGORIES = ("cafe", "restaurant", "fast_food", "bar", "library")

_OVERTURE = {
    "restaurant": "restaurant",
    "cafe": "cafe",
    "coffee_shop": "cafe",
    "casual_eatery": "cafe",  # bakeries, dessert shops and the like
    "fast_food_restaurant": "fast_food",
    "bar": "bar",
    "lounge": "bar",
    "library": "library",
}
# More precise Overture types that do not fit their parent's mapping.
_OVERTURE_LEAF = {
    "gastropub": "bar",
    "tapas_bar": "bar",
    "diner": "restaurant",
    "bistro": "restaurant",
}

OVERTURE_CATEGORIES = tuple(_OVERTURE)


def from_osm(amenity):
    return amenity if amenity in PLACE_CATEGORIES else None


def from_overture(category, leaf=None):
    if category not in _OVERTURE:
        return None
    return _OVERTURE_LEAF.get(leaf, _OVERTURE[category])
