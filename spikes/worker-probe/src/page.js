// Minimal test page: subscribes this browser and asks the Worker to push to it.
export const serviceWorker = `
// Take over at once, so a redeploy replaces the worker the browser already has.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("push", (event) => {
  // The message is plain text, not JSON.
  event.waitUntil(self.registration.showNotification(event.data.text()));
});
`;

export const page = (publicKey) => `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>SvitloMap probe</title>
<p><a href="/loe">Check LOE access</a></p>
<button id="go">Send me a test push</button>
<pre id="out"></pre>
<script>
const out = document.getElementById("out");
const key = Uint8Array.from(atob("${publicKey}".replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
document.getElementById("go").onclick = async () => {
  try {
    if ((await Notification.requestPermission()) !== "granted") throw new Error("notifications not allowed");
    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    const response = await fetch("/push", { method: "POST", body: JSON.stringify(subscription) });
    out.textContent = await response.text();
  } catch (error) {
    out.textContent = String(error);
  }
};
</script>`;
