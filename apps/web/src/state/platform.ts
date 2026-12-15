// Which phone the app is opened on, and whether it runs from the home screen.
export type PhoneOs = "ios" | "android" | "other";

export interface BrowserFacts {
  userAgent: string;
  touchPoints: number;
  installed: boolean;       // opened from the home screen, without a browser bar
  telegram: boolean;        // Telegram's built-in browser adds its own object to the page
}

export interface Platform {
  os: PhoneOs;
  installed: boolean;
  inApp: boolean;           // the built-in browser of another app, which cannot install
}

export function readPlatform(facts: BrowserFacts): Platform {
  const { userAgent: ua, installed } = facts;
  const os = osOf(ua, facts.touchPoints);
  return { os, installed, inApp: !installed && (facts.telegram || inAppBrowser(ua, os)) };
}

function osOf(ua: string, touchPoints: number): PhoneOs {
  if (/iPad|iPhone|iPod/.test(ua)) return "ios";
  // An iPad says it is a Mac, but a Mac has no touch screen.
  if (ua.includes("Macintosh") && touchPoints > 1) return "ios";
  return ua.includes("Android") ? "android" : "other";
}

function inAppBrowser(ua: string, os: PhoneOs): boolean {
  if (os === "other") return false;
  // Barcelona is Threads.
  if (/Instagram|Barcelona|FBAN|FBAV|FB_IAB|Telegram|Viber/.test(ua)) return true;
  // Real iPhone browsers all name Safari; Android marks a page inside an app with "wv".
  return os === "ios" ? !ua.includes("Safari/") : /; wv\)/.test(ua);
}

export function currentPlatform(): Platform {
  return readPlatform({
    userAgent: navigator.userAgent,
    touchPoints: navigator.maxTouchPoints,
    installed: (navigator as { standalone?: boolean }).standalone === true ||
      matchMedia("(display-mode: standalone)").matches,
    telegram: "TelegramWebviewProxy" in window,
  });
}
