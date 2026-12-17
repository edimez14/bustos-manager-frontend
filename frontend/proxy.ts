import { previewRenderer } from "./features/preview/renderer-origin";
import { NextRequest, NextResponse } from "next/server";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/admin")) {
    const configuredOrigin = new URL(
      process.env.BUSTOS_ADMIN_ORIGIN ?? "http://127.0.0.1:3410",
    ).origin;
    const origin = request.headers.get("origin");

    if ((origin && origin !== configuredOrigin) || (!origin && !safeMethods.has(request.method))) {
      return NextResponse.json({ message: "Origen no permitido" }, { status: 403 });
    }
    return NextResponse.next();
  }

  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";
  const renderer = previewRenderer();
  const policy = [
    "default-src 'self'",
    dev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    // código nuevo edizon
    `img-src 'self' blob: data:${renderer ? " " + renderer : ""}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    `form-action 'self'${renderer ? " " + renderer : ""}`,
    // código nuevo edizon
    `frame-src 'self'${renderer ? " " + renderer : ""} https://www.youtube-nocookie.com https://www.youtube.com`,
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("X-Content-Type-Options", "nosniff");
  // código nuevo edizon
  const draftPreview = renderer && /^\/(?:borradores\/[^/]+|partes-globales)(?:\/|$)/.test(request.nextUrl.pathname);
  response.headers.set("Referrer-Policy", draftPreview ? "strict-origin" : "no-referrer");
  return response;
}

export const config = {
  matcher: ["/api/admin/:path*", "/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
