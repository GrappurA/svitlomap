// The claim behind a waiting push, in either table. A claim is held from planning until the push
// is sent; clearing it then is how a push the queue delivers twice is recognised.
import { type ReturnClaimKey, unclaimStatements } from "./alert-sending.ts";
import { type SentKey, unclaimSentStatements } from "./schedule-sent.ts";

export type ClaimRef =
  | { table: "schedule"; id: string; records: SentKey[] } // a warning has one per line
  | ({ table: "return" } & ReturnClaimKey);

const HELD = {
  schedule: {
    table: "schedule_sent", where: "device_hash = ?1 AND kind = ?2 AND key = ?3 AND claim = ?4",
  },
  return: {
    table: "alert_sent", where: "device_hash = ?1 AND line_id = ?2 AND subqueue = ?3 AND claim = ?4",
  },
} as const;

const bindings = (ref: ClaimRef) => ref.table === "return"
  ? [[ref.deviceHash, ref.lineId, ref.subqueue, ref.id]]
  : ref.records.map((r) => [r.deviceHash, r.kind, r.key, ref.id]);

/** Returns a row only while the claim is held: not sent, undone or replaced. */
function heldStatement(db: D1Database, ref: ClaimRef): D1PreparedStatement {
  const { table, where } = HELD[ref.table];
  return db.prepare(`SELECT 1 FROM ${table} WHERE ${where}`).bind(...bindings(ref)[0]!);
}

/** For each claim, whether it is still held. */
export async function heldClaims(db: D1Database, refs: readonly ClaimRef[]): Promise<boolean[]> {
  if (!refs.length) return [];
  const results = await db.batch(refs.map((ref) => heldStatement(db, ref)));
  return results.map((result) => result.results.length > 0);
}

/** Marks the push as sent: the record stays, the claim can no longer be undone or sent again. */
export function settleStatements(db: D1Database, ref: ClaimRef): D1PreparedStatement[] {
  const { table, where } = HELD[ref.table];
  return bindings(ref).map((values) =>
    db.prepare(`UPDATE ${table} SET claim = NULL WHERE ${where}`).bind(...values));
}

/** Puts the record back as it was before the claim. */
export function undoStatements(db: D1Database, ref: ClaimRef): D1PreparedStatement[] {
  return ref.table === "return"
    ? unclaimStatements(db, ref)
    : ref.records.flatMap((record) => unclaimSentStatements(db, record, ref.id));
}
