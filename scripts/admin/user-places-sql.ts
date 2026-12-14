// Pure: the arguments and SQL of the added-places command (user-places.ts).

export type Command =
  | { action: "list"; limit: number; remote: boolean }
  | { action: "delete"; id: string; remote: boolean };

export const USAGE = `Added places. The local database unless --remote is given.
  npm run places -- list [count] [--remote]
  npm run places -- delete <id> [--remote]`;

// Only ids the Worker makes; anything else never reaches the SQL.
const ID = /^user:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Null when the arguments make no sense, so a mistyped flag never runs anything. */
export function parseCommand(args: readonly string[]): Command | null {
  const remote = args.includes("--remote");
  const [action, value, ...rest] = args.filter((arg) => arg !== "--remote");
  if (rest.length) return null;
  if (action === "list" && (value === undefined || /^[1-9]\d{0,3}$/.test(value))) {
    return { action, limit: Number(value ?? 20), remote };
  }
  if (action === "delete" && value !== undefined && ID.test(value)) {
    return { action, id: value, remote };
  }
  return null;
}

export const listSql = (limit: number) =>
  `SELECT id, name, category, lat, lon, created_at FROM user_places
   ORDER BY created_at DESC LIMIT ${Math.trunc(limit)}`;

/** `id` must come from parseCommand. */
export const findSql = (id: string) => `SELECT id, name FROM user_places WHERE id = '${id}'`;

/** The place and its socket reports. `id` must come from parseCommand. */
export const deleteSql = (id: string) =>
  `DELETE FROM reports WHERE place_id = '${id}'; DELETE FROM user_places WHERE id = '${id}';`;
