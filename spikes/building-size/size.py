"""Phase 0 spike: how big are Lviv building outlines as a web map layer?

Usage: python -I size.py <buildings.json from Overpass>
"""
import gzip
import json
import sys


def main():
    elements = json.load(open(sys.argv[1], encoding="utf-8"))["elements"]
    features = []
    for element in elements:
        ring = [[round(p["lon"], 5), round(p["lat"], 5)] for p in element.get("geometry", [])]
        if len(ring) < 4:
            continue
        features.append({
            "type": "Feature",
            "id": element["id"],
            "properties": {"q": "3.1"},
            "geometry": {"type": "Polygon", "coordinates": [ring]},
        })
    data = json.dumps({"type": "FeatureCollection", "features": features},
                      separators=(",", ":")).encode()
    print(f"features: {len(features)}")
    print(f"GeoJSON: {len(data) / 2**20:.1f} MiB, gzipped: {len(gzip.compress(data)) / 2**20:.1f} MiB")


if __name__ == "__main__":
    main()
