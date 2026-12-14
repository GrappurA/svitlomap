// Pure: the arguments, SQL and printing of the feedback command (feedback.ts).

export type Command =
  | { action: "list"; limit: number; remote: boolean }
  | { action: "delete"; id: number; remote: boolean };

export const USAGE = `Messages from the app's form. The local database unless --remote is given.
  npm run feedback -- list [count] [--remote]
  npm run feedback -- delete <id> [--remote]`;

const NUMBER = /^[1-9]\d{0,8}$/;

/** Null when the arguments make no sense, so a mistyped flag never runs anything. */
export function parseCommand(args: readonly string[]): Command | null {
  const remote = args.includes("--remote");
  const [action, value, ...rest] = args.filter((arg) => arg !== "--remote");
  if (rest.length) return null;
  if (action === "list" && (value === undefined || NUMBER.test(value))) {
    return { action, limit: Number(value ?? 20), remote };
  }
  if (action === "delete" && value !== undefined && NUMBER.test(value)) {
    return { action, id: Number(value), remote };
  }
  return null;
}

export const listSql = (limit: number) =>
  `SELECT id, text, contact, created_at FROM feedback ORDER BY id DESC LIMIT ${Math.trunc(limit)}`;

export const deleteSql = (id: number) =>
  `DELETE FROM feedback WHERE id = ${Math.trunc(id)} RETURNING id`;

/** The text is indented, so a message cannot pass itself off as another entry. */
export function formatMessage(row: Record<string, unknown>): string {
  const contact = row.contact ? `  contact: ${row.contact}` : "";
  const text = String(row.text).split("\n").map((line) => `    ${line}`).join("\n");
  return `#${row.id}  ${row.created_at}${contact}\n${text}`;
}
