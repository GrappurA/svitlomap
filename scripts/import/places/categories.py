"""Map OSM amenity values and Overture categories onto PlaceCategory."""
import re

PLACE_CATEGORIES = ("cafe", "restaurant", "fast_food", "bar", "library")

_OVERTURE = {
    "restaurant": "restaurant",
    "cafe": "cafe",
    "coffee_shop": "cafe",
    "casual_eatery": "cafe",  # bakeries and the like; sweet shops are dropped below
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

# Shops to buy sweets or food to take away, not places to sit and charge.
_OVERTURE_SHOPS = {
    "candy_store", "dessert_shop", "chocolatier", "ice_cream_shop", "frozen_yogurt_shop",
    "cupcake_shop", "donut_shop", "delicatessen",
}
# Overture often files bakeries and cafes under the leaves above; the name gives them away.
_SEATED_NAME = re.compile(r"пекарн|кав['’]ярн|bakery|cafe|café|кафе")

OVERTURE_CATEGORIES = tuple(_OVERTURE)


def from_osm(amenity):
    return amenity if amenity in PLACE_CATEGORIES else None


def from_overture(category, leaf=None, name=""):
    if category not in _OVERTURE:
        return None
    if leaf in _OVERTURE_SHOPS and not _SEATED_NAME.search((name or "").lower()):
        return None
    return _OVERTURE_LEAF.get(leaf, _OVERTURE[category])
