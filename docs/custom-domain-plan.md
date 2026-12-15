# Custom domain: svitlomap.online (done 2026-12-15)

Requested 2026-12-15: move the live app from `svitlomap.<account>.workers.dev` to `svitlomap.online`.
This settles decision 4 in [session-handoff.md](session-handoff.md). It must happen before testers
are invited, because saved lines, alerts and the offline cache are tied to the address.

## What was found
- The app's code has no fixed address: the web app and API share one origin, so nothing in
  `apps/web` or `apps/worker/src` needs to change. Only `apps/worker/wrangler.toml` and the docs
  name the address.
- On 2026-12-15 at 00:10 Kyiv time, a DNS lookup (1.1.1.1) for `svitlomap.online` answered
  "non-existent domain": the domain is not yet served by any nameservers.

## Steps
1. **User, in the Cloudflare dashboard:** add `svitlomap.online` as a site on the Free plan
   (skip this step if it was bought through Cloudflare Registrar). At the registrar, set the
   nameservers to the two Cloudflare shows. Wait until Cloudflare marks the site Active
   (minutes to a few hours). Claude does not do this: it changes account settings.
2. **Claude:** in `wrangler.toml`, add
   `routes = [{ pattern = "svitlomap.online", custom_domain = true }]`. Cloudflare then creates
   the DNS record and certificate itself.
3. **Claude:** build the web app and run `npx wrangler deploy` from `apps/worker`.
   A deploy writes no D1 rows, so it does not compete with the seed imports.
4. **Claude, checks on the live domain:** page loads over HTTPS; `/api/schedule` answers and a
   repeat shows `CF-Cache-Status: HIT`; a burst gets 429; `noindex` header present; service
   worker installs.
5. **After the checks pass:** set `workers_dev = false` so only one address exists, and redeploy.
   The user's own test data on the old address (saved lines, alert subscriptions) is lost.
6. **Docs:** update `running.md`, `phase-5-plan.md` and the handoff with the new address.

## User's answers (2026-12-15, plan approved)
- Bought through Cloudflare Registrar, so step 1 is skipped. At 00:15 Kyiv time the .online
  registry (`ns01.trs-dns.net`) still said "non-existent domain": registration was not complete.
- `www.svitlomap.online` redirects to `svitlomap.online`. The Worker cannot do this: page paths
  are served from assets before the Worker runs. So the user adds it in the dashboard
  (svitlomap.online > Rules > Templates > "Redirect from WWW to root"), which also adds a
  proxied `www` DNS record. Claude does not change account settings.
- `workers.dev` is turned off after the checks (step 5).

## Progress (2026-12-15)
- Step 2 done: `routes` with `custom_domain = true` in `wrangler.toml`; also `workers_dev = true`
  and `preview_urls = false`, written out.
- Step 3 done, deployed from a clean copy of commit `ca329d8` (branch `round-6`) plus this
  `wrangler.toml`, because another session had unfinished schedule-alert changes in the working
  folder. The copy is a git worktree in the session scratchpad (`.../scratchpad/deploy`), with
  `data/out/` copied in by hand. Cloudflare accepted the custom domain (the zone is in the account).
- Mishap: with `routes` set and no `workers_dev` line, wrangler turned off `workers.dev` on the
  first deploy (version `ef08c652`). The new domain did not resolve, so the site was down for
  about two minutes until the redeploy with `workers_dev = true` (version `2b517263`, about
  00:25 Kyiv time). `workers.dev` and `/api/schedule` answer 200 again.
- Waiting: the .online registry still says "non-existent domain". Once
  `nslookup svitlomap.online 1.1.1.1` gives an address, do step 4 (checks), then step 5
  (`workers_dev = false`, redeploy from a tree without unfinished work), then step 6.
- The user still has to add the www redirect rule in the dashboard.
- Domain Active about 00:20 Kyiv time. Step 4 checks passed on svitlomap.online: page 200 over
  HTTPS, `x-robots-tag: noindex, nofollow`, `sw.js` 200, buildings 2.3 MB compressed,
  `/api/schedule` repeat `CF-Cache-Status: HIT`, a burst of 200 on uncached `/api/houses` gave
  31 x 429 (bursts on unknown paths or cached answers are never capped, by design). The app loads
  in the Browser pane with today's schedule; the pane's service worker error is the known pane issue.
- Step 5 done: `workers_dev = false`, version `df324cbc`. Old address 404, new address 200.
- Left: the user's www redirect rule (www did not resolve at 00:25); commit `wrangler.toml` and
  these docs when the folder's other session allows (stage only these files).
