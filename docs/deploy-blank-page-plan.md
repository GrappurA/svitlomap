# Blank page right after a deploy (LIVE 2026-12-20)

User, 2026-12-20: «Plan the fix», after a blank page seen on the live site just after the city flight deploy.

## What was found
- Each deploy gives the main script a new name and removes the old one. For a short time a visitor can still get the
  old start page (seen once, within about a minute of the deploy; how long it can last is not known).
- The old page asks for the old script. The server has no such file and answers with the start page, status 200
  (`not_found_handling = "single-page-application"`). The browser refuses it as a script: blank page, no message.
- A reload fixed it. The page can notice the fault: the script tag gets an `error` event (tried on the live site).
- Who: first visits and browsers without the service worker. Others open the app from their saved copy.
- **A worse case, from reading the code, not seen:** a service worker being installed in that minute may save the start
  page under the script's name, since the answer is a 200. The app would then stay blank on that device until its
  service worker updates. An honest 404 makes that install fail, and the browser tries again later.

## Steps
1. **An honest 404 for missing files** (`wrangler.toml`, `http/router.ts`, new `http/app-page.ts`).
   `not_found_handling` becomes `"none"`, so only requests with no matching file reach the Worker. It answers 404
   with `no-store` for `/assets/*` and any path with a file extension, and the start page for the rest (`/vinnytsia`,
   `/lviv`), as now. Files that exist are still served without the Worker, so they do not count toward the daily limit.
2. **The page reloads itself once** (`apps/web/index.html`, a small inline script before the main one): when one of our own
   scripts or styles fails to load, wait 2 s and reload, at most twice, counted in `sessionStorage`. The count is
   cleared when the app starts. Without `sessionStorage` it does not reload, so it can never loop.
3. **A message if that does not help**: «Не вдалося завантажити застосунок. Перевірте інтернет і спробуйте ще раз.» with
   the button «Оновити сторінку», instead of a blank page. Plain HTML in the page, no app code needed.
4. **Tests:** the Worker (missing script 404, `/vinnytsia` gives the page, `/api` and `/data` unchanged) and the reload
   rules (once, twice, then the message; cleared after a good start). All JS tests, type check, build.
5. **Check on the local Worker** in the Browser pane: an old page whose script is gone, then the right page is served
   → it recovers by itself; a script that stays missing → the message, no loop; `/vinnytsia`; offline start.
6. Commit on `ux-fixes`, update the handoff. Deploy only on the user's go.

## Limits
- Pages from before this fix do not have the reload: it helps from the deploy after this one.
- Someone who meets it waits about 2-4 seconds more instead of seeing a blank page.

## Not chosen
Keeping the previous version's files on the server for one more deploy. It would avoid even the short wait, but every
build would have to fetch or store the old files, and a build from a clean folder would silently lose them.

## Result, 2026-12-20
Approved («build blank page fix») and built on `ux-fixes`. Files: `apps/worker/src/http/app-page.ts` (new), `router.ts`,
`wrangler.toml`, `apps/web/index.html` (script `load-guard`, block `load-failed`), tests `app-page.test.ts` and
`load-failed.test.ts`. Type check and build pass; 832 tests pass, 1 fails (the known Світлобот CC BY credit test).
- **The count is cleared** on the page's `load` event when none of its files failed, not by app code. After that event the
  script no longer listens, so a later failure never reloads over what someone is doing.
- **Cost:** addresses with no file (`/vinnytsia`, `/lviv`, wrong addresses, bots looking for files) now run the Worker, so
  they count toward the 100,000 free requests a day. Before, they did not.
- Other missing files (`/favicon.ico`, `/robots.txt`) now also answer 404 instead of the start page.

Checked on the local Worker: pages, files, data and API answer as before, missing files 404, `/vinnytsia` keeps its ETag
(304) and `X-Robots-Tag`. In the Browser pane: one outdated page → the app opened by itself on `/vinnytsia`, count
cleared; always outdated → message after two reloads, no loop, the button reloads once; the new service worker installs;
the app starts offline. Not checked: a real phone, a service worker installing while files are missing.

**Live 2026-12-20** as Worker version `b26aa766-58a9-46b7-b40f-a1d95e6f3a6b`. The live site matches the build, missing files answer 404 with
`no-store`, `/vinnytsia` opens. The reload and its message were not tried live.

## Who builds
Main session (Opus 5.5), no subagents: a few small files.
