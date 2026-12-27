# Plan: the spare laptop feeds Вінниця's outages (draft, not approved)

Goal: move the fetcher off the main PC to the spare laptop, on its current Windows. Debian can come later or never.
Laptop: Celeron 1007U (64-bit chip), 3.5 GB RAM. Not known yet: Windows version, 32 or 64-bit, disk.

## Why this is enough
- The fetcher is one small Node script with no browser. Bundled with esbuild it is one 15 KB file; on 2026-12-28 that file read VOE from the main PC (34 rows, `--check`, nothing sent).
- So the laptop needs Node, that file, the key and one scheduled task. No git, repo or `npm install`.
- It must stay on the home connection: VOE refuses the Worker and GitHub's runners.

## Steps
1. **Main PC (Claude):** build the folder `svitlo-fetcher` with `fetch.mjs`, `run.cmd` (writes a log), `install.ps1` and `README.txt`. No key inside.
2. **User:** copy the folder to `C:\svitlo-fetcher` on the laptop by USB, with `scripts/outages/.env` (the secret key) next to `fetch.mjs`. Not by chat or email.
3. **User:** install Node LTS from nodejs.org. 64-bit Windows 10 or 11: Node 24. 32-bit Windows: Node 22 x86, as Node 24 has no 32-bit Windows build.
4. **Laptop:** `node fetch.mjs --check` must print a row count. If VOE refuses, stop here.
5. **Laptop:** run `install.ps1` as administrator. It makes one task: start with Windows without sign-in, no 3-day time limit, keep running on battery, restart after a crash.
   It also turns off sleep and the lid-close action, both on mains and on battery.
6. **Test:** restart the laptop, do not sign in, wait 10 minutes, read the log.
7. **Main PC, after the test passes:** disable the task «Vinnytsia outages» (not delete, so it is the spare).

## Limits
- Windows Update can restart the laptop; the task starts again by itself.
- In an outage the laptop has its battery, but the router needs backup power too. The app hides this data an hour after the last round.
- Nobody is told when the fetcher goes quiet. An email alert is a separate piece of work.

## Rollback
Enable the task on the main PC, disable the one on the laptop.
