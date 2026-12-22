"""Download Overture places for a city's box into data/<city>/overture.parquet.

Run from the project root (needs a network, a few minutes):
    ./.venv/Scripts/python -I -X utf8 scripts/import/vinnytsia/fetch_overture.py [--city <id>] [--release 2026-11-18.0]
The city is Вінниця unless given; the ids and boxes are in common/cities.py.
Same release, route (DuckDB over Overture's public S3 files) and columns as the Lviv file
data/overture.parquet, which places/files.py reads.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "scripts" / "import"))  # -I leaves the import root off the path

from common.cities import CITIES  # noqa: E402

OVERTURE = "s3://overturemaps-us-west-2/release/{}/theme=places/type=place/*"
RELEASE = "2026-11-18.0"


def main(argv):
    import duckdb  # only installed in .venv

    release = argv[argv.index("--release") + 1] if "--release" in argv else RELEASE
    city = argv[argv.index("--city") + 1] if "--city" in argv else "vinnytsia"
    if city not in CITIES:
        raise SystemExit(f"unknown city {city}: one of {', '.join(CITIES)}")
    west, south, east, north = CITIES[city].box
    out = ROOT / "data" / city / "overture.parquet"
    db = duckdb.connect()
    db.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
    tmp = out.with_suffix(".part")
    db.execute(
        "COPY (SELECT id, names.primary AS name, basic_category AS category, "
        "taxonomy.hierarchy AS hierarchy, confidence, operating_status, "
        "bbox.xmin AS lon, bbox.ymin AS lat, sources[1].dataset AS source "
        "FROM read_parquet(?) WHERE bbox.xmin BETWEEN ? AND ? AND bbox.ymin BETWEEN ? AND ? "
        f"ORDER BY id) TO '{tmp.as_posix()}' (FORMAT parquet)",
        [OVERTURE.format(release), west, east, south, north])
    tmp.replace(out)
    count = db.execute("SELECT count(*) FROM read_parquet(?)", [str(out)]).fetchone()[0]
    print(f"wrote {out.relative_to(ROOT)}: {count} places (release {release})")


if __name__ == "__main__":
    main(sys.argv[1:])
