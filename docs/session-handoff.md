# Session handoff

Resumed on 2026-12-13; the PDF check is finished and the Worker probe passed.

Phase 0 (risk tests) was approved. Phase 1 is **not** approved.

## Done
- git initialised (no commits yet), docs written.
- LOE schedule, address match, places and building size checked: [data-sources.md](data-sources.md).
- Worker probe written. Locally it reads the schedule and builds a push message.
- LOE's live address lookup blocks bulk use with a bot check. Do not work around it.
- Found the alternative: LOE's published PDF address list, and an existing map (svitlolviv.org).

## PDF address list: parsed and checked
Results in [data-sources.md](data-sources.md). Rows are in `data/gpv_rows.json` (gitignored),
`pdfplumber` is in `.venv`. To repeat, from the project root:

    ./.venv/Scripts/python -I spikes/gpv-pdf/parse.py data/gpv.pdf data/gpv_rows.json
    ./.venv/Scripts/python -I spikes/gpv-pdf/check.py data/gpv_rows.json data/buildings.json data/loe-saved

Nothing is committed yet.

## Worker probe: all checks passed
Ran as `svitlomap-probe.nburov06.workers.dev` on the user's existing Cloudflare account (the one
with sparme.win). Confirmed 2026-12-13: LOE reachable, 3 ms CPU for the check, push shown in
Firefox (2 ms CPU to send), 14:30 scheduled run got 200 from both LOE endpoints.
Deleted on 2026-12-13 at the user's request; the code stays in `spikes/worker-probe`.

## Open with the user
Both Phase 0 questions are answered: see [decisions.md](decisions.md).
[phase-1-plan.md](phase-1-plan.md) is drafted and awaits approval. Do not build before that.

## Not verified
- LOE's permission for any reuse, including the PDF.
