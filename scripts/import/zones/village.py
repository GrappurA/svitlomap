"""Zones of a village, computed on their own so that Lviv's do not change."""
from shapely.geometry import LineString

from zones.absorb import absorb
from zones.assign import block_totals
from zones.borders import border_lines
from zones.network import city_blocks, road_lines
from zones.output import area_features, border_features
from zones.shares import winner
from zones.split import split_blocks


def village_lines(data, projection):
    """Roads plus the boundary: houses at the edge of the village have no road behind them, and
    without a closing line they would be in no block."""
    rings = [LineString([projection.forward(lon, lat) for lon, lat in ring])
             for ring in data["boundary"]]
    return road_lines(data["roads"], projection) + rings


def zone_features(lines, buildings, projection):
    """Zone and border features for the ground around the buildings."""
    blocks = city_blocks(lines)
    totals, outside = block_totals(blocks, buildings)
    labels = absorb(blocks, totals, [winner(t) for t in totals])
    pieces, piece_labels, _ = split_blocks(blocks, totals, labels, buildings)
    return (area_features(pieces, piece_labels, projection)
            + border_features(border_lines(pieces, piece_labels), projection)), outside
