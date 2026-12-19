// What --d1 mode needs from the environment and from apps/worker/wrangler.toml.
export function readDatabaseId(wranglerToml: string): string {
  const id = /^\s*database_id\s*=\s*"([^"]+)"/m.exec(wranglerToml)?.[1];
  if (!id) throw new Error("database_id not found in apps/worker/wrangler.toml");
  return id;
}

export function readD1Env(env: Record<string, string | undefined>): { token: string; accountId: string } {
  const token = env.CLOUDFLARE_API_TOKEN;
  const accountId = env.CLOUDFLARE_ACCOUNT_ID;
  if (!token || !accountId) throw new Error("CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set");
  return { token, accountId };
}
