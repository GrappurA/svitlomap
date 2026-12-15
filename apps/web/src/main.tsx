import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.tsx";
import { catchInstallOffer } from "./app/catch-install-offer.ts";
import { registerServiceWorker } from "./app/register-sw.ts";
import { startAlerts } from "./features/lines/alerts/alert-controller.ts";
import { writeLineNames } from "./features/lines/line-names.ts";
import { getLines } from "./features/lines/line-store.ts";
import "@fontsource/onest/cyrillic-500.css";
import "@fontsource/onest/latin-500.css";
import "@fontsource/onest/cyrillic-700.css";
import "@fontsource/onest/latin-700.css";
import "@fontsource/onest/cyrillic-800.css";
import "@fontsource/onest/latin-800.css";
import "./app/theme.css";
import "./app/home.css";
import "./app/sheet.css";

catchInstallOffer();
registerServiceWorker();
void writeLineNames(getLines());
startAlerts();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
