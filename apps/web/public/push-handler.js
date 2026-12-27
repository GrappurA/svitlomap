// Loaded into the generated service worker with importScripts. Shows the notifications; the
// messages are PushMessage from packages/shared/src/alert-types.ts: «power is back» (return)
// and the schedule kinds (tomorrow, tomorrow_changed, warning, today_changed), and «welcome», the test push
// of a new address. Messages hold
// line IDs and times only; names are read here from Cache Storage.
(() => {
  // The same as in src/features/lines/line-names.ts.
  const NAMES_CACHE = "svitlomap-alerts";
  const NAMES_URL = "/alert-names.json";
  // The same as OPEN_LINES_MESSAGE in src/app/open-link.ts.
  const OPEN_LINES = "svitlomap-open-lines";

  const TIME = /^\d\d:\d\d$/;
  const isPeriods = (value) => value === null || (Array.isArray(value) && value.every(
    (p) => p && TIME.test(p.from) && TIME.test(p.to)));
  const isLineList = (lines, ok) =>
    Array.isArray(lines) && lines.length > 0 &&
    lines.every((line) => line && typeof line.lineId === "string" && ok(line));

  function readMessage(data) {
    try {
      const message = data.json();
      if (!message) return null;
      switch (message.type) {
        case "return":
          return typeof message.lineId === "string" && /^\d\.\d$/.test(message.subqueue)
            ? message : null;
        case "tomorrow":
        case "tomorrow_changed":
        case "today_changed":
          return isLineList(message.lines, (line) => "periods" in line && isPeriods(line.periods))
            ? message : null;
        case "warning":
          return TIME.test(message.at) && isLineList(
            message.lines, (line) => TIME.test(line.until) && typeof line.nextDay === "boolean",
          ) ? message : null;
        case "welcome":
          return message;
        default:
          return null;
      }
    } catch {
      return null;
    }
  }

  async function lineNames() {
    try {
      const cache = await caches.open(NAMES_CACHE);
      const held = await cache.match(NAMES_URL);
      return held ? await held.json() : {};
    } catch {
      return {};
    }
  }

  const nameIn = (names, id) =>
    Object.hasOwn(names, id) && typeof names[id] === "string" ? names[id] : null;

  const times = (periods) => periods.map((p) => `${p.from}–${p.to}`).join(", ");
  const periodText = (periods) => periods === null ? "графік невідомий"
    : periods.length ? times(periods) : "без відключень";

  /** «Дім 08:00–12:00 · Робота без відключень»; lines whose name is not known are left out. */
  function listLines(lines, names) {
    return lines
      .map((line) => ({ name: nameIn(names, line.lineId), line }))
      .filter((item) => item.name !== null)
      .map(({ name, line }) => `${name} ${periodText(line.periods)}`)
      .join(" · ");
  }

  /**
   * A change push's own tag: with the same tag as an earlier push still shown, iOS may replace it
   * with no banner or sound (docs/missed-push-plan.md). Older servers sent no count.
   */
  const changeTag = (base, count) =>
    Number.isInteger(count) && count > 0 ? `${base}-${count}` : null;

  /** Title, body and tag of a schedule message; the body is empty when no line name is found. */
  function scheduleText(message, names) {
    const kind = message.type;
    if (kind === "warning") {
      const body = message.lines
        .map((line) => ({ name: nameIn(names, line.lineId), line }))
        .filter((item) => item.name !== null)
        .map(({ name, line }) => `${name} до ${line.until}${line.nextDay ? " завтра" : ""}`)
        .join(" · ");
      return { title: `О ${message.at} вимкнуть`, body, tag: `warning-${message.date}-${message.at}` };
    }
    if (kind === "today_changed") {
      return {
        title: "Графік на сьогодні змінено", body: listLines(message.lines, names),
        tag: changeTag(`today-changed-${message.date}`, message.count)
          ?? `today-changed-${message.date}`,
      };
    }
    const changed = kind === "tomorrow_changed";
    // A count without a change: hours published during the day, after an evening push said «невідомий».
    const tag = changeTag(`${changed ? "tomorrow-changed" : "tomorrow"}-${message.date}`, message.count)
      || `tomorrow-${message.date}`;
    // Sent late in the evening, it may arrive (or be sent) after midnight: then it is today's.
    const today = message.date === KYIV_DATE.format(new Date());
    const day = today ? "сьогодні" : "завтра";
    const title = changed ? `Графік на ${day} змінено` : `Графік на ${day}`;
    // Nothing planned for any line: no names are needed to say so.
    if (!changed && message.lines.every((line) => line.periods && !line.periods.length)) {
      return { title, body: `${today ? "Сьогодні" : "Завтра"} відключень не заплановано`, tag };
    }
    return { title, body: listLines(message.lines, names), tag };
  }

  const GENERIC = {
    tomorrow: "Є графік на завтра. Відкрийте застосунок.",
    tomorrow_changed: "Графік на завтра змінено. Відкрийте застосунок.",
    warning: "Скоро відключення світла. Відкрийте застосунок.",
    today_changed: "Графік на сьогодні змінено. Відкрийте застосунок.",
  };
  // Older engines only know the pre-2022 zone name (as packages/shared/src/kyiv.ts).
  const kyivFormat = (timeZone) =>
    new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const KYIV_DATE = (() => {
    try { return kyivFormat("Europe/Kyiv"); } catch { return kyivFormat("Europe/Kiev"); }
  })();
  /** Which «Мої місця» day a message's date is when it is tapped; past days open today. */
  function dayOf(date) {
    const today = KYIV_DATE.format(new Date());
    const next = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    return date === next ? "tomorrow" : "today";
  }

  async function notify(data) {
    const options = { icon: "/icons/icon-192.png", lang: "uk" };
    const message = data ? readMessage(data) : null;
    // A push must always show something, but an unreadable one must not claim there is power.
    if (!message) {
      return self.registration.showNotification("SvitloMap", {
        ...options, body: "Є нове повідомлення. Відкрийте застосунок.",
      });
    }
    if (message.type === "welcome") {
      return self.registration.showNotification("Сповіщення увімкнено", {
        ...options, body: "Так виглядатимуть сповіщення SvitloMap.", tag: "welcome", data: {},
      });
    }
    const names = await lineNames();
    if (message.type === "return") {
      const name = nameIn(names, message.lineId);
      const queue = Number.isInteger(message.group) ? `група ${message.group}` : `черга ${message.subqueue}`;
      const said = `люди повідомляють, що світло є (${queue})`;
      const at = Date.parse(message.at);
      return self.registration.showNotification("Світло повернулось", {
        ...options,
        body: name ? `${name}: ${said}` : `За вашою адресою ${said}`,
        tag: `return-${message.lineId}-${message.subqueue}`,
        data: {},
        ...(Number.isFinite(at) ? { timestamp: at } : {}),
      });
    }
    const { title, body, tag } = scheduleText(message, names);
    return self.registration.showNotification(title, {
      ...options, body: body || GENERIC[message.type], tag, data: { date: message.date },
    });
  }

  /** Focuses an open window (telling it which day to show), or opens the app on that day. */
  async function openApp(day) {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!windows.length) return self.clients.openWindow(day ? `/?lines=${day}` : "/");
    const [first] = windows;
    if (day && typeof first.postMessage === "function") first.postMessage({ type: OPEN_LINES, day });
    return first.focus();
  }

  self.addEventListener("push", (event) => event.waitUntil(notify(event.data)));
  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    // The day is chosen at the tap: a tomorrow push tapped after midnight is about today.
    const date = event.notification.data?.date;
    event.waitUntil(openApp(typeof date === "string" ? dayOf(date) : null));
  });
})();
