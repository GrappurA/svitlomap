# Street search: find by street type and part of a word

**Status: BUILT with audit fixes 1-7 and 9, commit `1a2dfb8` (holds `7500644`) on `claude/street-search-fixes-2`; LIVE since 2026-12-23 as version `83806e3e-716c-402c-a2d9-0ac9e42c7251`. See «Result of fixes 1-7 and 9» at the end.**
User, 2026-12-23: «бульвар» finds nothing in Вінниця, «Свобо» finds «Свободи бульв.»; fix it and find a street by any part of type and name.

## Cause
`matchStreets` (`packages/shared/src/search.ts`) uses `streetKey`, made for comparing addresses. It throws away full type words («бульвар», «пров»)
and single letters, and the streets' `search` text holds no type. So a type alone leaves nothing to look for, and a half-typed or
shortened type («бул», «бульв.») is looked for in the names, where it is not. The app then says «Такої вулиці не знайдено».

## What fails now (current code, all six cities' `streets.json`)
| Typed | Now |
|---|---|
| Type alone: «бульвар», «площа», «провулок», «вулиця» | nothing, in every city |
| Type half typed or shortened: «бул», «бульв», «просп» half typed, «вули» | nothing, except names that start so |
| The name exactly as the app shows it, with «бульв.» | nothing: 2 streets in Вінниця, 7 in Полтава, 2 in Івано-Франківськ, also hidden Чернівці |
| First letter: «С» | nothing, so «not found» shows after the first key in every city |
| Second part of a double name: «Вольгемут», «Алейхема» | nothing |

While typing sampled names letter by letter, about a quarter of the steps showed «not found».

## Rules
1. Every typed word must start a word of the name **or of the street's type** («бульвар», «б-р», «проспект», «пр-т»...). So «бул», «бульв. св», «свободи бул» work.
2. Double names are searched by each part.
3. Single letters are left out as initials («Т. Шевченка»), unless nothing else is typed: then the last one is searched for.
4. Order: matches by name first, then with the type, then those that match only if the type is ignored. So «вулиця Свободи» still finds the boulevard.
5. At most 20 results, as now.

Only `search.ts` changes, with new tests. `streetKey`, the data files and the database stay as they are.

## Trial (a copy outside the project)
On a sample of streets in all six cities, in 31,938 typing steps nothing found today was lost, and empty lists fell from 7,863 steps to 7.
Those 7 are a lone quote mark or two single letters; rule 3's «last one» was added for the latter and is not tried yet.
«бульвар» in Вінниця gives «Марко Вовчок бульв.» and «Свободи бульв.».

## Steps
1. Чернівці is on hold (user, 2026-12-23), so nothing to wait for. Work in the worktree; the main folder holds uncommitted Чернівці code, never deploy from it.
2. Change `search.ts`; tests for each row above, the order, and that old results stay.
3. All tests, type check, build; the app at 375 px in Вінниця and Lviv.
4. Go live alone, before the Вінниця batch (user: search first, then the rows); no database writes. Rollback: `npx wrangler rollback <version before>`.

## Result, 2026-12-23
- Only `search.ts` changed in the app; 956 JS tests, 301 Python tests, type check and build pass.
- Added to the rules: a lone digit is left out like an initial («Зіркова 1 (…)» stays findable); a type that does not fit is also
  ignored the way `streetKey` does it («вулиця Про…»). Old and new on the real lists of five cities: nothing found before is lost,
  empty lists while typing fell to 1 step (a lone quote mark).
- Seen at 375 px in Вінниця and Lviv, on a local copy of the database. Lviv has no boulevard, so «бульвар» there says not found.
- House search: no fault found (spaces, dashes, Latin letters, slash parts work); tests added, no code change.
- Built data manifests equal the live ones in all five cities: a deploy changes only the app code.
- Open question for the user: the list shows the type twice («бульвар Свободи бульв.»).

(Replaced by the deploy at the end of this file.) Deploy, after a yes, from the worktree `.claude/worktrees/street-search-fix-d478c7`: `npm run build -w @svitlomap/web`, then
`npx wrangler deploy` in `apps/worker`. Rollback: `npx wrangler rollback 9d1aa0a2-e123-4419-adff-30eedf5402bc`.

## Audit of the other mishaps, 2026-12-23 (fixes 1-7 and 9 APPROVED, built in their own session; 8 left out; one deploy with `7500644`)
Run on every street (6 cities, with Чернівці) and every stored house. Counts are street names that type this way and are not found.

| # | Mishap | Size | Proposed fix |
|---|---|---|---|
| 1 | House number typed in the street field («Городоцька 15») | nearly every street, 2+ digit numbers | ignore it in the street search, carry it to the house field |
| 2 | «5.7», «5 7» in the house field answers for house 57 | 569 of 6,474 slash houses have such a twin | digit, separator, digit = slash («5.7», «5,7», «5 7», «5\7») |
| 3 | Вінниця village streets are listed but hold no house (live API returns []) | 45 of 387 | say the houses are not listed yet, at once |
| 4 | Apostrophe left out, or typed ´ " | all 88 such streets in five cities | ignore apostrophes on both sides |
| 5 | «1й» for «1-й»; en dash; «пр-кт», «бул-р», «майдан» | all «1-й» streets | read as the same |
| 6 | «№5», «буд. 5», «5,» in the house field | any house | drop the extra marks |
| 7 | Russian keyboard («Свободы», «Академика», «Алее»), Latin i | every street with і, є, ї | looser letters, only when nothing is found |
| 8 | Nominative surname («Франко», «Винниченко») | all «-нко» streets | looser ending, only when nothing is found (debatable) |
| 9 | Type shown twice («проспект Свободи. просп.») | all names with пров./просп./бульв./пл. | drop the repeat in the shown title |

Fine: every full name is found within the 20 shown (2 Чернівці «2-й», «3-й» aside), no two streets look the same, stored house keys match the app's.
Not checkable: old street names (no data). Чернівці adds the type «завулок»: add it to `TYPE_SPELLINGS` when merging (the type check fails until then).

## Brief for the session that builds fixes 1-7 and 9
Start a worktree from the local branch `claude/street-search-fix-d478c7` (it has `7500644`, the new `search.ts`). Keep its tests passing.

Notes on the fixes above:
- 1: carry the number into the house field. Names with numbers («20 Березня», «1 Травня», «1-й», «Зіркова 1 (…)», «5 лінія») must still be found.
- 2: only digit, separator, digit becomes a slash («9 а» stays 9-А, «1-3» stays a range), for suggestions and the lookup.
- 3: an empty house list is not a failed request; keep the manual підчерга choice reachable.
- 7: only when the normal search finds nothing.
- 9: in `streetTitle` (`apps/web/src/features/search/address-text.ts`); check saved labels and names with numbers or a village.

Rules: do not change `streetKey` / `houseKey`; no data or database changes; do not copy Чернівці code; never deploy from or edit the main folder
(except these two docs); do not push.

Setup: `npm ci` in the worktree (do not link the main `node_modules`); copy `data/out/` without `chernivtsi`; `mkdir -p apps/web/public/data`
before the web build; copy `apps/worker/.wrangler/state/v3/d1` and run `npx wrangler dev --port <free>` in `apps/worker`.
Python: the main folder's `.venv`.

Done: each fix tested; all tests, type check, build; the app at 375 px in Вінниця and Lviv; built data manifests equal to the live ones; docs updated.
Then ask the user before any deploy (these plus `7500644`). Rollback: `npx wrangler rollback 9d1aa0a2-e123-4419-adff-30eedf5402bc`, after
confirming it is still the live version.

## Result of fixes 1-7 and 9, 2026-12-23
Commit `1a2dfb8`, branch `claude/street-search-fixes-2`, worktree `.claude/worktrees/street-search-fixes-2`. App code only; live, not pushed.
- Where: `packages/shared/src/house-in-query.ts` (1), `search-text.ts` (4, 5, 7), `search.ts`; in `apps/web/src/features/search/`:
  `house-input.ts` (2, 6), `houses-api.ts` + `lookup-rules.ts` + `AddressPicker.tsx` (3), `address-text.ts` (9).
- Choices made: the carried number only fills the house field, the user still taps «Знайти»; «майдан» means площа from 4 letters on;
  fix 9 drops full type words too («шосе Барське шосе»); addresses saved earlier keep their old text; «№» alone says «Перевірте номер будинку».
- Checks: 1,043 JS tests, 301 Python tests, type check, build; data manifests equal the live ones in all five cities; seen at 375 px in
  Вінниця and Lviv on a local database copy (older: it has no Оброшине houses, the live one does).
- Old and new search on a sample of streets in five cities, 18,715 typing steps: 2 lost some results, both «В'» in Полтава (the next letter
  brings them back). All 4,452 different stored house numbers still read the same; all 8,520 slash variants tried read as the slash number.
- Known limits: Полтава lists «Штурмового Загону Один» twice in its data, the two now look the same; a house with «й» («13-Й», 3 in all)
  is not taken from the street field; 3 odd Хмельницький names ending in a number carry nothing.

**Deployed 2026-12-23 as `83806e3e-716c-402c-a2d9-0ac9e42c7251`, from that worktree** (`dist` is built; rebuild if anything changed: `npm run build -w @svitlomap/web`): `npx wrangler deploy` in
`apps/worker`. Checked 2026-12-23 22:19: `9d1aa0a2-e123-4419-adff-30eedf5402bc` was live before. Rollback: `npx wrangler rollback 9d1aa0a2-e123-4419-adff-30eedf5402bc`.
