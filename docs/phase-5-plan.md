# Phase 5: deploy and beta (approved 2026-12-14)

Done when friends use the app during a real outage.

## Decisions
- Address: free `workers.dev` (replaced by <https://svitlomap.online> on 2026-12-15). Anyone with the link can open it; search engines are asked not to
  index it.
- Feedback: a form in the app (added by the user at approval), read by command.
- The two-device-ID false alert is accepted for the beta.
- LOE was to be asked after the beta; dropped 2026-12-15 ([decisions.md](decisions.md), handoff).
- No read limits for 7 testers; write limits already exist.

## Steps
1. This plan.
2. Feedback: `POST /api/feedback` (text up to 1000 characters, optional contact, 5 a day per
   device, 20 per IP), table `feedback` kept 90 days, `npm run feedback`.
3. «Про застосунок» panel: unofficial, LOE data, what is stored, the form.
4. Deploy preparation: noindex; buildings file downloaded once on first visit.
5. Deploy: create D1, load schema and seeds only, set new push keys, publish. The user sees what
   goes public first.
6. Live check: compression, cron, reports, feedback, offline start, CPU time.
7. Phone test (iPhone, Android if possible).
8. Ukrainian invite text for the 7 testers.

## Watch out
- Loading the seeds is estimated at 85,000 of D1's 100,000 free daily row writes.
