// Web push encryption against RFC 8291 Appendix A, and the VAPID JWT (RFC 8292).
import { describe, expect, it, vi } from "vitest";
import { fromBase64url, toBase64url, utf8 } from "../src/push/base64url.ts";
import { encryptPayload } from "../src/push/encrypt.ts";
import { importPrivate, newVapidKeys, validPublicKey } from "../src/push/keys.ts";
import { loadVapid, publicVapidKey, vapidHeader } from "../src/push/vapid.ts";

const b = (text: string) => fromBase64url(text)!;

// RFC 8291, Appendix A.
const RFC = {
  plaintext: "When I grow up, I want to be a watermelon",
  asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
  uaPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  body: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};

describe("encryptPayload", () => {
  it("matches the RFC 8291 test vector", async () => {
    const privateKey = await importPrivate(RFC.asPrivate, b(RFC.asPublic), "ECDH");
    const body = await encryptPayload(utf8(RFC.plaintext),
      { publicKey: b(RFC.uaPublic), auth: b(RFC.auth) },
      { keys: { privateKey, publicKey: b(RFC.asPublic) }, salt: b(RFC.salt) });
    expect(toBase64url(body)).toBe(RFC.body);
  });

  it("uses a new key and salt each time", async () => {
    const receiver = { publicKey: b(RFC.uaPublic), auth: b(RFC.auth) };
    const [one, two] = await Promise.all([
      encryptPayload(utf8("x"), receiver), encryptPayload(utf8("x"), receiver)]);
    expect(toBase64url(one.slice(0, 16))).not.toBe(toBase64url(two.slice(0, 16)));
    expect(toBase64url(one.slice(21, 86))).not.toBe(toBase64url(two.slice(21, 86)));
  });
});

describe("validPublicKey", () => {
  it("accepts a point on the curve and refuses anything else", async () => {
    expect(await validPublicKey(RFC.uaPublic)).toBe(true);
    const offCurve = toBase64url(new Uint8Array(65).fill(7).fill(4, 0, 1));
    for (const bad of [offCurve, RFC.auth, "", "a+b/", `${RFC.uaPublic}=`]) {
      expect(await validPublicKey(bad)).toBe(false);
    }
  });
});

describe("VAPID", () => {
  const NOW = new Date("2026-12-13T12:00:00Z");

  it("signs once per push service in a run", async () => {
    const keys = await newVapidKeys();
    const vapid = (await loadVapid({
      VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey,
      VAPID_SUBJECT: "mailto:admin@example.com",
    }))!;
    const sign = vi.spyOn(crypto.subtle, "sign");
    const [a, b2, other] = await Promise.all([
      vapidHeader(vapid, "https://fcm.googleapis.com/fcm/send/a", NOW),
      vapidHeader(vapid, "https://fcm.googleapis.com/fcm/send/b", NOW),
      vapidHeader(vapid, "https://web.push.apple.com/x", NOW),
    ]);
    expect(a).toBe(b2);
    expect(other).not.toBe(a);
    expect(sign).toHaveBeenCalledTimes(2);
    sign.mockRestore();
  });

  it("signs a JWT the public key verifies", async () => {
    const keys = await newVapidKeys();
    const env = {
      VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey,
      VAPID_SUBJECT: "mailto:admin@example.com",
    };
    const vapid = (await loadVapid(env))!;
    const header = await vapidHeader(vapid, "https://fcm.googleapis.com/fcm/send/abc", NOW);
    const match = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(header)!;
    expect(match[4]).toBe(keys.publicKey);

    const decode = (part: string) => JSON.parse(new TextDecoder().decode(b(part)));
    expect(decode(match[1]!)).toEqual({ typ: "JWT", alg: "ES256" });
    expect(decode(match[2]!)).toEqual({
      aud: "https://fcm.googleapis.com", exp: NOW.getTime() / 1000 + 12 * 3600,
      sub: "mailto:admin@example.com",
    });

    const verifier = await crypto.subtle.importKey(
      "raw", b(keys.publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    const verify = (data: string) => crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, verifier, b(match[3]!), utf8(data));
    expect(await verify(`${match[1]}.${match[2]}`)).toBe(true);
    expect(await verify(`${match[1]}.${match[2]}x`)).toBe(false);
  });

  it("is off without all three settings or with a broken key", async () => {
    const keys = await newVapidKeys();
    const full = {
      VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey, VAPID_SUBJECT: "mailto:a@example.com",
    };
    expect(publicVapidKey(full)).toBe(keys.publicKey);
    expect(publicVapidKey({})).toBeNull();
    expect(publicVapidKey({ ...full, VAPID_SUBJECT: "" })).toBeNull();
    expect(publicVapidKey({ ...full, VAPID_PUBLIC_KEY: "abc" })).toBeNull();
    expect(await loadVapid({ ...full, VAPID_PRIVATE_KEY: "broken" })).toBeNull();
  });
});
