import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.tsx";
import { registerServiceWorker } from "./app/register-sw.ts";
import "@fontsource/onest/cyrillic-500.css";
import "@fontsource/onest/latin-500.css";
import "@fontsource/onest/cyrillic-700.css";
import "@fontsource/onest/latin-700.css";
import "@fontsource/onest/cyrillic-800.css";
import "@fontsource/onest/latin-800.css";
import "./app/theme.css";
import "./app/home.css";
import "./app/sheet.css";

registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
