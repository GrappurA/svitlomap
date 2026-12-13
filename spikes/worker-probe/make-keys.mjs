// Writes a fresh VAPID key pair to .dev.vars (gitignored). Never prints the keys.
import { writeFileSync, existsSync } from "node:fs";

if (existsSync(".dev.vars")) {
  console.log(".dev.vars already exists, keeping it");
  process.exit(0);
}

const { privateKey } = await crypto.subtle.generateKey(
  { name: "ECDSA", namedCurve: "P-256" },
  true,
  ["sign"],
);
const jwk = await crypto.subtle.exportKey("jwk", privateKey);
const publicKey = Buffer.concat([
  Buffer.from([4]),
  Buffer.from(jwk.x, "base64url"),
  Buffer.from(jwk.y, "base64url"),
]).toString("base64url");

writeFileSync(".dev.vars", `VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${jwk.d}\n`);
console.log("Wrote .dev.vars");
