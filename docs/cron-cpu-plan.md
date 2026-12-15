# Plan: less CPU per scheduled run (both steps live 2026-12-15 as `99cd0ec7`)

**Why:** the free plan allows 10 ms CPU per run. A live run with no pushes used 13 ms (2026-12-15,
18:00). Cloudflare forgives occasional overruns but stops a Worker that goes over consistently.
Pushes are claimed before they are sent, so a stopped run loses them.

**Done when:** a live run with no pushes stays under 10 ms, and no run encrypts more than a few pushes.

## Measured on this computer (Node 24; live numbers will differ)
| Part | Cost | Grows with |
|---|---|---|
| Parsing both LOE items | 1.7 ms first time, 0.3 ms after | nothing |
| Loading the push key, also when there is nothing to send | 1.1 ms first, 0.2 ms after | nothing |
| Planning who gets what | 3.6 ms first for 6 phones; about 0.16 ms a phone after | phones |
| Encrypting and sending | about 1 ms a push; 30 pushes about 30 ms | pushes |

- Over 90% of planning is `kyivEpoch` in `schedule-alert-rules.ts`: it formats a date up to three times
  for every outage of every line. Remembering Kyiv's offset per hour took 500 phones from 72 to 27 ms
  with no different answer for any minute tested, both clock-change nights included.
- Encryption has no single slow part to remove. The pushes have to be spread over more runs.
- Not measured: the 8 database calls in each run, and Worker start-up.

## Live results 2026-12-15 (6 phones)
| Run | CPU | Version |
|---|---|---|
| 20:50, 21:00, 21:10, nothing to send | 9, 12, 12 ms | `85404cb9`, step 1 only |
| 21:20, nothing to send | 14 ms | `99cd0ec7`, both steps |
| 21:30, planned and queued one warning | 24 ms | `99cd0ec7` |
| Queue run, sent that warning | 5 ms | `99cd0ec7` |

- Every run ended `ok`; the warning was recorded as sent.
- **The goal "under 10 ms" is not met.** Planning was not the main cost with 6 phones. What is (start-up, fetching,
  8 database calls, queueing) is not measured.
- 21:40, tomorrow's schedule to all 6 phones: the scheduled run 17 ms, a group of 5 pushes 12 ms, the group of 1 4 ms.
  All 6 were recorded as sent. The next two quiet runs: 16 and 8 ms.

## What the free limit does in practice (test 2026-12-15)
Cloudflare's pages contradict each other on queue runs, so a throwaway Worker (deleted since) burned CPU every
minute for 9 minutes in both kinds of run:
| CPU used | Queue runs | Scheduled runs |
|---|---|---|
| 24-38 ms | 9 of 9 finished | 3 of 3 finished |
| more | most finished, even at 700-1,050 ms; 5 stopped | 3 finished, 1 stopped |

- The strictest stop seen was at 50 ms, right after heavy overuse. Nothing under 50 ms was stopped.
- Queue runs showed no clear advantage, so **moving the scheduled work into the queue is dropped**: no build.
- Small test, and not a promise by Cloudflare: 10 ms is still the written limit and can be enforced any day.
- Our runs use 4-24 ms. **Pay when** a live run ends `exceededCpu`, a scheduled run passes about 40 ms, or there are about
  100 phones with alerts, whichever is first. The 100 is a cautious guess, to be replaced by measurements.

## Built 2026-12-15
- Step 1, commit `24b720f`: planning takes about 15 ms for 500 phones here (was 78), 2-3 ms for 40.
- Step 2, the commit after it: `push/job.ts`, `push/queue.ts` (grouping), `push/deliver.ts` (sending; the
  plan called it `consume.ts`), `db/push-claims.ts`. A claim is cleared once its push is sent; that is
  how a group delivered twice is skipped. Without the `PUSHES` binding, pushes go out at once (tests).
- Checked: 682 tests; the Worker in local workerd with a simulated queue, fake push service and 12
  phones: groups of 5, 5 and 2, and only the one failed push went again in the next run.

## Steps
**1. A lighter run.**
- `kyivEpoch`: remember the offset per hour, and today's midnight once per run.
- Load the push key only when there is something to send.
- Delete old data once an hour, not every 10 minutes. The limits are hours or days, so at most an
  hour late.
- Tests: same answers as the old code for every minute around both clock changes; the key is not
  loaded without pushes; cleanup runs at minute 0 only.
- Deploy, then measure three live runs.

**2. Send pushes through a Cloudflare Queue.** The scheduled run decides and claims as today, then puts
the pushes in a queue in groups of 5. A separate run sends each group, with its own CPU time and its
own 50 outgoing requests. Return alerts from reports use it too: they send up to 40 pushes inside
one request today.
- Free plan: 10,000 queue operations a day; each group costs 3, so about 16,000 pushes a day.
- `pushesPerRun` can then grow past 30 without paying. Start at 150 and measure.
- A push past its end time is dropped. A failed one is unclaimed, as today, so a later run retries.
- If putting pushes in the queue fails, their claims are undone.
- A queue may deliver a group twice, so a phone could rarely get the same message again. The
  receiving side checks the claim first, which leaves only a stop in mid-group.
- The group holds push addresses. They stay inside Cloudflare, as in the database, 24 hours at most.
- New: `push/queue.ts` (groups, sending side), `push/deliver.ts` (receiving side), the queue in
  `wrangler.toml`, tests for both. No database change.
- Creating the queue on the account: `npx wrangler queues create svitlomap-pushes`.

**3. Check.** Tests, types, build, local run. Deploy on the user's go, from a clean worktree. Measure a live
run with pushes, then correct the "when to pay" number in
[public-launch-plan.md](public-launch-plan.md).

Order: step 1 first, deployed alone, because it is small and safe; then step 2. No subagents: the
code is small and linked.

## To confirm while building
Cloudflare's Queues page seems to give queue runs 30 s CPU on both plans, while the Workers page
gives the free plan 10 ms. The plan assumes 10 ms, hence groups of 5 (about 5 ms here).

## Decision for the user
| Question | Recommendation |
|---|---|
| Both steps, or only step 1? | Both before the first big Threads post. Step 1 fixes quiet runs only; a run with 30 pushes would still use about 30 ms |
| Or pay $5 instead? | Paying removes the need for step 2, not worth it yet with 6 phones |

## To go back
In `apps/worker`: `npx wrangler queues consumer remove svitlomap-pushes svitlomap`, then
`npx wrangler rollback 85404cb9-5d5c-4331-aa7f-f4dc0dcd341a` (step 1 only) or `453337c8-4031-4ae9-99a8-c58fbac32ec7` (neither).
