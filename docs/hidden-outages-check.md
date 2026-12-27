# Hidden outages: what to check for every city

**Why.** Our hours cover only the hourly schedule (ГПВ). On 2026-12-26 Вінниця's company listed 11 emergency outages begun that day while
the app showed none. This file is the check that finds such gaps, and its result per city.

## When
- **Planning a new city:** before the plan is shown to the user. The plan must hold the table below, filled in for that city.
- **Existing city:** when its company changes its site, or its hours source changes.

## What to look for
| Type | What it is |
|---|---|
| ГПВ | Hourly schedule by підчерга. What the app shows |
| ГАВ, СГАВ | Emergency schedules ordered by Укренерго, at once and without fixed hours. **Own groups, not the ГПВ підчерга** |
| Аварійні | Breakdowns, by address |
| Планові | Repairs, by address, usually known days ahead |
| Мережеві обмеження | Limits of the local network, by address (seen in Хмельницька область) |
| ГОП | Power limits by черга; Полтава's text exempts some businesses. Whether homes are ever cut by it: not known |
| АЧР, САВН | Automatic switch-offs. Cannot be known ahead, at most reported afterwards |
| Temporary change of підчерга | Repairs move houses to another line, so their stored підчерга is wrong for a while |
| Changed or cancelled ГПВ, unpublished day | See [unpublished-hours-plan.md](unpublished-hours-plan.md) |

## How to check
1. Read `robots.txt`. Do not open banned paths, and do not get around bot checks or logins.
2. Open the company's main page, its «Відключення» pages and its outage map or search. Read the page's own scripts: they name the feeds and types.
3. For **each** type write: address (URL), by house or by group, start and end times, how old rows behave.
4. **An empty answer proves nothing.** Ask another district or day until a real row is seen. If none is, write «not proven».
5. Read the company's Telegram channel back to the start of the season (`t.me/s/<channel>`). It names ГАВ, big repairs and підчерга changes that the site may not keep.
   Compare one such outage with our hours source for that day. List Viber and the company's app too.
6. Test from the **deployed** Worker before building. Вінниця gave 200 to this PC and to a test Worker, but 403 to the live one.
7. Every type ends as one of: **shown in the app**, **to build**, **cannot be read (why)**, **not published**, **not proven**. No blank cells.
8. If a type exists and the app will not show it, tell the user before the city goes public.

## Result, 2026-12-26 evening (this PC and a Cloudflare preview; nothing built in the app)
**Later the same evening, real hidden outages and a deployed test for Львів, Полтава, Хмельницький: [hidden-outages-found.md](hidden-outages-found.md). It is newer than this part.**
Вінниця is left out: [vinnytsia-outages-plan.md](../.claude/worktrees/vinnytsia-outages/docs/vinnytsia-outages-plan.md) (on its branch).
**None of the five cities shows anything but ГПВ today.**

| City | By address: emergency, repairs | ГАВ / СГАВ | From Cloudflare | Verdict |
|---|---|---|---|---|
| Львів (public) | **Feed exists**, 0 rows now | **Groups per house exist** | 200 | To build, after rows are seen again |
| Івано-Франківськ (public) | List exists, **banned by `robots.txt`** | Group lists exist, no live feed found | Not tried (banned) | Cannot be read; ask the company |
| Хмельницький (hidden) | **Both feeds work**, city had 0 rows | Own queue in the company's form | 200, full rows | **To build, the readiest** |
| Полтава (hidden) | **Feed works**, 1 old row | **In the same feed**, plus a notices feed | **No answer (timeout)** | Cannot be read by the Worker; ask the company |
| Чернівці (on hold) | None found | None found | 200 (hours page) | Not proven: the site is in limited mode |

### Test from Cloudflare
`wrangler dev --remote` (Vienna, the app's own user agent), 2 runs. Львів and Хмельницький gave the same answers as this PC. Полтава timed out in both, and in a third run
even for its start page and `robots.txt`, while this PC got the list in 0.3 s just before and after. **A preview is not the live Worker:** Вінниця passed such a test and then
refused the live one with 403. So 200 here is needed, but not enough.

### Львів (LOE)
- `power-api.loe.lviv.ua/api/pw_accidents?page=1&otg.id=&city.id=693&street.id=`: street, houses, start, expected return, reason. It had 10 Lviv rows on
  2026-12-15 ([data-sources.md](data-sources.md)); today 0, and 0 for the whole region, asked three ways. Whether it is really empty or broken is not known.
- `pw_accounts` gives each house `chergGav` and `chergSgav` beside `chergGpv`. In our saved lookups (7,994 records, a sample, not the city):
  ГАВ «Не входить» 1,617, «Інший ОСР ГАВ» 80, the rest in a ГАВ group; СГАВ: 853 in groups 1-3, 7,141 «Не входить».
- Where LOE announces that a ГАВ group is off now: not found, and nothing in the two latest posts of its Telegram `t.me/lvivoblenergo` (23 and 24.12). Bulk lookups are blocked by a bot check, as before.

### Івано-Франківськ (Прикарпаттяобленерго)
- «Немає світла» is `oe.if.ua/uk/shutdowns_table`. `robots.txt` bans `*/shutdowns_table`, so it was not opened. The site's script knows types `planned` and `emergency`.
- `oe.if.ua/uk/emergency_shutdowns` is allowed, but had no outage text in it.
- The hours feed (`be-svitlo.oe.if.ua`) carries ГПВ only. Its page explains ГАВ and СГАВ in words and shows no data for them.
- «Графіки аварійних вимкнень з 01.10.2026 по 01.04.2027» (10 черги) are on the page we took the підчерги from; not used today.

### Хмельницький (Хмельницькобленерго)
- `POST hoe.com.ua/shutdown/eventlist`, `TypeId` 1 emergency or 2 planned, `RemId` 21 for the city, `DateRange`, `PageNumber`. No bot check; `robots.txt` is a 404.
- Rows: town, streets with house numbers, kind of work, created, start, expected return.
- Proven by other districts: Кам'янець-Подільський had 84 «Аварійні» rows, Шепетівка had «Мережеві обмеження» for Полонне, 19:00-23:30.
- Planned list proven too: Городок 5 rows, Шепетівка 4, Старокостянтинів 1, all for 27.12 09:00-17:00, some entered 9 days ahead.
- The city had none in either list. `DateRange` changed nothing: a period ending 26.12 also gave the rows of 27.12.
- Answers can be big: 630 KB for Кам'янець-Подільський. No page numbers were seen in any answer.

### Полтава (Полтаваобленерго)
- `POST poe.pl.ua/customs/disconnection-gavapi.php`, `disconngav={"filialid":"23","date_in":"26-12-2026"}`; 23 is the city's branch, 31 the district. `robots.txt` allows it.
  Rows: start, end, town with streets and houses, kind.
- One row: 3 houses on вул. Автобазівська, **ГАВ**, 23.12 08:47-10:47. Five branches were asked for seven days (19-28.12): this was the only row, and only for today's date. So past days cannot be asked, and old rows stay.
- `POST poe.pl.ua/customs/unloading-info.php`, `seldate={"date_in":"26-12-2026"}`: region-wide notices. Types: 1 ГАВ, 2 СГАВ, 3 АЧР, 4 ГПВ, 5 ГОП. Only ГОП was seen (15, 22, 26, 27.12).

### Чернівці (Чернівціобленерго)
- The site says it works in a limited mode. `/shutdowns/` has only the hourly schedule, `/shutdowns-search/` only groups.
- `status.oblenergo.cv.ua` was down (521), tried three times. The Telegram channel `t.me/oe_cv_ua`, 20-26.12, had only hourly schedules and «без обмежень» posts. The eSvitlo app was not checked.
  Check again before the city resumes.

## Not checked
Request limits; terms of use; Viber and the companies' bots; days with heavy emergencies.
