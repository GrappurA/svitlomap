# README plan (done 2026-12-20, `d434e35` on `main`)

A short `README.md` with pictures for the public repo <https://github.com/GrappurA/svitlomap>, which
has no README, description or website link today.

**Done when:** a visitor sees within one screen what SvitloMap is, how it looks and where to open it.

## Text
Ukrainian, because the app and its users are; one English sentence under the title. About 50 lines:
1. Picture `apps/web/public/share.png` (already in the repo), one-line description, link to
   <https://svitlomap.online>.
2. Three phone screenshots in a row, each with a caption.
3. What it does, 5 bullets: buildings with and without power, where to charge nearby, saved
   addresses, alerts, residents' reports. Works offline with the last known schedule.
4. How to use it, 3 steps, including adding it to the home screen. No account needed.
5. Where the data comes from, and that the app is unofficial: the schedule is ЛОЕ's, the map is
   © OpenStreetMap, and the colours show the schedule, not a measurement.
6. For developers: stack in one line, `npm install`, `npm test`, link to [running.md](running.md)
   and [architecture.md](architecture.md). Says that the import data is not in the repo.

Left out: Вінниця (hidden), the donation link, a licence section (the repo has no licence).

## Pictures
New folder `docs/pictures/`, WebP, under 200 KB each, 375 x 812 at double density:
| File | Shows |
|---|---|
| `map.webp` | Map with green, red and orange buildings |
| `charge.webp` | «Де зарядитись» list |
| `address.webp` | One address with its schedule for the day |

- Today has no outages, so the live map is all green. The pictures use a made-up schedule, and the
  README says «приклад графіка» under them.
- The position is set to Площа Ринок and the address is the Arsenal museum (Підвальна, 5): nobody's real location,
  saved address or device appears.
- Taken by a small script, `scripts/readme-pictures/`, in headless Edge on the live site. Only its own
  browser gets the made-up schedule; nothing is sent to the server. It can be re-run after a redesign.

## Steps
1. Write the script, take the pictures, look at each one.
2. Write `README.md`; check the links, the picture paths and each claim against the app.
3. Commit the README, pictures and script on a branch `readme` cut from `origin/main` (`32e70ef`).
   `ux-fixes` has three commits that are not pushed (feature 3 and docs), and they stay unpushed.
4. Push to `main` as a plain fast-forward, then open the page on GitHub and check the pictures load.
5. Merge `readme` into `ux-fixes`, so that the branches do not drift. Uncommitted Вінниця files stay as they are.
6. The user sets the repo's description and website on GitHub (`gh` is not installed). Suggested:
   «Мапа світла у Львові: де є світло і де зарядитись поруч», `https://svitlomap.online`.

No app code changes and no deploy. No subagents: the task is small.
