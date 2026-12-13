# Running it locally

From the project root. Inputs live in `data/` (gitignored).

## Setup
    npm install
    python -m venv .venv
    ./.venv/Scripts/python -m pip install -r scripts/import/requirements.txt

## Checks
    npm test
    npm run typecheck
    ./.venv/Scripts/python -m unittest discover -s scripts/import -p "test_*.py" -t scripts/import

## Import data
Run in this order: places take their subqueues from the buildings the address import writes.
Outputs: `data/seed/*.sql` and `data/out/` (`buildings.geojson`, `streets.json`, `places.json`).

    ./.venv/Scripts/python -I -X utf8 scripts/import/addresses/run.py    # --reparse re-reads the PDF
    ./.venv/Scripts/python -I -X utf8 scripts/import/places/run.py

## Load the local database (in `apps/worker`)
    npx wrangler d1 execute svitlomap --local --file=schema.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/addresses.sql
    npx wrangler d1 execute svitlomap --local --file=../../data/seed/places.sql

## Run the Worker
The Worker serves the built web app, so build it first (and again after an import):

    npm run build -w @svitlomap/web
    npm run dev -w @svitlomap/worker

Fetch the schedule once: `/__scheduled?cron=*/10+*+*+*+*`. Then `/api/streets?q=`,
`/api/address?street=<id>&house=<n>`, `/api/places?bbox=minLon,minLat,maxLon,maxLat`.
