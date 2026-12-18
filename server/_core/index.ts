import "dotenv/config";
import express from "express";
import { createServer } from "http";
import { blockSensitiveStatic, securityHeaders } from "./securityHeaders";
import { serveStatic, setupVite } from "./vite";

// OmniMate is a local-first app: it needs no database, no OAuth service and no
// platform API. The server serves the built app and answers a health check;
// every record the user makes lives in their browser's IndexedDB.
async function startServer() {
  const app = express();
  const server = createServer(app);
  app.disable("x-powered-by");
  // Locked-down headers (CSP, no framing, no sniffing) on every reply.
  app.use(securityHeaders);
  app.get("/api/health", (_req, res) => res.json({ status: "ok", mode: "local-first" }));
  // The app used to call a platform API and an OAuth callback. Both are gone;
  // say so plainly instead of letting the SPA fallback answer them with HTML.
  app.use("/api", (_req, res) => res.status(404).json({ error: "not_found", mode: "local-first" }));

  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    app.use(blockSensitiveStatic);
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  // Loopback by default: nothing on the network can reach this machine's app.
  // Set HOST=0.0.0.0 to serve it to other devices on purpose.
  const host = process.env.HOST || "127.0.0.1";
  server.listen(port, host, () => console.log(`OmniMate listening on http://${host}:${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
