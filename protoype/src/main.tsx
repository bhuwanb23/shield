import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

/* Self-hosted type — no runtime CDN dependency */
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";

import "./index.css";
import App from "./App";

/* Set the theme before first paint so there is no flash of the wrong mode.
   Guarded: a sandboxed context can throw on localStorage access. */
function initialTheme(): "dark" | "light" {
  try {
    const stored = localStorage.getItem("shield-theme");
    if (stored === "light" || stored === "dark") return stored;
    if (window.matchMedia?.("(prefers-color-scheme: light)").matches) return "light";
  } catch {
    /* storage unavailable — fall through to the default */
  }
  return "dark";
}

document.documentElement.setAttribute("data-theme", initialTheme());

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
