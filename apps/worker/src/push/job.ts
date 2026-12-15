// One push ready to go out, as it waits in the queue (wrangler.toml) and as it is delivered.
import type { ClaimRef } from "../db/push-claims.ts";
import type { Subscription } from "./send.ts";

export interface PushJob {
  subscription: Subscription;
  payload: unknown;
  expiresAt: number;  // epoch ms: not sent after this, and the push service drops it then
  claim: ClaimRef;    // undone if the push fails, so a later run or report retries
}
