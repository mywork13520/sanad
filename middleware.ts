import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC = /^\/(en|ar)(\/|$)/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.test(pathname)) return NextResponse.next();

  const header = request.headers.get("accept-language") ?? "";
  const locale = header.toLowerCase().startsWith("ar") ? "ar" : "en";
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next|api|favicon.ico|.*\\..*).*)"],
};
