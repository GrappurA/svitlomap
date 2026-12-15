# Reviews to Gmail (approved 2026-12-15; done and live; a real review arrived in Gmail)

Goal: each review from «Відгук» also arrives in the owner's Gmail. Today it is only stored in D1
(`feedback` table, 90 days) and read with `scripts/admin/feedback.ts list --remote`.
The user declined grilling and asked for the plan directly.

## Design
- The Worker stores the review as now, answers the person, then sends the email in the background
  (`waitUntil`). A failed email never loses the review or shows the person an error.
- Cloudflare's `send_email` binding, plain text, no new package or outside email service. Sending
  to a verified address of the account is free on the Workers Free plan (Cloudflare's pricing page,
  2026-12-15).
- From `reviews@svitlomap.online`, subject «SvitloMap: новий відгук». Body: text, contact, Kyiv time.
  If the contact is an email address, it becomes Reply-To, so "Reply" in Gmail goes to the person.
- The Gmail address is the Worker secret `FEEDBACK_TO`, never in git. Without the secret or the
  binding (tests, local), no email is sent and everything else works as today.
- Refused reviews (bad, or over 5 per device / 20 per IP a day) send nothing.
- No retry: a failure is logged by its error code only, without the text or address. The review
  stays in D1, readable with the command above.
- No database migration. Reviews sent before this goes live are not emailed.

## Privacy text
«Відгуки зберігаються до 90 днів.» becomes: «Відгуки зберігаються на сервері до 90 днів, а копія
надходить розробнику на пошту.» (`about-text.ts`), since Gmail copies stay until deleted.

## Steps
1. **User, Cloudflare dashboard:** set up email for `svitlomap.online`, add the Gmail as a
   destination address and click the confirmation link in Gmail. The domain had no MX records on
   2026-12-15, so there is no existing mail to break. If Cloudflare also asks to onboard the domain
   for sending, do that too; stop and ask if it wants a paid plan.
2. **Worker:** `feedback/email.ts` (pure: builds the message) and `feedback/notify.ts` (sends, logs
   failures); call it from `routes/feedback.ts` after a review is accepted, passing `background`
   as the other routes do; `env.ts` and `[[send_email]]` in `wrangler.toml`.
3. **Web:** the privacy line.
4. **Tests:** message content, Reply-To only for a real address, nothing sent when refused or not
   configured, still 201 and stored when sending fails. Then all tests, type check, build.
5. **Deploy, only on the user's go:** from a clean worktree. The user sets the secret
   (`npx wrangler secret put FEEDBACK_TO` in `apps/worker`), then `npx wrangler deploy`.
6. **Live check:** the user sends one review from the app; confirm it is in D1 and in Gmail (look in
   Spam too). Then update `running.md` and the handoff.

No subagents: the change is small. Other unfinished work (performance-plan.md) stays out of its commit.

## Done when
A review sent on the live site reaches Gmail, and is still stored if the email fails.
