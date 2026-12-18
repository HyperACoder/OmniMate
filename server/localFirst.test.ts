import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

// The app is local-first: it must boot and work with no account, no database
// and no network. These checks fail if a platform dependency creeps back in.

const root = path.resolve(import.meta.dirname, "..");

function read(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf-8");
}

describe("local-first app", () => {
  it("has no sign-in, OAuth or tRPC path in the client", () => {
    for (const rel of [
      "client/src/main.tsx",
      "client/src/pages/Home.tsx",
      "client/src/App.tsx",
    ]) {
      const source = read(rel);
      expect(source, rel).not.toMatch(
        /@trpc|startLogin\(|api\/trpc|api\/oauth/
      );
    }
  });

  it("persists app data in IndexedDB without making server requests", () => {
    const source = read("client/src/lib/localStore.ts");
    expect(source).toMatch(/indexedDB\.open/);
    expect(source).not.toMatch(/fetch\(|trpc|api\/trpc|api\/oauth/);
  });

  it("serves no platform config script to the browser", () => {
    expect(read("client/index.html")).not.toContain("api/platform/config.js");
  });

  it("loads no third-party fonts or scripts", () => {
    expect(read("client/src/index.css")).not.toMatch(
      /fonts\.googleapis|fonts\.gstatic/
    );
    expect(read("client/index.html")).not.toMatch(/https?:\/\//);
  });

  it("the server has no database, session or platform module left", () => {
    for (const rel of ["server/_core/index.ts", "server/_core/vite.ts"]) {
      const source = read(rel);
      expect(source, rel).not.toMatch(
        /drizzle|mysql|MANUS_|tRPC|registerOAuthRoutes|createExpressMiddleware/
      );
    }
  });

  it("answers old API paths with a 404 instead of the app shell", () => {
    expect(read("server/_core/index.ts")).toMatch(/app\.use\("\/api"/);
  });

  it("allows no third-party origin in the page's policy", () => {
    const policy = read("server/_core/securityHeaders.ts");
    expect(policy).not.toMatch(/fonts\.googleapis|fonts\.gstatic|unsafe-eval/);
    expect(policy).toMatch(/script-src 'self'/);
  });

  it("the offline shell caches the app and never caches cross-origin provider calls", () => {
    const sw = read("client/public/service-worker.js");
    expect(sw).toContain("url.origin !== self.location.origin");
    expect(sw).toContain('caches.match("/index.html")');
  });
});
