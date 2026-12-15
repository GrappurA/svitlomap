// Catches the browser's install offer. It can come before the app is drawn, so main.tsx
// calls this first.
import { installPrompt } from "../state/install-prompt.ts";

interface InstallOffer extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function catchInstallOffer(): void {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // our own button asks instead of the browser's banner
    const offer = event as InstallOffer;
    installPrompt.offered(async () => {
      await offer.prompt();
      return (await offer.userChoice).outcome === "accepted";
    });
  });
  window.addEventListener("appinstalled", installPrompt.installed);
}
