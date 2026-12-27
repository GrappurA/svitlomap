# SvitloMap

Ukrainian-language PWA for Lviv: which buildings have power, and where to charge nearby.

## Rules
- Plan first; build only what the user approved. Read [docs/session-handoff.md](docs/session-handoff.md) before anything else.
- Modular code: small single-purpose files, split anything near 300 lines.
- UI, data access and pure logic stay in separate modules.
- Keep details out of this file; link to docs instead.
- Never change data outside this project folder (no edits, moves or deletes elsewhere). Reading is fine.
- Planning a new city: always run the hidden outages check ([docs/hidden-outages-check.md](docs/hidden-outages-check.md)) without being asked, and put its filled-in table in the plan. It covers every outage type outside the hourly schedule (ГАВ, СГАВ, emergencies, repairs, network limits). An empty answer is not proof that there are none.

## Docs
- [docs/architecture.md](docs/architecture.md): stack, layout, phases
- [docs/decisions.md](docs/decisions.md): product decisions and why
- [docs/data-sources.md](docs/data-sources.md): LOE, places, buildings
- [docs/phase-1-plan.md](docs/phase-1-plan.md): Phase 1 steps and subagent split
- [docs/running.md](docs/running.md): setup, import and local run commands
- [docs/phase-2-plan.md](docs/phase-2-plan.md): Phase 2 rules, screens and steps
- [docs/redesign-plan.md](docs/redesign-plan.md): round 5 look and block zones
- [docs/phase-3-plan.md](docs/phase-3-plan.md): reports and added places
- [docs/phase-4-plan.md](docs/phase-4-plan.md): timers and return alerts
- [docs/phase-5-plan.md](docs/phase-5-plan.md): deploy and beta
- [docs/round-6-plan.md](docs/round-6-plan.md): more houses, road strips, read limits
- [docs/schedule-alerts-plan.md](docs/schedule-alerts-plan.md): tomorrow on saved lines, schedule pushes
- [docs/custom-domain-plan.md](docs/custom-domain-plan.md): move to svitlomap.online (done)
- [docs/update-button-plan.md](docs/update-button-plan.md): "new version" button
- [docs/ux-fixes-plan.md](docs/ux-fixes-plan.md): round 7 UX fixes
- [docs/performance-plan.md](docs/performance-plan.md): speed, download size, cache bug
- [docs/feedback-email-plan.md](docs/feedback-email-plan.md): reviews to Gmail (live)
- [docs/obroshyne-plan.md](docs/obroshyne-plan.md): the village Оброшине (live)
- [docs/install-guide-plan.md](docs/install-guide-plan.md): home screen install guide (live)
- [docs/public-launch-plan.md](docs/public-launch-plan.md): Threads promotion (steps 1-4 live, free plan)
- [docs/cron-cpu-plan.md](docs/cron-cpu-plan.md): less CPU per scheduled run, push queue (live)
- [docs/missed-push-plan.md](docs/missed-push-plan.md): missed change push, tags and logs (live)
- [docs/next-features-plan.md](docs/next-features-plan.md): round 8 (offline schedule, location, cities, Вінниця, support button)
- [docs/vinnytsia-compare-plan.md](docs/vinnytsia-compare-plan.md): Вінниця hours comparison job (live since 2026-12-19)
- [docs/vinnytsia-address-data-spec.md](docs/vinnytsia-address-data-spec.md): address → підчерга files, input and output (draft)
- [docs/vinnytsia-launch-plan.md](docs/vinnytsia-launch-plan.md): show Вінниця to users, addresses later (live)
- [docs/vinnytsia-voe-answers-plan.md](docs/vinnytsia-voe-answers-plan.md): add 956 Вінниця addresses from the user's file (live)
- [docs/vinnytsia-more-answers-plan.md](docs/vinnytsia-more-answers-plan.md): the rest of the Вінниця answers, after a names check (rounds 1-8 live, 74.8% coloured)
- [docs/city-switch-plan.md](docs/city-switch-plan.md): city switch loads its data, faster switch, «Де я» changes city (live)
- [docs/history-rewrite-plan.md](docs/history-rewrite-plan.md): remove the owner's email from git history (draft)
- [docs/readme-plan.md](docs/readme-plan.md): GitHub README with pictures (done)
- [docs/deploy-blank-page-plan.md](docs/deploy-blank-page-plan.md): blank page right after a deploy (live)
- [docs/map-speed-plan.md](docs/map-speed-plan.md): map draws sooner, less work at the start (live)
- [docs/audit-report.md](docs/audit-report.md): bug and security audit of 2026-12-20, findings F1-F8
- [docs/audit-fixes-plan.md](docs/audit-fixes-plan.md): fixes for F1 and F2 of the audit (live)
- [docs/audit-fixes-f3-f5-plan.md](docs/audit-fixes-f3-f5-plan.md): fixes for F3, F4, F5 of the audit (live)
- [docs/release-order-plan.md](docs/release-order-plan.md): order of the F1-F5 release and the merge (done)
- [docs/two-cities-plan.md](docs/two-cities-plan.md): Івано-Франківськ (public), Хмельницький, Полтава (live, hidden)
- [docs/khmelnytskyi-more-data-plan.md](docs/khmelnytskyi-more-data-plan.md): more Хмельницький addresses (step 1 map live, hidden; addresses load 2026-12-23 02:20)
- [docs/frankivsk-villages-plan.md](docs/frankivsk-villages-plan.md): Івано-Франківськ villages, Підлужжя added (live)
- [docs/frankivsk-official-hours-plan.md](docs/frankivsk-official-hours-plan.md): Івано-Франківськ hours from the power company (comparison live, review 2026-12-25)
- [docs/poltava-form-plan.md](docs/poltava-form-plan.md): Полтава grey addresses from the company's address form (live, hidden)
- [docs/lviv-frankivsk-coverage-plan.md](docs/lviv-frankivsk-coverage-plan.md): more coloured buildings in Lviv and Івано-Франківськ (live)
- [docs/grey-houses/README.md](docs/grey-houses/README.md): grey houses to look up by hand, one CSV per town
- [docs/loe-answers-plan.md](docs/loe-answers-plan.md): import of hand-checked LOE answers (draft)
- [docs/loe-scraper-plan.md](docs/loe-scraper-plan.md): 40 Lviv buildings from the user's LOE script (live)
- [docs/lviv-positions-plan.md](docs/lviv-positions-plan.md): 1,036 missing Lviv house positions (loaded)
- [docs/telegram-groups.md](docs/telegram-groups.md): open Telegram groups in Львів, Вінниця, Івано-Франківськ
- [docs/chernivtsi-plan.md](docs/chernivtsi-plan.md): Чернівці, the sixth city (built locally, hidden, not live)
- [docs/street-search-plan.md](docs/street-search-plan.md): find a street by its type or part of a word (approved, being built)
- [docs/empty-schedule-plan.md](docs/empty-schedule-plan.md): own email and app text when LOE publishes no schedule (approved, being built)
- [docs/unpublished-hours-plan.md](docs/unpublished-hours-plan.md): no false «no outages» when Світлобот has no schedule (approved, to be built)
- [docs/places-by-city-plan.md](docs/places-by-city-plan.md): «Мої місця» grouped by city (live)
- [docs/hidden-outages-check.md](docs/hidden-outages-check.md): outages outside the hourly schedule, checklist and result per city (2026-12-26)
- [docs/hidden-outages-found.md](docs/hidden-outages-found.md): real hidden outages in Львів, Полтава, Хмельницький and where to read them
- [docs/session-handoff.md](docs/session-handoff.md): current state and next steps
