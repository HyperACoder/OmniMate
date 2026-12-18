import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";

// OmniMate is local-first: no sign-in callback, no API router, no session
// cookie. The only server routes are a health check and the static app itself.
export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    // Keep the file-serving limits of vite.config.ts; only the options above differ here.
    server: { ...viteConfig.server, ...serverOptions },
    appType: "custom",
  });

  const inlineScriptFiles = new Map<string, string>();
  app.get("/@vite-inline/*", (req, res) => {
    const code = inlineScriptFiles.get(req.path);
    if (code === undefined) {
      res.status(404).type("text/plain").send("Not Found");
      return;
    }
    res.set("Cache-Control", "no-store").type("application/javascript").send(code);
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      let page = await vite.transformIndexHtml(url, template);
      // The page's Content-Security-Policy forbids inline scripts, and Vite's
      // dev HTML carries two (the React-refresh preamble and its client). Serve
      // them as external modules so dev behaves exactly like production.
      const inlineScripts = [...page.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)];
      if (inlineScripts.length) {
        inlineScripts.forEach(([tag, code], index) => {
          const name = `/@vite-inline/${index}-${nanoid()}.js`;
          inlineScriptFiles.set(name, code);
          page = page.replace(tag, `<script type="module" src="${name}"></script>`);
        });
      }
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  // Hashed build assets never change, so they can be cached for a year. The
  // HTML shell and the service worker must be revalidated on every load.
  app.use(
    express.static(distPath, {
      setHeaders(res, filePath) {
        if (/[\\/]assets[\\/]/.test(filePath)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    })
  );

  // the app's not-found page keeps a real 404 status for crawlers
  app.get("/404", (_req, res) => {
    res.status(404).sendFile(path.resolve(distPath, "index.html"));
  });

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
