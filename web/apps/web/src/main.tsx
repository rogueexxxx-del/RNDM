import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Desktop } from "./Desktop";
import { Gallery } from "./Gallery";
import { registerOffline } from "./offline";

const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");
createRoot(root).render(
  <StrictMode>
    {window.location.pathname === "/gallery" ? <Gallery /> : <Desktop />}
  </StrictMode>,
);
registerOffline();
