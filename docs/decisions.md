# Product decisions (agreed 2026-12-13)

| Area | Decision |
|---|---|
| Area | Lviv first; design allows more cities |
| Main job | "My power is out, where can I charge now?" |
| Language | Ukrainian UI |
| Accounts | None. Anonymous device ID; saved lines and places hang off it |
| "Line" | LOE outage subqueue, 1.1 to 6.2, picked by address or manually |
| Map | Buildings green (should have power) or red, mixed where several subqueues, grey if unmatched; places on top |
| Truth | LOE schedule by default; a recent majority of user reports overrides it |
| Majority rule | At least 2 devices within 30 minutes; a lone report shows "unconfirmed"; reports expire |
| Report reach | Same subqueue within about 300 m |
| Alerts | Timer counts to the scheduled return, labelled expected; notify only on confirmed return |
| Inputs | LOE schedule, in-app reports, own Telegram bot |
| Sensors | None bought |
| Places | Open data plus "add a place"; users mark sockets and generators |
| Google Maps | No scraping. Merge Overture/Foursquare if they add 20% or more over OSM |
| SvitloBot | Map data closed to third parties since 2026-12-01. Do not scrape around it |
| Offline | The app opens offline and shows the last known state |
| Hosting | Cloudflare free plan |
| Ambition | MVP now, possibly a real product later |

## Decided after Phase 0 (2026-12-13)
| Area | Decision |
|---|---|
| Overture | Merge places at confidence 0.5+ (adds 510, +33%). Filter obvious junk; users can report a place as closed. Closures were not checked |
| Focus | Charging places first, with reports and alerts. The building power map supports them, because svitlolviv.org already maps power |

## Abuse protection for MVP
Rate limits, expiring reports, no stored location history.
