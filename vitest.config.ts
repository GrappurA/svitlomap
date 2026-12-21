// Root test run: skips the copies of the project in .claude/worktrees (other branches, old commits).
// The pattern is relative to this folder, so `npm test` inside a worktree still runs its own tests.
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: { exclude: [...configDefaults.exclude, ".claude/**"] },
});
