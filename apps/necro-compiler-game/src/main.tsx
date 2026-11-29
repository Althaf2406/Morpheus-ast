import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/600.css";
import "./hud/hud.css";
import "./hud/inspector/inspector.css";
import App from "./App.tsx";

const rootEl = document.getElementById("root");
if (rootEl == null) throw new Error("Root element not found");

document.getElementById("boot-loading")?.remove();
createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
