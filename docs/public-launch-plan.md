# Public launch plan (steps 1-4 live 2026-12-15 as `453337c8`, on the free plan)

## Change 2026-12-15: launch on the free plan, pay when users come
The user has not paid and will once there are users. Approved 2026-12-15:
1. Set `pushesPerRun` back to 30 and `totalAlerts` back to 500. The 500-phone test covers the
   sender with its own number, so paying later means changing these two numbers and deploying.
2. Keep everything else from steps 1-4: 6 pushes at a time, the read limit of 600, no refreshes in
   hidden tabs, link preview, Threads' browser. None of it needs the paid plan.
3. Run the checks, commit, deploy on the user's go.
4. **When to pay:** at about 40 phones with alerts, before the 60-90 where outage warnings start to
   come late; or when Cloudflare shows Worker requests near 100,000 a day. Then: user turns on
   Workers Paid, the two numbers go to 500 and 2,500, deploy, measure.
   **Updated 2026-12-15:** the queue removed the 40-phone limit, but scheduled runs still use 9-24 ms
   CPU, so the recommendation is to pay just before the first big post ([cron-cpu-plan.md](cron-cpu-plan.md)).
   The 40 counts outgoing requests only. CPU may run out sooner: an idle live run used 13 ms of the
   free 10 ms (2026-12-15). Pay at once if a cron run ends with `exceededCpu`.

Where this differs from the text below, this section wins.

Get the app ready for strangers arriving from Threads after the open beta.

**Done when:** 500 phones can get alerts on time, a shared link shows a picture
and a description, the install guide works from Threads, and Google may list the site.

## What exists today
| Topic | Finding |
|---|---|
| Alerts | Two caps: 30 schedule pushes per 10-minute run, and **500 saved alerts in all** (up to 5 per phone); after that nobody new can turn alerts on |
| What 30 means | A tomorrow push to 500 phones takes 17 runs, almost 3 hours. An outage warning has a 30-minute window, so only about 60-90 phones get it in time |
| Free plan | 10 ms CPU per run (a run with no pushes already used 10 ms), 50 outgoing requests per run, 100,000 Worker requests a day |
| Paid plan | $5 a month at least: 30 s CPU per run, 10,000 outgoing requests, 10 million requests a month. Both plans: 6 connections at a time |
| Read limit | 120 API calls a minute per IP. Mobile operators can put many phones behind one IP, so a busy outage could block real people |
| Hidden tabs | The app keeps asking while its tab is hidden: reports every minute, schedule every 5. A tab left open all day can make about 1,700 calls |
| Link preview | `index.html` has a title only: no description or picture |
| Threads' browser | Its name is `Barcelona`. The general check in `platform.ts` should already catch it on iPhone and Android, so this needs a test, not a rebuild. Based on a public list of browser names, not a real phone |
| Google | `apps/web/public/_headers` sends `noindex, nofollow` |

Limits read on Cloudflare's pages on 2026-12-15 (Workers limits, Workers pricing, D1 limits).

## Steps
**1. More alerts.**
- User: turn on Workers Paid in the Cloudflare dashboard. Nothing below is deployed before that.
- `packages/shared`: `pushesPerRun` 30 to 500, `totalAlerts` 500 to 2,500.
  `db/alert-devices.ts` and `db/alert-sending.ts` use the shared number, not their own 500.
- Send 6 at a time (new `push/send-all.ts`, used by schedule and return pushes). Today all start
  together and the 10 s timeout runs while a push waits for a free connection, so a large group
  could time out without being tried.
- `pushesPerReport` (40) stays: it covers only phones within 300 m.
- Tests: 500 phones in one run, never more than 6 at once, the 501st waits for the next run.
- Measure CPU and duration with `wrangler tail` on a real run with pushes.

**2. Read limit and hidden tabs.** 120 to 600 a minute per IP in `wrangler.toml`. It still stops a single script;
the paid plan's allowance makes the extra reads safe.
- Pause the timed refreshes in `use-report-feed.ts` and `use-schedule.ts` while the page is hidden,
  and refresh both at once when it is shown again (today only reports do that). One shared helper
  in `apps/web/src/state`. Pushes do not depend on these timers.
- Tests: no calls while hidden, one call of each when shown, then the usual pace.

**3. Link preview.** Description, Open Graph and Twitter tags in `index.html`, and a 1200 x 630
picture `public/share.png` (map, name, «Де зарядитись, коли немає світла»). Keep it out of the
offline download. The user approved the picture on 2026-12-15.

**4. Threads' browser.** Add `Barcelona` to `platform.ts`, with tests for both phones.

**5. Open to Google.** Remove `noindex` and add `robots.txt` that closes `/api/`. In «Про застосунок»
replace «Зараз це бета-версія для невеликої групи». Commit separately and deploy last, when the
user says the launch is on.

**6. Check and deploy.** Tests, type check, build, Browser pane at phone size. Deploy steps 1-4 from
a clean worktree that has the current `data/out`, on the user's go. Then the user posts the link to
Threads from a test post and opens it on a real iPhone and Android: preview, guide, copy button.

Order: 1-4 together; 5 only at launch. No subagents: the changes are small and linked.

## Decisions for the user
| Question | Recommendation |
|---|---|
| Pay $5 a month? | User, 2026-12-15: not yet, only once there are users. See the change at the top |
| Count visits from Threads? | Not in this plan: it needs a new privacy line. Judge by the number of phones with alerts, which the database already has |

## Not in this plan
Asking LOE (user, 2026-12-15: dropped, their data is public). Risk accepted: no licence was found, and
the undocumented schedule address can change or be blocked without warning.

Writing or publishing Threads posts, ads, Telegram, more cities, a queue for pushes (needed only
well past 500 phones).

## To go back
`npx wrangler rollback 7fa36642` (full version id from `npx wrangler versions list`) in
`apps/worker`. No database migration is planned.
