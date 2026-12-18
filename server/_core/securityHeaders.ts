import type { NextFunction, Request, Response } from "express";

// Browsers run a session cookie (and IndexedDB health records) on this origin,
// so the page is locked down: only this origin's scripts may run, the page
// cannot be framed, and nothing sensitive is cached or sniffed.
//
// `connect-src` has to allow the local AI provider the app talks to from the
// browser. Loopback is always allowed; an operator can add one more origin with
// AI_PROVIDER_ORIGIN (e.g. https://ollama.example.com).
function connectSources(): string {
  const sources = ["'self'", "http://localhost:*", "http://127.0.0.1:*", "http://[::1]:*"];
  const extra = (process.env.AI_PROVIDER_ORIGIN ?? "").trim();
  if (extra) {
    try {
      sources.push(new URL(extra).origin);
    } catch {
      // Ignore a malformed value rather than break the app's CSP.
    }
  }
  return sources.join(" ");
}

export function contentSecurityPolicy(): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    // Inline styles are used by React/theming; inline scripts are not.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob:",
    "connect-src " + connectSources(),
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ].join("; ");
}

export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Content-Security-Policy", contentSecurityPolicy());
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader(
    "Permissions-Policy",
    "camera=(self), microphone=(), geolocation=(), payment=(), usb=()"
  );
  // API and HTML replies carry a session, so they must not sit in a cache.
  // Static assets keep their own caching headers.
  if (!/^\/(assets|icons)\//.test(_req.path)) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
}

// Files that must never be served as static assets, whatever ends up in the
// build directory: dotfiles (.env, .git), source maps, and key material.
const BLOCKED_STATIC = /(^|\/)\.[^/]|\.(map|pem|key|crt|p12|pfx)$/i;

export function blockSensitiveStatic(req: Request, res: Response, next: NextFunction) {
    let pathname = req.path;
    try {
      pathname = decodeURIComponent(req.path);
    } catch {
      res.status(400).send("Bad Request");
      return;
    }
    if (BLOCKED_STATIC.test(pathname)) {
    res.status(404).send("Not Found");
    return;
  }
  next();
}
