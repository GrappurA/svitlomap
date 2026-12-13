"""Equirectangular projection around Lviv: lon/lat degrees <-> metres. Pure logic.

x grows east and y grows north, so the turn direction of a line survives the projection.
Works on plain numbers and on numpy arrays alike.
"""
import math

METRES_PER_DEGREE = 111_320


class Projection:
    def __init__(self, lon0=24.03, lat0=49.84):
        self.lon0, self.lat0 = lon0, lat0
        self.kx = METRES_PER_DEGREE * math.cos(math.radians(lat0))

    def forward(self, lon, lat):
        return (lon - self.lon0) * self.kx, (lat - self.lat0) * METRES_PER_DEGREE

    def inverse(self, x, y):
        return x / self.kx + self.lon0, y / METRES_PER_DEGREE + self.lat0
