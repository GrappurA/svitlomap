// Pure checks: push endpoints, alert bodies and the .dev.vars merge.
import { describe, expect, it } from "vitest";
import { mergeVapidVars } from "../../../scripts/admin/vapid-vars.ts";
import { parseAlertOffRequest, parseAlertRequest } from "../src/alerts/validate.ts";
import { pushEndpoint } from "../src/push/endpoint.ts";
import { alertBody, LINE, SUBSCRIPTION } from "./setup-alerts.ts";
import { DEVICE } from "./setup-reports.ts";

describe("pushEndpoint", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc:def",
    "https://updates.push.services.mozilla.com/wpush/v2/gAAA",
    "https://web.push.apple.com/QGx",
    "https://wns2-db5p.notify.windows.com/w/?token=BQYA",
    "https://FCM.googleapis.com:443/x",
  ])("accepts %s", (url) => expect(pushEndpoint(url)).toBe(new URL(url).href));

  it.each([
    "http://fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x",
    "https://user:pw@fcm.googleapis.com/x", "https://user@fcm.googleapis.com/x",
    "https://fcm.googleapis.com.evil.example/x", "https://evil.example/fcm.googleapis.com",
    "https://push.apple.com/x", "https://evilpush.apple.com/x", "https://notify.windows.com/x",
    "https://fcm.googleapis.com./x", "https://127.0.0.1/x", "https://localhost/x",
    "https://fcm.googleapis.com/x#frag", "ftp://fcm.googleapis.com/x", "not a url", 42, null,
    `https://fcm.googleapis.com/${"a".repeat(1000)}`,
  ])("refuses %s", (url) => expect(pushEndpoint(url)).toBeNull());
});

describe("parseAlertRequest", () => {
  it("accepts a full request and lowercases the device", () => {
    const parsed = parseAlertRequest(alertBody({ device: DEVICE.toUpperCase() }));
    expect(parsed).toEqual({ device: DEVICE, subscription: SUBSCRIPTION, line: { ...LINE, city: "lviv" } });
  });

  it.each([
    ["an extra key", alertBody({ extra: 1 })],
    ["a missing key", { device: DEVICE, line: LINE }],
    ["a bad device", alertBody({ device: "x" })],
    ["an unknown push host", alertBody({ subscription: { ...SUBSCRIPTION, endpoint: "https://evil.example/" } })],
    ["a short key", alertBody({ subscription: { ...SUBSCRIPTION, p256dh: SUBSCRIPTION.auth } })],
    ["a long auth", alertBody({ subscription: { ...SUBSCRIPTION, auth: SUBSCRIPTION.p256dh } })],
    ["padded auth", alertBody({ subscription: { ...SUBSCRIPTION, auth: `${SUBSCRIPTION.auth}==` } })],
    ["extra subscription keys", alertBody({ subscription: { ...SUBSCRIPTION, keys: {} } })],
    ["no subqueue", alertBody({ line: { ...LINE, subqueues: [] } })],
    ["a repeated subqueue", alertBody({ line: { ...LINE, subqueues: ["1.1", "1.1"] } })],
    ["an unknown subqueue", alertBody({ line: { ...LINE, subqueues: ["7.1"] } })],
    ["a bad line id", alertBody({ line: { ...LINE, id: "a b" } })],
    ["a long line id", alertBody({ line: { ...LINE, id: "a".repeat(65) } })],
    ["a line name", alertBody({ line: { ...LINE, name: "Дім" } })],
    ["a string latitude", alertBody({ line: { ...LINE, lat: "49.84" } })],
    ["only one coordinate null", alertBody({ line: { ...LINE, lat: null } })],
  ])("refuses %s", (_name, body) => expect(parseAlertRequest(body)).toBe("bad_request"));

  it("accepts a line without a building (both coordinates null)", () => {
    const line = { ...LINE, lat: null, lon: null };
    expect(parseAlertRequest(alertBody({ line }))).toEqual({
      device: DEVICE, subscription: SUBSCRIPTION, line: { ...line, city: "lviv" },
    });
  });

  it("refuses a building outside the service area", () => {
    expect(parseAlertRequest(alertBody({ line: { ...LINE, lat: 50.45, lon: 30.52 } })))
      .toBe("outside_area");
  });
});

describe("parseAlertOffRequest", () => {
  it("accepts exactly a device and a line id", () => {
    expect(parseAlertOffRequest({ device: DEVICE, lineId: LINE.id }))
      .toEqual({ device: DEVICE, lineId: LINE.id });
    expect(parseAlertOffRequest({ device: DEVICE, lineId: LINE.id, x: 1 })).toBeNull();
    expect(parseAlertOffRequest({ device: DEVICE, lineId: "" })).toBeNull();
    expect(parseAlertOffRequest([])).toBeNull();
  });
});

describe("mergeVapidVars", () => {
  const PAIR = { publicKey: "PUB", privateKey: "PRIV" };

  it("adds all three to an empty or unrelated file", () => {
    expect(mergeVapidVars("", PAIR)).toEqual({
      ok: true, added: ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"],
      text: 'VAPID_PUBLIC_KEY="PUB"\nVAPID_PRIVATE_KEY="PRIV"\nVAPID_SUBJECT="mailto:nburov06@gmail.com"\n',
    });
    const merged = mergeVapidVars("OTHER=1", PAIR);
    expect(merged.ok && merged.text.startsWith("OTHER=1\nVAPID_PUBLIC_KEY=")).toBe(true);
  });

  it("keeps existing keys and adds only what is missing", () => {
    const text = 'VAPID_PUBLIC_KEY="old"\nVAPID_PRIVATE_KEY="old"\n';
    expect(mergeVapidVars(text, PAIR)).toEqual({
      ok: true, added: ["VAPID_SUBJECT"],
      text: `${text}VAPID_SUBJECT="mailto:nburov06@gmail.com"\n`,
    });
    const full = `${text}VAPID_SUBJECT="mailto:x@example.com"\n`;
    expect(mergeVapidVars(full, PAIR)).toEqual({ ok: true, added: [], text: full });
  });

  it("refuses to pair a lone key with a new one", () => {
    expect(mergeVapidVars('VAPID_PRIVATE_KEY="old"\n', PAIR).ok).toBe(false);
  });
});
