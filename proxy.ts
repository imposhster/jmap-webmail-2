import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID();
  const isDev = process.env.NODE_ENV === "development";

  // Origins allowed to embed this app in an iframe (e.g. a Nextcloud
  // instance hosting the wrapper app). Space- or comma-separated list of
  // origins. When unset, framing is denied entirely.
  const frameAncestors = process.env.FRAME_ANCESTORS
    ?.split(/[\s,]+/)
    .map((o) => o.trim())
    .filter(Boolean) ?? [];
  const frameAncestorsDirective =
    frameAncestors.length > 0 ? `'self' ${frameAncestors.join(" ")}` : `'none'`;

  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'unsafe-eval'`
    : `'self' 'nonce-${nonce}'`;

  const connectSrc = isDev ? `'self' https: ws: wss:` : `'self' https:`;

  const csp = [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: https:`,
    `font-src 'self'`,
    `connect-src ${connectSrc}`,
    `frame-src 'none'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors ${frameAncestorsDirective}`,
  ].join("; ");

  let intlResponse: ReturnType<typeof intlMiddleware> | null = null;
  try {
    intlResponse = intlMiddleware(request);
  } catch (error) {
    console.error('Locale middleware error:', error);
  }
  const response = intlResponse ?? NextResponse.next();

  const existing = response.headers.get("x-middleware-override-headers");
  response.headers.set(
    "x-middleware-override-headers",
    existing ? `${existing},x-nonce` : "x-nonce"
  );
  response.headers.set("x-middleware-request-x-nonce", nonce);

  response.headers.set("X-Content-Type-Options", "nosniff");
  if (frameAncestors.length > 0) {
    // X-Frame-Options can only express DENY/SAMEORIGIN, so when specific
    // embedding origins are configured we drop it and enforce framing via
    // the CSP frame-ancestors directive below instead.
    response.headers.set(
      "Content-Security-Policy",
      `frame-ancestors ${frameAncestorsDirective};`
    );
  } else {
    response.headers.set("X-Frame-Options", "DENY");
  }
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-XSS-Protection", "0");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  response.headers.set("Content-Security-Policy-Report-Only", csp);

  return response;
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
