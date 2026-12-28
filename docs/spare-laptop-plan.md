# Plan: the spare laptop feeds Вінниця's outages (approved 2026-12-28, done: the laptop is the only fetcher)

Goal: move the fetcher off the main PC to the spare laptop, on its current Windows. Debian can come later or never.
Laptop: Celeron 1007U (64-bit chip), 3.5 GB RAM. Not known yet: Windows version, 32 or 64-bit, disk.

## Why this is enough
- The fetcher is one small Node script with no browser. Bundled with esbuild it is one 15 KB file; on 2026-12-28 that file read VOE from the main PC (34 rows, `--check`, nothing sent).
- So the laptop needs Node, that file, the key and one scheduled task. No git, repo or `npm install`.
- It must stay on the home connection: VOE refuses the Worker and GitHub's runners.

## SSH: Claude does the setup from the main PC (added 2026-12-28)
The user runs one script on the laptop once. After that Claude installs, tests and checks the fetcher over SSH from the main PC.
- Home network only: no port opened on the router, the laptop's firewall accepts port 22 from the local subnet only.
- Sign-in by a new key made just for this laptop, stored in the main PC's `.ssh`. Password sign-in is turned off.
- The key gives administrator rights on the laptop (needed for the task and the sleep settings). So nothing private should stay on that laptop.
- Windows 10 (1809 or newer) and 11 have the SSH server as an optional feature. An older Windows needs Microsoft's separate OpenSSH package: check the version first.
- The laptop is a new machine with no SSH yet (user, 2026-12-28), so all steps apply. The app's saved connection «home pc» is a different PC: do not touch it.

## Steps
1. **Main PC (Claude):** make the key and `enable-ssh.ps1` (SSH server on, starts with Windows, firewall rule, the public key, passwords off). The script holds no secret.
2. **User:** copy the script to the laptop by USB, run it as administrator, and tell Claude the computer name and the Windows user name it prints.
3. **Main PC (Claude):** connect, after the user compares the laptop's key fingerprint with the one the script prints. Read the Windows version, bitness and free disk.
4. **Main PC (Claude):** build the folder `svitlo-fetcher` with `fetch.mjs`, `run.cmd` (writes a log) and `install.ps1`.
5. **Over SSH (Claude):** install Node LTS from nodejs.org. 64-bit Windows 10 or 11: Node 24. 32-bit Windows: Node 22 x86, as Node 24 has no 32-bit Windows build.
6. **Over SSH (Claude):** copy the folder to `C:\svitlo-fetcher`, plus `scripts/outages/.env` (the secret key) by `scp`, without printing it.
7. **Over SSH (Claude):** `node fetch.mjs --check` must print a row count. If VOE refuses, stop here.
8. **Over SSH (Claude):** run `install.ps1`. It makes one task: start with Windows without sign-in, no 3-day time limit, keep running on battery, restart after a crash.
   It also turns off sleep and the lid-close action, both on mains and on battery.
9. **Test (Claude, after telling the user):** restart the laptop, nobody signs in, wait 10 minutes, read the log over SSH.
10. **Main PC, after the test passes:** disable the task «Vinnytsia outages» (not delete, so it is the spare).

## Monitoring
Claude can read the task state and the log over SSH whenever a session is asked to, while the main PC is on the home network. It is not a constant watch.

## Built on 2026-12-28 (steps 1 and 4)
- Worktree `.claude/worktrees/gav-warning-da8dce`, `scripts/outages/laptop/` (not committed; moved there from `vinnytsia-outages`). `node scripts/outages/laptop/build.mjs` makes both folders in `dist/spare-laptop/` (gitignored):
  `usb` (for the user: `enable-ssh.cmd`, `enable-ssh.ps1`, `laptop.pub`) and `svitlo-fetcher` (for step 6).
- Key: `~/.ssh/svitlo_laptop` on the main PC, no passphrase, so sessions can use it.
- The script changes nothing on Windows older than 10 version 1809; it prints the version instead. Its result is also saved as `result.txt` next to it.
- The task «Svitlo fetcher» runs as LOCAL SERVICE (low rights), not as administrator. If it ever stops, it starts again within 30 minutes. Log: `C:\svitlo-fetcher\fetch.log`.
- Tested on the main PC: script syntax, the bundle from a separate folder (34 VOE rows, nothing sent), the log wrapper, the task definition without registering it.

## On the laptop, 2026-12-28 00:50 (steps 2-8)
- Windows 10 Home 22H2 (19045), 64-bit, 3.5 GB RAM (0.5 free), 43.5 GB disk free. Node 24.16 was already installed, so step 5 was skipped.
- How to connect (address, login, fingerprint): `data/private/laptop.md` on the main PC, gitignored as the repo is on GitHub.
  The address comes from the router and can change; the fingerprint does not. Text from the laptop is in code page 866: add `| iconv -f cp866 -t utf-8 -c`.
- `--check` gave 34 rows. The task runs, its first real round: «26 open, nothing new».
- Settings before, for a rollback: lid = sleep (1) on mains and battery; sleep after 3 hours (0x2a30 s) on battery, never on mains.
- **Restart test, 00:52: passed, with a note.** The laptop signs in without anyone waiting (session at 00:52:31), so «nobody signed in» was not tested as such.
  But the task has only a boot trigger and a 30-minute timer (next run 01:20), started at 00:52:52, and runs as LOCAL SERVICE in session 0: Windows' start did it, not the sign-in.
- **Step 10, 01:05:** «Vinnytsia outages» on the main PC is disabled and its running copy stopped. To use the spare: enable and start that task.

## Limits
- Windows Update can restart the laptop; the task starts again by itself.
- In an outage the laptop has its battery, but the router needs backup power too. The app hides this data an hour after the last round.
- Nobody is told when the fetcher goes quiet. An email alert is a separate piece of work.

## Rollback
Enable the task on the main PC, disable the one on the laptop. To remove the access too: turn off the `sshd` service on the laptop and delete the key.
