# Hidden outages found: Львів, Полтава, Хмельницький (2026-12-26)

Real outages the app did not show, and where to read them. Checklist and other cities: [hidden-outages-check.md](hidden-outages-check.md). Nothing is built in the app.

## Review of both logs, 2026-12-27 21:45 (final)
Both are finished. PC log: 95 rounds, 26.12 21:50 to 27.12 21:43, every request got 200. Worker log: all 50 runs, to 21:23, saved as `data/hidden-outages/worker-final.json`. No day with ГАВ fell inside.
After 18:10 nothing new for the cities themselves: only villages near Хмельницький and places in the Львів region.

| City | Seen in the logs | In the app |
|---|---|---|
| Львів | **27.12: 65 houses on 11 streets**, all emergency: 07:30 (58 houses) and Городоцька 134-150 at 10:16 (7) | Live since 27.12 about 11:05, after these outages |
| Оброшине | 23 streets, «Оперативні перемикання», 10:38-11:00 | Same feed, live since then |
| Хмельницький | City: no emergency row; 4 planned rows for 28.12 09:00-17:00. Emergency rows were all outside its громада | Live, the works of 28.12 are in `/api/outages` |
| Полтава | **вул. Докучаєва 1/7, 3, 3G: emergency, 26.12 21:04 to 27.12 12:04.** Розсошенці, Полтавська 1, 3: planned, 27.12 09:15-17:00 | **Not shown.** The app has only the ГАВ banner there |

- **The deployed Worker reads** Львів, Хмельницький and the three Telegram channels: 200 every time, same lists as this PC. **Полтава's site timed out in every run**, while this PC got 200 in all 95 rounds.
- **Львів's empty list is mostly real:** it fills and empties during the day. But the region's list was empty once at 17:08, between two reads with 48 rows.
  The app takes an empty list as «no outages», so such a gap in the city's list would hide real ones for about 10 minutes. Not seen for the city itself.
- Полтава's notices held only ГОП, no ГАВ. Its list also dropped and returned an old row (23.12) several times, so old rows must be filtered by their end time.
- **Proposed, not approved:** read Полтава's list with the Вінниця fetcher (this PC now, the phone later), since only a home connection gets an answer.
- **Left:** delete the Worker `outage-source-check` (needs the user's yes).

## Proof
| City | Outage | What our hours source had |
|---|---|---|
| Полтава | **23.12, 08:40-10:10, ГАВ groups 1-5**, whole region. The company's list names 3 houses on вул. Автобазівська | No підчерга off before 10:00 (Світлобот's file of 08:41) |
| Хмельницький | **21.12, about 11:00-20:00, urgent repairs: the north of the city** (Заріччя, Озерна, Лезневе, Виставка) | Usual hours, unchanged that day; every підчерга had power for part of that time |
| Львів | **20.11, announced 07:44: ГАВ** in the city and region; ГПВ announced an hour later. **15.12: 10 outages by address**, the 3 read were repairs | Before the app had hours for 20.11; the 15.12 rows are not in the hourly schedule |

**Полтава, October to December:** 29 ГАВ and 6 СГАВ notices on **26 days** (17 of them in November; December: 4, 8, 9, 10, 23). They cover the region; which city houses
were off is not in them. On 09.12 the company said its published hours «do not apply» while ГАВ ran. End times of 23:59 in the notices are not real ends; Telegram has them.

**A second hidden thing: the підчерга itself can change for a while.** Repairs move houses to another line: Львів said so on 09.12, Хмельницький on 20.11,
Полтава for Кременчук on 23.12 (some addresses of 5.2 go by 1.2 from 24.12). Our stored підчерга is then wrong.

## Where to read them
| City | Source | Deployed Worker |
|---|---|---|
| Хмельницький | `hoe.com.ua/shutdown/eventlist`, emergency and planned, by house | **Yes**, full lists of two other districts |
| Хмельницький | `t.me/s/khmelnytskoblenergo`, big repairs in words, by neighbourhood | **Yes** |
| Львів | `power-api.loe.lviv.ua/api/pw_accidents`, by house. Kinds: planned, emergency, switching, possible emergency, ГАВ, ГПВ, СГАВ | **Yes**, but 0 rows. Its last sync was 21:35 the same evening, so it is being updated; why it is empty is not known |
| Львів | `t.me/s/lvivoblenergo`: ГАВ on and off; in October 2025 with group numbers, on 20.11.2026 without | **Yes** |
| Полтава | `t.me/s/poltavaOE`: «В області застосовано ГАВ», groups, start, and «ГАВ скасовано». Clear and regular | **Yes** |
| Полтава | `poe.pl.ua/customs/…`, lists and notices | **No**, times out |

**Missing for ГАВ in all three: each house's ГАВ group.** It is not the ГПВ підчерга: in our Львів sample one підчерга holds up to five ГАВ groups. Without it the app can only say
«emergency cuts are on in the region, the hours may not hold». Private notes for a house need the company's lists.

## How it was collected (finished 27.12)
- This PC: `scripts/outage_watch/watch.py`, every 15 minutes until about 21:50 on 27.12, into `data/hidden-outages/log.jsonl` (gitignored). It stops if the PC sleeps or the app is closed.
- Cloudflare: throwaway Worker `outage-source-check`, every 30 minutes, stops by itself after 50 runs. Results: <https://outage-source-check.<account>.workers.dev/read>.
  **Delete it after 27.12:** `npx wrangler delete --name outage-source-check`. Its code is in `data/hidden-outages/`. The live app, its database and triggers are not touched.
- The first run (21:43) sent Хмельницький an empty date and proves nothing for that city.
- Copies of the notices and Telegram posts: `data/hidden-outages/`.

## Also seen
Хмельницький reissued its підчерга list: the files are now dated 22.12.2026, ours is 18.12.2026. Not compared.
