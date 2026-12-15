import { describe, expect, it } from "vitest";
import { readPlatform } from "../src/state/platform.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const SAFARI = `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`;
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Mobile Safari/537.36";
const WEBVIEW = "Mozilla/5.0 (Linux; Android 15; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/149.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36";

const read = (userAgent: string, more = {}) =>
  readPlatform({ userAgent, touchPoints: 0, installed: false, telegram: false, ...more });

describe("platform", () => {
  it("tells the system", () => {
    expect(read(SAFARI).os).toBe("ios");
    expect(read(CHROME).os).toBe("android");
    expect(read(WINDOWS).os).toBe("other");
  });

  it("tells an iPad from a Mac by its touch screen", () => {
    expect(read(MAC, { touchPoints: 5 })).toMatchObject({ os: "ios", inApp: false });
    expect(read(MAC).os).toBe("other");
  });

  it("takes real browsers as able to install", () => {
    for (const ua of [SAFARI, CHROME, WINDOWS, `${IPHONE} CriOS/149.0 Mobile/15E148 Safari/604.1`]) {
      expect(read(ua).inApp).toBe(false);
    }
  });

  it("spots built-in browsers of other apps", () => {
    expect(read(WEBVIEW).inApp).toBe(true);
    expect(read(`${IPHONE} Mobile/15E148 Instagram 400.0`).inApp).toBe(true);
    expect(read(`${IPHONE} Mobile/15E148`).inApp).toBe(true);
    expect(read(`${CHROME} Telegram-Android/12.0`).inApp).toBe(true);
    expect(read(SAFARI, { telegram: true }).inApp).toBe(true);
  });

  it("spots Threads, which calls itself Barcelona", () => {
    expect(read(`${IPHONE} Mobile/15E148 Barcelona 400.0`)).toMatchObject({ os: "ios", inApp: true });
    expect(read(`${SAFARI} Barcelona 400.0`)).toMatchObject({ os: "ios", inApp: true });
    expect(read(`${CHROME} Barcelona 400.0`)).toMatchObject({ os: "android", inApp: true });
  });

  it("never takes the installed app for a built-in browser", () => {
    expect(read(`${IPHONE} Mobile/15E148`, { installed: true }))
      .toEqual({ os: "ios", installed: true, inApp: false });
  });
});
