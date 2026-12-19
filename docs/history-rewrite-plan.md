# Remove the owner's email from git history (approved 2026-12-19: «Rewrite authors + subdomain»)

**Why:** before pushing `ux-fixes`, a scan found the owner's Gmail address and the old workers.dev
subdomain derived from it. Both were already public on GitHub (`main`, `zone-fixes`). The user chose
«Rewrite all history + force-push» (2026-12-19). This doc never names the address; "the email"
below means the owner's Gmail address, "the subdomain" the old `svitlomap.<name>.workers.dev` one.

## Where it is
- **Author and committer of 57 commits** (git `user.email`). The 3 Claude commits use
  `noreply@anthropic.com`.
- **Files:** `docs/running.md`, `docs/session-handoff.md`, `docs/custom-domain-plan.md` (the subdomain),
  `apps/worker/test/alerts-input.test.ts` (a test `.dev.vars` text), `scripts/admin/vapid-vars.ts`
  (`DEFAULT_SUBJECT`, the push contact written into a new local `.dev.vars`). The live Worker uses its
  own `VAPID_SUBJECT` secret (private in Cloudflare), so changing the default changes nothing live.
- **Branches:** GitHub `main` and `zone-fixes`; locally also `ux-fixes` (45 commits not pushed),
  `phase-1`, `phase-3`, `phase-4`, `redesign`, `round-6`, `schedule-alerts` and the runner session's
  `claude/vinnytsia-gh-runner-5e1479` (already merged into `ux-fixes`). No tags, no stashes.

## Replacements
- Author/committer email → GitHub's private address `89594874+GrappurA@users.noreply.github.com`
  (commits stay linked to the GitHub account). Name `GrappurA` unchanged. Claude commits unchanged.
- The email in files → **left as it is** (user, 2026-12-19: «leave» it).
- The subdomain → `svitlomap.<account>.workers.dev`.
- `git config user.email` for **this repo only** → the noreply address (user, 2026-12-19), so new
  commits do not bring it back. Global setting unchanged.

## Steps
1. Check the folder is clean and no other session is mid-commit (the feature 5 session works here).
2. Backup: `git bundle create` of every branch into `data/` (gitignored) before anything changes.
3. Remove the runner session's worktree (its work is merged) and prune the stale deploy worktree, so
   no branch is checked out elsewhere; make a local `zone-fixes` from `origin/zone-fixes`.
4. Rewrite all branches with git's built-in `git filter-branch` (no download): `--env-filter` for the
   author/committer email, `--tree-filter` replacing only the subdomain (`svitlomap.<name>.workers.dev`
   → `svitlomap.<account>.workers.dev`) in text files, run with `core.autocrlf=false` so no other byte
   of any file changes. Commit messages
   hold neither (checked). Then drop `refs/original`, expire the reflog and `git gc`, so the old
   objects leave this clone.
5. Verify: no branch or commit contains either string (`git grep` and `git log --format` over all
   refs); every tree is otherwise identical to before (compare `git diff` of old vs new tips with
   only the replaced lines); tests and type check pass on `ux-fixes`.
6. **Done 2026-12-19 (`d1ce55d`).** Force-push `main` (fast-forwarded to the rewritten `ux-fixes`), `ux-fixes` and `zone-fixes` with
   `--force-with-lease`. Live site unaffected (deploys come from local builds).
7. Set the repo's `user.email`; update docs (handoff and plan commit ids change: old ids in docs stay
   as history but no longer resolve).

## Limits (said to the user)
- All commit ids change. Docs quoting old ids keep them as text.
- GitHub may keep the old commits reachable by their old ids for a while; a full purge needs GitHub
  Support. Anyone who cloned or forked earlier keeps a copy (none known).
- Other sessions' worktrees or branches based on old ids go stale.

## Decided (user, 2026-12-19)
- «Rewrite authors + subdomain»: rewrite author/committer email and the subdomain; the email inside
  files stays (it remains public there, the user knows). Future commits: noreply address, this repo only.
- The runner session's branch `claude/vinnytsia-gh-runner-5e1479` is merged into `ux-fixes`: its
  worktree and branch are removed before the rewrite instead of being rewritten.
