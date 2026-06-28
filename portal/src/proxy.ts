import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-secret-do-not-use-in-prod"
);
const COOKIE_NAME = "gcp-session";

// Public paths — never gated
const PUBLIC_PATHS = ["/", "/login", "/admin/login", "/admin/forgot", "/_next", "/favicon.ico", "/api/health"];

// Static assets in /public are inherently public — serve them without a session.
const STATIC_FILE = /\.(png|jpe?g|svg|gif|webp|avif|ico|css|js|mjs|woff2?|ttf|map|txt|webmanifest)$/i;

function isPublic(path: string) {
  if (STATIC_FILE.test(path)) return true;
  return PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isPublic(pathname)) return NextResponse.next();

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const isAdminRoute = pathname.startsWith("/admin");

  if (!token) {
    const loginPath = isAdminRoute ? "/admin/login" : "/login";
    return NextResponse.redirect(new URL(loginPath, req.url));
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    const userType = payload.userType as string;

    if (isAdminRoute && userType !== "admin") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    if (!isAdminRoute && userType !== "girl") {
      return NextResponse.redirect(new URL("/admin", req.url));
    }
    return NextResponse.next();
  } catch {
    const loginPath = isAdminRoute ? "/admin/login" : "/login";
    return NextResponse.redirect(new URL(loginPath, req.url));
  }
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
