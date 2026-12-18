// The app is local-first: no tRPC client, no session cookie, no API calls.
// This entry only mounts the UI and registers the offline app shell.
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <App />
);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/service-worker.js", { scope: "/" }).catch((error) => {
      console.warn("OmniMate offline app shell could not be registered.", error);
    });
  });
}
