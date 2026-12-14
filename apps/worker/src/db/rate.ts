// Write limits: accepted writes per hashed key, and the daily salt for hashing IPs.
import { randomSalt } from "../reports/hash.ts";

export type RateAction = "report" | "place" | "alert" | "feedback";

export async function countHits(
  db: D1Database, key: string, action: RateAction, since: string,
): Promise<number> {
  const row = await db
    .prepare("SELECT COUNT(*) AS hits FROM rate_hits WHERE key = ? AND action = ? AND created_at > ?")
    .bind(key, action, since)
    .first<{ hits: number }>();
  return row?.hits ?? 0;
}

export function hitStatement(
  db: D1Database, key: string, action: RateAction, at: string,
): D1PreparedStatement {
  return db.prepare("INSERT INTO rate_hits (key, action, created_at) VALUES (?, ?, ?)")
    .bind(key, action, at);
}

/** The salt of the day, made on first use; concurrent first uses agree on one. */
export async function daySalt(db: D1Database, day: string, now: Date): Promise<string> {
  // Read first: a refused request must not cost a write.
  const held = await db.prepare("SELECT salt FROM ip_salts WHERE day = ?")
    .bind(day).first<{ salt: string }>();
  if (held) return held.salt;
  // On a conflict the no-op update keeps the stored salt, and RETURNING gives it back.
  const row = await db
    .prepare(
      `INSERT INTO ip_salts (day, salt, created_at) VALUES (?, ?, ?)
       ON CONFLICT (day) DO UPDATE SET salt = ip_salts.salt
       RETURNING salt`,
    )
    .bind(day, randomSalt(), now.toISOString())
    .first<{ salt: string }>();
  if (!row) throw new Error("no IP salt");
  return row.salt;
}
