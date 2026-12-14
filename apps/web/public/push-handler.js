// Loaded into the generated service worker with importScripts. Shows the «power is back»
// notification; the message is ReturnMessage from packages/shared/src/alert-types.ts.
(() => {
  // The same as in src/features/lines/line-names.ts.
  const NAMES_CACHE = "svitlomap-alerts";
  const NAMES_URL = "/alert-names.json";

  function readMessage(data) {
    try {
      const message = data.json();
      return message.type === "return" && typeof message.lineId === "string" &&
        /^\d\.\d$/.test(message.subqueue) ? message : null;
    } catch {
      return null;
    }
  }

  async function lineName(id) {
    try {
      const cache = await caches.open(NAMES_CACHE);
      const held = await cache.match(NAMES_URL);
      const names = held ? await held.json() : {};
      return Object.hasOwn(names, id) && typeof names[id] === "string" ? names[id] : null;
    } catch {
      return null;
    }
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
    const name = await lineName(message.lineId);
    const said = `люди повідомляють, що світло є (черга ${message.subqueue})`;
    const at = Date.parse(message.at);
    return self.registration.showNotification("Світло повернулось", {
      ...options,
      body: name ? `${name}: ${said}` : `За вашою лінією ${said}`,
      tag: `return-${message.lineId}-${message.subqueue}`,
      ...(Number.isFinite(at) ? { timestamp: at } : {}),
    });
  }

  async function openApp() {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    return windows.length ? windows[0].focus() : self.clients.openWindow("/");
  }

  self.addEventListener("push", (event) => event.waitUntil(notify(event.data)));
  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    event.waitUntil(openApp());
  });
})();
