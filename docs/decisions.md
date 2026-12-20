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
| Asking LOE | Not done (user, 2026-12-15): their data is public. Accepted risk: no licence found, and they can change or block the schedule address |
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

## Phase 3 (agreed 2026-12-13)
| Area | Decision |
|---|---|
| Power reports | «є світло» or «немає», by tapping a building or from a saved line (from where you stand) |
| Being there | Phone within 300 m; the server checks the position and discards it |
| Lone report | Visible to all as «непідтверджено» with its age; the colour does not change |
| Override | 2+ devices within 30 minutes; ends after 1 hour or at the next scheduled switch |
| Unknown buildings | 5+ people reporting one as powered turn it green (details in phase-3-plan.md) |
| Conflicts | Each device's newest report is one vote; a tie keeps the schedule, labelled disputed |
| Saved-line reports | Stored at the line's house nearest the reporter, although the feed then shows roughly where they are (kept 2026-12-14; a random house was offered) |
| Sockets | «розетки працюють / не працюють»: one report is enough, shown with its time, lasts 3 hours. Replaces a separate generator mark |
| Nearest list | «працюють» counts as powered; «не працюють» drops the place |
| Zoomed-out zones | Stay on the schedule; reports recolour buildings and places only |
| Add a place | Name, category (with «інше») and map point; shown at once as «додано користувачем»; deleted by command |
| Fakes | Anonymous device ID and per-device and per-IP limits; no CAPTCHA or accounts |
| Connection | Sending needs one; others' reports refresh every minute |
| Beta | 7 testers across Lviv, on the finished product after Phases 3 and 4 and deploy |

## Schedule alerts (agreed 2026-12-15)
| Area | Decision |
|---|---|
| Push cap | At most 30 schedule pushes per cron run (free plan: about 50 outgoing requests per run, 2 go to LOE); the rest go in later runs, and the sender logs when it hits the cap. Enough for the 7-tester beta; more users need the paid plan or a queue. 6 are sent at a time. **Launch stays on the free plan (user, 2026-12-15); at about 40 phones with alerts: paid plan, 500 a run, 2,500 saved alerts** |
| Push queue | Pushes wait in a Cloudflare Queue and go out 5 per run, so the free plan's 10 ms CPU and 50 requests apply to each group, not to all. With it the cap is 150 a run ([cron-cpu-plan.md](cron-cpu-plan.md)). A rare double push is accepted |
| One switch | «Сповіщати» covers return, tomorrow, warning and change pushes; no per-kind toggles |
| Quiet hours | 23:00 to 07:00 Kyiv for tomorrow and change pushes (dropped, not delayed); warnings at any hour |

## UX round 7 (agreed 2026-12-15, [ux-fixes-plan.md](ux-fixes-plan.md))
| Area | Decision |
|---|---|
| Naming | «Мої місця» holds saved addresses; one item is «адреса», never «лінія» or «місце» («Додати місце» means a charging place). Code and stored data keep "line" |
| Map point | Set by holding half a second (right click on a computer), so taps and drags never set it. Adding a charging place stays a single tap |
| Map credits | Only the ⓘ, closed at the start. OpenStreetMap's guidelines ask for visible credit: if anyone objects, add a small «© OpenStreetMap» beside it |
| Підчерга by hand | Offered only when the address lookup cannot answer |

## Оброшине (agreed 2026-12-15, [obroshyne-plan.md](obroshyne-plan.md))
| Area | Decision |
|---|---|
| Підчерга | 4.2 for the whole village, every building included, although LOE's PDF says 4.1 |
| Marking a house | A saved address with no house on the map can be given one: a single tap on a building, then «Так». The point on the open map is still set by holding |

## Several cities (user, 2026-12-19)
| Area | Decision |
|---|---|
| Same features | Every city has every feature Lviv has. A difference is a bug to fix before the city is shown to users, unless the user approves it as a named exception (written here) |
| Parity check | When a city's work finishes, compare it with Lviv feature by feature; the list is «Parity check» in [next-features-plan.md](next-features-plan.md) |
| Вінниця exception | Launch with 58.7% of addressed buildings grey, above the 25% bar; more addresses are added later (user, 2026-12-20) |

## Abuse protection for MVP
Rate limits, expiring reports, no stored location history.
